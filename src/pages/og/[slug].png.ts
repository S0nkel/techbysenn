import type { APIRoute } from 'astro';
import { getArticles, type Article } from '../../lib/articles';
import { drawShareImage } from '../../lib/og';

export async function getStaticPaths() {
  return (await getArticles()).map((article) => ({ params: { slug: article.id }, props: { article } }));
}
export const GET: APIRoute<{ article: Article }> = ({ props }) =>
  drawShareImage(props.article.data.title, props.article.data.accent, props.article);
