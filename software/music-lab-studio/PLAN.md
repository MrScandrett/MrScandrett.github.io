# Music Lab Studio: the plan

**Goal:** everything Music Lab does on the web, in a real app: easier to reach, faster, and with plugins, interfaces and long
recordings. A song always opens in both. The look stays Music Lab's: its themes, colored track heads and amber "on" lights.

## Phases

| | Phase | Done when |
|---|---|---|
| 1 | One song, one interface, one VST (built) | A VST is heard, exported and restored on reopening |
| 2 | Recording you can trust | 16 inputs for an hour with no gaps; a crash loses almost nothing |
| 3 | Live Choir (channel insert) | Built: the lesson's whole screen and sound, with MIDI chords and takes. Left: chords that change along the song. |
| 3 | Plugins and instruments | Search, local favorites, insert presets, chains and synchronous Audio Units implemented. Live host testing pending. |
| 4 | Mixer (faders, pan, meters and inserts built) | The web strip, sends and patch bay, plus groups, sidechains and oversampling for any plugin |
| 5 | Fast editing (move, trim, split, copy, snap, zoom and undo built) | Everything the web editor does, without the mouse if you like |
| 6 | Beats and notes (piano roll built) | Piano roll, step sequencer, pads and loops |
| 7 | Automation and finishing | Volume, pan and plugin moves; loudness; stems |
| 8 | Release | Signed for other Macs, updates, tested on old songs |

## Versioning and updates

The build stamps a source ID and automatic patch version. About and Help show the installed build and update status. Update and Restart checks for a newer signed release and follows the save-aware quit path. Desktop replacement and relaunch testing remains open.

## From the web page to the app

