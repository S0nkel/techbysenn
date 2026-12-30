/** Gewone functies zonder Sanity erin, zodat ze apart te testen zijn. */

export type Slug = {current?: string}
export type ArticleLike = {
  _id: string
  _updatedAt?: string
  publishAt?: string
  slug?: Slug
  lastSlug?: string
  previousSlugs?: string[]
}
export type Status = 'concept' | 'ingepland' | 'online'
export type Filter = 'concepten' | 'ingepland' | 'online' | 'alles'

export type Entry<T extends ArticleLike> = {
  id: string
  /** Wat je in het paneel bewerkt: het concept als dat er is. */
  doc: T
  published?: T
  status: Status
  /** Er zijn wijzigingen die bezoekers nog niet zien. */
  changed: boolean
}

export const publicId = (id: string) => id.replace(/^drafts\./, '')

export function toEntries<T extends ArticleLike>(docs: T[], now = Date.now()): Entry<T>[] {
  const byId = new Map<string, {draft?: T; published?: T}>()
  for (const doc of docs) {
    if (doc._id.startsWith('versions.')) continue
    const id = publicId(doc._id)
    const pair = byId.get(id) ?? {}
    if (doc._id.startsWith('drafts.')) pair.draft = doc
    else pair.published = doc
    byId.set(id, pair)
  }
  return [...byId].map(([id, {draft, published}]) => ({
    id,
    doc: (draft ?? published)!,
    published,
    status: !published
      ? 'concept'
      : published.publishAt && Date.parse(published.publishAt) > now
        ? 'ingepland'
        : 'online',
    changed: Boolean(draft && published),
  }))
}

export function filterEntries<T extends ArticleLike>(entries: Entry<T>[], filter: Filter): Entry<T>[] {
  const wanted = {concepten: 'concept', ingepland: 'ingepland', online: 'online'} as const
  const time = (entry: Entry<T>) => entry.doc.publishAt ?? entry.doc._updatedAt ?? ''
  const list = filter === 'alles' ? [...entries] : entries.filter((entry) => entry.status === wanted[filter])
  list.sort((a, b) => time(b).localeCompare(time(a)))
  // Wat het eerst online komt, staat bij Ingepland bovenaan.
  return filter === 'ingepland' ? list.reverse() : list
}

/**
 * Wat de publiceerknop zelf invult: de datum, het geheugen van oude links en,
 * als het artikel al online stond, de datum van de wijziging.
 */
export function fieldsForPublish(draft: ArticleLike, published?: ArticleLike | null, now = new Date()) {
  const wasOnline = Boolean(published?.publishAt && Date.parse(published.publishAt) <= now.getTime())
  const slug = draft.slug?.current ?? ''
  const old = new Set(draft.previousSlugs ?? [])
  if (draft.lastSlug && draft.lastSlug !== slug) old.add(draft.lastSlug)
  old.delete(slug)
  return {
    publishAt: draft.publishAt || now.toISOString(),
    lastSlug: slug,
    previousSlugs: [...old],
    ...(wasOnline ? {updatedAt: now.toISOString()} : {}),
  }
}

export function toSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}

/** Zoekt overal in een document, ook in blokken en bij foto's, naar [CHECK]. */
export function hasCheck(value: unknown): boolean {
  if (typeof value === 'string') return /\[\s*check\s*\]/i.test(value)
  if (Array.isArray(value)) {
    // Een woord kan over stukjes vet en gewoon verdeeld zijn.
    const joined = value.map((v) => (v && typeof v === 'object' && v._type === 'span' ? v.text : '')).join('')
    return hasCheck(joined) || value.some(hasCheck)
  }
  if (value && typeof value === 'object') return Object.values(value).some(hasCheck)
  return false
}

/** Staat er echt tekst in, dus niet alleen een foto of een lege regel? */
export function hasText(blocks: unknown): boolean {
  if (!Array.isArray(blocks)) return false
  return blocks.some(
    (block) =>
      block?._type === 'block' &&
      block.children?.some((child: {text?: string}) => child.text?.trim()),
  )
}

export function videoPlatform(url: string | undefined): 'youtube' | 'tiktok' | undefined {
  let host: string
  try {
    const parsed = new URL(url ?? '')
    if (parsed.protocol !== 'https:') return undefined
    host = parsed.hostname.replace(/^(www|m|vm|vt)\./, '')
  } catch {
    return undefined
  }
  if (host === 'youtube.com' || host === 'youtu.be') return 'youtube'
  if (host === 'tiktok.com') return 'tiktok'
  return undefined
}
