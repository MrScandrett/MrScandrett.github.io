---
paths:
  - "src/fake-book/**"
  - "assets/js/lessons/fake-book*"
  - "assets/css/lessons/fake-book.css"
  - "data/fake-book.json"
  - "tests/**/fake-book*"
  - "docs/fake-book-*"
  - "scripts/**/*fake-book*"
  - "scripts/**/*lead-sheet*"
---

# Fake Book

## Fake Book: "Listen to me play" + MIDI export

Two features modelled on what browser notation editors (e.g. MuseEncore) offer. They are original code:
MuseEncore is GPL-3.0, so copy ideas, never its source.

- `assets/js/lessons/fake-book-pitch.js` (pure; `node --test tests/fake-book-playalong.test.mjs`): `detect()`
  is the McLeod NSDF pitch detector, `createScorer()` grades notes on the AudioContext clock, and
  `createListener()` is the mic (analysis only, never routed to the speakers; nothing is recorded or sent).
  In `fake-book.js` the hook is in `fire()`'s `mel` case: in **Band only / Trade fours** the band skips the
  student's notes, and that same branch now calls `scorer.expect(...)`. Note heads get `fb-grade-hit|near|miss`.
  Grading is octave-forgiving on purpose (mixed voices and transposing instruments), skips the first
  ~180 ms of each note, and shifts windows by `ctx.outputLatency`. Echo cancellation is on and noise
  suppression/auto-gain off (they smear pitch). On iOS the audio session switches to `play-and-record`
  while listening (`ensureAudio` respects `listening`).
- `assets/js/lessons/fake-book-export.js`: `fromQueue()` + `buildMidi()` write a type-1 .mid. `exportMidi()`
  in `fake-book.js` runs the real scheduler (`appendChorus(0)` into a throwaway `P`, mode forced to `all`)
  so the file is what you heard: style, swing (`sw` is passed as `warp`), tempo, key, bass, drums, chord
  names as markers. Anything new the scheduler queues is exported by adding a `kind` case to `fromQueue()`.
- Not done yet: MusicXML export, mic-to-notation entry, and a small optional soundfont.

## Fake Book: settings, undo and presets

`src/fake-book/settings.mjs` (pure) holds every default (`DEFAULTS`) and all the rules; `recovery-panel.mjs` draws the Start tab, the undo buttons and Ctrl+Z.

- **Undo needs no hook.** `save()` compares the settings with last time and records what moved, so a new control is undoable as soon as it is in `DEFAULTS` and
  calls `save()` or `refresh()`. Give it a name in `NAMES` (a test fails otherwise). If the page itself changes a setting, call `settingsHistory.absorb(key)`.
- Say what a new setting is: `WORK` (made by the student: edits, fingerings, shapes), `TUNE` (only means something on its tune) or, by default, a control. Resets never
  touch `WORK`, except Restore original arrangement, which takes back this tune's chord and note edits. A restore point only adds work back, never deletes it.
- Presets are plain settings in `PRESETS`; each one sets every key in `PRESET_KEYS`, so switching leaves nothing behind. Change settings from code through `putSettings(next)`.
- `fromOriginal()` says how the tune differs from the way it came (key, chords, style; not tempo or view alone). It drives the strip above the music, the number on each tab and the
  before → after list on Start, each line with its own **Put back**. **Reset this tab** covers only the settings `tabOf(key)` puts there. `valueName()` turns a value into words.
- Tests: `node --test tests/fake-book-settings.test.mjs`. After editing `src/`, run `npm run build:engines`.

**Finding settings.** `src/fake-book/settings-guide.mjs` (pure) lists every control in Settings and the useful ones above the music: its tab, its name, one plain
sentence and the words someone might type. `guide-panel.mjs` draws settings search, the three levels, the row of jumps and Explain from it. What was wrong before and why it is laid out this way: `docs/fake-book-ux-audit.md`.

- Tabs are what a musician wants to do (`TABS`: Start, My part, Reading, Practice, Arrange, Band, Explore). Put a control where its goal is, once: a second copy needs a reason. `MOVED` in fake-book-layout.js maps old saved tabs.
- A new control needs an entry there; `tests/fake-book-guide.test.mjs` fails until it has one. Give it `needs` if it only shows for some tunes or instruments.
- `ESSENTIAL` and `INTERMEDIATE` list ids; anything else is Advanced. A level changes what is on view, **never the music**, and always shows a setting the student has changed. It marks
  what is away with `data-view-hidden`, never `hidden` (the page uses that itself). Someone with nothing saved starts in Essentials with Explain on (`fakebook:guide:v1`).
