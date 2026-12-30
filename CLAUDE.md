# TechBySenn

English Apple news site next to the TikTok account @techbysenn. The owner is not a
programmer: talk to them in simple Dutch. Everything visitors see is in English.

## Rules

- Never invent facts, quotes, numbers or anything about the owner. Unsure? Write
  `[CHECK]` and keep `draft: true`. Publishing with `[CHECK]` makes the build fail.
- Only the owner decides that an article goes from `draft: true` to `draft: false`.
- No AI-generated images. No Apple logo as site logo. No San Francisco web font.
- No trackers, cookies, accounts, view counts, database or paid services. Never
  embed TikTok, only link to it. If the site starts storing or sending anything, or
  moves to another host, update `src/pages/privacy.astro` too.
- No empty pages, no empty categories, no dead links.

## Where things are

- `src/content/news/<slug>/index.md`: articles, with their images next to them
- `src/content.config.ts`: the article schema
- `src/data/events.json`: calendar (`until` is the last day an item is shown)
- `src/site.ts`: name, links, categories. Use `to('/path')` for every internal link,
  because the site can live in a subfolder such as `/techbysenn`
- `src/lib/articles.ts`: `getArticles()` is the only way pages read articles; it
  leaves out drafts in the online version
- `src/styles/global.css`: colors (light and dark), type, cards
- `src/components/Gallery.astro`: the slide gallery, the signature part of the site

## Article fields

| Field | Rule |
|---|---|
| `title` | short, max. 80 characters |
| `description` | max. 160 characters |
| `date`, `updated` | `2026-12-21`; `updated` is optional |
| `type` | News, Rumors, Tips or Reviews. Rumors get a notice automatically |
| `category` | iPhone, iPad, Mac, Watch, Audio & TV, iOS or Apple |
| `cover`, `coverAlt` | optional together. A PNG is shown as a cut-out device, other files as a photo |
| `accent` | coral, blue, mint, purple or yellow |
| `sources` | list of `name` and `url`, at least one |
| `imageCredits` | required when there is a cover or slides |
| `slides` | optional list of `src` and `alt` |
| `tiktokUrl` | optional |
| `editorsPick` | true or false; the home page shows the two newest picks |
| `draft` | true unless the owner approved it |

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
3. `npm run test:drafts` passes
4. Look at the screenshots in `test-output/` yourself; tests miss ugly things
