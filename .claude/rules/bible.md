---
paths:
  - "bible.html"
  - "assets/js/bible-*"
  - "assets/css/bible-*"
  - "assets/css/components/bible-*"
  - "assets/data/bible/**"
  - "assets/images/bible/pictures/**"
  - "lessons/bible-studies/**"
---

# Bible reader

## Bible reader

`bible.html` + `assets/js/bible-reader.mjs` is the Bible's own reader (the library's
"The Holy Bible" spine opens it; reader.html does not). Text is all 66 books in BSB, KJV
and ASV (all public domain), generated into `assets/data/bible/` by `npm run build:bible`
from a pinned source; don't hand-edit those files. Progress is per-browser
(`bible:progress:v1`) and mirrored to `reader:pos:bible.html` so library shelves and My
Stuff list it. The homepage verse of the day links in via `bible.html#/go/<reference>`;
the library has a "The Holy Bible" card under the collection cards.

Every lesson in `lessons/bible-studies/` loads `assets/js/bible-quicklink.js` (add it to new
Bible lessons, after lesson-print-button.js). It adds a 📖 Bible pill to the header (look up
a passage, continue reading, open the lesson's book) and links scripture references in the
lesson text ("Daniel 2:31–45", "1 Kings 18") to a passage peek with a link on to the reader.
Link to a passage from lesson JS with `<a data-bible-ref href="../../bible.html#/go/John 3:16">`
rather than to an outside Bible site. `data-bible-ref-skip` opts an element out.

## Pictures in the reader

`assets/js/bible-pictures.mjs` (loaded only when asked for) puts art beside the verses and opens the wide gallery. The
setting is `bible:pictures`: off until someone turns it on, with the Pictures button on a chapter or in Display. It has its own
gallery instead of `photo-lightbox.js`, so its figures don't take `data-zoomable`.

`assets/data/bible/pictures.json` is edited by hand and stays in Bible order. To add one: save a WebP (long side at most
1000px, quality about 55: the whole site has a size budget) as `assets/images/bible/pictures/<id>.webp` and add its entry with the real `w`/`h`, its home verse (`b`, `c`, `v`), any other
verses it suits (`also`) and its Commons page (`src`). `node --test tests/bible-pictures.test.mjs` checks all of that. What goes in:

- **Public domain only.** Check the scan's own license, not just the painting's age: the Phillip Medhurst photographs of
  Tissot's prints on Commons are CC BY-SA, so they stay out.
- **Right for a K-12 Christian school.** No nudity, gore or beheadings, nothing from the Apocrypha, and no picture of God the
  Father as a man. Look at the picture full size first: Doré's Flood and Tissot's finding of Moses both fail.
- **Check what the scene really is.** Titles on Commons are sometimes wrong or swapped.

## Printings and eye comfort

Display > Printing sets a chapter as a famous Bible's pages: Gutenberg, Geneva, King James 1611, Baskerville, Doves Press, Oxford India paper.
`assets/js/bible-editions.mjs` lists them and `assets/css/pages/bible-editions.css` draws them; the pages, paper and turning leaf are the book
reader's (`reader-pages.mjs`, `reader.md`). The choice is `bible:edition`, shown on `<html>` as `data-reader-edition`.

- **Chapter code must ask `leaves.on`** before scrolling: use `reveal(verse)`, not `scrollIntoView`. `place` is the verse to come back to; only a
  deliberate turn may change it, or each press of A+ slips back a page.
- The capital and heading are added by `dressChapter`. A verse's `textContent` must stay exactly the translation's (copy, listen and share read it).
- `about` text must be true and checked: say what the real book was like, and where ours differs (Gutenberg's is Latin, without verse numbers).
- Type is the closest open match, not the original: Unifraktur Maguntia for the black letter, Cardo for the Doves type. Don't add unlicensed fonts.
- "Easy letters" (`bible:letters`) keeps the page and swaps in Literata. Keep it working for every printing.
- Pictures sit inside a column there, at most 55% of the page tall. The frame is sized from `--ratio` on the figure, so pages don't shift when one loads.
- An open `<dialog>` sits above `#rdLight`, so it draws the night light itself (`dialog[open]::after`). Keep `::after` free on dialogs here.
- Comfort settings (`reader:comfort`) and the page color (`reader:mode`) are shared with reader.html. A new page color needs `--bb-*` values here too.

Tests: `node --test tests/bible-editions.test.mjs`, `npm run test:browser -- bible-editions`.
