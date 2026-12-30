/**
 * Reads everything the owner wrote in the panel (Sanity) while the site is built.
 * There is no key in here: without one, Sanity only hands out published texts.
 *
 * SANITY_DRAFTS=1 also shows drafts and scheduled articles, for local use only.
 * That needs SANITY_READ_TOKEN in .env.
 */
const PROJECT = 'r8ceqzox';
const DATASET = 'production';
const API = `https://${PROJECT}.api.sanity.io/v2026-12-01/data/query/${DATASET}`;

export const showDrafts = process.env.SANITY_DRAFTS === '1';
if (showDrafts && process.env.GITHUB_ACTIONS) throw new Error('Never publish the site with drafts in it.');

export type RawImage = { url?: string; width?: number; height?: number; opaque?: boolean; alt?: string; credit?: string; caption?: string };
export type Block = { _type: string; _key: string; [field: string]: any };
export type RawArticle = {
  _id: string; _createdAt: string; title: string; intro: string; cover?: RawImage; body?: Block[];
  slides?: RawImage[]; slidesCredit?: string; tiktokUrl?: string; slug: string; type: string; category: string;
  tags?: string[]; accent: string; sources?: { name: string; url: string }[]; publishAt?: string; updatedAt?: string;
};
export type RawEvent = {
  name: string; startDate: string; endDate: string; dateText?: string; status: string; note?: string;
  sourceName: string; sourceUrl: string;
};
export type RawPage = { _id: string; heading: string; description: string; body: Block[] };
export type Content = {
  articles: RawArticle[];
  events: RawEvent[];
  pages: RawPage[];
  home: { featured?: string; picks?: string[]; notice?: { text?: string; url?: string; endDate?: string } } | null;
  settings: { siteName: string; description: string; tiktokUrl: string; email: string } | null;
};

const image = `alt, credit, caption, "url": asset->url, "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height, "opaque": asset->metadata.isOpaque`;

const QUERY = `{
  "articles": *[_type == "article" && defined(slug.current)]{
    _id, _createdAt, title, intro, slidesCredit, tiktokUrl, "slug": slug.current, type, category, tags, accent,
    sources[]{name, url}, publishAt, updatedAt,
    cover{${image}}, slides[]{${image}},
    body[]{..., _type == "photo" => {${image}}, _type == "video" => {"image": image{${image}}}, _type == "gallery" => {"images": images[]{${image}}}}
  },
  "events": *[_type == "event"]{name, startDate, endDate, dateText, status, note, sourceName, sourceUrl},
  "pages": *[_type == "page"]{_id, heading, description, body},
  "home": *[_type == "homepage"][0]{"featured": featured._ref, "picks": picks[]._ref, notice},
  "settings": *[_type == "settings"][0]{siteName, description, tiktokUrl, email}
}`;

export async function ask<T>(query: string, perspective: 'published' | 'drafts' | 'raw' = 'published'): Promise<T> {
  const url = `${API}?perspective=${perspective}&query=${encodeURIComponent(query)}`;
  const token = perspective === 'published' ? undefined : process.env.SANITY_READ_TOKEN;
  let problem: unknown;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) return ((await response.json()) as { result: T }).result;
      problem = new Error(`Sanity answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) {
      problem = error;
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
  // The build stops here, so the version that is online now simply stays online.
  throw new Error('Could not read the texts from Sanity.', { cause: problem });
}

/** GROQ gives null for an empty field. The rest of the site expects undefined. */
function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clean) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null).map(([k, v]) => [k, clean(v)])) as T;
  return value;
}

export const content = clean(await ask<Content>(QUERY, showDrafts ? 'drafts' : 'published'));
