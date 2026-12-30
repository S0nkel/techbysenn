---
name: new-article
description: Write a draft article for TechBySenn from a source link and a folder with slides. Use when the user types /new-article or asks for a new article.
argument-hint: <link> <folder with slides>
---

# New article

> Articles now live in Sanity, not in `src/content/news/`. This command has not been
> adapted yet (phase 4). Until then: do not create files there, tell the user this and
> give the article as text to paste into the panel.

Input: $ARGUMENTS (a link to a source and, usually, a folder with slides).
Talk to the user in simple Dutch. The article itself is in English.

1. Read `CLAUDE.md` for the fields and the writing style.
2. Read the source in full. Look at every slide in the folder.
   If there is no folder, continue without slides and say so.
3. Find at least one second, independent source. Prefer Apple itself
   (support.apple.com, apple.com/newsroom, developer.apple.com). If you cannot
   open a source, say so. Never describe a page you did not read.
4. Compare the sources and the slides. Where they differ, follow Apple and tell
   the user about the difference.
5. Create `src/content/news/<short-name>/index.md`. The folder name becomes the
   link and must not change after publishing. Copy the slides into that folder as
   `slide-1.jpg`, `slide-2.jpg` and so on. Write alt text that includes the words
   on the slide.
6. Always set `draft: true`. Put `[CHECK]` behind anything you are not sure of.
   Not confirmed by Apple? Then the type is `Rumors`.
7. Never generate images. If there is no cover, leave out `cover` and `coverAlt`
   and say which picture is needed. If you don't know who made an image, write
   `imageCredits: "[CHECK]"`.
8. Run `npm run build`, `npm run check` and `npm run test:drafts`. Fix problems.
9. Finish with a short list in Dutch: which facts to check (with the source for
   each), every `[CHECK]`, differences between sources, missing images or credits,
   and how to view the draft (`npm run dev`).

Do not publish. Only set `draft: false` when the user says the article is approved.