- Each `.fb-panel > h2` in a tab gets a jump by itself; a smaller part gets one with `data-jump` (or `data-jump="Short name"`) and an id. That keeps long tabs one press deep.
- A tall panel turns pages; a short one (phone, enlarged text, zoomed browser) scrolls. Style on `#fakebook.fb-scrolls` for that, and `fb-stacked` only for where the panel sits.
- `npm run audit:fake-book-settings -- --check` (dev server running, about a minute; `--only=phone,desk` for part) fails if a setting takes more than 4 presses, the original more than 2, or anything is cut off, even at 200% text.

## Fake Book: chord accuracy

`src/fake-book/chords.mjs` (pure) is the one place that reads, spells and names chords; everything drawn or played asks it.

- `plainQuality()` turns every way of typing a chord (`CMaj7`, `C7-9`, `Cø11`) into one key. Never change the key of something already accepted: saved
  shapes depend on it. `formatDisplayQuality()` prints a name that must read back as the same chord.
- Name a tone by its degree, never by counting semitones: the same black key is ♭3, ♯9 or 𝄫7 depending on the chord. Use `toneInfo(q, semitones)`,
  `chordRecipe(c)` and `chordPitch(c, midi)`; `respell()` alone is only for notes that belong to no chord.
- A root changed for easy reading (E𝄫7 → D7, by `plainRoot()`) keeps its strict spelling in `was`, so Roman numerals are the same in every key.
- Saved guitar and piano shapes are looked up with `savedName()`, which still finds one saved under an older name for the same chord.
- `tests/fake-book-chord-accuracy.test.mjs` holds a textbook table that shares no code with the parser. Add a new quality there first.

## Fake Book: voice leading

`voiceChords()` in `src/fake-book/voicing.mjs` (pure) plans the connected piano styles (`LED`: smooth, common, shellSmooth, open) as one route through the
whole tune, including the way back to the first chord. `COST` holds what it weighs, in half steps of movement: unresolved tendency tones, a half step on
top, sitting above or rubbing against the melody, and the seam between choruses.

- Pass `{ melody, fixed }`: the tune's events in concert pitch, and any shape the student picked, which stays while its neighbours lead into it. In the page
  always go through `planVoicings()`; never overwrite `view.voicings[i]` afterwards.
- These styles fit one hand: past five notes, `forOneHand()` drops the plain 5th, then the plain 9th, then the root, never a 3rd, 7th or altered tone.
- The G3 floor keeps chords clear of every bass note. Tunes that sit low are therefore sometimes under the chords; that part can't be tuned away.
- Judge a change to `COST` by the library-wide limits in `tests/fake-book-voice-leading.test.mjs`, not by one tune.
- The Chord explorer's "How it moves to…" row is `describeMoves()`, from `voiceMoves()` and `tendencies()`, for piano and guitar.

## Fake Book: reharmonization

**Reharmonize the tune** (Arrange tab: Off, Gentle, Colorful, Bold) gives the whole tune new chords. `src/fake-book/reharm-plan.mjs` (pure) does the thinking, `reharm-panel.mjs` lists
the changed bars, and `harmony-fit.mjs` holds the melody check it shares with the older harmony toggles in `reharm.mjs`.

- `candidates()` is the only list of ideas. A new one is an `add()` or `link()` there, a name in `KIND`, a sentence in `whyChange()` and a hand-written case in the test.
- An idea that leads somewhere carries an `aim`, and is used only when that chord really follows. `LEVELS` says how deep each level goes and the most bars it may change (`share`).
- `planReharm()` picks one route through the whole tune and is cached per tune. The student's own bars never change it: `settle()` drops the plan there and takes back only a chord that was
  aimed at one. So "Keep the original here" is an ordinary chord edit, and Undo works.
