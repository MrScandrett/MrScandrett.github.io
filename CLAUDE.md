# Repo guide

Static-first site for the STEAM Lab / Microschool showcase. The primary deployment is
`mrscandrett.fun` via Cloudflare Workers; GitHub holds the source.

## The one rule that matters: `apps/` is generated output

`apps/<slug>/` is **build output, not source**. `build-showcase.js` regenerates it
from `student-projects/`, and the first thing it does for every project is:

```js
await fs.rm(outputDir, { recursive: true, force: true });   // build-showcase.js
```

It deletes the whole `apps/<slug>/` directory, then rebuilds it from the student
source. It also removes app dirs whose slug left the manifest, and wipes the dir
outright if a project fails to build.

**Any edit made directly in `apps/` is destroyed by the next `npm run build`.**
That is the cause of updated projects "reverting to their original" — the work was
never in the source tree, so the rebuild had nothing to rebuild it from.

### So: edit `student-projects/<Student>/<project>/`, then rebuild

`apps/` should only ever change as the *result* of a build. A commit that touches
`apps/<slug>/` with no matching `student-projects/` change is a bug — the work is
one build away from being erased.

Quick audit of any commit:

```bash
git show --name-only --format= <sha> | grep '^student-projects/' | head
```

Empty output plus `apps/` changes means the source was never updated.

## Topic rules: read the file before you work on the topic

These load by themselves in Claude Code when a matching file is opened. In any other tool, or before creating a new file,
open the one you need. When you learn a rule, put it in its topic's file, not here.

| File in `.claude/rules/` | What it covers |
| --- | --- |
| `creation-apps.md` | Creation tools: the working app comes first and fits the first view, with Full screen |
| `visit-desk.md` | Visit desk: the Power Paws and Traveling Music Lessons small-business apps in the Data Lab |
| `web-studio.md` | Web Studio submissions: importing a `.webstudio.json` hand-in, OSeditor publishing |
| `performance.md` | Performance: `dist/` build, `audit:perf`, pausing sims off-screen, page-modules table, inline scripts, theme scenes, fonts |
| `layout.md` | Layout and consistency: phones to 4K, the layout guard, card grids, `check:layout`, `check:consistency` |
| `lesson-library.md` | Lesson library and search: shelves and tiles in `steam-lessons.html`, catalog vocabulary, subject spines, search ranking |
| `lesson-pages.md` | Lesson pages: the full rules for openings, photos, videos, full-screen sims, printing and the reading font |
| `timelines.md` | Timelines: the Timeline engine (`data-timeline`) and the Grand Timeline in The Ages |
| `family-trees.md` | Family trees: branching lineages (`data-family-tree`) |
| `themes.md` | Themes, skins and backgrounds: dark themes and the contrast guard, theme / skin / background layers, day and night pairs |
| `home-calendar.md` | Home-page calendar: class days, computed holidays, curated events, closures |
| `daily-puzzles.md` | Daily puzzles: crossword, sudoku, Daily Double, Sokoban, GeoGuess, Artifact Guesser |
| `visitor-memory.md` | Visitor memory (My Stuff): hearts, saved answers, backup file, profile pictures |
| `drive-sync.md` | Google Drive sync and My Work: the account, books, every tool's saved work, and the list a new tool must join |
| `classroom-api.md` | Public ClassroomOS API: versioned routes, local parity, static fallback, privacy and release checks |
| `vr.md` | VR: VR mode, the 360° page sphere, the VR Lab pages |
| `reader.md` | Book Reader: paper editions (the 1970s paperback), page turning, eye comfort and night light |
| `bible.md` | Bible reader: the reader, its texts, Glossary, Study panel (list every new Bible lesson in `lessons.json`), and `bible-quicklink.js` for Bible lessons |
| `composer-scores.md` | Composer scores: the score engine: whole pieces, playback, engraving, guided listening, practice, recordings, scans |
| `instruments.md` | Instrument lessons and drums: the opening sandbox, the Drums workspace, the rhythm engine |
| `music-lab-studio.md` | Music Lab Studio: the Mac app that opens Music Lab songs |
| `pcb-maker-studio.md` | PCB Maker: the circuit board lesson, its 3D shells, and the Mac app that runs it |
| `app-updates.md` | App updates: how downloaded apps hear about new versions, the signed list, release steps |
| `sheet-music-trainer.md` | Sheet Music Trainer: the PreK to 12 path and its rooms: rhythm, notation, bell, ear, sight-reading, instrument |
| `fake-book.md` | Fake Book: settings, chords, voice leading, reharmonization, piano / guitar / instrument parts, the band, engraving |
| `fake-book-studio.md` | Fake Book Studio: the Mac app that runs the Fake Book page |
| `harmony.md` | Chords & Extended Harmony: the harmony engine behind the chords lesson and `HarmonyDeck` |
| `sim-helpers.md` | Shared sim helpers: SimKit, vendored Three.js and Matter.js, plate physics, LiquidEngine, ArduinoArt, Earth maps |
| `3d-tools.md` | 3D design tools: Forge, Workbench, mesh / SVG / DXF import, Print Prep, hand-off, Marble Studio, 3D scanning |
| `pivot-rigs.md` | Pivot animator rigs: the jointed-figure library |
| `game-engines.md` | Tool Rosetta and Rosetta 2D: engine-neutral game lessons and the 2D engine |
| `game-studio-3d.md` | Game Studio 3D: levels, physics, lighting, rules, people, camera and animation in Rosetta 3D, and the lessons that teach it |
| `formula-explainer.md` | Formula explainer: clickable formulas and their lab |
| `smart-blackboard.md` | AI Smart Blackboard: the ⇧W dock: math parsing, handwriting, commands |
| `multiplayer.md` | Same-WiFi multiplayer: the `lan-play` layer, turn-based rooms, Brick Rally |
| `robot-car.md` | ELEGOO robot car: the Robot Car Pilot lesson, its links and bridge |

