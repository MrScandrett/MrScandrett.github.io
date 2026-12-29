# Music Lab Studio: the plan

**Goal:** everything Music Lab does on the web, in a real app: easier to reach, faster, and with plugins, interfaces and long
recordings. A song always opens in both. The look stays Music Lab's: its themes, colored track heads and amber "on" lights.

## Phases

| | Phase | Done when |
|---|---|---|
| 1 | One song, one interface, one VST (built) | A VST is heard, exported and restored on reopening |
| 2 | Recording you can trust | 16 inputs for an hour with no gaps; a crash loses almost nothing |
| 3 | Live Choir (channel insert) | Hard tune and fixed C major, minor and major seventh voicings built. Live MIDI, per-voice controls, formant preservation, throat length, humanize and breath remain web-only. |
| 3 | Plugins and instruments | Every VST3 on this Mac works or says why not; search and favorites; chains; Audio Units |
| 4 | Mixer (faders, pan, meters and inserts built) | The web strip, sends and patch bay, plus groups, sidechains and oversampling for any plugin |
| 5 | Fast editing (move, trim, split, copy, snap, zoom and undo built) | Everything the web editor does, without the mouse if you like |
| 6 | Beats and notes (piano roll built) | Piano roll, step sequencer, pads and loops |
| 7 | Automation and finishing | Volume, pan and plugin moves; loudness; stems |
| 8 | Release | Signed for other Macs, updates, tested on old songs |

## From the web page to the app

| On the web page | In the app | Phase |
|---|---|---|
| Guitar Pedalboard | First board per track, four independent switches, serial order and placement before or after the amp. | 4 |
| Guitar Amp | First amp per track after EQ and before VST3. Four presets, tone controls, mix and bypass. | 4 |
| Transport, bar and time display, click | Built | 1 |
| Track heads, colors, mute, solo, ruler, themes | Built | 1 |
| Starter songs (Band, Beat, Singer-songwriter, Podcast) | Built | 1 |
| Computer keys and MIDI keyboards, recording them, a list of keyboards with lights | Built | 1 |
| Arming several tracks at once, each with its own input | Built | 2 |
| Volume, pan, meters, several insert plugins per track | Built | 4 |
| Device view: each device's controls and live sound, fold, reorder, copy between tracks | Built | 4 |
| Icon toolbar and Mac menu bar | Built | 4 |
| Device racks: parallel chains inside one device, macro knobs | Planned | 4 |
| Open, save, export a mix | Built | 1 |
| Loop: choose a part, drag its ends, repeat a clip | Built | 2 |
| Waves and notes drawn while they are recorded | Built, app only | 2 |
| Count-in, punch, takes, hearing yourself | Planned | 2 |
| Autosave and recovery | Done: kept every few seconds, running takes included; offered back after a crash | 2 |
| 25 instruments: the synths, sampled and orchestral sounds, drum kit | Planned: same names and settings, so songs sound alike | 3 |
| 14 processors (1176, LA-2A, 670, Pultec, 1073, tape, echo, reverbs...) | Planned: same controls, matched to the page's output | 4 |
| Channel strip (trim, phase, low cut) and four-band EQ | Built, matched to the page's filters | 4 |
| EQ faceplates, two returns | Planned | 4 |
| Master channel with its own effects | Built (the page keeps them, but can't play them) | 4 |
| Console: tall channels and no timeline | Built, app only | 4 |
| Patch bay | Channel into channel built (Out on each strip, + Bus); the other cords planned | 4 |
| Move, trim, split, duplicate, copy and paste, mute, snap, zoom, waveforms, undo | Built | 5 |
| Fades, crossfades, stretch, clip volume, markers, choosing several clips | Planned | 5 |
| Import audio and MIDI by dragging | Planned | 5 |
| Piano roll: pitch, time, length, velocity, quantize | Built | 6 |
| Sheet music: write and edit notes, dynamics, articulations, slurs, with a theory check | Built, app only (the page keeps the marks) | 6 |
| Note list | Planned | 6 |
| Step sequencer, drum pads, loop library | Planned | 6 |
| Volume and pan automation | Planned, for plugins too | 7 |
| Loudness, stems, loop export, MIDI export | Planned | 7 |
| Print (bounce) a channel, a bus or the mix to a track | Built | 7 |
| Learning tools and lesson links on a channel | Planned: open the matching lesson | 7 |
| Share link | Stays on the web; save the song and open it there | - |

A row counts as built only when the same song gives the same result in both, checked by `tests/selftest.mjs`.
