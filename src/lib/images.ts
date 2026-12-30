import type { RawImage } from './sanity';

export type Photo = { src: string; width: number; height: number; alt: string; cutout: boolean };

const MAX = 2000;

/**
 * Photos come from Sanity while building and are saved in our own site,
 * so a visitor's browser never contacts Sanity.
 */
export function toPhoto(image: RawImage | undefined, alt = image?.alt?.trim()): Photo | undefined {
  if (!image?.url || !image.width || !image.height || !alt) return undefined;
  const scale = Math.min(1, MAX / image.width);
  const usual = /\.(png|jpe?g|webp)$/i.test(image.url);
  return {
    src: `${image.url}?w=${Math.round(image.width * scale)}&fit=max${usual ? '' : '&fm=jpg'}`,
    width: Math.round(image.width * scale),
    height: Math.round(image.height * scale),
    alt,
    // A PNG without a background is a cut-out device; a normal screenshot is not.
    cutout: /\.png$/i.test(image.url) && image.opaque === false,
  };
}

/** The sizes we make of a photo: never larger than the photo itself. */
export const widthsFor = (photo: Photo, widths: number[], max: number) =>
  widths.filter((width) => width < photo.width).concat(Math.min(photo.width, max));
