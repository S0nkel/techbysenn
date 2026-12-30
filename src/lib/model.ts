import { z } from 'astro/zod';
import { ACCENTS, CATEGORIES, TYPES, type Category } from './constants';
import { toPhoto } from './images';
import type { RawArticle } from './query';

const categories = Object.keys(CATEGORIES) as [Category, ...Category[]];

// The panel already checks all of this. This is the lock on the door: if something
// wrong still gets through, the build stops and the site that is online stays as it is.
const rules = z.object({
  title: z.string().min(1),
  intro: z.string().min(1).max(160),
  type: z.enum(TYPES),
  category: z.enum(categories),
  accent: z.enum(ACCENTS),
  sources: z.array(z.object({ name: z.string().min(1), url: z.url({ protocol: /^https?$/ }) })).min(1),
  body: z.array(z.object({ _type: z.string() }).loose()).min(1),
});
const looseRules = rules.extend({
  title: z.string().default('Untitled'),
  intro: z.string().default(''),
  type: z.enum(TYPES).catch('News'),
  category: z.enum(categories).catch('Apple'),
  accent: z.enum(ACCENTS).catch('coral'),
  sources: z.array(z.object({ name: z.string().default(''), url: z.string().default('') })).default([]),
  body: rules.shape.body.element.array().default([]),
});

/** Turns what is in Sanity into what a page shows. `loose` accepts an unfinished draft. */
export function toArticle(raw: RawArticle, slug: string, siteName: string, loose = false) {
  const date = new Date(raw.publishAt ?? (loose ? Date.now() : raw._createdAt));
  const parsed = (loose ? looseRules : rules).safeParse(raw);
  if (!parsed.success) throw new Error(`Article "${raw.title ?? slug}" is not complete:\n${z.prettifyError(parsed.error)}`);
  const { intro, body, ...fields } = parsed.data;
  const cover = toPhoto(raw.cover);
  if (!loose) {
    if (!cover) throw new Error(`Article "${raw.title}" has no cover image with alt text.`);
    if (/\[\s*check\s*\]/i.test(JSON.stringify(raw))) throw new Error(`Article "${raw.title}" still contains [CHECK].`);
  }
  const slides = (raw.slides ?? []).flatMap((slide, index, all) =>
    toPhoto(slide, slide.alt?.trim() || `Slide ${index + 1} of ${all.length}`) ?? []);
  const updated = raw.updatedAt ? new Date(raw.updatedAt) : undefined;
  const { author } = raw;
  return {
    /** The last part of the link: /news/<id> */
    id: slug,
    key: raw._id.replace(/^drafts\./, ''),
    oldSlugs: raw.previousSlugs ?? [],
    blocks: body as NonNullable<RawArticle['body']>,
    data: {
      ...fields,
      description: intro,
      date,
      updated: updated && updated > date ? updated : undefined,
      cover,
      slides: slides.length ? slides : undefined,
      tags: raw.tags ?? [],
      /** No author chosen: then the site itself is the author. */
      author: {
        name: author?.name?.trim() || siteName,
        isSite: !author?.name?.trim() || author.name.trim() === siteName,
        role: author?.role?.trim(),
        bio: author?.bio?.trim(),
        photo: toPhoto(author?.photo, author?.name),
        links: (author?.links ?? []).filter((link) => link.label && link.url),
      },
      tiktokUrl: raw.tiktokUrl,
      imageCredits: [...new Set([raw.cover?.credit, slides.length ? raw.slidesCredit : undefined].filter((c) => c?.trim()))].join('. ') || undefined,
      /** Only in a preview, never online. */
      draft: loose && (raw._id.startsWith('drafts.') || date.getTime() > Date.now()),
    },
  };
}
export type Article = ReturnType<typeof toArticle>;

/** All words in the blocks, without field names and links. */
function wordsIn(value: unknown): number {
  if (Array.isArray(value)) return value.reduce((sum: number, item) => sum + (typeof item === 'string' ? count(item) : wordsIn(item)), 0);
  if (!value || typeof value !== 'object') return 0;
  return Object.entries(value).reduce((sum, [key, item]) =>
    sum + (typeof item === 'string' ? (['text', 'caption', 'title'].includes(key) ? count(item) : 0) : key === 'marks' ? 0 : wordsIn(item)), 0);
}
const count = (text: string) => text.split(/\s+/).filter(Boolean).length;
export const readingMinutes = (article: Article) => Math.max(1, Math.round(wordsIn(article.blocks) / 220));
