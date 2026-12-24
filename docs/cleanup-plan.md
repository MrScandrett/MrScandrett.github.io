# Cleanup plan

Written 2026-12-23 from a survey of the repo. Nothing here changes what students see. Stop after any phase, or after any
single commit inside one, and the site is complete and deployable.

## Rules that make every stop safe

1. **One kind of change per commit.** A commit moves files, deletes files, or edits code, never two of these.
2. **No half-finished moves.** A file and every reference to it change in the same commit. No "old and new for now" copies.
3. **Page addresses don't change.** Lessons, root pages and `apps/` stay where they are, so bookmarks and saved work survive.
4. **Every commit passes** `npm run build`, `npm run check:generated`, `npm run check:integrity` and the tests for what it
   touched. Each phase ends with a green deploy before the next begins.
5. **Undo is one `git revert`.** Phases don't depend on each other except where noted.

Status: tick a phase here when its deploy is green.

| Phase | What | Risk | Needs |
| --- | --- | --- | --- |
| 0 | Land the work in progress | low | - |
| 1 | Free space in the deploy budget | low | 0 |
| 2 | Branches and local clutter | low | 1 |
| 3 | Split the project guide | very low | - |
| 4 | Remove dead files | low | 1 |
| 5 | Organize scripts and tests | low | - |
| 6 | Move the last long inline scripts out | medium | 0 |
| 7 | Group shared JS and CSS by topic | medium | 4 |
| 8 | Split the biggest source files | medium | - |

## Phase 0: Land the work in progress

The branch `iphone-hub-fixes-and-fake-book` is 3 commits ahead of main, with 41 changed files and 2 new ones uncommitted.
Cleanup on top of that would mix with it.

- [ ] Review and commit it in sensible groups, merge, and see the deploy pass.

**Done when:** `git status` is clean on main.

## Phase 1: Free space in the deploy budget

The most urgent item. The last local `dist/` is 572.2 MiB and `check:dist` fails above 576, so a few more photos would block
a deploy. Most of a fix already exists, uncommitted, in the worktree `.claude/worktrees/sharp-lamport-85ff3a` (from
2026-12-16): unused models, thumbnails and videos deleted, nine large PNGs turned into WebP, four oversized photos and
*The Great Wave* re-encoded.

- [x] Re-check each deletion against today's main; the worktree is a week old.
- [x] Bring the changes over in two commits: re-encoded images with their references, then deletions.
- [x] Look at the Jim Henson, Walt Disney and Hokusai lessons, then rebuild and record the new size here.

**Done when:** `check:dist` passes with at least 20 MiB to spare. If it falls short, `.github/media-offload.md` has more options.

**Result (2026-12-23):** 572.2 MiB down to 530.7 MiB, which leaves 45.3 MiB. Same pixel sizes throughout.

## Phase 2: Branches and local clutter

No site files change. Every deletion here needs Evan's yes, from a printed list.

- [ ] Delete the remote branches already merged into main (175 of 194).
- [ ] Look at the 17 other unmerged remote branches, mostly one commit each, March to November. Keep, finish or drop each one.
- [ ] Same for the local `fix/volcano-simulator-perf` (2 commits) and `technical-elements-theatre` (1 commit).
- [ ] Remove the worktree from phase 1 (2.2 GB), only once its changes are on main.
- [ ] Sort `tmp/` (107 MB), `screenshots/`, `output/` and `generated_images/`. They are ignored by git, so there is no undo:
      keep anything wanted, such as the worksheet PDFs in `tmp/`.

**Done when:** the branch list shows only live work.

## Phase 3: Split the project guide

`CLAUDE.md` is 129 KB (1,413 lines), and all of it is loaded into every Claude session, even to fix a typo. `AGENTS.md` is an
8 KB copy last updated in November, so other tools read old rules. Some facts have gone stale: the guide says 94 long inline
scripts, and there are 31.

- [x] Keep in `CLAUDE.md` what applies everywhere: the `apps/` rule, building, checks, moving a lesson, the lesson rules in
      short form, and an index. Aim for under 25 KB.
- [x] Move each subsystem's section, word for word, to `.claude/rules/<topic>.md` with a `paths:` header so it loads only when
      those files are touched: Fake Book (11 sections), scores, trainer, Rosetta 3D, daily puzzles, 3D tools, themes, VR.
- [x] Make `AGENTS.md` a short pointer to `CLAUDE.md` and the rules folder.
- [x] Give `docs/` an index and move finished audits and plans to `docs/archive/`. The baseline JSON files stay put.

One topic per commit. A half-split guide still works, since each section lives in exactly one place.

**Done when:** every old section is found exactly once, and stale facts are corrected.

Done 2026-12-24: `CLAUDE.md` went from 131 KB to 12 KB, with 28 topic files. `tests/guide-rules.test.mjs` fails if a topic file's
patterns match nothing (so phases 5 and 7 must update them when files move), if the index misses a file, or if `CLAUDE.md` passes 25 KB.

## Phase 4: Remove dead files

These 21 code files are named by no page, script or module (one is named only by its own test):

