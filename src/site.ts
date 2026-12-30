import { content } from './lib/sanity';

const { settings } = content;
if (!settings) throw new Error('Instellingen is not published in Sanity.');

/** Everything that describes the site as a whole. The owner edits this in the panel, under Instellingen. */
export const SITE = {
  name: settings.siteName,
  description: settings.description,
  tiktok: settings.tiktokUrl,
  handle: settings.tiktokUrl.match(/@[\w.]+/)?.[0] ?? 'TikTok',
  email: settings.email,
  disclaimer: `${settings.siteName} is an independent site and is not affiliated with Apple Inc.`,
};

export const TYPES = ['News', 'Rumors', 'Tips', 'Reviews'] as const;

/** Category name (as written in an article) and its address on the site. */
export const CATEGORIES = {
  iPhone: 'iphone',
  iOS: 'ios',
  iPad: 'ipad',
  Mac: 'mac',
  Watch: 'watch',
  'Audio & TV': 'audio-tv',
  Apple: 'apple',
} as const;

/** Light and dark versions for the pages are in src/styles/global.css. */
export const ACCENTS = ['coral', 'blue', 'mint', 'purple', 'yellow'] as const;
/** Used for the share images. Keep in step with global.css. */
export const ACCENT_HEX: Record<Accent, string> = {
  coral: '#FFB2A3',
  blue: '#62AAFA',
  mint: '#8CD6AA',
  purple: '#BEAAFA',
  yellow: '#FAD678',
};

export type ArticleType = (typeof TYPES)[number];
export type Category = keyof typeof CATEGORIES;
export type Accent = (typeof ACCENTS)[number];
export type NavItem = { label: string; href: string };

/** Makes a link on this site that also works when the site lives in a subfolder. */
export function to(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + path;
}
