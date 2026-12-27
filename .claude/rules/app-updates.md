---
paths:
  - "software/**"
  - "downloads/app-updates.json"
  - "assets/js/pages/class-downloads.js"
  - "tests/app-updates.test.mjs"
---

# App updates

Every download made here learns about new versions from `downloads/app-updates.json` on mrscandrett.fun. `software/README.md` (Updates) has the
release steps.

- Change the list only with `software/release.mjs`; it is signed, and apps ignore an edited one. Never move or rename it, or make a new key: installed apps know only those.
- A new Mac app compiles `software/shared/AppUpdater.swift`, runs `shared/stamp.sh` before `codesign`, calls `AppUpdater.shared.start()` (not in
  its self-test), has **Check for Updates…** in its menu, and gets a line in `software/apps.json`. If quitting can lose work, pass the app's careful way out as `quit`.
- A download that opens in a browser uses `software/shared/update-notice.js`, added by its build.
- In the updater, reach the main thread with `onMain`, never `DispatchQueue.main`: an app that saves while quitting would hang.
- After changing the updater, run `node software/shared/test-updater.mjs "<app>"` on every Mac app.
