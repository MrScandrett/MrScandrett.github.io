---
paths:
  - "assets/css/**"
  - "assets/js/layout-guard.js"
  - "lib/layout-rules.mjs"
  - "lib/consistency-rules.mjs"
  - "scripts/**/*layout*"
  - "scripts/**/*consistency*"
  - "docs/layout-baseline.json"
  - "docs/consistency-baseline.json"
---

# Layout and consistency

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

Checks: `npm run check:layout` (31 pages × 9 sizes against `docs/layout-baseline.json`, a ratchet; about a minute; runs on
deploy as the `layout` job, which reports but does not block), `npm run audit:layout -- --match=<path>` for a page you
touched (`--text=150`, `--skin=`, `--theme=`, `--shots=DIR`; with no filter every page, ~25 minutes), and
`npm run audit:menus -- --match=<path>` opens every menu and checks it fits. Fix the page rather than the baseline.
Tests: `node --test tests/layout-guard.test.mjs`.

## Consistency check

`npm run check:consistency` (about 40 seconds, starts its own server) measures what the layout check can't: browser-blue links, how many button
styles and text sizes a page uses, text under 12px, small mouse targets, choices that all look chosen, second site menus and titles below
the first screen. `docs/consistency-baseline.json` is a ratchet per page; a page with no entry gets the `fresh` limits in
`lib/consistency-rules.mjs`. Not run on deploy yet. `npm run audit:consistency` measures every page (`--match=<path>` for some, about 4 minutes for
all) and prints the CSS counts. After a deliberate improvement, `-- --save-baseline` (with `--match=` for only those pages) and check the diff
only shrinks. Tests: `node --test tests/consistency-rules.test.mjs`, and `tests/browser/consistency.test.mjs` for the measuring itself.
Plan it serves: `docs/ui-ux-checkup-plan.md`.
