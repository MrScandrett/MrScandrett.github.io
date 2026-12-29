# Music Lab Studio (Mac app)

Opens one Music Lab song, records MIDI keyboards and an audio interface, edits clips, and mixes with VST3 plugins. Website songs
(`.mlab.zip`) open here, and songs saved here open on the website with nothing removed.

## Build and test

```bash
software/music-lab-studio/build.sh
```

Add `--install` to put it in `~/Applications` with an icon on the Desktop.

Updates and the release steps are in [the software README](../README.md#updates). `--share` makes the zip behind the **Download for Mac** button on `music-lab.html`. It lives on this repository's GitHub releases
(`music-lab-studio-v<version>`), never in the site. A new version needs a new release with a source zip, and its number in the two
links and the size line on that page, and in `assets/js/pages/class-downloads.js`. The app is under the AGPL (`LICENSE`), so the source goes with every release.

Needs Xcode, CMake and Ninja. The first build downloads Tracktion Engine v3.2.0 with JUCE (about 250 MB) into
`~/Library/Caches/MusicLabStudio`, where the finished app also lands. Nothing built is stored in this repository.

```bash
node software/music-lab-studio/tests/selftest.mjs
```

Makes a song with the website's own code, runs the app without a window and measures the audio it writes. Add
`--effect X.vst3`, `--instrument Y.vst3`, or `--device "Pro Tools Audio Bridge 16"` (any device whose outputs feed
its own inputs) to test plugins and recording. Add `--chain` with all three to test the device view by itself; give it a
different device from any test running beside it. `--desk` runs only the console, routing, printing, live takes and sheet music, and
leaves pictures of each window in `--out`.

## How it is put together

- `SongFile`: the `.mlab.zip`. `project.json` is kept whole and only added to.
- `Session`: one open song on a Tracktion `Edit`: play, record, plugin, save, export. The window and the self-test both use it.
- `PianoRoll`: edits one clip's notes on its own copy, then hands the whole list to `Session::setNotes()`, so each change is one undo step.
- `ScoreView`: the same clip as sheet music in its own window, handed back through `Session::setScore()`. `Notation` (no window, no engine) turns notes into
  bars, rests, ties, beams and staves, spells them for the key, and does the theory check and next-chord ideas. `MusicGlyphs.h` is the Bravura
  music font as paths (`BRAVURA-LICENSE.txt`), written by `tools/make-glyphs.py`; never edit it by hand.
- `ChannelStrip`: trim, phase, low cut and EQ, the same filters as the website's. `ChannelPanel` is its knobs, shown on the console.
- `Playhead`: the line and handle over the timeline and the piano roll. `PlayClock` keeps it smooth between the engine's reports and in time with what is heard; never draw `position()` directly.
- `MainView`, `PluginWindow`: the window. `SelfTest`: the same actions from the command line.

Rules worth keeping:

- A plugin is checked in a separate process before it is loaded, so one that crashes there can't take the song down.
- A song supplies only a plugin's file name, looked up in the two standard VST3 folders. Never load a path from a song.
- Plugin settings live in the track's `pluginChain` with `state.host: "music-lab-studio"`.
- Inputs stay closed until one is chosen in Audio settings, and live monitoring is off to avoid feedback.

- The engine is rebuilt from `project.json`, never the other way round. Every edit calls `checkpoint()`, changes the JSON, then updates
  the track. Undo compares track and plugin ids: the same ones are updated in place, otherwise the song is built again.
- `Icons`: the toolbar pictures and `Tips`, the hover tips. A button keeps its words (VoiceOver and the tests use them); `icons::put()` changes only the drawing, and each one needs a tip.
- `MenuBar.cpp`: the menus at the top of the screen, part of `MainView`. An item presses the same button or key, so a new button needs an item there and nothing else.
- `DeviceView`: the selected track's sound and effects beside the mixer, one card each. A card asks `Session::devices()` for its plugin every time; never keep that pointer, since undo can close the song's engine.
- `Tap`: passes sound through untouched and keeps the last moment of it, one after every device, so each card draws its own output. `orderInserts()` is the one place that lays out sound, taps and effects.
- `Session::masterIndex` (-2) stands for the master wherever a track number is asked for. Use `at(i)` and `has(i)`, not `tracks[i]`, in anything the master can do.
- A channel's output is a website patch cable (`patchConnections`, `patchMain: false`) into another audio track. `canFeed()` refuses circles.
- **Print** renders a channel with everything that feeds it to a new track, mutes the original and puts the print on the same output, so the song
  sounds the same. It leaves out the master's fader and effects; printing the mix keeps them and mutes the print.
- Sheet music marks: a note keeps its printed length in `written` and its articulations in `marks`, while `duration` and `velocity` are what plays, so the
  website sounds the same without knowing the marks. Dynamics, hairpins and slurs live in the clip's `score`, in beats from the clip's start.
- The theory check only points things out and says why. It never changes a note by itself.
- Autosave: `SongFile::keep()` writes `autosave.json` beside the open song's recordings (never the user's own file) and `Session::recover()` brings
  it back. A lock file tells a crashed copy from a running one; folders without one come from older versions, so leave them alone. Tests
  use their own `SongFile::home`. `--takes` runs these tests, including killing the app in the middle of a take.
