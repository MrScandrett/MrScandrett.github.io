#include "SelfTest.h"
#include "TestTools.h"
#include "SpectrumPanel.h"
#include "StudioViewport.h"
#include "LiveStage.h"
#include "SongSettings.h"
#include "MechanicalSlider.h"
#include "XTouchName.h"
#include <iostream>

int runSelfTest (const juce::StringArray& args)
{
    const juce::File song (option (args, "--song")), out (option (args, "--out"));
    const auto effect = option (args, "--effect"), instrument = option (args, "--instrument"), device = option (args, "--device");
    const int audioTrack = option (args, "--audio-track").getIntValue(), midiTrack = option (args, "--midi-track").getIntValue();

    Session s ("Music Lab Studio Self Test", device.isEmpty() ? 0 : 256);
    auto& devices = s.getEngine().getDeviceManager().deviceManager;

    if (device.isNotEmpty())
    {
        const auto error = useDevice (s, device);
        auto* d = devices.getCurrentAudioDevice();
        report ("device", error.isEmpty() && d != nullptr, error.isNotEmpty() ? error : d != nullptr ? d->getName() + ", " + juce::String (s.inputs().size()) + " input choices, "
                 + juce::String (d->getCurrentSampleRate()) + " Hz" : "no device");
    }

    auto r = s.open (song);
    report ("open", r.wasOk(), r.failed() ? r.getErrorMessage() : s.song.name() + " | " + s.notes.joinIntoString (" | "));
    if (r.failed()) return 1;

    if (args.contains ("--engineer"))
    {
        if (!juce::isPositiveAndBelow(audioTrack,s.tracks.size())) return 1;
        auto panel=std::make_unique<SpectrumPanel>(s);
        const auto name=s.at(audioTrack).json["name"].toString();
        auto send=[&](juce::String line){
            panel->commandLine.setText(line,false);
            panel->submit();
        };
        auto gain=[&]{return (double)s.at(audioTrack).json["volume"];};
        const double initial=gain();
        send(name+" down 2 dB");
        bool moved=std::abs(gain()-initial*std::pow(10.,-.1))<1e-6;
        send("half as much");
        bool half=std::abs(gain()-initial*std::pow(10.,-.05))<1e-6;
        send("undo");
        bool restored=std::abs(gain()-initial)<1e-6;
        send(name+" lock");
        send(name+" down 3 dB");
        bool locked=std::abs(gain()-initial)<1e-6;
        send(name+" unlock");
        send(name+" down 3 dB");
        bool history=gain()<initial && s.undo() && std::abs(gain()-initial)<1e-6 && s.redo() && gain()<initial;
        auto inputs=panel->mixInputs();
        for(auto& input:inputs){
            input.fader.locked=false;
            for(int i=0;i<30;++i)input.read(input.fader.track=="master"?-1:input.fader.label.find("Vocals")!=std::string::npos?-10:-26);
        }
        auto moves=studioEngineer::plan(inputs,studioEngineer::Mode::balance);
        const double oldMaster=s.masterVolume();
        const auto before=gain();
        bool grouped=moves.size()>=2 && panel->commitMoves(moves) && gain()<before &&
            s.masterVolume()<oldMaster && s.undo() && std::abs(gain()-before)<1e-6 && std::abs(s.masterVolume()-oldMaster)<1e-6;
        report("Engineer grouped mix and restore",grouped);
        bool ok=moved && half && restored && locked && history && grouped;
        report("Studio Engineer commands and history",ok,panel->reply.getText());
        return ok?0:1;
    }

    if (args.contains ("--roll"))
    {
        s.setKeysTrack (midiTrack);
        PianoRoll editor (s);
        auto* roll = &editor;
        roll->setBounds (0, 0, 1100, 400);
        if (! roll->open (midiTrack, "k")) return 1;
        const auto at = [&] (double beat, int pitch) { return roll->placeOf (beat, pitch).toFloat(); };
        const auto key = [&] (int code, int mods = 0) { roll->handleKey (juce::KeyPress (code, mods, 0)); };
        const auto press = [&] (juce::String name)
        {
            for (auto* child : roll->getChildren())
                if (auto* button = dynamic_cast<juce::TextButton*> (child); button && button->getButtonText() == name)
                    button->setToggleState (! button->getToggleState(), juce::sendNotificationSync);
        };
        const auto source = juce::Desktop::getInstance().getMainMouseSource();
        const auto now = juce::Time::getCurrentTime();
        const auto event = [&] (juce::Component& c, juce::Point<float> p, juce::Point<float> began, int clicks, int mods) { return juce::MouseEvent (source, p, juce::ModifierKeys::leftButtonModifier | mods, 1.0f, 0, 0, 0, 0, &c, &c, now, began, now, clicks, p != began); };
        const notation::Key major { 0, "major", true };
        auto triad = rollHarmony::analyse ({60,64,67}, major);
        report ("harmony: C major and numeral", triad.title == "C major  (I)", triad.title);
        report ("harmony: close F inversion", triad.next == std::vector<int> {60,65,69}, triad.suggestion);
        report ("harmony: slash chord", rollHarmony::analyse ({64,67,72}, major).title.startsWith ("C/E"));
        report ("harmony: dominant seventh", rollHarmony::analyse ({55,59,62,65}, major).title.contains ("V7"));
        report ("harmony: interval and compound", rollHarmony::interval (4) == "Major 3rd" && rollHarmony::interval (19).contains ("perfect 5th"));
        report ("harmony: octave label", rollHarmony::pitchName (60, major) == "C4");
        bool bounded = true;
        for (const auto& scale : notation::Key::scales())
            for (int root = 0; root < 12; ++root)
            {
                const notation::Key k { root, scale, true };
                for (int p = 0; p < 128; ++p)
                    if (! juce::isPositiveAndBelow (k.nearest (p), 128) || ! k.contains (k.nearest (p))) bounded = false;
            }
        report ("harmony: scale boundaries", bounded);
        report ("harmony: minor and degree spelling", rollHarmony::analyse ({57,60,64}, major).title == "A minor  (vi)"
            && rollHarmony::degreeLabel (7, 3, "major pentatonic") == "5" && rollHarmony::degreeLabel (10, 4, "minor pentatonic") == "7");
        report ("harmony: keyless mode has no progression", rollHarmony::analyse ({60,64,67}, {}).next.empty());
        const auto priorKey = notation::Key::of (s.song.project);
        press ("Harmony");
        for (auto* child : roll->getChildren())
            if (auto* box = dynamic_cast<juce::ComboBox*> (child))
            {
                if (box->getTitle() == "Song tonic") box->setSelectedId (1, juce::sendNotificationSync);
                if (box->getTitle() == "Song scale") box->setSelectedId (2, juce::sendNotificationSync);
            }
        if (! notation::Key::of (s.song.project).snap) press ("Scale lock");
        report ("harmony: project key shared", notation::Key::of (s.song.project).scale == "major" && notation::Key::of (s.song.project).snap);
        key ('a', juce::ModifierKeys::commandModifier);
        for (int width : { 760, 1240 })
        {
            roll->setSize (width, 530);
            for (auto* child : roll->getChildren())
                if (auto* b = dynamic_cast<juce::TextButton*> (child); b && b->getButtonText() == "Fit") b->onClick();
            juce::FileOutputStream png (out.getChildFile ("harmony-" + juce::String (width) + ".png"));
            png.setPosition (0); png.truncate();
            juce::PNGImageFormat().writeImageToStream (roll->createComponentSnapshot (roll->getLocalBounds()), png);
        }
        for (auto* child : roll->getChildren())
            if (auto* b = dynamic_cast<juce::TextButton*> (child); b && b->getButtonText() == "Hear next") b->onClick();
        report ("harmony: audition leaves notes alone", roll->keyLit (65) && roll->keyLit (69) && roll->allNotes()[1].pitch == 64);
        key (juce::KeyPress::upKey);
        report ("harmony: locked chord steps", roll->allNotes()[0].pitch == 62 && roll->allNotes()[1].pitch == 65 && roll->allNotes()[2].pitch == 69);
        key (juce::KeyPress::downKey);
        key (juce::KeyPress::escapeKey);
        const auto sourceNote = at (0.4, 60), destination = at (0.4, 63);
        roll->mouseDown (event (*roll, sourceNote, sourceNote, 1, 0));
        roll->mouseDrag (event (*roll, destination, sourceNote, 1, 0));
        roll->mouseUp (event (*roll, destination, sourceNote, 1, 0));
        report ("harmony: locked drag", roll->allNotes()[0].pitch == 62);
        key (juce::KeyPress::downKey);
        key (juce::KeyPress::escapeKey);
        press ("Harmony");
        s.setKey (priorKey.root, priorKey.scale, priorKey.snap);
        roll->setSize (1100, 400);
        roll->open (midiTrack, "k");
        const auto cKey = at (0, 60).withX (30), dKey = at (0, 62).withX (30);
        roll->mouseDown (event (*roll, cKey, cKey, 1, 0));
        wait (500);
        report ("notes: hold side key past preview timeout", roll->keyLit (60));
        roll->mouseDrag (event (*roll, dKey, cKey, 1, 0));
        report ("notes: slide between keys", ! roll->keyLit (60) && roll->keyLit (62));
        roll->mouseUp (event (*roll, dKey, cKey, 1, 0));
        report ("notes: release without editing", ! roll->keyLit (62) && roll->allNotes().size() == 3);
        press ("Preview");
        roll->mouseDown (event (*roll, cKey, cKey, 1, 0));
        report ("notes: mute preview", ! roll->keyLit (60));
        roll->mouseUp (event (*roll, cKey, cKey, 1, 0));
        press ("Preview");
        key ('a', juce::ModifierKeys::commandModifier);
        key (juce::KeyPress::upKey);
        report ("notes: preview transposed chord", roll->keyLit (61) && roll->keyLit (65) && roll->keyLit (68));
        key (juce::KeyPress::downKey);
        key (juce::KeyPress::escapeKey);
        wait (500);
        report ("notes: chord releases", ! roll->keyLit (60) && ! roll->keyLit (64) && ! roll->keyLit (67));
        const auto start = at (0.5, 60), end = at (0.5, 62);
        roll->mouseDown (event (*roll, start, start, 1, 0));
        roll->mouseDrag (event (*roll, end, start, 1, 0));
        report ("notes: drag auditions new pitch", roll->keyLit (62) && ! roll->keyLit (60));
        roll->mouseUp (event (*roll, end, start, 1, 0));
        const auto side = at (0, 61).withX (72).translated (0, 4);
        roll->mouseDown (event (*roll, side, side, 1, 0));
        report ("notes: exposed white key below sharp", roll->keyLit (60) && ! roll->keyLit (61));
        roll->mouseUp (event (*roll, side, side, 1, 0));
        const auto resize = [&] (juce::Point<float> a, juce::Point<float> b)
        {
            roll->mouseDown (event (*roll, a, a, 1, 0));
            roll->mouseDrag (event (*roll, b, a, 1, 0));
            roll->mouseUp (event (*roll, b, a, 1, 0));
        };
        const auto edge = at (0, 62).translated (-2, 0);
        resize (edge, edge.translated (20, 0));
        report ("notes: keyboard width", at (0, 62).x == edge.x + 22);
        const auto lane = roll->velocityLane();
        const auto grip = lane.getTopLeft().toFloat().translated (100, 0);
        resize (grip, grip.translated (0, -25));
        report ("notes: velocity resize", roll->velocityLane().getHeight() == lane.getHeight() + 25);
        const auto h = roll->boxOf (roll->allNotes().front()).getHeight();
        for (auto* child : roll->getChildren())
            if (auto* button = dynamic_cast<juce::TextButton*> (child); button && button->getButtonText() == "A+")
                button->onClick();
        report ("notes: row zoom", roll->boxOf (roll->allNotes().front()).getHeight() > h);
        roll->setSize (760, 520);
        roll->mouseMagnify (event (*roll, start, start, 1, 0), 2.0f);
        const double beatSeconds = s.song.secondsPerBeat();
        s.play();
        roll->showPlayhead (9.8 * beatSeconds);
        report ("notes: follow brings last beat into view", s.isPlaying() && at (3.8, 62).x < 748 && at (3.8, 62).x >= 108);
        roll->showPlayhead (6.25 * beatSeconds);
        report ("notes: playback lights chord after rewind", roll->keyLit (62) && roll->keyLit (64) && roll->keyLit (67) && at (0.25, 62).x >= 108);
        s.stop();
        roll->showPlayhead (6.25 * beatSeconds);
        report ("notes: stop clears key lights", ! roll->keyLit (62) && ! roll->keyLit (64) && ! roll->keyLit (67));
        const auto tool = [&] (juce::String name)
        {
            for (auto* child : roll->getChildren())
                if (auto* b = dynamic_cast<juce::TextButton*> (child); b && b->getButtonText() == name) b->onClick();
        };
        roll->setSize (1240, 520);
        tool ("Fit");
        const auto gesture = [&] (juce::Point<float> a, juce::Point<float> b, int mods = 0)
        {
            roll->mouseDown (event (*roll, a, a, 1, mods));
            if (a != b) roll->mouseDrag (event (*roll, b, a, 1, mods));
            roll->mouseUp (event (*roll, b, a, 1, mods));
        };
        const auto has = [&] (int pitch, double time, double length)
        {
            for (auto& n : roll->allNotes())
                if (n.pitch == pitch && std::abs (n.start - time) < 0.001 && std::abs (n.length - length) < 0.001) return true;
            return false;
        };
        const auto size = [&] { return (int) roll->allNotes().size(); };
        const auto undo = [&] { return s.undo() && roll->follow(); };
        tool ("Scissors");
        gesture (at (1, 62), at (1, 62));
        report ("notes: scissors preserves endpoints", size() == 4 && has (62, 0, 1) && has (62, 1, 1));
        tool ("Glue");
        gesture (at (0.5, 62), at (0.5, 62));
        report ("notes: glue same pitch", size() == 3 && has (62, 0, 2));
        tool ("Marquee");
        gesture (at (0.5, 67), at (1, 62));
        tool ("Select");
        gesture (at (0.5, 62), at (2.5, 63), juce::ModifierKeys::altModifier);
        report ("notes: marquee and Option-drag chord", size() == 6 && has (62, 0, 2) && has (63, 2, 2) && has (65, 2, 2) && has (68, 2, 2));
        report ("notes: one undo removes only copies", undo() && size() == 3 && has (67, 0, 2));
        gesture (at (0.5, 62), at (3.9, 63), juce::ModifierKeys::altModifier);
        report ("notes: duplicate clamps at clip end", has (63, 2, 2) && has (62, 0, 2));
        undo();
        tool ("Brush");
        gesture (at (2.05, 69), at (3.85, 69));
        report ("notes: brush fills skipped cells", size() == 11 && has (69, 3.75, 0.25));
        report ("notes: undo brush", undo() && size() == 3);
        report ("notes: redo brush", s.redo() && roll->follow() && size() == 11);
        tool ("Eraser");
        gesture (at (3.95, 69), at (2.05, 69));
        report ("notes: fast erase is one edit", size() == 3 && undo() && size() == 11);
        tool ("Pencil");
        const auto origin = at (2.05, 65);
        roll->mouseDown (event (*roll, origin, origin, 1, 0));
        key (juce::KeyPress::escapeKey);
        roll->mouseUp (event (*roll, origin, origin, 1, 0));
        report ("notes: cancel pencil", size() == 11);
        gesture (origin, at (3, 65));
        report ("notes: pencil length", has (65, 2, 1));
        for (auto* child : roll->getChildren())
            if (auto* box = dynamic_cast<juce::ComboBox*> (child); box && box->getTitle() == "New note length")
                box->setSelectedId (6, juce::sendNotificationSync);
        gesture (at (3.05, 67), at (3.05, 67));
        report ("notes: chosen default length", has (67, 3, 0.5));
        gesture (at (3.85, 64), at (3.85, 64));
        report ("notes: pencil respects clip end", has (64, 3.75, 0.25));
        tool ("Select");
        gesture (at (0.5, 62), at (0.5, 62));
        for (int width : { 760, 1240 })
        {
            roll->setSize (width, 520);
            for (auto* child : roll->getChildren())
                if (auto* b = dynamic_cast<juce::TextButton*> (child); b && b->getButtonText() == "Fit") b->onClick();
            auto pt = at (0.5, 62);
            roll->mouseMove (event (*roll, pt, pt, 1, 0));
            juce::FileOutputStream png (out.getChildFile ("roll-" + juce::String (width) + ".png"));
            png.setPosition (0); png.truncate();
            juce::PNGImageFormat().writeImageToStream (roll->createComponentSnapshot (roll->getLocalBounds()), png);
        }
        // A long composition session must survive more than the old 100 checkpoints.
        press ("Preview");
        for (int i = 0; i < 110; ++i)
            key (i % 2 ? juce::KeyPress::downKey : juce::KeyPress::upKey);
        int restored = 0;
        while (restored < 110 && undo() && has (restored % 2 ? 62 : 63, 0, 2)) ++restored;
        report ("notes: history beyond 100", restored == 110, juce::String (restored));
        const auto choose = [&] (juce::String name, int index)
        {
            for (auto* child : roll->getChildren())
                if (auto* box = dynamic_cast<juce::ComboBox*> (child); box && box->getTitle() == name)
                    box->setSelectedId (index, juce::sendNotificationSync);
        };
        const auto dial = [&] (juce::String name, double value)
        {
            for (auto* child : roll->getChildren())
                if (auto* slider = dynamic_cast<juce::Slider*> (child); slider && slider->getTitle() == name)
                    slider->setValue (value, juce::sendNotificationSync);
        };
        const auto data = [&] { return juce::JSON::toString (s.clip (midiTrack, "k")["notes"], true); };
        const auto original = data();
        tool ("Fit");
        gesture (at (2.36, 69), at (2.36, 69));
        press ("Timing");
        choose ("Groove", 3);
        dial ("Strength", 50);
        tool ("Apply");
        report ("timing: half shuffle on one note", has (69, 2.2925, 0.2075) && has (69, 2.75, 0.25));
        dial ("Strength", 100);
        tool ("Apply");
        report ("timing: new strength from original", has (69, 2.335, 0.165));
        tool ("Loop notes");
        report ("timing: selection loop in song time", s.loop().on && std::abs (s.loop().start - 8.335) < 0.001);
        tool ("Loop off");
        report ("timing: loop toggle", ! s.loop().on);
        roll->open (midiTrack, "k");
        tool ("Restore");
        report ("timing: restore after reopening clip", data() == original);
        choose ("Groove", 5);
        tool ("Apply");
        const auto humanized = data();
        tool ("Apply");
        report ("timing: humanize is repeatable", humanized != original && data() == humanized);
        tool ("Restore");
        report ("timing: restore velocity and duration", data() == original);
        choose ("Groove", 1);
        choose ("Articulation", 3);
        dial ("Gate", 80);
        tool ("Apply");
        report ("timing: staccato and gate", has (62, 0, 0.8));
        choose ("Articulation", 2);
        dial ("Gate", 100);
        tool ("Apply");
        report ("timing: legato connects next onset", has (65, 2, 0.25));
        choose ("Articulation", 4);
        choose ("Note grid", 10);
        tool ("Apply");
        report ("timing: dotted grid", has (69, 2.25, 0.75));
        choose ("Note grid", 3);
        tool ("Apply");
        report ("timing: triplet grid", has (69, 2 + 1.0 / 3, 1.0 / 3));
        choose ("Note grid", 8);
        tool ("Apply");
        report ("timing: adaptive grid", has (62, 0, 0.125));
        tool ("Restore");
        choose ("Note grid", 4);
        choose ("Articulation", 1);
        choose ("Groove", 2);
        tool ("Apply");
        const auto rulerPt = [&] (double beat) { return at (beat, 62).withY ((float) roll->head.getY() + 8); };
        gesture (rulerPt (3.5), rulerPt (1.5), juce::ModifierKeys::shiftModifier);
        report ("timing: backwards ruler loop", s.loop().on && std::abs (s.loop().start - 7.5) < 0.001 && std::abs (s.loop().end - 9.5) < 0.001);
        for (int width : { 760, 1240 })
        {
            roll->setSize (width, 520);
            tool ("Fit");
            roll->mouseExit (event (*roll, {}, {}, 1, 0));
            juce::FileOutputStream png (out.getChildFile ("timing-" + juce::String (width) + ".png"));
            png.setPosition (0); png.truncate();
            juce::PNGImageFormat().writeImageToStream (roll->createComponentSnapshot (roll->getLocalBounds()), png);
        }
        const auto sessionFile = out.getChildFile ("timing.mlab.zip");
        const bool reopened = s.save (sessionFile).wasOk() && s.open (sessionFile).wasOk() && roll->open (midiTrack, "k");
        report ("timing: save and reopen swing with clean retriggers", reopened && has (69, 2.28, 0.22));
        tool ("Restore");
        report ("timing: recover original after disk round trip", reopened && data() == original);
        press ("Timing");
        press ("2 lanes");
        roll->setSize (1240, 610);
        tool ("Fit");
        const auto controls = [&] { return midiCurves::read (s.clip (midiTrack, "k")); };
        const auto point = [&] (double time, float value, int row = 0)
        {
            const auto r = roll->velocityLane();
            return at (time, 62).withY (r.getBottom() + row * r.getHeight() - 7.f - value * (r.getHeight() - 14));
        };
        const auto putPoint = [&] (double time, float value, int row = 0)
        {
            const auto pt = point (time, value, row);
            gesture (pt, pt);
        };
        choose ("MIDI lane", 2);
        putPoint (0, 0);
        putPoint (1, 1);
        report ("controllers: linear CC interpolation", controls()[0].value (0.25, 0) == 32);
        choose ("Curve shape", 2);
        report ("controllers: smooth interpolation", controls()[0].value (0.25, 0) == 20);
        gesture (point (1, 1), point (1.25, 0.75f));
        report ("controllers: move point", controls()[0].points.count (1.25) && controls()[0].points.size() == 2);
        tool ("Eraser");
        putPoint (1.25, 0.75f);
        report ("controllers: erase and undo", controls()[0].points.size() == 1 && undo() && controls()[0].points.size() == 2);
        tool ("Select");
        gesture (point (2, 0.1f), point (3, 0.9f), juce::ModifierKeys::shiftModifier);
        report ("controllers: one undo for freehand", controls()[0].points.size() == 4 && undo() && controls()[0].points.size() == 2);
        putPoint (2, 0.2f);
        putPoint (3, 0.95f);
        putPoint (3.75, 0.1f);
        choose ("Second MIDI lane", 6);
        putPoint (0.25, 1, 1);
        putPoint (1.75, 0, 1);
        putPoint (2, 1, 1);
        putPoint (3.5, 0, 1);
        report ("controllers: pedal holds until release", controls()[4].value (1.74, 4) == 127 && controls()[4].value (1.75, 4) == 0);
        for (int k : { 1, 2, 3, 5, 6, 7 })
        {
            choose ("MIDI lane", k + 2);
            putPoint (0.5, 0.75f);
            putPoint (1.5, 0.5f);
        }
        report ("controllers: 14-bit pitch and centre", controls()[6].points[0.5] > 12000 && controls()[6].points[1.5] == 8192);
        std::set<int> types;
        for (auto* c : s.tracks[midiTrack]->track->getClips())
            if (auto* m = dynamic_cast<te::MidiClip*> (c))
                for (auto* e : m->getSequence().getControllerEvents()) types.insert (e->getType());
        report ("controllers: playback sequence", types.count (1) && types.count (7) && types.count (10) && types.count (11)
            && types.count (64) && types.count (74) && types.count (te::MidiControllerEvent::pitchWheelType)
            && types.count (te::MidiControllerEvent::channelPressureType));
        choose ("MIDI lane", 2);
        for (int width : { 760, 1240 })
        {
            roll->setSize (width, 610);
            tool ("Fit");
            roll->mouseExit (event (*roll, {}, {}, 1, 0));
            juce::FileOutputStream png (out.getChildFile ("curves-" + juce::String (width) + ".png"));
            png.setPosition (0); png.truncate();
            juce::PNGImageFormat().writeImageToStream (roll->createComponentSnapshot (roll->getLocalBounds()), png);
        }
        const auto savedCurves = juce::JSON::toString (midiCurves::write (controls()), true);
        const auto curveFile = out.getChildFile ("controllers.mlab.zip");
        report ("controllers: disk round trip", s.save (curveFile).wasOk() && s.open (curveFile).wasOk()
            && roll->open (midiTrack, "k") && juce::JSON::toString (midiCurves::write (controls()), true) == savedCurves && data() == original);
        const auto midiFile = out.getChildFile ("controllers.mid");
        const bool exported = s.exportMidi (midiFile).wasOk();
        juce::MidiFile file;
        juce::FileInputStream stream (midiFile);
        bool bend = false, pressure = false, released = false;
        if (exported && file.readFrom (stream))
            for (int i = 0; i < file.getNumTracks(); ++i)
                for (auto* eventItem : *file.getTrack (i))
                {
                    auto& m = eventItem->message;
                    if (m.isPitchWheel() && m.getPitchWheelValue() > 12000) bend = true;
                    if (m.isChannelPressure() && m.getChannelPressureValue() > 0) pressure = true;
                    if (m.isController() && m.getControllerNumber() == 64 && m.getControllerValue() == 0 && m.getTimeStamp() > 7 * file.getTimeFormat()) released = true;
                }
        report ("controllers: MIDI export", bend && pressure && released);
        const auto loaded = s.importMedia (midiFile, 0);
        report ("controllers: MIDI import", loaded.wasOk() && midiCurves::read (s.tracks.getLast()->json["clips"][0])[6].points.size() > 2);
        const auto clipCopy = s.clip (midiTrack, "k").clone();
        midiCurves::trim (clipCopy, 1);
        const auto trimmed = midiCurves::read (clipCopy);
        report ("controllers: trim carries current pedal state", trimmed[4].value (0, 4) == 127 && trimmed[4].value (0.75, 4) == 0);
        s.setSolo (midiTrack, true);
        midiCurves::Bank testPan;
        testPan[2].shape = midiCurves::hold;
        testPan[2].points = { {0, 0}, {1, 127} };
        const auto wave = out.getChildFile ("controller-pan.wav");
        const bool rendered = s.setControllers (midiTrack, "k", midiCurves::write (testPan)) && s.exportWav (wave).wasOk();
        juce::AudioFormatManager formats;
        formats.registerBasicFormats();
        std::unique_ptr<juce::AudioFormatReader> audio (formats.createReaderFor (wave));
        bool pans = false;
        if (rendered && audio && audio->numChannels == 2)
        {
            juce::AudioBuffer<float> window (2, (int) (audio->sampleRate * 0.18));
            const auto louder = [&] (double time, int channel)
            {
                audio->read (&window, 0, window.getNumSamples(), (juce::int64) (time * audio->sampleRate), true, true);
                const float a = window.getRMSLevel (channel, 0, window.getNumSamples());
                return a > 0.00001f && a > 2 * window.getRMSLevel (1-channel, 0, window.getNumSamples());
            };
            pans = louder (3.1, 0) && louder (3.6, 1);
        }
        report ("controllers: rendered pan switches stereo channels", pans);
        return 0;
    }

    // The same song must export to the same sound every time. --cores 0 uses every core.
    if (const int repeats = option (args, "--repeat").getIntValue(); repeats > 0)
    {
        if (const auto sound = option (args, "--sound"); sound.isNotEmpty())
        {
            s.ableton.findNow();
            r = s.loadAbleton (midiTrack, sound);
            report ("sound", r.wasOk(), r.getErrorMessage());
        }
        if (args.contains ("--cores")) StudioBehaviour::cores = option (args, "--cores").getIntValue();
        if (args.contains ("--only"))
            for (int i = 0; i < s.tracks.size(); ++i) s.setMute (i, i != option (args, "--only").getIntValue());
        const auto began = juce::Time::getMillisecondCounterHiRes();
        for (int i = 0; i < repeats; ++i) s.exportWav (out.getChildFile ("repeat-" + juce::String (i) + ".wav"));
        report ("repeat", true, juce::String ((juce::Time::getMillisecondCounterHiRes() - began) / repeats / 1000, 2) + " s each");
        return 0;
    }

    // The fixture overlaps a muted take with an audible one between beats 2 and 5.
    if (s.clip (audioTrack, "muted").isObject() && s.clip (audioTrack, "plays").isObject())
    {
        s.chooseTake (audioTrack, "muted", 3, 4);
        auto passes = s.tracks[audioTrack]->json["clips"];
        bool left = false, right = false;
        for (auto& c : *passes.getArray())
            if (! (bool) c["muted"])
            {
                left |= (double) c["start"] == 2 && (double) c["duration"] == 0.5;
                right |= (double) c["start"] == 4 && (double) c["offset"] == 1.25;
            }
        report ("comp: both sides keep their timing", passes.size() == 6 && left && right
                && ! (bool) s.clip (audioTrack, "muted")["muted"] && (bool) s.clip (audioTrack, "plays")["muted"]);
        report ("comp: undo restores both originals", s.undo() && s.tracks[audioTrack]->json["clips"].size() == 2
                && (bool) s.clip (audioTrack, "muted")["muted"]);
    }

    r = s.exportWav (out.getChildFile ("dry.wav"));
    report ("export dry", r.wasOk(), r.getErrorMessage());

    if (option (args, "--device").isNotEmpty())
    {
        s.rewind();
        s.play();
        wait (1500);
        report ("play", s.position() > 1.0 && s.position() < 2.0, juce::String (s.position(), 3) + " s after 1.5 s");
        s.stop();
        s.rewind();
        wait (200);

        const auto inputs = s.inputs();
        const auto take = [&] (int channel, bool stereo, const juce::String& name)
        {
            for (auto& i : inputs)
            {
                if (i.channel != channel || i.stereo != stereo) continue;
                s.rewind();
                auto started = s.record (-1, i);
                wait (3000);
                const float db = s.inputLevelDb();
                s.stop();
                wait (500);
                auto* clips = s.tracks.getLast()->json["clips"].getArray();
                const bool made = started.wasOk() && clips != nullptr && clips->size() == 1;
                report ("record " + name, made, started.failed() ? started.getErrorMessage() : "level " + juce::String (db, 1) + " dB");
                if (! made) return;
                auto c = clips->getFirst();
                s.song.audioFile (c["bufferId"].toString()).copyFileTo (out.getChildFile (name + ".wav"));
                out.getChildFile (name + ".json").replaceWithText (juce::JSON::toString (c));
                s.tracks.getLast()->track->setMute (true);
                return;
            }
            report ("record " + name, false, "input not offered");
        };
        take (0, false, "input-1");
        take (4, false, "input-5");
        take (0, true, "inputs-1-2");
    }

    if (effect.isNotEmpty())
    {
        r = load (s, audioTrack, juce::File (effect));
        report ("load effect", r.wasOk(), r.getErrorMessage());

        if (auto* p = instanceOn (s, audioTrack))
        {
            // Move a few sliders, so a restored plugin can't pass by simply being at its defaults.
            // Switches are left alone: they have no 0.37 position, and one of them is usually Bypass.
            int moved = 0;
            for (auto* q : p->getParameters())
                if (! q->isDiscrete() && moved < 6) { q->setValueNotifyingHost (0.37f); ++moved; }
            wait (500);
            r = s.exportWav (out.getChildFile ("effect.wav"));
            report ("export with effect", r.wasOk(), r.getErrorMessage());
        }
    }

    if (instrument.isNotEmpty())
    {
        r = load (s, midiTrack, juce::File (instrument));
        report ("load instrument", r.wasOk(), r.getErrorMessage());
        r = s.exportWav (out.getChildFile ("instrument.wav"));
        report ("export with instrument", r.wasOk(), r.getErrorMessage());
    }

    if (const auto wanted = option (args, "--ableton"); wanted.isNotEmpty())
    {
        const auto began = juce::Time::getMillisecondCounterHiRes();
        s.ableton.findNow();
        const auto& list = s.ableton.presets();
        int kits = 0, bad = 0;
        juce::String problems;
        for (auto& p : list)
        {
            kits += p.drums;
            if (wanted != "all") continue;
            AbletonLibrary::Sound sound;
            auto read = s.ableton.read (p.library + "/" + p.path, sound);
            if (read.wasOk())
            {
                auto plugin = s.tracks[0]->track->edit.getPluginCache().createNewPlugin (SampleInstrument::create());
                read = dynamic_cast<SampleInstrument&> (*plugin).load (sound.zones);
            }
            if (read.failed()) { ++bad; problems << p.name << ": " << read.getErrorMessage() << "; "; }
        }
        report ("Ableton sounds found", list.size() > 0, juce::String (list.size()) + ", " + juce::String (kits) + " of them drum kits, in "
                 + juce::String ((juce::Time::getMillisecondCounterHiRes() - began) / 1000, 1) + " s");
        if (wanted == "all") report ("every Ableton sound loads", bad == 0, juce::String (bad) + " didn't. " + problems.substring (0, 600));

        for (auto& p : list)
            if (p.name == "808 Core Kit" || p.name.startsWith ("808"))
            {
                AbletonLibrary::Sound kit;
                if (! p.drums || s.ableton.read (p.library + "/" + p.path, kit).failed()) continue;
                juce::StringArray pads;
                bool kick = false;
                for (auto& z : kit.zones)
                {
                    pads.add (juce::String (z.lowKey) + "=" + z.file.getFileNameWithoutExtension());
                    kick |= z.lowKey == 36 && (z.file.getFileName().containsIgnoreCase ("kick") || z.file.getFileName().containsIgnoreCase ("BD"));
                }
                report ("drum pads sit on the usual keys", kick, p.name + ": " + pads.joinIntoString (", ").substring (0, 260));
                break;
            }

        for (auto& p : list)
        {
            if (p.drums) continue;
            r = s.loadAbleton (midiTrack, p.library + "/" + p.path);
            report ("load Ableton sound", r.wasOk(), r.wasOk() ? p.name : r.getErrorMessage());
            r = s.exportWav (out.getChildFile ("ableton.wav"));
            r = s.exportWav (out.getChildFile ("ableton-again.wav"));
            break;
        }
        report ("a song can't point outside the library", s.loadAbleton (midiTrack, "Core Library/../../../../../../../etc/hosts").failed()
                                                            && s.loadAbleton (midiTrack, "Core Library/../Themes/x.adg").failed());
    }

    if (option (args, "--device").isNotEmpty())
    {
        const auto count = [&] { return s.tracks[midiTrack]->json["clips"].size(); };
        const int before = count();
        s.setKeysTrack (midiTrack);
        s.rewind();
        for (auto& i : s.inputs()) if (i.channel == 0 && ! i.stereo) { s.watchInput (i); break; }
        wait (1500);
        s.inputLevelDb();
        wait (100);
        const float quiet = s.inputLevelDb();
        s.playKey (60, 0.9f, true);
        wait (400);
        const float loud = s.inputLevelDb();
        s.playKey (60, 0, false);
        report ("keys are heard while stopped", loud > -50 && loud > quiet + 20, juce::String (quiet, 1) + " dB, then " + juce::String (loud, 1) + " dB");
        wait (1000);
        r = s.recordKeys (midiTrack);
        wait (700);
        for (int note : { 60, 64, 67 }) { s.playKey (note, 0.8f, true); wait (200); s.playKey (note, 0, false); wait (100); }
        s.stop();
        wait (500);
        const auto clip = count() > before ? (*s.tracks[midiTrack]->json["clips"].getArray())[count() - 1] : juce::var();
        juce::String heard;
        if (auto* notes = clip["notes"].getArray()) for (auto& n : *notes) heard << (int) n["pitch"] << "@" << juce::String ((double) n["start"] * s.song.secondsPerBeat(), 2) << " ";
        report ("record the keys", r.wasOk() && clip["notes"].size() == 3 && heard.startsWith ("60@"), r.failed() ? r.getErrorMessage() : heard);
        if (count() > before) s.tracks[midiTrack]->json["clips"].getArray()->removeLast();
    }

    const auto values = [&] (int track)
    {
        juce::StringArray v;
        if (auto* p = instanceOn (s, track)) for (int i = 0; i < juce::jmin (40, p->getParameters().size()); ++i) 
        {
            auto* q = p->getParameters()[i];
            v.add (q->getName (40) + "=" + juce::String (q->getValue(), 3) + (q->isDiscrete() ? " (" + juce::String (q->getNumSteps()) + " steps)" : juce::String()));
        }
        return v;
    };
    auto before = values (audioTrack);
    before.addArray (values (midiTrack));
    const auto saved = out.getChildFile ("saved.mlab.zip");
    r = s.save (saved);
    report ("save", r.wasOk(), r.getErrorMessage());
    r = s.open (saved);
    const auto restored = [&] { return (effect.isEmpty() || s.tracks[audioTrack]->firstPlugin() != nullptr) && (instrument.isEmpty() || s.tracks[midiTrack]->plugin != nullptr); };
    for (int i = 0; i < 1300 && ! restored(); ++i) wait (50);
    wait (300);
    auto after = values (audioTrack);
    after.addArray (values (midiTrack));
    juce::StringArray lost;
    for (int i = 0; i < before.size(); ++i) if (before[i] != after[i]) lost.add (before[i] + " became " + after[i]);
    if (option (args, "--ableton").isNotEmpty())
        report ("Ableton sound comes back", s.tracks[midiTrack]->ableton.isNotEmpty() && s.tracks[midiTrack]->plugin != nullptr, s.tracks[midiTrack]->ableton);
    report ("reopen", r.wasOk() && restored() && lost.isEmpty(), lost.isEmpty() ? s.notes.joinIntoString (" | ") : lost.joinIntoString ("; "));
    r = s.exportWav (out.getChildFile ("reopened.wav"));
    report ("export reopened", r.wasOk(), r.getErrorMessage());

    const int imported = s.tracks.size();
    const auto added = s.importMedia (out.getChildFile ("dry.wav"), 4);
    report ("editing: WAV imports to a new track", added.wasOk() && s.tracks.size() == imported + 1, added.getErrorMessage());
    if (added.wasOk())
    {
        const auto first = s.tracks[imported]->json["clips"][0]["id"].toString();
        s.clipLevel (imported, first, 0.75, 0.1, 0.1);
        const bool split = s.splitClip (imported, first, 6);
        const auto fade = s.crossfade (imported, first);
        const auto clips = s.tracks[imported]->json["clips"];
        report ("editing: crossfade uses trimmed source", split && fade.wasOk() && clips.size() == 2
                && (double) clips[0]["gain"] == 0.75 && (double) clips[0]["fadeOut"] > 0
                && clips[0]["fadeOut"] == clips[1]["fadeIn"], fade.getErrorMessage());
        if (clips.size() == 2)
        {
            s.batch (imported, { first, clips[1]["id"].toString() }, Session::Batch::duplicate);
            report ("editing: duplicate a pair and undo", s.tracks[imported]->json["clips"].size() == 4
                    && s.undo() && s.tracks[imported]->json["clips"].size() == 2);
        }
        s.marker (4, "Verse");
        report ("editing: add marker", s.song.project["markers"].size() > 0);
    }
    return 0;
}

