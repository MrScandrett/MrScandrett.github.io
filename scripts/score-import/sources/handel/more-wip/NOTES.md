# More Handel scores: work in progress (paused 2026-12-03)

Goal: add more sheet-music arrangements to `lessons/music/pioneers/handel.html`. The lesson's score menu comes
from `data/composer-workspaces.json` (`handel`), which `../library.py` writes together with `data/score-library.json`.
**Nothing in `data/` has been changed yet.**

## Done: 17 scores converted and verified (`converted/<library id>.json`)

| Library id | Source | Licence | Check |
| --- | --- | --- | --- |
| handel-messiah-overture-1 / -2 | Messiah Sinfonia (Mutopia 1732, Sceaux, `AAsinfonia`), split: Grave bars 1–13 / Allegro moderato 14–98 | CC BY 3.0 | 1390/1390 vs LilyPond 2.26 MIDI |
| handel-every-valley | `ACairTenor` | CC BY 3.0 | 1798/1798 |
| handel-for-unto-us | `AMchorus` | CC BY 3.0 | 3486/3486 |
| handel-pifa | `ANpifa` (da capo: bar 11 split at the Fine, `@Fine` + `@DC`) | CC BY 3.0 | 333/333 |
| handel-glory-to-god | `ASchorus` | CC BY 3.0 | 1492/1492 |
| handel-he-shall-feed | `AVBairAltoSoprano` (pickup ½ beat, F major → B♭ at bar 26) | CC BY 3.0 | 1620/1620 |
| handel-redeemer | `CAairSoprano` (last 15 bars Adagio) | CC BY 3.0 | 959/959 |
| handel-amen | `CJchorus` (`\breve*1/2` → whole note; last 3 bars Adagio) | CC BY 3.0 | 2343/2343 |
| handel-atalanta-gavotta | Mutopia 1310 (3 trumpets + timpani) | CC BY-SA 3.0 | 220/220 |
| handel-deidamia-march | Mutopia 1315 (brass/timp and strings alternate) | CC BY-SA 3.0 | 614/614 |
| handel-impertinence | Aylesford, Mutopia 154 | PD | 155/155 |
| handel-entree | Aylesford, Mutopia 150 | PD | 402/402 |
| handel-menuet-1 / -2 | Aylesford Menuet I (D minor) / II Trio (D major), Mutopia 157 / 158 | PD | 143/143, 286/286 |
| handel-passepied | Aylesford, Mutopia 167 | PD | 132/132 |
| handel-air-variations | Aylesford Air mit Variationen, Mutopia 165 | PD | 521/521 |

Against Mutopia's own 2009 Messiah MIDI (`Messiah-<n>.mid`: 2, 12, 13, 18, 21, 46, 55), every published-only note is
a tied note the old MIDI re-struck (`scripts/pubcheck.py`). Aylesford duration differences are staccato notes.

Skipped: Antioch / "Joy to the World" (Mutopia 1223 tenor and bass lines don't add up in bars 11–14),
"The trumpet shall sound" (dal segno form the engine can't play).

## How the Messiah numbers were built

Sceaux's edition uses his own helper commands. `scripts/messiah_wrap.py` writes a plain `<PIECE>.ly` for one number
(stubs for `\instrumentName`, `\character`, `\fermataMarkup`, a real `\alternatives` repeat, inlined `\includeNotes`).
`scripts/messiah_one.sh PIECE` copies just that number, wraps, renders MIDI with LilyPond 2.26 and runs `import.sh`
(paths inside point at the old scratchpad: edit them). Then: `sinfonia-endings.py` + `../../../slice-bars.py`
for the overture, `pifa-fine.py` for the Pifa. `scripts/lyric_bars.py` prints the sung words bar by bar (for guides).

## Left to do

1. Write metadata (title, subtitle, keyName, tempo, staves labels/instruments, sections, guide covering every bar,
   source with `full`) for each id, e.g. in a `library_more.py` exec'd by `../library.py`, and add GROUPS:
   Messiah numbers into `messiah`; Gavotta + March into `opera` (fix its hint, `handel-ombra-mai-fu` doesn't exist);
   Aylesford pieces into `keyboard`.
2. `python3 -I scripts/score-import/sources/handel/library.py "$PWD" scripts/score-import/sources/handel/more-wip/converted`
3. `npm run check:scores`, `npm test`, look at the page in the browser, update `../README.md` (sources table + checks),
   fold the scripts into `../reproduce.sh`, add a `data/updates.json` entry.

Guide notes already gathered: Amen subject enters B 1, T 6, A 11, S 16; strings alone 21–30; trumpets/timpani enter 31;
general pause bar 85, Adagio 86–88. For unto us: S 7, T 12, A 18, B 19; "Wonderful, Counsellor" at 33, 49, 68, 85.
Glory: upper voices "Glory" vs T+B "and peace on earth" (5–7, 14–16); strings fade out 43–49. Every valley word
painting: "low" bar 26, "crooked" zigzag 27/33–34, "straight" held 28, "plain" held 30–32 and 36–39; ritornello
1–9 = 76–84. Redeemer: violin intro 1–17, voice enters 18; "worms destroy" 75; "Christ risen" 119; closing 154–164.
He shall feed: alto 4–23 (F), soprano 25–56 (B♭). March: brass 1–4/9–12, strings 5–8/13–16, all 17–20.
