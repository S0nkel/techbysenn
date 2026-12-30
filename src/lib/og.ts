import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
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

/** The article's own cover file, as it was written in the Markdown file. */
async function coverOf(article: Article) {
  if (!article.data.cover || !article.filePath) return undefined;
  const source = await readFile(resolve(article.filePath), 'utf8');
  const path = source.match(/^cover:\s*["']?(.+?)["']?\s*$/m)?.[1];
  if (!path) return undefined;
  const { data, info } = await sharp(resolve(dirname(article.filePath), path))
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
