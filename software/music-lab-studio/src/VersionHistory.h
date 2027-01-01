#pragma once
#include "StudioUpdates.h"
#include "Theme.h"

// Newest first. Earlier development phases shared the same bundle version.
struct VersionHistory : juce::Component
{
    struct Entry { const char* version; const char* topic; const char* detail; };
    static constexpr Entry entries[] {
        { "0.2.90", "Studio Engineer and true-peak export", "View > Studio Engineer takes short typed commands, compares matched A/B captures, undoes single moves and measures a starting mix. File > Export limited WAV keeps true peaks under -1 or -2 dBTP." },
        { "0.2.89", "Phase 19   /   Automation feedback", "The lane editor shows Read, Armed or Writing, the current beat, value and point count. Motor echoes no longer request another update." },
        { "0.2.88", "Phase 19   /   Control surface automation", "On X-Touch One, the motor and pan ring follow saved automation. Arm Volume or Pan in Auto, then play to record a pass. Touch returns on fader release or after a brief pause on the encoder. Stop returns to Read." },
        { "0.2.87", "Piano roll harmony", "Open Harmony to see the song scale, intervals and chords. Scale lock moves notes in scale steps. Hear next previews a nearby chord without changing the clip." },
        { "0.2.81", "Spatial Mix refinements", "Low width narrows bass twice as steeply, rooms keep their treble at 44.1 kHz, and long rooms use far less of the processor." },
        { "0.2.80", "Spatial Mix and integration", "Three-band stereo width, convolution rooms and depth. Includes Monument 55, Advanced Dynamics and the stacked outboard rack." },
        { "0.2.79", "Monument 55", "Music Lab Modular with three assignable CV routes." },
        { "0.2.76", "Outboard rack", "Stack vintage inserts with A/B settings, mode controls and routing." },
        { "0.2.76", "Advanced Dynamics", "Add Advanced Dynamics to a channel rack for three-band compression, transient shaping, split-band de-essing and filtered internal sidechain detection." },
        { "0.2.75", "Advanced EQ", "Add Advanced EQ to a track rack. Four bands offer dynamic attenuation, stereo or mid/side routing and temporary audition. Linear phase uses a symmetric FIR." },
        { "0.2.74", "Listening environments", "View > Listening Environments previews six playback systems and saved custom models. Closing the window bypasses simulation while retaining equipment correction." },
        { "0.2.73", "Monitoring correction", "View > Monitoring Correction edits separate profiles for A, B and Phones. Save custom EQ and crossfeed locally. Monitoring starts bypassed." },
        { "0.2.72", "Reference Studio", "View > Reference Studio compares a local audio file with the live master. Match three seconds, switch A/B and inspect both spectra. Close the window to restore normal listening." },
        { "0.2.71", "Spectrum analyzer", "View > Spectrum Analyzer shows the master or two tracks after EQ. Compare shared bands, zoom into bass, freeze a frame or average over time." },
        { "0.2.70", "Mix meters", "View > Mix Meters opens live LUFS, 4x true peak, RMS, correlation and vectorscope. Reset before playing a mix from the start." },
        { "0.2.69", "Control Room", "Mix > Monitor now includes left and right solo, polarity reversal and stereo swap. Reset clears listening checks while preserving output, level, dim and mute." },
        { "0.2.68", "Quitting while Ableton sounds load", "Closing Studio while it is still looking through your Ableton library no longer crashes." },
        { "0.2.67", "Live stage", "Command-Shift-P opens the performance keyboard. Learn spare MIDI controllers for expression, modulation, brightness and sustain. Escape cancels Learn or returns to the editor." },
        { "0.2.66", "Accessibility", "Open View > Accessibility for scaling, high contrast and reduced motion. F6 cycles workspaces, transport and settings. Tab moves between controls. Escape returns focus to the editor." },
        { "0.2.65", "Hear armed", "Arm a hardware input and use Hear armed to audition its EQ and effects before a take. Use headphones. Change arming or stop the take to clear monitoring." },
        { "0.2.65", "Session metronome", "Shift-click Click for beat selection, timbre, volume, accent, recording only and a one- or two-bar count-in. Count-in sounds all beats even with Click off." },
        { "0.2.65", "Precision controls", "Right-click mixer faders, pan, sends and supported rack knobs to enter, copy, paste or reset a value. Command-Shift-1 through 5 switch workspaces." },
        { "0.2.64", "X-Touch One control surface", "Set the X-Touch One to Mackie Control standard mode and connect it. Faders, pan, mute, solo, record arm, transport and the jog wheel follow the selected track. Try it on a blank song first." },
        { "0.2.64", "Workspaces", "Choose Compose, Perform, Record view, Mix or Master above the timeline. Drag the slider to size the panel, and Reset puts it back. Sizes are remembered on this Mac." },
        { "0.2.60", "MIDI controller lanes", "Choose a controller below the keyboard. Click to add a point, Shift-drag to draw or right-click to erase. Use 2 lanes to compare curves." },
        { "0.2.59", "MusicXML", "Use File to import partwise MusicXML or compressed MXL into new tracks. An empty project adopts the score settings. Export MusicXML writes pitched MIDI parts in concert pitch." },
        { "0.2.58", "Piano roll timing", "Open Timing to shape a selection or the entire clip. Apply tries a groove from the original performance. Restore puts it back. Shift-drag the ruler to loop a passage." },
        { "0.2.56", "Piano roll tools", "Choose Pencil, Brush, Eraser, Scissors, Glue or Marquee. Option-drag copies notes. Control-drag moves freely. Escape cancels a stroke or returns to Select." },
        { "0.2.55", "Score performance", "Choose a playback style below Lead Sheet. Auto follows the instrument. Adjust strength or choose As written to hear the original notes." },
        { "0.2.54", "Piano roll", "Double-click a MIDI clip. Hold a key or move a note to hear it. Drag the keyboard and velocity dividers to resize them. Option-scroll changes row height. Detach moves the editor to a separate window." },
        { "0.2.49", "Sheet music: tuplets and changing meter", "Select a quarter note and choose 5:4 or 7:4 to divide it. The Bar menu sets a time signature from the chosen measure forward. It changes the written score only: playback, the click and the ruler keep the song's own meter." },
        { "0.2.49", "Sheet music: two voices on a staff", "Select notes and choose Voice 1 (stems up) or Voice 2 (stems down). Auto returns them to automatic. In Write mode, press V to change voice and 0 to skip ahead by one duration." },
        { "0.2.49", "Full Score", "Open sheet music and choose Full Score, or press F, to read every MIDI track together with bar numbers. Escape returns to the clip." },
        { "0.2.49", "Copy and repeat notes in the score", "Command-C, X and V copy, cut and paste the selected notes at the cursor. Command-D repeats them right after the selection." },
        { "0.2.49", "Console mix memories", "Click A or B on the console to store every level and pan, and again to recall it. Shift-click replaces it. Memories last until the song is closed." },
        { "0.2.12", "Trim and fade keys", "Command-[ and ] trim the chosen clips to the playhead. With Shift they fade in to it or out from it. Command-F sets fades on every chosen clip, and Shift-Command-F crossfades into the next one." },
        { "0.2.12", "Markers and getting around", "Press M to add a marker, also while the song plays. Option-Left and Right jump between markers, and Option-Return goes to the end. Option-Command-A and S add tracks, and Shift-Command-I imports." },
        { "0.2.11", "Tracks: duplicate and reorder", "Drag a track by its name to a new place, or press Option-Command-Up or Down. Shift-Command-D copies a track with its clips, sound, effects, automation and output." },
        { "0.2.11", "Clips: choose, copy and paste several", "Command-A chooses every clip on the track. Drag across an empty part of a lane to choose the clips it touches. Copy, cut and paste keep the spacing between them." },
        { "0.2.9", "Join clips", "Shift-click clips on one track, then choose Join clips (Command-J). Audio becomes one recording with its levels, fades and gaps. Notes and sheet music marks become one clip. Undo brings the clips back." },
        { "0.2.9", "Phase 19   /   Mix automation", "Open Auto on a console strip to draw or smooth a lane. Choose Touch, Latch or Write and press Play to record one parameter. Stop returns to Read. Volume and pan follow the playhead." },
        { "0.2.8", "Phase 18   /   Mixing console", "Open Console and choose Faders for longer travel. Each strip has a Rack shortcut. Patch shows available output jacks. The stereo bridge holds peak markers and follows the master fader." },
        { "0.2.7", "Phase 17   /   Analog rack hardware", "Tape Machine, Console Sum, 1176 and 6SN7 now show stereo output VU meters. Zero VU is -18 dBFS. Tape reels follow playback and tape speed. Bypass dims the meters and stops the reels." },
        { "0.2.6", "Phase 16   /   Tape Machine", "Add Tape Machine to a track or bus. Choose 7.5, 15 or 30 ips, adjust drive, bias and head bump, then dial in wow, flutter and hiss. Motion and noise start off." },
        { "0.2.5", "Phase 15   /   Console Sum", "Add Console Sum to a track or group bus. Drive saturates the combined signal, Bleed couples left and right, and Tolerance gives each channel repeatable gain and tone differences. Use Trim to match levels." },
        { "0.2.4", "Phase 14   /   Transformer saturation", "Rack > 6SN7 Tube Pre > Core adds bass-sensitive output saturation with magnetic hysteresis in all three triode modes. Set Core to zero for the original signal path." },
        { "0.2.3", "Phase 13   /   Playback quality", "Transport > Playback quality offers Fixed, Adaptive and Tracking modes. Adaptive waits for a stop before changing the live limit. Exports keep the saved quality." },
        { "0.2.3", "Performance and latency", "Transport > Audio Performance shows device load, dropouts and the selected channel's oversampling delay. Use Insert oversampling to pin an individual processor." },
        { "0.2.2", "Phase 12   /   Dynamic tube preamp", "Rack > 6SN7 Tube Pre now has Classic, Dynamic and Dynamic + ADAA modes. Set Bias and Shift to shape asymmetric clipping, then adjust Sag and Recovery for loud passages." },
        { "0.2.2", "Drive and fuzz", "Open the pedalboard to switch antiderivative antialiasing (ADAA) on Honey Drive and Velvet Fuzz. Older songs retain their original processing." },
        { "0.2.2", "Version history", "Find changes by version, phase, feature or instrument from Help or About. This list is available offline." },
        { "0.2.1", "Automatic versions and updates", "The title shows the installed version. About includes its build ID. Update and Restart checks the signed release list and asks about unsaved work before quitting." },
        { "0.2.0", "Phase 11   /   Insert oversampling", "Stop playback and open Transport > Insert oversampling. Choose Legacy, 2x, 4x or 8x for the preamp, amp, pedals and FET compressor. Both playback and export use the song setting." },
        { "0.2.0", "Phase 10   /   Harmonic measurements", "Added a developer test for tube harmonics and non-harmonic energy at 44.1, 48 and 96 kHz. It runs outside the audio engine." },
        { "0.2.0", "Phase 9   /   Modular console", "Bridge holds stereo peaks. Patch routes outputs, sends and sidechain triggers. Returns A and B control shared effects. Dock rack places the device chain beside the mixer." },
        { "0.2.0", "Phase 8   /   Mac compatibility", "Added backup keys and drum sounds when the Mac synth is unavailable, fixed mono sample playback and checked earlier project files." },
        { "0.2.0", "Phase 7   /   Automation and finishing", "Draw volume, pan and plugin automation. Check loudness and peak levels, export a loop or separate stems, or save the arrangement as MIDI." },
        { "0.2.0", "Phase 6   /   Beat Room and notation", "Build patterns with drum pads, edit notes in the piano roll and write dynamics, articulations and slurs on the staff." },
        { "0.2.0", "Phase 5   /   Editing", "Trim and split clips, duplicate selections, crossfade audio and compare recorded takes. Time-stretch audio without changing pitch." },
        { "0.2.0", "Phase 4   /   Mixer and routing", "Route tracks to a bus, share time-based effects, duck one channel from another and print a channel or mix to audio." },
        { "0.2.0", "Phase 3   /   Insert rack", "Arrange built-in effects and hosted plugins in a channel rack. Explore Kaleido 8, Live Choir, the 1176 FET compressor, tube preamp, guitar amps and pedals." },
        { "0.2.0", "Phase 2   /   Recording and recovery", "Record audio and MIDI, manage takes and recover unsaved work after an interrupted session." },
        { "0.1.0", "Phase 1   /   Music Lab Studio for Mac", "Open Music Lab song archives, arrange tracks, host plugins and render a WAV mix." }
    };

