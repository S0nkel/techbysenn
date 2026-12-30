import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, to, type Category, type NavItem } from '../site';
import { getUpcomingEvents } from './events';

export type Article = CollectionEntry<'news'>;

/**
 * The only way pages may read articles.
 * Drafts are visible while working locally and never in the online version.
 */
export async function getArticles(): Promise<Article[]> {
  const all = await getCollection('news');

  for (const article of all) {
    const text = `${JSON.stringify(article.data)} ${article.body ?? ''}`;
    if (!article.data.draft && text.includes('[CHECK]')) {
      throw new Error(
        `"${article.id}" still contains [CHECK]. Verify that fact, or set draft: true.`,
      );
    }
  }

  return all
    .filter((article) => import.meta.env.DEV || !article.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

export const articleUrl = (article: Article) => to(`/news/${article.id}`);

/** Only categories that have at least one article. */
export async function getUsedCategories(): Promise<{ name: Category; slug: string }[]> {
  const used = new Set((await getArticles()).map((article) => article.data.category));
  return (Object.keys(CATEGORIES) as Category[])
    .filter((name) => used.has(name))
    .map((name) => ({ name, slug: CATEGORIES[name] }));
}

export async function getMenu(): Promise<NavItem[]> {
  const menu: NavItem[] = (await getUsedCategories()).map(({ name, slug }) => ({ label: name, href: to(`/${slug}`) }));
  if (getUpcomingEvents().length > 0) menu.push({ label: 'Calendar', href: to('/calendar') });
  return menu;
}

/** Same category first, then the same type, then the newest. */
export function getRelated(article: Article, all: Article[], count = 3): Article[] {
  const score = (other: Article) =>
    (other.data.category === article.data.category ? 2 : 0) +
    (other.data.type === article.data.type ? 1 : 0);
  return all
    .filter((other) => other.id !== article.id)
    .sort((a, b) => score(b) - score(a) || b.data.date.getTime() - a.data.date.getTime())
    .slice(0, count);
}

export const readingMinutes = (article: Article) =>
  Math.max(1, Math.round((article.body ?? '').split(/\s+/).filter(Boolean).length / 220));

export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
