# Software

Apps people download and run on their own computer, one folder each. Nothing in here is published with the site
(`EXCLUDE_DIRS` in `scripts/build/build-dist.mjs`). Finished Mac apps go on this repository's GitHub releases; the NXT zip is in `downloads/`.

| App | For | Folder | Build | Download button |
| --- | --- | --- | --- | --- |
| Game Studio 3D | macOS 13+, Intel and Apple silicon | [game-studio/mac](game-studio/mac/) | `software/game-studio/mac/build.sh` | `game-studio.html` |
| Model Studio for Mac | macOS 13+, Intel and Apple silicon | [model-studio/mac](model-studio/mac/) | `software/model-studio/mac/build.sh` | `model-studio.html` |
| Model Studio Portable | Mac and Windows with Python 3.9+ | [model-studio](model-studio/) | `python3 software/model-studio/build.py` | `model-studio.html` |
| Layer Lab | Desktop browser | [`layer-lab/`](layer-lab/) | `node software/layer-lab/build.mjs` | `lessons/2d-design/photo-editing-workshop.html` |
| Music Lab Studio | Mac | [`music-lab-studio/`](music-lab-studio/README.md) | `software/music-lab-studio/build.sh` | `music-lab.html` |
| Fake Book Studio | Mac | [`fake-book-studio/`](fake-book-studio/README.md) | `software/fake-book-studio/build.sh` | `lessons/music/theory/fake-book.html` |
| PCB Maker Studio | Mac (Windows next) | [`pcb-maker-studio/`](pcb-maker-studio/README.md) | `software/pcb-maker-studio/build.sh` | `lessons/engineering/arduino-and-electronics/pcb-maker.html` |

Each app has its own README with its rules and tests. The Mac apps share code with the website, so they build only from inside this repository.
Music Lab Studio is under the AGPL (its `LICENSE`): the source goes with every release.

`class-downloads.html` lists all of them under **Made by Mr. Scandrett**. A new release changes its link there
(`assets/js/pages/class-downloads.js`) and on the app's own page.

## Updates

Installed apps read `https://mrscandrett.fun/downloads/app-updates.json` once a day when they open, and under **Check for Updates…**.

- **Mac apps** (`shared/AppUpdater.swift`) offer the new version, download it, check it, swap it in as the app quits, and open it again. Where an app
  can't replace itself (no permission, or still in Downloads) it opens the download page instead.
- **Layer Lab, Model Studio Portable and the NXT Compiler** say there is a new version and link to it. They don't replace themselves.
- The list is signed. The private key is only on Mr. Scandrett's computer (`~/.config/classroomos/app-update-key.pem`) and in its backup; the
  public one is `shared/update-key.pub`, inside every app. **Never replace the key**: installed apps trust only the one they came with.
- Copies older than the updater (0.1.0 of the Mac apps) have to be replaced by hand once.

Once, before the first release: `node software/release.mjs keys`, then back up the private key and commit the public one.

To release a new version:

1. Music Lab Studio assigns the patch version automatically in build.sh. Use the printed version for the release tag. For other apps, raise the version in `mac/Info.plist` or `apps.json` as appropriate.
2. Build it (`--share` for the Mac apps on GitHub releases).
3. Music Lab, Fake Book and PCB Maker: upload the zip to a GitHub release named `<app>-v<version>`. Upload first; the next step checks it.
4. `node software/release.mjs add <app> "What is new, in a sentence"`. Never edit the list by hand.
5. Change the links and size lines on the app's page and in `class-downloads.js`, then deploy the site.

`node --test tests/app-updates.test.mjs` checks the list. After changing the updater, build each app and run
`node software/shared/test-updater.mjs "<path to the app>"`: it updates a copy for real, then offers it five bad updates. It brings its own key.

A school that installs apps itself can turn the daily check off: `defaults write org.classroomos.fakebookstudio UpdateCheck -bool NO`.
Mac apps aren't signed with a Developer ID, so macOS may ask for the microphone again after Music Lab Studio or Fake Book Studio updates.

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
