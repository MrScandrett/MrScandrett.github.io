---
paths:
  - "src/harmony/**"
  - "src/harmony-deck/**"
  - "assets/js/harmony-deck.js"
  - "assets/js/lessons/harmony*.js"
  - "lessons/music/theory/chords-and-extended-harmony.html"
  - "tests/harmony-*"
  - "tests/pages/chord-*"
---

# Chords & Extended Harmony

## Chords & Extended Harmony: one harmony engine

`src/harmony/` is the lesson `chords-and-extended-harmony.html` and the harmony behind `HarmonyDeck` (the instrument drawings on all seven instrument lessons).
What is built and what is planned: `docs/harmony-lab-roadmap.md`. After editing, run `npm run build:engines` (writes `assets/js/lessons/harmony.js` and
`assets/js/harmony-deck.js`; never edit those).

- `theory.mjs` (pure) is the only place that reads, spells, names or analyses a chord there. It stands on `src/fake-book/chords.mjs`, so the lesson and the Fake Book
  can't disagree. Don't add a chord table to a page: add a `CATALOG` entry (with its `level`) and its textbook formula in the test.
- A chord is `{ root, q, bass }`: its name. `tones()` is the full formula, `voicings.mjs` is what a player does with it (order, spacing, hands, what is left out and why).
  Never draw or play one as if it were the other.
- Roman numerals count from the chosen scale's own steps (natural minor: VI, not ♭VI); Nashville numbers always from the major scale on the same home note.
- **Chord reference** (`#reference`): `reference.mjs` (pure) has what each `CATALOG` type is, how it sounds and where it is used. A new entry needs all three (a test fails without them). Write
  examples for a C root in `{braces}`; they move with the root. A claim like "`{D}` major over `{C7}`" is checked against the chord's formula.
- **Two chords at once** (`#stacked`): `stacked.mjs` (pure) names a triad over a chord or a bass note, and builds chords in 4ths. It gives a single name only when the library has exactly those notes.
- `progression.mjs` (pure): any chord, 1 to 8 beats, major or minor. Every edit returns a new object, which is all undo needs. Saved in `classroomos:chord-playground:v1`;
  `load()` must keep reading the old lists of scale degrees.
- `sound.mjs` is the page's one player (`HarmonyDeck.sound`): starting anything stops the rest. The studio places chords on the audio clock ahead of time.
- Levels: `data-ch-min="2"` to `"4"` on a part of the page hides it below that level (Beginner 1 to Expert 4, `classroomos:harmony-level:v1`). A link into a hidden part turns
  the level up. New visitors start at Intermediate, so audit the page at Expert too.
- Tests: `node --test tests/harmony-engine.test.mjs tests/harmony-map.test.mjs`; with `serve-local.js` running, `node tests/pages/harmony-studio.mjs`, `tests/pages/harmony-reference.mjs`,
  `tests/pages/chord-progressions.mjs` and `tests/pages/chord-progression-diagrams.mjs`.