int runWindowTest (const juce::StringArray& args)
{
    const juce::File song (option (args, "--song")), out (option (args, "--out")), effect (option (args, "--effect"));
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        Session s ("Music Lab Studio Self Test", 256);
        if(args.contains("--stage"))
        {
            int failed=0;
            auto check=[&](juce::String name,bool ok){report(name,ok);failed+=!ok;};
            MainView host(s);
            auto* b=findChild<juce::TextButton>(host,[](auto& x){return x.getButtonText()=="Live stage";});
            if(!b)return 1;
            b->triggerClick();wait(200);
            auto* live=findChild<LiveStage>(host,[](auto&){return true;});
            if(!live)return 2;
            auto& stage=*live;
            check("Enter stage",stage.active && s.stageListening && !s.isRecording() && stage.tracks.getSelectedId()>0);
            auto cc=[&](int chan,int n,int v){s.onStageMidi("Keys",juce::MidiMessage::controllerEvent(chan,n,v));};
            stage.learn[0].onClick();cc(3,16,85);
            check("Learn device and channel",stage.learning==-1 && stage.bindings[0].channel==3 && stage.sliders[0].getValue()==85);
            cc(4,16,20);
            s.onStageMidi("Other",juce::MidiMessage::controllerEvent(3,16,20));
            check("Reject other device and channel",stage.sliders[0].getValue()==85);
            stage.bindings[0]={};stage.load();cc(3,16,83);
            check("Restore learned mapping",stage.sliders[0].getValue()==83);
            stage.learn[2].onClick();cc(3,16,44);
            check("Move binding",stage.bindings[0].number==-1 && stage.sliders[2].getValue()==44);
            stage.learn[1].onClick();cc(1,11,55);
            check("Protect expression",stage.learning==1);
            stage.keyPressed(juce::KeyPress(juce::KeyPress::escapeKey));
            check("Cancel learn",stage.active && stage.learning<0);
            cc(1,11,89);cc(1,64,64);cc(1,1,21);
            check("Native pedals and mod",stage.sliders[0].getValue()==89 && stage.sliders[3].getValue()==127 && stage.sliders[1].getValue()==21);
            cc(1,64,63);check("Pedal up",stage.sliders[3].getValue()==0);
            s.onStageMidi("Keys",juce::MidiMessage::noteOn(1,61,.8f));
            check("Physical key display",stage.state.isNoteOn(1,61));
            stage.panic.onClick();check("Panic clears keyboard",!stage.state.isNoteOn(1,61) && stage.sliders[0].getValue()==127);
            stage.clear.onClick();check("Clear bindings",stage.bindings[2].number<0);
            check("Supported buffer choice",LiveStage::preferred({64,128,256,512},512)==128 && LiveStage::preferred({64,256},256)==64 && !LiveStage::preferred({256,512},512));
            stage.message("Play A through L. CC 11 controls expression and CC 64 sustains. Escape exits.");
            for(int width:{960,1440}){
                host.setSize(width,width==960?460:900);wait(120);
                check("Panel fits "+juce::String(width),stage.getWidth()==width && stage.sliders[0].getHeight()>=24 && stage.piano.getHeight()>=100 && !stage.piano.getBounds().intersects(stage.clear.getBounds()));
                juce::FileOutputStream png(out.getChildFile("Stage"+juce::String(width)+".png"));
                juce::PNGImageFormat().writeImageToStream(host.createComponentSnapshot(host.getLocalBounds()),png);
            }
            stage.state.noteOn(1,62,.8f);
            stage.back.onClick();
            check("Exit releases keys",!stage.active && !s.stageListening && !s.onStageMidi && !stage.state.isNoteOn(1,62) && !s.isRecording());
            juce::LookAndFeel::setDefaultLookAndFeel(nullptr);
            return failed;
        }
        if(args.contains("--access"))
        {
            int failed=0;
            auto check=[&](juce::String msg,bool ok){report(msg,ok);failed+=!ok;};
            theme::use("High Contrast");look.apply();
            StudioViewport shell(s,false);
            auto& v=shell.editor;
            const auto count=s.tracks.size();
            auto* button=findChild<juce::TextButton>(v,[](auto& b){return b.getButtonText()=="Record view";});
            auto* rec=findChild<juce::TextButton>(v,[](auto& b){return b.getButtonText()=="Record";});
            auto* arm=findChild<juce::TextButton>(v,[](auto& b){return b.getComponentID()=="track-arm";});
            check("Arm icon with descriptive label",arm && arm->getTitle().startsWith("Arm ") && arm->getWantsKeyboardFocus());
            check("Record view and transport distinct",button && rec && button!=rec && rec->getTitle()=="Record" && rec->getWantsKeyboardFocus());
            if(button)button->triggerClick();
            wait(180);
            for(int width:{960,1440}){
                shell.setSize(width,width==960?560:920);
                for(int percent:{100,110,125,150,175,200}){
                    v.setAccess(percent,true,false);
                    auto area=shell.viewport.getViewArea();
                    auto& paper=shell.canvas;
                    check(juce::String(width)+" at "+juce::String(percent),v.getWidth()>=960 && v.getHeight()>=460 && v.reducedMotion && area.getWidth()>0 && paper.getWidth()>=v.getWidth()*percent/100 && !s.isRecording() && s.tracks.size()==count);
                    shell.viewport.setViewPosition(10000,10000);
                    auto end=shell.viewport.getViewArea();
                    check("Right and bottom edges reachable",end.getRight()>=paper.getWidth()-1 && end.getBottom()>=paper.getHeight()-1);
                    shell.viewport.setViewPosition(0,0);
                    if(percent==125 || percent==100){
                        juce::FileOutputStream png(out.getChildFile(juce::String(width)+"-"+juce::String(percent)+".png"));
                        juce::PNGImageFormat().writeImageToStream(shell.createComponentSnapshot(shell.getLocalBounds()),png);
                    }
                }
            }
            v.setAccess(175,true);v.setAccess(100,false,false);v.restoreAccess();
            check("Preferences round trip",v.interfaceScale==175 && v.reducedMotion);
            v.setAccess(-1,false,false);
            check("Invalid zoom falls back",v.interfaceScale==100);
            const auto& themeNow=theme::now();
            check("High contrast selected",juce::String(themeNow.name)=="High Contrast");
            juce::LookAndFeel::setDefaultLookAndFeel(nullptr);
            return failed;
        }
        if(args.contains("--controls"))
        {
            int failed=0;
            auto check=[&](const char* label,bool ok){ report(label,ok); if(!ok)++failed; };
            check("Mackie port filter",isXTouchOne("X-TOUCH ONE") && !isXTouchOne("Keys"));
            MechanicalSlider slider;
            slider.setRange(0,1.2); slider.unit=MechanicalSlider::gainDb;
            check("Fader dB",slider.enterValue("-6") && std::abs(slider.getValue()-.501187)<.00001);
            check("Reject malformed values",!slider.enterValue("nan")&&!slider.enterValue("2 dB")&&!slider.enterValue("9"));
            slider.setRange(-1,1);slider.unit=MechanicalSlider::panPercent;
            check("Pan",slider.enterValue("-32.5") && std::abs(slider.getValue()+.325)<.00001);
            s.setSig(6,8);s.setClick(true);s.configureClick(9,1,60,true,2,false);
            auto& c=s.monitorOut->click;
            check("6/8 timing",c.beats==6 && std::abs(c.step-s.song.secondsPerBeat()/2)<.00001);
            SessionClick test=c;
            juce::AudioBuffer<float> buffer(2,1024);
            auto peak=[&](int beat){buffer.clear();test.render(buffer,beat*test.step);return buffer.getMagnitude(0,1024);};
            check("Selected eighths",peak(0)>0 && peak(1)==0 && peak(2)==0 && peak(3)>0 && peak(4)==0 && peak(5)==0 && peak(6)>0);
            check("Downbeat accent",peak(0)>peak(3));
            float last=0;
            for(int index=0;index<4;++index){test.sound=index;auto a=peak(0);check("Distinct click",a>0 && a!=last);last=a;}
            test.volume=30;check("Half amplitude",std::abs(peak(0)-last/2)<.00001);
            test.volume=0;check("Mute",peak(0)==0);
            test.volume=60;test.enabled=false;test.counting=true;
            check("Count with click off",peak(-1)>0 && peak(-2)>0 && peak(0)==0);
            test.enabled=true;test.recordingOnly=true;test.counting=false;
            check("Playback silent",peak(0)==0);test.taking=true;check("Recording click",peak(0)>0);
            auto file=out.getChildFile("click.json");
            auto saved=s.save(file);s.configureClick(1,2,15,false,0,true);
            check("Session round trip",saved.wasOk() && s.open(file).wasOk() && c.mask==9 && c.sound==1 && c.volume==60 && s.countBars==2 && c.enabled && c.accent && !c.recordingOnly);
            check("Monitor starts off",!s.hearingArmed() && s.hearArmed().failed());
            auto first=s.addTrack(false), second=s.addTrack(false);
            s.setArmed(first,true);
            s.setInput(first,Session::Input{});
            check("No input stays silent",s.hearArmed().failed() && !s.hearingArmed());
            s.setArmed(second,true);
            s.setInput(first,{0,true,"Stereo",{}});
            s.setInput(second,{1,false,"Right",{}});
            check("Reject duplicate armed channels",s.hearArmed().getErrorMessage().contains("overlap") && !s.hearingArmed() && !s.isRecording());
            SongSettings panel(s);
            juce::FileOutputStream png(out.getChildFile("Session.png"));
            juce::PNGImageFormat().writeImageToStream(panel.createComponentSnapshot(panel.getLocalBounds(),true,2),png);
            juce::LookAndFeel::setDefaultLookAndFeel(nullptr);
            return failed;
        }
        if (args.contains ("--close"))      // closing the window while the Ableton library is still being read
        {
            { MainView window (s); }
            wait (3000);
            report ("Window closed during the Ableton scan", true);
            juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
            return 0;
        }
        if (args.contains ("--layouts"))
        {
            MainView window (s);
            const auto count = s.tracks.size();
            for (int width : { 1280, 960 })
            {
                window.setSize (width, width == 960 ? 560 : 820);
                for (auto name : {"Compose", "Perform", "Record view", "Mix", "Hide panel", "Show panel", "Master"})
                {
                    auto* b = findChild<juce::TextButton> (window, [&] (auto& c) { return c.getButtonText() == name && c.isVisible(); });
                    if (b) b->triggerClick();
                    wait (160);
                    bool ok = b && b->getWidth() > 50 && s.tracks.size() == count && !s.isRecording();
                    if (!juce::String(name).contains ("panel")) ok = ok && b->getToggleState();
                    report (juce::String ("Layout ") + name, ok);
                    juce::FileOutputStream png (out.getChildFile (juce::String(width) + name + ".png"));
                    juce::PNGImageFormat().writeImageToStream (window.createComponentSnapshot (window.getLocalBounds()), png);
                }
            }
            juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
            return 0;
        }
        const auto error = useDevice (s, option (args, "--device"));
        report ("window: device", error.isEmpty(), error);
        MainView view (s);
        view.openFile (song);
        wait (200);

        const auto picture = [&] (const juce::String& name)
        {
            juce::FileOutputStream f (out.getChildFile (name + ".png"));
            f.setPosition (0); f.truncate();
            juce::PNGImageFormat().writeImageToStream (view.createComponentSnapshot (view.getLocalBounds(), true, 2.0f), f);
        };
        const auto press = [&] (const juce::String& text)
        {
            auto* b = findChild<juce::TextButton> (view, [&] (auto& c) { return c.getButtonText() == text && c.isEnabled(); });
            if (b != nullptr) b->triggerClick();
            wait (300);
            return b != nullptr;
        };
        const auto shows = [&] (const juce::String& text) { return findChild<juce::Label> (view, [&] (auto& l) { return l.getText().contains (text); }) != nullptr; };
        const auto until = [] (std::function<bool()> done) { for (int i = 0; i < 1300 && ! done(); ++i) wait (50); return done(); };

        picture ("1-open");
        report ("window: Play", press ("Play") && s.isPlaying());
        wait (700);
        picture ("2-playing");
        report ("window: Stop", press ("Stop") && ! s.isPlaying());
        view.keyPressed (juce::KeyPress (juce::KeyPress::spaceKey)); wait (300);
        const bool spacePlays = s.isPlaying();
        view.keyPressed (juce::KeyPress (juce::KeyPress::spaceKey)); wait (300);
        report ("window: Space plays and stops", spacePlays && ! s.isPlaying());
        report ("window: To start", press ("To start") && s.position() < 0.01);
        view.select (-1);
        report ("window: Record asks for an input", press ("Record") && ! s.isRecording() && shows ("Choose an input"));

        auto* box = findChild<juce::ComboBox> (view, [] (auto& c) { return c.getTitle() == "Record from"; });
        box->setSelectedItemIndex (0, juce::sendNotificationSync);
        report ("window: Record", press ("Record") && s.isRecording(), box->getText());
        wait (2000);
        picture ("3-recording");
        report ("window: controls lock while recording", ! press ("Open song") && ! press ("Export WAV"));
        const int before = s.tracks.size();
        report ("window: Stop recording", press ("Stop recording") && ! s.isRecording() && s.tracks.getLast()->json["clips"].size() == 1, juce::String (before) + " tracks");

        // The menus can't open off-screen, so the plugins are chosen here and everything after it is the session's and window's.
        report ("mixer: two inserts", load (s, 2, effect).wasOk() && load (s, 2, effect).wasOk() && s.slots (2).size() == 2 && s.slots (2)[1].loaded);
        const auto first = s.slots (2)[0].id, second = s.slots (2)[1].id;
        s.showSlot (2, first);
        wait (700);
        report ("mixer: plugin's own window", s.tracks[2]->inserts[0].plugin->windowState->isWindowShowing(), s.slots (2)[0].name);
        s.moveSlot (2, second, -1);
        const auto placeOf = [&] (int i) { return s.tracks[2]->track->pluginList.indexOf (s.tracks[2]->inserts[(size_t) i].plugin.get()); };
        report ("mixer: inserts change places", s.slots (2)[0].id == second && s.tracks[2]->inserts[0].id == second && placeOf (0) >= 0 && placeOf (0) < placeOf (1));
        s.setSlotOn (2, first, false);
        report ("mixer: insert off", ! s.tracks[2]->inserts[1].plugin->isEnabled() && ! s.slots (2)[1].on);
        picture ("4-mixer");
        s.removeSlot (2, second);
        report ("mixer: remove an insert", s.slots (2).size() == 1 && s.tracks[2]->inserts.size() == 1);
        s.undo();
        report ("undo: brings a removed plugin back", until ([&] { return s.tracks[2]->inserts.size() == 2; }) && s.slots (2)[0].id == second && ! s.tracks[2]->inserts[1].plugin->isEnabled());

        s.setSlotOn (2, second, false);         // the reverb's tail would blur the measurements

        // Meters and pan, measured on the track that plays the test recording.
        auto* fader = findChild<juce::Slider> (view, [&] (auto& c) { return c.getTitle() == s.tracks[2]->json["name"].toString() + " volume"; });
        const auto loud = [&]
        {
            wait (1500);                        // let the meters fall from the last time
            float l = -100, r = -100;
            s.setPosition (1.3);
            s.play();
            for (int i = 0; i < 12; ++i) { wait (50); l = juce::jmax (l, s.tracks[2]->levels.left); r = juce::jmax (r, s.tracks[2]->levels.right); if (i == 6 && l > -30 && r > -30) picture ("5-meters"); }
            s.stop();
            wait (100);
            return std::pair { l, r };
        };
        for (auto* t : s.tracks) t->track->setMute (false);
        fader->setValue (1.0, juce::sendNotificationSync);
        const auto full = loud();
        fader->setValue (0.5, juce::sendNotificationSync);
        const auto half = loud();
        report ("mixer: fader and meter agree", full.first > -30 && std::abs (full.first - half.first - 6.02f) < 1.5f, juce::String (full.first, 1) + " dB, then " + juce::String (half.first, 1) + " dB");
        s.setPan (2, -1);
        const auto left = loud();
        report ("mixer: pan", left.first > left.second + 40, juce::String (left.first, 1) + " dB left, " + juce::String (left.second, 1) + " dB right");
        s.setPan (2, 0);

        // Clip editing through the lanes themselves, with a real mouse path.
        auto clips = [&] (int t) { return s.tracks[t]->json["clips"].getArray(); };
        auto* row = findChild<juce::Component> (view, [] (auto& c) { return c.getTitle().startsWith ("Track 3,"); });
        while (clips (2)->size() > 1) s.deleteClip (2, (*clips (2))[clips (2)->size() - 1]["id"].toString());
        const auto id = (*clips (2))[0]["id"].toString();
        const auto number = [&] (const char* key) { return SongFile::number (s.clip (2, id), key, -1); };
        const double spb = s.song.secondsPerBeat();
        s.trimClip (2, id, number ("start") + 0.5, number ("start") + s.clipLength (s.clip (2, id)));
        const double start0 = number ("start"), offset0 = number ("offset"), length0 = s.clipLength (s.clip (2, id));
        const int laneW = row->getWidth() - 330;
        const double total = juce::jmax (8.0, std::ceil (s.song.lengthSeconds() / (4 * spb) + 1.5)) * 4;
        const auto pixel = [&] (double beats) { return 330 + (float) (beats / total * laneW); };
        const auto dragMouse = [&] (float from, float to, float dy)
        {
            const auto source = juce::Desktop::getInstance().getMainMouseSource();
            const auto now = juce::Time::getCurrentTime();
            const auto event = [&] (float x, float y, bool moved) { return juce::MouseEvent (source, { x, y }, juce::ModifierKeys::leftButtonModifier, 1.0f, 0, 0, 0, 0, row, row, now, { from, 45.0f }, now, 1, moved); };
            row->mouseDown (event (from, 45, false));
            row->mouseDrag (event ((from + to) / 2, 45 + dy / 2, true));
            row->mouseDrag (event (to, 45 + dy, true));
            row->mouseUp (event (to, 45 + dy, true));
            wait (100);
        };
        dragMouse (pixel (start0 + length0 / 2), pixel (start0 + length0 / 2 + 2), 0);
        report ("clip: drag moves it, on the beat", std::abs (number ("start") - start0 - 2) <= 0.51 && std::abs (number ("start") - std::round (number ("start"))) < 0.001, juce::String (start0) + " to " + juce::String (number ("start")));
        const double start1 = number ("start");
        dragMouse (pixel (start1) + 2, pixel (start1 + 1) + 2, 0);
        report ("clip: left edge trims, sound stays put", std::abs (number ("start") - start1 - 1) < 0.001 && std::abs (number ("offset") - offset0 - spb) < 0.001, juce::String (number ("offset"), 3));
        dragMouse (pixel (number ("start")) + 2, pixel (0), 0);
        report ("clip: can't be stretched past its sound", number ("offset") > -0.0001 && std::abs (number ("offset")) < 0.02, juce::String (number ("offset"), 3));
        s.setPosition ((number ("start") + 1.5) * spb);
        wait (50);
        report ("clip: Split", press ("Split") && clips (2)->size() == 2 && std::abs (s.clipLength (s.clip (2, id)) - 1.5) < 0.01);
        picture ("6-split");
        report ("clip: Duplicate", press ("Duplicate") && clips (2)->size() == 3);
        report ("clip: Delete", press ("Delete") && clips (2)->size() == 2);
        report ("undo: button steps back", press ("Undo") && press ("Undo") && press ("Undo") && clips (2)->size() == 1);
        report ("undo: Redo", press ("Redo") && clips (2)->size() == 2);
        press ("Undo");

        // A melody: splitting and trimming keep every note where it was.
        int keysRow = -1;
        for (int i = 0; i < s.tracks.size(); ++i) if (s.tracks[i]->isInstrument() && clips (i)->size() > 0 && keysRow < 0) keysRow = i;
        const auto midi = (*clips (keysRow))[0]["id"].toString();
        const double from = SongFile::number (s.clip (keysRow, midi), "start", 0);
        s.splitClip (keysRow, midi, from + 1);
        const auto rightHalf = (*clips (keysRow))[clips (keysRow)->size() - 1];
        report ("clip: held notes carry over a split", s.clip (keysRow, midi)["notes"].size() == 3 && rightHalf["notes"].size() == 3 && std::abs ((double) rightHalf["notes"][0]["duration"] - 1) < 0.001 && std::abs ((double) s.clip (keysRow, midi)["notes"][0]["duration"] - 1) < 0.001);
        report ("clip: stays on its own kind of track", ! s.moveClip (keysRow, midi, 2, 0) && s.pasteClip (2, rightHalf, 0).isEmpty());

        // The piano roll, with a real mouse path. The clip holds C, E and G for one beat each.
        const double place = s.song.secondsPerBeat();
        const auto played = [&]                 // what the engine will play, not what the song says
        {
            juce::StringArray list;
            for (auto* c : s.tracks[keysRow]->track->getClips())
                if (auto* m = dynamic_cast<te::MidiClip*> (c); m != nullptr && std::abs (m->getPosition().getStart().inSeconds() - from * place) < 0.001)
                    for (auto* n : m->getSequence().getNotes())
                        list.add (juce::String (n->getNoteNumber()) + "@" + juce::String (n->getStartBeat().inBeats(), 2) + "+" + juce::String (n->getLengthBeats().inBeats(), 2) + "v" + juce::String (n->getVelocity()));
            list.sort (true);
            return list.joinIntoString (" ");
        };
        {
            auto* lane = findChild<juce::Component> (view, [&] (auto& c) { return c.getTitle().startsWith ("Track " + juce::String (keysRow + 1) + ","); });
            const auto source = juce::Desktop::getInstance().getMainMouseSource();
            const auto now = juce::Time::getCurrentTime();
            const auto event = [&] (juce::Component& c, juce::Point<float> p, juce::Point<float> began, int clicks, int mods) { return juce::MouseEvent (source, p, juce::ModifierKeys::leftButtonModifier | mods, 1.0f, 0, 0, 0, 0, &c, &c, now, began, now, clicks, p != began); };
            const juce::Point<float> onClip { pixel (from + 0.5), 45 };
            lane->mouseDown (event (*lane, onClip, onClip, 1, 0));
            lane->mouseUp (event (*lane, onClip, onClip, 1, 0));
            lane->mouseDoubleClick (event (*lane, onClip, onClip, 2, 0));
            wait (100);
            auto* roll = findChild<PianoRoll> (view, [] (auto&) { return true; });
            report ("notes: double-click opens the piano roll", roll != nullptr && roll->allNotes().size() == 3);
            if (roll == nullptr) return 0;

            const auto stroke = [&] (juce::Point<float> a, juce::Point<float> b, int mods = 0)
            {
                roll->mouseDown (event (*roll, a, a, 1, mods));
                if (a != b) { roll->mouseDrag (event (*roll, (a + b) / 2, a, 1, mods)); roll->mouseDrag (event (*roll, b, a, 1, mods)); }
                roll->mouseUp (event (*roll, b, a, 1, mods));
                wait (60);
            };
            const auto twice = [&] (juce::Point<float> p) { stroke (p, p); roll->mouseDown (event (*roll, p, p, 2, 0)); roll->mouseDoubleClick (event (*roll, p, p, 2, 0)); roll->mouseUp (event (*roll, p, p, 2, 0)); wait (60); };
            const auto at = [&] (double beat, int pitch) { return roll->placeOf (beat, pitch).toFloat(); };
            const auto note = [&] (int pitch) { for (auto& n : roll->allNotes()) if (n.pitch == pitch) return n; return PianoRoll::Note { {}, -1 }; };
            const auto key = [&] (int code, int mods = 0) { view.keyPressed (juce::KeyPress (code, mods, 0)); wait (60); };
            const auto original = played();

            stroke (at (0.5, 60), at (0.5, 62));
            report ("notes: drag up changes the pitch", note (62).pitch == 62 && note (62).start == 0 && played().contains ("62@0.00+1.00") && ! played().contains ("60@"), played());
            stroke (at (0.99, 64) , at (0.52, 64));
            report ("notes: drag the end changes the length", std::abs (note (64).length - 0.5) < 0.001 && played().contains ("64@0.00+0.50"), played());
            stroke (at (0.25, 64), at (0.53, 64));
            report ("notes: drag across changes the time, on the grid", std::abs (note (64).start - 0.25) < 0.001 && played().contains ("64@0.25+0.50"), played());
            stroke (at (0.45, 64), at (0.53, 64), juce::ModifierKeys::ctrlModifier);
            const double loose = note (64).start;
            report ("notes: Control moves freely", loose > 0.28 && loose < 0.4, juce::String (loose, 3));
            press ("Quantize");
            report ("notes: Quantize lines it up again", std::abs (note (64).start - 0.25) < 0.001 && std::abs (note (62).start) < 0.001);

            const auto lower = roll->velocityLane();
            const double was = note (64).velocity;
            const float stem = at (0.25, 64).x + 1, high = (float) lower.getBottom() - (float) was * ((float) lower.getHeight() - 8);
            stroke ({ stem, high }, { stem, high + 20 });
            report ("notes: velocity lane", note (64).velocity < was - 0.2 && std::abs (note (62).velocity - was) < 0.001 && played().contains ("64@0.25+0.50v" + juce::String (juce::roundToInt (note (64).velocity * 127))), juce::String (was, 2) + " to " + juce::String (note (64).velocity, 2));

            twice (at (0.55, 65));
            report ("notes: double-click adds one", roll->allNotes().size() == 4 && note (65).start == 0.5 && note (65).chosen);
            picture ("7-notes");
            key (juce::KeyPress::upKey);
            key (juce::KeyPress::upKey, juce::ModifierKeys::shiftModifier);
            key (juce::KeyPress::rightKey);
            report ("notes: arrow keys move it", note (78).start == 0.75, juce::String (note (78).start));
            key (juce::KeyPress::deleteKey);
            const bool gone = roll->allNotes().size() == 3;
            key (juce::KeyPress::deleteKey);
            report ("notes: Delete takes notes, never the clip", gone && roll->allNotes().size() == 3 && s.clip (keysRow, midi).isObject());
            if (auto* f = findChild<juce::TextButton> (*roll, [] (auto& c) { return c.getButtonText() == "Fit"; })) f->triggerClick();     // the arrows scrolled away
            wait (100);
            key ('a', juce::ModifierKeys::commandModifier);
            stroke (at (0.6, 62), at (0.6, 0));
            report ("notes: a chord stays in shape at the edge", roll->allNotes().size() == 3 && note (0).pitch == 0 && note (2).pitch == 2 && note (5).pitch == 5, played());
            while (played() != original && s.canUndo()) s.undo();
            report ("notes: undo steps all the way back", played() == original && roll->allNotes().size() == 3 && note (60).length == 1, played());
            s.redo();
            report ("notes: the roll follows redo", note (62).pitch == 62);
            twice (at (0.3, 70));
            for (auto& t : theme::all()) { theme::use (t.name); view.applyTheme(); picture ("notes-" + juce::String (t.name)); }
            theme::use ("Night"); view.applyTheme();
            press ("Done");
            report ("notes: Done goes back to the mixer", ! roll->isVisible() && findChild<juce::Slider> (view, [] (auto& c) { return c.getTitle() == "Master volume"; }) != nullptr);
        }

        // Choosing a part of the timeline, its right-click menus, and looping.
        {
            const auto source = juce::Desktop::getInstance().getMainMouseSource();
            const auto now = juce::Time::getCurrentTime();
            const auto event = [&] (juce::Component& c, juce::Point<float> p, juce::Point<float> began, int button, int clicks = 1) { return juce::MouseEvent (source, p, button, 1.0f, 0, 0, 0, 0, &c, &c, now, began, now, clicks, p != began); };
            const auto rowOf = [&] (int i) { return findChild<juce::Component> (view, [&] (auto& c) { return c.getTitle().startsWith ("Track " + juce::String (i + 1) + ","); }); };
            const auto menuAt = [&] (juce::Component& c, juce::Point<float> p)
            {
                c.mouseDown (event (c, p, p, juce::ModifierKeys::rightButtonModifier));
                c.mouseUp (event (c, p, p, juce::ModifierKeys::rightButtonModifier));
                auto& desktop = juce::Desktop::getInstance();
                if (auto* menu = desktop.getComponent (desktop.getNumComponents() - 1); menu != nullptr && menu != view.getTopLevelComponent())
                {
                    static int number = 0;
                    const auto file = juce::File (juce::SystemStats::getEnvironmentVariable ("MENU_PICTURES", juce::File::getSpecialLocation (juce::File::tempDirectory).getFullPathName())).getChildFile ("menu-" + juce::String (++number) + ".png");
                    file.deleteFile();
                    juce::FileOutputStream out (file);
                    juce::PNGImageFormat().writeImageToStream (menu->createComponentSnapshot (menu->getLocalBounds(), true, 2.0f), out);
                }
                const bool open = juce::PopupMenu::dismissAllActiveMenus();      // at once: a menu closes by itself while another app is in front
                wait (200);
                return open;
            };
            auto& keysLane = *rowOf (keysRow);
            const juce::Point<float> a { pixel (16), 45 }, b { pixel (20), 45 };
            report ("timeline: right-click an empty part opens a menu", menuAt (keysLane, a));
            report ("timeline: right-click a clip opens a menu", menuAt (keysLane, { pixel (from + 0.5), 45 }));
            report ("timeline: right-click the numbers opens a menu", menuAt (view, { 12 + pixel (16), 74 }));

            keysLane.mouseDown (event (keysLane, a, a, juce::ModifierKeys::leftButtonModifier));
            keysLane.mouseDrag (event (keysLane, b, a, juce::ModifierKeys::leftButtonModifier));
            keysLane.mouseUp (event (keysLane, b, a, juce::ModifierKeys::leftButtonModifier));
            wait (100);
            picture ("8-range");
            press ("Loop");
            const auto l = s.loop();
            report ("timeline: drag chooses a part, Loop loops it", l.on && l.start == 16 && l.end == 20, juce::String (l.start) + " to " + juce::String (l.end));

            s.setLoop ({ true, 2, 4 });
            s.setPosition (2 * place);
            press ("Play");
            double lowest = 1.0e9, highest = 0;
            for (int i = 0; i < 50; ++i) { wait (50); lowest = juce::jmin (lowest, s.position()); highest = juce::jmax (highest, s.position()); }
            const bool still = s.isPlaying();
            picture ("9-loop");
            press ("Stop");
            report ("loop: goes round and stays inside", still && lowest > 2 * place - 0.05 && highest < 4 * place + 0.05 && highest > 4 * place - 0.2, juce::String (lowest, 2) + " to " + juce::String (highest, 2) + " s");
            press ("Loop");
            report ("loop: button turns it off", ! s.loop().on);

            // The playhead: it can be held, it glides, and the view follows it.
            auto* head = findChild<Playhead> (view, [&] (auto& c) { return c.getParentComponent() == &view; });
            const auto left = juce::ModifierKeys::leftButtonModifier;
            s.setPosition (4 * place);
            wait (100);
            const auto grip = head->handle().toFloat();
            report ("playhead: only the handle takes the mouse", head->hitTest ((int) grip.x, (int) grip.y) && ! head->hitTest ((int) grip.x, 60) && ! head->hitTest ((int) grip.x + 30, (int) grip.y));
            head->mouseDown (event (*head, grip + juce::Point<float> (4, 0), grip + juce::Point<float> (4, 0), left));
            const bool stays = std::abs (s.position() - 4 * place) < 0.001;
            const float perBeat = (float) (pixel (1) - pixel (0));
            head->mouseDrag (event (*head, grip + juce::Point<float> (4 + 3.1f * perBeat, 0), grip + juce::Point<float> (4, 0), left));
            wait (60);
            picture ("10-scrub");
            head->mouseUp (event (*head, grip, grip, left));
            report ("playhead: a press leaves it, a drag moves it on the grid", stays && std::abs (s.position() - 7 * place) < 0.001 && std::abs (head->lineX() - grip.x - 3 * perBeat) < 1, juce::String (s.position() / place, 3));
            view.keyPressed (juce::KeyPress (juce::KeyPress::rightKey));
            const bool on = std::abs (s.position() - 8 * place) < 0.001;
            view.keyPressed (juce::KeyPress (juce::KeyPress::leftKey, juce::ModifierKeys::shiftModifier, 0));
            report ("playhead: arrow keys step it", on && std::abs (s.position() - 4 * place) < 0.001, juce::String (s.position() / place, 3));

            s.setPosition (0);
            press ("Play");
            wait (400);
            std::vector<double> xs, ts;
            for (int i = 0; i < 90; ++i) { juce::MessageManager::getInstance()->runDispatchLoopUntil (8); xs.push_back (head->lineX()); ts.push_back (juce::Time::getMillisecondCounterHiRes() * 0.001); }
            double worst = 0, back = 0, off = std::abs (head->lineX() / perBeat * place - s.heard());
            const double speed = (xs.back() - xs.front()) / (ts.back() - ts.front());
            for (size_t i = 1; i < xs.size(); ++i) { worst = juce::jmax (worst, std::abs (xs[i] - xs[0] - speed * (ts[i] - ts[0]))); back = juce::jmax (back, xs[i - 1] - xs[i]); }
            picture ("11-playing");
            press ("Stop");
            report ("playhead: glides evenly and never steps back", back < 0.01 && worst < 0.05 * speed && std::abs (speed * place / perBeat - 1) < 0.03, "at most " + juce::String (worst / speed * 1000, 1) + " ms out, speed " + juce::String (speed * place / perBeat, 3));
            report ("playhead: in time with the sound", off < 0.04, juce::String (off * 1000, 1) + " ms");

            for (int i = 0; i < 5; ++i) press ("+");
            s.setPosition (0);
            press ("Play");
            bool lost = false;
            for (int i = 0; i < 60; ++i) { wait (50); lost = lost || head->lineX() < -1 || head->lineX() > (float) head->getWidth() + 1; }
            const double reached = s.position();
            press ("Stop");
            press ("Fit");
            report ("playhead: stays in view when zoomed in", ! lost, juce::String (reached, 2) + " s");

            const int had = clips (keysRow)->size();
            const juce::Point<float> empty { pixel (21), 45 };
            keysLane.mouseDown (event (keysLane, empty, empty, juce::ModifierKeys::leftButtonModifier));
            keysLane.mouseDoubleClick (event (keysLane, empty, empty, juce::ModifierKeys::leftButtonModifier, 2));
            keysLane.mouseUp (event (keysLane, empty, empty, juce::ModifierKeys::leftButtonModifier, 2));
            wait (100);
            auto* roll = findChild<PianoRoll> (view, [] (auto&) { return true; });
            const auto made = (*clips (keysRow))[clips (keysRow)->size() - 1];
            report ("timeline: double-click an empty bar makes a clip and opens it", roll != nullptr && clips (keysRow)->size() == had + 1 && (double) made["start"] == 20 && (double) made["length"] == 4);
            if (roll != nullptr)
            {
                const auto p = roll->placeOf (1.1, 64).toFloat();
                roll->mouseDown (event (*roll, p, p, juce::ModifierKeys::leftButtonModifier));
                roll->mouseUp (event (*roll, p, p, juce::ModifierKeys::leftButtonModifier));
                roll->mouseDoubleClick (event (*roll, p, p, juce::ModifierKeys::leftButtonModifier, 2));
                wait (100);
            }
            const auto id = made["id"].toString();
            report ("timeline: notes go into the new clip", s.clip (keysRow, id)["notes"].size() == 1);
            s.repeatClip (keysRow, id, 4);
            report ("clip: Repeat lays copies end to end", clips (keysRow)->size() == had + 4 && (double) (*clips (keysRow))[had + 3]["start"] == 32 && (*clips (keysRow))[had + 3]["notes"].size() == 1);
            press ("Done");
            while (clips (keysRow)->size() > had && s.canUndo()) s.undo();
            report ("undo: takes the new clips away", clips (keysRow)->size() == had);
            s.setLoop ({ true, 4, 8 });
        }

        const int count = s.tracks.size();
        const auto kept = s.tracks[keysRow]->json["name"].toString();
        s.removeTrack (keysRow);
        wait (100);
        const bool removed = s.tracks.size() == count - 1;
        s.undo();
        report ("undo: brings a deleted track back", removed && s.tracks.size() == count && s.tracks[keysRow]->json["name"] == kept && clips (keysRow)->size() == 2);
        until ([&] { return s.tracks[2]->inserts.size() == 2; });
        report ("mixer: song saves", s.save (out.getChildFile ("edited.mlab.zip")).wasOk());

        for (auto& t : theme::all())
        {
            theme::use (t.name);
            view.applyTheme();
            picture ("theme-" + juce::String (t.name));
        }

        // Leaving while a plugin is still being checked must not crash.
        s.loadPlugin (2, effect, [] (juce::Result) {});
    }
    report ("window: closes during a plugin check", true);
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}

