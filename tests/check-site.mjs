// Reads the built site (dist/) and checks what a visitor would run into:
// dead links, drafts, empty pages, old events, Dutch words and missing alt text.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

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
  const main = visible(source.match(/<main.*<\/main>/s)?.[0] ?? '');
  if (main.trim().split(' ').length < 12) problems.push(`${file}: page is (almost) empty`);
  const text = `${visible(source)} ${[...source.matchAll(/(?:alt|aria-label|content|placeholder)="([^"]*)"/g)].map((m) => decode(m[1])).join(' ')}`;
  const dutch = text.match(/\b(het|een|voor|niet|lees|meer|zoeken|artikel|artikels|nieuws|toestel|met|deze|naar|wij|jouw|laatste)\b/gi);
  if (dutch) problems.push(`${file}: Dutch words? ${[...new Set(dutch)].join(', ')}`);
  if (text.includes('[CHECK]')) problems.push(`${file}: [CHECK] is visible`);
  for (const [tag] of source.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="[^"]+"/.test(tag)) problems.push(`${file}: image without alt text`);
    if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) problems.push(`${file}: image without fixed size`);
  }
  const today = new Date().toISOString().slice(0, 10);
  for (const [, until] of source.matchAll(/data-until="([^"]+)"/g)) if (until < today) problems.push(`${file}: old event is still shown`);
  for (const [, json] of source.matchAll(/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json);
}

// A draft may not show up anywhere: not as a page, in the sitemap, RSS or search, nor as an image file.
const news = 'src/content/news';
for (const slug of readdirSync(news)) {
  const path = join(news, slug, 'index.md');
  if (!existsSync(path)) continue;
  const front = readFileSync(path, 'utf8').split(/^---$/m)[1] ?? '';
  const draft = !/^draft:\s*false\s*$/m.test(front);
  if (!draft) { if (!existsSync(join(root, 'news', `${slug}.html`))) problems.push(`${slug} is published but has no page`); continue; }
  const title = front.match(/^title:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? slug;
  const images = readdirSync(join(news, slug), { recursive: true }).map(String).filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f)).map((f) => f.split('/').pop().replace(/\.\w+$/, ''));
  for (const file of files) {
    if (file.includes(slug)) problems.push(`draft "${slug}" leaks as ${file}`);
    if (images.some((image) => file.startsWith(`_astro/${image}.`))) problems.push(`draft "${slug}" leaks an image: ${file}`);
    if (/\.(html|xml|txt|json)$/.test(file) && [slug, title].some((word) => decode(read(file)).includes(word))) problems.push(`draft "${slug}" leaks in ${file}`);
  }
}
for (const needed of ['sitemap-index.xml', 'rss.xml', 'robots.txt', 'og.png', '404.html', 'pagefind/pagefind.js'])
  if (!files.includes(needed)) problems.push(`missing: ${needed}`);

if (problems.length) {
  console.error(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
} else console.log(`${html.length} pages checked: no dead links, drafts, empty pages, old events or Dutch words.`);
