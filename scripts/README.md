# Scripts

Run everything from the repository root. Most scripts have an npm name (`npm run` lists them); the ones below don't, because
they are needed rarely. `tests/scripts-reachable.test.mjs` fails if a script is in neither place, so a new one needs an npm
name or a line here.

| Folder | What is in it |
|---|---|
| `build/` | Writes files the site ships: engines, data, bundles (`*-entry.js`), `dist/`. `sync-*` keeps generated files up to date |
| `check/` | Passes or fails. Most run on deploy through `npm run quality` |
| `audit/` | Measures and reports |
| `fetch/` | Downloads outside data and pictures |
| `bake/` | Draws or renders finished art and thumbnails. Slow, and some need a graphics card |
| `score-import/`, `scan-transcribe/` | Bringing in sheet music; each has its own notes |
| `rights-remediation/`, `tooling/`, `archive/` | Licensing repairs, shared packages, finished one-time jobs |

Loose in this folder: programs a person starts (OSeditor, the student work importers) and
the two test runners. The robot car, NXT and Music Lab helpers are in `software/`.

## Checking one page

`npm run test:pages -- pivot` runs every check in `tests/pages/` whose name contains "pivot", on its own server. They open a real
lesson or tool and use it. They aren't part of the deploy, so run the ones for a page after changing it. `--list` shows them all.

**Known to fail (December 2026).** Each needs a decision about the page or the check:

| Check | Where it stops |
|---|---|
| `music-eq` | A fault in Music Lab: Ctrl+Z does nothing while a knob has focus. The Undo button works |
| `music-channel-view` | On a phone in studio mode the mixer is 126 px tall, so the faders scroll |
| `music-daw-layout` | On a phone a compact track row is a little taller than the 64 px it allows |
| `music-midi-setup` | Focus leaves the Connect button after a MIDI keyboard connects |
| `daily-puzzles-fit` | On an iPad in Slide Over the crossword squares come out just under 30 px |
| `apps-a11y` | Dino Valley raises a pointer lock error |
| `music-notation-browser`, `pivot-studio`, `web-blocks`, `web-blocks-edges`, `score-beethoven`, `score-chopin`, `score-fingering` | Out of date: they press controls that have moved |

## Scripts without an npm name

### `build/`

| Script | What it makes |
|---|---|
| `build-allsky-data.mjs` | The sky dataset, `assets/data/sky/allsky.json` |
| `build-bible-names.mjs` (`npm run build:bible-names`) | The names, families and places behind the Bible reader's Glossary |
| `build-bible-map.mjs` (`npm run build:bible-map`) | The coasts, lakes and rivers on the Bible reader's Study map |
| `build-bible-wiki.mjs`, `build-bible-world-map.mjs` (with `bible-world-realms.json`) | The Bible world map's articles, coastlines and regions |
| `build-book-charts.mjs` | The library's charts, from the reviewed snapshot |
| `build-breadboard-model.mjs`, `build-earth-model.mjs`, `build-cosmos.mjs` | 3D breadboard, Earth and solar system files |
| `build-design3d-route-renders.mjs`, `build-design3d-teaching-figures.py` | Pictures for the 3D design lessons |
| `build-diamond.mjs`, `build-emerald.mjs`, `build-naturalist.mjs` | Theme textures |
| `build-fake-book-diction.mjs`, `build-fake-book-vowels.mjs` | The Fake Book singer's words and vowels. Both need outside recordings |
| `build-geography.mjs`, `build-trail-atlas.mjs` | Maps, from what `fetch/fetch-geography.py` saved |
| `build-guitar-composer-media.py`, `build-hokusai-art.mjs`, `build-path-art.py`, `build-protein-structure-graphics.py`, `build-rocks-soil-materials.mjs`, `build-sensor-module-renders.mjs`, `build-sax-key-map.mjs` | Pictures and clips for single lessons |
| `build-newsies-front-page.mjs`, `build-newsies-rooftops.mjs` | Stage Mapper scenery |
| `build-old-address.mjs` | The page left at the old github.io address (`workers/old-address/`) |
| `build-presidents-data.mjs` | `data/presidents.json` |
| `build-rhythm-songs.mjs` | The drum lesson's songs. Run after editing the Fake Book |
| `build-storm-replays.mjs` | `data/storm-replays.json`, from the hurricane archive |

Used by other scripts, not run alone: `build-lesson-needs.mjs` and `build-subject-spines.mjs` (by `sync-generated.mjs`),
`sw-template.js` (by `build-dist.mjs`), `guitar-pro-reader-entry.mjs`, `three-extras-entry.js` and `three-fx-entry.js`.

### `audit/`

| Script | What it measures |
|---|---|
| `audit-iphone.mjs` | Every lesson on an iPhone, upright and sideways: overflow, cut-off content, tiny text |
| `audit-lesson-pedagogy.mjs` | Every lesson for common myths and for claims with no explanation |
| `inventory-script-examples.mjs` | Code examples in lessons, to plan reviews |
| `measure-instrument-loudness.mjs`, `measure-sample-tuning.py` | Loudness and tuning of the instrument samples |

### `fetch/`

| Script | What it downloads |
|---|---|
| `download-earth-textures.py` | Earth textures |
| `fetch-ages-images.mjs`, `fetch-bible-studies-images.mjs`, `fetch-jeremiah-images.mjs` | Lesson pictures |
| `fetch-climate-data.py`, `fetch-geography.py` | Climate records, map sources |

### `bake/`

| Script | What it draws |
|---|---|
| `bake-day-sky.mjs`, `bake-ivy.mjs`, `bake-theme-material.mjs` | Theme art |
| `capture-lesson-thumbs.mjs`, `capture-showcase-thumbs.mjs`, `gen-pivot-thumbs.mjs` | Thumbnails for lessons, student apps and Pivot projects |
| `capture-volcano-cutaways.mjs`, `extract-the-well.py`, `render-rube-asset.py`, `render-rube-kit.py` | Pictures and models for single lessons |
| `train-vision.mjs` | The small model in How Machines See |

### Started by hand

| Script | What it does |
|---|---|
| `import-studio-submission.mjs` | Imports a student's Web Studio file |
| `start-oseditor.sh` | Starts the site and opens OSeditor; a desktop shortcut uses it, so don't move it |
