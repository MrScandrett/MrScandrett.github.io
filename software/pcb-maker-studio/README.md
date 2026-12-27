# PCB Maker Studio (desktop app)

The PCB Maker lesson's studio in a window of its own: works offline, saves each board as a file, and has real menus. Boards
(`.pcb.json`) open here and on the website, 3D shell included. The Mac version is built; Windows is next.

## Build and test

```bash
software/pcb-maker-studio/build.sh
```

`--install` also puts it in `~/Applications`. `--share` makes the zip behind **Get the Mac app** on the lesson page, for Intel and Apple
silicon. Updates and the release steps are in [the software README](../README.md#updates). It goes on this repository's GitHub releases (`pcb-maker-studio-v<version>`), never in the site. A new version needs a new
release, its number in `mac/Info.plist`, and the two links and the size line in the lesson's `#pcb-mac-dialog`,
and its entry in `assets/js/pages/class-downloads.js`.

Needs Xcode and Node, and downloads nothing. The finished app lands in `~/Library/Caches/PCBMakerStudio`.

```bash
node software/pcb-maker-studio/tests/selftest.mjs
```

Opens a board in the real app, works its menus, imports a case, exports everything, and compares each file with the lesson's own code.
A window shows for a few seconds. Pictures of it stay in the folder it prints.

## How it is put together

| Part | Shared by | What it is |
| --- | --- | --- |
| `assets/js/lessons/pcb-maker-*` and `pcb-maker.css` | website, every app | The studio: engine, 2D, 3D, shell. **All features go here.** |
| `app/host.js`, `app/app.css` | every app | Links the studio to a desktop window; fills the window |
| `tools/build-app.mjs` | every app | Gathers the page from the lesson. Nothing is copied by hand |
| `mac/` | Mac | Window, menus, files (Swift, AppKit, the system's own web view) |

- The studio knows it is in an app only by `window.PcbHost`. With it, there is no browser draft, and files go through the app.
- An element in the studio's section with `data-web-only` is left out of the app.
- The messages both ways are listed at the top of `app/host.js`. Keep a new one small and platform-neutral.
- `BoardDocument` holds the board as text and gives it to macOS, which does autosave, versions, recent files and unsaved-change warnings.
- A project file is someone else's data. The page may load only the app's own files and has no internet; a file the studio refuses is closed
  without being written to.
- Single-letter shortcuts stay out of the menus, where they would also fire while someone types.

## Windows

The same page in a WebView2 window. A shell needs to: run `build-app.mjs`, serve that folder to the page as its own origin, answer the
messages in `app/host.js` (it already posts to `chrome.webview`), call `PcbApp.load / commit / command / exportFile`, and offer the same menus.
`tests/selftest.mjs` describes what it must pass.

## Not in this version

A Developer ID signature, so a Mac asks before opening it the first time. Printing at actual size.
