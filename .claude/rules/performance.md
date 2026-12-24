---
paths:
  - "scripts/build/build-dist.mjs"
  - "scripts/**/audit-perf*"
  - "scripts/build/sw-template.js"
  - "scripts/check/check-inline-scripts.mjs"
  - "assets/js/sim-kit*"
  - "assets/js/page-modules.js"
  - "assets/js/canvas-bg*"
  - "assets/js/pages/index-*"
  - "assets/js/lesson-print-button.js"
  - "assets/js/nav-mobile.js"
  - "assets/fonts/**"
  - "docs/perf-baseline.json"
  - "docs/inline-script-baseline.json"
---

# Performance

## Performance notes

- Only `dist/` (from `npm run build:dist`, what Pages deploys) is optimized. It minifies CSS/JS/MJS/HTML/JSON
  and inlines the `@import`s of `classroom-fonts.css` and `components/lesson-shell.css` into the CSS that
  imports them. Source CSS keeps the `@import`s, so `serve-local.js` still shows the extra round trip;
  judge load speed against a served `dist/`, not the dev server. It also: gives PNG/JPGs over 150 KB a WebP
  (≤1920 px) and points `<img src>`/`data-full` at it; lazy-loads every `<img>` after a page's first two;
  splits `score-library.json` into `data/scores/<id>.json` (serve-local.js serves the same URLs);
  meshopt-compresses the models in `MESHOPT_MODELS` (only add one whose viewer has a meshopt decoder);
  and writes `sw.js`, a content-hashed asset cache for repeat visits (`scripts/build/sw-template.js`; production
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
  cached, shared or tested. `npm run check:inline-scripts` (in `quality` and `npm test`) freezes the
  ones still left in `docs/inline-script-baseline.json`: they may shrink, never grow, and new ones fail.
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
