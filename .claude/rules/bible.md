---
paths:
  - "bible.html"
  - "assets/js/bible-*"
  - "assets/css/bible-*"
  - "assets/css/components/bible-*"
  - "assets/data/bible/**"
  - "assets/images/bible/pictures/**"
  - "assets/images/bible/glossary/**"
  - "scripts/build/build-bible-names.mjs"
  - "scripts/build/build-bible-map.mjs"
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

**Name a chapter with `bible-refs.mjs`** (`placeName`, `partName`, `verseName`, `openUnit`), never `${b.name} ${ch}`: it is "Psalm 23", and the five one-chapter
books are "Jude" and "Jude 3". Typed "Jude 3" opens verse 3. `bible-quicklink.js` is a plain script, so it has its own small copy of the rule.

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

## Glossary

`assets/js/bible-glossary.mjs` (loaded only when asked for) underlines names, customs and old words in a chapter, and opens a card for each: what it
is, a picture, family, place today, verses, and a link to Google AI Mode (`google.com/search?udm=50`). The setting is `bible:glossary`, off until chosen.

- **`glossary.json` is edited by hand**, one entry a line. `terms`: `id`, `t` title, `k` kind, `w` the words (regex parts; lower case matches any case, a
  capital only that spelling), `d` the text, and if needed `pic`, `in` / `not` (`"genesis"` or `"genesis 12"`) and `tr` (only these translations).
  `people` writes over a name in `names.json` by its id (`of`); `"rel": 0` hides its family where churches disagree. `pics` are pictures from outside the gallery.
- **`names.json` is generated** by `npm run build:bible-names` from TIPNR and OpenBible (both CC BY 4.0; the card shows the credit). Don't edit it.
  A wrong or missing name is fixed in that script's `COMMON`, `WRONG` or `MORE` list. TIPNR's own prose has mistakes, so only its columns are used.
- A word is underlined once, then again after ten verses. Hand-written phrases win over names, and the longest wins.
- `d` text must be true, short and fair: say what is known, what is only likely and what nobody knows, for a K-12 reader of any church.
- Words are wrapped after `dressChapter` and before `leaves.layout()`, and must not change a verse's `textContent`.
- New pictures go in `assets/images/bible/glossary/` (public domain or CC0, long side at most 760px), with the same rules as the gallery.

Tests: `node --test tests/bible-glossary.test.mjs`, `npm run test:browser -- bible-glossary`.

## Study panel

The Study button on a chapter opens `assets/js/bible-study.mjs` (loaded only when pressed): the lessons that go with the chapter, and a map of its places.
A pin or a place name opens the glossary's card, with the glossary on or off (`openEntry` in `bible-glossary.mjs`).

- **`lessons.json` is edited by hand**, one lesson a line. **Add every new Bible lesson to it**; a test fails until you do. `on`: `[book, chapters, why]` for
  chapters the lesson really teaches, so check the lesson's own text. `book`: `[books, why]`, shown as "The bigger story". `more`: 1 for a lesson outside Bible Studies.
- **`map.json` is generated** by `npm run build:bible-map` from Natural Earth (public domain). Don't edit it. The map is ours: no outside map service.
- A place counts only where its own name is printed: "Ruth the Moabitess" doesn't map Moab. Where a place was is from `names.json`, and the dot says how sure
  scholars are (full, half, dotted). Places nobody can find are listed under the map, never guessed.
- **A pin in the wrong spot is fixed in `build-bible-names.mjs`**: `SPOTS` sets one place, `WRONG` drops a name that means somewhere else, and `ONE` lists lands
  that only look like two. Two places with one name (Cana and Kanah) are split there by OpenBible's record for each verse.
- The sums (`fit`, `layout`, `clamp`) are pure and tested. `layout` must be told about anything drawn over the map, so names don't hide under it.

Tests: `node --test tests/bible-study.test.mjs`, `npm run test:browser -- bible-study`.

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
- An open `<dialog>` sits above `#rdLight`, so it draws the night light itself (`dialog[open]::after`), over its own box only: a full-screen sheet there
  is solid color and hides the text. Keep `::after` free on dialogs here, and scroll a part inside the dialog, not the dialog. Check any new one with Evening light on.
- Comfort settings (`reader:comfort`) and the page color (`reader:mode`) are shared with reader.html. A new page color needs `--bb-*` values here too.

Tests: `node --test tests/bible-editions.test.mjs`, `npm run test:browser -- bible-editions`.
