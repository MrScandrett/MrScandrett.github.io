---
paths:
  - "src/score-engine/**"
  - "assets/js/score-*"
  - "assets/css/score-engine.css"
  - "data/score-library.json"
  - "data/recording-library.json"
  - "data/composer-workspaces.json"
  - "scripts/score-import/**"
  - "scripts/scan-transcribe/**"
  - "scripts/**/audit-engraving*"
  - "lessons/music/pioneers/**"
  - "tests/**/score-*"
  - "tests/**/composer-*"
---

# Composer scores

## Composer scores are complete and guided

Scores on the music lessons (`<figure data-score>`, `assets/js/score-engine.js`, data in
`data/score-library.json`) are whole pieces students can dissect bar by bar, at the same level as the Fake
Book: song map with named `sections`, Shift-click loop ranges, a measure-by-measure `guide` that follows
playback, and a `source.full` link to the complete printed score. Don't add chunked excerpts. Import new
pieces from LilyPond sources with `scripts/score-import/` (LilyPond reads the source; the result is checked
note by note against its MIDI). A genuine excerpt must say so: `excerpt: { label, of }`.
`npm run check:scores` enforces all of this for `lessons/music/`; engine tests:
`node --test tests/score-engine-whole-pieces.test.mjs`.

Playback mix: `src/score-engine/mix.mjs` (pure) gives each staff a seat (divided orchestral seating),
a family balance and EQ; `playback.mjs` builds the strips and the master bus (hall send, glue
compressor, limiter). Its numbers came from rendering ensemble scores stem by stem and measuring how
much of each part is audible over the rest, so judge changes the same way, not by ear alone. A score
can nudge one staff with `mix: { db, pan }`. Tests: `node --test tests/score-mix.test.mjs`.

Transport (`playback.mjs`): a loop is queued ahead of its seam and never restarts the player, so passes stay exactly in time.
Anything drawn (cursor, lit notes, piano roll) uses `player.heardBeat()`, which allows for speaker delay; `beatAt(currentTime)` is
for scheduling only. Grace notes carry `main` and `lead` so starting or looping on a bar brings them along. Source is
`src/score-engine/`; run `npm run build:engines` after editing. `tests/score-playback-library.test.mjs` plays every score.

Ornaments and tempo: `+tr +prall +mord +turn` (also `+pprall +pmord +dprall`) are played out by `ornaments.mjs`, from the upper note for
Bach to Mozart and from the written note after that. `prall` is the plain zigzag, `mord` the one with a stroke; don't merge them.
`playList(model, separate, true)` returns the printed notes only; use it when comparing with a source. `score.tempos`
(`[{ bar, beat?, tempo, unit?, text?, to?, until? }]`) changes speed mid-piece. `clock.mjs` turns beats into seconds, tempo changes and
held fermatas included, so never compute time as `beats * 60 / qpm`: use `clockOf(model)` or `player.clock`.

Slurs and pedal (`phrasing.mjs`): `"slurs": "1:0-1:2.5 …"` beside a voice's `notes` and `"pedal": "1:0-1:3 …"` on the score, as
measure:beat pairs (measures counted from 1 in written order, beats in quarter notes). Slurs shape loudness and lift the last note; the
pedal gives piano notes a `ring`. Both are drawn. They come only from a source: `scripts/score-import/add-marks.mjs` lines the source up by
its notes and drops any mark whose ends don't match. Don't write pedal or slurs in by hand.

Dynamics and style: `score.dynamics` is one string per staff, `"1:0=p 3:0-4:0< 4:0=f 9:0-11:0cresc"` (`<` `>` hairpins, `cresc` / `dim` words; also from
`add-marks.mjs`). A piano's two staves share their marks. `interpretation.mjs` is what the page leaves open, by the composer's era (`ERAS`): rubato inside
one- to eight-bar slurs (a phrase always gives back the time it takes), a slower close, and short air between unslurred 18th-century notes. None of it
changes a note or a printed tempo mark. Students switch the timing off in Score settings (`player.setRubato(false)`, `clockOf(model, true)`).

Engraving (`engraving.mjs`): fix spacing here, never per score. `spacing.mjs` decides which voice steps aside, shared accidental columns and line breaks;
`skyline.mjs` is one outline of the ink per staff, and tuplets, slurs, fingering, dynamics, pedal and the gap between staves are each set against it, then
added to it. Anything drawn on top later asks `layout.systems[ev.sys].reach(staff, x0, x1, above)` and sizes itself by that system's own `S`: page view
(`readingLayout: 'page'`) draws a bar too long for the paper smaller on its own line. "Whole page" is the default only where staff lines come out at least 3.5px
apart, else page width. `npm run audit:engraving` counts overlaps in every score at three sizes (~20 s; `--match=`, `--show=acc/slur`, `--names`);
`-- --check` compares with `docs/engraving-baseline.json`. Tests: `node --test tests/score-engraving-spacing.test.mjs`.

Guided listening: under every score's guide, `listening-panel.mjs` shows the piece phrase by phrase and up to three ideas that keep coming back, in time
with playback. `listening.mjs` (pure) works both out from the notes, so a new score needs nothing extra. `findMotifs()` finds runs of 4 to 9 notes heard three
or more times (moved, mirrored, twice as slow or fast, one leap changed); `phrasesOf()` finds where the top line breathes and describes each phrase. Say only
what was measured: no match is not proof a phrase is new, so it says nothing. Teaching about meaning belongs in the hand-written `guide`. Highlights are drawn
behind the notes on `score:draw`; the choice is remembered in `classroomos-score-listen`. Tests: `node --test tests/score-listening.test.mjs`.

