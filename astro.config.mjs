import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// GitHub fills in the real address by itself while publishing (see
// .github/workflows/publish.yml), also when a custom domain is added later.
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

const today = new Date().toISOString().slice(0, 10);
const events = JSON.parse(readFileSync(new URL('./src/data/events.json', import.meta.url), 'utf8'));
const calendarIsEmpty = !events.some((event) => event.until >= today);

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      filter: (page) => !/\/search$/.test(page) && !(calendarIsEmpty && /\/calendar$/.test(page)),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
