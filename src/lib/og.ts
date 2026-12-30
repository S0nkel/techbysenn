import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { ACCENT_HEX, SITE, type Accent } from '../site';
import type { Article } from './articles';

const font = (weight: number) =>
  readFile(resolve(`node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`));

const box = (style: Record<string, unknown>, children?: unknown) => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

/** The article's cover, small enough for the share image. */
async function coverOf(article: Article) {
  const { cover } = article.data;
  if (!cover) return undefined;
  const response = await fetch(cover.src, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Could not load the cover of "${article.data.title}" (${response.status}).`);
  const { data, info } = await sharp(await response.arrayBuffer())
    .resize({ width: 460, height: 502, fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { src: `data:image/png;base64,${data.toString('base64')}`, width: info.width, height: info.height };
}

/** Draws the 1200 x 630 image that apps show when someone shares a link. */
export async function drawShareImage(title: string, accent: Accent, article?: Article) {
  const cover = article && (await coverOf(article));
  const size = title.length > 60 ? 64 : title.length > 36 ? 82 : 108;
  const image = box(
    {
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      padding: 64,
      alignItems: 'stretch',
      justifyContent: 'space-between',
      color: '#0b0b0c',
      fontFamily: 'Inter',
      backgroundImage: `linear-gradient(180deg, ${ACCENT_HEX[accent]} 0%, #ffffff 100%)`,
    },
    [
      box({ flexDirection: 'column', justifyContent: 'space-between', flexGrow: 1, flexBasis: 0 }, [
        box({ fontSize: size, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1 }, title),
        box({ alignItems: 'center', fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em' }, [
          box(
            { width: 60, height: 60, borderRadius: 60, marginRight: 20, background: '#05aa57', alignItems: 'center', justifyContent: 'center' },
            {
              type: 'svg',
              props: {
                width: 34, height: 34, viewBox: '0 0 24 24', fill: 'none', stroke: '#fff',
                'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
                children: { type: 'path', props: { d: 'M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5' } },
              },
            },
          ),
          SITE.name,
        ]),
      ]),
      ...(cover
        ? [box({ alignItems: 'center', marginLeft: 40 }, { type: 'img', props: { ...cover, style: { borderRadius: 24 } } })]
        : []),
    ],
  );
  const svg = await satori(image as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: [{ name: 'Inter', data: await font(800), weight: 800, style: 'normal' }],
  });
  return new Response(new Uint8Array(await sharp(Buffer.from(svg)).png({ palette: true }).toBuffer()), {
    headers: { 'Content-Type': 'image/png' },
  });
}
