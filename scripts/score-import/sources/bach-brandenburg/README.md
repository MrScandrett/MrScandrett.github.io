# Bach: Brandenburg Concertos (six complete movements)

Retrieved 2026-12-01 from [Mutopia's source repository](https://github.com/MutopiaProject/MutopiaProject/tree/master/ftp/BachJS).
The `.ly` files are the unmodified Mutopia sources, except the three small wrappers `BWV1047/mvtA.ly`,
`mvtB.ly` and `mvtC.ly` (ours), which each select one movement of No. 2 from its shared `notes.ly`.
All four editions follow the Bach-Gesellschaft edition. These are every Brandenburg movement Mutopia has.

| Library ID | Movement | Folder | Mutopia ID | Typesetter | Licence |
| --- | --- | --- | --- | --- | --- |
| bach-brandenburg-1-1 | No. 1, BWV 1046, I. Allegro (84 bars) | BWV1046-1 | [1136](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1136) | Ben Stewart | CC BY 3.0 |
| bach-brandenburg-1-2 | No. 1, II. Adagio (39 bars) | BWV1046-2 | [1577](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1577) | Ben Stewart | CC BY 3.0 |
| bach-brandenburg-2-1 | No. 2, BWV 1047, I. (Allegro) (118 bars + pickup) | BWV1047 | [1680](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1680) | Andy Vaught | Public domain |
| bach-brandenburg-2-2 | No. 2, II. Andante (65 bars) | BWV1047 | 1680 | Andy Vaught | Public domain |
| bach-brandenburg-2-3 | No. 2, III. Allegro assai (139 bars) | BWV1047 | 1680 | Andy Vaught | Public domain |
| bach-brandenburg-5-3 | No. 5, BWV 1050, III. Allegro (310 bars, Da Capo written out) | BWV1050-3 | [548](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=548) | Joshua Koo | Public domain |

[CC BY 3.0 licence](https://creativecommons.org/licenses/by/3.0/): credit Ben Stewart and the Mutopia Project
(the score players show the source line). Guides and practice tempos are ClassroomOS teaching annotations.

## Two pitch fixes

Both are wrong in the source's own MIDI too, so the MIDI comparison cannot catch them. `reproduce.py` applies
them to temporary copies; the archived files stay as published.

- **No. 2 trumpet** (`Atromba`, `Ctromba`): the part is written in C for trumpet in F, which sounds a
  fourth *above* written pitch, but the source says `\transposition f` (a fifth below). Changed to
  `\transposition f'`. Without it the trumpet plays an octave low; with it the third movement opens on
  F5–C6, as in every edition.
- **No. 1 violino piccolo** (`ViolinoPiccoloNotes`, both movements): Mutopia has already `\transpose`d Bach's
  part (written in D for an instrument tuned a minor third higher) to sounding pitch for a normal violin, and
  then also sets `\transposition ees'`, which would raise it a further minor third. The fix removes that
  `\transposition`; the violino piccolo then doubles Violin I in bar 1 as it should. (The source's
  `ViolinoPiccoloOriginalNotes`, Bach's notation, is not in the score layout and is not used.)

The horns in No. 1 (`\transposition f`, sounding a fifth below written) are correct and shown at sounding
pitch. In the library the violone staves of Nos. 2 and 5 carry `"soundingTranspose": -12` (they sound an
octave below the cello, as a 16-foot bass does), as the Beethoven symphonies' double basses do; the
comparison against LilyPond's MIDI is made before that. No. 1's continuo staff plays at written pitch. The
No. 1 Adagio's two horn staves are silent for all 39 bars and are left out of the library entry.

## Reproduce and verify

Requires LilyPond/convert-ly 2.26, Python with `mido`, and Node. From the repo:

```sh
PYTHON=/path/to/python-with-mido python3 \
  scripts/score-import/sources/bach-brandenburg/reproduce.py /tmp/brandenburg
```

It converts each movement with `import.sh` and writes `*.json`, `*.midi.json` and `*.verify.txt` to the
output folder; it does not change the score library. `verification.txt` records the result:

- Every MIDI note is in the score, except 9 short grace notes (5 in No. 2 II, 4 in No. 5 III), and the
  score has no extra notes.
- `verify-midi.mjs` lists "duration mismatches" (91, 49, 104, 1, 38, 123). All of them are unisons between
  parts: its pitch-and-onset lookup pairs a note with the other instrument's note. Matching by MIDI track
  (track N + 1 = staff N) as well, every note's duration agrees.
