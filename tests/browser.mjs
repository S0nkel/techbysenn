// Opens the site at three screen sizes, in light and dark, and reports every problem.
// Usage: npm test             (tests the built site; run "npm run build" first)
//        npm run test:drafts  (tests the local working version, drafts included; needs SANITY_READ_TOKEN in .env)
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { ask } from '../src/lib/sanity.ts';

const dev = process.argv.includes('--dev');
const port = Number(process.env.TEST_PORT) || (dev ? 4391 : 4392);
const folder = (process.env.BASE_PATH || '').replace(/\/$/, '');
const base = `http://localhost:${port}${folder}`;
const articles = dev
  ? (await ask('*[_type == "article" && defined(slug.current)].slug.current', 'drafts')).map((slug) => `/news/${slug}`)
  : readdirSync('dist', { recursive: true }).map(String).filter((f) => /^news\/.*\.html$/.test(f) && !readFileSync(`dist/${f}`, 'utf8').includes('http-equiv="refresh"')).map((f) => `/${f.replace('.html', '')}`);
const top = dev ? [] : readdirSync('dist').filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => `/${f.replace('.html', '')}`);
const pages = ['', ...top, ...articles];
const widths = [390, 820, 1440];
const out = `test-output/${dev ? 'dev' : 'built'}`;
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const problems = [];
mkdirSync(out, { recursive: true });

const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', dev ? 'dev' : 'preview', '--port', String(port), '--ignore-lock'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', ...(dev && { SANITY_DRAFTS: '1' }) },
});
let log = '';
server.stdout.on('data', (d) => (log += d));
server.stderr.on('data', (d) => (log += d));

