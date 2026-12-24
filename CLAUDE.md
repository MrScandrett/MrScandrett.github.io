# Repo guide

Static site for the STEAM Lab / Microschool showcase, published straight from
`main` via GitHub Pages.

## Topic rules: read the file before you work on the topic

These load by themselves in Claude Code when a matching file is opened. In any other tool, or before creating a new file,
open the one you need. When you learn a rule, put it in its topic's file, not here.

| File in `.claude/rules/` | What it covers |
| --- | --- |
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
| `vr.md` | VR: VR mode, the 360° page sphere, the VR Lab pages |
| `bible.md` | Bible reader: the reader, its texts, and `bible-quicklink.js` for Bible lessons |
| `composer-scores.md` | Composer scores: the score engine: whole pieces, playback, engraving, guided listening, practice, recordings, scans |
| `instruments.md` | Instrument lessons and drums: the opening sandbox, the Drums workspace, the rhythm engine |
| `sheet-music-trainer.md` | Sheet Music Trainer: the PreK to 12 path and its rooms: rhythm, notation, bell, ear, sight-reading, instrument |
| `fake-book.md` | Fake Book: settings, chords, voice leading, reharmonization, piano / guitar / instrument parts, the band, engraving |
| `harmony.md` | Chords & Extended Harmony: the harmony engine behind the chords lesson and `HarmonyDeck` |
| `sim-helpers.md` | Shared sim helpers: SimKit, vendored Three.js and Matter.js, plate physics, LiquidEngine, ArduinoArt |
| `3d-tools.md` | 3D design tools: Forge, Workbench, mesh / SVG / DXF import, Print Prep, hand-off, Marble Studio, 3D scanning |
| `pivot-rigs.md` | Pivot animator rigs: the jointed-figure library |
| `game-engines.md` | Tool Rosetta and Rosetta 2D: engine-neutral game lessons and the 2D engine |
| `game-studio-3d.md` | Game Studio 3D: levels, physics, lighting, rules, people, camera and animation in Rosetta 3D |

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

Deploy (`.github/workflows/deploy.yml`) blocks on all of these, in order: the showcase build, then **no
committed file may change** (the build regenerates `apps/` and generated data such as
`data/module-glossaries.json`; commit what `npm run build` produces), `npm run quality`, `npm test`,
`npm run build:dist` (fails if any page's HTML can't be parsed for minifying: write a bare `<` in text,
e.g. `\(x < 0\)`, as `&lt;`), `check:dist`, and `audit:perf -- --check`.
In parallel, its `a11y` job (`.github/workflows/a11y.yml`, a reusable workflow) runs `npm run a11y`, and
the deploy waits for it too: a page with more issues of a rule than `data/a11y-baseline.json` allows fails it.
The baseline is a ratchet. Fix the page, never raise the baseline; after fixes, refresh it with
`npm run a11y:update-baseline` (a full run against `npx serve . --listen 8080`) and check the diff only shrinks.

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
(`scripts/robot-car-bridge.mjs`, zero dependencies, `--mock` for no car). Tests:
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

