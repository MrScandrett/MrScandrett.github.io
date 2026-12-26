---
paths:
  - "assets/js/lessons/visit-desk*"
  - "assets/js/lessons/power-paws*"
  - "assets/js/lessons/music-lessons*"
  - "assets/css/lessons/visit-desk.css"
  - "power-paws/**"
  - "music-lessons/**"
  - "scripts/build/build-visit-apps.mjs"
  - "tests/visit-*.test.mjs"
---

# Visit desk

## Visit desk: Power Paws and Traveling Music Lessons

Two workflows in the Data Lab lesson are small-business apps on one engine, for someone who drives to their clients. Each is a preset with its own saved records.

- `assets/js/lessons/visit-desk-core.mjs` (pure): `createDesk(profile)` has every rule: cents, visits left, route, address splitting, paste-from-Excel, backups. `visit-desk.mjs` draws it
  (`mount(root, profile)` returns a function that takes it off the page), `visit-desk-workbook.mjs` writes the .xlsx, `visit-desk-file.mjs` saves to a file on the computer.
- A preset is a profile (`power-paws.mjs`, `music-lessons.mjs`): words, plans, costs, texts, sample and art. Put a business's own words there, never in the engine. Never change a `key` or `format`; real records use them.
- Looks are CSS variables on `#visitDesk[data-business]` in `visit-desk.css`. Only windows and the bar blur what is behind them.
- `power-paws/` and `music-lessons/` at the root are **generated** installable apps, one self-contained `index.html` each. After editing the engine run `npm run build:visit-apps` (`-- --icons` redraws icons; `sync:generated` runs it too).
- Workbook formulas must work in Excel for Mac, Numbers and Google Sheets: no XLOOKUP, TEXTJOIN or ENCODEURL.
- Tests: `node --test tests/visit-desk.test.mjs tests/visit-apps.test.mjs`.
