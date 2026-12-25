# Harmony lab roadmap

The plan for `lessons/music/theory/chords-and-extended-harmony.html` as the site's harmony lab, and where it stands (December 2026).
The code is `src/harmony/`; the rules for changing it are in `.claude/rules/harmony.md`.

| Phase | Status | What is there, or missing |
| --- | --- | --- |
| 1. Navigation and levels | Done | Beginner, Intermediate, Advanced and Expert show more of one page. |
| 2. Harmonic accuracy | Done | One engine for names, spelling, numerals and Nashville numbers, checked against textbook formulas. |
| 3. Chord encyclopedia | Done | A searchable reference: what each of the library's chord types is, how it sounds, where it is used, and which chords are one note away. Few songs are named. |
| 4. Synchronized pictures | Part | Notation, seven instruments, the harmony map and the voice picture follow the studio. No scrolling score. |
| 5. Voicings | Part | Up to nine named piano voicings per chord. No voicings by instrument group, no melody clearance, no ensemble roles. |
| 6. Progression studio | Done | Any chord, slash basses, 1 to 8 beats, major and minor, drag, undo, five voicing styles, Fake Book hand-off. |
| 7. Advanced harmony | Part | Secondary dominants, borrowed chords and the tritone substitute are in the palette. Polychords, triad substitutes and chords in 4ths have their own section. No negative harmony or Coltrane changes. |
| 8. Ear training | Not started | The Sheet Music Trainer's Ear room already names chords and cadences; link to it before building another. |
| 9. Analysis of real music | Not started | `src/score-engine/architecture.mjs` finds keys and chords in the composer scores. |
| 10. Composition and arranging | Not started | |
| 11. Curriculum and assessments | Not started | The chord worksheets are separate and still work. |
| 12. Links to other tools | Part | Fake Book only. Music Lab and Composer Studio next. |
| 13. Testing | Ongoing | See the tests listed in `.claude/rules/harmony.md`. |

Good next steps: phase 8 through the Ear room, then instrument voicings for phase 5 from the Fake Book's guitar and piano modules.
