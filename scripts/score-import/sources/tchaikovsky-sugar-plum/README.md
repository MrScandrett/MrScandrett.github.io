# Dance of the Sugar Plum Fairy (complete, composer's own piano version)

Replaces the Nohpets arrangement retired in the 2026-11-15 rights audit. Nothing from that edition is used here.

- **Source:** Tchaikovsky's own piano arrangement of the Nutcracker Suite, P. Jurgenson, Moscow, 1892, reprinted by
  D. Rahter, Hamburg, 1898. [IMSLP #57454](https://imslp.org/wiki/Special:ReverseLookup/57454), public domain (the composer
  is also the arranger; he died in 1893). Printed pages 13–15 are `assets/scores/tchaikovsky/sugar-plum-fairy-composer-piano-1892.pdf`.
- **`transcription.mjs`**: all 52 bars, read from that print. **`build.mjs`** adds the text and writes
  `tchaikovsky-sugar-plum-composer-piano` into `data/score-library.json`, leaving the rest of the file as it is.
- **`fake-book.mjs`** writes the simplified lead sheet `sugar-plum-fairy` into `data/fake-book.json`.

## Check against a second edition

`check-braille.py` reads Hu Haipeng's Braille edition of the same piano version (IMSLP #898604, CC BY-SA 4.0; used only for
checking and not stored here) and compares every bar and hand:

```bash
node dump-notes.mjs > /tmp/notes.json && python3 -I check-braille.py piano.brf /tmp/notes.json
```

Bars 5–52: 1,038 notes, no unexplained differences. In three places the editions differ and the print is right (`KNOWN` in the
script). Bars 1–4, which the Braille writes with repeat signs, were compared by eye. The check covers pitches, not rhythm;
the score engine checks that every bar adds up.

## What differs from the page

- Chords and arpeggios that cross between the hands share a beam in the print. Here each hand has its own beams and rests, and the
  long slurs over the cadenza's arpeggios are left out, because a slur belongs to one voice. 8va passages are at sounding pitch.
- In the cadenza (bar 34, last arpeggio) the print's upper staff has D without the sharp that the lower staff still carries.
  It is D♯: bar 35 needs a natural sign to cancel it later on, and the Braille edition reads the same.
- Printed fingerings are left out.

## The simplified version

One 4/4 bar is one 2/4 bar of the full score. The tune is one or two octaves lower. The upward ripple in bar 20 and the run in bar
52 keep two notes each, bars 21–32 keep the top line (the left hand's tune in bars 23–24 and 27–28, an octave or more higher), and
bars 33–36 keep the last note of each arpeggio. Chord symbols leave out the bass notes, such as the low E held under bars
1–7. G♯m7♭5 over F♯ in bars 11 and 43 is written E9, the same four notes plus E. The passing C♯ and D♯ diminished triads in bars 21–32 are written as A7 and B7,
which contain them.
