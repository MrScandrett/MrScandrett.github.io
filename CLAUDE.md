# Repo guide

Static site for the STEAM Lab / Microschool showcase, published straight from
`main` via GitHub Pages.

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

### Web Studio submissions → student-projects → apps

Students build in `lessons/web-design/web-studio.html` (Draw / Blocks / Code on one
project, saved in their browser) and hand in a `<name>-<title>.webstudio.json` file.
Import it as the teacher, never by hand-copying into `apps/`:

- OSeditor (`ADMIN_PASS=… node serve-local.js`): **Import submission** previews it,
  writes `student-projects/<Name>/<slug>/` + its `manifest-overrides.json` entry, and
  opens it for review; **Publish to class site** runs `build-showcase.js --only=<slug>`.
- Or `node scripts/import-studio-submission.mjs <file> [--dry-run] [--replace] [--build]`.

Both use `lib/studio-submission.mjs`, which re-validates with the studio's own
`validateProject()`. Read the student's `script.js` before publishing; it runs on
the class site. Studio code lives in `assets/js/web-studio/` (`draw-model.mjs` is the
pure grid model and code generator); tests: `node --test tests/web-studio.test.mjs`
and `node tests/web-studio-browser.mjs` against a running `serve-local.js`.

## Visit desk: Power Paws and Traveling Music Lessons

Two workflows in the Data Lab lesson are small-business apps on one engine, for someone who drives to their clients. Each is a preset with its own saved records.

- `assets/js/lessons/visit-desk-core.mjs` (pure): `createDesk(profile)` has every rule: cents, visits left, route, address splitting, paste-from-Excel, backups. `visit-desk.mjs` draws it
  (`mount(root, profile)` returns a function that takes it off the page), `visit-desk-workbook.mjs` writes the .xlsx, `visit-desk-file.mjs` saves to a file on the computer.
- A preset is a profile (`power-paws.mjs`, `music-lessons.mjs`): words, plans, costs, texts, sample and art. Put a business's own words there, never in the engine. Never change a `key` or `format`; real records use them.
- Looks are CSS variables on `#visitDesk[data-business]` in `visit-desk.css`. Only windows and the bar blur what is behind them.
- `power-paws/` and `music-lessons/` at the root are **generated** installable apps, one self-contained `index.html` each. After editing the engine run `npm run build:visit-apps` (`-- --icons` redraws icons; `sync:generated` runs it too).
- Workbook formulas must work in Excel for Mac, Numbers and Google Sheets: no XLOOKUP, TEXTJOIN or ENCODEURL.
- Tests: `node --test tests/visit-desk.test.mjs tests/visit-apps.test.mjs`.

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

## Performance notes

- Only `dist/` (from `npm run build:dist`, what Pages deploys) is optimized. It minifies CSS/JS/MJS/HTML/JSON
  and inlines the `@import`s of `classroom-fonts.css` and `components/lesson-shell.css` into the CSS that
  imports them. Source CSS keeps the `@import`s, so `serve-local.js` still shows the extra round trip;
  judge load speed against a served `dist/`, not the dev server. It also: gives PNG/JPGs over 150 KB a WebP
  (≤1920 px) and points `<img src>`/`data-full` at it; lazy-loads every `<img>` after a page's first two;
  splits `score-library.json` into `data/scores/<id>.json` (serve-local.js serves the same URLs);
  meshopt-compresses the models in `MESHOPT_MODELS` (only add one whose viewer has a meshopt decoder);
  and writes `sw.js`, a content-hashed asset cache for repeat visits (`scripts/sw-template.js`; production
  only, `?sw=on` on localhost).
- `npm run audit:perf` serves `dist/` with a 4× CPU throttle and reports LCP, blocking time, bytes, and
  main-thread/rAF cost before and after scrolling every sim off-screen. `--all` ranks every lesson;
  `--check` (run on deploy) fails on JS/request growth against `docs/perf-baseline.json` and warns about
  sims still animating off-screen (`--strict-frames` fails on those too; use it locally, since frame counts
  depend on the machine). `--save-baseline` after a deliberate change.
- **Sims pause when nobody can see them.** Drive animation with `SimKit.loop(fn, { el: SimKit.stage(canvas) })`,
  or in a hand-rolled loop write `SimKit.frame(canvas, draw)` where it said `requestAnimationFrame(draw)`
  (`SimKit.frame.cancel(canvas, id)` for `cancelAnimationFrame`; `SimKit.raf(el)` gives a reusable gate).
  Frames are held while the element is >200px off-screen, in a hidden panel, or in a hidden tab, and the
  paused time is skipped so `dt` stays one frame on resume. Point `el` at what the loop draws (the canvas,
  SVG or Three.js `renderer.domElement`); `SimKit.stage(a, b)` lists several and runs while any shows. It
  widens each to its own `<figure>` but never to `.ll-sim`/`<section>`/`<main>`, which never leave the
  screen. Make sure the page loads `sim-kit.js`. Rosetta 2D games and `classroom-animations.js` pause on
  their own. Tests: `tests/sim-kit-raf.test.mjs`, `tests/classroom-animations.test.mjs`.
- The animated site background (`canvas-bg.js`) draws t-driven looks at 30 fps and freezes after 60 s
  without input; keep new background looks cheap (batch canvas paths, no per-item `stroke()`).
- **Helper scripts load from one table.** `assets/js/page-modules.js` lists every helper a page pulls in on
  its own (contrast guard, My Stuff, glossary, timeline/family-tree engines, ⛶ present, VR, service worker),
  with when (`now` / `parsed` / `idle`), what the page must contain, and why. lesson-print-button.js
  (host `lesson`), nav-mobile.js (`site`) and ui.js (`showcase`) only call `boot(host, base)`. Add a helper
  there, never as another `createElement('script')` in a host; `tests/page-modules.test.mjs` fails if a
  host loads one itself. `build:dist` inlines the table into both script hosts, so it costs no request.
