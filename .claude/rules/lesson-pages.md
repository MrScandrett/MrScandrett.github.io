---
paths:
  - "lessons/**/*.html"
  - "assets/css/lessons/**"
  - "assets/css/lesson-*.css"
  - "assets/js/photo-lightbox.js"
  - "assets/js/video-*"
  - "assets/js/sim-present.js"
  - "assets/js/lesson-print-button.js"
  - "data/video-library.json"
  - "watch.html"
---

# Lesson pages

## Lesson rule: openings stay compact

The first screen should reach the lesson, not a poster. Page titles top out at 2.75rem (44px):
write a big hero size as `min(<your size>, 2.75rem, 1.25rem + 4.5vw)` so it also shrinks on
phones. Hero padding stays at or under 2.5rem top and bottom, hero `min-height` under 26rem,
ledes at or under 1.2rem, and one short lede beats three paragraphs. `npm run audit:density`
(needs `node serve-local.js`; `--width=390 --height=844` for phones, `--match=` for a subset)
reports each lesson's hero height and title size and lists the tallest openings; pages with a sim before the title
are listed apart.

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

## Lesson reading font

Paragraphs, lists, quotes, captions, table cells, hints, callouts and the glossary words inside them are set in IBM Plex Sans (`--font-read`). Headings, labels, buttons and menus
stay in Classroom Chicago (`--font-sans`). One rule in `classroom-home.css` ("Lesson reading text") does it by changing the variable, on pages that
theme-registry.js marks `data-lesson-page`. Table headers (`th`) keep the interface font.

- A block that picks its own `--font-sans` also sets `--font-read: var(--font-sans); --font-ui: var(--font-sans);`, or its paragraphs go back to Plex.
- Captions that should follow their figure's own font: `<body data-caption-font="own">`.
- Name callouts `…-callout`, `…-insight` or `…-hint`, or use a `<p>`, so they get the reading font without any CSS.
- A skin changes it with `--skin-font-body` (Terminal and Underwater do). Tests: `node --test tests/lesson-reading-font.test.mjs`.

## Recorded Lean proofs

`lessons/mathematics/foundations/what-is-a-proof.html` replays what the proof checker Lean said; visitors and the deploy never run it. The moves live in
`scripts/build/build-proof-lesson.mjs`. After editing them run `npm run build:proofs` (needs `brew install elan-init`), which writes
`assets/js/lessons/what-is-a-proof-data.mjs`; never edit that file or type a Lean reply by hand. `-- --check` compares the recording with Lean.
