# The page that stays at mrscandrett.github.io

When the main repository goes private, its GitHub Pages site stops. A small public repository named
`MrScandrett.github.io` takes over the address and holds what this builds:

```bash
node scripts/build/build-old-address.mjs   # writes output/old-address/
```

- `index.html` (also saved as `404.html`, so every old link gets it) offers **Move my work**, which opens
  `move-in.html` on mrscandrett.fun. New visitors, and anyone who has already moved, are sent straight to
  the same page there. Add `?move` to see the page again.
- `sw.js` removes the old site's offline copies from browsers that have them. Keep it.
- `assets/` holds the few files students' own pages load from the old address.

The two pages talk inside the browser (`assets/js/site-move/move-core.mjs`). Each accepts messages only from
the other's exact address. The old copy is never deleted, clashes are asked about, and the move can be undone
until the tab is closed. Not moved: permission to a file on the computer (Data Lab's "save to a file"), which
browsers never share between addresses. Saved work is per browser: a student has to do this on each device.

`move-in.html` must be live on mrscandrett.fun **before** the switch.

Also needed in the new repository, so links printed in the site keep working: the releases
(`downloads-v1`, `music-lab-studio-v0.1.0`, `pcb-maker-studio-v0.1.0`, `fake-book-studio-v0.1.0`) under the same tags and file names, and
Issues turned on for lesson feedback.

Tests: `node --test tests/site-move.test.mjs`, and `tests/browser/site-move.test.mjs` for real moves.
