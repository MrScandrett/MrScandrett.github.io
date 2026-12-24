---
paths:
  - "assets/js/theme-*"
  - "assets/js/skin-*"
  - "assets/js/contrast-guard.js"
  - "assets/js/canvas-bg*"
  - "assets/css/skins/**"
  - "assets/css/components/theme-surfaces.css"
  - "assets/css/contrast-overrides.css"
  - "scripts/**/*theme*"
  - "scripts/**/*night*"
  - "scripts/bake/bake-day-sky.mjs"
  - "data/night-audit-baseline.json"
  - "tests/pages/*theme*"
---

# Themes, skins and backgrounds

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
  `node scripts/bake/bake-day-sky.mjs` (needs a GPU, about 4 minutes; change the art there, not in the canvas code).
  `dayVeil()` hazes the column where page text starts so muted text and links keep 4.5:1; it rests at 12 fps.
  Night (`starlight()`) is the same scene after dark: `nightArt()` tints a copy of the day atlas, then `moon()` and `villages()`
  light it, so a change to Day's land or clouds reaches Night on its own.
  Tests: `node --test tests/day-sky.test.mjs`.
- Add a skin: a registry entry (with `preview` for the settings chip) + `assets/css/skins/<id>.css`.
