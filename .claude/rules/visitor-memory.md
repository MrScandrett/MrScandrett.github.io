---
paths:
  - "assets/js/visitor-memory.js"
  - "assets/css/components/visitor-memory.css"
  - "data/avatars.json"
  - "scripts/**/*avatars*"
---

# Visitor memory (My Stuff)

## Visitor memory (My Stuff)

`assets/js/visitor-memory.js` gives returning visitors a profile with no account and
no consent prompt, because nothing leaves the browser: one localStorage key
(`classroomos:memory:v1`) plus the reader's existing `reader:pos:*` keys, which it reads
but never rewrites. nav-mobile.js, lesson-print-button.js and ui.js load it; it shows up
as the **My Stuff** settings tab, a heart | save | print pill on every lesson, hearts on
showcase cards, and a "welcome back" strip on the homepage.

- Hearts are declarative: `<button data-memory-like="project|lesson" data-memory-id …>`.
  `<a data-memory-play …>` adds to "Recently played".
- **Save answers** snapshots a lesson's textareas, text/number inputs, selects and
  checkboxes inside `<main>`, then autosaves as the student types. Restoring is explicit,
  so opening a lesson never overwrites saved work. Put `data-memory-ignore` on any
  container whose inputs are sim controls rather than answers.
- **Backup file** (Switching computers? in My Stuff): `exportBackup()` / `importBackup(text)` write and merge a
  `classroomos-my-stuff` JSON (newer entries win, loading twice changes nothing, `local:` books skipped). The file is
  untrusted: every entry is rebuilt field by field, lesson keys must be plain `*.html` site paths and project links
  same-origin. `<span data-memory-avatar>` anywhere shows the current picture (the My Stuff settings tab uses it).
- **Profile pictures** are curated lesson images listed in `data/avatars.json` (credit,
  license, source, lesson). To add one, append an entry and run `npm run build:avatars`.
  The entry's `src` must be an image its `lesson` actually uses; `npm run check:avatars`
  (part of `npm run quality`) enforces that, so credits stay tied to real usage.
