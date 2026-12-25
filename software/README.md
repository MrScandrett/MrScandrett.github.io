# Software

Apps people download and run on their own computer, one folder each. Nothing in here is published with the site
(`EXCLUDE_DIRS` in `scripts/build-dist.mjs`); finished apps go on this repository's GitHub releases.

| App | For | Folder | Build | Download button |
| --- | --- | --- | --- | --- |
| Music Lab Studio | Mac | [`music-lab-studio/`](music-lab-studio/README.md) | `software/music-lab-studio/build.sh` | `music-lab.html` |
| PCB Maker Studio | Mac (Windows next) | [`pcb-maker-studio/`](pcb-maker-studio/README.md) | `software/pcb-maker-studio/build.sh` | `lessons/engineering/arduino-and-electronics/pcb-maker.html` |

Each app has its own README with its rules and tests. Both share code with the website, so they build only from inside this repository.
Music Lab Studio is under the AGPL (its `LICENSE`): the source goes with every release.

## Not moved here yet

| Software | Where it is | What it is |
| --- | --- | --- |
| NXT Compiler (Windows) | `scripts/nxt-compiler-bridge.mjs`, `scripts/build-nxt-companion.mjs`, `scripts/nxt-windows/` | Compiles programs for the NXT Robot Lab; its zip is in `downloads/` |
| Robot car bridge | `scripts/robot-car-bridge.mjs` | Connects the Robot Car Pilot lesson to the car over Wi-Fi |
| Music Lab VST companion | `scripts/music-vst-bridge.mjs`, `scripts/install-music-vst-companion.mjs` | Opens VST3 plugins beside Music Lab in the browser |

## Staying where they are

- **Power Paws** (`power-paws/`) and **Traveling Music Lessons** (`music-lessons/`) are generated from the Data Lab lesson, and their folders
  are their web addresses. The plan is to move both out of this repository into projects of their own.
- **Starter packs** are edited in `starter-packs/` and zipped into `downloads/`, where lessons link to them.