- **Lesson code goes in `assets/js/lessons/`, not inline.** An inline `<script>` over 300 lines can't be
  cached, shared or tested. `npm run check:inline-scripts` (in `quality` and `npm test`) freezes the 94
  existing ones in `docs/inline-script-baseline.json`: they may shrink, never grow, and new ones fail.
  After moving one out, run it with `--save-baseline`. Put the maths in its own DOM-free file with a test:
  `graph-expr.js` (graphing calculator's parser, `tests/graph-expr.test.mjs`) and `fourier-kit.js`
  (`tests/fourier-kit.test.mjs`) are the worked examples. Check the move by comparing canvas screenshots
  before and after; both of those pages came out pixel-identical.
- **Theme scenes load when a theme uses them.** Every page downloads `canvas-bg.js`, so it holds only the loop, Day/Night and shared
  brushes. Orbit, Herbarium, Drafting, Schematic, Meters, Atlas, Maples and Flurries live in `canvas-bg-scenes.js` (`SCENES` in
  canvas-bg.js lists them; `host` passes the brushes, `sync()` the live state, also needed in image `onload`s). Draw a new theme's
  scene there. Tests: `node --test tests/canvas-bg.test.mjs`.
- **The Oceanic sea** (`canvas-bg-ocean.js`, background id `abyss`, lazy-loaded) is one WebGL2 scene with two casts: light themes
  get the sunlit reef (`oceanic-day`), dark ones the abyss (`oceanic`), and switching dives between them. Animals are tubes of
  ellipses (`build.<kind>`, about one unit long, facing +x), drawn instanced with the swimming done in the vertex shader (`mode`)
  and the skin in the fragment shader (`kind`); `SPECIES` maps each to both. `createCast()` says who lives where: `Cruiser` for big
  animals, `Shoal` (boids that flee sharks), `Drifter` for jellyfish. Keep the hazed reading column (`page` in `BODY_FS`): page text
  sits right on the water. No WebGL2 falls back to `medusae()`. Tests: `node --test tests/ocean-bg.test.mjs`.
- Fonts are self-hosted (`assets/fonts/`). Don't add Google Fonts / CDN font `@import`s to shared CSS.
- Homepage JS lives in `assets/js/pages/index-*.js` (deferred), not inline. The featured video is picked
  from `data/video-library.json` and plays in `watch.html`; don't point it at `assets/videos/*.mp4` files
  that aren't committed.
- Big model files: give `<model-viewer>` `loading="lazy"`.

## Checks

Deploy (`.github/workflows/deploy.yml`) blocks on all of these, in order: the showcase build, then **no
committed file may change** (the build regenerates `apps/` and generated data such as
`data/module-glossaries.json`; commit what `npm run build` produces), `npm run quality`, `npm test`,
`npm run build:dist` (fails if any page's HTML can't be parsed for minifying: write a bare `<` in text,
e.g. `\(x < 0\)`, as `&lt;`), `check:dist`, and `audit:perf -- --check`.
In parallel, its `a11y` job (`.github/workflows/a11y.yml`, a reusable workflow) runs `npm run a11y`, and
the deploy waits for it too: a page with more issues of a rule than `data/a11y-baseline.json` allows fails it.
The baseline is a ratchet. Fix the page, never raise the baseline; after fixes, refresh it with
`npm run a11y:update-baseline` (a full run against `npx serve . --listen 8080`) and check the diff only shrinks.

**mrscandrett.fun** is the same `dist/` on Cloudflare (`workers/site/`, its README has the steps). The `cloudflare` job in deploy.yml publishes it only while
the repository variable `CLOUDFLARE_PUBLISH` is `on`. Its verse of the day comes from the Worker, so `votd.json` must stay out of the service worker's list.

**Generated files are synced by a pre-commit hook.** `.githooks/pre-commit` runs `npm run sync:generated`
(`scripts/sync-generated.mjs`: lesson catalog → compendium → outline → module glossaries → recent updates) and
adds what changed to the commit, so a lesson and its generated files land together. `npm install` turns it on
(`git config core.hooksPath .githooks`). No hook (a fresh clone, a tool that commits with `--no-verify`)?
Run `npm run sync:generated` before committing. A new lesson gets today's first-added date while it is still
uncommitted, so it no longer needs a second "regenerate updates" commit.

- `npm test` — every `tests/*.test.mjs`: no hand-started server needed, must stay green.
- `npm run test:browser` — `tests/browser/*.test.mjs`, which drive heavy lesson sims in Chromium against
  `serve-local.js` on :8080 (started for you if it isn't running), one file at a time. Not run on deploy:
  they are timing-sensitive on shared runners. A new test that needs the dev server goes here.
- `npm run check:integrity` — local references and asset signatures
- `npm run check:themes` — theme contrast
- `npm run a11y` — pa11y against `data/a11y-baseline.json` (blocks deploys; `npm run a11y:page -- <fragment>`
  audits matching pages with no baseline)

## Layout: phones to projectors

Every page is meant to work from 320px phones to 4K, at 80–200% zoom, with enlarged text and in every skin. The shared
pieces are `assets/css/components/layout-guard.css` (imported by classroom-home.css; nearly all of it `:where()`, so any
lesson rule wins) and `assets/js/layout-guard.js` (page-modules). They already do these, so don't hand-build them:

- Dropdowns and menus are nudged, capped and scrolled to stay on screen; a dropdown `<details>` closes on Escape or an
  outside press (`data-menu-stay` keeps it open).
- A row of tabs or tools that scrolls sideways (`overflow-x: auto`) fades at the end that has more (`data-more`), and a
  wrapped `nav` of more than 3 lines folds into one row on phones (`data-one-row`).
- The header drops its labels, then the link list, then Print when the row is too full (`data-tight`), so enlarged text fits.
- Checkboxes, `summary` and nav links get finger-sized targets on touch screens. Opt out with `data-layout-guard="off"`.

When writing lesson CSS:

- Card grids: `repeat(auto-fit, minmax(min(260px, 100%), 1fr))`, never a bare `260px` (a test fails). Two columns beside
  wide content: `minmax(0, 1fr)`.
- Never style bare `svg`, `nav`, `header` or `button`; scope them to the lesson or they restyle the site header.
- A sim beside a long control list: give it a height (`clamp(380px, calc(100svh - 6rem), 680px)`) and
  `position: sticky`, don't let it stretch to the list. `SimKit.canvas2d` sizes the canvas to its parent, so give the canvas
  its own wrapper.
- Selected and focused must look different. The site's selected ring is in `theme-surfaces.css`.

Checks: `npm run check:layout` (30 pages × 9 sizes against `docs/layout-baseline.json`, a ratchet; about a minute; runs on
deploy as the `layout` job, which reports but does not block), `npm run audit:layout -- --match=<path>` for a page you
touched (`--text=150`, `--skin=`, `--theme=`, `--shots=DIR`; with no filter every page, ~25 minutes), and
`npm run audit:menus -- --match=<path>` opens every menu and checks it fits. Fix the page rather than the baseline.
Tests: `node --test tests/layout-guard.test.mjs`.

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
- **Subject spines:** the shelf order *is* each subject's teaching order. `scripts/build-subject-spines.mjs` (run by
  `sync:generated`) writes it to `data/subject-spines.json`, and `assets/js/subject-spine.js` (page-modules, idle)
  adds a "where this lesson fits" bar at the end of every lesson: previous / next lesson, the chapter, the whole spine.
  Reorder tiles to reorder it; never edit the JSON. Mathematics is skipped (its own `math-pathway-nav.js`); a page
  opts out with `data-spine="off"`. Gaps per subject: `docs/subject-spine-gaps.md`. Tests: `tests/subject-spines.test.mjs`.
- Site search (⌘K palette and the library search box) ranks with `assets/js/search-rank.js`: every typed word must
  match a whole word or the start of one; typos are a fallback only. Never add scattered-letter "fuzzy" matching
  (it put Tycho Brahe under "chess"). Tests: `node --test tests/search-rank.test.mjs`.

## Lesson rule: openings stay compact

The first screen should reach the lesson, not a poster. Page titles top out at 2.75rem (44px):
write a big hero size as `min(<your size>, 2.75rem, 1.25rem + 4.5vw)` so it also shrinks on
phones. Hero padding stays at or under 2.5rem top and bottom, hero `min-height` under 26rem,
ledes at or under 1.2rem, and one short lede beats three paragraphs. `npm run audit:density`
(needs `node serve-local.js`; `--width=390 --height=844` for phones, `--match=` for a subset)
reports each lesson's hero height and title size and lists the tallest openings; pages with a sim before the title
are listed apart.

## Consistency check

`npm run check:consistency` (about 40 seconds, starts its own server) measures what the layout check can't: browser-blue links, how many button
styles and text sizes a page uses, text under 12px, small mouse targets, choices that all look chosen, second site menus and titles below
the first screen. `docs/consistency-baseline.json` is a ratchet per page; a page with no entry gets the `fresh` limits in
`lib/consistency-rules.mjs`. Not run on deploy yet. `npm run audit:consistency` measures every page (`--match=<path>` for some, about 4 minutes for
all) and prints the CSS counts. After a deliberate improvement, `-- --save-baseline` (with `--match=` for only those pages) and check the diff
only shrinks. Tests: `node --test tests/consistency-rules.test.mjs`, and `tests/browser/consistency.test.mjs` for the measuring itself.
Plan it serves: `docs/ui-ux-checkup-plan.md`.

## Links, buttons and the header row

- **Links** with no style of their own get the theme's color: `--link` (`theme-surfaces.css`, 4.5:1 in every theme), used by a zero-weight rule in
  `classroom-home.css`, so any rule a page writes wins. Don't write a blue; use `var(--link)`.
- **Buttons** on pages that load `main.css`: a bare `<button>` or `.button` is ordinary (outlined), `.button-primary` the main action (one per area),
  `.button-quiet` text only, and a choice is a button with `aria-pressed` or `role="tab"` + `aria-selected`, solid only while it is on.
- **Header:** `components/header-row.css` gives the row one width, logo box and first link, so "Lessons" sits at the same x on every page. Pages may
  recolor the header, never resize or move it. Start the nav with Home then Lessons, and keep `.site-header` outside any wrapper with a `max-width`.
- `npm run check:button-themes` tests every skin and theme; `-- --skin=`, `--theme=` and `--width=` run part of it.

## Lesson rule: every photo must open in the lightbox

Lessons are presented to a class, so any photo, portrait, or figure in a lesson must be
click-to-enlarge (centered on screen, large caption) so the class can focus on one image
and discuss it. This applies to every new lesson and to any lesson you touch.

- Add `<script src="../assets/js/photo-lightbox.js"></script>` (adjust the path to the lesson's depth).
- Mark each figure `<figure data-zoomable>` with an `<img>` and a `<figcaption>`. Write captions
  that carry the teaching point, since the lightbox shows the caption at large size.
- Optional: `data-full="URL"` for a higher-resolution image, and `data-lightbox-group="name"`
  so the arrow keys (and the on-screen buttons) step through a set. Figures added by JS work too.
- For a set of photos (real equipment, archival pictures), use the shared gallery:
  `assets/css/components/photo-gallery.css` (`.pg-grid` of `figure.pg-card`, credit in `.pg-credit`
  with `data-no-glossary`; `.pg-contain` for plans and book pages). Pages with their own palette set
  the `--pg-*` properties. Self-host images under `assets/images/lessons/<lesson>/`.
- Always show credit and license for outside images. See `lessons/chemistry/periodic-table.html`
  (element gallery) for a worked example.

## Lesson rule: every video plays in the ClassroomOS player

No raw YouTube/Vimeo `<iframe>`s in lessons. Videos go through the in-house player
(the video counterpart of the reader), which keeps students on the site:

- Add `<script src="../assets/js/video-embed.js"></script>` (adjust the path to the lesson's depth).
- Put `<figure data-video="slug-or-link">` where the video goes. `slug` is a key in
  `data/video-library.json`; a link is any source `assets/js/video-sources.mjs` allows
  (YouTube, Vimeo, Wikimedia Commons / NASA / Internet Archive files, `assets/videos/…`).
  Optional: `data-title`, `data-start`/`data-end` (a clip), `data-captions` (local .vtt),
  child `<p data-pause="1:30">question</p>` (stops the video and asks) and
  `<p data-chapter="2:00">label</p>`, plus a `<figcaption>`.
- Easiest path: open `watch.html?src=<link>` (or `?v=<slug>`), press **Put in a lesson**,
  mark the clip/pauses/chapters while watching, and copy the snippet.
- `npm run check:videos` validates the catalog and every embed (and flags raw iframes);
  `-- --online` also confirms each video still exists and allows embedding.

How it stays safe: nothing loads from a provider until Play; no provider JS runs in our
origin (embeds are driven over postMessage); embeds are sandboxed without popups or
top-navigation; the player is pinned to the chosen video and removes the frame at the
end instead of showing the provider's end screen. Never draw over a provider's player —
YouTube's embed terms forbid overlays; our controls sit below the frame. To allow a new
host, add a narrow rule to `video-sources.mjs` and to `watch.html`'s CSP `media-src`.

## Lesson rule: sims fill the screen for the projector

`assets/js/sim-present.js` (loaded by lesson-print-button.js on any page with a canvas, svg or
`<model-viewer>`) puts a ⛶ pill on each sim block. Pressing it fills the screen with that sim: in
the lesson layout the whole `.ll-stage` goes full screen (so the side panel's controls come along)
with everything else in `.ll-sim` hidden; elsewhere the block's parent does, with the block's siblings
hidden. The block is then narrowed toward the screen's shape and CSS-`zoom`ed up to fit (≤ 2.25×), so
labels are readable from the back of the room. iPhone gets a fixed overlay instead.

- The block is the sim's `<figure>` / `[data-present]` / `[data-vr-stage]`, else the biggest wrapper
  under one screen tall. Put `data-present` on the right wrapper when the guess is wrong, and
  `data-present="off"` to opt out. Blocks with their own full-screen button are skipped.
- Read pointer positions with `getBoundingClientRect()` + `clientX` (zoom-safe). `offsetX/Y` are
  corrected while presenting, but nothing else is.

## Lesson rule: lessons print cleanly on letter paper

Teachers print lessons as handouts (the Print / Save PDF pill). Shared pieces do most of
the work: `lesson-print.css` (page setup, hides site chrome, forces a white page) and the
`beforeprint` pass in `lesson-print-button.js`, which estimates each box's printed height
and marks it (`data-print-keep` small cards stay whole, `data-print-split` page-sized
boxes may flow, `data-print-with-next` eyebrows stay with their heading), repaints dark
text boxes as light ones, darkens light text, reveals scroll fade-ins, unrolls sideways
flex scrollers, and prints in the Day theme. When writing lesson CSS:

- Nothing may be wider than the paper (~694px). A fixed `min-width`, a wide grid, or a
  bare `1fr` track next to wide content makes Chrome shrink *every* page (down to 67%).
  Use `minmax(0, 1fr)`, and give wide widgets a print rule (`zoom`, fewer columns).
- Don't set `color-scheme: dark` without the print reset — it paints the page margins
  black. `lesson-print.css` resets it on `:root, body, main, .ll-*`; wrappers elsewhere
  need their own.
- Don't put `break-inside: avoid` on whole sections; the planner decides by size.
- Check with `npm run audit:print-layout -- --lesson=<path-fragment> --keep-pdf`
  (PDFs + report in `tmp/print-layout-audit/`). It flags ink-heavy pages, blank and
  half-empty pages, stranded headings, one-line paragraph splits, and shrunk printouts.

**Save ink** is an optional print setting in the print menu (off by default, remembered per browser in
`classroomos-print-ink`; `<html data-print-ink="save">` while on). With it on, `beforeprint` also marks filled
reading panels `data-print-ink-plain` (`box`/`outline`/`stripe`/`bare`, `cell` for grey table shading, `deco` for
empty glows) and big gradient overlays `data-print-ink-deco`, and the print-only rules in `lesson-print-button.css`
print them as white boxes with light lines; photos, diagrams, colour-coded cells and notation still print. Put an
empty `<span data-print-ink-toggle></span>` beside a lesson's own print button (practice sheet, cue sheet, journal)
to show the same switch as a checkbox, and `data-print-ink-keep` on anything whose fill is the content. Hidden
print-only portals (Fake Book, the groove sheet, Theory 101) aren't measurable when `beforeprint` runs, so each
needs its own `html[data-print-ink="save"]` adapter in `lesson-print-button.css`. Scores and other notation flows
are left alone on purpose: they are already white sheets of notation. With the setting off a lesson must print
exactly as it did without it, so the switches leave the page while a print is planned (the page-break planner
reads text lengths and positions). Check with `npm run audit:print-layout -- --ink=save`.

## Lesson rule: timelines go through the Timeline engine

Don't hand-build another timeline (lessons accumulated ~40 one-off `*-timeline` styles).
`assets/js/timeline.js` + `assets/css/components/timeline.css` is the shared engine:

- Write a plain list and mark it: `<ol data-timeline data-timeline-title="…">` with
  `<li data-when="1906">…</li>`. The date can also come from a `<time>` or a short leading
  element (`<span class="fl-tl-year">1906</span>`), so existing lists upgrade by adding the
  attribute. lesson-print-button.js loads the engine whenever a page has `[data-timeline]`.
- Dates: `1906`, `500 BC`, `AD 70`, `c. 627 BC`, `1928–34`, `1770s–80s`, `5th century BC`,
  `March 1876`, `1947-09-09`, `66 Ma`, `4.5 Ga`, `12 ka`, `present`. If any date won't parse
  (or they're step numbers 1, 2, 3), events are spaced evenly in source order instead.
- Track cards show an item's first sentence, whole or on two lines when there's room, and cut it
  when it's longer; give long items a `data-label` headline (the full text stays in the card).
  Engine CSS is scoped `.tl .tl-…` so lesson-wide `button`/`input` rules can't restyle the track,
  and nothing inside `.tl-canvas` transitions unless the engine asks (a page's reduced-motion
  `transition-duration` reset otherwise makes the engine read stale sizes).
- The track draws its own context: gridlines and minor ticks, Deep time's powers-of-ten stripes,
  a dotted BC|AD line, ranges as spans on the axis, and a reading line with the selected date on
  the axis. Eras without `data-color` get an ordered colour each (oldest to newest), and an era's
  name stays on screen while you scroll through it.
- Crowded dots fold into count pills (press to zoom in). Long timelines (25+ events or Deep time)
  get an overview strip under the track (drag the window to move, its edges to zoom);
  `data-timeline-overview="on|off"` forces it either way.
- Approximate dates (`c. 627 BC`, `1452?`) draw as rings. The detail card lifts an item's first
  photo beside the text (and opens it in the lightbox). The List view puts dates in one gutter and
  colours the rail by era; lessons whose own CSS lays the list out sideways keep dates inline.
  `npm run audit:timeline` screenshots and measures reference timelines against
  `docs/timeline-audit-baseline.json` (`--save-baseline` after a deliberate change).
- Per item: `data-label` (short track label), `data-group` (colour + filter chips),
  `data-color`, `data-era` (a band, not an event). Per list: `data-timeline-scale="time|even|log"`,
  `data-timeline-view`, `data-timeline-gaps` ("12 years later").
- Students get List and Track views (to scale; drag, Ctrl+wheel or +/− to zoom, ←/→ to
  step, a detail card with "N years ago"). Their view choice is remembered site-wide.
  Print always uses the list.
- From lesson JS: `ClassroomOSTimeline.create(host, { title, events: [{ when, label, text|html, group, era }] })`.
  `instance.setMatch(fn)` adds a page-level filter (fn(item) → show?) on top of chips and search.
- Only use it for real chronology. Numbered how-to steps styled as a timeline aren't one.
- Tests: `node --test tests/timeline.test.mjs` (also fails if a lesson's `data-when` won't parse).
- Big timelines: `data-timeline-search` (search box), `data-timeline-scales="log time"` (Deep time /
  True scale switch), `data-timeline-lanes="7"`, and `data-major` on an item so its label
  wins space when the view is crowded. Eras get "Zoom to" buttons automatically.
- Moving between distant events *flies* (zoom out, pan, zoom in; van Wijk–Nuij path) unless the
  reader prefers reduced motion, and every track has a ⛶ full-screen button (F) for the projector.
  `data-timeline-tour` adds **▶ Play the story** (Space pauses): it flies stop to stop through the
  `data-major` items, framing each in its neighbourhood, and stops the moment the reader grabs the
  track. `data-timeline-cosmic` adds Sagan's Cosmic Calendar to the detail card (the universe as one
  year: "Dec 31, 4.6 seconds before midnight"). From JS: `zoomToRange(startYear, endYear)` returns
  `{ fits, zoom }` (True scale can't zoom past what a browser can lay out), plus `play()` / `stopTour()`.
- Phones: a pinch zooms the track, not the page (Safari gesture events, else two touch pointers under
  `touch-action: pan-x pan-y`); lanes shrink to fit the screen's height; chip rows scroll sideways.
  iPhone has no element fullscreen, so ⛶ there moves the timeline to `<body>` as a fixed overlay
  (keeping the lesson's `--font-*`, paper and accent); on a phone held sideways the card sits beside
  the track. Stems and axis dots are their own layer (`.tl-stems`) under every label.

**The Grand Timeline** (`#grand-timeline` in `lessons/humanities/the-ages.html`) is the
site's one-line story of everything and the hub of The Ages lesson. All of it is generated by
`npm run build:ages-timeline` (`scripts/build-ages-timeline.mjs`) from two files:

- `data/ages-timeline.json`: site-wide milestones only (the iPhone, relativity, Origin of
  Species), not every event a lesson lists, each with a `lesson` link and a `strand`.
- `data/ages-lesson.json`: everything The Ages itself teaches: the ages (Era Atlas chapters, plus
  Middle Ages / Renaissance as bridge bands shown inside a chapter), the four systems lenses,
  breakthrough plates, turning points, communication leaps, Daniel 2, and the 3D artifacts. A card
  with `timeline: { join: "<label or artifact key>" }` attaches to an existing item; one with
  `{ when, label, strand }` makes a new item.

The build writes every `<!-- ages:NAME -->` region of the page (timeline, systems lens, Era Atlas,
chronology, Daniel 2, hero stats, and the `#ages-data` JSON the page script reads), so never edit
those regions or copy era data into the script. The Grand Timeline uses the tour and Cosmic Calendar; its last tour stop is "Ages to come?". Above it,
"First, feel the scale" (`#ages-powers`, hand-written, not generated) is four nested bars, each the glowing
sliver of the one above; it pins the selected event on every bar that holds it, and pressing a bar flies the
timeline to that span at True scale (or says how many km wide True scale would need, and uses Deep time).
On phones the Ages "Jump to Age" panel is the lesson-layout bottom drawer: the page script starts it
collapsed (`data-ll-collapsed`), since this page doesn't load lesson-layout.js.
The page reads both ways: timeline items carry
"In this lesson" links (`data-ages-open`) that open and flash the card, cards have "Show on the
timeline" buttons (`data-ages-show` / `data-ages-zoom`), selecting an item opens its age in the
readout and Era Atlas (`data-ages-eras`), and a layer toggle uses the engine's `setMatch(fn)` to
show only this lesson's evidence. `npm test` fails if the page is stale, a date won't parse, a join
matches nothing, or a lesson link or image is missing. When a new lesson teaches a true turning
point, add one milestone for it.

## Lesson rule: branching lineages go through the Family Tree engine

A timeline is one line of events; when the story *branches* (who descended from whom, which line
led to which, where two lines merge, which links are guesses) use `assets/js/family-tree.js` +
`assets/css/components/family-tree.css`, not a hand-built tree. Generations run down the page
(or sideways), so depth reads as time and position as kinship. Showcases: `lessons/bible-studies/
genesis-10-table-of-nations.html` (the seventy clans) and the hominin tree in
`lessons/earth-science/pleistocene-epoch.html#human-tree`.

- Write a nested list: `<ul data-family-tree data-tree-title="…"><li data-group="Shem">…<ul>children</ul></li></ul>`.
  Everything in an `<li>` except its nested list is the card's detail text; the list stays the content
  (print, screen readers, no-JS, List view). lesson-print-button.js loads the engine (and the photo
  lightbox) whenever a page has `[data-family-tree]`.
- Per item: `data-label` (short card title; else the first `<strong>`), `data-when`, `data-group` (inherited
  by children; becomes colour chips) + `data-color`, `data-partner` (+ `data-partner-mark="="` for "often
  treated as the same species"), `data-link="uncertain"` (dotted line and "?"), `data-also-from="id1 id2"`
  (dashed extra lines: a second parent, interbreeding, a merging lineage), `data-here` ("You are here"),
  `data-collapsed`, `id` (only needed as a `data-also-from` target). The first `<img>`/`<figure>` becomes a
  card thumbnail and a click-to-enlarge photo in the detail panel.
- Per tree: `data-tree-title`, `data-tree-flow="down|right"` (first visit; the reader's choice is remembered
  site-wide), `data-tree-view`, `data-tree-generations="Step"` (row word; `off` hides rows), `data-tree-search`.
- Students get Tree (pan, Ctrl+wheel/+/− zoom, fold branches, ⛶ full screen, arrows along kin, F) and List
  views; pressing a card lights its lineage and lists ancestors and children. Print always uses the list.
- Layout is a tidy tree (`layout()` in family-tree.js, pure: per-generation outlines so short branches tuck
  in beside deep ones). Cards are tints of `currentColor`, so dark themes need no contrast-guard help.
  Cards are fixed-size: keep labels short and put the teaching in the detail text.
- Only use it for real descent or branching. A plain sequence is a timeline.
- From JS: `ClassroomOSFamilyTree.create(host, { title, flow, roots: [{ label, text|html, when, group, partner,
  link, also, here, children }] })`. Tests: `node --test tests/family-tree.test.mjs` (layout invariants, and
  every lesson tree must have unique ids, resolvable `data-also-from`, and short labels).

## Dark themes: lessons match the theme automatically

Night, Lava Lamp, Mandelbrot, Vaporwave and Bark all set `html[data-lighting="night"]`. Lessons that hard-code light
panels (`#fff` cards, pastel callouts, a cream page) used to glare in them. `assets/js/contrast-guard.js` (loaded by
nav-mobile.js and lesson-print-button.js on every page) now does two passes, in this order, on every theme change and
DOM change:

1. **Surface pass (`softenSurfaces`)**: re-tones large light panels, controls and light page backgrounds to the theme's
   `--surface-elevated` / `--bg` (neutrals) or a deep version of their own hue (tinted callouts), with matching borders.
   It never touches `img`, `svg`, `canvas`, `video`, small tiles/keys/swatches (square or tall, no words), or anything
   inside `[data-night-keep]`, `[data-score]`, `.fb-shell`, `.as-page`. Media sitting on a panel it darkened gets the
   light backing it was drawn for, so transparent diagrams with dark linework stay readable. Everything is inline and
   undone by `restore()`, so printing (Day theme) is unaffected.
2. **Text pass (`inspect`)**: flips any text that no longer meets 4.5:1 to black or white.

So for a new lesson: use theme tokens where you can (`var(--surface-elevated)`, `var(--text)`), and the guard covers the
rest. To keep something light on purpose (a paper, a colour swatch board, a white-background chart), put
`data-night-keep` on it. A page that must not be themed at all sets `data-theme-scope="independent"` (Color Theory Lab).
Don't paint light panels with `!important` inline styles from lesson JS; the guard's inline colors would lose.

`npm run audit:night` (needs `node serve-local.js`) loads every lesson in a dark theme (`--theme=lavalamp|night|...`)
and counts low-contrast text and bright panels, excluding the shared header. Use `--match=<path fragment>`,
`--save-baseline` / `--check` (data/night-audit-baseline.json), and `--out=report.json` for per-element detail.
Measure after settling: the guard throttles itself on heavy pages, so the default wait is 2.8s.

## Lesson reading font

Paragraphs, lists, quotes, captions, table cells, hints, callouts and the glossary words inside them are set in IBM Plex Sans (`--font-read`). Headings, labels, buttons and menus
stay in Classroom Chicago (`--font-sans`). One rule in `classroom-home.css` ("Lesson reading text") does it by changing the variable, on pages that
theme-registry.js marks `data-lesson-page`. Table headers (`th`) keep the interface font.

- A block that picks its own `--font-sans` also sets `--font-read: var(--font-sans); --font-ui: var(--font-sans);`, or its paragraphs go back to Plex.
- Captions that should follow their figure's own font: `<body data-caption-font="own">`.
- Name callouts `…-callout`, `…-insight` or `…-hint`, or use a `<p>`, so they get the reading font without any CSS.
- A skin changes it with `--skin-font-body` (Terminal and Underwater do). Tests: `node --test tests/lesson-reading-font.test.mjs`.

## Theme → Skin → Background

Three independent layers. A **theme** (`theme-registry.js`) sets colors and suggests a `defaultSkin` and
`defaultBackground`; a **skin** (`assets/js/skin-registry.js`) sets shape only: corners, borders, shadows,
glass, UI/heading fonts, press and hover feel; a **background** (`canvas-bg.js`) draws behind the page. A
visitor's pinned skin (`classroomos-skin`) survives theme changes; "Match theme" un-pins it.

- **A theme with a day and a night is one theme.** Internally it is two registry entries joined by `pair` (`day`/`night`,
  `cathedral-day`/`cathedral`, `oceanic-day`/`oceanic`) with opposite `tone` and the same label. The picker shows one chip, and
  the Day and Night buttons in Settings switch the light of the theme you are in (unpaired themes fall back to plain Day/Night).
  Never add a separate "X Night" chip or a second switch. `nav-mobile.js` holds a fallback copy of the entries, pairs included.
- Cathedral's windows are `canvas-bg-glass.js` (background id `rosewindow`, lazy-loaded WebGL, 2-D glass painted once then lit in
  a shader): sun through the glass onto limestone by day, moon and candles by night. Keep the reading column (`page`) veiled.
- Liquid Glass (`glass`) is the default and adds no CSS or JS. `theme-registry.js` sets `html[data-skin]`
  in `<head>` (no flash) and only fetches `skin-registry.js`, `skins/skin-core.css` + `skins/<id>.css`
  (media="screen", so print is untouched) and `skin-surfaces.js` while another skin is in play.
- `skin-surfaces.js` tags what *looks* like a panel / control / field (`data-skin-surface`) so skins reach
  lessons without knowing their classes. Put `data-skin-keep` on anything that must keep its own look.
  A button holding a layout of its own (a calendar day, a card that is a button) also gets
  `data-skin-shape="tile"`, so a skin can draw it as a slot rather than a labelled button. Blocky's materials are
  theme-independent greys, so contrast-guard.js never re-tones its surfaces or header in dark themes.
- Rules (`node --test tests/skins.test.mjs`): no color literals in skin CSS (mix `var(--text)`,
  `var(--accent)`, white/black/transparent); the logo `.brand` is always Classroom Chicago (`--font-logo`),
  only `skin-core.css` touches it; animations sit inside `prefers-reduced-motion: no-preference` *and*
  `:not([data-skin-motion="still"])`; fonts self-hosted. Reading text keeps a readable font: pixel and
  handwriting faces go on headings and buttons only, never lesson body text.
- Day's scene (`daylight()` in `canvas-bg.js`) composites `day-sky.webp`: clouds and a valley ray-marched by
  `node scripts/bake-day-sky.mjs` (needs a GPU, about 4 minutes; change the art there, not in the canvas code).
  `dayVeil()` hazes the column where page text starts so muted text and links keep 4.5:1; it rests at 12 fps.
  Night (`starlight()`) is the same scene after dark: `nightArt()` tints a copy of the day atlas, then `moon()` and `villages()`
  light it, so a change to Day's land or clouds reaches Night on its own.
  Tests: `node --test tests/day-sky.test.mjs`.
- Add a skin: a registry entry (with `preview` for the settings chip) + `assets/css/skins/<id>.css`.

## Home-page class calendar

`#home-calendar` on `index.html` is a month calendar driven by `assets/js/home-calendar.mjs`
(styles in `assets/css/home-calendar.css`, classes `hcal-*`). Mon/Wed/Fri are the STEAM /
Microschool / Study Hall class days (`CLASS_DAYS`), shown as quiet color tints. It opens in a roomy
Week view (full text, no clipping) with a Month toggle (dots only; details sit below). Everything
else is a marker with a category (holiday, birthday, history, science & sky):

- **Computed, never hand-listed:** US holidays, Easter-based dates (Holy Week, Pentecost),
  Rosh Hashanah / Yom Kippur / Sukkot / Passover / Hanukkah (via the `Intl` Hebrew calendar),
  and equinoxes/solstices (Meeus). Tests: `node --test tests/home-calendar.test.mjs`.
- **Curated:** `data/calendar-events.json` (`md` = `MM-DD`, `y` = original year, which drives the
  "Nth birthday / years ago / ★ milestone every 25 years" text). Each entry links to the lesson
  that teaches it, and the test fails if that lesson file doesn't exist. When you add a lesson
  about a person or dated event, add its entry here.
- **Closures:** add `{ "from": "YYYY-MM-DD", "to": "YYYY-MM-DD", "label": "…" }` to `noClass`
  and Mon/Wed/Fri inside the range render as "No class". It ships empty; nothing is invented.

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
- **Banks:** `data/crossword-bank.json` (crossword vocab) and `data/daily-double-bank.json` (400 curated STEAM, 100 per grade band,
  questions linked to lessons).
- Full screen (the shared `creation-app.js` control) is its own layout, in the "full screen" block of `daily-puzzles.css`:
  one row of chrome (`[data-dp-app]` and `.dp-bar` become `display: contents`), `.dp-panel` is a size container the boards
  fit with `cq*` units, and `html:has(...)` scales the root font so every rem grows on a projector. Game layouts branch on
  width, `pointer: coarse` and `max-height: 500px` (phone held sideways). The game takes focus on entry; F toggles from inside a game.
  On touch screens held upright the crossword's grid card (and Sudoku's board) is a size container that takes whatever height the top row,
  clue bar and keys leave, so it fits by construction (no rem budgets); sideways touch screens put the keys beside it.
  `npm run test:daily-puzzles:browser` (against `serve-local.js`, `PUZZLES_URL=`) checks phones, iPads, Split View and Slide Over.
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
- Tests: `node --test tests/daily-puzzles.test.mjs` (unique sudoku solutions, crossword runs, daily double bank hygiene,
  deterministic boards, 2 triple doubles per day).

## Visitor memory (My Stuff)

`assets/js/visitor-memory.js` gives returning visitors a profile with no account and
no consent prompt, because nothing leaves the browser: one localStorage key
(`classroomos:memory:v1`) plus the reader's existing `reader:pos:*` keys, which it reads
but never rewrites. nav-mobile.js, lesson-print-button.js and ui.js load it; it shows up
as the **My Stuff** settings tab, a heart | save | print pill on every lesson, hearts on
showcase cards, and a "welcome back" strip on the homepage.

- Hearts are declarative: `<button data-memory-like="project|lesson" data-memory-id …>`.
  `<a data-memory-play …>` adds to "Recently played".
- **Save answers** snapshots a lesson's textareas, text/number inputs, selects and
  checkboxes inside `<main>`, then autosaves as the student types. Restoring is explicit,
  so opening a lesson never overwrites saved work. Put `data-memory-ignore` on any
  container whose inputs are sim controls rather than answers.
- **Backup file** (Switching computers? in My Stuff): `exportBackup()` / `importBackup(text)` write and merge a
  `classroomos-my-stuff` JSON (newer entries win, loading twice changes nothing, `local:` books skipped). The file is
  untrusted: every entry is rebuilt field by field, lesson keys must be plain `*.html` site paths and project links
  same-origin. `<span data-memory-avatar>` anywhere shows the current picture (the My Stuff settings tab uses it).
- **Profile pictures** are curated lesson images listed in `data/avatars.json` (credit,
  license, source, lesson). To add one, append an entry and run `npm run build:avatars`.
  The entry's `src` must be an image its `lesson` actually uses; `npm run check:avatars`
  (part of `npm run quality`) enforces that, so credits stay tied to real usage.

## VR headsets (VR mode + VR Lab)

`assets/js/vr-mode.js` (+ `assets/css/vr-mode.css`) makes the flat site usable from a
headset browser. It turns on automatically in Quest/Pico/Wolvic/Vision Pro browsers
(preference `classroomos-vr-mode` = auto|on|off, Settings → Access, or `?vr=on`): ~48px
targets, a hover ring for the laser, the animated background paused, and a 🥽 VR menu with
Full view (fullscreens the biggest on-screen sim's `.ll-sim`/`figure`, or `[data-vr-stage]`),
text size, and on-screen keys (arrows/Space/Enter, or `<body data-vr-keys="KeyW Space">`).
It's injected by nav-mobile.js, lesson-print-button.js and ui.js like visitor-memory.js, but only when it
will switch on (a headset browser, a saved "on", or `?vr=`; choosing On in Settings loads it);
pages without those load it with a plain `<script … vr-mode.js defer>`.
`lib/touch-controls.js` also shows the student-game pads in headsets (rebuild the slugs
in `data/touch-controls.json` after changing it).

**360° page sphere** (`vr/page-sphere.html?src=<page>`, 🥽 VR menu → "360° page"): wraps any same-origin
page around the viewer. WebXR can't take a live DOM as a texture, so the page runs in a hidden same-origin
iframe (`name="classroomos-vr-sphere"`; `vr-mode.js` keeps itself off in it), `assets/js/page-raster.mjs` draws
it to an image (clone the doc, wrap in SVG `<foreignObject>`, inline CSS/fonts/images as data: URLs), and
`assets/js/vr/sphere-layout.mjs` (pure, tested) cuts it into 1280×720 screens: a horizon ring of 8, then a ring
below (max 15; longer pages are cut and say so). A laser hit becomes a page coordinate and the click is replayed
in the iframe, so a link navigates the iframe and the immersive session survives (a real navigation ends it).
Things that will bite: draw from a **data:** URL, never blob: (Chrome taints the canvas, texImage2D then throws);
a nested `<html>` paints no background, so a wrapper div carries it; `:root` rules are rewritten to
`html[data-vr-snap]`; `vh` is pinned to 720 px; app-shell lessons (document one screen tall, an inner panel
scrolls) are found by `findMainScroller()` and expanded in the copy; copy *every* attribute when swapping a
`<canvas>` for an `<img>` (rules key off `id`). Not supported: typing, `<select>`, dragging, live video/WebGL,
cross-origin images without CORS. Tests: `node --test tests/page-sphere.test.mjs`, and
`SPHERE_URL=http://localhost:8080 node tests/page-sphere-browser.mjs` against `serve-local.js`.

**The site theme is the sphere's world.** `vr/sphere-environment.mjs` is one inward-facing sphere (radius 20,
drawn first, no depth test) with one fragment shader and a look per theme from `vr/sphere-theme.mjs`
(`environmentFor(registryTheme)`, pure, tested against every theme in `theme-registry.js`): Lava Lamp is
`LiquidEngine.ThermalBlobs` wax wrapped onto the sphere (`blobToSphere`: box x → longitude, y → latitude, the
heater pool under your feet; don't write a second lava sim), Vaporwave a neon grid floor and striped sun,
Mandelbrot a seam-free stereographic fractal, Night stars, Bark wood grain, and every light theme a tinted sky.
It reads `html[data-theme]` through a MutationObserver, so a theme changed in another tab or in Settings inside
the sphere re-colours it live (theme-lighting.js already turns the `storage` event into `data-theme`); the
control row restyles through `createPanel(...).userData.setStyle`. To add a theme look: add a case to
`environmentFor` and a shader function, then `npm test` (it fails if a registry theme has no valid palette).
Two things bite: a metaball's 1/d² tail is harmless on a flat screen but on a sphere two dozen tails sum past the
threshold everywhere, so each blob's reach is windowed to ~3 radii; and **motion is a comfort setting**, not
decoration: Motion = Auto (calm in a headset, still under reduced motion, full on a flat screen) / Calm / Still /
Full, stored in `classroomos-sphere-motion`. Never make the world move faster than `motionScale()` allows.

Immersive pages live in `vr/` and are listed in `vr.html` from `data/xr-experiences.json`.
Build new ones on `assets/js/xr-kit.mjs` (Enter VR button with honest status, controller/
hand lasers, teleport floors via `userData.teleport`, 30° snap turn, canvas text panels,
drag-to-look desktop preview) and drive them with `renderer.setAnimationLoop` — headsets
pause `requestAnimationFrame` during a session. Comfort rule: teleport and snap turn only,
no smooth artificial motion. Keep a flat HTML version of the same content on the page.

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

## Composer scores are complete and guided

Scores on the music lessons (`<figure data-score>`, `assets/js/score-engine.js`, data in
`data/score-library.json`) are whole pieces students can dissect bar by bar, at the same level as the Fake
Book: song map with named `sections`, Shift-click loop ranges, a measure-by-measure `guide` that follows
playback, and a `source.full` link to the complete printed score. Don't add chunked excerpts. Import new
pieces from LilyPond sources with `scripts/score-import/` (LilyPond reads the source; the result is checked
note by note against its MIDI). A genuine excerpt must say so: `excerpt: { label, of }`.
`npm run check:scores` enforces all of this for `lessons/music/`; engine tests:
`node --test tests/score-engine-whole-pieces.test.mjs`.

Playback mix: `src/score-engine/mix.mjs` (pure) gives each staff a seat (divided orchestral seating),
a family balance and EQ; `playback.mjs` builds the strips and the master bus (hall send, glue
compressor, limiter). Its numbers came from rendering ensemble scores stem by stem and measuring how
much of each part is audible over the rest, so judge changes the same way, not by ear alone. A score
can nudge one staff with `mix: { db, pan }`. Tests: `node --test tests/score-mix.test.mjs`.

Transport (`playback.mjs`): a loop is queued ahead of its seam and never restarts the player, so passes stay exactly in time.
Anything drawn (cursor, lit notes, piano roll) uses `player.heardBeat()`, which allows for speaker delay; `beatAt(currentTime)` is
for scheduling only. Grace notes carry `main` and `lead` so starting or looping on a bar brings them along. Source is
`src/score-engine/`; run `npm run build:engines` after editing. `tests/score-playback-library.test.mjs` plays every score.

Ornaments and tempo: `+tr +prall +mord +turn` (also `+pprall +pmord +dprall`) are played out by `ornaments.mjs`, from the upper note for
Bach to Mozart and from the written note after that. `prall` is the plain zigzag, `mord` the one with a stroke; don't merge them.
`playList(model, separate, true)` returns the printed notes only; use it when comparing with a source. `score.tempos`
(`[{ bar, beat?, tempo, unit?, text?, to?, until? }]`) changes speed mid-piece. `clock.mjs` turns beats into seconds, tempo changes and
held fermatas included, so never compute time as `beats * 60 / qpm`: use `clockOf(model)` or `player.clock`.

Slurs and pedal (`phrasing.mjs`): `"slurs": "1:0-1:2.5 …"` beside a voice's `notes` and `"pedal": "1:0-1:3 …"` on the score, as
measure:beat pairs (measures counted from 1 in written order, beats in quarter notes). Slurs shape loudness and lift the last note; the
pedal gives piano notes a `ring`. Both are drawn. They come only from a source: `scripts/score-import/add-marks.mjs` lines the source up by
its notes and drops any mark whose ends don't match. Don't write pedal or slurs in by hand.

Dynamics and style: `score.dynamics` is one string per staff, `"1:0=p 3:0-4:0< 4:0=f 9:0-11:0cresc"` (`<` `>` hairpins, `cresc` / `dim` words; also from
`add-marks.mjs`). A piano's two staves share their marks. `interpretation.mjs` is what the page leaves open, by the composer's era (`ERAS`): rubato inside
one- to eight-bar slurs (a phrase always gives back the time it takes), a slower close, and short air between unslurred 18th-century notes. None of it
changes a note or a printed tempo mark. Students switch the timing off in Score settings (`player.setRubato(false)`, `clockOf(model, true)`).

Engraving (`engraving.mjs`): fix spacing here, never per score. `spacing.mjs` decides which voice steps aside, shared accidental columns and line breaks;
`skyline.mjs` is one outline of the ink per staff, and tuplets, slurs, fingering, dynamics, pedal and the gap between staves are each set against it, then
added to it. Anything drawn on top later asks `layout.systems[ev.sys].reach(staff, x0, x1, above)` and sizes itself by that system's own `S`: page view
(`readingLayout: 'page'`) draws a bar too long for the paper smaller on its own line. "Whole page" is the default only where staff lines come out at least 3.5px
apart, else page width. `npm run audit:engraving` counts overlaps in every score at three sizes (~20 s; `--match=`, `--show=acc/slur`, `--names`);
`-- --check` compares with `docs/engraving-baseline.json`. Tests: `node --test tests/score-engraving-spacing.test.mjs`.

Guided listening: under every score's guide, `listening-panel.mjs` shows the piece phrase by phrase and up to three ideas that keep coming back, in time
with playback. `listening.mjs` (pure) works both out from the notes, so a new score needs nothing extra. `findMotifs()` finds runs of 4 to 9 notes heard three
or more times (moved, mirrored, twice as slow or fast, one leap changed); `phrasesOf()` finds where the top line breathes and describes each phrase. Say only
what was measured: no match is not proof a phrase is new, so it says nothing. Teaching about meaning belongs in the hand-written `guide`. Highlights are drawn
behind the notes on `score:draw`; the choice is remembered in `classroomos-score-listen`. Tests: `node --test tests/score-listening.test.mjs`.

Map of the piece: `architecture-panel.mjs` draws form, keys, returning ideas and the chords of the current phrase; `architecture.mjs` (pure) works them out.
Keys and chords are best paths over beat slices, so a change has to earn its cost; an unclear chord is `null`, never a guess. The numbers were set against
the keys named in the hand-written section names and guides (`tests/score-architecture.test.mjs` holds that agreement), so rerun it after touching one. Form
names come only from printed section labels (`formOf`); how much of a section returns, and whether a theme's chords still fit a variation, is counted bar
by bar, and a fit is claimed only if it beats the same test on the wrong bars. A variation that is its own score names its theme with `"variationOf": "<score id>"`.

Listening by part: `parts-panel.mjs` lets students hear the melody, bass, accompaniment, an orchestral section or one voice on its own, in front, or left out to play
along. `parts.mjs` (pure) decides what belongs to each: a named soloist or singer is the melody, else the top line; it is called "Top line" when voices imitate
each other. Where the tune is somewhere else, say so on the score: `"tune": [{ "at": "76:0-84:0", "staff": 1, "voice"?: 0 }]` (written like slurs; staff `-1` = no
tune yet; `[]` = on top throughout). In `playback.mjs` each layer of a staff has its own gain (`setParts`, `setFocus`), so a choice takes effect on notes already
sounding; anything that draws notes asks `player.levelOf(note)`. Choosing a part clears the staff checkboxes and the other way round. Tests: `node --test tests/score-parts.test.mjs`.

Grade levels: `levels-panel.mjs` puts K–2 / 3–5 / 6–8 / 9–12 over every guided score, remembered site-wide in `classroomos-score-level` (9–12 is the default and shows
everything). `data-score-level` on the figure hides what is too advanced; nothing is removed. K–2 gets the shape of the tune, beat lamps and clapping; 3–5 letter names,
colors and a one-staff simple version; 6–8 one bar up close. `levels.mjs` (pure) also writes "Check your listening": `questionsFor(model, found, level)` makes every
question a score can answer, `roundOf(all, seed)` picks five. A new question kind is an `add(...)` there; ask only when the answer was measured *and* every wrong choice is
certainly wrong, and leave unclear passages out. `followTune()` picks the line to follow: the melody where `parts.mjs` is sure of it, else the top line, and the wording says
which. Leaving 3–5 puts the reader's own name and color settings back. Tests: `node --test tests/score-levels.test.mjs`.

Practice coach: `practice.mjs` (pure) finds the bars that ask most (speed over six notes, jumps, notes outside the key, cross rhythm), plans the speed steps (`createRun`)
and says when a held passage is due again; `practice-panel.mjs` lists them under the score and runs one from a strip over the notes, so it also works in full screen. Say
what was counted, never that a passage *is* hard. Only the player's "That was clean" saves a checkpoint; speeding up by itself never does. Held passages live in
`classroomos-score-practice`, by bar numbers from 0; measures marked in the ✎ Practice window are listed too. The count-in and click are scheduled in `playback.mjs` on the
audio clock (`count()`, `pulses`, `player.breath` for a count before every pass, `player.onSeam` to change speed exactly at a seam); `pulse.mjs` says what the beat is.
A count is a whole bar (two in short meters) plus the beats before a pickup. Tests: `node --test tests/score-practice.test.mjs`.

Compare performances: a score with `recordings` lets students switch between the computer and a real performer at the same bar, with the notes following either, and see
the speed of both. `performances.mjs` (pure) turns saved bar times into places, pace and facts; `performances-panel.mjs` plays the file, fetched only on Play. Add one with
`scripts/score-import/align-recording.mjs <score> <track> <audio file> --by "Name"`: the track must already be in `data/recording-library.json` (so its license was checked on
the composer page), it finds which repeats were played and whether the recording stops at a section's end, refuses a poor match (judged by how many bars stay `unsure`: right pairs had at most 10%, wrong ones 28% or more) and saves only bar times. Add `--until <second>` when the file runs on into another piece. `check:scores` fails if credit or source drift apart. Claim timing only,
over a few bars at a time; a bar the three passes disagree on is `unsure` and never used. Wikimedia refuses unidentified scripts, so don't fetch from it in a loop.
Tests: `node --test tests/score-performances.test.mjs`.

Checking every selection: `npm run audit:composers -- --sweep=parts|sizes|looks|play` opens the real composer pages and expects **no faults**, so there is no baseline.
`parts` is every selection in all nine instrument versions, `sizes` 320px to 4K with the panels open, `looks` every theme and skin (contrast and layout), `play` that each one plays,
moves and stops. Run one sweep at a time, and only what you touched while working (`--match=<composer or piece>`; a full sweep takes 2 to 17 minutes); `--browser=webkit` is Safari's engine. A "stopped" fault on
a busy computer is usually the computer: run that piece again alone. A staff or voice that rests throughout can't be picked in the workspace, and every single-line part is moved by octaves
into its instrument's written range (`tests/composer-every-part.test.mjs`). An arrangement that replaces the staves must drop `tune`, which names staves by number.

## PCB Maker Studio (lesson + Mac app)

`lessons/engineering/arduino-and-electronics/pcb-maker.html`: `pcb-maker-engine.js` (pure: footprints, rules, Gerbers), `pcb-maker-shell.mjs`
(pure: the 3D case), `pcb-maker-ui.js`, `pcb-maker-3d.mjs`. The Mac app in `software/pcb-maker-studio/` runs these same files; its README has the build
command, and Windows will share them too. So a new feature goes in the lesson, never in the app.

- **Shell** tab: imports STL, OBJ or 3MF through `mesh-import.mjs`, kept as Workbench assets. `project.shells` holds only where each part sits, so undo and
  the browser draft stay small; models live in IndexedDB and in a saved file's `models`. Save with `projectFile()`, open with `openProjectFile()`.
- `checkFit()` treats the board and parts as boxes. A new footprint needs a height in `PART_HEIGHTS` (a test fails without one).
- `window.PcbHost` means the studio is in the app. Put `data-web-only` on anything in the studio's section that belongs only to the website.
- Tests: `node --test tests/pcb-maker-*.test.mjs`; after a change to the studio also `software/pcb-maker-studio/build.sh` and
  `node software/pcb-maker-studio/tests/selftest.mjs`.

## Music Lab Studio (Mac app)

`software/music-lab-studio/` is the desktop companion to Music Lab (JUCE + Tracktion Engine, AGPL, not published with the site): it opens
a `.mlab.zip`, records from an audio interface and runs VST3s. Its README has the build command and rules;
`PLAN.md` maps every web feature to a phase, so a new Music Lab feature gets a row there. Its colors come from the web studio's `--daw-*` values.
Songs must survive a round trip, so a change to `assets/js/music-daw-project.js` means running
`node software/music-lab-studio/tests/selftest.mjs`, which builds its song with that file.

## Instrument lessons open with a sandbox

The guitar, ukulele, violin, drums, saxophone and kalimba lessons start with `<div data-jam="guitar"></div>` as the first
thing in `<main>` (`assets/js/lessons/instrument-jam.js` + `instrument-jam.css`): a touch instrument with letter keys, sounds,
a beat and a four-bar loop. The piano's version is its First sound keyboard (`instrument-first-sound.js`, `piano-voices.js`).

- `jam-kits.js` (pure) says what each one plays: `surface`, tunings, keys, scales, beats and `sounds`. `instrument-voices.js`
  turns a sound recipe into notes through AudioKit. Every sound needs an `about` line on how the instrument makes its sound.
- `jam-scenes.js` paints the instrument on one canvas under the buttons and moves it only while something sounds. `neck()` is
  the shared fret geometry (true 2^(-n/12) spacing), so a drawn fret and a touched fret agree. Text over the picture needs
  its own background chip, or contrast-guard.js will recolour it. `jam-sound.js` has the rooms, finger and breath noises, kalimba wah.
- A sound can be a different instrument: kit fields on the sound (`tuning`, `range`, `pads`, `art`…) win through `setup()`.
  Labels always name the pitch heard, so never use `semis` to fake another size. Sax fingerings come from `saxophone-fingerings.js`.
- Match a new sound's `gain` to its neighbours by rendering it in an `OfflineAudioContext`, not by ear alone.
- Letter keys only play while the board is on screen and focus isn't in a field or another tool.
- Tests: `node --test tests/instrument-jam.test.mjs tests/piano-voices.test.mjs`, and `tests/browser/instrument-jam.test.mjs`.

## Drums: one workspace, one state

The Drums lesson's workspace has four rooms (Learn, Practice, Compose, Studio) and one settings sidebar, a sheet on phones.
`assets/js/lessons/drum-workspace-core.js` (pure) holds the defaults, presets, resets, saved beats and history; `drum-workspace.js` draws them.

- Everything the beat builder and sidebar can change is one plain object. `BEAT` keys (meter, tempo, swing, hits) belong to the beat and are saved with it;
  the rest are settings. Presets and **Reset settings** touch settings only, **Clear the beat** only the hits.
- A new setting needs a default, a name in `NAMES` and one `data-dw-set` control in `#drSettings` (a test counts them); undo, reset and autosave follow.
- The builder in `drums.js` gives `get()`, `put(changes)` and `onChange(label)`. `put()` never stops playback unless the meter changes.
- The kit is shared with Music Lab (`classroomos.drumStudio.v1`), so the last choice made in either place wins. `DrumStudio` with `compact` is the sidebar's version.
- A homework link (`#g1=`) loads over the student's own beat as one undo step.
- **Worksheet** (`#worksheet`, `instrument-worksheet.js`) is the one place to make a drum printout. Every player's "+ Add to worksheet" and the builder's go there (`drill` = a lesson pattern
  by set and number, `beat` = a built beat as its homework-link code, `technique` = one of the twelve techniques, whose
  notation is in `drum-techniques-data.js` and drawings in `drum-technique-art.js`; `printOnly()` prints one by itself). Don't add another practice list or print sheet. The Homework sheet stays separate: it keeps one sheet per student.
- **Rhythm engine** (`assets/js/rhythm-engine.js`, `RhythmEngine`, pure): the one place that knows where a hit falls. 5040 ticks to a quarter, so 3, 5, 6, 7 and 8 parts
  are whole numbers. A pattern is `{ meter, splits, tracks, swing, swingStrength, swingUnit, feel }`: `splits` is `{ hands: [4, 3, …], feet: […] }`, parts per beat, kept only
  where it isn't sixteenths, and a track string has one character per part (`kick` and `pedal`, the hi-hat foot, follow `feet`, everything else `hands`). Never turn a string index into time by hand:
  `layout()` gives the cells, `events()` what is played, `between()` what falls in a stretch of time, `setHit` / `setSplit` / `setMeter` / `regrid` the edits.
- Three times are kept apart: written (`t`, what the staff draws), heard (`at`, with swing) and feel (`nudge()`, a few ms). Swing and feel never change the notation. Swing 100 is
  2 to 1 and 150 is 3 to 1; it moves only straight beats, never tuplets or /8 meters.
- `toNotes(pattern)` is for other tools: Music Lab opens `music-lab.html#g1=…`, the same code homework links use, through it. The Fake Book's drums aren't on the engine yet.
- Links made before splits existed must keep opening the same; `encodeGroove` / `decodeGroove` in groove-sheet-core.js add `split`, `swing` and `feel` only when they are needed.
  The `pedal` lane came later than the code, so it travels beside it as `foot=`; never add it to `LANES`.
- What is written around the notes is optional and survives onto the homework sheet (`cleanMarks()`): `sticking` (hands), `footing` (two bass-drum pedals), `grace` + `graceStick`,
  `buzz`, `dynamics` (`"0=p 0.6-3< 3=f"`, in beats from 0; it changes loudness, never time) and `notes` (`"4. 8 r2"`, for held notes and rests). `notes` is drawn only while it still matches the
  snare track, so an edited bar falls back to plain spelling. Links don't carry these.
- **One groove, many ways** (`#groove-families`, in Beats): printable pages that also play. `groove-families-data.js` has 8 famous grooves × 8 versions, `drum-drills-data.js` 27 exercise
  pages × 12, numbered straight through (add pages at the end and put them on a shelf in `GROUPS`), and `drum-rudiments-data.js` the 40 standard rudiments; `groove-families.js` draws and prints all three. A page's `keep` is its "Stays the same" as data, and the tests hold every bar to it. Name a recording in
  `from` only when the credit is certain. Exercises are our own: never copy a method book's. Every page must print on one sheet (`fitStaves()` narrows tall staves), so print all of them after a change.
- Tests: `node --test tests/groove-families.test.mjs tests/rhythm-engine.test.mjs tests/drum-workspace.test.mjs tests/groove-sheet.test.mjs`, and `tests/browser/drum-workspace.test.mjs` for the real page
  (it also measures when each note is played).

## Sheet Music Trainer: the PreK–12 learning path

`lessons/music/theory/sheet-music-trainer.html#path` ("Your path") sits on top of the trainer's drills, rhythm room and
sight-reading. `assets/js/lessons/trainer-curriculum.mjs` is the whole curriculum (pure): each skill has a grade, one of six
strands (`STRANDS`: pitch, rhythm, aural, harmony, performance, creative), prerequisites and one `practice`.
`trainer-path.mjs` only draws it. Phases 1 (path), 2 (early childhood), 3 (rhythm), 4 (notation), 5 (ear training), 6 (sight-reading) and 7 (instruments) of a larger roadmap are built; new exercises should arrive as skills here.

- `drill(id, level, set)` practises a trainer drill with that level's `LEVELS` entry narrowed by `set` (`{ clefs: ['bass'], accProb: 0 }`);
  `rhythm(set, mode, bars)` and `sight(level)` open those rooms; `map(id)` / `self(page, task, check)` are self-checks. A `map` skill
  reuses the id and the saved rating of `music-curriculum.mjs` (the Music skill map), so rate it in either place.
- Evidence lives in the trainer's own `stb-stats-v1` (`skill:<id>`, `round:tap:<set>`, `round:sight:<level>`); the starting point is
  `classroomos:music-path:v1`. Shown = 80% over 8+ first tries, or 3 to 6 rounds. Never rename a skill id.
- Grades are starting points, never locks. Skills below the start are assumed until practice says otherwise; a weak skill sends the
  student to the prerequisite nobody has checked. Placement (`createPlacement`) sets a start per strand and never marks a skill shown.
- `?skill=<id>` opens a skill (what teachers copy). Don't reorder the rhythm `SETS` or sight-reading `levels`: skills point at them by number.
- **Rhythm room:** `rhythm-gen.js` (`window.RhythmGen`, no DOM) writes endless rhythms of 1 to 8 bars from each set's `cells`, 12 ticks to a
  quarter (sixteenths 3, triplets 4), then counts, engraves, makes dictation look-alikes and the missing note. `rhythm-practice.js` is the
  room: sound, tapping (two pads, F and J, for `poly` sets), grading. Add a rhythm by appending to `SETS`, with `need` listing what must appear.
  A finished round also counts as `round:tap:<set>:4` or `:8` when it was that long; practising one bar of it counts for nothing.
- **Notation room:** `notation-gen.js` (`window.NotationGen`, no DOM) and `notation-practice.js`. `read` sets are eight-note lines (landmarks,
  by interval, grand staff, alto, tenor, clef changes); `mark` sets are one question about an accidental, dynamic or articulation. In the
  curriculum: `line(set, pace)` and `mark(set)`. `sounding(notes, key)` is the one place the accidental rules live. A line also records
  `round:read:<set>:20` and `:30`, which count only notes that were right first time *and* fast enough. Append to `SETS`; never reorder.
- **Bell room** (PreK to Grade 1): `bell-games.js` (`window.BellGames`, no DOM) makes 16 games for children who can't read yet and
  `bell-room.js` plays them. In the curriculum: `bells(game, need)`; evidence is `round:bell:<game>`, first tries only. Four `read` games fade
  from colored bells to black notes (`aids()`). Keep words few and targets big. "Read it to me" uses on-device voices only. Append to `GAMES`; never reorder.
- **Ear room** (Grades 2 to 11): `ear-gen.js` (`window.EarGen`, no DOM or microphone) writes, plays and checks 21 exercises and `ear-room.js` runs
  them: writing tunes, rhythms and progressions down, naming chords, cadences and intervals, movable against fixed Do, and singing. In the
  curriculum: `hear(set, need)`; evidence is `round:hear:<set>`, the first check only. Tunes are steps from movable Do (minor is La-based);
  `name(piece, step, system)` gives movable, fixed or letter names. Rhythms are compared by sound, so two spellings of one silence match.
  `listenFor()` grades the first steady note, in any octave, from `fake-book-pitch.js`; never let it listen while a sound plays. Append to `SETS`; never reorder.
- **Sight-reading room:** `sight-gen.js` (`window.SightGen`, no DOM) composes and draws; `sight-reading.js` plays, listens and marks. Room levels 0 to 7 are
  the older fixed pieces; `LEVELS[0]` is level 8 (`FIRST`), saved as `round:sight:8`. A phrase is a chord plan, a rhythm that comes back, chord notes on the beat and
  steps between; `hands` is `steady`, `turns` or `canon`. Time is in quarter notes, but in 6/8 and 9/8 BPM counts dotted quarters (`quarter()`). Every level is drawn by
  `svg()`, the older ones through `finish()`. Wait mode records notes found first try, not whole clean passes. Append to `LEVELS`; never reorder.
- **Instrument room:** `inst-gen.js` (`window.InstrumentGen`, no DOM) and `inst-room.js`: read a line and answer on piano keys, a guitar / ukulele / violin neck,
  saxophone keys, a drum kit or word buttons, plus one-question sets (chord diagrams, transposing). Pitches are written pitch; `sound` is what is heard. In the
  curriculum: `play(set, need)`; evidence is `round:inst:<set>`. Strings are listed thinnest first, as tab prints them. Append to `SETS`; never reorder.
- **Instrument pathways:** `TRACKS` in the curriculum. A skill with a `track` joins the path only when the learner picks that instrument (`instrument` in the saved plan),
  and is never assumed known from a school grade. A track may need main-path skills, never another track's; the test also requires every room set to be on a track.
- Tests: `node --test tests/inst-gen.test.mjs tests/sight-gen.test.mjs tests/ear-gen.test.mjs tests/bell-games.test.mjs tests/trainer-curriculum.test.mjs tests/rhythm-gen.test.mjs tests/notation-gen.test.mjs`, `node scripts/check-trainer-interactions.cjs`.

## Shared sim helpers

New lesson sims should reach for these instead of hand-rolling canvas/Three/Matter
boilerplate (and instead of pulling Three.js from yet another CDN version — lessons
have accumulated r128, r134, and three different 0.16x pins alongside the vendored
copy):

- `<script src="../assets/js/sim-kit.js"></script>` — `SimKit.canvas2d(canvas, opts)`
  for DPR-aware canvas sizing/resize, `SimKit.loop(fn)` for a rAF loop that pauses
  when the tab is hidden, `SimKit.theme.colors()` / `SimKit.theme.onChange(cb)` for
  reading the site's `--bg`/`--text`/`--accent` CSS custom properties instead of
  branching on `dataset.theme` by hand. `SimKit.noise.fbm(x, y, octaves)` (plus
  `.value`, `.hash`) is the deterministic value noise for procedural terrain/clouds/
  turbulence; don't paste another `hashN`/`fbm` stack into a lesson
  (`tests/sim-kit-noise.test.mjs` pins its output).
- `assets/vendor/three-bundle.min.js` (rebuild with `npm run build:three`, source in
  `scripts/three-bundle-entry.js`) — the single pinned Three.js build (matches the
  `three` devDependency used by `scripts/build-breadboard-model.mjs`), plus
  `OrbitControls`/`OBJLoader`/`GLTFLoader`/`DRACOLoader`. Pair with
  `assets/js/sim-kit-three.mjs`'s `createScene(canvas, { THREE, ... })` for
  renderer/camera/resize setup. See `lessons/3d-design/cad-and-printing/cad-camera-controls.html` for a worked
  example.
- `assets/vendor/matter-bundle.min.js` (rebuild with `npm run build:matter`, source
  in `scripts/matter-bundle-entry.js`) — a pinned Matter.js build (`Engine`,
  `Bodies`, `Body`, `Composite`, `World`) for sims that need real 2D rigid-body
  collision instead of independently-moving points. See `assets/js/cymatics/cymatics-lab.mjs`
  (`separateGrains`, the Cymatics lesson's sand) for a worked example.
- `assets/js/cymatics/plate-physics.mjs` — real Chladni-plate physics in SI units: Kirchhoff plate
  modes for a centre-bolted square or circle (polar Rayleigh–Ritz with the bolt clamped exactly),
  driver/bow modal forcing and ring-up, with `granular.mjs` for sand that lifts off where Γ = ω²A/g > 1
  and Faraday's air-streamed powder. Tests (`tests/cymatics-plate.test.mjs`) check it against the exact
  free-circle Bessel solution and Leissa's square-plate values; keep them passing if you touch the
  solver, and keep `SQUARE_TRUST` honest (the lesson shades frequencies above it as "beyond the model").
- `<script src="../assets/js/liquid-engine.js"></script>` — `LiquidEngine` for liquids:
  `Surface` (1-D waves), `Particles`/`FlowParticles`, `DepthField` (2-D depth-averaged grid
  flow over terrain for lava fields, floods and mudflows; conserves volume, has a yield threshold
  and cooling, `stats().balanceError`) and `ThermalBlobs` (buoyant lava-lamp wax that merges and
  splits). `liquid-engine-three.mjs` renders them (`createLiquidSurface`, `createDepthFieldMesh`
  drapes a DepthField over terrain). Don't hand-roll another lava/flood grid; see
  `lessons/earth-science/volcano-simulator.html` and `assets/js/canvas-bg-lava.js`. Tests:
  `node --test tests/liquid-engine.test.mjs`.

- `<script src="../assets/js/arduino-art.js"></script>` — the one illustration engine for
  every Arduino drawn on the site (UNO R3, UNO R4 WiFi, UNO Q, Nano Every). Drop in
  `<span data-arduino-art="uno-r3"></span>`, or call `ArduinoArt.create(model)` to get an
  SVG `<g>` plus real pin/part coordinates (`pins['13']`, `pins['GND#2']`, `anchors.usb`)
  for wiring, hotspots and LED states. Don't hand-draw a new board; add a model there.
  Schematic symbols ("U1 Arduino Uno" blocks) stay as schematics.

Existing lessons on other Three.js versions or hand-rolled canvas loops don't need to
be migrated proactively — migrate opportunistically when touching that lesson anyway.

## 3D design tools: Workbench and Forge

Both run on the Manifold kernel through `assets/js/forge/engine.mjs` (`engine.run(part)` builds and
print-checks; `engine.scoped(fn)` builds anything and frees the WebAssembly objects; build code that
uses `new Manifold(...)` must pass it to `ctx.track`).

- **Forge** (`forge.html`, `assets/js/forge/`) is parametric: pick one of the parts, set numbers, print.
  - The **Drives** shelf (`drive-parts.mjs`, outlines in `drive-outlines.mjs`) prints helical/herringbone, bevel,
    worm + wheel, planetary, rack, cycloidal and leadscrew parts for the Mechanical Drives lesson. Threads and worms
    use 30° flanks so they print upright without supports.
  - **Demonstrate**: a part with moving pieces returns `demo: { mode: 'spin'|'swing', input, note, pose(u), ghost? }`
    from `build()`; `pose(u)` gives each body a list of steps in its own pre-layout mm (`['z', deg, pivot?]`,
    `['t', x, y, z]`). `demo-player.mjs` plays it on Three.js meshes (Forge's button and `part-viewer.mjs`, the
    lessons' 3D view); `engine.demoCheck()` moves the real solids through the same poses and reports overlaps.
    A new moving part needs a demo, and `tests/forge-demos.test.mjs` fails if its defaults bind.
- **Workbench** (`workbench.html`, `assets/js/workbench/`) is the free-form builder: shapes + holes
  (Tinkercad-style; a hole cuts the solids in its own group, top-level holes cut everything), groups
  with pivots, patterns, a keyframe timeline, print check, STL / animated GLB / OBJ / PNG.
  - `shapes.mjs`: the shape library (plain data + `build(ctx, p)`). `len` params are written as
    tabletop millimetres and scaled per project preset and shape `kind` (a wall drops into an
    Architecture project at 6 m, into a print project at 60 mm). Mark radially built shapes
    `axial: true` so they keep their axis as the centre.
  - `model.mjs`: project format (`.workbench.json`, validated), transforms (`T·R·S·T(−pivot)`, Z-up),
    evaluation, print bodies, animation keys. `templates.mjs`: the starter gallery; `workbench.html?
    template=<id>` (or `?new=<preset>`) opens one from a lesson link.
  - `export.mjs` converts Z-up mm/m to glTF's Y-up metres node by node, so pivots and the animation
    survive. The page uses `TransformControls` from `three-extras.min.js`.
  - Tests: `npm run test:workbench` (every shape at its range ends must be closed, every template
    must build, round-trip and fit the printer at its print scale). When you add a shape or template,
    the test covers it automatically.

## Pivot animator rig library

`＋ Rig library…` in `lessons/2d-design/pivot-stick-animator.html` adds jointed presets. A rig is plain data in
`data/pivot-rigs.json` (categories + rigs); `lib/piv-rigs.js` (pure, no DOM) validates it and compiles it into the
figure type `piv-engine.js` already draws, so rigs tween, mirror, undo and save like any figure.
`assets/js/lessons/pivot-rig-library.js` is only the dialog (cards, search, "My rigs", share), and the animator's
`addRigFigure()` puts a compiled rig on the stage. Tests: `node --test tests/pivot-rigs.test.mjs`.

- A bone is `{ id, parent, a: joint, b: tip, w, color, shape: line|disc, z }`; parents come first. Angles are absolute
  radians per bone, positive = clockwise (y is down). `poses` are degrees *added to a bone's rest angle*, by bone id.
- Artwork bones add `els` (top-level element numbers of `svg.src`, counted after title/defs/style) and `clip`
  `[x, y, w, h]`. The engine crops the SVG to the clip, keeps only those elements, rasterises it to a PNG data URI
  and uses the joint as the pivot. Number elements by paint order; the test fails if an index or clip is off.
  To rig a new site SVG: copy it under `assets/images/pivot-rigs/`, split it into parts, add a credit.
- Library SVGs are cut by element number, so never edit those copies (the test compares them to the originals).
- The `.piv` format has no joint offsets or artwork; the animator tells students to use Save drawing project instead.
- Students save a stage figure as a rig (`Rigs.rigFromFigure`: stroke figures only, current pose = rest pose) into
  `classroomos:pivot-rigs:v1`; shared `.rig.json` files may not carry artwork parts.

## Mesh import + Print Prep

The plan for what's left (a mesh simplifier, SVG text,
a Print Prep layer-direction hint) is in `docs/3d-tools-next.md`. Read it before picking up 3D import/export work.

**One importer for every tool.** `assets/js/mesh-import.mjs` (pure, async) reads STL (binary and ASCII, multi-solid),
OBJ (polygons, negative indices; Y up → Z up) and 3MF (ZIP with deflate via `DecompressionStream`, declared units,
components, build transforms, Bambu/Prusa `p:path` object files, support objects skipped). `readMesh(buffer, name)`
returns Z-up soup in the file's own units plus `units: { unit, certain, reason }` (STL/OBJ units are guessed from size;
our own OBJ export says "units: metres"); `toMillimetres()` converts. Don't write another STL parser in a tool: import
this (Marble Studio already does). Writers stay in `fab-io.mjs`, which now also has `write3mf(bodies)` (stored ZIP,
millimetres, one object per body). Tests: `node --test tests/mesh-import.test.mjs`.

**Print Prep** (`print-prep.html`, `assets/js/print-prep.mjs`) opens any of those, ranks orientations, lays a clicked
face flat, fixes units/scale, and exports STL or 3MF. The maths is `assets/js/print-orient.mjs` (pure): `analyze()`
gives bed contact, overhangs (Forge's `overhangs()`, so bridges match Forge) and a support-volume estimate from a grid
of vertical columns down to the nearest upward surface; `rankOrientations()` tries each large flat face down and
sorts by support volume + a wobble penalty for small contact + height. It does not judge strength (layer direction);
the page says so. `?model=<same-site path>` opens a model by link, `?sample` the tilted L-bracket.
Tests: `node --test tests/print-orient.test.mjs`.

**Imported models in Workbench** are assets (`assets/js/workbench/assets.mjs`): welded corners + triangles in the file's
own units, id = a hash of the geometry, plus name/source/licence. A node is `{ shape: 'mesh', params: { asset, units } }`
(the `IMPORTED` shape in shapes.mjs, kept out of `SHAPES` so the library and shape tests ignore it). The project tree,
undo log and localStorage autosave hold only the id; the page keeps assets in a Map and IndexedDB (`asset-store.mjs`),
and Save a copy writes the ones it uses into an `assets` section (base64, checked against the id on open). Pass
`{ assets, toMm }` in the evaluator opts. A model Manifold can't close (`checkSolid`) is **display-only**: drawn and
exported for games, never cut, never a hole, left out of the print with a reason. Limits: 100k triangles per import,
250k per project. Tests: `node --test tests/workbench-import.test.mjs`.

**SVG drawings in Workbench.** `assets/js/svg-outline.mjs` (pure; its own tokenizer, so nothing in the file runs or
loads) turns an SVG into filled outlines in millimetres: every path command incl. arcs, rect/circle/ellipse/polygon,
nested transforms, fill / fill-rule / display from attributes, `style=""` and simple `<style>` rules, units from
width/height + viewBox (px read at 96 dpi and flagged as a guess), y flipped, centred, simplified (RDP) to a point
budget. Text, stroke-only lines, images and `<use>` clones are skipped with a warning naming the Inkscape fix. The
result is an outline asset (`kind: 'outline'` in assets.mjs, id = hash of its canonical JSON) extruded by the
`IMPORTED_SVG` shape (`{ shape: 'svg', params: { asset, w, h } }`, Manifold CrossSection per path with its fill rule,
so letters keep their holes); Hole engraves it. Tests: `node --test tests/svg-outline.test.mjs`, and the SVG cases in
`tests/workbench-import.test.mjs`.

**DXF in Blueprint Drafting.** `assets/js/dxf.mjs` (pure) writes the drafting board as ASCII R12 in mm (third-angle
sheet, layers OUTLINE/HIDDEN/CENTER/DIMENSIONS) and reads DXF back (lines, polylines, arcs/circles as segments, one level
of blocks; skipped entity types are reported by name). `workbenchSvg(project)` is "Build it in Workbench": refused with a
reason unless the three views agree on width, height and depth. Tests: `node --test tests/dxf.test.mjs`.

**Hand-off** (`assets/js/handoff.mjs`) passes one file between tools through IndexedDB (10-minute slot):
`sendAndOpen(url, { bytes, filename, from })` from a click, and the receiving page checks `arrivedByHandoff()` then
`takeFile()`. Forge, Workbench and Marble Studio send to Print Prep; Print Prep and Blueprint Drafting send to Workbench (a `.svg` hand-off goes to `importSvg`, extruded to the root's `data-workbench-height` mm). Use it rather than
a query string or localStorage for anything bigger than a few KB.

## Marble Studio (sculpture lesson)

`lessons/3d-design/sculpture/marble-sculpture.html` ("In the Likeness") carves a 40 × 56 × 36 cm marble block.
`assets/js/sculpture/marble-core.mjs` is pure (no DOM/Three): the stone is a Uint8 density field (0 air … 255
stone, surface at 127.5) plus a per-voxel `finish` byte (which tool touched it last; the shader turns it into
pits, claw grooves, facets, scratches or polish). It holds the six tools, edge spalling, `findDetached` (stone
cut free of the base falls off), maquettes as signed distances (`REFERENCES` presets, front+side drawings,
or an STL voxelised by 3-axis parity vote), the pointing machine, `measure()` (likeness = IoU + front/side
silhouettes), the autopilot (`STAGES`, `planStage`, `autoStep`: never cuts inside the maquette), chunked
naive surface nets with volumetric AO, undo journals per 16³ chunk, RLE saves and STL export.
`marble-studio.mjs` draws it with the vendored Three.js (procedural veined marble via `onBeforeCompile`),
mounts on `[data-marble-studio]`, and has its own full-screen button (`data-present="off"`). Add a maquette
by appending to `REFERENCES`; `node --test tests/marble-sculpture.test.mjs` checks every preset stands on the
base in one piece and that the autopilot never over-cuts.
`assets/js/lessons/trio-planner.js` (`[data-trio-planner]`) is the quarter's Trio Challenge planner (moves in
one piece · useful · likeness, any combination), used there and on `3d-design.html#grand-challenge`.

## Engine-neutral game lessons: Tool Rosetta + Rosetta 2D

Game and 3D lessons teach ideas, not brands. Don't write engine-specific comparison
tables or "do this in Godot/Blender" steps by hand:

- **Tool Rosetta** (`assets/js/tool-rosetta.js`, data `data/tool-rosetta.json`): drop
  `<div data-rosetta="loop.frame cam.follow"></div>` in a lesson to show one idea across
  every engine (`game` family) or 3D app (`model` family). Students' column choice persists
  site-wide. Add a new idea as a concept with a cell for *every* tool in its family;
  `npm run test:rosetta` fails on empty cells or unknown ids in lessons. Reference page:
  `lessons/computer-science/graphics-and-games/tool-rosetta.html`.
- **Rosetta 2D** (`assets/js/rosetta2d/rosetta2d.mjs`): the in-house engine, one
  dependency-free ES module (~10 KB gzipped). Node tree with `ready` / `update(dt)` /
  `fixedUpdate(dt)` (fixed 60 Hz), `Body` (moves + collides), `Area` (enter/exit),
  `TileMap` (`fromRows`, Tiled JSON in/out), `Sprite`, `Shape`, `Text`, `Timer`, camera,
  named input actions, layers/masks. Conventions: pixels, y down, x/y = centre, dt in
  seconds. Scenes serialise with `toJSON()`/`fromJSON()` (custom classes need
  `static type` + `register()`); that JSON is what future engine exporters translate, so
  keep new features serialisable. Its `r2d` Rosetta column must stay in sync with the
  real API. Examples in `assets/js/rosetta2d/examples/`; page
  `lessons/computer-science/graphics-and-games/rosetta-2d.html`; tests
  `tests/rosetta2d.test.mjs` (headless: `new Game()` + `game.step(dt)`). Keyboard input
  goes to `Game.active` (last clicked/focused/started) so several games can share a page.

## Game Studio 3D (Rosetta 3D)

`game-studio.html` + `assets/js/game-studio.mjs` is phases 1–10 of the 3D companion to Rosetta 2D: play a character in a
level (Play), or build one (Build; `?build`, `?level=village` open it that way). **Playtest in 3D** in the Character Studio sends a humanoid-rigged GLB there through `handoff.mjs`.
Pure or nearly pure modules in `assets/js/rosetta3d/`:

- `scene.mjs`: the engine-neutral scene JSON (`classroomos-scene3d`: metres, Y up, yaw 0 faces +Z, like glTF) and its
  validator. Keep new features serialisable; engine exporters will translate this file. It drops unknown fields, so a new field
  must be added there. `testing-grounds.mjs` and `starter-levels.mjs` are the built-in levels.
- `scene-edit.mjs` (pure): every edit, as functions that return a new scene and leave untouched objects `===` (undo and
  `level-view.mjs` rely on it, so never change a scene in place). Also `PIECES` (the Add buttons), `review()` (Level check) and
  file open/save. `editor.mjs` is only the mouse, keys and panel; `level-store.mjs` keeps a student's levels in localStorage.
  Editing a built-in level makes a copy. `world.load(scene)` swaps levels in place; respawn the character after it.
- `terrain.mjs` (pure): sculpted land (`scene.terrain`, a height and paint grid in base64), `water: { level }` and `plants`. It holds
  the file format, collision (`rayLand`, `touchLand`), brushes, landscapes and planting. Every square is split along the same
  diagonal in the collision and in `land-view.mjs`; change both or feet sink. Swap land with `setLand()` in scene-edit.mjs, which
  carries whatever stands on it. `land-tools.mjs` is the brush and panel: a stroke keeps its own unrounded heights and starts from
  the level as it was. The Wilderness level is grown from `SimKit.noise` when first opened, so it is a getter in `LEVELS`.
- `physics.mjs` (pure): loose objects (`object.physics: { weight, bounce, grip }`, boxes and balls) and `scene.joints` (hinge, weld, rope,
  spring). Our own soft-step solver, not a library: contacts found once per step, six substeps, sleeping groups. `createWorld()` makes one only
  when a level has loose objects and rewrites their collision boxes in place, so rays and the character meet them where they are. The tests
  compare it with textbook answers (free fall, sliding, rolling, pendulum and spring periods, floating depth); keep them passing if you touch
  it. Joint points are world positions at the start of the level, so every edit that moves an object must move them (`carryJoints`) and every
  edit that removes one must call `mend()`. A goal with `by: <object id>` waits for that object, not the player. `world.reset()` puts it all back.
- `lighting.mjs` (pure): `scene.sky` (`time, turn, fog, fill, day`) and lamps. A lamp is any object with a `light`, so it moves, copies, falls and
  is carried like the rest. `skyAt()` gives every colour and strength at one moment and must stay smooth through a whole day (a test steps
  through it minute by minute); no `sky` means the light follows the site's day or night theme. Flames stay slow and shallow (flash safety).
- `light-view.mjs` draws it: sky dome, sun or moon, fog, and a fixed set of Three.js lights that the nearest lamps take turns in (`createSlots`
  fades them). Never add a Three.js light per lamp: changing how many there are rebuilds every material. Whatever swaps a level must call
  `lights.sync(level)` beside `levelView.sync(level)`. `lights.update()` is the only place that sets the sun, fog and background.
- `rules.mjs` (pure): game logic as data. `scene.vars` and `scene.rules` (`{ when, if, do, else, once, off }`), and the block lists `WHEN` / `IF` / `DO`
  with each block's fields, starting values and plain-English wording. The editor, the validator and the sentences are all made from those lists, so
  a new block is one entry there plus its case in `game.mjs`. A rule points at things by object id, `&Group`, `#tag` or `@it` (what set it off); `''` is
  an empty slot. Use `mapRefs()` for anything that changes ids, and `goalsOf(scene)` for goals: `scene.zones` also holds areas (`area: true`).
- `game.mjs` (pure): runs the rules and finds reached goals. Order each step: `world.step`, `player.step`, `game.step`; restart is `world.reset()`,
  `player.respawn()`, `game.reset()`. Events are edges (arriving, not being there), all noticed before any rule acts. The world does the moving:
  `slide()` (carries riders, waits for a player in the way), `setOff()`, `world.part(id)`. `showParts()` in level-view.mjs draws what is hidden.
- `rule-editor.mjs`: the Rules and Variables cards. `GAME_PIECES` in scene-edit.mjs are pieces that bring their rules; `insert()` gives those new ids,
  shares variables by name, and adds a rule about a tag only once.
- `quest.mjs` (pure): hearts (`scene.health`), the bag (`scene.items`, twelve kinds, pictures from `ICONS`) and goals in order (`after`, `bonus`, `by: '@count'`
  with a variable). `game.mjs` plays them: a hit is ignored for `safe` seconds after the last one, falls are measured from the highest point, and with no hearts
  left the player goes to the checkpoint or the level restarts. A checkpoint is only a rule step (`checkpoint`) that sets `player.place`. A rule may finish a goal
  before its turn. Pieces that hurt return `health: true`, which gives the level hearts. A `touch` rule's `again` repeats it while touching. An item does nothing until
  a rule has `when: { type: 'item' }`. Items are shared by name when pieces are added. `quest-editor.mjs` is the Hearts and bag card and the goal fields.
- `minds.mjs` (pure): the people in a level as data (`scene.people`). A mind is a state machine: `states` with a `do` from `ACTS` and `exits` from
  `EXITS`; `talk` is lines and answers carrying the same IF / DO blocks as rules. A new act or exit is one entry there plus its case in
  `people.mjs`. `PEOPLE_PIECES` are the ready-made ones. A rule names a person's state as `person/state`; anything that walks every rule block must
  use `scripts(scene)`, which includes conversations, and `mapPerson()` when ids change.
- `people.mjs` (pure): runs them: sense, think, act, each with its own `createCharacter(..., { home, hands: false })`. `world.near` makes people solid to each
  other. All of them share a fixed amount of path-finding a step (`WORK`), so a search may take several steps.
- `nav.mjs` (pure): A* over 40 cm squares that asks the world what the controller asks (step, slope, headroom), several floors to a square.
  Whatever opens or shuts a way must raise `world.version`. Walkers don't jump, swim or ride. Nothing here may use `Math.random()`: levels replay the same.
- `crowd-view.mjs` draws them (the dummy, dressed by bone) with speech signs. `person-editor.mjs` is the Selected panel for a person; a stop is
  `person@2` to the editor. `panel-edits.mjs`: every field's edit goes through `later()`, or a click straight after typing is lost.
- `controller.mjs`: the capsule character controller. The capsule floats at knee height and down-rays find the floor, which
  is what climbs stairs; faces steeper than `maxSlope` push sideways only. Settings are heights and speeds, never raw forces.
  Objects with `motion` carry riders: call `world.step(dt)` before `player.step(dt)`. Nothing handles being crushed, so
  movers reach down to the ground and stop at least 1 m short of walls. Crouch stands up only with headroom.
- `camera.mjs`: the five cameras (`MODES`: follow, shoulder, first, side, top) and their wall avoidance.
- `animation-graph.mjs` (pure): which clips play, their weights (always summing to 1) and times. Idle, walk and run mix by speed
  on one stride `phase`; `pace` (foot travel) stops skating and `lead` lines the feet up. Change playback here, not in the mixer.
- `character.mjs`: loads any GLB (packed data only, never outside URLs), finds clips by name into `SLOTS` or takes the student's
  choice (`setSlots`), strips root motion, measures pace and lead, then writes the graph's weights and times to the mixer. After it
  come the hand-made bends (crouch, landing) and `foot-ik.mjs` (each foot reaches the ground under it); both are undone next frame.
  Missing walk/run/jump clips are made only for rigs whose bones carry `userData.canonical`.

`node --test tests/rosetta3d.test.mjs` steers a character through every station, so run it after moving a block or touching
the controller; a new station or starter-level goal needs a route there (Market Town and Ember Keep have their own tests, played from start to finish). Later phases: engine export, publishing.

## Formula explainer and its lab

`assets/js/formula-explainer.js` (+ `components/formula-explainer.css`, loaded by page-modules.js) turns a
lesson's formula box into clickable symbols with an explanation panel. Any formula it can work out also gets
**the lab**: every quantity on its own slider, the answer written out with the numbers in, Lower / Now / Raise
cards that show the outcome before you press them, and picture tabs.

- A formula gets a lab two ways. Catalog entries made with `physics({ id, match, init, out, f, line, tokens })`
  carry real units and hand-written text (`s: [param, min, max, step, unit]` on a token makes its slider;
  `nudge: 4` makes Lower/Raise step by 4 instead of halving and doubling). Anything else is read by
  `buildAutoCalc()` as plain arithmetic with unit-free numbers. It returns null rather than guess: trig (angle
  units unknown), `a / b × c`, `√ab`, relations like `ab = cd`, and boxes holding several equations get no lab.
- Pictures are scenes: `registerScene(name, { label, draw(ctx, w, h, env), caption(env) })`, where `env` is
  `{ calc, st, focus, color(param), low, high }`. Every lab has `graph` and `bars`; a formula lists its own
  first with `scenes: ['beats']`. Draw from `env.st` only, so a scene works for any formula with those inputs.
  From a lesson: `ClassroomOSFormulaExplainer.define(...)` and `.registerScene(...)`.
- The hand-built 3D formulas (Stokes, Navier–Stokes, gravitation, Snell) keep their one-symbol slider.
- The reader understands `|a − b|` (bars that hug their contents; ` | ` with spaces still separates two
  equations), two-word names (`Beat rate = …` is one result), and a formula line followed by `<br>` and an
  example sentence. Tests: `node --test tests/formula-explainer.test.mjs` (includes a sweep of every catalog lab:
  each must give an answer, and its hand-written `line` must agree with its `f`).
- Worked arithmetic must read the way it is computed: `a / bc` is written "2 ÷ (3 × 4)", and a top-level `×`
  after the slash (`c / 2 × √x`) is never stacked as a fraction. A stacked fraction too wide for its box shrinks
  (≥ 13px) and, failing that, goes back on one line (`is-linear`).
- `npm run audit:formulas` (needs `node serve-local.js`; `--phone`, `--match=`, `--out=`, `--check` /
  `--save-baseline` against `docs/formula-audit-baseline.json`) opens every formula on the site and reports wrong
  maths (dead or flat sliders, result lines or worked arithmetic that disagree with the answer) and visual faults
  (panel off-screen or overflowing, clipped text, blank pictures, NaN text). `ClassroomOSFormulaExplainer.inspect(box)`
  is what it reads.

## AI Smart Blackboard (the ⇧W dock)

`assets/js/smart-whiteboard-dock.js` (+ `components/smart-whiteboard-dock.css`) is the floating board on
Mathematics, Physics and Chemistry lessons (nav-mobile.js adds the header button; both files gate on the path).
The dock is wiring only; the thinking is three DOM-free files in `assets/js/smart-board/`, loaded when it opens:

- `board-math.js`: `interpret(line)` decides what a line means (graph, 3D surface `z = f(x, y)`, implicit curve,
  equation to solve with steps, arithmetic, chemical equation to balance) and `sliceSolid(kind, { tilt, spin, offset })`
  cuts a cube, cylinder, cone or sphere at any angle and names the section with its area. Its parser is
  recursive descent: never bring back `new Function` for typed or handwritten input.
- `ink-recognizer.js`: the ✍️ Write tool. `readLine(strokes)` groups strokes into symbols, matches each against
  template point clouds ($P), and lays out exponents. It reads printed digits, x y, + − = ( ) / . and, for
  chemistry, H C N O. To teach it a symbol, add strokes to `GLYPHS`; `sample(text)` writes in the built-in hand
  (used by the tests and the "Watch it write" chips).
- `board-assist.js`: `parseCommand()` for the Ask box and the microphone (spoken maths becomes written maths),
  lesson / glossary / quiz lookup over `data/lessons.json`, `glossary.json`, `daily-double-bank.json`, and
  `summarize(events)` for 📋 Notes.

Everything stays in the browser: ⏺ Rec is a MediaRecorder over the board canvas saved as a local file, and notes
download as one HTML page. The one exception is 🎤 voice, which uses the browser's own speech recognition (that can
send audio to the browser maker), so it stays off until the teacher accepts the notice. From a lesson:
`SmartBlackboardDock.ask('graph y = x^2 - 4')`, `.write('2x+5=15')`. Tests: `node --test tests/smart-board.test.mjs`.

## Shared 3D Scanning Engine (`assets/js/scan3d/`)

Website-wide image-based 3D scanning and dot-orientation calibration (`docs/scan3d-engine.md`), used by **Brick Rally** and the **Class Fish Tank** (`fish-upload.html` + `assets/js/fish-upload.mjs` + `assets/js/student-fishtank.mjs`).
- `core.mjs` (pure): photo transforms, flood-fill Otsu segmentation + eyedropper bg picks, 3-View & 360° Turntable visual-hull `carveVolume()`, Naive Surface Nets + Taubin smoothing (`volumeToMesh()`), voxel-brick quantization (`volumeToBrickGrid()`), shared `computeOrientationMatrix()` dot calibration, and `encodeColoredGlb()` / `encodeStl()` exports.
- `calibrator.mjs`: reusable Three.js preview + landmark dot placement (`FISH_LANDMARKS`, `CAR_LANDMARKS`) on `three-bundle.min.js`.
- `widget.mjs` + `assets/css/components/scan3d.css`: `mountScan3D(container, opts)` capture UI (3-View, Turntable, camera snap, rotate/flip, sensitivity slider, `.glb`/`.stl`/Print Prep handoff).
- Tests: `node --test tests/scan3d.test.mjs`.

## Brick Rally (multiplayer racing on the same WiFi)

`lessons/computer-science/graphics-and-games/brick-rally.html` + `assets/js/brick-rally/`: build a voxel brick car
or 3D-scan a real creation using the shared `scan3d` engine (`scan.mjs`: 3-View or 360° Turntable into either a full-color 3D scanned car mesh or editable brick build, plus `.stl`/`.glb` dot-calibrated import), then race bots or other people.
Pure, tested modules: `car-model.mjs` (grid, stats, `v1:` RLE encoding, mesh), `scan.mjs`, `track.mjs`, `physics.mjs`.
Its networking is the shared same-WiFi layer below; `brick-rally/net.mjs` is only Brick Rally's view of it (its channel,
"Racer", track in the lobby beacon). The host relays car positions at 20 Hz and runs the bots.
Tests: `node --test tests/brick-rally.test.mjs`.

## Same-WiFi multiplayer (`assets/js/lan-play/`)

Any game can let classmates play together with no server. `mqtt.mjs` is a hand-rolled MQTT 3.1.1 client over WebSocket
(QoS 0). `net.mjs`: GitHub Pages has no server, so STUN's server-reflexive address (hashed, never sent) names "this WiFi",
hosts beacon lobbies on public MQTT brokers (`BROKERS`, all used at once and de-duplicated) under that hash, a 4-letter
code joins from anywhere, and each guest then opens a WebRTC data channel to the host (star topology), falling back to the
broker if P2P is blocked. `new Bus({ app })` is required: each game's topics live under `classroomos/<app>/v1/`, so one
game's lobbies never show in another's. Guests heartbeat every 3 s (the host drops anyone silent for 12 s).
`?relay=ws://<private-ip>:<port>` swaps in a LAN broker (private addresses only).

- **Turn-based games** use `turn-room.mjs` (`TurnHost` / `TurnGuest`) and the `lobby-panel.mjs` UI (name, Host, games on
  this WiFi, join by code or `#join=CODE` link, seat list). The host is the referee: guests send a move, the game checks it
  on the host (`'move'` event → `publish(state, last)` or `reject`), and every state is the whole game with a number, repeated
  every 3 s, so a dropped relay message heals itself. Empty seats are `cpu`; a guest who drops out mid-game is `away` and
  the host's computer plays for them until they rejoin (same id, kept per game in localStorage); newcomers mid-game watch.
  Guests must validate the host's state before drawing it (anyone can publish on a public broker).
- Worked example: Chinese Checkers (`student-projects/Mr. Scandrett/chinese-checkers/script.js`, "play with classmates").
  Student projects import it by relative path and esbuild bundles it into `app.min.js`. The panel injects its own CSS
  (inherited colours only), so it sits inside a game's card.
- Tests: `node --test tests/lan-play.test.mjs` (seats, referee, dropout/rejoin, watchers, per-game channels) over the
  in-process broker in `tests/helpers/fake-mqtt-broker.mjs`. Public relays aren't reachable from the dev container, so
  drive pages in Chromium with `?relay=` pointed at that broker, and use two origins (`localhost` and `127.0.0.1`) for
  two players: same-origin tabs share the saved player id.

## ELEGOO robot car (Robot Car Pilot lesson)

`lessons/computer-science/robotics/robot-car-pilot.html` drives the class ELEGOO Smart Robot Car
V4.0. `assets/js/elegoo-car.js` holds the JSON protocol (taken from ELEGOO's firmware), the
Bluetooth/Wi-Fi/USB/simulator links, and `SimCar`, which obeys the same commands. Browsers
can't open the car's raw TCP port, so Wi-Fi goes through `npm run robot-car`
(`software/robot-car-bridge/robot-car-bridge.mjs`, zero dependencies, `--mock` for no car). Tests:
`npm run test:robot-car`.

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
Generate locally with full git history after committing new lesson files.
Routine maintenance and site-wide edits do not need curated entries.

## Fake Book: "Listen to me play" + MIDI export

Two features modelled on what browser notation editors (e.g. MuseEncore) offer. They are original code:
MuseEncore is GPL-3.0, so copy ideas, never its source.

- `assets/js/lessons/fake-book-pitch.js` (pure; `node --test tests/fake-book-playalong.test.mjs`): `detect()`
  is the McLeod NSDF pitch detector, `createScorer()` grades notes on the AudioContext clock, and
  `createListener()` is the mic (analysis only, never routed to the speakers; nothing is recorded or sent).
  In `fake-book.js` the hook is in `fire()`'s `mel` case: in **Band only / Trade fours** the band skips the
  student's notes, and that same branch now calls `scorer.expect(...)`. Note heads get `fb-grade-hit|near|miss`.
  Grading is octave-forgiving on purpose (mixed voices and transposing instruments), skips the first
  ~180 ms of each note, and shifts windows by `ctx.outputLatency`. Echo cancellation is on and noise
  suppression/auto-gain off (they smear pitch). On iOS the audio session switches to `play-and-record`
  while listening (`ensureAudio` respects `listening`).
- `assets/js/lessons/fake-book-export.js`: `fromQueue()` + `buildMidi()` write a type-1 .mid. `exportMidi()`
  in `fake-book.js` runs the real scheduler (`appendChorus(0)` into a throwaway `P`, mode forced to `all`)
  so the file is what you heard: style, swing (`sw` is passed as `warp`), tempo, key, bass, drums, chord
  names as markers. Anything new the scheduler queues is exported by adding a `kind` case to `fromQueue()`.
- Not done yet: MusicXML export, mic-to-notation entry, and a small optional soundfont.

## Fake Book: settings, undo and presets

`src/fake-book/settings.mjs` (pure) holds every default (`DEFAULTS`) and all the rules; `recovery-panel.mjs` draws the Start tab, the undo buttons and Ctrl+Z.

- **Undo needs no hook.** `save()` compares the settings with last time and records what moved, so a new control is undoable as soon as it is in `DEFAULTS` and
  calls `save()` or `refresh()`. Give it a name in `NAMES` (a test fails otherwise). If the page itself changes a setting, call `settingsHistory.absorb(key)`.
- Say what a new setting is: `WORK` (made by the student: edits, fingerings, shapes), `TUNE` (only means something on its tune) or, by default, a control. Resets never
  touch `WORK`, except Restore original arrangement, which takes back this tune's chord and note edits. A restore point only adds work back, never deletes it.
- Presets are plain settings in `PRESETS`; each one sets every key in `PRESET_KEYS`, so switching leaves nothing behind. Change settings from code through `putSettings(next)`.
- `fromOriginal()` says how the tune differs from the way it came (key, chords, style; not tempo or view alone). It drives the strip above the music, the number on each tab and the
  before → after list on Start, each line with its own **Put back**. **Reset this tab** covers only the settings `tabOf(key)` puts there. `valueName()` turns a value into words.
- Tests: `node --test tests/fake-book-settings.test.mjs`. After editing `src/`, run `npm run build:engines`.

**Finding settings.** `src/fake-book/settings-guide.mjs` (pure) lists every control in Settings and the useful ones above the music: its tab, its name, one plain
sentence and the words someone might type. `guide-panel.mjs` draws settings search, the three levels, the row of jumps and Explain from it. What was wrong before and why it is laid out this way: `docs/fake-book-ux-audit.md`.

- Tabs are what a musician wants to do (`TABS`: Start, My part, Reading, Practice, Arrange, Band, Explore). Put a control where its goal is, once: a second copy needs a reason. `MOVED` in fake-book-layout.js maps old saved tabs.
- A new control needs an entry there; `tests/fake-book-guide.test.mjs` fails until it has one. Give it `needs` if it only shows for some tunes or instruments.
- `ESSENTIAL` and `INTERMEDIATE` list ids; anything else is Advanced. A level changes what is on view, **never the music**, and always shows a setting the student has changed. It marks
  what is away with `data-view-hidden`, never `hidden` (the page uses that itself). Someone with nothing saved starts in Essentials with Explain on (`fakebook:guide:v1`).
- Each `.fb-panel > h2` in a tab gets a jump by itself; a smaller part gets one with `data-jump` (or `data-jump="Short name"`) and an id. That keeps long tabs one press deep.
- A tall panel turns pages; a short one (phone, enlarged text, zoomed browser) scrolls. Style on `#fakebook.fb-scrolls` for that, and `fb-stacked` only for where the panel sits.
- `npm run audit:fake-book-settings -- --check` (dev server running, about a minute; `--only=phone,desk` for part) fails if a setting takes more than 4 presses, the original more than 2, or anything is cut off, even at 200% text.

## Fake Book: chord accuracy

`src/fake-book/chords.mjs` (pure) is the one place that reads, spells and names chords; everything drawn or played asks it.

- `plainQuality()` turns every way of typing a chord (`CMaj7`, `C7-9`, `Cø11`) into one key. Never change the key of something already accepted: saved
  shapes depend on it. `formatDisplayQuality()` prints a name that must read back as the same chord.
- Name a tone by its degree, never by counting semitones: the same black key is ♭3, ♯9 or 𝄫7 depending on the chord. Use `toneInfo(q, semitones)`,
  `chordRecipe(c)` and `chordPitch(c, midi)`; `respell()` alone is only for notes that belong to no chord.
- A root changed for easy reading (E𝄫7 → D7, by `plainRoot()`) keeps its strict spelling in `was`, so Roman numerals are the same in every key.
- Saved guitar and piano shapes are looked up with `savedName()`, which still finds one saved under an older name for the same chord.
- `tests/fake-book-chord-accuracy.test.mjs` holds a textbook table that shares no code with the parser. Add a new quality there first.

## Chords & Extended Harmony: one harmony engine

`src/harmony/` is the lesson `chords-and-extended-harmony.html` and the harmony behind `HarmonyDeck` (the instrument drawings on all seven instrument lessons).
What is built and what is planned: `docs/harmony-lab-roadmap.md`. After editing, run `npm run build:engines` (writes `assets/js/lessons/harmony.js` and
`assets/js/harmony-deck.js`; never edit those).

- `theory.mjs` (pure) is the only place that reads, spells, names or analyses a chord there. It stands on `src/fake-book/chords.mjs`, so the lesson and the Fake Book
  can't disagree. Don't add a chord table to a page: add a `CATALOG` entry (with its `level`) and its textbook formula in the test.
- A chord is `{ root, q, bass }`: its name. `tones()` is the full formula, `voicings.mjs` is what a player does with it (order, spacing, hands, what is left out and why).
  Never draw or play one as if it were the other.
- Roman numerals count from the chosen scale's own steps (natural minor: VI, not ♭VI); Nashville numbers always from the major scale on the same home note.
- **Chord reference** (`#reference`): `reference.mjs` (pure) has what each `CATALOG` type is, how it sounds and where it is used. A new entry needs all three (a test fails without them). Write
  examples for a C root in `{braces}`; they move with the root. A claim like "`{D}` major over `{C7}`" is checked against the chord's formula.
- **Two chords at once** (`#stacked`): `stacked.mjs` (pure) names a triad over a chord or a bass note, and builds chords in 4ths. It gives a single name only when the library has exactly those notes.
- `progression.mjs` (pure): any chord, 1 to 8 beats, major or minor. Every edit returns a new object, which is all undo needs. Saved in `classroomos:chord-playground:v1`;
  `load()` must keep reading the old lists of scale degrees.
- `sound.mjs` is the page's one player (`HarmonyDeck.sound`): starting anything stops the rest. The studio places chords on the audio clock ahead of time.
- Levels: `data-ch-min="2"` to `"4"` on a part of the page hides it below that level (Beginner 1 to Expert 4, `classroomos:harmony-level:v1`). A link into a hidden part turns
  the level up. New visitors start at Intermediate, so audit the page at Expert too.
- Tests: `node --test tests/harmony-engine.test.mjs tests/harmony-map.test.mjs`; with `serve-local.js` running, `node scripts/check-harmony-studio.mjs`,
  `scripts/check-chord-progressions.mjs` and `scripts/check-chord-progression-diagrams.mjs`.

## Fake Book: voice leading

`voiceChords()` in `src/fake-book/voicing.mjs` (pure) plans the connected piano styles (`LED`: smooth, common, shellSmooth, open) as one route through the
whole tune, including the way back to the first chord. `COST` holds what it weighs, in half steps of movement: unresolved tendency tones, a half step on
top, sitting above or rubbing against the melody, and the seam between choruses.

- Pass `{ melody, fixed }`: the tune's events in concert pitch, and any shape the student picked, which stays while its neighbours lead into it. In the page
  always go through `planVoicings()`; never overwrite `view.voicings[i]` afterwards.
- These styles fit one hand: past five notes, `forOneHand()` drops the plain 5th, then the plain 9th, then the root, never a 3rd, 7th or altered tone.
- The G3 floor keeps chords clear of every bass note. Tunes that sit low are therefore sometimes under the chords; that part can't be tuned away.
- Judge a change to `COST` by the library-wide limits in `tests/fake-book-voice-leading.test.mjs`, not by one tune.
- The Chord explorer's "How it moves to…" row is `describeMoves()`, from `voiceMoves()` and `tendencies()`, for piano and guitar.

## Fake Book: reharmonization

**Reharmonize the tune** (Arrange tab: Off, Gentle, Colorful, Bold) gives the whole tune new chords. `src/fake-book/reharm-plan.mjs` (pure) does the thinking, `reharm-panel.mjs` lists
the changed bars, and `harmony-fit.mjs` holds the melody check it shares with the older harmony toggles in `reharm.mjs`.

- `candidates()` is the only list of ideas. A new one is an `add()` or `link()` there, a name in `KIND`, a sentence in `whyChange()` and a hand-written case in the test.
- An idea that leads somewhere carries an `aim`, and is used only when that chord really follows. `LEVELS` says how deep each level goes and the most bars it may change (`share`).
- `planReharm()` picks one route through the whole tune and is cached per tune. The student's own bars never change it: `settle()` drops the plan there and takes back only a chord that was
  aimed at one. So "Keep the original here" is an ordinary chord edit, and Undo works.
- The toggles run after the plan, on whatever chords it chose. Pass `view.around` (the student's bars and a written bass line) to every `harmonize()` call, or the cards disagree with the sheet.
- `suggest()` gives the same ideas for one chord, in the bar window and under a chord diagram.
- Judge a change by the library-wide limits in `tests/fake-book-reharmonize.test.mjs`, not by one tune.

## Fake Book: piano arrangements

`VOICING` groups the piano styles. `src/fake-book/piano-styles.mjs` (pure) picks the notes of rootless and stacked-4th chords; `voicing.mjs` places and leads them
(`LED`). `src/fake-book/piano-arrange.mjs` (pure) writes whole parts for two hands: block chords, two-hand ballad and stride (`SOLO`, with Melody on top).

- `colors()` alone decides on a note the symbol doesn't name: it must suit the chord, belong to the key, and not rub against a held melody note. Triads keep their root.
- `arrangePiano()` returns `byNote` (drawn on the tune's stem), `inner` (its own right-hand rhythm, drawn as `view.voice2`), `left` (drawn as `view.bass`) and `attacks`
  (what plays). Playback, the live keyboard and hands-apart practice all read `attacks`, so sheet and sound can't disagree. `view.scoreBass` is the score's own bass line.
- **Bill Evans** (`evans`) is a trio part: rootless left hand, and a triad over the 3rd and 7th where a dominant leads home. It isn't `solo`, so the band's bass plays the roots.
- A `solo` part is its own bass, so the band's bass rests. Block chords double the tune, so that hand rests when the student plays the tune.
- Each hand stays within an octave, the hands never cross, and nothing goes above the tune in its own hand. The tests check this on every tune, with a limit on chords
  missing a 3rd or 7th. They also read the .mid export's queue, which is the player's own schedule.
- Written hands use `handPitch()`, which prefers a plain key to a double flat; the Chord explorer keeps strict names.

## Fake Book: guitar arrangements

Four pure modules. `guitar-hand.mjs` is the hand: `holdGrip(frets)` gives the fingers and barres for a shape, or `null` when four fingers can't hold it (reach is measured
in mm, so a stretch is easier up the neck); `changeCost()` prices a move and `spareFinger()` says which finger is free over a held grip. `guitar-grips.mjs` lists the shapes for each
style and `planGrips()` picks one per chord as a route through the whole tune. `guitar-solo.mjs` writes the tab style **Solo guitar**: a grip under the tune at each chord and downbeat, the
tune played over it with free fingers.

- Never draw a shape that `holdGrip()` refuses. Anything that adds a note to a grip must check again. CAGED, Drop 2 and Drop 3 shapes are shown as they are: no added bass note.
- Diagram grips are low to high, sounding pitch, `null` for a muted string. The tab uses `[string, fret]` pairs with string 1 the high E and *written* pitch, an octave higher.
- A planned grip keeps its fingers (`fingers`) and how long it rings (`hold`) only if the tab router left it alone; octave, pin and limit choices still win.
- `view.guitarLine` is what the tab sounds like. **Play uses this tab** (`tabSound`) queues it as `guitar: true` events, and the band leaves out what the guitar covers (`OWN_CHORDS`, `OWN_BASS`).
  The .mid export doesn't go through `chordAttacks()`, so it can look right while playback is silent; test both.
- `guitar-greats.mjs` writes the tab styles named after players: `wes`, `wesOctaves`, `wesArc` and `evans` (Bill Evans's piano chords on guitar). It runs on any tune: `jazzChords()` first
  turns the chart's triads into four-note chords that fit the key (`enrich()` in piano-styles.mjs). Every event names its `idea`; `IDEAS` holds the sentence for it, and `ideasIn()` fills the
  "ideas in this tab" list, so claim only what the tab really plays. To add a player: a name in `GREATS`, a tip in `styleTips`, a name in `PLAN_NAMES`, an option in the page and limits in the test.
  They leave the roots out, so the band's bass keeps playing. These are techniques, not transcriptions; the page says so.
- Tests: `node --test tests/fake-book-guitar-arrange.test.mjs` (method-book fingerings, every library chord in every style, every solo arrangement) and
  `tests/fake-book-guitar-greats.test.mjs` (textbook shapes, every tune in every player's style).

## Fake Book: instrument arrangements

Three pure modules, used when **I play** names an instrument and the sheet is written for it (`myInstrument()`). All pitches in them are *written* pitches.

- `instruments.mjs`: ranges at three levels (`start`, `easy`, `full`, the **Notes I know** setting), friendly keys, `fitPhrases()` and `easiestKey()`. A tune that doesn't fit has parts
  moved by an octave, changing at rests and long notes where it can (a lone low note may move by itself), and the page says how many moved. The concert and written lines move together; "Play as written" is never touched.
- `fingerings.mjs`: `CHARTS` for recorder, flute, clarinet, trumpet, horn, trombone, cello and bass guitar. The saxophone keeps `fake-book-sax.js`. They share one row under the notes (`saxFingers`, now called
  Fingerings). Charts with `plan` (slide, cello, bass) choose a route through the whole tune. Every note in an instrument's full range needs a fingering.
- `articulation.mjs`: slurs, short notes, bow directions and breaths. They are suggestions and must be labelled so. They change how long a note sounds (`len` on `mel` events, which the .mid export reads too),
  never its pitch, its start or what the mic grades.
- A student's picked fingering is saved per chart (`fingerKey()`); saxophone picks keep their old key.
- Tests: `node --test tests/fake-book-instruments.test.mjs` (method-book fingerings, every library tune on every instrument at every level).

## Fake Book: the band together

Three modules make the band play as one group. `playBand()` in `src/fake-book/ensemble-lineup.mjs` (pure) is the only way to get band notes: patterns, humanizing, fills, empty
chairs, room, then note lengths. `ensemble-space.mjs` (pure) keeps players out of each other's way. `ensemble-panel.mjs` draws **Who plays where** in the Band tab.

- `makeRoom()` picks one route over every chord hit. The band may play the diagram's shape, that shape an octave away, or fewer of its notes, never a new note, so sheet and sound agree.
  A chord keeps its 3rd unless the tune is on it. `CROWD` holds what it weighs; judge a change by the library-wide limits in the test, not by one tune.
- A dropped note says why (`room.left`: `over`, `rub`, `same`, `low`, `steady`). The panel shows only those reasons, so give a new one a true sentence in `REASON`.
- `sitOut` lists empty chairs. The others cover (`cover` on the event: left-hand roots for the bass, the bass adds 3rds for the chords) unless `mine` says the student has that part.
- **Piano and guitar** (`compTone: 'both'`) splits the job: one keeps time, the other plays less. Never let both play the full pattern.
- The band's bass goes no higher than E3 and the chords start at G3. `lowerBass()` drops whole bars when the tune itself is low.
- With Responsive band off, everyone plays the plain pattern and nobody makes room or covers.
- Changing the band while it plays goes through `bandChanged()`, which swaps only band notes not yet scheduled. Never restart the tune for it.
- Tests: `node --test tests/fake-book-band.test.mjs` (every tune in four piano styles; every style, meter and line-up).

## Fake Book: engraving

`src/fake-book/engrave.mjs` (pure) makes the spacing decisions and `renderSheet()` in `index.mjs` draws them. Fix spacing there, never for one tune.

- A bar is `cols` (one for every moment something starts, on any staff or in the chord row) plus `spans`. A word or chord name is a span, so a long one opens its bar and never slides off
  its note. Anything new above or below the staff gets room the same way.
- `setLine()` gives a whole line one spacing. `breakLines()` weighs every way to break the tune: phrases and sections start lines, and no bar is left alone if that can be helped. Phones get two bars a line at most.
- `pulseOf(meter)` is the beat (a dotted quarter in 6/8). `decompose()` writes rhythms by it and `markBeams()` sets `pc.beam`, which every staff uses; never group beams by hand.
- Widths come from the letter tables in `engrave.mjs`. ♭ and ♯ in chord names are measured in the browser (`signFit()`), since the chord font has neither. Safari's `measureText` calls the whole width ink, so there it draws the sign and looks.
- Print uses the same drawing. `buildPrintRoot()` picks the biggest size that adds no page; `fitLabels()` is only a safety net now.
- `npm run audit:lead-sheets` draws every tune on phone, tablet, laptop, projector and paper and counts overlaps (about 80 s; `--match=`, `--views=`, `--show=head/sign`, `--shots=DIR`, and
  `--set='{"names":true}'` for other settings; `-- --check` compares with `docs/lead-sheet-baseline.json`). Tests: `node --test tests/fake-book-engraving.test.mjs`.

## Fake Book: arranging two staves for one instrument

Both modules are pure and work on an imported score's melody and bass line; `src/fake-book/index.mjs` only draws them.

- `src/fake-book/tab-arrange.mjs` (guitar): `placeBass()` moves the bass by octaves a bar at a time so it stays under the tune,
  `arrangeOnsets()` arranges each section its own way, and `checkTab()` reads the finished frets back and names every planned note that
  isn't there. Report a note that can't fit; never filter one out quietly. **Plan the arrangement** saves sections per tune in
  `opts.tabPlan`; sections with the same name share settings, and `suggestPlan()` gives phrases that return the same letter.
- `src/fake-book/violin-condense.mjs` (violin style **Melody + bass line**): bass notes fill the melody's rests or become the lower note
  of a double stop on the next string down. Notes under a held melody note, or out of reach, are listed by bar. The melody never changes.
- Tests: `node --test tests/fake-book-tab-arrange.test.mjs tests/fake-book-violin-condense.test.mjs`. After editing `src/`, run
  `npm run build:engines`.

## Sheet music that exists only as a scan

When a public-domain piece has no LilyPond/MusicXML source (early jazz and ragtime: Morton isn't on
Mutopia), follow `scripts/scan-transcribe/README.md`: `fetch-imslp.mjs` downloads the IMSLP PDF,
`omr.sh` runs Audiveris for a MusicXML draft (pitches mostly right; fix durations, 8va and key
changes), and `zoom.py` checks each bar against the scan. Don't read noteheads by eye from scratch;
it's far slower. Jazz standards go to `data/fake-book.json` as lead sheets.
`scripts/scan-transcribe/morton-notes.md` documents the four completed Morton lead sheets.
