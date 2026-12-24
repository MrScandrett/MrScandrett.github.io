---
paths:
  - "vr/**"
  - "vr.html"
  - "assets/js/vr-mode.js"
  - "assets/css/vr-mode.css"
  - "assets/js/vr/**"
  - "assets/js/xr-kit.mjs"
  - "assets/js/page-raster.mjs"
  - "data/xr-experiences.json"
  - "tests/page-sphere*"
---

# VR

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
