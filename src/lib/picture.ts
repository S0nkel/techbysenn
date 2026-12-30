import { getImage } from 'astro:assets';
import { widthsFor } from './images';
import { escape, type PictureMaker } from './render';

/** Makes small, modern versions of a photo and saves them in our own site. */
export const picture: PictureMaker = async (photo, { widths, max, sizes, eager = false, class: classes = '' }) => {
  const make = (format: string) =>
    getImage({ src: photo.src, width: photo.width, height: photo.height, format, widths: widthsFor(photo, widths, max), sizes });
  const [avif, webp] = await Promise.all([make('avif'), make('webp')]);
  const source = (image: Awaited<ReturnType<typeof make>>, type: string) =>
    `<source srcset="${escape(image.srcSet.attribute)}" type="${type}" sizes="${escape(sizes)}">`;
  const fallback = await getImage({ src: photo.src, width: photo.width, height: photo.height, format: photo.cutout ? 'png' : 'jpg', widths: [Math.min(photo.width, 960)] });
  const file = fallback.srcSet.values[0]?.url ?? fallback.src;
  return `<picture class="contents">${source(avif, 'image/avif')}${source(webp, 'image/webp')}<img src="${escape(file)}" alt="${escape(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" class="${classes}"></picture>`;
};
