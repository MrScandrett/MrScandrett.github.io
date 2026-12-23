# Importing complete scores

The composer lessons play **complete pieces**, not fragments. Each one comes from a LilyPond source
(usually the [Mutopia Project](https://www.mutopiaproject.org), public domain or CC BY-SA), is read by
LilyPond itself, and is checked note by note against the MIDI file LilyPond rendered from the same source.

## Requirements

- LilyPond 2.24 (the Linux release tarball works without installing:
  `lilypond-2.24.x-linux-x86_64.tar.gz` from lilypond.org / GitLab releases).
- Python 3 with `mido` for reading MIDI (`python3 -m venv venv && venv/bin/pip install mido`).

## Steps

1. Download the piece's `.ly` (or `-lys.zip`) and `.mid` from Mutopia into a folder.
   If the source engraves several movements, write a small wrapper `.ly` that includes the music
   and has one `\score { … \layout { } }` for the movement you want.
2. Convert and verify:

   ```bash
   LILYPOND=…/lilypond-2.24.4/bin PYTHON=…/venv/bin/python \
     scripts/score-import/import.sh fur-elise SRC_DIR fur_Elise_WoO59.ly fur_Elise_WoO59.mid OUT \
     --staves "Right hand,Left hand"
   ```

   The report must show no missing or extra notes except grace notes (LilyPond's MIDI times them
   differently) and ornaments the source writes out only for MIDI (`\ifemidi`, `\tag #'midi`).
3. Read it bar by bar before writing the guide: `node scripts/score-import/bars.mjs . OUT/fur-elise.json`.
4. Add the entry to `data/score-library.json`: the converted `key`, `time`, `pickup` and `staves`, plus
   `title`, `subtitle`, `composer`, `keyName`, `tempo`, `tempoText`, `instrument`,
   `complete: true` (or `excerpt: { label, of }`), `sections`, a `guide` that covers every bar, and
   `source` with `label`, `license`, `url` (the source page) and `full` (the complete printed score).
5. `npm run check:scores` enforces that standard for every score embedded in `lessons/music/`.

## What the converter does

`dump.ly` is injected with `-dinclude-settings`, so sources are not edited. It logs every note, rest,
grace note, tie, tuplet, tremolo, articulation, dynamic, clef/key/time change and repeat/ending, with the
bar number, position in the bar, staff and voice LilyPond engraved it in. `events2score.py` turns that into
the engine's score text:

- Voices: LilyPond's short-lived `<< { } \\ { } >>` voices are packed into stable lanes per staff
  (upper voice first); stems are forced up/down only in bars where two voices overlap (`@U`/`@D`/`@A`).
- Bars come from LilyPond's own barlines, so incomplete bars at repeat endings become `@L:` bars. A repeat
  sign in the middle of a bar splits the bar (both halves keep the bar's number, `@N:`).
- A voice that overlaps itself (`<< bf2. { s8 <f bf>4 } >>` without `\\`) is split into extra lanes.
- A tuplet with a gap in it (an arpeggio that crosses to the other hand) is filled with hidden tuplet rests.
- A note held past its barline (a breve in 4/4) is written as tied notes, one per bar.
- Measured tremolos are written out as the notes they stand for; transposing instruments are shown at
  sounding pitch; `\afterGrace` notes lead into the next bar's first note.

## Fixes made by hand after converting

Some engravings need a small edit the converter cannot make; each one is scripted and listed here.

- **Moonlight III**: the secondary voices (`topsecondary`, `bottomsecondary`) only draw hold-ties from hidden noteheads, so a wrapper `.ly` empties them before `\book`. LilyPond logs the bar-188 cadenza (grace notes) three bars late, so it is moved back and spelled out in sixteenths as its own incomplete bar, also numbered 188 (`@L:39/4 @N:188`). After the cadenza LilyPond's MIDI right hand runs 0.714 beats late; shift it before comparing.
- **Moonlight II**: Beethoven's "Allegretto D.C." is not in the source; add `@Fine` at the end of bar 36 and `@DC` on the last bar.
- **Seventh Symphony II**: Mutopia 595's `Symphony7_2.ly` gives the transposing staves the wrong `\transposition` (written C sounding *above* instead of the instrument's real pitch), and LilyPond's MIDI has the same mistake, so the MIDI check cannot catch it. Before converting, set clarinets in A to `\transposition a` (not `a'`), horns in E to `\transposition e` (not `e'`) and trumpets in D to `\transposition d'` (not `a'`). If you skip this, the clarinets play an octave too high (E7 in the bar-75 tutti, above the clarinet samples, so the synth fallback plays it), the horns play an octave too high, and the trumpets play a fifth too high (E/B against the timpani's A/E).
- **Double basses (Fifth Symphony I, Seventh Symphony II)**: the Mutopia sources write the basses at written pitch (in unison with the cellos) without `\transposition c,`, and LilyPond's MIDI follows them. The staves carry `"soundingTranspose": -12`, so playback sounds an octave below the cellos as an orchestra does while the notation stays as written. `verify-midi.mjs` therefore reports those bass notes an octave lower than the LilyPond MIDI; that difference is expected. `tests/score-ensemble-tuning.test.mjs` checks it.
- **Fifth Symphony I**: the fermata chord and oboe cadenza in bar 268 are written under `\cadenzaOn`, which the converter cuts into one-beat bars; rebuild them as bar 268 plus an 8-beat bar 268, and delete the empty `s2` the source adds after `\cadenzaOff` (the movement then ends at bar 502). The cello's seven tied pp bars sit in their own voice, so the tie into the ff eighth in bar 492 is not engraved and MIDI re-strikes it; drop that tie.

## Current complete scores

For the separately labeled ballet arrangements of **Swan Lake theme**, **Dance
of the Sugar Plum Fairy**, and **Waltz of the Flowers**, see the
[archived sources, excerpt ranges, license evidence, reproduction steps and MIDI results](sources/tchaikovsky-hits/README.md).
These excerpts do not represent complete ballet or orchestral scores.

The complete **Dance of the Sugar Plum Fairy** is transcribed from Tchaikovsky's own 1892 piano version: see the
[source, second-edition check and simplified lead sheet](sources/tchaikovsky-sugar-plum/README.md).

| Score | Source | Check against MIDI |
| --- | --- | --- |
| bach-invention-8 | Mutopia 61 (PD) | 598/598 notes |
| bach-prelude-c-major | Mutopia 5 (PD) | 549/549 |
| bach-cello-prelude | Mutopia 517 (PD) | 656/656 |
| beethoven-fur-elise | Mutopia 931 (PD) | all but 3 grace notes |
| beethoven-moonlight-1 / -2 / -3 | Mutopia 276 (CC BY-SA 2.5) | 1142/1142 / 373/373 / all but 85 grace and ornament notes; 2 / 0 / 41 extra = unisons and the chords the edition ties over from an arpeggio, which MIDI holds instead of re-striking |
| beethoven-symphony-5-1 | Mutopia 941 (PD) | every MIDI note; 436 extra = measured tremolos (`c2:8`) written out, which MIDI holds as one note; 96 extra = unisons between parts |
| beethoven-symphony-7-allegretto | Mutopia 595 (PD) | all but 28 grace notes; durations of some cross-instrument unisons differ in the check only |
| chopin-prelude-4 / -7 / -20 | Mutopia 468 / 470 / 472 (PD) | all but 2 / 1 / 0 grace notes |
| joplin-entertainer | Mutopia 263 (PD) | all notes; 5 second-ending chords with `\repeatTie` are re-struck instead of held |
| mozart-turkish-march | Mutopia 108 (PD) | all but 190 grace notes (the coda's drum arpeggios) |
| mozart-sonata-facile | Mutopia 998 (CC BY-SA 3.0) | all but 17 grace notes |
| mozart-eine-kleine-1 | Mutopia 900 (PD) | all but 146 grace notes and 12 trill realisations written only for MIDI |
| tchaikovsky-old-french-song | Mutopia 2080 (PD) | 188/188 |
| tchaikovsky-wooden-soldiers | Mutopia 1806 (PD) | 318/318 |
| vivaldi-spring-1 | Mutopia 301 (CC BY-SA 3.0) | 3173/3173; 19 staccatissimo durations differ |
| debussy-clair-de-lune | Mutopia 1778 (PD) | 1467/1468 (1 grace note); 26 extra = unisons between voices that MIDI merges |
| debussy-arabesque-1 | Mutopia 1777 (PD) | 1448/1448; 10 extra = unisons between voices |

The Gershwin refrains were transcribed from the original sheet-music scans in
`assets/images/lessons/jazz-scores/` (and the Ohio State University PDF for the last page of *Fascinating
Rhythm*). The structural check cannot confirm a hand transcription; compare it with the scan.

For the seventeen Bach collection additions (all remaining two-part Inventions,
C-major Fugue, Air, Goldberg Aria, Toccata and Fugue, Crab Canon and Jesu), see
[archived editions, licences, import adjustments and MIDI verification](sources/bach-collection/README.md).

For the six Brandenburg Concerto movements (No. 1 I–II, No. 2 I–III, No. 5 III), see the
[sources, licences, the two transposition fixes, reproduction script and MIDI comparisons](sources/bach-brandenburg/README.md).

For the sixteen Beethoven additions (Pathétique, Tempest I–II, Für Therese,
Op. 49 and Op. 79 sonatas, and two Op. 119 Bagatelles), see the
[archived editions, licenses, practice-bar numbering, import adjustments and independent MEI/MIDI verification](sources/beethoven-collection/README.md).

For the thirteen Mozart additions (K. 331 theme/variation studies and minuet/trio,
K. 457 movements, K. 397 Fantasia and K. 309 I), see the
[archived editions, scope labels, completion attribution, repeat adjustments and MIDI verification](sources/mozart-collection/README.md).

For the three Brahms additions (Waltz Op. 39 No. 10, Intermezzo Op. 118 No. 2,
and Wiegenlied for voice and piano), see the
[archived sources, attribution, reproduction steps and MIDI comparison limits](sources/brahms-collection/README.md).

For three more Rachmaninoff Op. 23 preludes (Nos. 1, 4 and 6), see the
[licensed source archive, import compatibility steps, practice numbering and published-MIDI comparisons](sources/rachmaninoff-additions/README.md).

For thirteen lyrical favourites (Pachelbel's Canon, The Swan, the Méditation, Morning Mood, Fauré's and
Ravel's Pavanes, Nimrod, Salut d'Amour, the Cavalleria Intermezzo, Rêverie, Träumerei, Liebestraum No. 3 and
Vocalise) and the multi-part MusicXML bridge, see the
[sources, licences, reproduction script and MIDI comparisons](sources/composer-favorites/README.md).

For seven violin favourites (Paganini’s Caprice 24, the Mendelssohn and Tchaikovsky concertos, Bach’s Chaconne,
and violin versions of The Swan, Salut d’Amour and the Méditation) and the bridge’s bar-length agreement, see the
[sources, licences, source repairs, reproduction script and MIDI comparisons](sources/violin-favorites/README.md).

For four additional Schumann Album for the Young pieces (Op. 68 Nos. 2, 8, 10 and 16),
see the [licensed editions, repeat-boundary numbering, reproduction and exact published-MIDI comparisons](sources/schumann-additions/README.md).

For the Handel lesson (the complete “Hallelujah” chorus, Zadok the Priest in three sections, La Réjouissance,
the HWV 437 Sarabande theme and three short keyboard pieces), see the
[sources, licences, reproduction script and MIDI comparisons](sources/handel/README.md).
`slice-bars.py` cuts a bar range out of a converted score, restating key, meter, clef and stems, for
movements whose sections need their own tempo.

For the Ninth Symphony finale in eight sections (soloists, choir and piano reduction, CC0), see the
[source, bar numbering, section tempos and per-section MIDI comparisons](sources/beethoven-ninth/README.md).
`section-midi-check.mjs` compares one bar range with a MIDI file after aligning it, for movements whose MIDI
adds time at fermatas.

## Slurs, pedal and dynamics

`import.sh` brings in the notes. Slurs, pedal marks, dynamics and hairpins are added afterwards from the same `.events` file that `dump.ly` writes:

    node scripts/score-import/add-marks.mjs --dry-run chopin-nocturne-9-1=path/to/nocturne.events

It reports how many of the score's notes it found in the source and how many marks it kept, then writes them into
`data/score-library.json` when run without `--dry-run`. Slurs, pedal or dynamics a score already has are left alone.
Repeats written out in one and not the other are matched section by section, and an octave apart is allowed. `--min=60` lets in a score
that matches less well; each slur still needs both its notes. Downloaded Mutopia originals are in `sources/mutopia-marks/`.
