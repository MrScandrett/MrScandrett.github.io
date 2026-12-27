# Fake Book Studio (Mac app)

The website's Fake Book in a window of its own. It works offline, prints, saves files with a normal Save window, opens MusicXML, Guitar Pro,
iReal Pro and PDF files from the Finder, and hears MIDI keyboards.

## Build and test

```bash
software/fake-book-studio/build.sh
```

`--install` also puts it in `~/Applications`. `--share` makes the zip behind **Get the Mac app** on the Fake Book page, for Intel and Apple
silicon. Updates and the release steps are in [the software README](../README.md#updates). It goes on this repository's GitHub releases (`fake-book-studio-v<version>`), never in the site. A new version needs a new release,
its number in `mac/Info.plist`, the two links and the size line in the page's `#fbMacDialog` and top bar, and its entry in
`assets/js/pages/class-downloads.js`.

Needs Xcode and Node, and downloads nothing. The finished app lands in `~/Library/Caches/FakeBookStudio`.

```bash
node software/fake-book-studio/tests/selftest.mjs
```

Plays a tune in the real app, works its menus, prints, exports, opens files, plays a pretend MIDI keyboard, quits, and opens it again to see that
everything was kept. A window shows for a few seconds; leave it in front, or its pictures come out a step behind. It uses a copy of the app
with its own name, so your own songs are never touched.

## How it is put together

| Part | What it is |
| --- | --- |
| `lessons/music/theory/fake-book.html`, `src/fake-book/`, `assets/js/lessons/fake-book*` | The Fake Book itself. **All features go here.** |
| `tools/build-app.mjs` | Gathers that page and every file it uses. Nothing is copied by hand |
| `app/host.js`, `app/app.css` | Links the page to a desktop window; takes away what belongs to a web page |
| `mac/` | Window, menus, printing, files, MIDI (Swift, AppKit, the system's own web view) |

- The page is used as it is, minus the site header and the scripts in `WEBSITE_ONLY`. A link or dialog with `data-web-only` is left out.
- A file the page fetches while it runs, which no tag names, belongs in `FETCHED`. The self-test fails if one is missing.
- `window.FakeBookHost` means the page is in the app. The page uses it for one thing: Share makes links to the website.
- The page may load only the app's own files and has no internet: an imported song is someone else's data. Other links open in the browser.
- Songs and settings live in the web view's own storage (`~/Library/WebKit/org.classroomos.fakebookstudio`), apart from the browser's. Never
  change the bundle identifier or the `fake-book://app` address, or everyone's songs are left behind.
- There is one window, because two would write over each other's settings.
- AppKit reports the end of a print job on its own thread, so `printed()` hops to the main one.
- The page's single-key shortcuts stay out of the menus, where they would also fire while someone types.

## Not in this version

A Developer ID signature, so a Mac asks before opening it the first time. Google Drive import. Moving a whole library over from the browser (Share
moves one song). A dark look. Windows: `app/host.js` already posts to `chrome.webview`, but there is no shell yet.