/** Real MIDI from another program (tests/midi-source.swift) into the window as a person would first meet it. */
/** The device view, with a real synth, a real effect and an Ableton sound. */
int runChainTest (const juce::StringArray& args)
{
    const juce::File song (option (args, "--song")), out (option (args, "--out")), effect (option (args, "--effect")), instrument (option (args, "--instrument"));
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        Session s ("Music Lab Studio Device Test", 256);
        report ("chain: device", useDevice (s, option (args, "--device")).isEmpty());
        MainView view (s);
        view.openFile (song);
        view.select (0);
        wait (200);

        const auto picture = [&] (const juce::String& name)
        {
            juce::FileOutputStream f (out.getChildFile (name + ".png"));
            f.setPosition (0); f.truncate();
            juce::PNGImageFormat().writeImageToStream (view.createComponentSnapshot (view.getLocalBounds(), true, 2.0f), f);
        };
        auto* chain = findChild<DeviceView> (view, [] (auto&) { return true; });
        report ("chain: fills the space beside the channels", chain != nullptr && chain->getWidth() > 500, chain != nullptr ? juce::String (chain->getWidth()) : "missing");
        if (chain == nullptr) return 0;
        const auto card = [&] (const juce::String& name, int which = 0)
        {
            return findChild<juce::Component> (*chain, [&] (auto& c) { return c.getTitle() == name + " device" && which-- == 0; });
        };
        report ("chain: shows the built-in sound", card ("Built-in sound") != nullptr);
        picture ("chain-1-built-in");

        report ("chain: load synth", load (s, 0, instrument).wasOk());
        const auto addEffect = [&] (int track)
        {
            bool done = false, ok = false;
            s.loadPlugin (track, effect, [&] (juce::Result r) { ok = r.wasOk(); done = true; }, true);
            for (int i = 0; i < 1300 && ! done; ++i) wait (50);
            return ok;
        };
        report ("chain: load two effects", addEffect (0) && addEffect (0));
        wait (200);
        auto list = s.devices (0);
        report ("chain: sound first, then the effects", list.size() == 3 && list[0].sound && ! list[1].sound && list[0].plugin != nullptr && list[2].plugin != nullptr && card (list[0].name) != nullptr && card (list[1].name, 1) != nullptr);
        if (list.size() != 3) return 0;
        const auto synth = list[0].name, fx = list[1].name;

        // Turning a control, and taking it back
        auto* first = card (synth);
        const auto dialOf = [&] (juce::Component& c) { return findChild<juce::Slider> (c, [] (auto& d) { return d.isEnabled(); }); };
        auto* dial = dialOf (*card (fx));
        const auto valueOf = [&] (int device, const juce::String& name)
        {
            const auto now = s.devices (0);
            for (auto* p : now[device].plugin->getAutomatableParameters()) if (p->getParameterName() == name) return p->getCurrentNormalisedValue();
            return -1.0f;
        };
        const auto name = dial->getTitle();
        const float was = valueOf (1, name), to = was > 0.5f ? 0.2f : 0.8f;
        dial->setValue (to, juce::sendNotificationSync);
        wait (200);
        const float turned = valueOf (1, name);
        report ("chain: a control changes the plugin", std::abs (turned - to) < 0.03f && std::abs (valueOf (2, name) - was) < 0.001f, name + " " + juce::String (was, 2) + " to " + juce::String (turned, 2));
        s.undo(); wait (150);
        const bool back = std::abs (valueOf (1, name) - was) < 0.01f;
        s.redo(); wait (150);
        report ("chain: undo and redo a control", back && std::abs (valueOf (1, name) - to) < 0.03f && std::abs ((float) dial->getValue() - to) < 0.03f);

        // Every control is within reach
        auto* find = findChild<juce::TextEditor> (*first, [] (auto&) { return true; });
        report ("chain: Find is there for a big plugin", find != nullptr);
        if (find != nullptr)
        {
            const auto before = dialOf (*first)->getTitle();
            auto* next = findChild<juce::TextButton> (*first, [] (auto& b) { return b.getTitle() == "More controls"; });
            next->triggerClick(); wait (150);
            const auto after = dialOf (*first)->getTitle();
            report ("chain: turning the page shows other controls", before != after, before + " / " + after);
            find->setText ("cutoff", true); wait (150);
            report ("chain: Find narrows them down", dialOf (*first) != nullptr && dialOf (*first)->getTitle().containsIgnoreCase ("cutoff"), dialOf (*first) != nullptr ? dialOf (*first)->getTitle() : "none");
            find->setText ({}, true); wait (100);
        }

        // The sound in each device, while the clip plays
        s.setPosition (3 * 0.5 * 2);
        s.play();
        float loud[3] {};
        for (int i = 0; i < 20; ++i)
        {
            wait (50);
            const auto now = s.devices (0);
            for (int d = 0; d < 3; ++d)
            {
                std::array<float, 1024> x {};
                if (now[d].tap != nullptr) now[d].tap->latest (x.data(), 1024);
                for (float v : x) loud[d] = juce::jmax (loud[d], std::abs (v));
            }
        }
        picture ("chain-2-playing");
        s.stop();
        report ("chain: every device shows its own sound", loud[0] > 0.001f && loud[1] > 0.001f && loud[2] > 0.001f && std::abs (loud[0] - loud[2]) > 1.0e-5f, juce::String (loud[0], 3) + ", " + juce::String (loud[1], 3) + ", " + juce::String (loud[2], 3));

        // The mouse: switch the scope, fold, reorder, scroll, copy to another track
        const auto source = juce::Desktop::getInstance().getMainMouseSource();
        const auto now = juce::Time::getCurrentTime();
        const auto left = juce::ModifierKeys::leftButtonModifier;
        const auto event = [&] (juce::Component& c, juce::Point<float> p, juce::Point<float> began, int mods, int clicks = 1) { return juce::MouseEvent (source, p, mods, 1.0f, 0, 0, 0, 0, &c, &c, now, began, now, clicks, p != began); };
        first->mouseDown (event (*first, { 100, 60 }, { 100, 60 }, left));
        first->mouseUp (event (*first, { 100, 60 }, { 100, 60 }, left));
        const int open = first->getWidth();
        const juce::Point<float> bar { 80, 14 };
        auto* folds = card (fx);
        folds->mouseDoubleClick (event (*folds, bar, bar, left, 2));
        report ("chain: double-click folds a device", folds->getWidth() < 60 && open > 250, juce::String (folds->getWidth()));
        wait (100);
        picture ("chain-3-folded");
        folds->mouseDoubleClick (event (*folds, { 15, 40 }, { 15, 40 }, left, 2));

        const auto drag = [&] (juce::Component& c, juce::Component& target, juce::Point<int> at, int mods)
        {
            const auto end = c.getLocalPoint (&target, at).toFloat();
            c.mouseDown (event (c, bar, bar, mods));
            c.mouseDrag (event (c, end, bar, mods));
            wait (50);
            picture ("chain-4-dragging");
            c.mouseUp (event (c, end, bar, mods));
            wait (400);
        };
        list = s.devices (0);
        const auto a = list[1].id, b = list[2].id;
        auto* second = card (fx, 1);
        drag (*second, *card (fx), { 20, 14 }, left);
        list = s.devices (0);
        const auto& plugins = s.tracks[0]->track->pluginList;
        report ("chain: drag changes the order, in the sound too", list[0].sound && list[1].id == b && list[2].id == a && plugins.indexOf (list[1].plugin) < plugins.indexOf (list[2].plugin) && plugins.indexOf (list[1].tap) == plugins.indexOf (list[1].plugin) + 1);
        s.undo(); wait (300);
        report ("chain: undo puts the order back", s.devices (0)[1].id == a);

        auto* vocals = findChild<juce::Component> (view, [&] (auto& c) { return c.getTitle() == s.tracks[2]->json["name"].toString() + " channel"; });
        const float kept = valueOf (1, name);
        drag (*card (fx), *vocals, { 50, 200 }, left | juce::ModifierKeys::altModifier);
        const auto theirs = s.devices (2);
        float copied = -1;
        if (theirs.size() == 1 && theirs[0].plugin != nullptr) for (auto* p : theirs[0].plugin->getAutomatableParameters()) if (p->getParameterName() == name) copied = p->getCurrentNormalisedValue();
        report ("chain: Option-drag copies it with its settings", s.devices (0).size() == 3 && std::abs (copied - kept) < 0.01f, juce::String (copied, 2) + " and " + juce::String (kept, 2));
        view.select (2); wait (150);
        report ("chain: follows the chosen track", card (fx) != nullptr && card (synth) == nullptr);
        view.select (0); wait (150);
        auto* port = findChild<juce::Viewport> (*chain, [] (auto&) { return true; });
        chain->reveal (s.devices (0)[2].id);
        wait (100);
        report ("chain: scrolls along to the last effect", port->getViewPositionX() > 0 && port->getViewArea().getRight() >= port->getViewedComponent()->getWidth() - 120, juce::String (port->getViewPositionX()));
        picture ("chain-5-scrolled");
        s.setSlotOn (0, s.devices (0)[0].id, false); wait (100);
        report ("chain: a sound can be switched off", ! s.tracks[0]->plugin->isEnabled());
        s.undo(); wait (100);
        report ("chain: and back on by undo", s.tracks[0]->plugin->isEnabled());

        // An Ableton sound has controls of its own, and the song keeps them.
        s.ableton.findNow();
        const auto presets = s.ableton.presets();
        int pick = -1;
        for (int i = 0; i < presets.size() && pick < 0; ++i) if (presets.getReference (i).name.containsIgnoreCase ("piano")) pick = i;
        if (pick < 0 && ! presets.isEmpty()) pick = 0;
        if (pick >= 0)
        {
            const auto p = presets[pick];
            report ("chain: load Ableton sound", s.loadAbleton (0, p.library + "/" + p.path).wasOk(), p.name);
            wait (200);
            view.select (0);
            chain->reveal (s.devices (0)[0].id);
            auto* it = card (s.devices (0)[0].name);
            const auto control = [&] (const juce::String& title) { return findChild<juce::Slider> (*it, [&] (auto& d) { return d.getTitle() == title; }); };
            report ("chain: Ableton sound has controls", it != nullptr && control ("Brightness") != nullptr && control ("Level") != nullptr);
            const auto level = [&] (const char* file)
            {
                s.exportWav (out.getChildFile (file));
                juce::AudioFormatManager formats; formats.registerBasicFormats();
                std::unique_ptr<juce::AudioFormatReader> r (formats.createReaderFor (out.getChildFile (file)));
                juce::AudioBuffer<float> x (2, (int) (r->sampleRate));
                r->read (&x, 0, x.getNumSamples(), (juce::int64) (3.05 * r->sampleRate), true, true);
                float rough = 0;                // how much of the sound is treble
                for (int i = 1; i < x.getNumSamples(); ++i) rough += juce::square (x.getSample (0, i) - x.getSample (0, i - 1));
                return std::pair { x.getRMSLevel (0, 0, x.getNumSamples()), std::sqrt (rough / (float) x.getNumSamples()) };
            };
            s.setSolo (0, true);                // the reverb on the other track would hide the difference
            const auto plain = level ("chain-plain.wav");
            control ("Brightness")->setValue (0.3, juce::sendNotificationSync);
            const auto dark = level ("chain-dark.wav");
            control ("Level")->setValue (0.5, juce::sendNotificationSync);
            const auto quiet = level ("chain-quiet.wav");
            report ("chain: Brightness and Level are heard", dark.second < plain.second * 0.7f && quiet.first < dark.first * 0.5f, juce::String (plain.second, 5) + " to " + juce::String (dark.second, 5) + ", " + juce::String (dark.first, 4) + " to " + juce::String (quiet.first, 4));
            wait (200);
            picture ("chain-6-ableton");
            const auto file = out.getChildFile ("chain.mlab.zip");
            report ("chain: save", s.save (file).wasOk());
            const float bright = s.tracks[0]->plugin->getAutomatableParameterByID ("bright")->getCurrentValue();
            view.openFile (file); wait (500);
            auto again = s.tracks[0]->plugin;
            report ("chain: the song keeps the sound's controls", again != nullptr && std::abs (again->getAutomatableParameterByID ("bright")->getCurrentValue() - bright) < 1, juce::String (bright, 0) + " Hz");
        }
        {
            juce::StringArray bare;
            std::function<void (juce::Component&)> look = [&] (juce::Component& c)
            {
                if (c.getProperties().contains ("icon"))
                {
                    auto* tip = dynamic_cast<juce::TooltipClient*> (&c);
                    auto* b = dynamic_cast<juce::Button*> (&c);
                    juce::Image drawn (juce::Image::ARGB, 40, 40, true);
                    { juce::Graphics g (drawn); icons::draw (g, c, { 0, 0, 40, 40 }, juce::Colours::white); }
                    int ink = 0;
                    for (int y = 0; y < 40; ++y) for (int x = 0; x < 40; ++x) if (drawn.getPixelAt (x, y).getAlpha() > 128) ++ink;
                    if (tip == nullptr || tip->getTooltip().isEmpty() || (b != nullptr ? b->getButtonText() : c.getTitle()).isEmpty() || ink < 40) bare.add (c.getProperties()["icon"].toString());
                }
                for (auto* child : c.getChildren()) look (*child);
            };
            look (view);
            report ("icons: every one is drawn, named and has a tip", bare.isEmpty(), bare.joinIntoString (", "));
            juce::TextButton b;
            b.setBounds (100, 100, 40, 40);
            report ("icons: a tip needs the pointer on its button", Tips::isOn (b, { 120, 120 }) && ! Tips::isOn (b, { 400, 10 }));
            const juce::Rectangle<int> window (0, 0, 1280, 856);
            bool inside = true;
            for (auto p : { juce::Point<int> (2, 2), { 1278, 10 }, { 1278, 850 }, { 5, 850 } }) inside = inside && window.contains (static_cast<StudioLook&> (juce::LookAndFeel::getDefaultLookAndFeel()).getTooltipBounds ("Loop: play the same part round and round (Command-L).", p, window));
            report ("icons: tips stay inside the window", inside);
        }
        {
            const auto names = view.getMenuBarNames();
            const auto item = [&] (const juce::String& menu, const juce::String& words)
            {
                const auto m = view.getMenuForIndex (names.indexOf (menu), menu);
                for (juce::PopupMenu::MenuItemIterator i (m, true); i.next();) if (i.getItem().text == words) return i.getItem();
                return juce::PopupMenu::Item ("missing");
            };
            const auto run = [&] (const juce::String& menu, const juce::String& words) { const auto i = item (menu, words); if (i.action == nullptr || ! i.isEnabled) return false; i.action(); wait (250); return true; };
            juce::StringArray faults, keys;
            int count = 0;
            const auto check = [&] (const juce::PopupMenu& m)
            {
                for (juce::PopupMenu::MenuItemIterator i (m, true); i.next();)
                {
                    auto& it = i.getItem();
                    if (it.isSeparator || it.isSectionHeader || it.subMenu != nullptr) continue;
                    ++count;
                    if (it.action == nullptr) faults.add (it.text + " does nothing");
                    if (it.commandManager != nullptr)
                    {
                        const auto k = it.commandManager->getKeyMappings()->getKeyPressesAssignedToCommand (it.itemID);
                        if (k.isEmpty()) faults.add (it.text + " lost its shortcut");
                        else if (! keys.addIfNotAlreadyThere (k[0].getTextDescription())) faults.add (it.text + " shares " + k[0].getTextDescription());
                    }
                }
            };
            for (auto& n : names) check (view.getMenuForIndex (names.indexOf (n), n));
            check (view.appMenu());
            report ("menus: every item works and has its own shortcut", faults.isEmpty() && count > 30, juce::String (count) + " items. " + keys.joinIntoString (", ") + faults.joinIntoString ("; "));
            struct Told : juce::MenuBarModel::Listener { int times = 0; void menuBarItemsChanged (juce::MenuBarModel*) override { ++times; } void menuCommandInvoked (juce::MenuBarModel*, const juce::ApplicationCommandTarget::InvocationInfo&) override {} } told;
            wait (300);
            view.addListener (&told);
            const auto tells = [&] (std::function<void()> change) { told.times = 0; change(); wait (300); return told.times > 0; };
            wait (300);
            const bool quiet = ! tells ([] {});
            const bool all = tells ([&] { s.setMute (0, true); }) && tells ([&] { s.undo(); }) && tells ([&] { run ("View", "Mixer"); }) && tells ([&] { run ("View", "Mixer"); }) && tells ([&] { s.play(); }) && tells ([&] { s.stop(); });
            view.removeListener (&told);
            report ("menus: macOS is told when something changes, and only then", quiet && all);
            const int before = s.tracks.size();
            const bool added = run ("Track", "Add Audio Track") && s.tracks.size() == before + 1;
            report ("menus: Track adds one, Edit undoes it", added && run ("Edit", "Undo") && s.tracks.size() == before);
            view.select (0); wait (100);
            const bool was = item ("Track", "Mute").isTicked;
            const bool muted = run ("Track", "Mute") && item ("Track", "Mute").isTicked != was;
            report ("menus: a tick follows the track", muted && run ("Track", "Mute") && item ("Track", "Mute").isTicked == was);
            const bool shown = item ("View", "Mixer").isTicked;
            report ("menus: View shows and hides the mixer", shown && run ("View", "Mixer") && ! item ("View", "Mixer").isTicked && run ("View", "Mixer") && item ("View", "Mixer").isTicked);
            report ("menus: grey when there is nothing to act on", ! item ("Edit", "Split Clip at Playhead").isEnabled && ! item ("Edit", "Cut").isEnabled && ! item ("View", "Notes").isEnabled);
            report ("menus: Transport plays and stops", run ("Transport", "Play (Space)") && s.isPlaying() && run ("Transport", "Stop (Space)") && ! s.isPlaying());
            const auto mine = theme::saved();
            report ("menus: Colors", run ("View", "Day") && juce::String (theme::now().name) == "Day" && item ("View", "Day").isTicked);
            theme::use (mine); theme::remember();         // the person's own choice, not the test's
        }
        for (auto& t : { "Vaporwave", "Day", "Night" }) { theme::use (t); view.applyTheme(); wait (100); picture ("chain-" + juce::String (t)); }
        view.setSize (960, 640); wait (100);
        picture ("chain-7-small");
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}

