---
paths:
  - "assets/js/lessons/instrument-*"
  - "assets/js/lessons/jam-*"
  - "assets/js/lessons/piano-voices.js"
  - "assets/js/lessons/drum*"
  - "assets/js/lessons/groove-*"
  - "assets/js/rhythm-engine.js"
  - "assets/js/drum-*"
  - "lessons/music/instruments/**"
  - "assets/js/lessons/guitar-*"
  - "tests/guitar-*.test.mjs"
  - "tests/instrument-jam.test.mjs"
  - "tests/rhythm-engine.test.mjs"
  - "tests/drum-workspace.test.mjs"
  - "tests/groove-*.test.mjs"
  - "tests/drum-techniques.test.mjs"
  - "tests/instrument-worksheet.test.mjs"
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

## Guitar: printable guides

`#guides` in the guitar lesson is a shelf of ready-made one-page guides. `guitar-guides-core.js` (pure) has the drawing helpers
(`tab()`, `neck()`, `box()`, `hand()`), shared CSS and `add()`, which files a guide under its `GROUPS` heading and numbers it; `guitar-guides-basics.js` holds First steps, `guitar-guides-chords.js` the chord sheets, `guitar-guides-scales.js` the scale and fretboard sheets, `guitar-guides-techniques.js` the technique sheets, and `guitar-guides-practice.js` the practice sheets.
`guitar-guides.js` lists, previews and prints them through `worksheet-kit.js`, and `#guide-<id>` opens one. The build-your-own sheet stays `#worksheet`.

- Draw chords with `GuitarTheory.chordBoxSVG()` from `getChordShape()`, never a hand-typed shape, and work out words about a shape from the shape too.
  A new open chord needs its fingers in `FINGERS`; without them `computeFingering()` guesses, often a flattened finger. Moved E and A shapes take theirs from `MOVABLE_FINGERS`.
- One letter page each, readable with **Black ink only** on: colour is never the only signal. The page clips what doesn't fit, so print it and look above the footer.
- Tab examples are data, `[string 1-6, fret]`: get note names from `noteName()`, and add a test for anything the words claim about them.
- **Techniques** (`#techniques`, `guitar-techniques.js`): each definition, tab picture and sound is one entry in `TECHNIQUES` in `guitar-guides-techniques.js`, used by the sheet and the screen.
  A hammer-on, bend or slide is one plucked note moved with `voice.glide()` (`GuitarAudio.pluck`'s `onVoice`), never a second pluck. `tests/browser/guitar-techniques.test.mjs` records the page and measures the pitch.
- **Print all** puts every guide in one document: `scopeCss()` holds each guide's styles to its own page with `:where()`, so keep guide CSS to plain rules (no `@media`, no nesting).
- `PRINTS` in `guitar-path.js` lists the guides offered at the end of each step and tool. A new guide needs a place there; a test checks.
- The lesson's own printout leaves out the tools and the sound cards (`guitar-path.css`).
- `data-station-plain` on a station drops the picture strip and the Add to worksheet button.
- Tests: `node --test tests/guitar-guides.test.mjs tests/guitar-lesson.test.mjs`.

## Drums: one workspace, one state

The Drums lesson's workspace has four rooms (Learn, Practice, Compose, Studio) and one settings sidebar, a sheet on phones.
`assets/js/lessons/drum-workspace-core.js` (pure) holds the defaults, presets, resets, saved beats and history; `drum-workspace.js` draws them.

- Everything the beat builder and sidebar can change is one plain object. `BEAT` keys (meter, tempo, swing, hits) belong to the beat and are saved with it;
  the rest are settings. Presets and **Reset settings** touch settings only, **Clear the beat** only the hits.
- A new setting needs a default, a name in `NAMES` and one `data-dw-set` control in `#drSettings` (a test counts them); undo, reset and autosave follow.
- The builder in `drums.js` gives `get()`, `put(changes)` and `onChange(label)`. `put()` never stops playback unless the meter changes.
- The kit is shared with Music Lab (`classroomos.drumStudio.v1`), so the last choice made in either place wins. `DrumStudio` with `compact` is the sidebar's version.
- A homework link (`#g1=`) loads over the student's own beat as one undo step.
- **Worksheet** (`#worksheet`, `instrument-worksheet.js`) is the one place to make a drum printout. Every player's "+ Add to worksheet" and the builder's go there (`drill` = a lesson pattern
  by set and number, `beat` = a built beat as its homework-link code, `technique` = one of the twelve techniques, whose
  notation is in `drum-techniques-data.js` and drawings in `drum-technique-art.js`; `printOnly()` prints one by itself). Don't add another practice list or print sheet. The Homework sheet stays separate: it keeps one sheet per student.
- **Rhythm engine** (`assets/js/rhythm-engine.js`, `RhythmEngine`, pure): the one place that knows where a hit falls. 5040 ticks to a quarter, so 3, 5, 6, 7 and 8 parts
  are whole numbers. A pattern is `{ meter, splits, tracks, swing, swingStrength, swingUnit, feel }`: `splits` is `{ hands: [4, 3, …], feet: […] }`, parts per beat, kept only
  where it isn't sixteenths, and a track string has one character per part (`kick` and `pedal`, the hi-hat foot, follow `feet`, everything else `hands`). Never turn a string index into time by hand:
  `layout()` gives the cells, `events()` what is played, `between()` what falls in a stretch of time, `setHit` / `setSplit` / `setMeter` / `regrid` the edits.
- Three times are kept apart: written (`t`, what the staff draws), heard (`at`, with swing) and feel (`nudge()`, a few ms). Swing and feel never change the notation. Swing 100 is
  2 to 1 and 150 is 3 to 1; it moves only straight beats, never tuplets or /8 meters.
- `toNotes(pattern)` is for other tools: Music Lab opens `music-lab.html#g1=…`, the same code homework links use, through it. The Fake Book's drums aren't on the engine yet.
- Links made before splits existed must keep opening the same; `encodeGroove` / `decodeGroove` in groove-sheet-core.js add `split`, `swing` and `feel` only when they are needed.
  The `pedal` lane came later than the code, so it travels beside it as `foot=`; never add it to `LANES`.
- What is written around the notes is optional and survives onto the homework sheet (`cleanMarks()`): `sticking` (hands), `footing` (two bass-drum pedals), `grace` + `graceStick`,
  `buzz`, `dynamics` (`"0=p 0.6-3< 3=f"`, in beats from 0; it changes loudness, never time) and `notes` (`"4. 8 r2"`, for held notes and rests). `notes` is drawn only while it still matches the
  snare track, so an edited bar falls back to plain spelling. Links don't carry these.
- **One groove, many ways** (`#groove-families`, in Beats): printable pages that also play. `groove-families-data.js` has 8 famous grooves × 8 versions, `drum-drills-data.js` 27 exercise
  pages × 12, numbered straight through (add pages at the end and put them on a shelf in `GROUPS`), and `drum-rudiments-data.js` the 40 standard rudiments; `groove-families.js` draws and prints all three. A page's `keep` is its "Stays the same" as data, and the tests hold every bar to it. Name a recording in
  `from` only when the credit is certain. Exercises are our own: never copy a method book's. Every page must print on one sheet (`fitStaves()` narrows tall staves), so print all of them after a change.
- Tests: `node --test tests/groove-families.test.mjs tests/rhythm-engine.test.mjs tests/drum-workspace.test.mjs tests/groove-sheet.test.mjs`, and `tests/browser/drum-workspace.test.mjs` for the real page
  (it also measures when each note is played).
