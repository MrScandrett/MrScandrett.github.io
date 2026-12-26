# 3D tools: what's next (hand-off note)

Read this before touching import/export in the 3D design tools. The shared pieces are documented in
`.claude/rules/3d-tools.md` under **Mesh import + Print Prep**; this file is the plan for what is left.

## Done (Nov 2026)

1. **Shared importer** `assets/js/mesh-import.mjs`: STL / OBJ / 3MF → Z-up soup + a units reading.
   Writers in `assets/js/fab-io.mjs` (STL, OBJ, GLB, and now `write3mf`).
2. **Print Prep** (`print-prep.html`): replaced the canned "Plan a printable orientation" slider with real
   software. Open any model, rank orientations (`assets/js/print-orient.mjs`), click a face to lay it flat,
   fix units, export STL / 3MF.
3. **Workbench imports models** (STL / OBJ / 3MF) as assets: closed meshes are real solids, open ones are
   display-only. Source + licence fields. Assets live in IndexedDB and inside Save a copy.
4. **Hand-off** `assets/js/handoff.mjs`: Forge / Workbench / Marble → Print Prep, Print Prep → Workbench.
5. **Workbench imports SVG** (`assets/js/svg-outline.mjs`): filled outlines, holes kept, extruded by the
   `svg` shape; Hole engraves.
6. **Blueprint Drafting: DXF out, DXF in, "Build it in Workbench"** (`assets/js/dxf.mjs`, pure;
   `tests/dxf.test.mjs`). Export is ASCII R12 in mm (`$INSUNITS` 4), layers OUTLINE / HIDDEN (DASHED) / CENTER /
   DIMENSIONS, rects as closed POLYLINE, dimensions as LINE + TEXT, views third-angle at fixed panel offsets
   (`LAYOUT`), so our own files come back shape for shape. Import reads LINE, LWPOLYLINE (bulges), POLYLINE/VERTEX,
   CIRCLE/ARC (segments), mirrored OCS, one level of INSERT; skipped types are reported by name and count; units
   from `$INSUNITS` (missing → mm, said). A foreign file is split into views when its clusters form third-angle
   L-shapes *and* share sizes (top width = front width, right height = front height); otherwise it is centred in
   the current view, refused if bigger than the board at 1:1. "Build it in Workbench" needs the page's "views"
   check plus `viewsAgree()` (width / height / depth within 1 mm), sends the top view's closed outlines (object
   rects + closed loops of object lines, each its own path, unioned in Workbench, so pockets don't punch through)
   as `<name>-top.svg` with `data-workbench-height` = front height; `receiveHandoff()` routes `.svg` to
   `importSvg`. Pockets and slots are left for Holes in Workbench (the message says so).
7. **Lesson workshops → Workbench**: every `data-design3d-workshop` has **Open in Workbench** (the same mm,
   Z-up STL as Export STL, via `sendAndOpen`); Sculpt also has **Send to Print Prep**. Workshop units are
   small (the Arrange block arrives as 8 × 8 × 3 mm; the sculpt surface is open, so it is display-only).

## Done (Dec 2026)

8. **Print Prep layer-direction hint** (`print-prep.html`, `assets/js/print-orient.mjs`): **Show print layers** toggle slices horizontal ring contours across the posed mesh and adds the orientation strength hint in Checks (`layerSliceSegments`).
9. **Pure quadric-error mesh simplifier** (`assets/js/mesh-simplify.mjs`): Workbench imports exceeding 100k triangles automatically cluster down cleanly (`makeAsset(..., { simplify: true })`) instead of failing outright.
10. **SVG `<text>` outlines** (`assets/js/svg-outline.mjs`): `parseSvg(..., { font })` outlines SVG `<text>` elements using Workbench's built-in bold typeface (`droid-sans-bold.typeface.json`) when supplied by Workbench.

## Next, in order

Nothing queued.

## Checks that matter for this work

`npm test` (includes `tests/mesh-import`, `print-orient`, `workbench-import`, `svg-outline`), `npm run quality`,
`npm run a11y:page -- <page>` for every page you touch (Print Prep is in `.pa11yci.json`), and `npm run build:dist`.
Drive the real pages with Playwright against `node serve-local.js`; canvas tools can't be checked statically.
