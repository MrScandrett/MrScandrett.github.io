---
paths:
  - "assets/js/sim-kit*"
  - "assets/vendor/**"
  - "scripts/**/*-bundle-entry.js"
  - "assets/js/cymatics/**"
  - "assets/js/liquid-engine*"
  - "assets/js/arduino-art.js"
  - "assets/js/earth-engine.js"
  - "assets/geodata/**"
  - "scripts/**/*geography*"
---

# Shared sim helpers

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
  `scripts/build/three-bundle-entry.js`) — the single pinned Three.js build (matches the
  `three` devDependency used by `scripts/build/build-breadboard-model.mjs`), plus
  `OrbitControls`/`OBJLoader`/`GLTFLoader`/`DRACOLoader`. Pair with
  `assets/js/sim-kit-three.mjs`'s `createScene(canvas, { THREE, ... })` for
  renderer/camera/resize setup. See `lessons/3d-design/cad-and-printing/cad-camera-controls.html` for a worked
  example.
- `assets/vendor/matter-bundle.min.js` (rebuild with `npm run build:matter`, source
  in `scripts/build/matter-bundle-entry.js`) — a pinned Matter.js build (`Engine`,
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

## Earth geography

Earth geography should use `assets/js/earth-engine.js` and the shared datasets,
not hand-drawn continent polygons or procedural land masks. See
`docs/earth-engine.md` for local script loading, projections, globe coordinates,
NASA textures, disputed-boundary treatment, and dated Pangaea reconstructions.
Rebuild static map assets with `scripts/build/build-geography.mjs`; keep source dates,
credits, scale limits, and model ages visible. Historical map reproductions are
primary-source artifacts and should retain their original geography.