- Input changes reach the engine a moment late and would end a take that has just begun, so `startRecording()` makes a fresh playback context.
- While recording, `Session::followTakes()` fills each track's `live` (notes and a wave) for the lanes to draw. The clip itself is made when recording stops.
- Turning a control goes through `holdControl` / `turnControl` / `controlDone`, which makes one small undo step (a control and its old value) instead of a copy of the song.
- The first plugin entry of an instrument track is its sound; other entries are inserts, played in the order they are listed.
- macOS announces MIDI keyboards (`plugs` in `Session`). The engine's own scan switches itself off when macOS is slow, so don't rely on it.
  Its device list is rebuilt on every change, so the keys track is connected again each time.
- `Theme`: the web studio's `--daw-*` colors in six site themes. Amber means on, red means recording, in all of them.
- `AbletonLibrary` + `SampleInstrument`: plays the Ableton Live presets that are made of recordings.

### Ableton sounds

`AbletonLibrary` reads `.adg` and `.adv` files from Live's Core Library, the User Library and installed packs, and lists those whose
sound is all Simpler, Sampler or Drum Sampler. Operator, Wavetable, Drift, Meld, Analog, Tension, Collision and Electric exist only
inside Live, so presets using them are left out, and Live's effects, macros and modulation are not applied.

- **Never copy Ableton's recordings** into a song, this repository or the website: the license is for the owner of Live. A song
  stores only the preset's name, looked up inside the Ableton folders.
- `--ableton all` in the self-test loads every preset found.

## Live Choir

Click Choir in the console, or Track > Live Choir. `ChoirView` is the lesson's harmonizer screen for that channel, in its own window. The first change turns the effect on.

- `LiveChoir.h` is `assets/js/choir-processor.js` line for line. Change both together, then run `node software/music-lab-studio/tests/choir.mjs`
  (a few seconds, no app needed): it sings one take through each and compares them.
- Settings are the website's insert (`browser-live-choir`), always saved as mode 0 with its notes written out, so the web plays the same chord.
- **Use MIDI keys** sings what is held on a keyboard. Those notes are never saved or exported; `Session::playChoir()` only lays them over the song's chord.
- The demo vowel, microphone and loop are played by `ChoirAudition` beside the song, not through the track. Its takes go in the song's recordings folder.

## Guitar Pedalboard

Click Pedals in the console. Switch on a pedal to add the board to the track. The arrows change the signal order from left to right. With an amp installed, click Before amp or After amp to move the board. The native strip plays the first board and first amp before VST3. Other boards remain saved for the web. Drive and fuzz use different oversampling and tone filters on the two platforms.

## Guitar Amp

In the console click Amp on a track, then Enable or choose a preset. Gain drives the preamp. Master sets the processed level. The first browser guitar amp runs after EQ and before VST3. Additional amps stay in the song for the web. The web uses 4x oversampling while the native version runs at session rate, so driven tones can differ.

## Not in this version

See [PLAN.md](PLAN.md). In short: step sequencer, fades, sends, other website effects and automation (kept in the song, not heard; the app says which
tracks), website instruments (macOS's General MIDI sounds stand in), Audio Units, Intel-only
plugins, and hearing an audio input through plugins while recording. The app is signed for this Mac only.

## License

AGPL-3.0-or-later, because it is built on [JUCE](https://juce.com) (AGPLv3 or commercial) and
[Tracktion Engine](https://github.com/Tracktion/tracktion_engine) (GPLv3 or commercial). This covers
`software/music-lab-studio/` only.