## Building

`npm run build` rebuilds every project and rewrites `apps/manifest.json`. To
rebuild a single app instead, run the same pipeline `processProject()` uses —
esbuild bundle+minify to `app.min.js`, `cleancss -O2` to `style.min.css`, verbatim
copies of `script.js`/`style.css` for secondary pages, then `html-minifier-terser`
on the entry HTML with `style.css`→`style.min.css` and `script.js`→`app.min.js`
rewritten. Confirm a targeted build matches the real pipeline by checking that
`apps/<slug>/index.html` comes out byte-identical when nothing in the source HTML
changed.

Project metadata (display name, student, tags, thumbnail) comes from
`data/manifest-overrides.json`, keyed by slug — not from the app itself.

## Lesson rules in short

These apply to every new lesson and to any lesson you touch. The full versions are in `.claude/rules/lesson-pages.md`.

- **Openings stay compact.** Titles at most 2.75rem, hero padding at most 2.5rem, one short lede.
- **Every photo opens in the lightbox:** `<figure data-zoomable>` with a teaching `<figcaption>`, `photo-lightbox.js`, and
  credit and license for outside images.
- **Every video plays in our player:** `<figure data-video="slug-or-link">` and `video-embed.js`. No raw YouTube or Vimeo iframes.
- **Sims use the shared pieces:** `SimKit` and the vendored Three.js and Matter.js, never a CDN copy (`sim-helpers.md`). Drive
  animation with `SimKit.loop(fn, { el: SimKit.stage(canvas) })` so it pauses off-screen. `data-present` marks the block that ⛶ enlarges.
- **Print on letter paper:** nothing wider than about 694px, no bare `1fr` beside wide content, no `break-inside: avoid` on whole sections.
- **Timelines** use `<ol data-timeline>` (`timelines.md`); **branching lineages** use `<ul data-family-tree>` (`family-trees.md`).
  Don't hand-build either.
- **Themes:** use tokens such as `var(--surface-elevated)` and `var(--text)`; `data-night-keep` keeps something light on purpose (`themes.md`).
- **Layout** works from 320px to 4K. Card grids are `repeat(auto-fit, minmax(min(260px, 100%), 1fr))`. Never style bare `svg`, `nav`,
  `header` or `button` (`layout.md`).
- **Code** goes in `assets/js/lessons/`, not a long inline script. Put the maths in its own file with a test.
- **Listing it:** a tile on its shelf in `steam-lessons.html`, an entry in `data/lessons.json` with an icon, a `data/calendar-events.json`
  entry if it is about a person or dated event, and `bible-quicklink.js` on Bible lessons (`lesson-library.md`).
- **3D game lessons** teach our own engine, Game Studio 3D (`game-studio-3d.md`). For other engines use Tool Rosetta, not hand-written comparisons (`game-engines.md`).

## Downloadable software

`software/` holds every app and helper people run on their own computer, one folder each; its README lists them. It is never published. Finished downloads
go on GitHub releases or in `downloads/`.

## Lesson folders and moving a lesson

`lessons/<module>/` holds each module; big modules split into topic subfolders, and
person-centred lessons (biographies, "Dalton and the Atomic Theory") go in that module's
`pioneers/`. 3D design is one tree: `lessons/3d-design/3d-design.html` (curriculum home),
`cad-and-printing/`, `blender/`, `game-asset-studio/`, `sculpture/`. Technical Elements splits into
`audio-engineering/`, `stagecraft/`, `camera/`, `pioneers/`; Music into `pioneers/`,
`instruments/`, `theory/`.

