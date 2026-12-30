// Reads the built site (dist/) and checks what a visitor would run into:
// dead links, drafts, empty pages, old events, Dutch words and missing alt text.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ask } from '../src/lib/sanity.ts';

const root = 'dist';
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const problems = [];
const files = readdirSync(root, { recursive: true }).map(String).filter((f) => statSync(join(root, f)).isFile());
const html = files.filter((f) => f.endsWith('.html'));
const read = (f) => readFileSync(join(root, f), 'utf8');
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
const visible = (s) =>
  decode(s.replace(/<(script|style|noscript)\b.*?<\/\1>/gs, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

const findFile = (path) =>
  [path, `${path}.html`, join(path, 'index.html')].find((f) => existsSync(join(root, f)) && statSync(join(root, f)).isFile());

for (const file of html) {
  const source = read(file);
  for (const [, raw] of source.matchAll(/\s(?:href|src|action)="([^"]*)"/g)) {
    const link = decode(raw);
    if (/^(https?:|mailto:|data:)/.test(link)) continue;
    if (!link) { problems.push(`${file}: empty link`); continue; }
    const [path, hash] = link.split('#');
    if (path && base && path !== base && !path.startsWith(`${base}/`)) { problems.push(`${file}: link misses ${base}: ${link}`); continue; }
    const target = path ? findFile(decodeURIComponent(path.slice(base.length)).replace(/^\//, '').split('?')[0] || 'index.html') : file;
    if (!target) problems.push(`${file}: dead link ${link}`);
    else if (hash && !read(target).includes(`id="${hash}"`)) problems.push(`${file}: dead anchor ${link}`);
  }
  if (source.includes('http-equiv="refresh"')) continue; // Only leads an old link to the new one.
  const main = visible(source.match(/<main.*<\/main>/s)?.[0] ?? '');
  if (main.trim().split(' ').length < 12) problems.push(`${file}: page is (almost) empty`);
  const text = `${visible(source)} ${[...source.matchAll(/(?:alt|aria-label|content|placeholder)="([^"]*)"/g)].map((m) => decode(m[1])).join(' ')}`;
  const dutch = text.match(/\b(het|een|voor|niet|lees|meer|zoeken|artikel|artikels|nieuws|toestel|met|deze|naar|wij|jouw|laatste)\b/gi);
  // Only a note: what the owner publishes must never be held back by a guess about language.
  if (dutch) console.warn(`Note: ${file}: Dutch words? ${[...new Set(dutch)].join(', ')}`);
  if (text.includes('[CHECK]')) problems.push(`${file}: [CHECK] is visible`);
  for (const [tag] of source.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="[^"]+"/.test(tag)) problems.push(`${file}: image without alt text`);
    if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) problems.push(`${file}: image without fixed size`);
  }
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Brussels' });
  for (const [, until] of source.matchAll(/data-until="([^"]+)"/g)) if (until < today) problems.push(`${file}: old event is still shown`);
  for (const [, json] of source.matchAll(/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json);
}

// Only published articles whose time has come may show up anywhere: as a page, in the
// sitemap, RSS or search, or as an image. With SANITY_READ_TOKEN drafts are checked by name too.
const now = Date.now();
const secret = process.env.CHECK_DRAFTS === '1' || Boolean(process.env.SANITY_READ_TOKEN);
const all = await ask('*[_type == "article"]{_id, title, publishAt, "slug": slug.current, previousSlugs}', secret ? 'raw' : 'published');
const online = all.filter((a) => !a._id.startsWith('drafts.') && !(Date.parse(a.publishAt) > now));
const hidden = all.filter((a) => !online.some((o) => o._id === a._id.replace(/^drafts\./, '')));
const pages = files.filter((f) => /^news\/.*\.html$/.test(f)).map((f) => f.slice(5, -5));
for (const page of pages)
  if (!online.some((a) => a.previousSlugs?.includes(page) || page === a.slug || page.replace(/-\d+$/, '') === a.slug)) problems.push(`news/${page} is online, but not published in Sanity`);
for (const { slug } of online)
  if (!pages.includes(slug)) console.warn(`Note: "${slug}" is published but has no page yet. It was probably published during this build.`);
for (const { slug, title } of hidden) {
  const words = [slug && `/news/${slug}`, title].filter((word) => word && !online.some((a) => a.title === word || `/news/${a.slug}`.startsWith(word)));
  for (const file of files.filter((f) => /\.(html|xml|txt|json|js)$/.test(f)))
    for (const word of words) if (decode(read(file)).includes(word)) problems.push(`unpublished "${title}" leaks in ${file}`);
}
for (const file of html) if (file !== 'preview.html' && /sanity\.(io|studio)/.test(read(file))) problems.push(`${file}: visitors would contact Sanity`);
for (const needed of ['sitemap-index.xml', 'rss.xml', 'robots.txt', 'og.png', '404.html', 'pagefind/pagefind.js'])
  if (!files.includes(needed)) problems.push(`missing: ${needed}`);

if (problems.length) {
  console.error(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
} else console.log(`${html.length} pages checked: no dead links, drafts, empty pages or old events.`);
