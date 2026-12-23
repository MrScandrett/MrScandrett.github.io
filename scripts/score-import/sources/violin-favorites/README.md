# Violin favourites: a top-ten list of violin pieces across the composer lessons

Retrieved 2026-12-01. A list of ten favourite violin pieces (Spring, Salut d’Amour, the Méditation, the
Bruch, Sibelius, Tchaikovsky and Mendelssohn concertos, The Swan, Paganini’s Caprice 24 and Bach’s
Chaconne) was checked against the composer workspaces. Vivaldi’s “Spring” was already in the library
(`vivaldi-spring-1`, solo violin and strings). Seven more are now complete playable scores in
`data/score-library.json`:

| Library ID | Lesson | Edition | Licence | Source |
| --- | --- | --- | --- | --- |
| paganini-caprice-24 | paganini (new) | Mutopia 2000, after Ricordi (1836); theme and all eleven variations joined into one score | CC BY-SA 4.0 | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2000 |
| mendelssohn-violin-concerto-1 | mendelssohn (new) | MuseScore, Chromcor: the solo part of movement I with the orchestra’s tuttis written in | CC0 1.0 | https://musescore.com/user/26932368/scores/5173331 |
| tchaikovsky-violin-concerto-1 | tchaikovsky | MuseScore, kuwitt: full score of movement I | CC0 1.0 | https://musescore.com/user/660611/scores/4988702 |
| bach-chaconne | bach | MuseScore, Musemeister: Partita No. 2, the Chaconne movement | CC0 1.0 | https://musescore.com/user/13502736/scores/5495876 |
| saint-saens-the-swan-violin | saint-saens | MuseScore, ELDT: violin and piano | CC0 1.0 | https://musescore.com/eldt/scores/2180726 |
| elgar-salut-damour-violin | elgar | MuseScore, goodcyrus: an edition in B♭ with violin fingerings, moved back to Elgar’s E major | CC0 1.0 | https://musescore.com/user/23131141/scores/5974176 |
| massenet-meditation-violin | massenet | The library’s `massenet-meditation` (Avery Bell’s tuba-and-piano transcription), moved back to D major with the solo line two octaves up | Public domain (uploader) | https://musescore.com/user/31447/scores/2096176 |

The MuseScore editions come from the PDMX dataset (Zenodo record 15571083); every row used has
`license_conflict=False`, and `pdmx-metadata/pdmx-rows.json` keeps the rows. The printable scores linked as
`source.full` are in `assets/scores/<composer>/`: MuseScore Studio 4 exports of the same (repaired) MusicXML
after `print-musicxml.py` drops the source’s forced breaks and sets the title, and Mutopia’s own PDF of
Caprice 24. Salut d’Amour links the B♭ edition as printed (its empty second violin part removed) and the
Méditation links the existing tuba PDF; both say so in `fullLabel`.

**Bruch (Concerto No. 1) and Sibelius** have no freely licensed digital edition. Their lessons
(`composers.py` has the text for both) wait on transcriptions of the solo openings from public-domain scans:
IMSLP #900688 (Bruch, Durand violin part; #900687 for violin and piano) and #614167 (Sibelius, Lienau 1905
first edition, public domain in the US but not yet in the EU). See `scripts/scan-transcribe/`.

## Reproduction

```bash
PDMX_DIR=…/pdmx MUTOPIA_DIR=…/paganini24 OUT=/tmp/violin LILYPOND=/opt/homebrew/bin \
PYTHON=/path/to/python-with-mido MERGE=1 scripts/score-import/sources/violin-favorites/reproduce.sh
```

`reproduce.sh` rebuilds all seven, prints each MIDI comparison, and with `MERGE=1` runs `merge.py`, which
puts the library metadata in `entries.py` on top and writes the entries. Its output is byte-identical to
`data/score-library.json` (checked 2026-12-01). Per piece:

