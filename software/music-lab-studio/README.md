# Music Lab Studio (Mac app)

Opens one Music Lab song, records MIDI keyboards and an audio interface, edits clips, and mixes with VST3 and Audio Unit plugins. Website songs
(`.mlab.zip`) open here, and songs saved here open on the website with nothing removed.

## Version and updates

The window title shows the installed version. **Music Lab Studio → About** includes the source fingerprint and the latest check from this session. **Help** also shows the update status. Studio checks daily when launched unless automatic checking is disabled. **Check for Updates** asks before downloading. **Update and Restart** authorizes one newer signed release, then uses the normal save prompt before quitting. Finish recording and exporting first. Canceling quit leaves the verified update staged for the next quit.

The updater compares against the published list. Local builds can be ahead. An older published version never replaces a newer build. Copies in read-only locations may require moving the app to Applications.

## Build and test

```bash
software/music-lab-studio/build.sh
```

Add `--install` to put it in `~/Applications` with an icon on the Desktop.

Updates and the release steps are in [the software README](../README.md#updates). `--share` makes the zip behind the **Download for Mac** button on `music-lab.html`. It lives on this repository's GitHub releases
(`music-lab-studio-v<version>`), never in the site. A new version needs a new release with a source zip, and its number in the two
links and the size line on that page, and in `assets/js/pages/class-downloads.js`. The app is under the AGPL (`LICENSE`), so the source goes with every release.

Needs Xcode, Python 3, CMake and Ninja. The first build downloads Tracktion Engine v3.2.0 with JUCE (about 250 MB) into
`~/Library/Caches/MusicLabStudio`, where the finished app also lands. Nothing built is stored in this repository.

```bash
node software/music-lab-studio/tests/selftest.mjs
```

Makes a song with the website's own code, runs the app without a window and measures the audio it writes. Add
`--effect X.vst3`, `--instrument Y.vst3`, or `--device "Pro Tools Audio Bridge 16"` (any device whose outputs feed
its own inputs) to test plugins and recording. Add `--chain` with all three to test the device view by itself; give it a
different device from any test running beside it. `--desk` runs only the console, routing, printing, live takes and sheet music, and
leaves pictures of each window in `--out`.

If macOS cannot launch bundles in the test environment, pass `--standalone --app "/path/to/Music Lab Studio.app/Contents/MacOS/Music Lab Studio"`.
This copies the executable to a fresh test directory. When no monitor is available the score runs offscreen and the Choir window and insert menus are skipped.
Before publishing, open the actual bundle on a Mac, check those windows and audition playback through a real device.

When Apple's General MIDI synth is unavailable, Studio uses basic synthesized keys and percussion for stand-in tracks.
The song retains its instrument assignments. These temporary sounds will differ from the website and the Mac synth.

To check Phase 1 alone, run `node software/music-lab-studio/tests/selftest.mjs --phase1 --effect "/path/to/Effect.vst3"` from the repository root.
Choose an audible effect such as a delay. The test compares the isolated audio burst against the dry export before and after reopening,
then checks that a web resave preserves the VST3 state. It skips the separate desk and takes suites.

## Automation and exports

Select a track and open **Track → Automation lanes**. Choose volume, pan or a loaded plugin parameter.
Click to add points, drag to edit and right-click to delete. Snap rounds times to sixteenths. Close the window
and use Undo to reverse edits. Volume uses linear gain, with 100% at unity. Plugin lanes use normalized values
and travel through the web editor without playback there. The grid labels are bar numbers.

**File → Export WAV** reports integrated LUFS and sample peak after writing. The meter does not normalize the mix
or estimate intersample peaks. **Export loop as WAV** uses the enabled loop range without the normal two-second tail.
**Export stems by output** writes aligned 24-bit files for channels feeding the master, including their upstream groups.
Shared returns and master processing are excluded. Cross-group sidechains may differ from the full mix.
**Export MIDI** writes Type 1 at 960 ticks per quarter with tempo, meter and instrument notes. Muted clips are skipped.
Channel mute and solo are mixer settings. Audio and plugin states are outside the MIDI file.

### From the command line

```bash
"$HOME/Applications/Music Lab Studio.app/Contents/MacOS/Music Lab Studio" --export song.mlab.zip --wav mix.wav --report report.json
```

Opens the song without a window, waits for its plugins, and writes what you ask for with the same code as the File menu. It can run
while the app is open, unpacks the song in a temporary folder, and never writes to the song. The Mac has to be logged in.

| Option | |
|---|---|
| `--wav FILE`, `--loop FILE`, `--stems FOLDER`, `--midi FILE` | What to write; at least one. The stems folder must be new. |
| `--report FILE` | How it went, as JSON: files with length, LUFS and peak, `notes`, and `missing` sounds |
| `--rate HZ` | 48000 unless given. The File menu uses the sound card's rate instead. |
| `--settle SECONDS` | Extra time after plugins open, for those that load sounds late: 2 unless given |
| `--timeout SECONDS` | How long plugins may take to open: 300 unless given |
| `--allow-missing` | Export even if a sound or plugin is missing |
| `--force` | Replace files that are already there |

Exit codes: 0 done, 1 failed, 2 wrong options or a file in the way, 3 a sound or plugin is missing and nothing was written.
Use `--report` in scripts, because plugins print their own messages too. `notes` also lists website instruments and effects this app plays differently
or not at all; those don't stop an export. `selftest.mjs --export` tests only this; add `--instrument Y.vst3` for a song that plays a plugin,
and `--ableton "Core Library/…/Name.adg"` for one that automates an Ableton sound.

## Editing the arrangement

Drag audio or MIDI files onto the timeline to add one track per file at the snapped drop position.
**File → Import Audio or MIDI** starts at the playhead. Mono and stereo audio is copied to a 24-bit WAV.
Beat-based MIDI files import as one piano clip per file, combining notes across tracks at the project tempo.
Program changes, tempo maps, controller messages and pedal data are not imported.

Shift-click clips on one track to select a group, drag across an empty part of the lane to choose the clips the box touches, or
press Command-A for every clip on the track. A group stays on one track. Copy, cut and paste work on the group: the earliest clip
lands on the playhead and the others keep their distance. Drag to move, press Command-D to duplicate or use the context menu
to mute, unmute or delete the group. Each group operation is one undo step. Click empty space to clear the selection.

Command-[ and Command-] trim the chosen clips to the playhead. With Shift they set a fade in to the playhead or a fade out from it.
Command-F sets the same fades on every chosen audio clip and Shift-Command-F crossfades. Press M to drop a marker on the grid, also
during playback. Option-Left and Right go to the previous and next marker, Option-Return to the end of the song. Option-Command-A and
Option-Command-S add an audio or instrument track, Shift-Command-I imports.

Drag a track up or down by its name to reorder, or press Option-Command-Up or Down. Plugins stay open and playback goes on, for Undo
too. **Duplicate Track** (Shift-Command-D) copies clips, sound, effects, automation, sends and output to a new track below. Each
plugin in the copy is opened as its own instance with the settings it has at that moment. The copy isn't armed for recording.

**Join clips** (Command-J, the Edit menu or the group's context menu) turns the chosen clips into one. Audio is mixed to a new
recording with each clip's level, fades, gaps and overlaps. Track effects, volume and automation stay live on the track. A split
that is joined again has no mark at the cut. Notes and sheet music marks merge into one note clip. Muted clips must be unmuted or left
out. Undo brings the originals back. `--join` runs only its tests.

Right-click a single audio clip for gain, fades or pitch-preserving stretch. Stretch renders a new copy of the audible
source range at 50–200% length using WSOLA. Short transients and dense chords may sound different.
To crossfade, right-click the earlier of two overlapping clips. A cut with trimmed source available can crossfade
without moving either performance. Right-click the ruler to add, rename, jump to or remove a section marker.

## Mixer routing on Mac

In the console, open **Out → Sends, returns and sidechain**. Start playback first to adjust the mix by ear.
A and B are post-fader, post-pan sends. The dry signal continues to the channel output. Each shared return goes to the master.
Set A to hall or studio reverb, B to echo, or choose chorus on either. Return type and level affect every channel using that bus.
Studio uses Tracktion processors with native presets, including a 300 ms echo. Web-specific effect parameters are preserved
when the type stays the same, but the sound can differ. Full mix exports include returns. Individual channel prints exclude the shared returns.

For ducking, open the bass channel and choose a separate kick track as the trigger. Start at −24 dB and 4:1.
The compressor follows the inserts and precedes the fader. The web editor retains this setting without applying it.
Use **Out → Group channels on a new bus** to move several outputs under one fader. The new bus feeds the master.
One Undo restores the previous outputs. Selecting a return effect or grouping channels changes the shared mix.

## Finding plugins and reusing effects

Open the sound or insert picker to refresh the installed list. **Search plugins** filters by name.
**Edit favorites** toggles a checkmark for each plugin on this Mac. VST3 discovery includes vendor subfolders.
Audio Units come from the system registry and exclude units requiring asynchronous instantiation (AUv3).
Studio checks a selected plugin on demand. It does not open every installed plugin at launch.

Use the insert menu to save a single effect or a chain of inserts. The instrument, channel EQ and fader stay separate.
**Append preset or chain** adds the effects in order. A duplicate built-in or missing plugin stops the operation before
it starts. If a plugin fails during loading, Undo removes the partial chain. **Manage presets in Finder** opens the
local preset folder for renaming or deleting files. Presets contain settings only. Other Macs need the plugins installed.

## Recording another pass

In Transport choose no count-in, one bar or two bars. For a repair, drag across the phrase, press Command-L and enable
**Punch In and Out at Loop**. Arm the track and press R. Recording stops after one pass. Press R again for another pass.
For input monitoring, put on headphones first and enable **Monitor While Recording** in Transport. Disable direct monitoring on
the interface if you hear an echo. Monitoring defaults to off.

Right-click overlapping audio and choose **Use overlapping take**. An active loop limits the choice to the intersection
with the loop (**Use take inside loop**). The check marks indicate unmuted clips. Command-Z undoes a choice.
The song keeps the original audio files. Separate clips refer to the sections before, inside and after the edit.

## How it is put together

- `SongFile`: the `.mlab.zip`. `project.json` is kept whole and only added to.
- `Session`: one open song on a Tracktion `Edit`: play, record, plugin, save, export. The window and the self-test both use it.
- `PianoRoll`: edits one clip's notes on its own copy, then hands the whole list to `Session::setNotes()`, so each change is one undo step.
- `ScoreView`: the same clip as sheet music in its own window, handed back through `Session::setScore()`. `Notation` (no window, no engine) turns notes into
  bars, rests, ties, beams and staves, spells them for the key, and does the theory check and next-chord ideas. Notes exactly on the grid are shown as written; played ones are read for the plainest rhythm nearby (only the page changes, never the notes). `MusicGlyphs.h` is the Bravura
  music font as paths (`BRAVURA-LICENSE.txt`), written by `tools/make-glyphs.py`; never edit it by hand.
- `InsertUnit`: one of the app's own effects (Live Choir, Pedalboard, Guitar Amp, Kaleido 8) as an insert, so it can stand anywhere among the VST3s. One of each per channel;
  its id is its website type, and its place is its place in the song's `effects`. A VST3 keeps `state.place`, the number of `effects` before it; without one it comes after them all.
- `Kaleido.h`: Kaleido 8's sound, a port of `assets/js/kaleido-dsp.js`. Change the website's file first, then this one. `KaleidoTables.h` is written by
  `node tools/make-kaleido.mjs`; never edit it by hand. `node tests/kaleido.mjs` proves both make the same sound.
- `RackView`: the Insert Rack. Its look is our own: flat cards in the app's theme on a signal line in the channel's color. Don't make it look like another program's rack. It draws `Session::devices()` and asks for it again after every change. A plugin has one screen, so the rack gives it up (`letGo`)
  before its own window opens or the plugin is closed.
- `ChannelStrip`: trim, phase, low cut and EQ, the same filters as the website's. `ChannelPanel` is its knobs, shown on the console.
- `Playhead`: the line and handle over the timeline and the piano roll. `PlayClock` keeps it smooth between the engine's reports and in time with what is heard; never draw `position()` directly.
- `MainView`, `PluginWindow`: the window. `SelfTest`: the same actions from the command line.

Rules worth keeping:

- A plugin is checked in a separate process before it is loaded, so one that crashes there can't take the song down.
- Resolve saved VST3 filenames against the standard plugin folders and Audio Unit identifiers against the system catalog. Never load a path from a song.
- Plugin settings live in the track's `pluginChain` with `state.host: "music-lab-studio"`.
- Inputs stay closed until one is chosen in Audio settings, and live monitoring defaults to off to avoid feedback.

- The engine is rebuilt from `project.json`, never the other way round. Every edit calls `checkpoint()`, changes the JSON, then updates
  the track. Undo compares track and plugin ids: the same ones are updated in place, otherwise the song is built again.
- `Icons`: the toolbar pictures and `Tips`, the hover tips. A button keeps its words (VoiceOver and the tests use them); `icons::put()` changes only the drawing, and each one needs a tip.
- `MenuBar.cpp`: the menus at the top of the screen, part of `MainView`. An item presses the same button or key, so a new button needs an item there and nothing else.
- `DeviceView`: the selected track's sound and effects beside the mixer, one card each. A card asks `Session::devices()` for its plugin every time; never keep that pointer, since undo can close the song's engine.
- `Tap`: passes sound through untouched and keeps the last moment of it, one after every device, so each card draws its own output. `orderInserts()` is the one place that lays out sound, taps and effects.
- `Probe` measures one point of a channel for the VU meters and lights. Every `Tap` has one and the strip has two. `Session::stages()` lists a channel's steps with the
  probe going in and coming out; ask again each time, as with `devices()`. Only `readProbes()`, run by the window's timer, may read them.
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
- A clip recorded at another sample rate than the interface's needs the engine's clean converter. `Session::matchRate()` chooses it, and
  `matchRates()` chooses again when the interface changes rate. The engine's default one distorts, so never leave a new kind of clip on it.
- `Session::watchForGaps()` reads the interface's dropout count during a take with sound and leaves a warning in `notes` until the next take.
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

## Insert Rack

**Rack** in the toolbar, or **Insert Rack...** in the menus, shows the selected channel's inserts from top to bottom in the order the sound runs. Drag a unit by its header or use its arrows to
reorder it; drop it on a channel at the right to move it there, or hold Option to copy it. VST3s show their own live screens. One that is wider than the rack
offers to widen it. `selftest.mjs --rack --effect X.vst3` tests only this; add `--device` to move units while the song plays.

### Studio-only processors

Add these from the rack. Each is one per channel, saves in the track's `effects` under its type, and is left alone by the web page. Neutral settings and bypass change no sample of an export.

- **Spatial Mix** (`SpatialMix`, `SpatialPanel`; `studio-spatial`): width in three bands, a convolution room (Booth, Chamber or Hall) and distance. 100% width keeps the stereo as it was, and
  it can't make stereo from a mono sound. Low width 0% puts the bass in the middle. Reverb starts at 0%. The rooms are made by the app, so they need no files; it can't load impulse responses yet.
  The bands must add up to the side signal exactly, and the pre-delay must rest on whole samples: between two, it dulls the room.
- **Advanced Dynamics** (`AdvancedDynamics`, `DynamicsPanel`; `studio-dynamics`): a three-band compressor with a filtered internal key, punch and sustain, and a de-esser.
- **Advanced EQ** (`AdvancedEQ`, `EQPanel`; `studio-advancedEQ`): four bands that can also duck, on stereo, mid or side. It always adds 512 samples of delay, so take it out while tracking.

1176, Tape Machine, Console Sum and 6SN7 can stand on a channel more than once. Their ids are the type, `@` and 32 hex digits; use `InsertUnit::model()` to get the type back.

## VU meters

The light beside each plugin shows the level going in: green is healthy, amber is within 6 dB of 0 dBFS, and red went over and stays lit until Play or **Clear**.
Click the light or right-click the plugin (or Choir, Pedals or Amp in the console) for `VuView`: needles, exact peaks, and the whole chain. A device card's old
right-click menu is its **Plugin menu** button. The meters see what goes in and comes out of a plugin, not what happens inside it.
`selftest.mjs --vu --effect X.vst3` tests only this.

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

See [PLAN.md](PLAN.md) for remaining work, including additional web processors, instrument matching, AUv3 and Intel-only plugins.
This development build is signed locally.

## License

AGPL-3.0-or-later, because it is built on [JUCE](https://juce.com) (AGPLv3 or commercial) and
[Tracktion Engine](https://github.com/Tracktion/tracktion_engine) (GPLv3 or commercial). This covers
`software/music-lab-studio/` only.

## Modular console

Open **Console** (Shift-Command-C). Select a stereo meter to focus a channel. The number holds its highest reading in dBFS until **Clear peaks**. Select another channel strip to bring its meter bank into view.

- **Patch** changes the selected channel's output, post-fader sends and sidechain trigger. The menus exclude feedback paths. For threshold and ratio, use the channel's Out menu.
- **Returns** controls A and B for the whole mix. Hover over the feed count to see which channels share each effect.
- **Dock rack** shows the selected channel's compact device chain in place of Patch. Open **Rack** for the detached plugin editor. Closing it restores the dock when enabled.

The four view switches are saved in the local console layout file. Routing and effect edits belong to the song.

## 1176 FET insert

In the Mac Insert Rack, choose **+ 1176 FET**. Start at 4:1 and raise Input until the GR meter reads 3–6 dB on peaks. Match the bypassed level with Output. Attack is in microseconds and release in milliseconds, with lower values responding faster. Mix runs from 0 (dry) to 1 (processed). Double-click a dial to reset it.

This behavioral model uses linked peak detection before the output control. The fixed threshold is calibrated to −18 dBFS. ALL approximates all-buttons operation with a lower threshold, harder knee and saturation. No transistor or transformer tolerances are simulated.

## Phase 11 • Insert oversampling

Stop the transport and open **Transport → Insert oversampling**. The setting follows the song through save, reopen, undo and redo. New desktop songs use **4x Balanced**. Projects without the field use **Legacy**, including the original tube preamp midpoint interpolation. The browser preserves the selection but runs its own audio engine.

| Mode | Added frames per affected insert | Milliseconds at 48 kHz |
|---|---:|---:|
| Legacy | 0 | 0 |
| 2x Low CPU | 64 | 1.33 |
| 4x Balanced | 76 | 1.58 |
| 8x High quality | 82 | 1.71 |

The tube preamp, guitar amp, pedalboard and FET compressor process at the chosen internal rate during playback and export. Each stage filters before and after the processor. The oversampler filters the difference between the processed and interpolated signals, then adds it to an exactly delayed dry path. Tracktion receives the latency for parallel-path alignment. The delays add up in a chain. For live monitoring choose 2x or Legacy if the CPU or monitoring delay becomes a problem. Live Choir, Kaleido and external plugins keep their own processing rates.

Run these from the Music Lab Studio source directory:

```sh
c++ -std=c++20 -O2 tests/filtered-drive.cpp -o /tmp/ml-drive && /tmp/ml-drive
c++ -std=c++20 -O2 tests/harmonics.cpp -o /tmp/ml-harmonics && /tmp/ml-harmonics
node tests/selftest.mjs --rack
```

The spectral test uses a half-scale sine, a second of settling and 16,384 coherent samples. Residual is the total remaining power relative to the fundamental after removing DC and in-band harmonics. It also includes noise and numerical error. This metric does not measure perceptual quality or isolate every alias.

## Checking the audio math with Lean

```bash
npm run check:audio-proofs
```

Run it from the repository root after changing a formula. It takes a few seconds and needs elan (`brew install elan-init`), but not Mathlib. Deploys and app builds don't run it.

`proofs/*.lean` holds copies of the algebra in the compressor, loudness meter, mixing, filters, reverb and curves, with a proof of what each should do at every setting. Each copy quotes its C++ under `Copied from src/File.h:`. The check fails if Lean rejects a proof, if a proof skips a step, or if the quoted C++ is no longer in that file (spacing doesn't matter). When the C++ changed on purpose, update the Lean formula first, then the quote.

To add one, put the quote, a `def` that mirrors the code, and a theorem with a one-line `/-- note -/` in the file it fits. The note is what the check prints.

Lean checks the formulas with exact numbers. It can't see rounding, a copying mistake in the `def`, or whether a constant matches a published standard. The C++ tests in `tests/` still cover those. Formulas that rest on `tanh`, `log`, `exp` or `tan` would need Mathlib and aren't included.

## Automatic version numbers

Use build.sh for a stamped build. The CMake version is the minimum. Raise that minimum for a planned minor or major release. The patch number advances when Studio sources or updater inputs change. An identical rebuild reuses the same unpublished number. The script checks the local version ledger, installed copies, available release tags and repository feed. Keep the same build cache across release builds. Independent machines with unpublished changes can allocate the same number, so use one release cache and sync tags before publishing.

The version and source ID are stamped before signing. Use the version printed by build.sh for the GitHub tag. Publication and signing the update list remain explicit steps in the software README.

Run `python3 -B tests/versioning.py` for allocation tests. From the checkout, run `tests/check-update.sh "/absolute/path/to/Music-Lab-Studio-Mac.zip"` to check the signed feed and candidate without installing. The offline check uses the candidate hash locally. The published hash is checked separately by release.mjs. Use the shared updater test on a logged-in desktop to verify replacement and relaunch.

## Phase 12 • Analog controls

In **Rack → 6SN7 Tube Pre**, select a triode model. **Classic** preserves the previous transfer function. **Dynamic** adds a level-dependent operating point and shared supply response. **Dynamic + ADAA** averages each nonlinear transfer between adjacent samples to reduce folding at hard drive settings. This can soften high frequencies, especially at lower oversampling factors. Try 4x and compare at equal perceived volume.

- **Bias** sets the direction and amount of clipping asymmetry. Start at zero with Shift at zero, then listen to the change as you raise Bias.
- **Shift** moves the operating point with recent signal level independently in each channel.
- **Sag** reduces the available headroom during loud passages. Both channels share the simulated supply.
- **Recovery** sets its release time in milliseconds. After one time constant, about 37% of a previous load remains in silence.

The **Drive / Fuzz ADAA** switch on the pedalboard affects Honey Drive and Velvet Fuzz. Tremolo, echo and hosted plugins are unchanged. New inserts use ADAA by default. Older saved inserts without these settings open with the original curves. The browser preserves these parameters. The new processing runs in the Mac app.

The model is a behavioral approximation. It has no measured hardware calibration. Run `c++ -std=c++20 -O2 tests/analog.cpp -o /tmp/ml-analog && /tmp/ml-analog` to check the transfer curves, recovery, isolation, block boundaries and bypass. The harmonic test now compares all three models.

## Finding the update log

Open **Help → Version History** or **Music Lab Studio → About → Version History**. Search the offline list for a version, phase or feature. Older development builds shared version 0.2.0, so those changes are grouped by phase.

Release notes live in the entries at the top of `src/VersionHistory.h`. Add an entry for each significant feature, newest version first. Keep earlier entries under the version that shipped them and check that the new heading matches the version printed by build.sh. Version numbering is automatic. The feature descriptions are curated.

## Phase 13 • Playback quality

Open Transport → Audio Performance to see device load, dropouts, buffer timing and selected channel insert delay. Insert delay covers Studio's oversampling filters only. It excludes device and external plug-in delays.

Transport → Playback quality defaults to Fixed. Tracking caps unpinned oversampling at 2×. Adaptive uses buffer size, load and dropouts to choose a ceiling, applying changes when stopped. These modes last for the session. For a specific tone, select a supported insert and pin its rate in Transport → Insert oversampling. Pins stay with the song and apply to exports. Exports ignore temporary playback limits.

Run tests/compare-performance.py with baseline and current performance.cpp executable paths to compare offline processing time on the same machine.

## Phase 14 • Output transformer

Rack → 6SN7 Tube Pre → Core works in all three modes. Start at 25% with a bass-rich signal. Match loudness with Output when comparing. Double-click Core to return to zero, the default for old and new tracks.

After the second triode, a leaky integrator estimates low-frequency magnetic flux. A play operator retains magnetic history across reversals. Together these reduce gain on large bass swings and can modulate higher notes. This is a normalized behavioral model without calibration to a specific physical transformer. It runs at the existing insert rate before DC removal and output trim.

Run tests/transformer.cpp using the command in its header. The two-second input combines 60 or 600 Hz at 0.4 peak with 7 kHz at 0.1 peak. The final second measures the whole preamp in Dynamic + ADAA at +6 dB drive. H3 is relative to the low tone. Sidebands are relative to the high tone. Compare against Core 0% to account for the triodes.

## Phase 15 • Console Sum

For group saturation, route tracks to a shared bus, open that bus in Rack and add Console Sum after the other inserts. On an individual track it colors just that channel. Existing songs use their original routing and sound until you add the insert.

- Drive sets soft saturation on the signal arriving at this point in the chain. Start at 6 dB.
- Bleed feeds a low-pass filtered copy of each stereo side into the other before saturation. The default is −60 dB. Set −90 dB for off. It never reads audio from unrelated tracks.
- Tolerance applies small, repeatable gain and treble offsets derived from the track ID and stereo side. Zero gives matched responses.
- Trim adjusts processed level for loudness comparisons. Mix blends dry (0) to wet (1).

Use Transport → Insert oversampling to pin a quality level. The Mac app processes this insert. The web editor keeps the settings. The model approximates line-stage behavior and has no physical hardware calibration.

## Phase 16 • Tape Machine

Open a track or bus rack and add Tape Machine. Start at 15 ips with 6 dB Drive and 2 dB Bump. Use Trim for loudness matching and Mix for parallel processing. Double-click a knob to restore its default.

- Speed changes the playback head resonance and treble roll-off. At 7.5, 15 and 30 inches per second the resonance centers are 42, 72 and 115 Hz. Speed leaves project tempo and pitch unchanged.
- Drive controls soft saturation. Positive Bias increases saturation and rolls off more highs. Bump sets the playback head boost.
- Wow and Flutter modulate a shared stereo delay at 0.63 and 8.7 Hz. The controls set depth in percent of their ranges. Both start at zero. Blending with dry audio while modulation is active can produce comb filtering.
- Hiss starts off at −100 dB. Raising it adds filtered noise with a repeatable track seed, including during silence. Lower it fully to turn it off.
- Use Transport → Insert oversampling to pin processing quality. The Mac app processes Tape Machine. The web editor preserves its parameters.

This is a behavioral effect without hardware calibration. Existing projects need no migration.

## Phase 17 • Analog rack hardware

Open the Insert Rack and unfold Tape Machine, Console Sum, 1176 FET or 6SN7 Tube Pre. The two illuminated needles show left and right output after that insert. A sine peaking at −18 dBFS settles at 0 VU. Use the header peak bar to check transients and the dedicated VU window for more detail. Bypass dims the lamps and parks the needles.

Tape Machine reels rotate during playback and recording. Their speed follows the selected inches per second. The reels are transport indicators with fixed winding sizes, so they do not estimate tape remaining.

## Phase 18 • Mixing console

Open Console with Shift–Command–C. Choose Faders to hide the front end and insert list while keeping pan, channel switches, routing and rack access. Choose it again to restore the full strips. The console remembers this layout on this Mac independently of the song. Double-click a channel fader to return to unity gain.

- Bridge displays left and right levels plus the highest stereo peak since the last reset. The master reading includes the master fader gain. Clear peaks resets the held markers.
- Choose a channel and open Patch. The highlighted jack is the current output. Click another jack to route the channel directly to an eligible audio track, bus or Master. The same destinations appear in the output menu. Undo restores the previous route. Sends and sidechain selection remain independent.
- Rack on a strip opens that channel's outboard window. Its count includes built-in and external effects. Hover for signal order and bypass state. Dock rack shows the compact device chain alongside the mixer.
- Silver caps control channels, amber controls master volume and teal controls the shared returns. The left scale follows the fader curve. The right scale reads signal peaks.

## Phases 20–29 • Console, patch bay and control room

- **Console**: channel strips have A and B sends, fold-away faders and drawn hardware. In a tall enough window the master shows a pair of VU meters. **Bridge** shows left and right master levels before the fader.
- **Console → Patch**: select a channel, then drag from its left jack to a destination, or click the destination. Escape cancels.
- **Console → Monitor** (Control Room): listening level, Dim (−20 dB), Mono and Mute, with levels for A, B and Phones. These never reach the song or an export. B plays on outputs 3–4 and replaces what was there, so keep that pair for the second speakers.
- **Transport → JOG**: one turn moves two beats. Hold Shift for 10 ms steps. It locks while recording.

Every export starts from silence, so exporting twice gives the same file. macOS's General MIDI synth keeps its reverb and chorus through a plugin reset, so `Session::quietInstruments` starts it again. An export cut short by a full disk fails and leaves the earlier file alone.

Never keep an `AutomatableParameter::Ptr` past its song. The parameter outlives its plugin, and its 10 ms curve timer then reads freed memory (`AutomationCurveSource::updateInterpolatedPoints`). The join test did this and crashed; the app only holds one within a single call.

## Score writing and mix memories (0.2.49)

- `ScoreRhythm.h` lays out meter changes and 5:4 and 7:4 groups; `Notation` still engraves each stretch. Playback always uses the real note times.
- A note's voice is `scoreVoice` (1 upper, 2 lower). A divided quarter's notes have `division` and `slot`. Meter changes are `scoreMeters` in the
  song: `{ bar, beats, unit }`, bars from 0. They change the written score only; the transport, click and ruler keep the song's own meter.
- The website doesn't show these but must keep them (`tests/music-daw-desktop.test.mjs`).
- Full Score is read only and is made from the arrangement each time. It writes nothing to the song.
- Mix memories A and B (`SceneMotors.h`) hold levels and pans until the song is closed. Automated, armed and Mix Safe controls don't move.

### True-peak WAV export

File → Export limited WAV offers −1 or −2 dBTP. The CLI equivalent is
`--wav mix.wav --ceiling -1`. This processes the full stereo mix after master
effects, with five milliseconds of lookahead and an 80 ms release. It adds no
makeup gain. Adjust the master level for loudness comparisons and compare the
reported integrated LUFS. Standard WAV export, stems, loops and playback keep
their existing gain. The live and export meters estimate true peak using 4×
interpolation. The exporter checks the finished 24-bit file and retries with
extra attenuation if necessary. JSON reports retain peakDb and add truePeakDbTP
for non-silent audio.

### Studio Engineer listening

Open **View → Spectrum Analyzer** and play a passage. Choose Master for the mix before monitor controls, or choose a track or bus for its signal after strip EQ and before inserts and faders. Compare a second track to locate shared peaks. Enable **Vocal check A** only when A is a vocal. Freeze holds the display. Reset starts fresh.

The 400 ms readings show momentary LUFS, estimated 4× true peak, sample crest factor and stereo correlation. Tonal cues follow the selected FFT averaging. Spectral concentration and changes in crest factor are listening prompts. They cannot establish intelligibility, distortion or a need for compression. Closing the analyzer stops this analysis. No controls are changed.

### Studio Engineer commands

Open View → Studio Engineer (Shift–Command–K). A follows the selection when opened, then stays on that source. With no selection A is Master. Press Return to run one command. Prefix it with the full channel name to override A. Try “Vocals down 2 dB”, “pan left 20”, “send A to -18 dB”, “bass down 1”, “half as much”, “undo”, “lock”, “unlock” or “check”. Check reports the analyzer reading on A. Lock and conversational history last while the analyzer is open in this session. Recording, export and live automation passes block writes.

The parser runs locally. Warmer adds 1 dB to the low shelf, more air adds 1 dB to the high shelf, and less muddy cuts the existing mid band by 1.5 dB. These are fixed adjustments. Review the frequency settings first. The offline Apple Silicon kit builds with python3 rebuild.py from its extracted root.

### Studio Engineer A/B and selective undo

Open View → Studio Engineer (Shift–Command–K). Close Reference Studio. During playback, Capture A takes the next three seconds of the stereo master. Make an adjustment, replay the same passage and Capture B. Hear A and Hear B loop the clips at the same playback position, reducing the louder clip to the quieter K-weighted level. The transport keeps moving. Live returns to the mix. Recording or stopping ends audition. Clips are monitor-only and disappear when the panel closes.

Select a move in the history and choose Undo selected. History keeps the last 32 Engineer changes for this window. Newer moves on the same control must be undone first. Manual changes and automation can prevent restoration.

### Measured starting mix

Play a representative section with solo and recording off. Open Studio Engineer (Shift–Command–K), then click Starting mix or enter “Give me a starting mix”. The next three seconds of mixer readings determine one grouped fader adjustment. Click Cancel mix during measurement to abort. Undo mix restores that pass if its controls are unchanged. The history below supports selective undo.

- Starting mix compares active channel peak levels with their median, using the 75th percentile of each active channel. Fader corrections are limited to +2 / −3 dB with up to 4 dB attenuation for high peaks. Lead vocal names get a 2 dB target preference.
- “Gain stage” nudges track faders toward −12 dBFS peaks. It leaves input hardware and preamps alone.
- “Balance vocals” adjusts eligible vocal tracks against the ensemble. Include Vocal in the lead name or use Vox or Lead Vox.
- “Make headroom” lowers the master by up to 6 dB toward −6 dBFS sample peak. Starting mix and gain stage include this check. It is not a true-peak guarantee.

Muted, locked, armed and volume-automated tracks and receiving buses are excluded. Use a representative passage and check the result by ear. No processing is inserted. Capture A and B on repeated passes to compare.

## Phase 19 • X-Touch One automation

Use standard Mackie Control mode. Select the desired track, open Console → Auto (or Track → Automation lanes), and select Volume or Pan. Choose one mode and press Play. You can close the editor with Done to work from the console. The panel shows the current beat and value and distinguishes Armed from Writing.

- Read follows the saved lane on screen and on the motor or encoder ring. A manual control still adjusts a track without a lane.
- Touch writes while the fader is held. The encoder releases after 300 ms of inactivity. Both return to the original curve over 80 ms.
- Latch starts with a touch or turn and holds through release until Stop.
- Write replaces the armed lane from Play through Stop even without a gesture. Stop disarms the lane. Undo reverses a pass.

Automation capture uses playback, separately from audio recording. Arm one parameter at a time. The controller integration covers channel volume and pan. Use the editor for plug-in parameters. Master volume stays manual.
