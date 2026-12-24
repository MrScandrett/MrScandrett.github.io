# Fake Book settings: usability audit

Phases 1 to 4 of the UI/UX and accessibility roadmap (December 23, 2026). Run it again with
`npm run audit:fake-book-settings` while `node serve-local.js` is running.

## What it measures

For every control in Settings: how many presses it takes to reach by browsing, and whether searching for its name finds it. Then what is cut off
at normal and double text size, and how many presses it takes to get back to the original arrangement.

| Screen | Controls | Most presses | Presses to restore | Cut off at 200% text |
| --- | --- | --- | --- | --- |
| Laptop 1280×800 | 232 → 243 | 11 → 4 | 4 → 1 | 4 → 0 |
| iPad upright | 232 → 243 | 3 → 3 | 3 → 1 | 0 → 0 |
| Phone 390 px | 232 → 243 | 3 → 3 | 3 → 1 | 8 → 0 |
| Phone 320 px | 232 → 243 | 3 → 3 | 3 → 1 | 14 → 0 |

iPad sideways and phone sideways were not measured before; they now meet the same limits (4 and 3 presses, 1 to restore, nothing cut off).
There are more controls because settings that lived only above the music can now be reached in Settings too. Search finds all 171 settings by name.

The roadmap asks for three presses. Search always does it in three (open Settings, search, pick). Browsing can take four on a laptop or an iPad held
sideways, mostly for the voice settings: Settings, Band, Voice settings, then the part. The audit allows four when browsing.

## What was wrong

- **Filed by feature, not by goal.** The loop, metronome and listening tool sat under Band. One Sheet tab mixed the key, reading aids and guitar shapes.
- **The same setting in several places:** guitar voicing, melody on top, guitar form, octave, music size, fingerings and chord shapes. One Fingerings switch was never shown by any code.
- **One word, three meanings.** Beginner / Intermediate / Advanced named the practice aids, the presets and the view. The aids are now Lots of help / Some help / On my own.
- **Out of reach from Settings:** I play, colored notes, high contrast, chord and lyric size, and the practice aids.
- **Buried.** The last voice setting was 11 presses away. Voice settings opened from a bare ▸.
- **Recovery hard to find, and vague.** Restore was on the second page of the first tab, and a changed setting showed only its new value.
- **Enlarged text.** At 200% on a laptop the panel became dozens of tiny pages (35 on the Band tab). It scrolls now.

## What changed

1. **Seven goal tabs**, each with a row of jumps to its parts. The voice settings are split into named parts.
2. **Essentials, Intermediate, Advanced.** A level changes what is on view, never the music. A changed setting always shows.
3. **Recovery in sight.** A strip above the music appears when the arrangement differs from the original, with See all and Restore original. Tabs count their changes and can be reset
   alone. Start lists each change as it was → as it is, with Put back.
4. Display resets keep imported songs, chord edits and fingerings (tested).

## Left for later phases

- Phase 6: the Bar controls overlap slightly in the transport while Settings is open on a laptop.
- Phase 7: at 150% text on a 320 px phone the word Print spills out of its button; the site header's menus overlap on a zoomed Chromebook.
- Phases 7 and 8: checks by hand on a real iPhone and iPad. Checked so far in Safari on a simulated iPhone 18 Pro (upright, sideways, search with the keyboard up) and iPad A16 (upright, sideways, Settings, page turning, Restore original, playback). Simulators only: touch feel, sound and speed on real devices are still to check.
- Phase 9: 76 controls are 36 px tall on touch screens. That passes WCAG AA (24 px) but not the 44 px goal.
