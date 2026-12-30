import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { articleUrl, getArticles } from '../lib/articles';
import { SITE, to } from '../site';

export async function GET(context: APIContext) {
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: new URL(to('/'), context.site).href,
    trailingSlash: false,
    items: (await getArticles()).map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.date,
      categories: [article.data.category, article.data.type],
      link: new URL(articleUrl(article), context.site).href,
    })),
    customData: '<language>en</language>',
  });
}