Map of the piece: `architecture-panel.mjs` draws form, keys, returning ideas and the chords of the current phrase; `architecture.mjs` (pure) works them out.
Keys and chords are best paths over beat slices, so a change has to earn its cost; an unclear chord is `null`, never a guess. The numbers were set against
the keys named in the hand-written section names and guides (`tests/score-architecture.test.mjs` holds that agreement), so rerun it after touching one. Form
names come only from printed section labels (`formOf`); how much of a section returns, and whether a theme's chords still fit a variation, is counted bar
by bar, and a fit is claimed only if it beats the same test on the wrong bars. A variation that is its own score names its theme with `"variationOf": "<score id>"`.

Listening by part: `parts-panel.mjs` lets students hear the melody, bass, accompaniment, an orchestral section or one voice on its own, in front, or left out to play
along. `parts.mjs` (pure) decides what belongs to each: a named soloist or singer is the melody, else the top line; it is called "Top line" when voices imitate
each other. Where the tune is somewhere else, say so on the score: `"tune": [{ "at": "76:0-84:0", "staff": 1, "voice"?: 0 }]` (written like slurs; staff `-1` = no
tune yet; `[]` = on top throughout). In `playback.mjs` each layer of a staff has its own gain (`setParts`, `setFocus`), so a choice takes effect on notes already
sounding; anything that draws notes asks `player.levelOf(note)`. Choosing a part clears the staff checkboxes and the other way round. Tests: `node --test tests/score-parts.test.mjs`.

Grade levels: `levels-panel.mjs` puts K–2 / 3–5 / 6–8 / 9–12 over every guided score, remembered site-wide in `classroomos-score-level` (9–12 is the default and shows
everything). `data-score-level` on the figure hides what is too advanced; nothing is removed. K–2 gets the shape of the tune, beat lamps and clapping; 3–5 letter names,
colors and a one-staff simple version; 6–8 one bar up close. `levels.mjs` (pure) also writes "Check your listening": `questionsFor(model, found, level)` makes every
question a score can answer, `roundOf(all, seed)` picks five. A new question kind is an `add(...)` there; ask only when the answer was measured *and* every wrong choice is
certainly wrong, and leave unclear passages out. `followTune()` picks the line to follow: the melody where `parts.mjs` is sure of it, else the top line, and the wording says
which. Leaving 3–5 puts the reader's own name and color settings back. Tests: `node --test tests/score-levels.test.mjs`.

Practice coach: `practice.mjs` (pure) finds the bars that ask most (speed over six notes, jumps, notes outside the key, cross rhythm), plans the speed steps (`createRun`)
and says when a held passage is due again; `practice-panel.mjs` lists them under the score and runs one from a strip over the notes, so it also works in full screen. Say
what was counted, never that a passage *is* hard. Only the player's "That was clean" saves a checkpoint; speeding up by itself never does. Held passages live in
`classroomos-score-practice`, by bar numbers from 0; measures marked in the ✎ Practice window are listed too. The count-in and click are scheduled in `playback.mjs` on the
audio clock (`count()`, `pulses`, `player.breath` for a count before every pass, `player.onSeam` to change speed exactly at a seam); `pulse.mjs` says what the beat is.
A count is a whole bar (two in short meters) plus the beats before a pickup. Tests: `node --test tests/score-practice.test.mjs`.

Compare performances: a score with `recordings` lets students switch between the computer and a real performer at the same bar, with the notes following either, and see
the speed of both. `performances.mjs` (pure) turns saved bar times into places, pace and facts; `performances-panel.mjs` plays the file, fetched only on Play. Add one with
`scripts/score-import/align-recording.mjs <score> <track> <audio file> --by "Name"`: the track must already be in `data/recording-library.json` (so its license was checked on
the composer page), it finds which repeats were played and whether the recording stops at a section's end, refuses a poor match (judged by how many bars stay `unsure`: right pairs had at most 10%, wrong ones 28% or more) and saves only bar times. Add `--until <second>` when the file runs on into another piece. `check:scores` fails if credit or source drift apart. Claim timing only,
over a few bars at a time; a bar the three passes disagree on is `unsure` and never used. Wikimedia refuses unidentified scripts, so don't fetch from it in a loop.
Tests: `node --test tests/score-performances.test.mjs`.

Checking every selection: `npm run audit:composers -- --sweep=parts|sizes|looks|play` opens the real composer pages and expects **no faults**, so there is no baseline.
`parts` is every selection in all nine instrument versions, `sizes` 320px to 4K with the panels open, `looks` every theme and skin (contrast and layout), `play` that each one plays,
moves and stops. Run one sweep at a time, and only what you touched while working (`--match=<composer or piece>`; a full sweep takes 2 to 17 minutes); `--browser=webkit` is Safari's engine. A "stopped" fault on
a busy computer is usually the computer: run that piece again alone. A staff or voice that rests throughout can't be picked in the workspace, and every single-line part is moved by octaves
into its instrument's written range (`tests/composer-every-part.test.mjs`). An arrangement that replaces the staves must drop `tune`, which names staves by number.

## Sheet music that exists only as a scan

When a public-domain piece has no LilyPond/MusicXML source (early jazz and ragtime: Morton isn't on
Mutopia), follow `scripts/scan-transcribe/README.md`: `fetch-imslp.mjs` downloads the IMSLP PDF,
`omr.sh` runs Audiveris for a MusicXML draft (pitches mostly right; fix durations, 8va and key
changes), and `zoom.py` checks each bar against the scan. Don't read noteheads by eye from scratch;
it's far slower. Jazz standards go to `data/fake-book.json` as lead sheets.
`scripts/scan-transcribe/morton-notes.md` documents the four completed Morton lead sheets.
