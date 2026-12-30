import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { ACCENTS, CATEGORIES, TYPES, type Category } from './site';

const categories = Object.keys(CATEGORIES) as [Category, ...Category[]];
const httpsUrl = z.url({ protocol: /^https$/, error: 'Use a full link that starts with https://' });

const news = defineCollection({
  // One folder per article. The folder name becomes the link: /news/<folder>
  loader: glob({
    base: './src/content/news',
    pattern: '*/index.md',
    generateId: ({ entry }) => entry.split('/')[0]!,
  }),
  schema: ({ image }) =>
    z
      .strictObject({
        title: z.string().min(1).max(80),
        description: z.string().min(1).max(160, 'Keep the description under 160 characters'),
        date: z.date(),
        updated: z.date().optional(),
        type: z.enum(TYPES),
        category: z.enum(categories),
        // Without a cover, the site shows a plain color surface.
        cover: image().optional(),
        coverAlt: z.string().min(1).optional(),
        accent: z.enum(ACCENTS),
        sources: z
          .array(z.strictObject({ name: z.string().min(1), url: httpsUrl }))
          .min(1, 'Add at least one source'),
        imageCredits: z.string().min(1).optional(),
        slides: z
          .array(z.strictObject({ src: image(), alt: z.string().min(1) }))
          .min(1)
          .optional(),
        tiktokUrl: httpsUrl
          .refine((url) => /^(www\.|vm\.)?tiktok\.com$/.test(new URL(url).hostname), 'This is not a TikTok link')
          .optional(),
        editorsPick: z.boolean().default(false),
        // Forgetting this field must never publish something by accident.
        draft: z.boolean().default(true),
      })
      .superRefine((article, ctx) => {
        const problem = (path: string, message: string) =>
          ctx.addIssue({ code: 'custom', path: [path], message });

        if (article.cover && !article.coverAlt)
          problem('coverAlt', 'Describe the cover image in coverAlt');
        if ((article.cover || article.slides) && !article.imageCredits)
          problem('imageCredits', 'Say who made the images in imageCredits');
        if (article.updated && article.updated < article.date)
          problem('updated', 'updated cannot be earlier than date');
      }),
});

export const collections = { news };
