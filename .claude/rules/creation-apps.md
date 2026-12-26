---
paths:
  - "data/creation-app-pages.json"
  - "assets/js/creation-app.js"
  - "assets/css/creation-app.css"
  - "scripts/**/check-creation-apps*"
  - "assets/js/design3d/**"
  - "assets/js/web-studio/**"
  - "assets/js/workbench/**"
  - "assets/js/forge/**"
---

# Creation tools

- Creation software belongs first inside the lesson's `<main>`, before introductions,
  history, instructions, and curriculum navigation. Keep the working app visible and
  usable without opening a disclosure. Put lesson/reference material below it.
  Register new creation-tool lesson pages in `data/creation-app-pages.json` and run
  `npm run check:creation-apps`; shared 3D and web-block studios are discovered automatically.
  Include `assets/css/creation-app.css` and `assets/js/creation-app.js` (with paths
  adjusted for depth) so every creation workspace has Full screen / Exit full screen.

- Fit the working software into the first view on desktop and laptop screens.
  At 1280 × 720 with the page scrolled to the top, show the live canvas or editor,
  navigation tabs, and the controls for the active tool together. Keep presets,
  project actions, and Full screen close to the work. Put theory, walkthroughs,
  and reflection after the usable workspace. On narrow screens use a readable
  stack or tool panels with visible navigation and touch-sized controls.
  Mark the fitted region inside `[data-creation-app]` with
  `[data-creation-primary]` and opt in with `[data-creation-fit]` on the wrapper
  so `npm run check:creation-apps:browser` can check it on load. Apply the layout
  rule to standalone tools as well as lesson software when creating or updating them.
