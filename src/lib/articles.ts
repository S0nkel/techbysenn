import { z } from 'astro/zod';
import { ACCENTS, CATEGORIES, TYPES, to, type Category, type NavItem } from '../site';
import { getUpcomingEvents } from './events';
import { toPhoto } from './images';
import { content, showDrafts, type RawArticle } from './sanity';
export { formatDate, isoDay } from './dates';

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

function toArticle(raw: RawArticle, slug: string) {
  const date = new Date(raw.publishAt ?? raw._createdAt);
  const parsed = (showDrafts ? looseRules : rules).safeParse(raw);
  if (!parsed.success) throw new Error(`Article "${raw.title ?? slug}" is not complete:\n${z.prettifyError(parsed.error)}`);
  const { intro, body, ...fields } = parsed.data;
  const cover = toPhoto(raw.cover);
  if (!showDrafts) {
    if (!cover) throw new Error(`Article "${raw.title}" has no cover image with alt text.`);
    if (/\[\s*check\s*\]/i.test(JSON.stringify(raw))) throw new Error(`Article "${raw.title}" still contains [CHECK].`);
  }
  const slides = (raw.slides ?? []).flatMap((slide, index, all) =>
    toPhoto(slide, slide.alt?.trim() || `Slide ${index + 1} of ${all.length}`) ?? []);
  const updated = raw.updatedAt ? new Date(raw.updatedAt) : undefined;
  return {
    /** The last part of the link: /news/<id> */
    id: slug,
    key: raw._id.replace(/^drafts\./, ''),
    blocks: body as NonNullable<RawArticle['body']>,
    data: {
      ...fields,
      description: intro,
      date,
      updated: updated && updated > date ? updated : undefined,
      cover,
      slides: slides.length ? slides : undefined,
      tags: raw.tags ?? [],
      tiktokUrl: raw.tiktokUrl,
      imageCredits: [...new Set([raw.cover?.credit, slides.length ? raw.slidesCredit : undefined].filter((c) => c?.trim()))].join('. ') || undefined,
      /** Only possible with SANITY_DRAFTS=1. */
      draft: showDrafts && (raw._id.startsWith('drafts.') || date.getTime() > Date.now()),
    },
  };
}
export type Article = ReturnType<typeof toArticle>;

function load(): Article[] {
  // A scheduled article waits here until its time has come.
  const due = content.articles
    .filter((raw) => showDrafts || !raw.publishAt || Date.parse(raw.publishAt) <= Date.now())
    .sort((a, b) => (a.publishAt ?? a._createdAt).localeCompare(b.publishAt ?? b._createdAt) || a._id.localeCompare(b._id));
  const used = new Set<string>();
  return due
    .map((raw) => {
      // Two articles with the same link: the oldest keeps it.
      let slug = raw.slug;
      for (let n = 2; used.has(slug); n++) slug = `${raw.slug}-${n}`;
      used.add(slug);
      return toArticle(raw, slug);
    })
    .reverse();
}
const articles = load();

/** The only way pages may read articles: newest first, and only what may be online. */
export const getArticles = () => articles;

export const articleUrl = (article: Article) => to(`/news/${article.id}`);

/** The choices from Startpagina in the panel. What is not online is skipped. */
export function getHome() {
  const find = (key?: string) => articles.find((article) => article.key === key);
  const featured = find(content.home?.featured) ?? articles[0];
  const picks = (content.home?.picks ?? []).flatMap((key) => find(key) ?? []).filter((article) => article !== featured).slice(0, 4);
  return { featured, picks, rest: articles.filter((article) => article !== featured && !picks.includes(article)) };
}

/** Only categories that have at least one article. */
export function getUsedCategories(): { name: Category; slug: string }[] {
  const used = new Set(articles.map((article) => article.data.category));
  return categories.filter((name) => used.has(name)).map((name) => ({ name, slug: CATEGORIES[name] }));
}

export function getMenu(): NavItem[] {
  const menu: NavItem[] = getUsedCategories().map(({ name, slug }) => ({ label: name, href: to(`/${slug}`) }));
  if (getUpcomingEvents().length > 0) menu.push({ label: 'Calendar', href: to('/calendar') });
  return menu;
}

/** Same category first, then shared tags and the same type, then the newest. */
export function getRelated(article: Article, count = 3): Article[] {
  const tags = new Set(article.data.tags.map((tag) => tag.toLowerCase()));
  const score = (other: Article) =>
    (other.data.category === article.data.category ? 2 : 0) +
    (other.data.type === article.data.type ? 1 : 0) +
    other.data.tags.filter((tag) => tags.has(tag.toLowerCase())).length;
  return articles
    .filter((other) => other !== article)
    .sort((a, b) => score(b) - score(a) || b.data.date.getTime() - a.data.date.getTime())
    .slice(0, count);
}

/** All words in the blocks, without field names and links. */
function wordsIn(value: unknown): number {
  if (Array.isArray(value)) return value.reduce((sum: number, item) => sum + (typeof item === 'string' ? count(item) : wordsIn(item)), 0);
  if (!value || typeof value !== 'object') return 0;
  return Object.entries(value).reduce((sum, [key, item]) =>
    sum + (typeof item === 'string' ? (['text', 'caption', 'title'].includes(key) ? count(item) : 0) : key === 'marks' ? 0 : wordsIn(item)), 0);
}
const count = (text: string) => text.split(/\s+/).filter(Boolean).length;
export const readingMinutes = (article: Article) => Math.max(1, Math.round(wordsIn(article.blocks) / 220));
