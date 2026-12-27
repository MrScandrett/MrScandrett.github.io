---
paths:
  - "assets/js/daily-*"
  - "assets/css/daily-puzzles.css"
  - "data/crossword-bank.json"
  - "data/daily-*"
  - "tests/**/daily-*"
---

# Daily puzzles

## Daily puzzles (mini crossword + sudoku + daily double + chess + Sokoban)

`#home-puzzles` on `index.html` (Today tab, under the verse of the day) is a new crossword, sudoku,
Daily Double, chess puzzle, Sokoban, Rubik's, GeoGuess and Artifact Guesser every day, generated in the browser from the date: no server, no stored puzzles,
and every student sees the same ones. It reuses the `.home-widget--schedule` surface like the class calendar,
so all themes style it.

- `assets/js/daily-puzzles-core.mjs`: pure, seeded generators. `makeSudoku(key)` digs a solved grid down in
  180° symmetric pairs, keeping a removal only while the answer stays unique (givens by weekday: Monday
  easy, Friday/Saturday hard). `makeCrossword(key, bank)` tries ~24 random free-form layouts (words cross,
  never touch side by side) and keeps the densest, squarest one (12 words, at most 11×11).
  `makeDailyDouble(key, bank)` builds a 5×5 STEAM Jeopardy spoof board (Science, Technology, Engineering,
  Art, Math across $400–$2000 Double Jeopardy values = 25 tiles) with 2 secret "TRIPLE DOUBLE to the power of π"
  wager tiles per day. A **Grades** toggle (`GRADE_BANDS`: K–2, 3–5, 6–8, 9–12) picks the band's own pool
  (`band` on each bank entry, 4 questions per category × value per band); each band's board saves in its own slot
  (`double` for 9–12, `double:<band>` otherwise). Below 9–12 the $2000 row is a high-school idea explained simply
  (`tile.bigIdea`, shown with 🎓).
- `assets/js/daily-sokoban-core.mjs`: pure Sokoban generator + solver. `makeSokoban(key)` carves a warehouse,
  sets crates on random goals and *pulls* them away with a BFS over (crates, worker region) states; the deepest
  start becomes the level, so it is solvable by construction and `par` (BFS depth) is the exact fewest pushes.
  Crates and room size by weekday (Monday 2 crates, Saturday 4). `solve()` is a forward push-BFS with dead-square
  pruning (the Hint button; `null` = stuck). It is the slowest generator (Saturday up to ~150 ms), so the UI only
  builds it when the Sokoban tab opens. Moves save as a LURD string (upper case = push) and replay on load.
- `assets/js/daily-puzzles.mjs` (UI) + `assets/css/daily-puzzles.css` (`dp-*`): tabs, ‹ › day nav (30 days
  back), pencil notes, hints, Check, Reveal, streak. Daily Double uses a "Who Wants to Be a Millionaire"
  multiple-choice console (A/B/C/D) with suspense animations, synth audio, explanations, and links to real STEAM lessons.
  Progress is one localStorage key (`classroomos:puzzles:v1`, 60 days kept); solving any puzzle counts toward the streak.
- **Progress and finishing** are shared by all eight games. `assets/js/daily-progress.mjs` (pure) decides solved / started / new and keeps the credit:
  `day.won[slot]` is set the first time a puzzle is solved without its solution shown, and never cleared, so a restart, a changed bank or a later look
  at the solution can't take the ✓ or streak. `persist` refreshes the marks, so games never touch the tabs. A game gets a `kit`: `kit.result(fn)`
  (null while playing, else `{ text, gaveUp, title, lesson }`) feeds the one finish card with its lesson and "Next" button, and `await kit.askSolution()`
  must come before any button that gives the answer away (an in-page dialog, because `confirm()` ends full screen). A new game needs a slot in
  `progressKey`, a rule in `HAS_WORK` and a lesson in `LESSONS`. Tests: `node --test tests/daily-progress.test.mjs`.