int runMidiTest (const juce::StringArray& args)
{
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    const auto source = option (args, "--midi-source");
    { Session first ("Music Lab Studio Self Test", 256); useDevice (first, option (args, "--device")); }

    const auto loudest = [] (Session& s, int ms)
    {
        for (auto& i : s.inputs()) if (i.channel == 0 && ! i.stereo) { s.watchInput (i); break; }
        wait (300);
        s.inputLevelDb();
        float top = -100;
        for (int t = 0; t < ms; t += 50) { wait (50); top = juce::jmax (top, s.inputLevelDb()); }
        return top;
    };
    const auto seen = [] (Session& s)
    {
        juce::StringArray names;
        for (auto& d : s.getEngine().getDeviceManager().getMidiInDevices())
            if (dynamic_cast<te::PhysicalMidiInputDevice*> (d.get()) != nullptr) names.add (d->getName() + (d->isEnabled() ? " on" : " off"));
        return names.joinIntoString (", ");
    };

    for (const bool before : { true, false })
    {
        const juce::String when = before ? "midi: plugged in before opening" : "midi: plugged in while open";
        juce::ChildProcess keyboard;
        const juce::StringArray command { source, "Test Keyboard", before ? "1" : "3" };
        if (before) { keyboard.start (command); wait (1500); }
        Session s ("Music Lab Studio Self Test", 256);
        MainView view (s);
        wait (1500);
        float quiet = -100;
        if (! before) { quiet = loudest (s, 600); keyboard.start (command); wait (3000); }
        const auto level = loudest (s, 1500);
        report (when, quiet < -60 && level > -50, juce::String (quiet, 1) + " dB, then " + juce::String (level, 1) + " dB. " + seen (s));

        if (! before)
        {
            const juce::File out (option (args, "--out"));
            const auto picture = [&] (juce::Component& c, const juce::String& name)
            {
                juce::FileOutputStream f (out.getChildFile (name + ".png"));
                f.setPosition (0); f.truncate();
                juce::PNGImageFormat().writeImageToStream (c.createComponentSnapshot (c.getLocalBounds(), true, 2.0f), f);
            };
            const auto find = [&] { for (auto& k : s.keyboards()) if (k.name == "Test Keyboard") return k; return Session::Keyboard { "missing", false }; };
            wait (400);
            report ("midi: listed, with its note", find().on && find().lastNote == 60 && find().secondsSinceNote < 1, find().name + " " + juce::String (find().lastNote));

            if (auto* b = findChild<juce::TextButton> (view, [] (auto& c) { return c.getButtonText() == "MIDI"; })) b->triggerClick();
            wait (500);
            bool opened = false;
            for (int i = 0; i < juce::TopLevelWindow::getNumTopLevelWindows(); ++i)
                if (auto* w = dynamic_cast<juce::DialogWindow*> (juce::TopLevelWindow::getTopLevelWindow (i)); w != nullptr && w->getName() == "MIDI keyboards")
                {
                    picture (*w->getContentComponent(), "midi-window");
                    opened = findChild<juce::ToggleButton> (*w->getContentComponent(), [] (auto& c) { return c.getButtonText() == "Test Keyboard" && c.getToggleState(); }) != nullptr;
                    w->exitModalState (0);
                }
            report ("midi: window lists it", opened);
            wait (300);

            // Keys and two audio tracks in one take, through the window's own buttons.
            const auto arm = [&] (int row)
            {
                int n = 0;
                if (auto* b = findChild<juce::TextButton> (view, [&] (auto& c) { return c.getComponentID() == "track-arm" && n++ == row; })) b->triggerClick();
                wait (300);
            };
            s.addTrack (false);
            s.addTrack (true);
            arm (4);
            arm (0);
            report ("arm: one keyboard track at a time", s.tracks[0]->isArmed() && ! s.tracks[4]->isArmed() && s.armedCount() == 1);
            arm (2); arm (3);
            report ("arm: each audio track gets its own input", s.armedCount() == 3 && s.tracks[2]->input.channel >= 0 && s.tracks[3]->input.channel >= 0 && s.tracks[2]->input.channel != s.tracks[3]->input.channel,
                    s.tracks[2]->input.name + ", " + s.tracks[3]->input.name);
            const auto other = s.tracks[3]->input;
            s.setInput (3, s.tracks[2]->input);
            report ("arm: the same input twice is refused", s.recordArmed().failed() && ! s.isRecording());
            s.setInput (3, other);

            s.rewind();
            if (auto* b = findChild<juce::TextButton> (view, [] (auto& c) { return c.getButtonText() == "Record"; })) b->triggerClick();
            wait (2500);
            const bool recording = s.isRecording();
            picture (view, "midi-recording");
            s.stop();
            wait (700);
            const auto clips = [&] (int t) { return s.tracks[t]->json["clips"].size(); };
            const auto played = clips (0) > 0 ? (*s.tracks[0]->json["clips"].getArray())[0]["notes"].size() : 0;
            report ("arm: records three tracks together", recording && clips (0) == 1 && clips (1) == 0 && clips (2) == 1 && clips (3) == 1 && clips (4) == 0 && played >= 4,
                    juce::String (played) + " notes, clips " + juce::String (clips (0)) + juce::String (clips (1)) + juce::String (clips (2)) + juce::String (clips (3)) + juce::String (clips (4)));
            report ("midi: still heard after recording", loudest (s, 1000) > -50);

            s.setKeyboardOn ("Test Keyboard", false);
            wait (2500);
            const auto off = loudest (s, 1000);
            s.setKeyboardOn ("Test Keyboard", true);
            wait (1000);
            const auto on = loudest (s, 1000);
            report ("midi: can be switched off and on", off < -50 && on > off + 20, juce::String (off, 1) + " dB, then " + juce::String (on, 1) + " dB");

            keyboard.kill();
            wait (1500);
            report ("midi: leaves the list when unplugged", find().name == "missing");
            keyboard.start (command);
            wait (2500);
            report ("midi: works again when plugged back in", loudest (s, 1000) > -50);
        }

        keyboard.kill();
        wait (300);
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}
