# Software

Apps people download and run on their own computer, one folder each. Nothing in here is published with the site
(`EXCLUDE_DIRS` in `scripts/build/build-dist.mjs`). Finished Mac apps go on this repository's GitHub releases; the NXT zip is in `downloads/`.

| App | For | Folder | Build | Download button |
| --- | --- | --- | --- | --- |
| Music Lab Studio | Mac | [`music-lab-studio/`](music-lab-studio/README.md) | `software/music-lab-studio/build.sh` | `music-lab.html` |
| Fake Book Studio | Mac | [`fake-book-studio/`](fake-book-studio/README.md) | `software/fake-book-studio/build.sh` | `lessons/music/theory/fake-book.html` |
| PCB Maker Studio | Mac (Windows next) | [`pcb-maker-studio/`](pcb-maker-studio/README.md) | `software/pcb-maker-studio/build.sh` | `lessons/engineering/arduino-and-electronics/pcb-maker.html` |

Each app has its own README with its rules and tests. The Mac apps share code with the website, so they build only from inside this repository.
Music Lab Studio is under the AGPL (its `LICENSE`): the source goes with every release.

`class-downloads.html` lists all of them under **Made by Mr. Scandrett**. A new release changes its link there
(`assets/js/pages/class-downloads.js`) and on the app's own page.

## Helpers

Small programs that connect a lesson to something a web page can't reach by itself. They run with Node.js.

| Helper | For | Folder | Run it |
| --- | --- | --- | --- |
| NXT companion | NXT Robot Lab; Windows download | [`nxt-companion/`](nxt-companion/README.md) | `npm run nxt:compiler`, `npm run nxt:remote` |
| Robot car bridge | Robot Car Pilot | [`robot-car-bridge/`](robot-car-bridge/README.md) | `npm run robot-car` |
| Music Lab VST companion | Music Lab in the browser (Linux) | [`music-vst-companion/`](music-vst-companion/README.md) | `npm run music:vst-bridge` |

## Staying where they are

- **Power Paws** (`power-paws/`) and **Traveling Music Lessons** (`music-lessons/`) are generated from the Data Lab lesson, and their folders
  are their web addresses. The plan is to move both out of this repository into projects of their own.
- **Starter packs** are edited in `starter-packs/` and zipped into `downloads/`, where lessons link to them.
