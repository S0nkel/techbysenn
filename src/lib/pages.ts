import { content } from './sanity';

/** About, Contact and Privacy, as written in the panel under Pagina's. */
export function getPage(id: 'about' | 'contact' | 'privacy') {
  const page = content.pages.find((page) => page._id.replace(/^drafts\./, '') === id);
  if (!page?.heading || !page.body?.length) throw new Error(`The page "${id}" is not published in Sanity.`);
  return page;
}
