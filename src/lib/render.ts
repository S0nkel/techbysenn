import { toHTML, uriLooksSafe } from '@portabletext/to-html';
import { to, type Accent } from './constants';
import { formatDate, isoDay } from './dates';
import { toPhoto, type Photo } from './images';
import { readingMinutes, type Article } from './model';
import type { Block, RawImage } from './query';

/**
 * The article page as HTML. The website and the preview in the panel both use this,
 * so a preview always looks like the real thing. Only the photos differ, see PictureMaker.
 */
export type PictureOptions = { widths: number[]; max: number; sizes: string; eager?: boolean; class?: string };
export type PictureMaker = (photo: Photo, options: PictureOptions) => Promise<string>;

export const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const safeLink = (url: string) => (/^https?:\/\//.test(url) ? escape(url) : '#');

const icon = (path: string, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"></path></svg>`;
const RIGHT = 'M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5';
const LEFT = 'M19.5 12h-15M11 5.5 4.5 12l6.5 6.5';

/** Same look as ArrowButton.astro. */
const arrowButton = (href: string, label: string) =>
  `<a href="${safeLink(href)}" rel="noopener" class="group/arrow inline-flex items-center justify-between gap-4 rounded-full bg-raised py-2 pr-2 pl-6 text-base font-semibold text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08),0_8px_24px_rgb(0_0_0/0.07)]">${label}<span aria-hidden="true" class="inline-grid size-10 shrink-0 place-items-center rounded-full bg-go text-white transition-transform duration-300 group-hover/arrow:translate-x-0.5">${icon(RIGHT, 22)}</span></a>`;

async function gallery(slides: Photo[], accent: Accent, label: string, picture: PictureMaker) {
  const total = slides.length;
  const items = await Promise.all(slides.map(async (slide, index) =>
    `<li class="slide" aria-label="Slide ${index + 1} of ${total}">${await picture(slide, {
      widths: [360, 540, 720, 1080], max: 1440, sizes: '(min-width: 40rem) 24rem, 78vw', eager: index < 2, class: 'block h-auto w-full rounded-[1.75rem]',
    })}</li>`));
  const bar = `<div class="needs-script bar">
    <button type="button" class="prev" aria-label="Previous slide" disabled>${icon(LEFT, 22)}</button>
    <span class="dots" aria-hidden="true">${slides.map((_, index) => `<i${index === 0 ? ' class="on"' : ''}></i>`).join('')}</span>
    <span class="count" role="status"><span class="sr-only">Slide </span><b>1</b> of ${total}</span>
    <button type="button" class="next" aria-label="Next slide">${icon(RIGHT, 22)}</button>
  </div>`;
  return `<section class="gallery surface" data-accent="${accent}" aria-label="${label}" aria-roledescription="carousel">
    <ul class="track" tabindex="0" aria-label="${total} slides. Use the left and right arrow keys to move.">${items.join('')}</ul>${total > 1 ? bar : ''}
  </section>`;
}

const textHtml = (blocks: Block[]) =>
  toHTML(blocks as any, {
    components: {
      marks: {
        link: ({ children, value }) => {
          const href = String(value?.href ?? '');
          if (!uriLooksSafe(href)) return children;
          if (href.startsWith('/')) return `<a href="${escape(to(href))}">${children}</a>`;
          return `<a href="${escape(href)}"${href.startsWith('http') ? ' rel="noopener"' : ''}>${children}</a>`;
        },
      },
    },
    onMissingComponent: false,
  });

const list = (tag: 'ul' | 'ol', items: string[] | undefined) =>
  `<${tag}>${(items ?? []).map((item) => `<li>${escape(item)}</li>`).join('')}</${tag}>`;
const caption = (...parts: (string | undefined)[]) => {
  const text = parts.filter(Boolean).map((part) => escape(part!)).join(' · ');
  return text && `<figcaption>${text}</figcaption>`;
};
const isTikTok = (url: string) => /^https?:\/\/([\w-]+\.)*tiktok\.com(\/|$)/.test(url);

/** Every block from the panel, one after the other. */
export async function renderBlocks(blocks: Block[], accent: Accent, picture: PictureMaker): Promise<string> {
  // Text blocks that follow each other stay together, so that lists become one list.
  type Part = { text: Block[] } | { block: Block };
  const parts: Part[] = [];
  for (const block of blocks) {
    const last = parts.at(-1);
    if (block._type !== 'block') parts.push({ block });
    // An empty line in the panel is not a paragraph.
    else if (!block.children?.some((child: { text?: string }) => child.text?.trim())) continue;
    else if (last && 'text' in last) last.text.push(block);
    else parts.push({ text: [block] });
  }
  let galleries = 0;
  const wide = { widths: [360, 720, 1080], max: 1536, sizes: '(min-width: 50rem) 48rem, 92vw' };
  const html = parts.map(async (part) => {
    if ('text' in part) return textHtml(part.text);
    const { block } = part;
    switch (block._type) {
      case 'photo': {
        const photo = toPhoto(block as RawImage);
        return photo ? `<figure>${await picture(photo, wide)}${caption(block.caption, block.credit)}</figure>` : '';
      }
      case 'gallery': {
        const label = `Photos ${++galleries}`;
        const slides: Photo[] = (block.images ?? []).flatMap((image: any, index: number, all: unknown[]) =>
          toPhoto(image, image.alt?.trim() || `Slide ${index + 1} of ${all.length}`) ?? []);
        return slides.length ? `<figure>${await gallery(slides, accent, label, picture)}${caption(block.credit)}</figure>` : '';
      }
      case 'video': {
        if (!block.url) return '';
        const photo = toPhoto(block.image);
        return `<div class="box">${photo ? await picture(photo, wide) : ''}<p class="box-title">${escape(block.title ?? '')}</p>${arrowButton(block.url, isTikTok(block.url) ? 'Watch on TikTok' : 'Watch on YouTube')}</div>`;
      }
      case 'quote': {
        const source = escape(block.source ?? '');
        return `<figure><blockquote>“${escape(block.text ?? '')}”</blockquote><figcaption>${block.url ? `<a href="${safeLink(block.url)}" rel="noopener">${source}</a>` : source}</figcaption></figure>`;
      }
      case 'summary':
        return `<div class="box surface" data-accent="${accent}"><p class="box-title">Quick summary</p>${list('ul', block.points)}</div>`;
      case 'steps':
        return `<div class="steps">${block.title ? `<p class="box-title">${escape(block.title)}</p>` : ''}${list('ol', block.items)}</div>`;
      case 'callout': {
        const warning = block.tone === 'warning';
        return `<div class="box${warning ? ' warning' : ''}"><p class="box-title">${warning ? 'Watch out' : 'Tip'}</p><p class="whitespace-pre-line">${escape(block.text ?? '')}</p></div>`;
      }
      case 'divider':
        return '<hr>';
      default:
        return '';
    }
  });
  return (await Promise.all(html)).join('\n');
}

export type ArticleOptions = { picture: PictureMaker; email: string; url: string; formKey?: string };

/** A small form that is sent to the owner by Web3Forms. Without a key in the panel it is a link to email. */
function typoForm({ data }: Article, { email, url, formKey }: Omit<ArticleOptions, 'picture'>) {
  const subject = `Typo in "${data.title}"`;
  const look = 'inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-soft hover:text-ink';
  const label = `${icon('M4 20h4L19 9l-4-4L4 16zM13 7l4 4', 18)}Report a typo`;
  if (!formKey) {
    const mail = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${url}\n\nWhat is wrong:\n\nWhat it should be:\n`)}`;
    return `<p class="mt-6"><a href="${escape(mail)}" class="${look}">${label}</a></p>`;
  }
  const hidden = (name: string, value: string) => `<input type="hidden" name="${name}" value="${escape(value)}">`;
  const field = 'mt-2 block w-full rounded-2xl border border-line bg-page px-4 py-3 text-base font-normal text-ink';
  return `<details id="typo" class="mt-6">
    <summary class="${look} list-none [&::-webkit-details-marker]:hidden">${label}</summary>
    <form action="https://api.web3forms.com/submit" method="post" data-email="${escape(email)}" class="mt-3 grid gap-5 rounded-card bg-surface p-6 sm:p-8">
      ${hidden('access_key', formKey)}${hidden('subject', subject)}${hidden('from_name', 'TechBySenn website')}${hidden('page', url)}
      <input type="checkbox" name="botcheck" class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="font-semibold">What is wrong?<textarea name="wrong" required maxlength="1000" rows="3" class="${field}"></textarea></label>
      <label class="font-semibold">What should it be? <span class="font-normal text-soft">(optional)</span><textarea name="better" maxlength="1000" rows="2" class="${field}"></textarea></label>
      <div class="flex flex-wrap items-center gap-4">
        <button type="submit" class="h-12 cursor-pointer rounded-full bg-ink px-6 font-semibold text-page disabled:opacity-60">Send</button>
        <p role="status" class="font-medium"></p>
      </div>
      <p class="text-[0.95rem] text-soft">No name or email needed. Your message is delivered by Web3Forms. <a href="${escape(to('/privacy'))}" class="underline underline-offset-4">Privacy</a></p>
    </form>
  </details>`;
}

/** The whole article: from the title down to "Report a typo". */
export async function renderArticle(article: Article, { picture, email, url, formKey }: ArticleOptions): Promise<string> {
  const { data } = article;
  const { accent, cover } = data;
  const updated = data.updated && isoDay(data.updated) !== isoDay(data.date) ? data.updated : undefined;
  const heading = (text: string) => `<h2 class="text-xl font-extrabold tracking-[-0.03em]">${text}</h2>`;

  // Title, text and picture together in one colored frame. Smaller than the banner on the
  // homepage, so that a visitor who opens the story sees right away that something happened.
  const size = data.title.length > 40 ? 'text-[clamp(2.1rem,5vw,2.9rem)]' : 'text-[clamp(2.6rem,6.5vw,4rem)]';
  const look = cover?.cutout ? 'object-contain drop-shadow-[0_24px_32px_rgb(0_0_0/0.28)]' : 'rounded-3xl object-cover';

  return `
<a href="${escape(to('/'))}" data-pagefind-ignore class="mb-2 inline-flex min-h-11 items-center gap-2 font-semibold text-soft hover:text-ink">${icon(LEFT, 18)}All stories</a>
<header data-accent="${accent}" data-pagefind-meta="accent[data-accent]" class="surface glow relative flex flex-col p-6 sm:p-10 lg:min-h-[23rem] ${cover ? 'lg:pr-[40%]' : ''}">
  <i class="mesh" aria-hidden="true"></i>
  <p class="relative font-semibold">${data.type} · ${escape(data.category)}${data.draft ? '<span class="ml-2 rounded-full bg-ink px-3 py-1 text-sm text-page">Draft</span>' : ''}</p>
  <h1 class="display relative mt-3 max-w-[14ch] ${size}">${escape(data.title)}</h1>
  <p class="relative mt-4 max-w-[36rem] text-lg leading-snug font-medium sm:text-xl">${escape(data.description)}</p>
  ${cover ? `<div class="float relative mt-6 flex items-center justify-center lg:absolute lg:inset-y-10 lg:right-10 lg:mt-0 lg:w-[30%]">${await picture(cover, {
    widths: [320, 480, 640, 960, 1280], max: 1600, sizes: '(min-width: 64rem) 32rem, 80vw', eager: true,
    class: `mx-auto h-auto w-auto max-w-full max-h-44 sm:max-h-64 lg:max-h-full ${look}`,
  })}</div>` : ''}
  <p class="relative mt-auto pt-6 font-medium" data-pagefind-ignore>
    <time datetime="${isoDay(data.date)}">${formatDate(data.date)}</time> · ${readingMinutes(article)} min read
    ${updated ? `<span class="block">Updated <time datetime="${isoDay(updated)}">${formatDate(updated)}</time></span>` : ''}
  </p>
</header>
${data.type === 'Rumors' ? '<p class="mt-5 rounded-card bg-ink px-6 py-5 text-lg font-semibold text-page sm:px-10">This is a rumor. Apple has not confirmed it.</p>' : ''}
${data.slides ? `<div class="mt-5">${await gallery(data.slides, accent, 'Slides', picture)}</div>` : ''}
<div class="mt-8 lg:mt-12">
<div class="prose max-w-none!">${await renderBlocks(article.blocks, accent, picture)}</div>
${data.tags.length ? `<ul class="mt-10 flex flex-wrap gap-2" aria-label="Tags">${data.tags.map((tag) => `<li class="rounded-full bg-surface px-4 py-2 text-[0.95rem] font-medium">#${escape(tag.replace(/^#/, ''))}</li>`).join('')}</ul>` : ''}
<div data-pagefind-ignore>
  <div class="mt-10 grid gap-6 border-t border-line pt-8 sm:grid-cols-2">
    <section>${heading('Sources')}<ul class="mt-2">${data.sources.map((source) => `<li><a href="${safeLink(source.url)}" rel="noopener" class="inline-block py-1.5 font-medium underline decoration-go decoration-2 underline-offset-4">${escape(source.name)}</a></li>`).join('')}</ul></section>
    ${data.imageCredits ? `<section>${heading('Images')}<p class="mt-3 text-soft">${escape(data.imageCredits)}</p></section>` : ''}
  </div>
  <div class="mt-8 flex flex-wrap items-center gap-3">
    <button type="button" id="share" data-title="${escape(data.title)}" class="needs-script inline-flex h-14 cursor-pointer items-center gap-3 rounded-full bg-ink px-6 font-semibold text-page">${icon('M12 15V3.5M7.5 7.5 12 3l4.5 4.5M5 12v7.5h14V12', 19)}<span role="status">Share</span></button>
    ${data.tiktokUrl ? arrowButton(data.tiktokUrl, 'See it on TikTok') : ''}
  </div>
  ${typoForm(article, { email, url, formKey })}
</div>
</div>`;
}
