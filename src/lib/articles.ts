import { CATEGORIES, SITE, to, type Category, type NavItem } from '../site';
import { getUpcomingEvents } from './events';
import { toArticle, type Article } from './model';
import { content, showDrafts } from './sanity';
export { formatDate, isoDay } from './dates';
export type { Article } from './model';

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
      return toArticle(raw, slug, SITE.name, showDrafts);
    })
    .reverse();
}
const articles = load();

/** The only way pages may read articles: newest first, and only what may be online. */
export const getArticles = () => articles;

export const articleUrl = (article: Article) => to(`/news/${article.id}`);

/** Old links that must lead to the new one: from "old" to the article. */
export function getRedirects(): { from: string; article: Article }[] {
  const taken = new Set(articles.map((article) => article.id));
  return articles.flatMap((article) =>
    article.oldSlugs.filter((from) => !taken.has(from) && taken.add(from)).map((from) => ({ from, article })));
}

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
  return (Object.keys(CATEGORIES) as Category[]).filter((name) => used.has(name)).map((name) => ({ name, slug: CATEGORIES[name] }));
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
