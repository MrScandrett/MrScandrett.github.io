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

## Chords & Extended Harmony: one harmony engine

`src/harmony/` is the lesson `chords-and-extended-harmony.html` and the harmony behind `HarmonyDeck` (the instrument drawings on all seven instrument lessons).
What is built and what is planned: `docs/harmony-lab-roadmap.md`. After editing, run `npm run build:engines` (writes `assets/js/lessons/harmony.js` and
`assets/js/harmony-deck.js`; never edit those).

- `theory.mjs` (pure) is the only place that reads, spells, names or analyses a chord there. It stands on `src/fake-book/chords.mjs`, so the lesson and the Fake Book
  can't disagree. Don't add a chord table to a page: add a `CATALOG` entry (with its `level`) and its textbook formula in the test.
- A chord is `{ root, q, bass }`: its name. `tones()` is the full formula, `voicings.mjs` is what a player does with it (order, spacing, hands, what is left out and why).
  Never draw or play one as if it were the other.
- Roman numerals count from the chosen scale's own steps (natural minor: VI, not ♭VI); Nashville numbers always from the major scale on the same home note.
- `progression.mjs` (pure): any chord, 1 to 8 beats, major or minor. Every edit returns a new object, which is all undo needs. Saved in `classroomos:chord-playground:v1`;
  `load()` must keep reading the old lists of scale degrees.
- `sound.mjs` is the page's one player (`HarmonyDeck.sound`): starting anything stops the rest. The studio places chords on the audio clock ahead of time.
- Levels: `data-ch-min="2"` to `"4"` on a part of the page hides it below that level (Beginner 1 to Expert 4, `classroomos:harmony-level:v1`). A link into a hidden part turns
  the level up. New visitors start at Intermediate, so audit the page at Expert too.
- Tests: `node --test tests/harmony-engine.test.mjs tests/harmony-map.test.mjs`; with `serve-local.js` running, `node scripts/check-harmony-studio.mjs`,
  `scripts/check-chord-progressions.mjs` and `scripts/check-chord-progression-diagrams.mjs`.