- `assets/css/skins/`: desktop, illuminated, machinist, minimal, museum, studio (none is in the skin registry)
- `assets/js/`: cell-models-3d.mjs, deep-blue.js, home.js, sidepanel-drag.js, students.js
- `assets/js/lessons/`: ancient-scripts.js, chord-progressions-viz.js, chuck-hull.js, cuneiform-epigraphy.mjs, deep-space.js,
  ed-catmull.js, fidget-rings-3d.mjs, ivan-sutherland.js, measuring-length-core.js, pierre-bezier.js

- [x] For each one, check git history for why it lost its page. If it was dropped by accident, restore the link instead.
- [x] Delete the rest in small groups.
- [x] Then images: 277 asset files (44 MB) are named nowhere, **but many are really used** through names built in code. The
      27 MB of `assets/geodata/pangaea/` coastlines, the presidents' `-large` portraits and font licenses look like this.
      Delete only after finding the code that would load the file and confirming it doesn't.
- [x] Add a check that lists newly unreferenced JS and CSS as a warning, so this doesn't build up again.

**Done when:** the list above is empty or each survivor has a note saying why it stays.

Done 2026-12-24. The list above was partly wrong, so this is what happened to it:

- **Deleted 10:** home, students, sidepanel-drag, deep-blue (with `vendor/stockfish.js`, which only it used), cell-models-3d,
  ancient-scripts, chord-progressions-viz, cuneiform-epigraphy, deep-space, fidget-rings-3d.
- **Kept the 6 skins:** they are in the skin registry, which the survey missed.
- **Kept 5, with the reason in `scripts/check/check-unused-code.mjs`:** the Chuck Hull, Ed Catmull, Ivan Sutherland and Pierre Bézier labs are
  finished but never got a lesson page. `measuring-length-core.js` is tested maths its lesson doesn't use yet; connect it in phase 6.
- **Images:** 50 files deleted. The rest of the 277 are loaded through names built in code, are licences or credits, or belong to those labs.

## Phase 5: Organize scripts and tests

`scripts/` has 224 loose files. Of its 103 `check-*` scripts, 58 are in neither `package.json` nor a workflow, and 75 scripts
are named nowhere at all, so nobody can tell which still work.

- [x] Ran each one. Three were replaced and are gone; the volcano one became `tests/volcano-profiles.test.mjs`.
- [x] Grouped by job, one commit per folder: `scripts/build/`, `check/`, `audit/`, `fetch/`, `bake/`. Bridges, importers and test
      runners stay loose, because people and shortcuts start them by path.
- [x] The hand-run page checks (55 scripts and 17 loose tests) are in `tests/pages/`, not `tests/browser/`, since they are plain scripts and
      not `node --test` files. `npm run test:pages -- <name>` runs them on its own server.
- [x] `scripts/README.md` lists every script without an npm name; `tests/scripts-reachable.test.mjs` keeps it complete.
- [ ] Decide on the checks listed there under "Known to fail": six describe the site, seven are out of date.

**Done when:** every script is reachable from `package.json`, a workflow or a README.

## Phase 6: Move the last long inline scripts out

31 lessons had an inline script over 300 lines (12,918 lines in all). None do now.

- [x] One lesson per commit. The code is unchanged; it is in `assets/js/lessons/<lesson>.js` (or `.mjs`).
- [x] Every page opened before and after, with its sliders and buttons used, and compared by picture, text and errors.
- [x] Maths in its own tested file for three: `titration-math.js`, `pendulum-math.js`, `resistor-code.js`. The others can follow
      whenever someone works on that lesson.
- [x] The baseline is empty, so any new inline script over 300 lines fails the check.

**Done when:** the baseline is empty. Any number done is progress; the check stops it growing back.

## Phase 7: Group shared JS and CSS by topic

`assets/js/` has 242 loose files and `assets/css/` has 76. Newer work already uses folders (`scan3d/`, `workbench/`, `forge/`).

- [ ] One family per commit, clearest first: `music-daw*` and `music-synth*`, `bible-*`, `daily-*`, `pledge-*`, `canvas-bg*`,
      `robot-*`.
- [ ] Grep for the bare filename, not just the path: names also appear in `page-modules.js`, `build-dist.mjs`, tests, worker
      URLs and student projects.
- [ ] After each family: build `dist/`, open one page that uses it, and run `audit:perf -- --check`.

Leave the files most pages load (`nav-mobile.js`, `lesson-print-button.js`, `ui.js`, `page-modules.js`, `sim-kit.js`) where
they are: many references, little gain.

**Done when:** each family with 4 or more files has a folder. Stopping between families is fine.

## Phase 8: Split the biggest source files

Only worth doing when the file is being worked on anyway.

- `assets/css/pages/index.css` (9,754 lines) and `steam-lessons.css` (7,792): split by page section, keeping rule order.
- `src/fake-book/index.mjs` (8,553): keep pulling pure parts into modules, as the recent phases did.
- `src/music-daw/index.mjs` (4,958): the same way.
- `assets/js/canvas-bg.js` (3,445): finish moving theme backgrounds into files that load on demand, then lower the perf baseline.

**Done when:** never fully. Each split stands alone.

## Left alone on purpose

- **Rewriting git history** to shrink `.git` (1.4 GB). It breaks every clone and open branch. Decide it separately, with a backup.
- **Moving lessons or root pages.** They have public addresses, and the current folders work.
- **The duplicate images** between lessons and student projects. All repeats together waste about 2.4 MB, and student projects
  should stay self-contained.