Saved links, bookmarks and students' saved work point at old URLs, so moving a lesson means:
- `git mv` it, then fix every reference: relative links in pages (they change with depth),
  `lessons/...` strings in `data/*.json`, `assets/js`, `scripts/`, `tests/`, and maps keyed
  by path under `lessons/` (e.g. `assets/js/lesson-related.js`). `npm run check:integrity`
  catches broken page links, not JS strings, so grep the old path too.
- Add old → new to `assets/js/lesson-moves.js` and bump its `version` together with
  `MOVES_VERSION` in `visitor-memory.js`. `404.html` forwards old links with that map, and
  visitor-memory re-keys history, favorites and saved answers once per version.

## Checks

Deploy (`.github/workflows/deploy.yml`) blocks on all of these, run as parallel jobs: the showcase build, then **no
committed file may change** (the build regenerates `apps/` and generated data such as
`data/module-glossaries.json`; commit what `npm run build` produces), `npm run quality`, `npm test`,
`npm run build:dist` (fails if any page's HTML can't be parsed for minifying: write a bare `<` in text,
e.g. `\(x < 0\)`, as `&lt;`), `check:dist`, and `audit:perf -- --check`.
Its `a11y` job (`.github/workflows/a11y.yml`, a reusable workflow) runs `npm run a11y`, and
the deploy waits for it too: a page with more issues of a rule than `data/a11y-baseline.json` allows fails it.
The baseline is a ratchet. Fix the page, never raise the baseline; after fixes, refresh it with
`npm run a11y:update-baseline` (a full run against `npx serve . --listen 8080`) and check the diff only shrinks.

**mrscandrett.fun** is the primary Cloudflare deployment (`workers/site/`, its README has the steps). Use the isolated staging Worker before production releases; staging has no production route. The `cloudflare` job in deploy.yml publishes it only while
the repository variable `CLOUDFLARE_PUBLISH` is `on`. Its verse of the day comes from the Worker, so `votd.json` must stay out of the service worker's list.

**Generated files are synced by a pre-commit hook.** `.githooks/pre-commit` runs `npm run sync:generated`
(`scripts/build/sync-generated.mjs`: lesson catalog → compendium → outline → module glossaries → recent updates) and
adds what changed to the commit, so a lesson and its generated files land together. `npm install` turns it on
(`git config core.hooksPath .githooks`). No hook (a fresh clone, a tool that commits with `--no-verify`)?
Run `npm run sync:generated` before committing. A new lesson gets today's first-added date while it is still
uncommitted, so it no longer needs a second "regenerate updates" commit.

- `npm test` — every `tests/*.test.mjs`: no hand-started server needed, must stay green.
- `npm run test:browser` — `tests/browser/*.test.mjs`, which drive heavy lesson sims in Chromium against
  `serve-local.js` on :8080 (started for you if it isn't running), one file at a time. Not run on deploy:
  they are timing-sensitive on shared runners. A new test that needs the dev server goes here.
- `npm run test:pages -- <name>` — hand-run checks in `tests/pages/` that open one lesson or tool and use it. Run the ones for
  a page after changing it; it starts its own server. Known failures and every script without an npm name: `scripts/README.md`.
- `npm run check:integrity` — local references and asset signatures
- `npm run check:themes` — theme contrast
- `npm run check:unused-code` — warns about JS and CSS nothing names (in `quality`, never fails it); connect the file, delete it, or
  give the reason in the script's `KEEP` list
- `npm run a11y` — pa11y against `data/a11y-baseline.json` (blocks deploys; `npm run a11y:page -- <fragment>`
  audits matching pages with no baseline)

## Verifying game/app changes

Dev server: `node serve-local.js`. Playwright is a devDependency but only the full
Chromium build is cached, not the headless shell or Puppeteer's own Chrome.
`lib/find-chromium.mjs` finds the newest `chromium-NNNN` build in the Playwright cache
(`$PLAYWRIGHT_BROWSERS_PATH` or `~/.cache/ms-playwright`), so `npm run check:new-games`
and `npm run a11y` work without pinning a build number; override with
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` / `PUPPETEER_EXECUTABLE_PATH`. Ad-hoc Playwright
scripts should launch with `executablePath: findChromium()` the same way.
Driving the real page is the only reliable check for canvas games; a blank canvas
and a game with no render loop look identical to static inspection.

## Recent Updates

When shipping a meaningful lesson update, add an entry to `data/updates.json`
with `date` (YYYY-MM-DD), `lesson` (live catalog ID), `title`, and a short,
student-friendly `what`. Run `npm run build:updates` and commit the generated
homepage, `updates.html`, and `data/updates-first-added.json` cache. New lessons
use the first-added git date; student projects use manifest `date_added`.
Generate locally with full git history.
Routine maintenance and site-wide edits do not need curated entries.
