type Page = { url: string; excerpt: string; meta: Record<string, string | undefined> & { title: string } };
type Pagefind = {
  options(options: { baseUrl: string; excerptLength?: number }): Promise<void>;
  preload(words: string): Promise<void>;
  debouncedSearch(words: string, options?: object, wait?: number): Promise<{ results: { data(): Promise<Page> }[] } | null>;
};
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

let engine: Promise<Pagefind> | undefined;
/** The search index is only loaded when somebody is about to search. */
export const loadSearch = () =>
  (engine ??= import(/* @vite-ignore */ `${base}pagefind/pagefind.js`).then(async (module: Pagefind) => {
    await module.options({ baseUrl: base, excerptLength: 22 });
    return module;
  }));

function hit(page: Page, index: number) {
  const item = document.createElement('li');
  item.className = 'hit';
  item.style.setProperty('--i', String(index));
  if (page.meta.accent) item.dataset.accent = page.meta.accent;
  const link = document.createElement('a');
  link.href = page.url.replace(/\.html$/, '');
  link.className = 'flex items-center gap-4 rounded-3xl bg-surface p-3 sm:gap-5 sm:p-4';
  if (page.meta.accent && page.meta.image) {
    const thumb = document.createElement('span');
    thumb.className = 'thumb grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl p-2 sm:size-24';
    const image = document.createElement('img');
    image.src = page.meta.image;
    image.alt = '';
    image.className = 'max-h-full max-w-full rounded-lg object-contain';
    thumb.append(image);
    link.append(thumb);
  }
  const words = document.createElement('span');
  words.className = 'min-w-0 flex-1 py-1';
  const title = document.createElement('strong');
  title.className = 'block text-xl leading-tight font-extrabold tracking-[-0.03em]';
  title.textContent = page.meta.title;
  const text = document.createElement('span');
  text.className = 'mt-1 line-clamp-2 leading-snug';
  text.innerHTML = page.excerpt.replace(/^[\s·.,]+/, ''); // Made by Pagefind from this site's own text.
  words.append(title, text);
  link.append(words);
  item.append(link);
  return item;
}

type Parts = { input: HTMLInputElement; status: HTMLElement; list: HTMLElement; idle?: HTMLElement | null; none?: HTMLElement | null; limit?: number; changed?: (words: string) => void };

/** Searches with every letter you type. Used by the search window and by the search page. */
export function liveSearch({ input, status, list, idle, none, limit = 20, changed }: Parts) {
  async function search() {
    const words = input.value.trim();
    changed?.(words);
    if (idle) idle.hidden = words !== '';
    if (!words) {
      status.textContent = '';
      list.replaceChildren();
      if (none) none.hidden = true;
      return;
    }
    try {
      const found = await (await loadSearch()).debouncedSearch(words, {}, 90);
      if (!found) return; // A newer search has started.
      const pages = await Promise.all(found.results.slice(0, limit).map((result) => result.data()));
      if (input.value.trim() !== words) return;
      status.textContent = found.results.length
        ? `${found.results.length} ${found.results.length === 1 ? 'result' : 'results'} for “${words}”`
        : `Nothing found for “${words}”. Try a shorter word.`;
      if (none) none.hidden = pages.length > 0;
      list.replaceChildren(...pages.map(hit));
    } catch {
      engine = undefined;
      status.textContent = 'Search is not available right now. Please try again later.';
    }
  }
  input.addEventListener('input', search);
  input.addEventListener('focus', () => void loadSearch().catch(() => (engine = undefined)), { once: true });
  return search;
}