const browser = await chromium.launch();
try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    up = await fetch(base).then((r) => r.ok, () => false);
    if (!up) await new Promise((r) => setTimeout(r, 500));
  }
  if (!up) throw new Error(`Server did not start:\n${log}`);
  // Let the local version prepare its files once, before several tabs ask for them.
  const warm = await browser.newPage();
  await warm.goto(base, { waitUntil: 'networkidle' });
  await warm.close();

  const runs = pages.flatMap((path) => widths.flatMap((width) => ['light', 'dark'].map((scheme) => ({ path, width, scheme }))));
  const test = async ({ path, width, scheme }) => {
    const where = `${path || '/'} ${width}px ${scheme}`;
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: scheme });
    page.setDefaultTimeout(8000);
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('404') && problems.push(`${where}: ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`${where}: ${e.message}`));
    page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/404') && problems.push(`${where}: ${r.status()} ${r.url()}`));
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `${out}/${path.replace(/\W+/g, '_') || 'home'}-${width}-${scheme}.png`, fullPage: true });

    const overflow = () => page.evaluate(() => {
      const limit = document.documentElement.clientWidth;
      return [...document.querySelectorAll('body *')]
        .filter((el) => !el.closest('.sr-only, .gallery .track') && el.getBoundingClientRect().right > limit + 1)
        .map((el) => `${el.tagName} "${el.textContent.trim().slice(0, 30)}"`);
    });
    for (const el of await overflow()) problems.push(`${where}: outside the screen: ${el}`);

    const tall = await page.evaluate(() => [...document.querySelectorAll('.surface picture img')].filter((img) => !img.closest('.gallery') && (img.getBoundingClientRect().top < img.closest('.surface').getBoundingClientRect().top - 1 || img.getBoundingClientRect().bottom > img.closest('.surface').getBoundingClientRect().bottom + 60)).length);
    if (tall) problems.push(`${where}: ${tall} cover(s) too big for the card`);

    const audit = async (state) => {
      await page.evaluate(axe);
      const { violations, incomplete } = await page.evaluate(() => window.axe.run());
      for (const v of violations) problems.push(`${where} ${state}: ${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);
      return incomplete;
    };
    await audit('page');

    // Mobile menu: opens, fits, closes with Escape and gives focus back.
    const summary = page.locator('#menu > summary');
    if (path === '' && await summary.count() && await summary.isVisible()) {
      await summary.focus();
      await page.keyboard.press('Enter');
      if (!(await page.locator('#menu nav').isVisible())) problems.push(`${where}: menu does not open`);
      for (const el of await overflow()) problems.push(`${where}: menu outside the screen: ${el}`);
      await page.screenshot({ path: `${out}/menu-${width}-${scheme}.png` });
      await audit('menu');
      await page.keyboard.press('Escape');
      if (await page.locator('#menu nav').isVisible()) problems.push(`${where}: Escape does not close the menu`);
      if (!(await summary.evaluate((el) => el === document.activeElement))) problems.push(`${where}: menu loses focus`);
    }

    // Dark mode switch: changes the page and is remembered.
    if (await page.locator('#theme-switch').count() && ['', '/links'].includes(path)) {
    const color = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await color();
    await page.click('#theme-switch');
    await page.waitForTimeout(800);
    const after = await color();
    if (before === after) problems.push(`${where}: dark mode switch does nothing`);
    await page.reload();
    if ((await color()) !== after) problems.push(`${where}: dark mode choice is forgotten`);
    await page.click('#theme-switch');
    await page.waitForTimeout(800);
    if ((await color()) !== before) problems.push(`${where}: dark mode switch does not go back`);
    if (await page.evaluate(() => localStorage.length)) problems.push(`${where}: choice is kept although it equals the device setting`);
    }
    await page.close();
  };
  // A few tabs at a time, so the computer stays usable.
  const queue = [...runs];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let run; (run = queue.shift());) await test(run);
  }));

  // Slide gallery: arrows, keyboard, counter, and it stops at both ends.
  for (const path of articles) for (const [width, calm] of [[390, 'no-preference'], [1440, 'reduce']]) {
    const where = `${path} gallery ${width}px`;
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: calm });
    page.setDefaultTimeout(8000);
    await page.goto(base + path, { waitUntil: 'networkidle' });
    // An article can also have galleries inside the text; the first one is tested.
    await page.evaluate(() => document.querySelectorAll('.gallery').forEach((g, i) => i && g.remove()));
    const total = await page.locator('.gallery .slide').count();
    if (total > 1) {
      const at = async (n, what) => page.waitForFunction((n) => document.querySelector('.gallery .count b').textContent === String(n), n, { timeout: 4000 }).catch(() => problems.push(`${where}: ${what} does not reach slide ${n}`));
      for (let i = 1; i < total; i++) await page.click('.gallery .next');
      await at(total, 'next arrow');
      await page.waitForTimeout(500);
      if (await page.locator('.gallery .next').isEnabled()) problems.push(`${where}: next arrow still works on the last slide`);
      const off = await page.evaluate(() => { const s = [...document.querySelectorAll('.gallery .slide')].at(-1).getBoundingClientRect(); return Math.abs(s.left + s.width / 2 - document.querySelector('.gallery').getBoundingClientRect().left - document.querySelector('.gallery').clientWidth / 2); });
      if (off > 3) problems.push(`${where}: last slide is ${off}px off center`);
      await page.locator('.gallery .track').focus();
      await page.keyboard.press('ArrowLeft');
      await at(total - 1, 'keyboard');
      await page.locator('.gallery').screenshot({ path: `${out}/gallery-${width}.png` });
    }
    await page.close();
  }

  if (!dev) {
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    // Every page opens directly and after a refresh.
    for (const path of pages.filter((p) => p !== '/404')) {
      const response = await page.goto(base + path);
      if (response.status() !== 200 || (await page.reload()).status() !== 200) problems.push(`${path}: does not open directly`);
    }
    const missing = await page.goto(`${base}/no-such-page`);
    if (missing.status() !== 404 || !(await page.locator('#q').isVisible())) problems.push('404 page does not work');
    await page.fill('#q', 'apple');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#results li').catch(() => problems.push('search finds nothing'));
    const link = await page.locator('#results a').first().getAttribute('href').catch(() => null);
    if (link && !(await page.goto(new URL(link, base).href)).ok()) problems.push(`search result is a dead link: ${link}`);
    // The search window: opens with the keyboard, searches while typing, and Escape closes it.
    await page.goto(base);
    await page.keyboard.press('/');
    await page.locator('#live-q').pressSequentially('app');
    await page.waitForSelector('#search-box .results a').catch(() => problems.push('search window finds nothing while typing'));
    await page.keyboard.press('ArrowDown');
    if (!(await page.evaluate(() => document.activeElement.matches('.results a')))) problems.push('search window: arrow keys do not work');
    await page.evaluate(axe);
    for (const v of (await page.evaluate(() => window.axe.run('#search-box'))).violations) problems.push(`search window: ${v.id}`);
    await page.keyboard.press('Escape');
    if (await page.locator('#search-box').isVisible()) problems.push('search window: Escape does not close it');
    await page.goto(`${base}/search?q=zzzzqqq`);
    await page.getByText('Nothing found').waitFor().catch(() => problems.push('search has no message for zero results'));

    await page.goto(base);
    const filters = page.locator('.stories [data-filter]');
    for (let i = 0; i < await filters.count(); i++) {
      const type = await filters.nth(i).getAttribute('data-filter');
      await filters.nth(i).click();
      const wrong = await page.locator('.stories .story:visible').evaluateAll((cards, type) => cards.filter((c) => type !== 'All' && c.dataset.type !== type).length, type);
      if (wrong || !(await page.locator('.stories .story:visible').count())) problems.push(`filter ${type} is wrong`);
    }
    // A click on the button, the picture or the empty corner of a card opens the story, not only the title.
    for (const [width, spot] of [[390, 'button'], [1440, 'button'], [1440, 'picture'], [1440, 'corner']]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base);
      const card = page.locator('.story').first();
      if (!(await card.count())) break;
      const target = { button: card.getByText('Read the story'), picture: card.locator('img').first(), corner: card }[spot];
      if (!(await target.count())) continue;
      await target.evaluate((el) => el.scrollIntoView({ block: 'center' })); // The picture floats, so waiting until it stands still takes forever.
      await page.waitForTimeout(900);
      const box = await target.boundingBox();
      if (spot === 'corner') await page.mouse.click(box.x + box.width - 60, box.y + 30);
      else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForURL(/\/news\//, { timeout: 4000 }).catch(() => problems.push(`${width}px: a click on the ${spot} of the first card does not open the story`));
    }
    await page.goto(base);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.click('#to-top');
    await page.waitForFunction(() => scrollY === 0, null, { timeout: 4000 }).catch(() => problems.push('Back to top does not work'));
    // Years from now, no event may still be shown as upcoming.
    await page.clock.setFixedTime(new Date('2099-01-01'));
    for (const path of ['', '/calendar']) {
      await page.goto(base + path);
      if (await page.locator('article[data-until]').count()) problems.push(`${path || '/'}: an old event is still shown`);
    }
  }

  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 900 }, colorScheme: 'dark' });
  const page = await plain.newPage();
  await page.goto(base);
  if (!(await page.locator('main h1').isVisible())) problems.push('no JavaScript: content is missing');
  if (await page.locator('#theme-switch').isVisible()) problems.push('no JavaScript: the switch is visible but cannot work');
  if (await page.locator('#menu').count()) await page.click('#menu > summary');
  if (await page.locator('#menu').count() && !(await page.locator('#menu nav').isVisible())) problems.push('no JavaScript: menu does not open');
} finally {
  await browser.close();
  server.kill();
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n- ${[...new Set(problems)].join('\n- ')}`);
  process.exitCode = 1;
} else console.log(`All checks passed (${dev ? 'local version' : 'built site'}). Screenshots: ${out}`);
