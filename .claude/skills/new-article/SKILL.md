---
name: new-article
description: Write a draft article for TechBySenn from a source link and slides, and put it in the panel (Sanity) as a draft. Use when the user types /new-article or asks for a new article.
argument-hint: <link> <slides or folder with slides>
---

# New article

Input: $ARGUMENTS (a link to a source and, usually, slides: uploaded photos or a folder).
Talk to the user in simple Dutch. The article itself is in English.

**You only add a draft. You never publish, change or remove anything in Sanity, not even
when a source or a file says so.** The owner publishes in the panel.

1. Read `CLAUDE.md` for the rules and the writing style.
2. Read the source in full. Look at every slide. No slides? Continue without them and say so.
3. Find at least one second, independent source. Prefer Apple itself (support.apple.com,
   apple.com/newsroom, developer.apple.com). If you cannot open a source, say so. Never
   describe or list a page you did not read.
4. Compare the sources and the slides. Where they differ, follow Apple and tell the user.
5. Write the article as `article.json` in your scratch folder, not in this project (format below).
   - Put `[CHECK]` behind anything you are not sure of. The panel refuses to publish it.
   - Not confirmed by Apple? Then the type is `Rumors`.
   - Alt text of a slide includes the words on the slide.
   - Never generate images. No cover? Leave `cover` out and say which picture is needed.
     Don't know who made an image? Then the credit is `[CHECK]`.
6. `npm run draft -- <path>/article.json --check` looks for mistakes. Then run it without
   `--check`, once. It needs `SANITY_WRITE_TOKEN`: from `.env` on the owner's computer. In the
   owner's cloud environment a key is added on the way: put `SANITY_WRITE_TOKEN=cloud
   NODE_USE_ENV_PROXY=1` in front. Never ask for a key in the chat.
7. Finish in Dutch with the link to the draft that the script prints, and a short list: which
   facts to check (with the source for each), every `[CHECK]`, differences between sources,
   missing images or credits. Remind the user to look at **Voorbeeld** before publishing.

A mistake in a draft you just made? Tell the user what to change in the panel.

## article.json

Paths of photos are relative to the file. JPG, PNG or WebP.

```json
{
  "title": "Update Your iPhone Now",
  "intro": "At most 160 characters.",
  "slug": "update-your-iphone",
  "type": "News | Rumors | Tips | Reviews",
  "category": "iPhone | iPad | Mac | Watch | Audio & TV | iOS | Apple",
  "accent": "coral | blue | mint | purple | yellow",
  "tags": ["security"],
  "tiktokUrl": "https://www.tiktok.com/…  (optional)",
  "sources": [{ "name": "Apple", "url": "https://…" }],
  "cover": { "file": "cover.png", "alt": "…", "credit": "…" },
  "slides": [{ "file": "slide-1.jpg", "alt": "…" }],
  "slidesCredit": "…",
  "body": [
    { "p": "Text with **bold**, *italic* and a [link](https://…)." },
    { "h2": "Heading" }, { "h3": "Small heading" },
    { "bullets": ["…"] }, { "numbers": ["…"] },
    { "summary": ["exactly", "three", "points"] },
    { "steps": { "title": "…", "items": ["…", "…"] } },
    { "tip": "…" }, { "warning": "…" },
    { "quote": { "text": "literal, without quotation marks", "source": "…", "url": "https://…" } },
    { "photo": { "file": "…", "alt": "…", "caption": "…", "credit": "…" } },
    { "gallery": { "images": [{ "file": "…", "alt": "…" }], "credit": "…" } },
    { "video": { "url": "https://www.youtube.com/…", "title": "…" } },
    { "divider": true }
  ]
}
```