    juce::Label heading, result;
    juce::TextEditor search;
    juce::Component list;
    juce::Viewport scroll;
    juce::OwnedArray<juce::Label> lines;
    juce::TextButton close { "Done" };

    VersionHistory()
    {
        addAndMakeVisible (heading);
        heading.setText (studioTitle(), juce::dontSendNotification);
        heading.setFont (juce::Font (juce::FontOptions (21.f, juce::Font::bold)));
        addAndMakeVisible (result);
        addAndMakeVisible (search);
        search.setTitle ("Search version history");
        search.setTextToShowWhenEmpty ("Search versions, phases and features", juce::Colour (theme::now().quiet));
        search.onTextChange = [this] { refresh(); };
        addAndMakeVisible (scroll);
        scroll.setViewedComponent (&list, false);
        scroll.setScrollBarsShown (true, false);
        addAndMakeVisible (close);
        close.onClick = [this] { if (auto* dialog = findParentComponentOfClass<juce::DialogWindow>()) dialog->exitModalState (0); };
        setSize (680, 520);
    }
    void resized() override
    {
        auto r = getLocalBounds().reduced (18, 14);
        auto bar = r.removeFromTop (36);
        close.setBounds (bar.removeFromRight (84));
        heading.setBounds (bar);
        r.removeFromTop (10);
        search.setBounds (r.removeFromTop (34));
        result.setBounds (r.removeFromTop (32));
        scroll.setBounds (r);
        refresh();
    }
    void refresh()
    {
        lines.clear();
        int y = 0, matches = 0;
        const int width = juce::jmax (1, scroll.getWidth()-scroll.getScrollBarThickness()-8);
        const auto query = search.getText().trim();
        const bool wholeVersion = query.containsOnly ("0123456789.") && juce::StringArray::fromTokens (query, ".", {}).size() == 3 && ! query.endsWithChar ('.');
        auto line = [&] (const juce::String& content, int height, bool title, bool banner)
        {
            auto* l = lines.add (new juce::Label ({}, content));
            l->setFont (juce::Font (juce::FontOptions (banner ? 18.f : 15.f, title ? juce::Font::bold : juce::Font::plain)));
            l->setColour (juce::Label::textColourId, banner ? theme::onInk : juce::Colour (theme::now().text));
            if (banner) l->setColour (juce::Label::backgroundColourId, theme::on);
            l->setJustificationType (juce::Justification::centredLeft);
            l->setMinimumHorizontalScale (1.f);
            l->setBounds (0, y, width, height);
            list.addAndMakeVisible (l);
            y += height;
        };
        juce::String group;
        for (const auto& e : entries)
        {
            if (wholeVersion && query != e.version) continue;       // 0.2.1 isn't 0.2.10
            if (query.isNotEmpty() && ! (juce::String (e.version) + " " + e.topic + " " + e.detail).containsIgnoreCase (query)) continue;
            if (group != e.version)
            {
                group = e.version;
                line ("  Version " + group, 33, true, true);
            }
            line (e.topic, 30, true, false);
            line (e.detail, width < 510 ? 100 : 68, false, false);
            y += 10;
            ++matches;
        }
        result.setText (matches ? juce::String (matches) + (matches == 1 ? " change" : " changes") : "No matches. Try a version number or another feature.", juce::dontSendNotification);
        list.setSize (width, y);
        scroll.setViewPosition (0, 0);
    }
    static void show (juce::Component* parent)
    {
        juce::DialogWindow::LaunchOptions options;
        auto* panel = new VersionHistory();
        if (auto* display = juce::Desktop::getInstance().getDisplays().getDisplayForRect (parent->getScreenBounds()))
            panel->setSize (juce::jmin (680, display->userArea.getWidth()-48), juce::jmin (620, display->userArea.getHeight()-92));
        options.content.setOwned (panel);
        options.componentToCentreAround = parent;
        options.dialogTitle = "Version History";
        options.dialogBackgroundColour = juce::Colour (theme::now().panel);
        options.useNativeTitleBar = true;
        options.escapeKeyTriggersCloseButton = true;
        options.resizable = false;
        options.launchAsync();
    }
};
