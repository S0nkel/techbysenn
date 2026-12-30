import { clean, QUERY, type Content } from './query.ts';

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

export const content = clean(await ask<Content>(QUERY, showDrafts ? 'drafts' : 'published'));