- **The Swan, Tchaikovsky, Mendelssohn, Chaconne**: the multi-part MusicXML bridge
  (`musicxml-piano-events.py`), after these source repairs:
  - `fix-tchaikovsky.py`: solo bar 277 (measure 289; the cadenza’s X1–X12 come first) holds two stray
    spacer rests from editing that make it 4316 divisions long instead of 1920 and push every later solo bar
    out of line with the orchestra. Removing them leaves the notes unchanged and the bar one 4/4 bar.
  - `strip-invisible.py`: 80 hidden (`print-object="no"`) notes in the Tchaikovsky, mostly whole-bar C5s in
    a second voice that MuseScore uses to hold layout, and a few hidden trill pitches. They are not in the
    printed score, so they become spacers instead of audible notes.
  - `expand-tremolos.py`: measured tremolos written out as the repeated notes they stand for (each slash
    adds a beam to the note’s own flags): 252 in the Tchaikovsky, 30 in the Mendelssohn. Unmeasured
    rolls (three slashes), two-note tremolos and tuplets are left as written.
  - `slice-musicxml.py`: the Chaconne is the last movement of the whole Partita (measure index 162 on). Its
    MIDI is the whole Partita, so the comparison starts at the Chaconne’s first note (beat 1227).
- **Salut d’Amour**: musicxml2ly + LilyPond + `import.sh`, because the edition has repeats and first and
  second endings, which the bridge does not read. musicxml2ly’s `\header` block does not parse and is
  removed. The violin and both piano staves are kept (`--keep Staff1,Staff5,Staff9`), then `transpose.mjs`
  (the composer studio’s own `ComposerArrangement.transpose`) moves it up a tritone to E major. Bars 37–38
  are natural harmonics, written as a stopped note plus the touched note; the score shows the pitch that
  sounds (E7, B6).
- **Méditation**: `transpose.mjs` on the library entry: up a major third to D major, solo staff two octaves
  up, now in treble clef.
- **Caprice 24**: Mutopia engraves the theme and each variation as its own `\score`, and its MIDI leaves out
  Variation V and applies `\articulate`. `paganini24/caprice24-whole.ly` joins the theme and the eleven
  variations into one score and renders its own MIDI, which is what the score is checked against.

`merge.py` also sets three things the converter cannot know: Tchaikovsky’s twelve unnumbered cadenza bars
print as bar 212 and the next bar as 213 (`@N:`), so bar numbers match the PDF; the Méditation’s solo staff
becomes the violin’s; the Chaconne’s two-beat pickup is bar 1, as in its PDF (`startMeasure: 2`).

**Bridge change.** `musicxml-piano-events.py` now makes every part agree on where each bar ends: MuseScore
rounds tuplet `<duration>`s, so in an irregular bar (the Tchaikovsky cadenza) one part could come out a few
divisions long and the parts drifted apart from there on. A part within a 32nd note of the first part’s bar
length now takes that length.

## MIDI verification (against each source’s own MIDI)

| Score | Exact | Remaining differences |
| --- | --- | --- |
| saint-saens-the-swan-violin | 1035 + 1 within ¼ beat, of 1037 | 1 MIDI note with no match; the last bar’s fermata (MIDI ends early) |
| elgar-salut-damour-violin | 1206 + 13 within ¼ beat, of 1230 | 11 MIDI notes: 7 unisons, grace notes; checked in B♭ before transposing |
| massenet-meditation-violin | as `massenet-meditation` | transposition only |
| tchaikovsky-violin-concerto-1 | 20337 + 38 | 1034 MIDI-only notes: trills and grace notes MuseScore plays out, two-note tremolos and rolls; no note of ours is unmatched |
| mendelssohn-violin-concerto-1 | 3363 + 5 | 266 MIDI-only notes, almost all played-out trills, turns and grace notes |
| bach-chaconne | 3076/3121 | 44 MIDI-only notes, 38 of them unisons in chords the engine sounds once; 6 grace notes |
| paganini-caprice-24 | 1591 + 22 | 43 grace notes; 6 durations (staccato) |