- **Banks:** `data/crossword-bank.json` (crossword vocab) and `data/daily-double-bank.json` (400 curated STEAM, 100 per grade band,
  questions linked to lessons).
- Full screen (the shared `creation-app.js` control) is its own layout, in the "full screen" block of `daily-puzzles.css`:
  one row of chrome (`[data-dp-app]` and `.dp-bar` become `display: contents`), `.dp-panel` is a size container the boards
  fit with `cq*` units, and `html:has(...)` scales the root font so every rem grows on a projector. Game layouts branch on
  width, `pointer: coarse` and `max-height: 500px` (phone held sideways). The game takes focus on entry; F toggles from inside a game.
  On touch screens held upright the crossword's grid card (and Sudoku's board) is a size container that takes whatever height the top row,
  clue bar and keys leave, so it fits by construction (no rem budgets); sideways touch screens put the keys beside it.
  `npm run test:daily-puzzles:browser` checks phones, iPads, Split View and Slide Over.
- **Artifact Guesser** (`artifact` tab; `assets/js/daily-artifact.mjs` UI, `daily-artifact-core.mjs` pure, bank
  `data/daily-artifact-bank.json`): one artifact a day, in bank order from 2026-11-20. Students inspect it as a Sketchfab 3D model
  and/or a zoomable photo, pin where it was made, and place a year on the **time ruler** (piecewise slider from 3 million BCE to today,
  stretched so recent centuries are precise; arrow keys nudge by an era-sized step; or type "2,560 BCE"). Score is 5,000 place
  (GeoGuessr curve, perfect inside 25 km) + 5,000 date (tolerance grows with the artifact's age, so 40 years is a miss for Apollo and
  nothing for Lascaux); opening the clue costs 10%. Reuse what lessons already credit: 3D `sketchfab` ids must come from
  `data/ages-lesson.json` (a test enforces it), images from `assets/images/lessons/` with the lesson's own credit in `credit2d`.
  `year` is the single scored number (negative = BCE, no year 0); `dateLabel` is what students read. Add an entry by appending to the
  bank (it rotates in order, so interleave 3D and 2D and spread eras and regions); `artifactProblems()` rejects a clue that names the
  artifact, and the test checks every lesson link, image and credit. `daily-guess-map.mjs` is the shared pin-on-a-map piece
  (Natural Earth, zoom, arrow-key pin) and the world-map loader that Daily GeoGuess also uses. Changing the daily-puzzles CSS means
  bumping `CSS_REV` in daily-puzzles.mjs together with `--dp-css-rev` in the stylesheet. Tests: `node --test tests/daily-artifact.test.mjs`.
- **Daily GeoGuess** (`geo` tab; `assets/js/daily-geo.mjs`, places in `daily-geo-locations.mjs`) shows students a live Google
  Street View, so every place must be an **official** Google pano (camera car/trekker: faces and plates blurred), never a
  user-uploaded photo sphere (`CAoS…`/`CIHM…`/`AF1Qip…` ids from a pasted "Share → Embed" link; those put a nude performer at the
  Brandenburg Gate and an offensive poster in Italy in front of the class). Each entry is a `view` (`pano`, `at`, `heading`,
  `pitch`) and the page builds the embed URL; look all the way around a new pano before adding it. The file header says how to
  find one. Tests: `node --test tests/daily-geo.test.mjs` (fails on any non-official pano id).
- `npm run test:pages -- puzzles-play` plays the page: chess colors (a1 is dark) and keyboard, Daily Double scoring, the overnight day change,
  and grade buttons on phones. When emulating a phone, use a Playwright device profile: a Mac user agent with touch turns VR mode on, which resizes buttons.
- Tests: `node --test tests/daily-puzzles.test.mjs` (unique sudoku solutions, crossword runs, daily double bank hygiene,
  deterministic boards, 2 triple doubles per day).
