# Pinball Construction Set: what's next

Foundation shipped: `assets/js/pinball/pinball-core.mjs` (pure physics + table format),
`pinball-studio.mjs` (editor, renderer, input, sound), `assets/css/pinball-studio.css`,
`lessons/computer-science/graphics-and-games/pinball-construction-set.html`,
`tests/pinball-core.test.mjs`.

Not yet run on this lesson: `npm run a11y` (canvas-only editor, expect baseline work),
`build:dist`, `audit:perf -- --check`.


## Visual direction — Phase 1 implemented

The top-down workspace now uses `pinball-renderer.mjs`: a cached, recessed
lacquered cabinet with satin trim, layered metal/rubber/acrylic faces, consistent
contact shadows, inset sensors, a polished steel ball, and a more restrained
speed trail. The editor stays in the original 600 × 900 board coordinates and
uses the same v1 JSON format. Existing physics is unchanged. Site accents tint
the machine; the surrounding workspace retains the selected theme and skin.
The cabinet is static rather than compositing the animated page background each
frame. Reduced-motion preferences suppress extra trail and particle effects.

## Visual direction — Phase 2 implemented

The seven part types now have their own recognizable assembly: bolted steel
rails, rubber-skirt pop bumpers with chrome strike rings and acrylic caps,
nylon flippers with replaceable rubber sleeves and pivot fasteners, tensioned
rubber sling edges, mounted target faces, flush rollover switches, and sleeved
threaded posts. The launch coil visibly compresses with plunger charge, with a magnified live
readout alongside the Play HUD. Each
selected part has a magnified, reusable Canvas mechanism illustration in the
Inspector. Real below-playfield actuators remain illustrative rather than a
separate simulated mechanical system. All visible collision faces retain their
original geometry; game physics and v1 saves are unchanged.

## Visual direction — Phase 3 implemented

The view selector now offers the original precise 2D plan, an orthographic 3D
overhead view, and a perspective arcade view. The 3D scene uses locally bundled
Three.js, actual extruded and cylindrical mechanisms, raised cabinet trim,
a steel ball and animated plunger, and shadow-casting lights. It reads the same
table and live game directly: switching cameras does not restart or change
physics, scoring, or the JSON format. Click parts in either 3D camera to inspect
them; orbit and zoom in arcade Build mode. Placement remains in the 2D plan.
The Fit view action restores the camera; if WebGL is unavailable the app
returns to the 2D table without losing the design or current game.

## Visual direction — Phase 4 implemented

Both 3D cameras use a procedurally generated HDR studio environment, prefiltered
once for roughness-dependent reflections. Chrome, brushed steel, lacquered
wood, rubber, molded nylon, and coated insert lenses have distinct surface
responses, with shared microtexture maps. A warm directional key, cool fill,
and restrained rim lighting reveal form without flattening the playfield.
Contact shadows follow the physical mechanisms and moving steel ball, and
bumper, target, rollover and sling inserts illuminate with localized additive
light spill only in response to the existing flash/lit data. The glow is an
inexpensive visual approximation, not a separate simulation or a shadow-casting
light for every part. No external textures, physics changes or save changes;
2D plan graphics remain intact. The direct-lighting fallback preserves usable
materials if HDR environment generation fails.

Remaining visual roadmap: (5) placement previews;
(6) cabinet art; (7) expanded mechanics; (8) physics controls; (9) mechanical
sound; (10) game logic; (11) engineering overlays; (12) publishing/gallery.

## Functional backlog

1. **Tune the feel by playing it.** Gravity (1150), bumper kick (560), flipper speed (24 rad/s),
   restitution per part. Constants sit at the top of the core. Re-run the tests after.
2. **More parts.** Spinner, kicker/saucer, drop-target banks, magnet, one-way gate, ball-save,
   multiball. Each is a `PART_TYPES` entry + a collision case in `stepOnce` + a draw case in
   the studio + a validate clamp. The "every part type builds and simulates" test covers new ones.
3. **Goals in Build.** Wire parts to objectives ("light all three targets", "reach 10,000") so a
   table has a win condition; show it in the HUD.
4. **Table gallery.** Student tables as `.pinball.json` in the showcase, loaded by link
   (`?table=<path>`), validated through `validateTable`.
5. **Keyboard-accessible editing.** Arrow-key nudge, Tab through parts, announce selection
   (the canvas is the a11y risk). Then `npm run a11y:update-baseline` and confirm it only shrinks.
6. **Tests.** A `tests/browser/pinball.test.mjs` (place a part, play, score) and a
   `tests/pinball-studio` pass for the pure bits of the editor.
7. **Polish.** Per-theme cabinet skin, backglass art, ball trail on lane launch, plunger sound
   by charge, a "tilt" nudge, high-score table per table name.
8. **Hand-offs.** Open a table in Workbench as a 3D playfield; add a Tool Rosetta concept
   (`collide.substep`) once the core is stable.

## Gotchas
- Never let a ball move more than its radius per substep (SUBSTEP 1/480, MAX_SPEED 2200).
- Frame walls are fixed in code (`FRAME`), not part of the saved table.
- `events` are drained by the renderer each frame; headless callers must clear them.
