#include "SelfTest.h"
#include "MainView.h"
#include <iostream>

static juce::String option (const juce::StringArray& args, const juce::String& name)
{
    const int i = args.indexOf (name);
    return i >= 0 ? args[i + 1] : juce::String();
}

static void wait (int ms)    { juce::MessageManager::getInstance()->runDispatchLoopUntil (ms); }

static void report (const juce::String& step, bool ok, const juce::String& detail = {})
{
    auto* o = new juce::DynamicObject();
    o->setProperty ("step", step);
    o->setProperty ("ok", ok);
    o->setProperty ("detail", detail);
    std::cout << juce::JSON::toString (juce::var (o), true) << std::endl;
}

static juce::Result load (Session& s, int track, const juce::File& f)
{
    auto result = juce::Result::fail ("no answer");
    bool answered = false;
    s.loadPlugin (track, f, [&] (juce::Result r) { result = r; answered = true; });
    for (int i = 0; i < 1300 && ! answered; ++i) wait (50);
    return result;
}

static juce::AudioPluginInstance* instanceOn (Session& s, int track)
{
    auto* e = dynamic_cast<te::ExternalPlugin*> (s.tracks[track]->firstPlugin().get());
    return e != nullptr ? e->getAudioPluginInstance() : nullptr;
}

static juce::String useDevice (Session& s, const juce::String& device)
{
    auto& devices = s.getEngine().getDeviceManager().deviceManager;
    auto setup = devices.getAudioDeviceSetup();
    setup.inputDeviceName = setup.outputDeviceName = device;
    setup.useDefaultInputChannels = setup.useDefaultOutputChannels = false;
    setup.inputChannels.setRange (0, 256, true);
    setup.outputChannels.clear();
    setup.outputChannels.setRange (0, 2, true);
    const auto error = devices.setAudioDeviceSetup (setup, true);
    wait (1000);
    return error;
}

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
    return 0;
}

//==============================================================================
template <typename Type>
static Type* findChild (juce::Component& parent, std::function<bool (Type&)> matches)
{
    for (auto* c : parent.getChildren())
    {
        if (auto* t = dynamic_cast<Type*> (c); t != nullptr && t->isVisible() && matches (*t)) return t;
        if (auto* deeper = findChild<Type> (*c, matches)) return deeper;
    }
    return nullptr;
}

int runWindowTest (const juce::StringArray& args)
{
    const juce::File song (option (args, "--song")), out (option (args, "--out")), effect (option (args, "--effect"));
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        Session s ("Music Lab Studio Self Test", 256);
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
            stroke (at (0.45, 64), at (0.53, 64), juce::ModifierKeys::altModifier);
            const double loose = note (64).start;
            report ("notes: Option moves freely", loose > 0.28 && loose < 0.4, juce::String (loose, 3));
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
            report ("timeline: right-click the numbers opens a menu", menuAt (view, { 12 + pixel (16), 112 }));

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
                if (auto* b = findChild<juce::TextButton> (view, [&] (auto& c) { return c.getTitle() == "Arm for recording" && n++ == row; })) b->triggerClick();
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