- The toggles run after the plan, on whatever chords it chose. Pass `view.around` (the student's bars and a written bass line) to every `harmonize()` call, or the cards disagree with the sheet.
- `suggest()` gives the same ideas for one chord, in the bar window and under a chord diagram.
- Judge a change by the library-wide limits in `tests/fake-book-reharmonize.test.mjs`, not by one tune.

## Fake Book: piano arrangements

`VOICING` groups the piano styles. `src/fake-book/piano-styles.mjs` (pure) picks the notes of rootless and stacked-4th chords; `voicing.mjs` places and leads them
(`LED`). `src/fake-book/piano-arrange.mjs` (pure) writes whole parts for two hands: block chords, two-hand ballad and stride (`SOLO`, with Melody on top).

- `colors()` alone decides on a note the symbol doesn't name: it must suit the chord, belong to the key, and not rub against a held melody note. Triads keep their root.
- `arrangePiano()` returns `byNote` (drawn on the tune's stem), `inner` (its own right-hand rhythm, drawn as `view.voice2`), `left` (drawn as `view.bass`) and `attacks`
  (what plays). Playback, the live keyboard and hands-apart practice all read `attacks`, so sheet and sound can't disagree. `view.scoreBass` is the score's own bass line.
- **Bill Evans** (`evans`) is a trio part: rootless left hand, and a triad over the 3rd and 7th where a dominant leads home. It isn't `solo`, so the band's bass plays the roots.
- A `solo` part is its own bass, so the band's bass rests. Block chords double the tune, so that hand rests when the student plays the tune.
- Each hand stays within an octave, the hands never cross, and nothing goes above the tune in its own hand. The tests check this on every tune, with a limit on chords
  missing a 3rd or 7th. They also read the .mid export's queue, which is the player's own schedule.
- Written hands use `handPitch()`, which prefers a plain key to a double flat; the Chord explorer keeps strict names.

## Fake Book: guitar arrangements

Four pure modules. `guitar-hand.mjs` is the hand: `holdGrip(frets)` gives the fingers and barres for a shape, or `null` when four fingers can't hold it (reach is measured
in mm, so a stretch is easier up the neck); `changeCost()` prices a move and `spareFinger()` says which finger is free over a held grip. `guitar-grips.mjs` lists the shapes for each
style and `planGrips()` picks one per chord as a route through the whole tune. `guitar-solo.mjs` writes the tab style **Solo guitar**: a grip under the tune at each chord and downbeat, the
tune played over it with free fingers.

- Never draw a shape that `holdGrip()` refuses. Anything that adds a note to a grip must check again. CAGED, Drop 2 and Drop 3 shapes are shown as they are: no added bass note.
- Diagram grips are low to high, sounding pitch, `null` for a muted string. The tab uses `[string, fret]` pairs with string 1 the high E and *written* pitch, an octave higher.
- A planned grip keeps its fingers (`fingers`) and how long it rings (`hold`) only if the tab router left it alone; octave, pin and limit choices still win.
- `view.guitarLine` is what the tab sounds like. **Play uses this tab** (`tabSound`) queues it as `guitar: true` events, and the band leaves out what the guitar covers (`OWN_CHORDS`, `OWN_BASS`).
  The .mid export doesn't go through `chordAttacks()`, so it can look right while playback is silent; test both.
- `guitar-greats.mjs` writes the tab styles named after players: `wes`, `wesOctaves`, `wesArc` and `evans` (Bill Evans's piano chords on guitar). It runs on any tune: `jazzChords()` first
  turns the chart's triads into four-note chords that fit the key (`enrich()` in piano-styles.mjs). Every event names its `idea`; `IDEAS` holds the sentence for it, and `ideasIn()` fills the
  "ideas in this tab" list, so claim only what the tab really plays. To add a player: a name in `GREATS`, a tip in `styleTips`, a name in `PLAN_NAMES`, an option in the page and limits in the test.
  They leave the roots out, so the band's bass keeps playing. These are techniques, not transcriptions; the page says so.
- Tests: `node --test tests/fake-book-guitar-arrange.test.mjs` (method-book fingerings, every library chord in every style, every solo arrangement) and
  `tests/fake-book-guitar-greats.test.mjs` (textbook shapes, every tune in every player's style).

## Fake Book: instrument arrangements

Three pure modules, used when **I play** names an instrument and the sheet is written for it (`myInstrument()`). All pitches in them are *written* pitches.

- `instruments.mjs`: ranges at three levels (`start`, `easy`, `full`, the **Notes I know** setting), friendly keys, `fitPhrases()` and `easiestKey()`. A tune that doesn't fit has parts
  moved by an octave, changing at rests and long notes where it can (a lone low note may move by itself), and the page says how many moved. The concert and written lines move together; "Play as written" is never touched.
- `fingerings.mjs`: `CHARTS` for recorder, flute, clarinet, trumpet, horn, trombone, cello and bass guitar. The saxophone keeps `fake-book-sax.js`. They share one row under the notes (`saxFingers`, now called
  Fingerings). Charts with `plan` (slide, cello, bass) choose a route through the whole tune. Every note in an instrument's full range needs a fingering.
- `articulation.mjs`: slurs, short notes, bow directions and breaths. They are suggestions and must be labelled so. They change how long a note sounds (`len` on `mel` events, which the .mid export reads too),
  never its pitch, its start or what the mic grades.
- A student's picked fingering is saved per chart (`fingerKey()`); saxophone picks keep their old key.
- Tests: `node --test tests/fake-book-instruments.test.mjs` (method-book fingerings, every library tune on every instrument at every level).

## Fake Book: the band together

Three modules make the band play as one group. `playBand()` in `src/fake-book/ensemble-lineup.mjs` (pure) is the only way to get band notes: patterns, humanizing, fills, empty
chairs, room, then note lengths. `ensemble-space.mjs` (pure) keeps players out of each other's way. `ensemble-panel.mjs` draws **Who plays where** in the Band tab.

- `makeRoom()` picks one route over every chord hit. The band may play the diagram's shape, that shape an octave away, or fewer of its notes, never a new note, so sheet and sound agree.
  A chord keeps its 3rd unless the tune is on it. `CROWD` holds what it weighs; judge a change by the library-wide limits in the test, not by one tune.
- A dropped note says why (`room.left`: `over`, `rub`, `same`, `low`, `steady`). The panel shows only those reasons, so give a new one a true sentence in `REASON`.
- `sitOut` lists empty chairs. The others cover (`cover` on the event: left-hand roots for the bass, the bass adds 3rds for the chords) unless `mine` says the student has that part.
- **Piano and guitar** (`compTone: 'both'`) splits the job: one keeps time, the other plays less. Never let both play the full pattern.
- The band's bass goes no higher than E3 and the chords start at G3. `lowerBass()` drops whole bars when the tune itself is low.
- With Responsive band off, everyone plays the plain pattern and nobody makes room or covers.
- Changing the band while it plays goes through `bandChanged()`, which swaps only band notes not yet scheduled. Never restart the tune for it.
- Tests: `node --test tests/fake-book-band.test.mjs` (every tune in four piano styles; every style, meter and line-up).

## Fake Book: engraving

`src/fake-book/engrave.mjs` (pure) makes the spacing decisions and `renderSheet()` in `index.mjs` draws them. Fix spacing there, never for one tune.

- A bar is `cols` (one for every moment something starts, on any staff or in the chord row) plus `spans`. A word or chord name is a span, so a long one opens its bar and never slides off
  its note. Anything new above or below the staff gets room the same way.
- `setLine()` gives a whole line one spacing. `breakLines()` weighs every way to break the tune: phrases and sections start lines, and no bar is left alone if that can be helped. Phones get two bars a line at most.
- `pulseOf(meter)` is the beat (a dotted quarter in 6/8). `decompose()` writes rhythms by it and `markBeams()` sets `pc.beam`, which every staff uses; never group beams by hand.
- Widths come from the letter tables in `engrave.mjs`. ♭ and ♯ in chord names are measured in the browser (`signFit()`), since the chord font has neither. Safari's `measureText` calls the whole width ink, so there it draws the sign and looks.
- Print uses the same drawing. `buildPrintRoot()` picks the biggest size that adds no page; `fitLabels()` is only a safety net now.
- An imported score's own engraving (**Original score**) prints through `src/fake-book/score-print.mjs`: `fake-book-arrangement.js` marks each part of the drawing with `data-system`, and a page
  gets whole systems only, never a clip. Narrow screens are engraved again at `SCORE_W` first. Tests: `node --test tests/fake-book-score-print.test.mjs`, `npm run test:browser -- fake-book-print`.
- `npm run audit:lead-sheets` draws every tune on phone, tablet, laptop, projector and paper and counts overlaps (about 80 s; `--match=`, `--views=`, `--show=head/sign`, `--shots=DIR`, and
  `--set='{"names":true}'` for other settings; `-- --check` compares with `docs/lead-sheet-baseline.json`). Tests: `node --test tests/fake-book-engraving.test.mjs`.

## Fake Book: arranging two staves for one instrument

Both modules are pure and work on an imported score's melody and bass line; `src/fake-book/index.mjs` only draws them.

- `src/fake-book/tab-arrange.mjs` (guitar): `placeBass()` moves the bass by octaves a bar at a time so it stays under the tune,
  `arrangeOnsets()` arranges each section its own way, and `checkTab()` reads the finished frets back and names every planned note that
  isn't there. Report a note that can't fit; never filter one out quietly. **Plan the arrangement** saves sections per tune in
  `opts.tabPlan`; sections with the same name share settings, and `suggestPlan()` gives phrases that return the same letter.
- `src/fake-book/violin-condense.mjs` (violin style **Melody + bass line**): bass notes fill the melody's rests or become the lower note
  of a double stop on the next string down. Notes under a held melody note, or out of reach, are listed by bar. The melody never changes.
- Tests: `node --test tests/fake-book-tab-arrange.test.mjs tests/fake-book-violin-condense.test.mjs`. After editing `src/`, run
  `npm run build:engines`.

## Fake Book: when a song is free to use

A melody or lyrics may be stored only when the song is in the U.S. public domain: on January 1 of year Y, everything published in Y − 96 or earlier.

- Go by the copyright date printed on the sheet music, not the year it was written or recorded (It Don't Mean a Thing: written 1931, sheet 1932, free in 2028). Until then it is a `chordsOnly` practice chart.
- Chart from a scan of the original printing, not a Real Book page or later arrangement, and link that scan in `source`.
- After changing `data/fake-book.json`, change its `?v=` in `fake-book.html`. Each January, update "The 95-year rule" on that page.
