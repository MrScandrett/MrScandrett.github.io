---
paths:
  - "forge.html"
  - "workbench.html"
  - "print-prep.html"
  - "fish-upload.html"
  - "assets/js/forge/**"
  - "assets/js/workbench/**"
  - "assets/js/sculpture/**"
  - "assets/js/scan3d/**"
  - "assets/js/mesh-*"
  - "assets/js/print-*"
  - "assets/js/fab-io.mjs"
  - "assets/js/svg-outline.mjs"
  - "assets/js/dxf.mjs"
  - "assets/js/handoff.mjs"
  - "lessons/3d-design/**"
---

# 3D design tools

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

## Shared 3D Scanning Engine (`assets/js/scan3d/`)

Website-wide image-based 3D scanning and dot-orientation calibration (`docs/scan3d-engine.md`), used by **Brick Rally** and the **Class Fish Tank** (`fish-upload.html` + `assets/js/fish-upload.mjs` + `assets/js/student-fishtank.mjs`).
- `core.mjs` (pure): photo transforms, flood-fill Otsu segmentation + eyedropper bg picks, 3-View & 360° Turntable visual-hull `carveVolume()`, Naive Surface Nets + Taubin smoothing (`volumeToMesh()`), voxel-brick quantization (`volumeToBrickGrid()`), shared `computeOrientationMatrix()` dot calibration, and `encodeColoredGlb()` / `encodeStl()` exports.
- `calibrator.mjs`: reusable Three.js preview + landmark dot placement (`FISH_LANDMARKS`, `CAR_LANDMARKS`) on `three-bundle.min.js`.
- `widget.mjs` + `assets/css/components/scan3d.css`: `mountScan3D(container, opts)` capture UI (3-View, Turntable, camera snap, rotate/flip, sensitivity slider, `.glb`/`.stl`/Print Prep handoff).
- Tests: `node --test tests/scan3d.test.mjs`.
