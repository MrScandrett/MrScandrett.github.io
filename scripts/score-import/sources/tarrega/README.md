# Tárrega solo guitar imports

Original, unmodified Mutopia LilyPond and reference MIDI files are archived here.
The complete source PDFs are in `assets/scores/tarrega/`.

- Adelita: Mutopia 808, Stewart Holmes, CC BY-SA 2.5.
  https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=808
- Capricho árabe: Mutopia 1951, Glen Larsen, CC BY-SA 4.0.
  https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1951

Conversion: copy each `.ly` to a temporary directory, run `convert-ly -e`, then
`lilypond -dinclude-settings=ABSOLUTE_REPO/scripts/score-import/dump.ly -dbackend=null NAME.ly`.
Run `events2score.py NAME.events --staves Guitar --instruments pluck` on the result.
The conversion preserves sounding pitches (the guitar's octave clef), separate
voices, ornaments, ties and changes of key and meter.

For Adelita, restore the source's graphic repeat barlines in voice 1: start repeats
at bars 1 and 9, end repeats at 8 and 16, `@Fine` at 8, `@DC` at 16. These graphical
marks and text instructions do not appear in the event dump. No pitches changed.
Capricho's repeats are already written out by the source's `repeat unfold`.

MIDI comparison using `midinotes.py` and `verify-midi.mjs`:
- Adelita: 123 main-note attacks match; 8 grace notes use different MIDI timing.
  One short bass duration differs. MIDI follows written order without repeats/DC.
- Capricho: LilyPond reports "Going back in MIDI time" at its afterGrace passage.
  Subtract 1/48 quarter beat from generated MIDI onsets >= 33 before comparison:
  all main-note attacks match except one chromatic-tuplet onset rounding in bar 44;
  80 short ornament attacks have different grace timing, no duration mismatches.
  This normalization is for verification only; score notes are unchanged.

Metadata, section maps and full-bar reading guides are in `data/score-library.json`.
These are adaptations of the credited editions under their respective licenses.

## Arrangements and covers (added 2026-12-17)

Archived unmodified with their reference MIDI; PDFs are in `assets/scores/tarrega/`.

- Recuerdos de la Alhambra (solo guitar): Mutopia 810, Stewart Holmes, CC BY-SA 3.0. `recuerdos/recuerdos-let.ly`.
- Claro de Luna, Tárrega's guitar arrangement of Beethoven's "Moonlight" Sonata I: Mutopia 2074,
  Jeffrey Olson from Alier plate 5754, public domain.
- Lágrima and Adelita for two guitars: Mutopia 2103 / 2102, arranged and typeset by J. J. Olson, public domain.
- Recuerdos for violin and organ: Mutopia 473, arranged by Ł. Slawianowska and M. Prywata, typeset by
  Miroslaw Prywata, CC BY 3.0. Main file `AlhambraAll.ly`, MIDI `AlhambraAll.mid`.

Converted with `import.sh` and LilyPond 2.26 (`--staves Guitar --instruments pluck`; duets
`"Guitar I,Guitar II"`; violin and organ `"Violin,Organ right hand,Organ left hand" --instruments "violin,organ,organ"`).
Edits to the temporary copy only (sources stay as archived):

- **Olson's sources** (Claro, both duets) write the guitar an octave above sounding pitch in a plain treble clef and
  lower it only in `\midi` with `\transposition c`. `perl olson-octave-down.pl SRC.ly > COPY.ly` redefines each voice
  `\transpose c' c` and uses `treble_8`, so the score is at sounding pitch like Adelita and Capricho.
- **Claro**: its `capo` barré-bracket function uses a pre-2.20 signature that 2.26 rejects. Replace the whole
  definition with `capo = #(define-music-function (str music) (number? ly:music?) music)` (drawing only, no pitches).
  The sixth string is tuned to D, so the entry has `guitarTuning: "drop-d"` (Capricho now uses the same flag).
- **Recuerdos**: delete the obsolete `\set Score.beatLength = #(ly:make-moment …)` and
  `#(override-auto-beam-setting …)` lines (beaming only; with them 2.26 misreads bar 11).
  Restore the graphical repeat of bars 1–20 (`:` at bar 1, `:` at bar 20). The printed D.C. al Coda (jump from bar 35
  to bar 38) is not playable by the engine; the guide explains it and playback runs straight on to the coda.
- **Duets**: add `@Fine` at bar 8 and `@DC` at bar 16 (the printed Fine and D.S. al Fine; the segno is at bar 1).

MIDI comparison (`verify-midi.mjs`):
- Recuerdos: 1338/1338 MIDI notes; 1 extra in ours (bar 34, a unison the MIDI merges).
- Claro de Luna: 966/966 of ours match; MIDI has 33 more, all unisons between voices at the same instant.
- Lágrima duo: 133/133; one duration differs. Adelita duo: all but 12 grace notes.
- Violin and organ: 418/418; 4 durations differ.

## Not yet imported: Tárrega's Chopin preludes

IMSLP (Preludes, Op. 28 page, "For Guitar (Tárrega)") has public-domain scans of Tárrega's Preludes Nos. 6, 7, 11 and
20. They have no typeset source; transcribe them with `scripts/scan-transcribe/` against the scans.
