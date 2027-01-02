---
paths:
  - "reader.html"
  - "assets/js/reader*.mjs"
  - "assets/css/pages/reader*.css"
  - "assets/js/bible-editions.mjs"
  - "assets/css/pages/bible-editions.css"
---

# The Reader: paper editions and eye comfort

`reader.html` + `assets/js/reader.mjs` open EPUB, PDF and text. Two parts live in their own files.

## Paper editions (`reader-pages.mjs`, `reader-editions.css`)

An edition (Display > Edition, `data-reader-edition` on `<html>`) sets a chapter as real pages that turn, with period type and paper.
Only `paperback70` exists here; the Bible reader has its own set on the same pages (`bible.md`, "Printings"), so check both after changing
`reader-pages.mjs`. To add one: an entry in `EDITIONS` (fonts to wait for, line spacing, paper grain), a `data-edition` button in
`reader.html`, and a block of `--rd-*` / `--bk-*` variables in the CSS for each page color (paper, sepia, dusk, night, ember).

- Pages are CSS columns in `#rdPage`, moved with `scrollLeft`. The chapter's DOM is never split, so search, highlights and read-aloud work
  unchanged. Anything new that moves the page must ask `pager.on` first and use `viewer.reveal(range)`, not `window.scrollTo`.
- With no edition `.rd-book` is `display: contents` and the scrolling reader is as it always was. Keep it that way.
- A place is saved as block + fraction. In an edition the fraction picks the page inside a long paragraph; without it a reload drifts back.
- `.rd-book` needs a plain `background-color`: `contrast-guard.js` reads that, not the textures, and turns the ink white without it.
- The turning leaf is a copy of only the blocks on that page. The browser test checks each copied line against the real one.
- Exact 1970s book faces (Caledonia, Bodoni Book, Futura) are commercial. Old Standard and Jost are the open matches; don't add unlicensed fonts.

## Eye comfort (`reader-comfort.mjs`, `reader-comfort.css`)

`#rdLight` is one color multiplied over the whole screen (warmth and dimming, PDFs included). Presets are in `LIGHTS`. Body text must stay
at 7:1 or better with the light applied, in every preset and edition. All of it is in the `reader:comfort` key, which is a setting, so it isn't synced.

Tests: `node --test tests/reader-comfort.test.mjs`, `npm run test:browser -- reader-editions`.
