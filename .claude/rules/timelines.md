---
paths:
  - "assets/js/timeline.js"
  - "assets/css/components/timeline.css"
  - "tests/timeline*"
  - "data/ages-*.json"
  - "scripts/build/build-ages-timeline.mjs"
  - "lessons/humanities/the-ages.html"
  - "docs/timeline-audit-baseline.json"
---

# Timelines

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
`npm run build:ages-timeline` (`scripts/build/build-ages-timeline.mjs`) from two files:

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
