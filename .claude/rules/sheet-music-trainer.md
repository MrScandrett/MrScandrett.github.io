---
paths:
  - "assets/js/lessons/trainer-*"
  - "assets/js/lessons/sheet-music-trainer.js"
  - "assets/js/lessons/*-gen.js"
  - "assets/js/lessons/bell-*"
  - "assets/js/lessons/ear-room.js"
  - "assets/js/lessons/inst-room.js"
  - "assets/js/lessons/rhythm-practice.js"
  - "assets/js/lessons/notation-practice.js"
  - "assets/js/lessons/sight-reading.js"
  - "lessons/music/theory/sheet-music-trainer.html"
  - "tests/*-gen.test.mjs"
  - "tests/trainer-curriculum.test.mjs"
  - "tests/pages/trainer-*"
---

# Sheet Music Trainer

## Sheet Music Trainer: the PreK–12 learning path

`lessons/music/theory/sheet-music-trainer.html#path` ("Your path") sits on top of the trainer's drills, rhythm room and
sight-reading. `assets/js/lessons/trainer-curriculum.mjs` is the whole curriculum (pure): each skill has a grade, one of six
strands (`STRANDS`: pitch, rhythm, aural, harmony, performance, creative), prerequisites and one `practice`.
`trainer-path.mjs` only draws it. Phases 1 (path), 2 (early childhood), 3 (rhythm), 4 (notation), 5 (ear training), 6 (sight-reading) and 7 (instruments) of a larger roadmap are built; new exercises should arrive as skills here.

- `drill(id, level, set)` practises a trainer drill with that level's `LEVELS` entry narrowed by `set` (`{ clefs: ['bass'], accProb: 0 }`);
  `rhythm(set, mode, bars)` and `sight(level)` open those rooms; `map(id)` / `self(page, task, check)` are self-checks. A `map` skill
  reuses the id and the saved rating of `music-curriculum.mjs` (the Music skill map), so rate it in either place.
- Evidence lives in the trainer's own `stb-stats-v1` (`skill:<id>`, `round:tap:<set>`, `round:sight:<level>`); the starting point is
  `classroomos:music-path:v1`. Shown = 80% over 8+ first tries, or 3 to 6 rounds. Never rename a skill id.
- Grades are starting points, never locks. Skills below the start are assumed until practice says otherwise; a weak skill sends the
  student to the prerequisite nobody has checked. Placement (`createPlacement`) sets a start per strand and never marks a skill shown.
- `?skill=<id>` opens a skill (what teachers copy). Don't reorder the rhythm `SETS` or sight-reading `levels`: skills point at them by number.
- **Rhythm room:** `rhythm-gen.js` (`window.RhythmGen`, no DOM) writes endless rhythms of 1 to 8 bars from each set's `cells`, 12 ticks to a
  quarter (sixteenths 3, triplets 4), then counts, engraves, makes dictation look-alikes and the missing note. `rhythm-practice.js` is the
  room: sound, tapping (two pads, F and J, for `poly` sets), grading. Add a rhythm by appending to `SETS`, with `need` listing what must appear.
  A finished round also counts as `round:tap:<set>:4` or `:8` when it was that long; practising one bar of it counts for nothing.
- **Notation room:** `notation-gen.js` (`window.NotationGen`, no DOM) and `notation-practice.js`. `read` sets are eight-note lines (landmarks,
  by interval, grand staff, alto, tenor, clef changes); `mark` sets are one question about an accidental, dynamic or articulation. In the
  curriculum: `line(set, pace)` and `mark(set)`. `sounding(notes, key)` is the one place the accidental rules live. A line also records
  `round:read:<set>:20` and `:30`, which count only notes that were right first time *and* fast enough. Append to `SETS`; never reorder.
- **Bell room** (PreK to Grade 1): `bell-games.js` (`window.BellGames`, no DOM) makes 16 games for children who can't read yet and
  `bell-room.js` plays them. In the curriculum: `bells(game, need)`; evidence is `round:bell:<game>`, first tries only. Four `read` games fade
  from colored bells to black notes (`aids()`). Keep words few and targets big. "Read it to me" uses on-device voices only. Append to `GAMES`; never reorder.
- **Ear room** (Grades 2 to 11): `ear-gen.js` (`window.EarGen`, no DOM or microphone) writes, plays and checks 21 exercises and `ear-room.js` runs
  them: writing tunes, rhythms and progressions down, naming chords, cadences and intervals, movable against fixed Do, and singing. In the
  curriculum: `hear(set, need)`; evidence is `round:hear:<set>`, the first check only. Tunes are steps from movable Do (minor is La-based);
  `name(piece, step, system)` gives movable, fixed or letter names. Rhythms are compared by sound, so two spellings of one silence match.
  `listenFor()` grades the first steady note, in any octave, from `fake-book-pitch.js`; never let it listen while a sound plays. Append to `SETS`; never reorder.
- **Sight-reading room:** `sight-gen.js` (`window.SightGen`, no DOM) composes and draws; `sight-reading.js` plays, listens and marks. Room levels 0 to 7 are
  the older fixed pieces; `LEVELS[0]` is level 8 (`FIRST`), saved as `round:sight:8`. A phrase is a chord plan, a rhythm that comes back, chord notes on the beat and
  steps between; `hands` is `steady`, `turns` or `canon`. Time is in quarter notes, but in 6/8 and 9/8 BPM counts dotted quarters (`quarter()`). Every level is drawn by
  `svg()`, the older ones through `finish()`. Wait mode records notes found first try, not whole clean passes. Append to `LEVELS`; never reorder.
- **Instrument room:** `inst-gen.js` (`window.InstrumentGen`, no DOM) and `inst-room.js`: read a line and answer on piano keys, a guitar / ukulele / violin neck,
  saxophone keys, a drum kit or word buttons, plus one-question sets (chord diagrams, transposing). Pitches are written pitch; `sound` is what is heard. In the
  curriculum: `play(set, need)`; evidence is `round:inst:<set>`. Strings are listed thinnest first, as tab prints them. Append to `SETS`; never reorder.
- **Instrument pathways:** `TRACKS` in the curriculum. A skill with a `track` joins the path only when the learner picks that instrument (`instrument` in the saved plan),
  and is never assumed known from a school grade. A track may need main-path skills, never another track's; the test also requires every room set to be on a track.
- Tests: `node --test tests/inst-gen.test.mjs tests/sight-gen.test.mjs tests/ear-gen.test.mjs tests/bell-games.test.mjs tests/trainer-curriculum.test.mjs tests/rhythm-gen.test.mjs tests/notation-gen.test.mjs`, `node tests/pages/trainer-interactions.cjs`.
