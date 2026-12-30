/** What we ask Sanity for. The panel uses ARTICLE_FIELDS too, for the preview. */
export type RawImage = { url?: string; width?: number; height?: number; opaque?: boolean; alt?: string; credit?: string; caption?: string };
export type Block = { _type: string; _key: string; [field: string]: any };
export type RawAuthor = { name?: string; role?: string; bio?: string; photo?: RawImage; links?: { label: string; url: string }[] };
export type RawArticle = {
  _id: string; _createdAt: string; title: string; intro: string; cover?: RawImage; body?: Block[];
  slides?: RawImage[]; slidesCredit?: string; tiktokUrl?: string; slug: string; type: string; category: string;
  tags?: string[]; accent: string; author?: RawAuthor; previousSlugs?: string[]; sources?: { name: string; url: string }[]; publishAt?: string; updatedAt?: string;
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

/** Everything a page needs to show one article. */
export const ARTICLE_FIELDS = `
    _id, _createdAt, title, intro, slidesCredit, tiktokUrl, "slug": slug.current, type, category, tags, accent,
    sources[]{name, url}, publishAt, updatedAt, previousSlugs,
    "author": author->{name, role, bio, links[]{label, url}, photo{${image}}},
    cover{${image}}, slides[]{${image}},
    body[]{..., _type == "photo" => {${image}}, _type == "video" => {"image": image{${image}}}, _type == "gallery" => {"images": images[]{${image}}}}
`;

export const QUERY = `{
  "articles": *[_type == "article" && defined(slug.current)]{${ARTICLE_FIELDS}},
  "events": *[_type == "event"]{name, startDate, endDate, dateText, status, note, sourceName, sourceUrl},
  "pages": *[_type == "page"]{_id, heading, description, body},
  "home": *[_type == "homepage"][0]{"featured": featured._ref, "picks": picks[]._ref, notice},
  "settings": *[_type == "settings"][0]{siteName, description, tiktokUrl, email}
}`;

/** GROQ gives null for an empty field. The rest of the site expects undefined. */
export function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clean) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null).map(([k, v]) => [k, clean(v)])) as T;
  return value;
}
