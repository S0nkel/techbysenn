/** Fixed choices. Nothing in this file asks Sanity for something, so it also works in the browser. */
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

/** The color of a category in the menu and on its own page. */
export const CATEGORY_ACCENT: Record<Category, Accent> = {
  iPhone: 'coral', iOS: 'blue', iPad: 'purple', Mac: 'mint', Watch: 'yellow', 'Audio & TV': 'purple', Apple: 'coral',
};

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
