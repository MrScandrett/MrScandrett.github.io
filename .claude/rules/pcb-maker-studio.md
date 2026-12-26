---
paths:
  - "software/pcb-maker-studio/**"
  - "assets/js/lessons/pcb-maker-*"
  - "assets/css/lessons/pcb-maker.css"
  - "lessons/engineering/arduino-and-electronics/pcb-maker.html"
  - "tests/pcb-maker-*.test.mjs"
---

# PCB Maker Studio

## PCB Maker Studio (lesson + Mac app)

`lessons/engineering/arduino-and-electronics/pcb-maker.html`: `pcb-maker-engine.js` (pure: footprints, rules, Gerbers), `pcb-maker-shell.mjs`
(pure: the 3D case), `pcb-maker-ui.js`, `pcb-maker-3d.mjs`. The Mac app in `software/pcb-maker-studio/` runs these same files; its README has the build
command, and Windows will share them too. So a new feature goes in the lesson, never in the app.

- **Shell** tab: imports STL, OBJ or 3MF through `mesh-import.mjs`, kept as Workbench assets. `project.shells` holds only where each part sits, so undo and
  the browser draft stay small; models live in IndexedDB and in a saved file's `models`. Save with `projectFile()`, open with `openProjectFile()`.
- `checkFit()` treats the board and parts as boxes. A new footprint needs a height in `PART_HEIGHTS` (a test fails without one).
- `window.PcbHost` means the studio is in the app. Put `data-web-only` on anything in the studio's section that belongs only to the website.
- Tests: `node --test tests/pcb-maker-*.test.mjs`; after a change to the studio also `software/pcb-maker-studio/build.sh` and
  `node software/pcb-maker-studio/tests/selftest.mjs`.
