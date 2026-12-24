---
paths:
  - "steam-lessons.html"
  - "data/lessons.json"
  - "data/lesson-vocabulary.json"
  - "data/subject-spines.json"
  - "assets/js/pages/steam-module-index.js"
  - "assets/js/subject-spine.js"
  - "assets/js/search-rank.js"
  - "assets/js/command-palette.js"
  - "scripts/build/build-subject-spines.mjs"
  - "tests/steam-lessons-shelves.test.mjs"
---

# Lesson library and search

## Lesson library shelves and search

`steam-lessons.html` is how students find lessons. Each subject shelf is chapters (`.module-cluster-label`)
of tiles; the default **Guide** view (`assets/js/pages/steam-module-index.js`) turns each tile into a compact row
(type badge, grades from `data/lessons.json`, the kicker's topics, a two-line summary) and gives the open shelf a
chapter bar and a "find in this subject" box.

- Every live lesson needs a real tile on a shelf (a link in a chapter blurb doesn't count), and a chapter with more
  than 12 lessons is split into topic groups with `<p class="module-era-label">Topic <span>detail</span></p>`
  before each group. `node --test tests/steam-lessons-shelves.test.mjs` enforces both.
- Every lesson has one emoji `icon` in `data/lessons.json` (shown on its row and in ⌘K search) and every chapter
  label a `data-icon`; pick one for what the lesson is about, not its subject. Under the Blocky skin each icon is
  redrawn as a 16×16 pixel item in an inventory slot (`pixelArt()` in steam-module-index.js, styles in
  `skins/blocky.css`). The same test checks that none are missing.
- Catalog fields use a fixed vocabulary (`data/lesson-vocabulary.json`): `grades` is a list of adjacent bands
  (`K-2`, `3-5`, `6-8`, `9-12`), `lessonType` is one of `lab`/`lesson`/`reading`/`project`/`biography`/`pathway`
  (each maps to one shelf badge), and every live lesson has at least one listed `learningPaths` title. A new path
  goes in the vocabulary first. `node --test tests/lesson-catalog-vocabulary.test.mjs` enforces it.
- **Subject spines:** the shelf order *is* each subject's teaching order. `scripts/build/build-subject-spines.mjs` (run by
  `sync:generated`) writes it to `data/subject-spines.json`, and `assets/js/subject-spine.js` (page-modules, idle)
  adds a "where this lesson fits" bar at the end of every lesson: previous / next lesson, the chapter, the whole spine.
  Reorder tiles to reorder it; never edit the JSON. Mathematics is skipped (its own `math-pathway-nav.js`); a page
  opts out with `data-spine="off"`. Gaps per subject: `docs/subject-spine-gaps.md`. Tests: `tests/subject-spines.test.mjs`.
- Site search (⌘K palette and the library search box) ranks with `assets/js/search-rank.js`: every typed word must
  match a whole word or the start of one; typos are a fallback only. Never add scattered-letter "fuzzy" matching
  (it put Tycho Brahe under "chess"). Tests: `node --test tests/search-rank.test.mjs`.
