---
paths:
  - "assets/js/lessons/instrument-*"
  - "assets/js/lessons/jam-*"
  - "assets/js/lessons/piano-voices.js"
  - "assets/js/lessons/drum*"
  - "assets/js/lessons/groove-sheet*"
  - "assets/js/rhythm-engine.js"
  - "assets/js/drum-*"
  - "lessons/music/instruments/**"
  - "tests/instrument-jam.test.mjs"
  - "tests/rhythm-engine.test.mjs"
  - "tests/drum-workspace.test.mjs"
---

# Instrument lessons and drums

## Instrument lessons open with a sandbox

The guitar, ukulele, violin, drums, saxophone and kalimba lessons start with `<div data-jam="guitar"></div>` as the first
thing in `<main>` (`assets/js/lessons/instrument-jam.js` + `instrument-jam.css`): a touch instrument with letter keys, sounds,
a beat and a four-bar loop. The piano's version is its First sound keyboard (`instrument-first-sound.js`, `piano-voices.js`).

- `jam-kits.js` (pure) says what each one plays: `surface`, tunings, keys, scales, beats and `sounds`. `instrument-voices.js`
  turns a sound recipe into notes through AudioKit. Every sound needs an `about` line on how the instrument makes its sound.
- `jam-scenes.js` paints the instrument on one canvas under the buttons and moves it only while something sounds. `neck()` is
  the shared fret geometry (true 2^(-n/12) spacing), so a drawn fret and a touched fret agree. Text over the picture needs
  its own background chip, or contrast-guard.js will recolour it. `jam-sound.js` has the rooms, finger and breath noises, kalimba wah.
- A sound can be a different instrument: kit fields on the sound (`tuning`, `range`, `pads`, `art`…) win through `setup()`.
  Labels always name the pitch heard, so never use `semis` to fake another size. Sax fingerings come from `saxophone-fingerings.js`.
- Match a new sound's `gain` to its neighbours by rendering it in an `OfflineAudioContext`, not by ear alone.
- Letter keys only play while the board is on screen and focus isn't in a field or another tool.
- Tests: `node --test tests/instrument-jam.test.mjs tests/piano-voices.test.mjs`, and `tests/browser/instrument-jam.test.mjs`.

## Drums: one workspace, one state

The Drums lesson's workspace has four rooms (Learn, Practice, Compose, Studio) and one settings sidebar, a sheet on phones.
`assets/js/lessons/drum-workspace-core.js` (pure) holds the defaults, presets, resets, saved beats and history; `drum-workspace.js` draws them.

- Everything the beat builder and sidebar can change is one plain object. `BEAT` keys (meter, tempo, swing, hits) belong to the beat and are saved with it;
  the rest are settings. Presets and **Reset settings** touch settings only, **Clear the beat** only the hits.
- A new setting needs a default, a name in `NAMES` and one `data-dw-set` control in `#drSettings` (a test counts them); undo, reset and autosave follow.
- The builder in `drums.js` gives `get()`, `put(changes)` and `onChange(label)`. `put()` never stops playback unless the meter changes.
- The kit is shared with Music Lab (`classroomos.drumStudio.v1`), so the last choice made in either place wins. `DrumStudio` with `compact` is the sidebar's version.
- A homework link (`#g1=`) loads over the student's own beat as one undo step.
- **Rhythm engine** (`assets/js/rhythm-engine.js`, `RhythmEngine`, pure): the one place that knows where a hit falls. 5040 ticks to a quarter, so 3, 5, 6, 7 and 8 parts
  are whole numbers. A pattern is `{ meter, splits, tracks, swing, swingStrength, swingUnit, feel }`: `splits` is `{ hands: [4, 3, …], feet: […] }`, parts per beat, kept only
  where it isn't sixteenths, and a track string has one character per part (the kick follows `feet`, everything else `hands`). Never turn a string index into time by hand:
  `layout()` gives the cells, `events()` what is played, `between()` what falls in a stretch of time, `setHit` / `setSplit` / `setMeter` / `regrid` the edits.
- Three times are kept apart: written (`t`, what the staff draws), heard (`at`, with swing) and feel (`nudge()`, a few ms). Swing and feel never change the notation. Swing 100 is
  2 to 1 and 150 is 3 to 1; it moves only straight beats, never tuplets or /8 meters.
- `toNotes(pattern)` is for other tools: Music Lab opens `music-lab.html#g1=…`, the same code homework links use, through it. The Fake Book's drums aren't on the engine yet.
- Links made before splits existed must keep opening the same; `encodeGroove` / `decodeGroove` in groove-sheet-core.js add `split`, `swing` and `feel` only when they are needed.
- Tests: `node --test tests/rhythm-engine.test.mjs tests/drum-workspace.test.mjs tests/groove-sheet.test.mjs`, and `tests/browser/drum-workspace.test.mjs` for the real page
  (it also measures when each note is played).