| On the web page | In the app | Phase |
|---|---|---|
| Guitar Pedalboard | First board per track, four independent switches, serial order, anywhere among the inserts. | 4 |
| 1176 FET | Mac rack insert with linked gain reduction, four ratios, ALL and parallel mix. | 4 |
| REDD.47 preset | Recall the web 6SN7 voicing in one undo step, preserving mix and bypass. | 4 |
| 6SN7 Tube Pre | One per track. Two biased stages, input treble, interstage bass, compensated drive, output and mix. | 4 |
| Guitar Amp | First amp per track, anywhere among the inserts after EQ. Four presets, tone controls, mix and bypass. | 4 |
| Transport, bar and time display, click | Built | 1 |
| Track heads, colors, mute, solo, ruler, themes | Built | 1 |
| Starter songs (Band, Beat, Singer-songwriter, Podcast) | Built | 1 |
| Computer keys and MIDI keyboards, recording them, a list of keyboards with lights | Built | 1 |
| Arming several tracks at once, each with its own input | Built | 2 |
| Volume, pan, meters, several insert plugins per track | Built | 4 |
| Device view: each device's controls and live sound, fold, reorder, copy between tracks | Built | 4 |
| VU meters and level lights: how hot each plugin in a chain is hit | Built, app only | 4 |
| Kaleido 8: two-engine pitch, delay, reverb and modulation unit | Built, the same sound as the website's. One per channel, not on the master yet. | 4 |
| Insert Rack: every insert as a rack unit, VST3 screens included, in any order | Built, app only | 4 |
| Spatial Mix: width in three bands, convolution rooms and distance | Built, app only. One per channel, not on the master yet. Built-in rooms only. | 4 |
| Advanced Dynamics: three-band compressor, transient shaper and de-esser | Built, app only. One per channel. | 4 |
| Advanced EQ: dynamic bands, mid/side and linear phase | Built, app only. One per channel. | 4 |
| Outboard rack: several 1176s, tapes, consoles and tube preamps on a channel, with A/B settings, modes and pre-fader sends | Built, app only. The web page may skip the extra units. | 4 |
| Monument 55 modular synthesizer with three CV routes | Built, app only | 3 |
| Icon toolbar and Mac menu bar | Built | 4 |
| Native plugin picker and insert presets | Mac only. Web retains native state, including AU identifiers. | 3 |
| Device racks: parallel chains inside one device, macro knobs | Planned | 4 |
| Open, save, export a mix | Built | 1 |
| Loop: choose a part, drag its ends, repeat a clip | Built | 2 |
| Waves and notes drawn while they are recorded | Built, app only | 2 |
| Count-in, punch, takes, hearing yourself | Implemented in Transport with audio comping in the clip menu. Pending live interface and long-session tests. | 2 |
| Autosave and recovery | Done: kept every few seconds, running takes included; offered back after a crash | 2 |
| 25 instruments: the synths, sampled and orchestral sounds, drum kit | Planned: same names and settings, so songs sound alike | 3 |
| 14 processors (1176, LA-2A, 670, Pultec, 1073, tape, echo, reverbs...) | Planned: same controls, matched to the page's output | 4 |
| Channel strip (trim, phase, low cut) and four-band EQ | Built, matched to the page's filters | 4 |
| Two post-fader sends and shared returns | Implemented with native wet effects. Audio verification pending. | 4 |
| Group routing and sidechain compression | Implemented on Mac. Web retains the compressor settings. | 4 |
| EQ faceplates | Planned | 4 |
| Master channel with its own effects | Built (the page keeps them, but can't play them) | 4 |
| Console: tall channels and no timeline | Built, app only | 4 |
| Patch bay | Channel into channel built (Out on each strip, + Bus); the other cords planned | 4 |
| Move, trim, split, duplicate, copy and paste, mute, snap, zoom, waveforms, undo | Built | 5 |
| Fades, crossfades, stretch, clip volume, markers, choosing several clips | Implemented. Group edits are within one track. Native UI verification pending. | 5 |
| Join clips: several audio or note clips into one | Built, app only. Checked by comparing exports. | 5 |
| Choose all, box selection, copy and paste of several clips on one track | Built, app only. Tested in the window. | 5 |
| Duplicate and reorder tracks | Built, app only. Tested in the window, with an Audio Unit. | 5 |
| Trim and fade to the playhead, fades on several clips, marker keys, go to end | Built, app only. Tested in the window. | 5 |
| Import audio and MIDI by dragging | Implemented. One new track per file, MIDI notes only. Native UI verification pending. | 5 |
| Live stage: performance keyboard, MIDI Learn, panic and low-latency buffer | Built, app only. Tested with simulated MIDI. Hardware and live timing are unverified. | 5 |
| Interface scaling, High Contrast, Reduce Motion and keyboard focus | Built, app only. VoiceOver is unverified. | 5 |
| Hear armed inputs through their effects | Built, app only. Tested without audio hardware. | 5 |
| Session metronome: beats, sound, level, accent and count-in | Built | 5 |
| Exact values on faders, pan, sends and rack knobs | Built, app only | 5 |
| Mix Meters, Spectrum Analyzer, Reference Studio, Monitoring Correction and Listening Environments | Built, app only. They change what you hear or see, never the export. | 7 |
| Harmony panel, scale steps, chord and interval reading, next voicing previews | Built | 6 |
| Two MIDI controller lanes, curves, playback and MIDI file exchange | Built | 6 |
| Workspaces: Compose, Perform, Record view, Mix and Master, with remembered panel sizes | Built, app only | 5 |
| X-Touch One control surface (Mackie Control) | Built, app only. Tested with simulated MIDI. Hardware and automation writing are unverified. | 5 |
| Timing panel, reversible grooves, gate, articulation and ruler looping | Built | 6 |
| Piano roll tools, stroke undo, note length and Option-drag copies | Built | 6 |
| Piano roll layout, pitch zoom, playback follow and detachable window | Built | 6 |
| Piano roll audition, chord transposition, velocity control and playback key lights | Built | 6 |
| Piano roll: pitch, time, length, velocity, quantize | Built | 6 |
| Sheet music: write and edit notes, dynamics, articulations, slurs, two voices, tuplets, meter changes and a full score, with a theory check | Built, app only (the page keeps the marks) | 6 |
| Note list | Planned | 6 |
| Beat Room, drum pads, loop browser and MIDI transforms | Compiled on Mac. Pattern tests passed. UI validation pending. | 6 |
| Volume and pan automation | Gain automation verified by rendering. Pan and hosted plugin curves still need device testing. | 7 |
| Loudness, stems, loop export, MIDI export | Meter, stems, loop length and MIDI checked with the Mac executable. Window checks pending. | 7 |
| Print (bounce) a channel, a bus or the mix to a track | Built | 7 |
| Export from the command line (`--export`) | Built: mix, loop, stems and MIDI, with a JSON report. Mac app only. | 7 |
| Learning tools and lesson links on a channel | Planned: open the matching lesson | 7 |
| Share link | Stays on the web; save the song and open it there | - |

A row counts as built only when the same song gives the same result in both, checked by `tests/selftest.mjs`.

## Modular console direction

Keep the selected channel in focus across the mixer, rack and meters. Use the existing Session as the single source of truth.

1. Put a meter bridge above the faders. Show channel peaks, held overloads and master headroom together. Selecting a meter should reveal its channel without changing the mix.
2. Dock the existing RackView beside the mixer. Keep the signal order visible with the instrument, strip and inserts. Preserve Option-drag copying and the existing limit of eight inserts. Allow the rack to detach for large plugin editors.
3. Give returns A and B their own strips next to the master. Show which tracks feed each return. Opening a shared effect should identify every affected channel before an edit.
4. Add a patch view for sends and sidechains. Highlight one signal path at a time, reject feedback loops and make each routing edit undoable.
5. Save workspace layouts separately from songs. A student can start with faders and meters, then reveal the rack and routing without changing playback.

Acceptance check for each view change: the same deterministic mix renders identically before and after changing layout. Test keyboard navigation and a 960 × 560 window.

## Phase 9 • Modular console

The console now has a bank of stereo peak meters with held readings, separate return faders, and a selected-channel patch panel. Dock rack uses the compact device chain. Rack opens the existing detached editor with full plugin screens. The layout file is local. Remaining work includes calibrated VU ballistics, cable graphics and live Mac window validation.

## Phases 10–14 • Harmonics and alias control

10. **Measure first.** Run tests/harmonics.cpp at 44.1, 48 and 96 kHz. At 48 kHz with a 6999 Hz sine at half scale and +12 dB drive, the TubePre second and third harmonics measure −34.8 and −15.8 dBc. The remaining signal after removing DC and all in-band harmonics measures −30.8 dBc. At +24 dB it reaches −19.1 dBc. This is a stress test, and the residual includes noise and numerical error. Extend coverage to GuitarAmp, Pedalboard, Kaleido and cascades. Add two-tone intermodulation, sweeps, silence, impulses and a high-rate filtered reference to identify foldback separately.
11. **Filtered oversampling.** Start with the pedal hard clip, overdrive and amp saturation. Compare 2× and 4× half-band FIR and polyphase IIR against the reference. Replace the tube preamp's linear midpoint and box average only after matching the tone and DC filters at the internal rate. Allocate in prepare, compensate latency on the dry path and report it to the host. Check bypass, parallel returns and offline render alignment. Aim for at least 15 dB less residual on the hot 7 kHz test without losing more than 1 dB of the intended low-frequency H2 and H3.
12. **Nonlinear models.** Compare first-order antiderivative antialiasing on isolated memoryless clipping curves, including a stable near-equal-input branch. Measure high-frequency rolloff and fractional delay. Keep filters and feedback outside the approximation. Tune bias, asymmetric clipping and gain-dependent sag independently using harmonic ratios, attack/recovery and loudness-matched listening.
13. **Quality and compatibility.** Benchmark live and offline modes at 64, 128 and 512 frames. Measure worst-case block time with 1, 8 and 32 inserts. Preserve legacy model versions for old songs. Store explicit quality per insert, avoid double oversampling hosted plugins and switch rates only when the graph can be safely rebuilt.
14. **Teaching and verification.** Add a rack analyzer that marks the fundamental, intended harmonics and predicted folded frequencies for a single test tone. Offer level-matched bypass and a difference monitor. Repeat the benchmark on web and Mac, including sample-rate changes, stereo nulls, automation and exported stems.

References: [JUCE Oversampling](https://docs.juce.com/develop/classjuce_1_1dsp_1_1Oversampling.html) and [Bilbao et al., Antiderivative antialiasing for memoryless nonlinearities](https://www.research.ed.ac.uk/files/34115216/bilbao_pdf.pdf).

### Phase 11 implementation notes

Linear-phase Blackman-windowed FIR halfbands are active on the four supported drive processors. The first stage uses 129 taps and the inner stages use 49 taps. At 48 kHz, 6999 Hz input and +24 dB drive, the tube residual in dBc was −19.1 (legacy), −21.7 (2x), −39.2 (4x) and −68.9 (8x). At 999 Hz and +24 dB drive, 4x preserved H2 and H3 to the displayed 0.1 dB precision. The hot high-frequency case still produces measurable foldback.

Next compare against a high-rate reference and an IIR implementation at equal CPU load. Test intermodulation, edge-of-band attenuation, cascaded inserts and continuous live automation. Keep ADAA as a separate experiment for the memoryless clipping stages.

### Phase 12 • Dynamic triodes and antiderivative antialiasing

Implemented 6SN7 bias, envelope-driven shift, linked supply sag, recovery and optional first-order antiderivative antialiasing for both tube stages and both drive pedals. Added searchable offline version history in Help and About.

At 48 kHz, 6999 Hz input, +24 dB drive and 4x oversampling, the residual measured −39.2 dBc in Classic, −36.3 dBc in Dynamic and −52.4 dBc in Dynamic + ADAA. At 999 Hz, +12 dB drive and 4x, the dynamic models both measured H2 at −28.2 and H3 at −12.9 dBc. These measurements describe this test signal. They do not establish perceptual quality or a universal reduction in aliasing. Further work includes two-tone IMD, listening comparisons and Phase 13 CPU profiling.

## Phase 13 • Playback performance and latency

Added session playback limits, persistent insert pins and a performance window. Removed redundant transfer evaluations and intermediate buffer copies. Fixed and Tracking produced identical PCM in the 4× export regression test.

The 48 kHz offline stereo dynamic tube + ADAA benchmark measured a median 14.3% reduction in mean processing time across 27 workloads. Eight inserts at 4× averaged 0.864 ms per 128 frames, down from 1.001 ms. At 8× the worst block took 2.682 ms against a 2.667 ms budget. Live device and monitoring tests remain necessary.

## Phase 14 • Output transformer and two-tone measurements

Core adds independent channel hysteresis and frequency-dependent saturation. The zero setting reproduced all 216 previous harmonic measurements. At 48 kHz and 4× oversampling, moving Core from 0% to 100% reduced the 60 Hz fundamental by 4.07 dB and the 600 Hz fundamental by 0.17 dB in separate two-tone tests. With 60 Hz and 7 kHz, the 6880 Hz sideband rose from −12.04 to −9.40 dBc relative to the high tone. These results characterize the model only.

## Phase 15 • Console Sum

The insert processes the existing routed sum or a single channel. It combines drive-compensated soft saturation, 6.5 kHz low-pass stereo coupling and deterministic channel tolerances. tests/console-sum.cpp measures a left-only 0.5 peak sine after settling. At 48 kHz, 4×, 1 kHz, 6 dB drive, 35% tolerance and −60 dB coupling, right RMS relative to left measured −59.57 dB. The leakage ratio is measured after saturation, so it changes with drive. The test includes silence isolation, identity consistency and block segmentation.

## Phase 16 • Stereo tape

tests/tape-machine.cpp measures the settled final 250 ms of a half-second sine at 0.5 peak. The CSV covers three rates, four oversampling factors, three tape speeds, two drive levels, three bias positions and five tones. H3 is blank when the third harmonic falls outside the output band.

At 48 kHz, 4×, +6 dB drive, neutral bias and +2 dB bump, 12 kHz gain was −4.90, −2.50 and −1.43 dB at 7.5, 15 and 30 ips respectively. At 15 ips and 1 kHz, changing Drive from +6 to +18 dB increased H3 from −34.34 to −15.67 dBc. Separate assertions check stereo motion, noise, bypass, dry mix and repeatability across block sizes.

## Phase 17 • Analog rack hardware

The rack draws four metal faceplates, stereo output meters and a tape transport from JUCE primitives. The meter display reads the existing post-insert probes without resetting their peaks. The rack timer advances the reels without audio processing or new plug-in state. The standalone rack test writes Tape-Rack.png with simulated left and right probe levels of −18 and −24 dBFS and checks transport speed and bypass.

## Phase 18 • Mixing console

Added a recallable fader view, channel rack shortcuts, safe destination jacks and stereo peak markers. The master bridge applies the same gain correction as the master strip. Layouts saved by the four-switch deck continue to load with Faders off. The desk suite checks travel, layout recall within the view, routing to Master, undo and compact patch and dock layouts.

## Phases 20–29 • Console, patch bay and control room

Drawn console and rack hardware, sends on the strip, a master VU pair and bridge, drag-to-patch cables, a jog wheel and a Control Room for the live output only. The website has the same bridge, banks, jog wheel, patch panel and room in `src/music-daw/`. Desk, rack and VU tests cover the Mac side; `tests/music-*.test.mjs` cover the web side.

### Studio Engineer phase 2
Live listening in View → Spectrum Analyzer for the master or two selected channels. Reuses strip and monitor feeds. See tests/engineer-analysis.cpp. Automatic parameter changes and command interpretation remain separate.

### Studio Engineer phase 3
View → Studio Engineer opens the local command bar on the selected channel. Tests cover parsing and the session via --selftest --engineer with the standard fixture and --audio-track 2.

### Studio Engineer phase 4
Monitor-only matched three-second captures and selective undo. See tests/engineer-audition.cpp.

### Studio Engineer phase 5
Three-second measured starting balance, gain staging, lead vocal and headroom commands. Grouped undo and selective history. Tests in tests/engineer-mix.cpp and --selftest --engineer.

## Phase 19 follow-up • X-Touch One

Volume and pan follow Session automation via Mackie Control. The desk suite uses simulated fader touch, pitch wheel, release and relative encoder messages to test protected Read, Touch, Latch, feedback, export and undo. A physical X-Touch One still needs testing.
