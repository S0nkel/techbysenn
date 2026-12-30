import { content } from './lib/sanity';

export * from './lib/constants';

const { settings } = content;
if (!settings) throw new Error('Instellingen is not published in Sanity.');

/** Everything that describes the site as a whole. The owner edits this in the panel, under Instellingen. */
export const SITE = {
  name: settings.siteName,
  description: settings.description,
  tiktok: settings.tiktokUrl,
  handle: settings.tiktokUrl.match(/@[\w.]+/)?.[0] ?? 'TikTok',
  email: settings.email,
  /** Public by design: it only allows sending a message to the owner. */
  formKey: settings.formKey,
  disclaimer: `${settings.siteName} is an independent site and is not affiliated with Apple Inc.`,
};

