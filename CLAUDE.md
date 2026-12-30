# TechBySenn

English Apple news site next to the TikTok account @techbysenn. The owner is not a
programmer: talk to them in simple Dutch. Everything visitors see is in English.

## Rules

- Never invent facts, quotes, numbers or anything about the owner. Unsure? Write
  `[CHECK]` and leave it a draft. Publishing with `[CHECK]` makes the build fail.
- Only the owner publishes. Claude only writes drafts (IDs that start with `drafts.`)
  and never publishes, changes or removes something in Sanity unless the owner asks.
- Keys never go in the code, Git or the chat. The site reads without a key.
- No AI-generated images. No Apple logo as site logo. No San Francisco web font.
- No trackers, cookies, accounts, view counts, database or paid services. Never
  embed TikTok, only link to it. If the site starts storing or sending anything, or
  moves to another host, the privacy page in the panel must change too.
- No empty pages, no empty categories, no dead links.

## Where things are

All texts and photos live in Sanity (project `r8ceqzox`, dataset `production`, which
is public). The owner edits them at https://techbysenn.sanity.studio. The site reads
them while it is built, so visitors never contact Sanity.

- `studio/`: the panel, in Dutch. `src/schema/` has every field with its rules,
  `src/ui/publishAction.tsx` the publish button. After a change: `npm test`,
  `npm run typecheck` and `npm run deploy` in `studio/`
- `src/lib/sanity.ts`: the only place that asks Sanity for content. A new field must
  be added to the schema and to the query here
- `src/lib/articles.ts`: `getArticles()` is the only way pages read articles; it
  leaves out drafts and scheduled articles, and stops the build when one is not complete
- `src/lib/events.ts`: calendar and the notice on top. `src/lib/pages.ts`: text pages
- `src/lib/render.ts`: the article page as HTML: title, cover, blocks, sources,
  "Report a typo". The site and the preview (`src/pages/preview.astro`) share it, so
  change the look of an article only here. `src/lib/model.ts` prepares the data
- `.github/workflows/publish.yml`: rebuilds on a push, when Sanity calls it (webhook) and on
  a schedule that GitHub often skips. Opens a GitHub issue when it fails. When an article is
  due within a day it starts `wait.yml`, which publishes on time
- `scripts/`: `npm run backup`, `npm run restore`, and `npm run draft`, which `/new-article` uses
- `HANDLEIDING.md`: for the owner, in Dutch, at most 2 pages. Keep it true
- `src/site.ts`: name and links (from the panel), categories. Use `to('/path')` for
  every internal link, because the site can live in a subfolder such as `/techbysenn`
- `src/styles/global.css`: colors (light and dark), type, cards
- `src/lib/typo.ts`: sends the "Report a typo" form to Web3Forms. Only shown when the panel has a
  key (Instellingen, `formKey`, public by design); otherwise the button opens an email
- `src/components/Buddy.astro` + `src/styles/buddy.css`: the little blue and white helper, with a pose per
  page. The owner wants it to match his photos (no glasses), so do not change its shape or colors unasked.
  Decoration only, never the logo or the favicon
- `src/styles/motion.css`: all color movement and animation. Only move transform and opacity, and never
  hide content that waits for an animation
- `src/components/SearchBox.astro` + `src/lib/search.ts`: live search, used by the window and by /search
- `src/styles/gallery.css` and `src/lib/gallery.ts`: the slide gallery, the signature part of the site
- `src/content/news/` and `src/data/events.json`: the old files, no longer used. They
  stay until the owner says they can go

## Writing style

Short, clear and human, as if explaining it to a friend. One idea per paragraph.
No hype words, almost no emoji, no vague slogans. Say who claims something. Explain
technical terms in the same sentence. Titles are short and say what it is about.

## Design

Calm, big and playful, one idea per card. Large rounded cards that fade from the
accent color to almost white. Very large bold Inter titles. The white bar with the
round green arrow (`ArrowButton`) is the only main button style. Dark mode has its own
colors. Motion is subtle and off with "reduce motion". Avoid gradient text, glass
effects, emoji as icons and rows of three identical cards.

## Before you say it is done

1. `npm run build` gives no errors or warnings
2. `npm test` passes (dead links, drafts, empty pages, old events, Dutch words,
   390/820/1440 px, light and dark, accessibility, search, filters, gallery)
3. `npm run test:drafts` passes (needs `SANITY_READ_TOKEN` in `.env`)
4. Look at the screenshots in `test-output/` yourself; tests miss ugly things
