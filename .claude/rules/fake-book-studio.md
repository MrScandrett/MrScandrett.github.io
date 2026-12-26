---
paths:
  - "software/fake-book-studio/**"
  - "assets/js/lessons/fake-book-download.js"
  - "lessons/music/theory/fake-book.html"
  - "tests/fake-book-app.test.mjs"
---

# Fake Book Studio

## Fake Book Studio (Mac app)

`software/fake-book-studio/` runs the website's Fake Book in a Mac window. Its README has the build command and rules. A new feature goes in the
Fake Book, never in the app.

- A new script on the page goes into the app by itself. If it only serves the website, add it to `WEBSITE_ONLY` in `tools/build-app.mjs`; if a script fetches a new
  file, add that to `FETCHED`. Put `data-web-only` on a link or dialog that belongs only to the website.
- The menus press the page's own buttons by their `data-fb-*` names (`COMMANDS` in `app/host.js`).
- Tests: `node --test tests/fake-book-app.test.mjs`; after a change to the page's structure also `software/fake-book-studio/build.sh` and
  `node software/fake-book-studio/tests/selftest.mjs`.
