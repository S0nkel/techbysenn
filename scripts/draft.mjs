// node scripts/draft.mjs <article.json> [--check]
// Puts a new article in the panel as a DRAFT. It can only add a draft: it never publishes,
// changes or removes anything. The format is explained in .claude/skills/new-article/SKILL.md.
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { ACCENTS, CATEGORIES, TYPES as KINDS } from '../src/lib/constants.ts';
import { mutate, stop, TYPES, upload } from './sanity.mjs';

const file = process.argv[2];
if (!file) stop('Usage: node scripts/draft.mjs <article.json> [--check]');
const input = JSON.parse(readFileSync(file, 'utf8'));
const problems = [];
const need = (ok, message) => ok || problems.push(message);
const photos = [];
const key = () => randomUUID().slice(0, 12);
const web = (url) => /^https?:\/\/\S+$/.test(url ?? '');

/** Remembers a photo; it is uploaded later, when everything is correct. */
function photo(raw, extra = {}) {
  if (!raw) return undefined;
  const path = resolve(dirname(file), raw.file ?? '');
  need(raw.file && existsSync(path) && TYPES[extname(path).slice(1).toLowerCase()], `photo not found or not an image: ${raw.file}`);
  need(raw.alt?.trim(), `alt text is missing: ${raw.file}`);
  const image = { _type: 'image', ...extra, alt: raw.alt, ...(raw.credit && { credit: raw.credit }), ...(raw.caption && { caption: raw.caption }) };
  photos.push({ path, image });
  return image;
}

/** Text with **bold**, *italic* and [links](https://…). */
function text(value, style = 'normal', list) {
  const markDefs = [];
  const children = [];
  const add = (part, marks) => part && children.push({ _type: 'span', _key: key(), text: part, marks });
  let rest = 0;
  for (const match of value.matchAll(/\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    add(value.slice(rest, match.index), []);
    if (match[1]) add(match[1], ['strong']);
    else if (match[2]) add(match[2], ['em']);
    else {
      need(web(match[4]) || match[4].startsWith('/'), `not a valid link: ${match[4]}`);
      const mark = { _type: 'link', _key: key(), href: match[4] };
      markDefs.push(mark);
      add(match[3], [mark._key]);
    }
    rest = match.index + match[0].length;
  }
  add(value.slice(rest), []);
  return { _type: 'block', _key: key(), style, markDefs, children, ...(list && { listItem: list, level: 1 }) };
}

function block(raw) {
  const [name] = Object.keys(raw);
  const value = raw[name];
  const make = (fields) => [{ _type: name, _key: key(), ...fields }];
  switch (name) {
    case 'p': return [text(value)];
    case 'h2': case 'h3': return [text(value, name)];
    case 'bullets': return value.map((item) => text(item, 'normal', 'bullet'));
    case 'numbers': return value.map((item) => text(item, 'normal', 'number'));
    case 'summary': need(value.length === 3, 'a summary has exactly 3 points'); return make({ points: value });
    case 'steps': need(value.items?.length >= 2, 'steps need at least 2 items'); return make({ title: value.title, items: value.items });
    case 'tip': case 'warning': return [{ _type: 'callout', _key: key(), tone: name, text: value }];
    case 'quote': need(value.text && value.source, 'a quote needs text and source'); return make({ text: value.text, source: value.source, ...(value.url && { url: value.url }) });
    case 'photo': return [photo(value, { _type: 'photo', _key: key() })];
    case 'gallery': need(value.images?.length >= 2, 'a gallery needs at least 2 photos'); return make({ images: value.images.map((image) => photo(image, { _key: key() })), ...(value.credit && { credit: value.credit }) });
    case 'video': need(/^https:\/\/([\w-]+\.)*(youtube\.com|youtu\.be|tiktok\.com)\//.test(value.url) && value.title, 'a video needs a YouTube or TikTok url and a title'); return make({ url: value.url, title: value.title, ...(value.image && { image: photo(value.image) }) });
    case 'divider': return make({ style: 'line' });
    default: problems.push(`unknown block: ${name}`); return [];
  }
}

const known = ['title', 'intro', 'slug', 'type', 'category', 'tags', 'accent', 'tiktokUrl', 'sources', 'cover', 'slides', 'slidesCredit', 'body'];
for (const name of Object.keys(input)) need(known.includes(name), `unknown field: ${name}`);
need(input.title?.trim(), 'title is missing');
need(input.intro?.trim() && input.intro.length <= 160, `intro is missing or longer than 160 characters (${input.intro?.length ?? 0})`);
need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(input.slug ?? ''), 'slug: only small letters, numbers and dashes');
need(KINDS.includes(input.type), `type must be one of: ${KINDS.join(', ')}`);
need(input.category in CATEGORIES, `category must be one of: ${Object.keys(CATEGORIES).join(', ')}`);
need(ACCENTS.includes(input.accent), `accent must be one of: ${ACCENTS.join(', ')}`);
need(input.sources?.length && input.sources.every((s) => s.name && web(s.url)), 'at least one source with name and url is needed');
need(input.body?.length, 'body is missing');

const draft = {
  _id: `drafts.${randomUUID()}`,
  _type: 'article',
  title: input.title,
  intro: input.intro,
  slug: { _type: 'slug', current: input.slug },
  type: input.type,
  category: input.category,
  accent: input.accent,
  tags: input.tags ?? [],
  sources: (input.sources ?? []).map(({ name, url }) => ({ _type: 'source', _key: key(), name, url })),
  body: (input.body ?? []).flatMap(block),
  ...(input.tiktokUrl && { tiktokUrl: input.tiktokUrl }),
  ...(input.cover && { cover: photo(input.cover) }),
  ...(input.slides?.length && { slides: input.slides.map((slide) => photo(slide, { _type: 'slide', _key: key() })), slidesCredit: input.slidesCredit ?? '[CHECK]' }),
};
if (problems.length) stop(`Not saved:\n- ${problems.join('\n- ')}`);
if (process.argv.includes('--check')) { console.log('OK, nothing saved yet.'); process.exit(); }

const token = process.env.SANITY_WRITE_TOKEN;
if (!token) stop('SANITY_WRITE_TOKEN is missing, see .env.example.');
const dataset = process.env.SANITY_DATASET || 'production';
try {
  for (const { path, image } of photos) {
    const asset = await upload(dataset, readFileSync(path), TYPES[extname(path).slice(1).toLowerCase()], path.split('/').at(-1), token);
    image.asset = { _type: 'reference', _ref: asset._id };
  }
  // "create" fails when the ID exists, so nothing can be overwritten.
  await mutate(dataset, [{ create: draft }], token);
} catch (error) {
  stop(`Not saved: ${error.message}`);
}
console.log(`Draft saved: ${draft._id}\nhttps://techbysenn.sanity.studio/structure/artikels;concepten;${draft._id.slice(7)}`);
