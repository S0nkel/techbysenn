import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { ask } from './src/lib/sanity.ts';

// GitHub fills in the real address by itself while publishing (see
// .github/workflows/publish.yml), also when a custom domain is added later.
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Brussels' });
const calendarIsEmpty = (await ask(`count(*[_type == "event" && endDate >= "${today}"])`)) === 0;

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  // Photos from the panel are downloaded while building and served from our own site.
  image: { domains: ['cdn.sanity.io'] },
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      filter: (page) => !/\/search$/.test(page) && !(calendarIsEmpty && /\/calendar$/.test(page)),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
