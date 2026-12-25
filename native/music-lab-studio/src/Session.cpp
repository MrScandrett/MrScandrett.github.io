#include "Session.h"
#include <CoreFoundation/CoreFoundation.h>

using juce::File;
using juce::Result;
using juce::String;
using juce::var;
using tracktion::BeatDuration;
using tracktion::BeatPosition;
using tracktion::TimeDuration;
using tracktion::TimePosition;
using tracktion::TimeRange;

static constexpr const char* hostMark = "music-lab-studio";

static void set (const var& object, const char* key, const var& value)    { object.getDynamicObject()->setProperty (key, value); }

static int entryIndex (const juce::Array<var>& chain, const String& id)
{
    for (int i = 0; i < chain.size(); ++i) if (chain.getReference (i)["id"].toString() == id) return i;
    return -1;
}

// Same table as INSTRUMENT_PROGRAM in assets/js/music-daw-io.js.
static int gmProgram (const String& instrument)
{
    static const std::map<String, int> programs {
        { "piano", 0 }, { "ePiano", 4 }, { "organ", 16 }, { "pluck", 24 }, { "bass", 33 }, { "strings", 48 }, { "synth", 80 },
        { "analog-mono", 38 }, { "vintage-poly", 81 }, { "retro-fm", 5 }, { "semi-modular", 87 }, { "chiptune", 80 }, { "pad", 89 },
        { "violin", 40 }, { "viola", 41 }, { "cello", 42 }, { "contrabass", 43 }, { "harp", 46 }, { "trumpet", 56 }, { "horn", 60 },
        { "sax", 65 }, { "oboe", 68 }, { "bassoon", 70 }, { "clarinet", 71 }, { "flute", 73 }, { "xylophone", 13 } };
    auto found = programs.find (instrument);
    return found == programs.end() ? 0 : found->second;
}

void StudioUI::runTaskWithProgressBar (te::ThreadPoolJobWithProgress& job)
{
    std::atomic<bool> finished { false };
    std::thread worker ([&]
    {
        while (job.runJob() == juce::ThreadPoolJob::jobNeedsRunningAgain) {}
        finished = true;
    });

    while (! finished)
    {
        juce::MessageManager::getInstance()->runDispatchLoopUntil (20);
        if (onProgress) onProgress (job.getCurrentTaskProgress());
    }

    worker.join();
}

//==============================================================================
Session::Session (const String& settingsName, int inputsToOpen)
    : studioUI (new StudioUI()),
      engine (settingsName, std::unique_ptr<te::UIBehaviour> (studioUI), std::make_unique<StudioBehaviour>())
{
    engine.getPluginManager().setUsesSeparateProcessForScanning (true);
    engine.getPluginManager().createBuiltInType<SampleInstrument>();
    engine.getPluginManager().createBuiltInType<Tap>();
    engine.getDeviceManager().initialise (inputsToOpen, 2);
    keyboardsOff.addLines (engine.getPropertyStorage().getPropertiesFile().getValue ("keyboardsOff"));
    engine.getDeviceManager().addChangeListener (this);
    // The engine finds keyboards a moment after it starts, and stops looking if macOS is slow to answer. macOS says when one is
    // plugged in, so ask then.
    plugs = juce::MidiDeviceListConnection::make ([this] { lookForKeyboards(); });
    build();
}

Session::~Session()
{
    *alive = false;
    while (checksRunning > 0)       // a plugin check still using the engine
    {
        engine.getPluginManager().abortCurrentPluginScan();
        juce::Thread::sleep (10);
    }
    plugs.reset();
    engine.getDeviceManager().removeChangeListener (this);
    watches.clear();
    unwatch();
    closeEdit();
}

void Session::closeEdit()
{
    if (edit == nullptr)
        return;

    edit->getTransport().stop (true, true);
    edit->getTransport().removeListener (this);

    for (auto* t : tracks)
    {
        if (t->plugin != nullptr) t->plugin->windowState->closeWindowExplicitly();
        for (auto& i : t->inserts) i.plugin->windowState->closeWindowExplicitly();
    }

    toRestore.clear();
    masterLevels.attach (nullptr);
    tracks.clear();
    edit.reset();
}

Result Session::open (const File& file)
{
    // Read the file completely before letting go of the song that is open.
    SongFile check;
    if (auto r = check.load (file); r.failed())
        return r;

    closeEdit();
    auto r = song.load (file);
    past.clear(); future.clear();
    build();
    return r;
}

void Session::makeNew (const String& starter)
{
    closeEdit();
    song.makeNew (starter);
    past.clear(); future.clear();
    build();
}

void Session::build()
{
    ++generation;
    keysTrack = -1;
    edit = te::createEmptyEdit (engine, song.recordingsFolder().getChildFile ("song.tracktionedit"));

    for (auto* t : te::getAudioTracks (*edit))
        edit->deleteTrack (t);

    edit->tempoSequence.getTempo (0)->setBpm (60.0 / song.secondsPerBeat());

    if (auto* sig = song.project["sig"].getArray(); sig != nullptr && sig->size() == 2 && (int) (*sig)[1] == 4)
        edit->tempoSequence.getTimeSig (0)->setStringTimeSig ((*sig)[0].toString() + "/4");

    problems.clear();
    edit->setMasterVolumeSliderPos (te::decibelsToVolumeFaderPosition ((float) juce::Decibels::gainToDecibels (masterVolume())));
    if (auto p = edit->getPluginCache().createNewPlugin (te::LevelMeterPlugin::xmlTypeName, {}))
    {
        edit->getMasterPluginList().insertPlugin (p, -1, nullptr);
        masterLevels.attach (dynamic_cast<te::LevelMeterPlugin*> (p.get()));
    }
    edit->playInStopEnabled = true;
    applyLoop();
    edit->clickTrackEnabled = (bool) song.project["metronome"];
    edit->getTransport().addListener (this);

    bool keysArmed = false;
    for (auto& t : *song.tracks())
    {
        if (t["kind"] != "audio" && (bool) t["armed"] && std::exchange (keysArmed, true)) set (t, "armed", false);
        addTrack (t);
    }

    dirty = false;
    refreshNotes();
    restorePlugins();
    edit->getTransport().ensureContextAllocated();
    changed();
}

void Session::addTrack (const var& json)
{
    auto* t = tracks.add (new Track());
    t->json = json;
    t->track = edit->insertNewAudioTrack (te::TrackInsertPoint (nullptr, te::getAllTracks (*edit).getLast()), nullptr);
    t->track->setName (json["name"].toString());

    applyMix (*t);
    t->levels.attach (t->track->getLevelMeterPlugin());

    if (t->isInstrument())
        addStandIn (*t);
    orderInserts (*t);

    addClips (*t);
}

void Session::applyMix (Track& t)
{
    if (auto* v = t.track->getVolumePlugin())
    {
        v->setVolumeDb ((float) juce::Decibels::gainToDecibels (SongFile::number (t.json, "volume", 0.8)));
        v->setPan ((float) SongFile::number (t.json, "pan", 0));
    }

    t.track->setMute ((bool) t.json["mute"]);
    t.track->setSolo ((bool) t.json["solo"]);
}

void Session::addStandIn (Track& t)
{
    juce::PluginDescription d;
    d.pluginFormatName = "AudioUnit";
    d.fileOrIdentifier = "AudioUnit:Synths/aumu,dls ,appl";

    for (auto* format : engine.getPluginManager().pluginFormatManager.getFormats())
    {
        if (format->getName() != d.pluginFormatName)
            continue;

        juce::OwnedArray<juce::PluginDescription> found;
        format->findAllTypesForFile (found, d.fileOrIdentifier);

        if (auto* desc = found.getFirst())
        {
            engine.getPluginManager().knownPluginList.addType (*desc);
            t.standIn = edit->getPluginCache().createNewPlugin (te::ExternalPlugin::xmlTypeName, *desc);

            if (t.standIn != nullptr)
                t.track->pluginList.insertPlugin (t.standIn, 0, nullptr);
        }
    }
}

void Session::addClips (Track& t)
{
    while (t.track->getClips().size() > 0)
        t.track->getClips().getLast()->removeFromParent();

    auto* clips = t.json["clips"].getArray();
    if (clips == nullptr) return;

    const double spb = song.secondsPerBeat();
    const bool drums = t.json["instrument"] == "drums";

    for (auto& c : *clips)
    {
        const double start = juce::jmax (0.0, SongFile::number (c, "start", 0)) * spb;

        if (c["type"] == "audio")
        {
            const auto file = song.audioFile (c["bufferId"].toString());
            const double length = SongFile::number (c, "duration", 0);

            if (t.isInstrument() || ! file.existsAsFile() || length <= 0)
                continue;

            auto clip = t.track->insertWaveClip (c["name"].toString(), file,
                                                 { TimeRange (TimePosition::fromSeconds (start), TimeDuration::fromSeconds (length)),
                                                   TimeDuration::fromSeconds (SongFile::number (c, "offset", 0)) }, false);
            if (clip == nullptr) continue;

            clip->setUsesProxy (false);
            clip->setAutoTempo (false);
            clip->setAutoPitch (false);
            clip->setGainDB ((float) juce::Decibels::gainToDecibels (SongFile::number (c, "gain", 1)));
            // The website's shortest fade is 6 ms, which stops clicks where a clip is cut.
            clip->setFadeIn (TimeDuration::fromSeconds (juce::jlimit (0.006, juce::jmax (0.006, length / 2), SongFile::number (c, "fadeIn", 0))));
            clip->setFadeOut (TimeDuration::fromSeconds (juce::jlimit (0.006, juce::jmax (0.006, length / 2), SongFile::number (c, "fadeOut", 0))));
            clip->setMuted ((bool) c["muted"]);
        }
        else if (auto* list = c["notes"].getArray(); list != nullptr && t.isInstrument())
        {
            const double beats = SongFile::number (c, "length", 0);
            if (beats <= 0) continue;

            auto clip = t.track->insertMIDIClip (c["name"].toString(), TimeRange (TimePosition::fromSeconds (start), TimeDuration::fromSeconds (beats * spb)), nullptr);
            if (clip == nullptr) continue;

            auto& sequence = clip->getSequence();
            // Channel 10 and program numbers mean something only to the General MIDI stand-in.
            clip->setMidiChannel (te::MidiChannel (drums && t.standIn != nullptr ? 10 : 1));

            if (! drums && t.standIn != nullptr)
                sequence.addControllerEvent ({}, te::MidiControllerEvent::programChangeType, gmProgram (t.json["instrument"].toString()) << 7, nullptr);

            for (auto& n : *list)
            {
                const double at = SongFile::number (n, "start", 0);
                if (at < 0 || at >= beats) continue;

                sequence.addNote (juce::jlimit (0, 127, juce::roundToInt (SongFile::number (n, "pitch", 60))),
                                  BeatPosition::fromBeats (at),
                                  BeatDuration::fromBeats (juce::jlimit (0.01, beats - at, SongFile::number (n, "duration", 0.25))),
                                  juce::jlimit (1, 127, juce::roundToInt (SongFile::number (n, "velocity", 0.8) * 127)), 0, nullptr);
            }

            clip->setMuted ((bool) c["muted"]);
        }
    }
}

void Session::refreshNotes()
{
    notes.clear();
    juce::StringArray standIns, effects, automated;

    for (auto* t : tracks)
    {
        const auto name = t->json["name"].toString();

        if (t->isInstrument() && t->plugin == nullptr)          standIns.add (name);

        bool processed = false;
        if (auto* list = t->json["effects"].getArray())         for (auto& e : *list) processed |= ! (bool) e["bypass"];
        if (auto* list = t->json["sends"].getArray())           for (auto& s : *list) processed |= (double) s > 0;

        const auto strip = t->json["strip"];
        for (auto* key : { "trim", "lo", "mid", "upper", "hi" }) processed |= SongFile::number (strip, key, 0) != 0;
        processed |= (bool) strip["phase"] || (bool) strip["hpf"] || (bool) strip["lowpass"];
        if (processed) effects.add (name);

        for (auto* key : { "volume", "pan" })
            if (auto* points = t->json["automation"][key].getArray(); points != nullptr && ! points->isEmpty())
                automated.addIfNotAlreadyThere (name);
    }

    if (! standIns.isEmpty())   notes.add ("Using the Mac's built-in sounds for: " + standIns.joinIntoString (", ") + ". Website instruments aren't in this app yet.");
    if (! effects.isEmpty())    notes.add ("Website effects and EQ are kept in the song but not heard here: " + effects.joinIntoString (", ") + ".");
    notes.addArray (problems);
    if (! automated.isEmpty())  notes.add ("Volume and pan automation isn't played yet: " + automated.joinIntoString (", ") + ".");
}

//==============================================================================
void Session::play()
{
    if (const auto l = loop(); l.on && position() >= l.end * song.secondsPerBeat() - 0.01) setPosition (l.start * song.secondsPerBeat());
    edit->getTransport().play (false);
    changed();
}
void Session::stop()
{
    const bool wasRecording = isRecording();
    edit->getTransport().stop (false, false);
    if (wasRecording) applyLoop();
    if (wasRecording) setKeysTrack (keysTrack);     // recording borrowed the keys
    changed();
}
bool Session::isPlaying() const     { return edit->getTransport().isPlaying(); }
bool Session::isRecording() const   { return edit->getTransport().isRecording(); }
double Session::position() const    { return edit->getTransport().getPosition().inSeconds(); }

double Session::heard() const
{
    auto* context = edit->getCurrentPlaybackContext();
    return context != nullptr && (isPlaying() || isRecording()) ? context->getAudibleTimelineTime().inSeconds() : position();
}

void Session::rewind()
{
    if (! isRecording())
        edit->getTransport().setPosition ({});
}

void Session::setPosition (double seconds)
{
    if (! isRecording())
        edit->getTransport().setPosition (TimePosition::fromSeconds (juce::jmax (0.0, seconds)));
}

juce::Array<Session::Input> Session::inputs()
{
    juce::Array<Input> list;
    auto* device = engine.getDeviceManager().deviceManager.getCurrentAudioDevice();
    if (device == nullptr) return list;

    const auto active = device->getActiveInputChannels();
    const auto names = device->getInputChannelNames();
    const int count = names.size();

    for (int i = 0; i < count; ++i)
        if (active[i])
            list.add ({ i, false, "Input " + String (i + 1) + (names[i].isEmpty() || names[i].getTrailingIntValue() == i + 1 ? String() : ": " + names[i]) });

    for (int i = 0; i + 1 < count; i += 2)
        if (active[i] && active[i + 1])
            list.add ({ i, true, "Inputs " + String (i + 1) + " + " + String (i + 2) + " (stereo)" });

    return list;
}

te::WaveInputDevice* Session::findInput (const Input& input)
{
    auto& dm = engine.getDeviceManager();
    const auto channelsMatch = [&] (te::WaveInputDevice& d)
    {
        auto& ch = d.getChannels();
        return (int) ch.size() == (input.stereo ? 2 : 1) && ch.front().indexInDevice == input.channel;
    };

    dm.setDeviceInChannelStereo (input.channel, input.stereo);
    dm.dispatchPendingUpdates();

    for (auto* d : dm.getWaveInputDevices())
        if (channelsMatch (*d))
        {
            if (! d->isEnabled())
            {
                d->setEnabled (true);
                dm.dispatchPendingUpdates();
                break;
            }
            return d;
        }

    for (auto* d : dm.getWaveInputDevices())     // enabling rebuilds the list
        if (channelsMatch (*d) && d->isEnabled())
            return d;

    return nullptr;
}

void Session::unwatch()
{
    // The engine replaces its input objects when the device changes, so check that ours still exists.
    if (watched != nullptr)
        for (auto* d : engine.getDeviceManager().getWaveInputDevices())
            if (d == watched)
                d->levelMeasurer.removeClient (meter);

    watched = nullptr;
}

void Session::watchInput (const Input& input)
{
    unwatch();
    meter.reset();
    watched = findInput (input);

    if (watched != nullptr)
    {
        watched->setMonitorMode (te::InputDevice::MonitorMode::off);     // no surprise feedback through speakers
        watched->levelMeasurer.addClient (meter);
        edit->getTransport().ensureContextAllocated();
    }
}

float Session::inputLevelDb()
{
    float db = -100.0f;
    for (int ch = 0; ch < juce::jmax (1, meter.getNumChannelsUsed()); ++ch)
        db = juce::jmax (db, meter.getAndClearAudioLevel (ch).dB);
    return db;
}

void Session::disconnectInputs()
{
    edit->getTransport().ensureContextAllocated();

    for (auto* instance : edit->getAllInputDevices())
        for (auto id : instance->getTargets())
        {
            instance->setRecordingEnabled (id, false);
            juce::ignoreUnused (instance->removeTarget (id, nullptr));
        }
}

te::InputDeviceInstance* Session::addTarget (te::InputDevice& device, Track& target, bool recording)
{
    for (auto* instance : edit->getAllInputDevices())
        if (&instance->getInputDevice() == &device)
        {
            if (! instance->setTarget (target.track->itemID, true, nullptr)) return nullptr;
            instance->setRecordingEnabled (target.track->itemID, recording);
            return instance;
        }

    return nullptr;
}

te::InputDeviceInstance* Session::connect (te::InputDevice& device, Track& target, bool recording)
{
    disconnectInputs();
    return addTarget (device, target, recording);
}

//==============================================================================
void Session::lookForKeyboards()    { engine.getDeviceManager().rescanMidiDeviceList(); }

bool Session::turnKeyboardsOn()
{
    bool turned = false;
    for (auto& d : engine.getDeviceManager().getMidiInDevices())
    {
        const bool wanted = ! (dynamic_cast<te::PhysicalMidiInputDevice*> (d.get()) != nullptr && keyboardsOff.contains (d->getName()));
        if (d->isEnabled() != wanted) { d->setEnabled (wanted); turned = true; }
    }
    return turned;
}

void Session::changeListenerCallback (juce::ChangeBroadcaster*)
{
    juce::StringArray now;
    for (auto& d : engine.getDeviceManager().getMidiInDevices())
        now.add (d->getDeviceID() + (d->isEnabled() ? "+" : "-"));

    if (now == knownInputs || isRecording() || edit == nullptr || edit->isRendering()) return;
    knownInputs = now;

    watches.clear();
    for (auto& d : engine.getDeviceManager().getMidiInDevices())
        if (dynamic_cast<te::PhysicalMidiInputDevice*> (d.get()) != nullptr)
            watches.add (new Watch (d));

    turnKeyboardsOn();
    setKeysTrack (keysTrack);       // the list was rebuilt, so the track has to be connected again
    if (onKeyboardsChange) onKeyboardsChange();
}

juce::Array<Session::Keyboard> Session::keyboards() const
{
    juce::Array<Keyboard> list;
    for (auto* w : watches)
        list.add ({ w->device->getName(), w->device->isEnabled(), w->note, w->note < 0 ? 1.0e9 : (juce::Time::getMillisecondCounterHiRes() - w->at) / 1000.0 });
    return list;
}

void Session::setKeyboardOn (const String& name, bool on)
{
    if (on) keyboardsOff.removeString (name); else keyboardsOff.addIfNotAlreadyThere (name);
    engine.getPropertyStorage().getPropertiesFile().setValue ("keyboardsOff", keyboardsOff.joinIntoString ("\n"));
    engine.getPropertyStorage().flushSettingsToDisk();
    if (turnKeyboardsOn()) lookForKeyboards();
}

te::MidiInputDevice* Session::keys()
{
    turnKeyboardsOn();

    for (auto& d : engine.getDeviceManager().getMidiInDevices())
        if (auto* all = dynamic_cast<te::VirtualMidiInputDevice*> (d.get()); all != nullptr && all->useAllInputs)
        {
            all->setMonitorMode (te::InputDevice::MonitorMode::on);
            all->mergeRecordings = false;           // each take becomes its own clip in the song
            return all;
        }

    return nullptr;
}

void Session::setKeysTrack (int index)
{
    if (isRecording() || edit->isRendering()) return;
    keysTrack = juce::isPositiveAndBelow (index, tracks.size()) && tracks[index]->isInstrument() ? index : -1;
    if (keysTrack < 0) return;

    auto* device = keys();
    if (device == nullptr) return;

    auto& t = *tracks[keysTrack];
    const bool drums = t.json["instrument"] == "drums";
    device->setChannelToUse (drums && t.standIn != nullptr ? 10 : 1);
    connect (*device, t, false);
    edit->restartPlayback();
    edit->getTransport().ensureContextAllocated();

    if (t.standIn != nullptr && ! drums)
        t.track->injectLiveMidiMessage (juce::MidiMessage::programChange (1, gmProgram (t.json["instrument"].toString())), te::createUniqueMPESourceID());
}

void Session::playKey (int note, float velocity, bool down)
{
    if (keysTrack < 0 || edit->isRendering() || ! juce::isPositiveAndBelow (note, 128)) return;
    if (auto* device = keys())
        device->handleIncomingMidiMessage (nullptr, (down ? juce::MidiMessage::noteOn (1, note, velocity) : juce::MidiMessage::noteOff (1, note))
                                                        .withTimeStamp (juce::Time::getMillisecondCounterHiRes() * 0.001));
}

Result Session::recordKeys (int index)
{
    if (isRecording()) return Result::fail ("Already recording.");
    if (! juce::isPositiveAndBelow (index, tracks.size()) || ! tracks[index]->isInstrument()) return Result::fail ("Choose an instrument track first.");
    if (isPlaying()) stop();

    setKeysTrack (index);
    auto* device = keys();
    if (device == nullptr || connect (*device, *tracks[index], true) == nullptr) return Result::fail ("The keyboard couldn't be connected to the track.");

    return startRecording();
}

void Session::setArmed (int index, bool on)
{
    if (isRecording()) return;
    if (on && tracks[index]->isInstrument())
        for (auto* t : tracks) if (t->isInstrument()) set (t->json, "armed", false);

    set (tracks[index]->json, "armed", on);

    if (auto& t = *tracks[index]; on && ! t.isInstrument() && t.input.channel < 0)      // the next input nobody is using
        for (auto& i : inputs())
        {
            bool taken = i.stereo;
            for (auto* other : tracks) taken |= other->isArmed() && other->input.channel >= 0 && other->input.channel <= i.channel && i.channel <= other->input.channel + (other->input.stereo ? 1 : 0);
            if (! taken) { t.input = i; break; }
        }

    dirty = true;
    changed();
}

void Session::setInput (int index, const Input& input)
{
    if (isRecording()) return;
    tracks[index]->input = input;
    changed();
}

int Session::armedCount() const
{
    int n = 0;
    for (auto* t : tracks) n += t->isArmed();
    return n;
}

void Session::prepareTake (te::WaveInputDevice& d)
{
    d.setMonitorMode (te::InputDevice::MonitorMode::off);     // no surprise feedback through speakers
    d.setFilenameMask (song.recordingsFolder().getChildFile ("take-" + SongFile::newId()).getFullPathName());
    d.setBitDepth (24);
    d.setRecordTriggerDb (-100.0f);
}

Result Session::startRecording()
{
    checkpoint();
    edit->getTransport().looping = false;       // a take runs straight on; the loop comes back when it stops
    edit->restartPlayback();
    edit->getTransport().ensureContextAllocated();
    edit->getTransport().record (false);
    changed();
    return isRecording() ? Result::ok() : Result::fail (studioUI->lastWarning.isNotEmpty() ? studioUI->lastWarning : String ("Recording couldn't start."));
}

Result Session::recordArmed()
{
    if (isRecording()) return Result::fail ("Already recording.");
    if (armedCount() == 0) return Result::fail ("Arm a track first: press its red-dot button.");
    if (isPlaying()) stop();

    juce::Array<Track*> audio;
    int instrument = -1;
    std::map<int, String> used;

    for (auto* t : tracks)
    {
        if (! t->isArmed()) continue;
        if (t->isInstrument()) { instrument = tracks.indexOf (t); continue; }

        const auto name = t->json["name"].toString();
        if (t->input.channel < 0) return Result::fail ("Choose an input for " + name + " first.");
        for (int c = t->input.channel; c <= t->input.channel + (t->input.stereo ? 1 : 0); ++c)
        {
            if (used.count (c) > 0) return Result::fail (used[c] + " and " + name + " both use input " + String (c + 1) + ". Give one of them a different input.");
            used[c] = name;
        }
        audio.add (t);
    }

    for (auto* t : audio) findInput (t->input);          // turning inputs on rebuilds the engine's list, so settle that first
    if (instrument >= 0) setKeysTrack (instrument);      // chooses the right MIDI channel and sound
    disconnectInputs();

    for (auto* t : audio)
    {
        auto* device = findInput (t->input);
        if (device == nullptr) return Result::fail (t->input.name + " isn't available. Open Audio settings and turn it on.");
        prepareTake (*device);
        if (addTarget (*device, *t, true) == nullptr) return Result::fail (t->input.name + " couldn't be connected to " + t->json["name"].toString() + ".");
    }

    if (instrument >= 0)
        if (auto* device = keys(); device == nullptr || addTarget (*device, *tracks[instrument], true) == nullptr)
            return Result::fail ("The keyboard couldn't be connected to the track.");

    return startRecording();
}

//==============================================================================
void Session::removeTrack (int index)
{
    if (isRecording() || ! juce::isPositiveAndBelow (index, tracks.size())) return;
    checkpoint (true);
    setKeysTrack (-1);

    auto& t = *tracks[index];
    if (t.plugin != nullptr) t.plugin->windowState->closeWindowExplicitly();
    for (auto& i : t.inserts) i.plugin->windowState->closeWindowExplicitly();
    te::Track::Ptr gone = t.track.get();
    tracks.remove (index);
    song.tracks()->remove (index);
    edit->deleteTrack (gone.get());
    dirty = true;
    refreshNotes();
    changed();
}

void Session::renameTrack (int index, const String& name)
{
    if (name.trim().isEmpty() || name.trim() == tracks[index]->json["name"].toString()) return changed();
    checkpoint();
    set (tracks[index]->json, "name", name.trim().substring (0, 40));
    tracks[index]->track->setName (name.trim());
    dirty = true;
    refreshNotes();
    changed();
}

void Session::setVolume (int index, double gain)
{
    set (tracks[index]->json, "volume", juce::jlimit (0.0, 1.2, gain));
    applyMix (*tracks[index]);
    dirty = true;
}

void Session::setPan (int index, double pan)
{
    set (tracks[index]->json, "pan", juce::jlimit (-1.0, 1.0, pan));
    applyMix (*tracks[index]);
    dirty = true;
}

void Session::setMasterVolume (double gain)
{
    set (song.project, "masterVolume", juce::jlimit (0.0, 1.2, gain));
    edit->setMasterVolumeSliderPos (te::decibelsToVolumeFaderPosition ((float) juce::Decibels::gainToDecibels (masterVolume())));
    dirty = true;
}

//==============================================================================
String Session::snapshot() const
{
    auto* o = new juce::DynamicObject();
    o->setProperty ("tracks", song.project["tracks"]);
    o->setProperty ("masterVolume", masterVolume());
    return juce::JSON::toString (var (o), true);
}

void Session::checkpoint (bool withPlugins)
{
    if (withPlugins) storePlugins();
    past.add (snapshot());
    if (past.size() > 100) past.remove (0);
    future.clear();
}

static String controlStep (const String& device, te::AutomatableParameter& p)
{
    auto* c = new juce::DynamicObject();
    c->setProperty ("device", device);
    c->setProperty ("parameter", p.paramID);
    c->setProperty ("value", (double) p.getCurrentNormalisedValue());
    auto* o = new juce::DynamicObject();
    o->setProperty ("control", var (c));
    return juce::JSON::toString (var (o), true);
}

te::AutomatableParameter::Ptr Session::control (int index, const String& id, int parameter) const
{
    if (juce::isPositiveAndBelow (index, tracks.size()))
        for (auto& d : devices (index))
            if (d.id == id && d.plugin != nullptr && juce::isPositiveAndBelow (parameter, d.plugin->getNumAutomatableParameters())) return d.plugin->getAutomatableParameter (parameter);
    return {};
}

void Session::holdControl (int index, const String& id, int parameter)
{
    if (auto p = control (index, id, parameter))
    {
        past.add (controlStep (id, *p));
        if (past.size() > 100) past.remove (0);
        future.clear();
    }
}

void Session::turnControl (int index, const String& id, int parameter, float amount)
{
    if (auto p = control (index, id, parameter)) { p->setNormalisedParameter (juce::jlimit (0.0f, 1.0f, amount), juce::sendNotificationSync); dirty = true; }
}

bool Session::travel (juce::StringArray& from, juce::StringArray& to)
{
    if (isRecording() || edit->isRendering()) return false;

    const auto here = snapshot();
    while (! from.isEmpty() && from[from.size() - 1] == here) from.remove (from.size() - 1);      // a drag that changed nothing
    if (from.isEmpty()) return false;

    const auto there = juce::JSON::parse (from[from.size() - 1]);
    from.remove (from.size() - 1);

    if (const auto turned = there["control"]; turned.isObject())        // one knob: put it back and leave everything else alone
    {
        for (int i = 0; i < tracks.size(); ++i)
            for (auto& d : devices (i))
                if (d.plugin != nullptr && d.id == turned["device"].toString())
                    if (auto p = d.plugin->getAutomatableParameterByID (turned["parameter"].toString()))
                    {
                        to.add (controlStep (d.id, *p));
                        p->setNormalisedParameter ((float) (double) turned["value"], juce::sendNotificationSync);
                        dirty = true;
                        changed();
                        return true;
                    }
        return travel (from, to);       // its device is gone
    }
    to.add (here);

    // The same tracks and plugins: change what is different and let everything keep sounding. Otherwise build the song again.
    const auto shape = [] (const var& list)
    {
        String s;
        for (auto& t : *list.getArray())
        {
            s << t["id"].toString() << ":";
            juce::StringArray ids;              // in any order: changing the order needs no reopening
            if (auto* chain = t["pluginChain"].getArray()) for (auto& p : *chain) ids.add (p["id"].toString());
            ids.sort (false);
            s << ids.joinIntoString (",") << ";";
        }
        return s;
    };
    auto list = there["tracks"];

    if (shape (list) == shape (song.project["tracks"]))
    {
        for (int i = 0; i < tracks.size(); ++i)
        {
            auto& t = *tracks[i];
            auto next = (*list.getArray())[i];
            bool moved = false;
            const bool newClips = juce::JSON::toString (next["clips"]) != juce::JSON::toString (t.json["clips"]);
            auto* chain = t.json["pluginChain"].getArray();
            if (chain != nullptr)
            {
                juce::Array<var> ordered;
                for (auto& was : *next["pluginChain"].getArray())
                {
                    const auto entry = chain->getReference (entryIndex (*chain, was["id"].toString()));
                    ordered.add (entry);
                    if (entry["state"]["host"] != hostMark) continue;
                    set (entry["state"], "bypass", was["state"]["bypass"]);
                    if (t.plugin != nullptr && t.soundId == entry["id"].toString()) t.plugin->setEnabled (! (bool) was["state"]["bypass"]);
                    for (auto& insert : t.inserts) if (insert.id == entry["id"].toString()) insert.plugin->setEnabled (! (bool) was["state"]["bypass"]);
                }
                for (int n = 0; n < ordered.size(); ++n) if (ordered[n]["id"] != chain->getReference (n)["id"]) moved = true;
                set (next, "pluginChain", ordered);         // the plugins' own settings stay as they are now
            }
            set (next, "armed", t.json["armed"]);
            t.json = next;
            t.track->setName (next["name"].toString());
            applyMix (t);
            if (newClips) addClips (t);
            if (moved) { orderInserts (t); edit->restartPlayback(); }
        }
        set (song.project, "tracks", list);
        refreshNotes();
        setMasterVolume (there["masterVolume"]);
    }
    else
    {
        const double at = position();
        std::map<String, Input> chosen;
        for (auto* t : tracks) chosen[t->json["id"].toString()] = t->input;
        closeEdit();
        set (song.project, "tracks", list);
        set (song.project, "masterVolume", there["masterVolume"]);
        build();
        for (auto* t : tracks) t->input = chosen[t->json["id"].toString()];
        setPosition (at);
    }

    dirty = true;
    changed();
    return true;
}

//==============================================================================
var Session::clip (int index, const String& id) const
{
    if (juce::isPositiveAndBelow (index, tracks.size()))
        if (auto* clips = tracks[index]->json["clips"].getArray())
            for (auto& c : *clips) if (c["id"].toString() == id) return c;
    return {};
}

double Session::clipLength (const var& c) const
{
    return c["type"] == "audio" ? SongFile::number (c, "duration", 0) / song.secondsPerBeat() : SongFile::number (c, "length", 0);
}

juce::Range<double> Session::clipLimits (int index, const String& id)
{
    const auto c = clip (index, id);
    if (c["type"] != "audio") return { 0.0, 1.0e6 };

    const double spb = song.secondsPerBeat(), zero = SongFile::number (c, "start", 0) - SongFile::number (c, "offset", 0) / spb;
    const double file = te::AudioFile (engine, song.audioFile (c["bufferId"].toString())).getLength();
    return { juce::jmax (0.0, zero), zero + file / spb };
}

void Session::clipsChanged (int index)
{
    addClips (*tracks[index]);
    dirty = true;
    changed();
}

/** Moves a clip's edges; what plays inside it stays at the same moment. */
static void setEdges (const var& c, double from, double to, double spb)
{
    const double moved = from - SongFile::number (c, "start", 0);
    set (c, "start", from);

    if (c["type"] == "audio")
    {
        set (c, "offset", juce::jmax (0.0, SongFile::number (c, "offset", 0) + moved * spb));
        set (c, "duration", (to - from) * spb);
        return;
    }

    set (c, "length", to - from);
    if (auto* notes = c["notes"].getArray(); notes != nullptr && moved != 0)
        for (int i = notes->size(); --i >= 0;)
        {
            auto n = notes->getReference (i);
            const double start = SongFile::number (n, "start", 0) - moved, end = start + SongFile::number (n, "duration", 0.25);
            if (end <= 0.01) { notes->remove (i); continue; }
            set (n, "start", juce::jmax (0.0, start));
            set (n, "duration", end - juce::jmax (0.0, start));
        }
}

static var copyOf (const var& c)
{
    auto copy = juce::JSON::parse (juce::JSON::toString (c));
    set (copy, "id", SongFile::newId());
    return copy;
}

bool Session::moveClip (int index, const String& id, int toTrack, double start)
{
    const auto c = clip (index, id);
    if (! c.isObject() || isRecording() || ! juce::isPositiveAndBelow (toTrack, tracks.size())
         || tracks[toTrack]->isInstrument() != tracks[index]->isInstrument()) return false;

    checkpoint();
    set (c, "start", juce::jmax (0.0, start));
    if (toTrack != index)
    {
        auto* from = tracks[index]->json["clips"].getArray();
        from->remove (entryIndex (*from, id));
        tracks[toTrack]->json["clips"].getArray()->add (c);
        addClips (*tracks[index]);
    }
    clipsChanged (toTrack);
    return true;
}

bool Session::trimClip (int index, const String& id, double start, double end)
{
    const auto c = clip (index, id);
    if (! c.isObject() || isRecording()) return false;

    const auto limits = clipLimits (index, id);
    start = juce::jmax (start, limits.getStart());
    end = juce::jmin (end, limits.getEnd());
    if (end - start < 1.0 / 32) return false;

    checkpoint();
    setEdges (c, start, end, song.secondsPerBeat());
    clipsChanged (index);
    return true;
}

bool Session::splitClip (int index, const String& id, double at)
{
    const auto c = clip (index, id);
    if (! c.isObject() || isRecording()) return false;
    const double start = SongFile::number (c, "start", 0), end = start + clipLength (c);
    if (at < start + 1.0 / 32 || at > end - 1.0 / 32) return false;

    checkpoint();
    const auto right = copyOf (c);
    setEdges (c, start, at, song.secondsPerBeat());
    setEdges (right, at, end, song.secondsPerBeat());
    if (c.hasProperty ("fadeOut")) set (c, "fadeOut", 0);
    if (right.hasProperty ("fadeIn")) set (right, "fadeIn", 0);

    if (auto* notes = c["notes"].getArray())        // a note over the cut plays on in the right half only as far as it was held
        for (int i = notes->size(); --i >= 0;)
        {
            auto n = notes->getReference (i);
            const double from = SongFile::number (n, "start", 0);
            if (from >= at - start) notes->remove (i);
            else set (n, "duration", juce::jmin (SongFile::number (n, "duration", 0.25), at - start - from));
        }

    tracks[index]->json["clips"].getArray()->add (right);
    clipsChanged (index);
    return true;
}

String Session::addNotesClip (int index, double start, double length)
{
    if (isRecording() || ! juce::isPositiveAndBelow (index, tracks.size()) || ! tracks[index]->isInstrument() || length < 1.0 / 32) return {};
    checkpoint();
    auto* c = new juce::DynamicObject();
    const auto id = SongFile::newId();
    c->setProperty ("id", id);
    c->setProperty ("type", "midi");
    c->setProperty ("name", tracks[index]->json["name"]);
    c->setProperty ("start", juce::jmax (0.0, start));
    c->setProperty ("length", length);
    c->setProperty ("notes", juce::Array<var>());
    tracks[index]->json["clips"].getArray()->add (var (c));
    clipsChanged (index);
    return id;
}

void Session::repeatClip (int index, const String& id, int times)
{
    const auto c = clip (index, id);
    if (! c.isObject() || isRecording() || times < 2) return;
    checkpoint();
    const double start = SongFile::number (c, "start", 0), length = clipLength (c);
    for (int i = 1; i < times; ++i)
    {
        const auto copy = copyOf (c);
        set (copy, "start", start + i * length);
        tracks[index]->json["clips"].getArray()->add (copy);
    }
    clipsChanged (index);
}

Session::Loop Session::loop() const
{
    const auto l = song.project["loop"];
    Loop out { (bool) l["on"], juce::jmax (0.0, SongFile::number (l, "start", 0)), SongFile::number (l, "end", 16) };
    if (out.end - out.start < 0.25) out.end = out.start + 4;
    return out;
}

void Session::setLoop (Loop l)
{
    if (isRecording()) return;
    if (l.end < l.start) std::swap (l.start, l.end);
    l.start = juce::jmax (0.0, l.start);
    l.end = juce::jmax (l.end, l.start + 0.25);
    auto* o = new juce::DynamicObject();
    o->setProperty ("on", l.on);
    o->setProperty ("start", l.start);
    o->setProperty ("end", l.end);
    set (song.project, "loop", var (o));
    applyLoop();
    dirty = true;
    changed();
}

void Session::applyLoop()
{
    const auto l = loop();
    const double spb = song.secondsPerBeat();
    edit->getTransport().setLoopRange (TimeRange (TimePosition::fromSeconds (l.start * spb), TimePosition::fromSeconds (l.end * spb)));
    edit->getTransport().looping = l.on;
}

bool Session::setNotes (int index, const String& id, const juce::Array<var>& list)
{
    const auto c = clip (index, id);
    if (! c["notes"].isArray() || isRecording()) return false;
    checkpoint();
    set (c, "notes", list);
    clipsChanged (index);
    return true;
}

void Session::muteClip (int index, const String& id, bool on)
{
    const auto c = clip (index, id);
    if (! c.isObject() || isRecording()) return;
    checkpoint();
    set (c, "muted", on);
    clipsChanged (index);
}

void Session::deleteClip (int index, const String& id)
{
    if (! clip (index, id).isObject() || isRecording()) return;
    checkpoint();
    auto* clips = tracks[index]->json["clips"].getArray();
    clips->remove (entryIndex (*clips, id));
    clipsChanged (index);
}

String Session::pasteClip (int index, const var& source, double start)
{
    if (! source.isObject() || isRecording() || ! juce::isPositiveAndBelow (index, tracks.size())
         || (source["type"] == "audio") == tracks[index]->isInstrument()) return {};

    checkpoint();
    const auto c = copyOf (source);
    set (c, "start", juce::jmax (0.0, start));
    tracks[index]->json["clips"].getArray()->add (c);
    clipsChanged (index);
    return c["id"].toString();
}

int Session::addTrack (bool instrument)
{
    checkpoint();
    addTrack (song.addTrack (instrument, instrument ? "Keys" : "Audio"));
    dirty = true;
    refreshNotes();
    changed();
    return tracks.size() - 1;
}

void Session::setMute (int i, bool on)    { checkpoint(); set (tracks[i]->json, "mute", on); tracks[i]->track->setMute (on); dirty = true; changed(); }
void Session::setSolo (int i, bool on)    { checkpoint(); set (tracks[i]->json, "solo", on); tracks[i]->track->setSolo (on); dirty = true; changed(); }
void Session::setClick (bool on)          { set (song.project, "metronome", on); edit->clickTrackEnabled = on; dirty = true; changed(); }
bool Session::clickIsOn() const           { return edit->clickTrackEnabled; }

Result Session::record (int index, const Input& input)
{
    if (isRecording())
        return Result::fail ("Already recording.");

    if (isPlaying())
        stop();

    watchInput (input);
    if (watched == nullptr)
        return Result::fail ("That input isn't available. Open Audio settings and turn it on.");

    if (! juce::isPositiveAndBelow (index, tracks.size()) || tracks[index]->isInstrument())
    {
        addTrack (song.addTrack (false, "Recording"));
        index = tracks.size() - 1;
    }

    auto& target = *tracks[index];
    prepareTake (*watched);
    edit->getTransport().ensureContextAllocated();

    if (connect (*watched, target, true) == nullptr)
        return Result::fail ("That input couldn't be connected to the track.");

    return startRecording();
}

void Session::recordingFinished (te::InputDeviceInstance&, te::EditItemID targetID, const juce::ReferenceCountedArray<te::Clip>& clips)
{
    for (auto* t : tracks)
    {
        if (t->track->itemID != targetID)
            continue;

        for (auto* clip : clips)
        {
            if (auto* midi = dynamic_cast<te::MidiClip*> (clip))
            {
                // Whole bars, as on the website, with notes counted from the clip's start.
                const auto* sig = song.project["sig"].getArray();
                const double bar = sig != nullptr && sig->size() == 2 ? (double) (*sig)[0] * 4 / juce::jmax (1.0, (double) (*sig)[1]) : 4.0;
                juce::Array<var> notes;
                double first = 1.0e9, last = 0;
                for (auto* n : midi->getSequence().getNotes())
                {
                    const double from = juce::jmax (0.0, (midi->getStartBeat().inBeats() + n->getStartBeat().inBeats() - midi->getOffsetInBeats().inBeats())), length = juce::jmax (0.05, n->getLengthBeats().inBeats());
                    first = juce::jmin (first, from);
                    last = juce::jmax (last, from + length);
                    auto* o = new juce::DynamicObject();
                    o->setProperty ("pitch", n->getNoteNumber());
                    o->setProperty ("start", from);
                    o->setProperty ("duration", length);
                    o->setProperty ("velocity", juce::roundToInt (n->getVelocity() / 1.27) / 100.0);
                    notes.add (var (o));
                }
                if (notes.isEmpty()) continue;

                const double start = std::floor (first / bar + 1.0e-6) * bar;
                for (auto& n : notes) set (n, "start", (double) n["start"] - start);
                auto* c = new juce::DynamicObject();
                c->setProperty ("id", SongFile::newId());
                c->setProperty ("type", "midi");
                c->setProperty ("name", t->json["name"]);
                c->setProperty ("start", start);
                c->setProperty ("length", juce::jmax (bar, std::ceil ((last - start) / bar - 1.0e-6) * bar));
                c->setProperty ("notes", notes);
                t->json["clips"].getArray()->add (var (c));
                dirty = true;
                continue;
            }

            auto* wave = dynamic_cast<te::WaveAudioClip*> (clip);
            if (wave == nullptr) continue;

            const auto file = wave->getOriginalFile();
            const auto position = wave->getPosition();
            const double spb = song.secondsPerBeat();
            const double start = position.getStart().inSeconds() / spb, end = position.getEnd().inSeconds() / spb;
            const auto name = t->json["name"].toString() + " take";
            const auto id = song.addRecording (file, name, te::AudioFile (engine, file).getSampleRate());

            // As on the website, a new take plays and the older ones under it go quiet, not away.
            for (auto& old : *t->json["clips"].getArray())
                if (SongFile::number (old, "start", 0) < end
                     && SongFile::number (old, "start", 0) + SongFile::number (old, "duration", 0) / spb > start)
                    set (old, "muted", true);

            auto* c = new juce::DynamicObject();
            c->setProperty ("id", SongFile::newId());
            c->setProperty ("type", "audio");
            c->setProperty ("name", name);
            c->setProperty ("bufferId", id);
            c->setProperty ("start", start);
            c->setProperty ("offset", position.getOffset().inSeconds());
            c->setProperty ("duration", position.getLength().inSeconds());
            c->setProperty ("gain", 1.0);
            t->json["clips"].getArray()->add (var (c));
            dirty = true;
        }

        // The song is the record of what happened; redraw the track from it once the engine has finished stopping.
        juce::MessageManager::callAsync ([this, stillHere = alive, which = generation, t]
        {
            if (*stillHere && which == generation)
            {
                addClips (*t);
                changed();
            }
        });
    }
}

//==============================================================================
static juce::Array<File> pluginFolders()
{
    return { File ("~/Library/Audio/Plug-Ins/VST3"), File ("/Library/Audio/Plug-Ins/VST3") };
}

juce::Array<File> Session::pluginFiles()
{
    juce::Array<File> files;
    juce::StringArray seen;

    for (auto& folder : pluginFolders())
        for (auto& f : folder.findChildFiles (File::findFilesAndDirectories, false, "*.vst3"))
            if (seen.addIfNotAlreadyThere (f.getFileName()))
                files.add (f);

    std::sort (files.begin(), files.end(), [] (auto& a, auto& b) { return a.getFileName().compareIgnoreCase (b.getFileName()) < 0; });
    return files;
}

struct CFReleaser { void operator() (CFTypeRef r) const { CFRelease (r); } };
template <typename Ref> using CFOwned = std::unique_ptr<std::remove_pointer_t<Ref>, CFReleaser>;

String Session::unsupportedArchitecture (const File& file)
{
    CFOwned<CFStringRef> path (file.getFullPathName().toCFString());
    CFOwned<CFURLRef> url (CFURLCreateWithFileSystemPath (nullptr, path.get(), kCFURLPOSIXPathStyle, true));
    CFOwned<CFArrayRef> archs (url != nullptr ? CFBundleCopyExecutableArchitecturesForURL (url.get()) : nullptr);

    if (archs == nullptr)
        return "This plugin file looks damaged or incomplete.";

   #if JUCE_ARM
    const int wanted = kCFBundleExecutableArchitectureARM64;
   #else
    const int wanted = kCFBundleExecutableArchitectureX86_64;
   #endif

    for (CFIndex i = 0; i < CFArrayGetCount (archs.get()); ++i)
    {
        int value = 0;
        CFNumberGetValue ((CFNumberRef) CFArrayGetValueAtIndex (archs.get(), i), kCFNumberIntType, &value);
        if (value == wanted) return {};
    }

    return "This version was made for Intel Macs and can't open here. Look for an Apple silicon update from its maker.";
}

void Session::loadPlugin (int index, const File& file, std::function<void (Result)> done, bool asEffect)
{
    load (index, file, std::move (done), asEffect, {});
}

void Session::load (int index, const File& file, std::function<void (Result)> done, bool asEffect, const Saved& saved)
{
    if (! juce::isPositiveAndBelow (index, tracks.size()))
        return done (Result::fail ("Choose a track first."));

    if (auto problem = unsupportedArchitecture (file); problem.isNotEmpty())
        return done (Result::fail (problem));

    auto& manager = engine.getPluginManager();
    juce::AudioPluginFormat* vst3 = nullptr;
    for (auto* f : manager.pluginFormatManager.getFormats())
        if (f->getName() == "VST3") vst3 = f;

    const auto finish = [this, stillHere = alive, which = generation, track = tracks[index]->json["id"].toString(), done, asEffect, saved] (juce::Array<juce::PluginDescription> found, bool timedOut)
    {
        if (! *stillHere) return;

        Track* home = nullptr;          // tracks can be added and deleted while a plugin is being checked
        if (which == generation) for (auto* t : tracks) if (t->json["id"].toString() == track) home = t;
        if (home == nullptr) return done (Result::fail ("Its track is gone."));

        if (found.isEmpty())
            return done (Result::fail (timedOut ? "The plugin didn't answer within a minute. It may be waiting for its own sign-in; open it once in another music app."
                                                : "The plugin couldn't be opened. It crashed or refused while being checked, so it was kept out of this app."));

        // A bundle can hold several plugins: prefer an instrument on an instrument track, an effect on an audio one.
        auto pick = found[0];
        for (auto& d : found)
            if (saved.uid != 0 ? d.uniqueId == saved.uid : d.isInstrument == (home->isInstrument() && ! asEffect)) { pick = d; break; }

        if (saved.uid != 0 && pick.uniqueId != saved.uid)
            return done (Result::fail ("a different version is installed."));

        if (saved.id.isEmpty()) checkpoint (true);
        done (attach (*home, pick, saved));
    };

    if (vst3 == nullptr)
        return done (Result::fail ("VST3 support is missing from this build."));

    // Checking runs the plugin's own code in a child process, so a crash there can't take the song down.
    ++checksRunning;
    std::thread ([this, &manager, vst3, file, finish]
    {
        juce::OwnedArray<juce::PluginDescription> found;
        std::atomic<bool> finished { false }, timedOut { false };
        std::thread watchdog ([&]
        {
            for (int i = 0; i < 600 && ! finished; ++i) juce::Thread::sleep (100);
            if (! finished) { timedOut = true; manager.abortCurrentPluginScan(); }
        });

        manager.knownPluginList.scanAndAddFile (file.getFullPathName(), true, found, *vst3);
        finished = true;
        watchdog.join();
        manager.knownPluginList.scanFinished();

        juce::Array<juce::PluginDescription> copies;
        for (auto* d : found) copies.add (*d);
        juce::MessageManager::callAsync ([finish, copies, late = timedOut.load()] { finish (copies, late); });
        --checksRunning;
    }).detach();
}

Result Session::attach (Track& t, const juce::PluginDescription& d, const Saved& saved)
{
    if (d.isInstrument && ! t.isInstrument())
        return Result::fail (d.name + " is an instrument, so it needs an instrument track.");

    auto plugin = edit->getPluginCache().createNewPlugin (te::ExternalPlugin::xmlTypeName, d);
    auto* external = dynamic_cast<te::ExternalPlugin*> (plugin.get());

    if (external == nullptr || external->getAudioPluginInstance() == nullptr)
        return Result::fail (external != nullptr && external->getLoadError().isNotEmpty() ? external->getLoadError() : d.name + " couldn't be loaded.");

    if (juce::MemoryBlock data; saved.data.isNotEmpty() && data.fromBase64Encoding (saved.data))
        external->getAudioPluginInstance()->setStateInformation (data.getData(), (int) data.getSize());

    plugin->setEnabled (! saved.bypass);
    place (t, plugin, d.isInstrument, saved.id);
    return Result::ok();
}

Result Session::loadAbleton (int index, const String& id)
{
    if (! juce::isPositiveAndBelow (index, tracks.size()) || ! tracks[index]->isInstrument())
        return Result::fail ("Ableton sounds go on instrument tracks.");

    AbletonLibrary::Sound sound;
    if (auto r = ableton.read (id, sound); r.failed()) return r;

    auto plugin = edit->getPluginCache().createNewPlugin (SampleInstrument::create());
    auto* samples = dynamic_cast<SampleInstrument*> (plugin.get());
    if (samples == nullptr) return Result::fail ("The sampler couldn't be started.");
    if (auto r = samples->load (sound.zones); r.failed()) return r;

    auto& t = *tracks[index];
    String entry;                   // when a song is being opened, the entry that names this sound
    if (t.plugin == nullptr)
        if (auto* chain = t.json["pluginChain"].getArray())
            for (auto& p : *chain) if (p["state"]["host"] == hostMark && p["state"]["file"].toString() == id)
                {
                    entry = p["id"].toString();
                    plugin->setEnabled (! (bool) p["state"]["bypass"]);
                    for (auto* c : plugin->getAutomatableParameters())
                        if (const auto v = p["state"]["parameters"][juce::Identifier (c->paramID)]; v.isDouble() || v.isInt()) c->setParameter (c->getValueRange().clipValue ((float) (double) v), juce::dontSendNotification);
                }

    if (entry.isEmpty()) checkpoint (true);
    takeOffSound (t);
    t.ableton = id;
    place (t, plugin, true, entry);
    return Result::ok();
}

/** Lets go of the track's sound without choosing what plays instead. */
void Session::takeOffSound (Track& t)
{
    if (t.plugin == nullptr) return;

    t.plugin->windowState->closeWindowExplicitly();
    t.plugin->removeFromParent();
    t.plugin = nullptr;
    if (auto* chain = t.json["pluginChain"].getArray()) chain->remove (entryIndex (*chain, t.soundId));
    t.soundId = t.ableton = {};
}

void Session::place (Track& t, te::Plugin::Ptr plugin, bool isInstrument, String id)
{
    if (id.isEmpty()) id = SongFile::newId();

    if (isInstrument)
    {
        takeOffSound (t);

        if (t.standIn != nullptr)
        {
            t.standIn->removeFromParent();
            t.standIn = nullptr;
            addClips (t);
        }

        t.track->pluginList.insertPlugin (plugin, 0, nullptr);
        t.plugin = plugin;
        t.soundId = id;
        storePlugin (t, *plugin, id, t.ableton);
        orderInserts (t);
    }
    else
    {
        t.inserts.push_back ({ id, plugin, nullptr });
        storePlugin (t, *plugin, id, {});
        orderInserts (t);
    }

    dirty = true;
    edit->restartPlayback();
    setKeysTrack (keysTrack);
    refreshNotes();
    changed();
}

/** Puts the effects after the sound and before the fader, in the song's order. */
/** Lays the track's plugins out: the sound, then each effect, with a tap after every one. */
void Session::orderInserts (Track& t)
{
    if (auto* chain = t.json["pluginChain"].getArray())
        std::stable_sort (t.inserts.begin(), t.inserts.end(), [&] (auto& a, auto& b) { return entryIndex (*chain, a.id) < entryIndex (*chain, b.id); });

    const auto tapped = [&] (te::Plugin::Ptr& tap, int at)
    {
        if (tap == nullptr) tap = edit->getPluginCache().createNewPlugin (Tap::create());
        if (tap != nullptr) t.track->pluginList.insertPlugin (tap, at, nullptr);
    };

    if (t.soundTap != nullptr) t.soundTap->removeFromParent();
    for (auto& i : t.inserts) { i.plugin->removeFromParent(); if (i.tap != nullptr) i.tap->removeFromParent(); }

    int at = 0;
    if (t.plugin != nullptr || t.standIn != nullptr) { tapped (t.soundTap, 1); at = 2; }
    for (auto& i : t.inserts) { t.track->pluginList.insertPlugin (i.plugin, at++, nullptr); tapped (i.tap, at++); }
}

void Session::removePlugin (int index)
{
    auto& t = *tracks[index];
    if (t.plugin == nullptr) return;

    checkpoint (true);
    takeOffSound (t);
    addStandIn (t);
    orderInserts (t);
    addClips (t);
    dirty = true;
    edit->restartPlayback();
    setKeysTrack (keysTrack);
    refreshNotes();
    changed();
}

void Session::showPlugin (int index)
{
    if (auto p = tracks[index]->plugin; p != nullptr && tracks[index]->ableton.isEmpty())
        p->showWindowExplicitly();
}

//==============================================================================
juce::Array<Session::Slot> Session::slots (int index) const
{
    juce::Array<Slot> list;
    const auto& t = *tracks[index];
    if (auto* chain = t.json["pluginChain"].getArray())
        for (auto& p : *chain)
        {
            const auto id = p["id"].toString();
            if (p["state"]["host"] != hostMark || id == t.soundId) continue;
            const bool loaded = std::any_of (t.inserts.begin(), t.inserts.end(), [&] (auto& i) { return i.id == id; });
            list.add ({ id, p["name"].toString(), ! (bool) p["state"]["bypass"], loaded });
        }
    return list;
}

juce::Array<Session::Device> Session::devices (int index) const
{
    juce::Array<Device> list;
    auto& t = *tracks[index];
    if (t.plugin != nullptr)
    {
        String name;
        if (auto* chain = t.json["pluginChain"].getArray()) if (const int at = entryIndex (*chain, t.soundId); at >= 0) name = chain->getReference (at)["name"].toString();
        list.add ({ t.soundId, name.isEmpty() ? t.plugin->getName() : name, t.plugin->isEnabled(), true, false, t.plugin.get(), dynamic_cast<Tap*> (t.soundTap.get()) });
    }
    else if (t.isInstrument())
        list.add ({ "sound of " + t.json["id"].toString(), "Built-in sound", true, true, true, t.standIn.get(), dynamic_cast<Tap*> (t.soundTap.get()) });

    for (auto& s : slots (index))
    {
        Device d { s.id, s.name, s.on };
        for (auto& i : t.inserts) if (i.id == s.id) { d.plugin = i.plugin.get(); d.tap = dynamic_cast<Tap*> (i.tap.get()); }
        list.add (d);
    }
    return list;
}

void Session::order (juce::Array<var>& chain, const juce::StringArray& effects, const String& id, int place)
{
    int from = effects.indexOf (id);
    place = juce::jlimit (0, effects.size() - 1, place);
    auto now = effects;
    for (const int step = place > from ? 1 : -1; from != place; from += step)
    {
        chain.swap (entryIndex (chain, id), entryIndex (chain, now[from + step]));
        now.move (from, from + step);
    }
}

void Session::moveDevice (int index, const String& id, int place)
{
    juce::StringArray ids;
    for (auto& s : slots (index)) ids.add (s.id);
    if (isRecording() || ! ids.contains (id) || ids.indexOf (id) == juce::jlimit (0, ids.size() - 1, place)) return;

    checkpoint();
    order (*tracks[index]->json["pluginChain"].getArray(), ids, id, place);
    orderInserts (*tracks[index]);
    dirty = true;
    edit->restartPlayback();
    changed();
}

Result Session::copyDevice (int index, const String& id, int toTrack, int place, bool keep)
{
    if (isRecording() || ! juce::isPositiveAndBelow (toTrack, tracks.size())) return Result::fail ("Stop recording first.");
    te::ExternalPlugin* source = nullptr;
    for (auto& i : tracks[index]->inserts) if (i.id == id) source = dynamic_cast<te::ExternalPlugin*> (i.plugin.get());
    if (source == nullptr || source->getAudioPluginInstance() == nullptr) return Result::fail ("That effect isn't open on this Mac, so it can't be copied.");

    checkpoint (true);
    juce::MemoryBlock data;
    source->getAudioPluginInstance()->getStateInformation (data);
    auto& to = *tracks[toTrack];
    if (auto r = attach (to, source->desc, { {}, data.toBase64Encoding(), 0, ! source->isEnabled() }); r.failed()) return r;

    if (place >= 0)
    {
        juce::StringArray ids;
        for (auto& s : slots (toTrack)) ids.add (s.id);
        order (*to.json["pluginChain"].getArray(), ids, ids[ids.size() - 1], place);
        orderInserts (to);
        edit->restartPlayback();
    }
    if (! keep)
    {
        removeSlot (index, id);
        past.remove (past.size() - 1);      // moving is one step, not two
    }
    changed();
    return Result::ok();
}

void Session::showSlot (int index, const String& id)
{
    for (auto& i : tracks[index]->inserts) if (i.id == id) i.plugin->showWindowExplicitly();
}

void Session::setSlotOn (int index, const String& id, bool on)
{
    auto& t = *tracks[index];
    auto* chain = t.json["pluginChain"].getArray();
    const int at = chain != nullptr ? entryIndex (*chain, id) : -1;
    if (at < 0) return;

    checkpoint();
    set (chain->getReference (at)["state"], "bypass", ! on);
    for (auto& i : t.inserts) if (i.id == id) i.plugin->setEnabled (on);
    if (t.soundId == id && t.plugin != nullptr) t.plugin->setEnabled (on);
    dirty = true;
    changed();
}

void Session::moveSlot (int index, const String& id, int by)
{
    const auto list = slots (index);
    int from = -1;
    for (int i = 0; i < list.size(); ++i) if (list[i].id == id) from = i;
    if (from < 0 || ! juce::isPositiveAndBelow (from + by, list.size()) || isRecording()) return;

    checkpoint();
    auto& t = *tracks[index];
    auto* chain = t.json["pluginChain"].getArray();
    chain->swap (entryIndex (*chain, id), entryIndex (*chain, list[from + by].id));
    orderInserts (t);
    dirty = true;
    edit->restartPlayback();
    changed();
}

void Session::removeSlot (int index, const String& id)
{
    if (isRecording()) return;
    checkpoint (true);
    auto& t = *tracks[index];

    for (size_t i = 0; i < t.inserts.size(); ++i)
        if (t.inserts[i].id == id)
        {
            t.inserts[i].plugin->windowState->closeWindowExplicitly();
            t.inserts[i].plugin->removeFromParent();
            if (t.inserts[i].tap != nullptr) t.inserts[i].tap->removeFromParent();
            t.inserts.erase (t.inserts.begin() + (long) i);
            break;
        }

    if (auto* chain = t.json["pluginChain"].getArray()) chain->remove (entryIndex (*chain, id));
    dirty = true;
    edit->restartPlayback();
    changed();
}

/** Writes the plugin and all its settings into the song, in the pluginChain the website already keeps. */
void Session::storePlugin (Track& t, te::Plugin& plugin, const String& id, const String& preset)
{
    auto* external = dynamic_cast<te::ExternalPlugin*> (&plugin);
    const bool hasPlugin = external != nullptr && external->getAudioPluginInstance() != nullptr;
    if (! hasPlugin && preset.isEmpty()) return;

    if (! t.json["pluginChain"].isArray())
        set (t.json, "pluginChain", juce::Array<var>());

    auto* state = new juce::DynamicObject();
    state->setProperty ("host", hostMark);
    state->setProperty ("bypass", ! plugin.isEnabled());
    state->setProperty ("wet", 1);
    state->setProperty ("parameters", var (new juce::DynamicObject()));

    auto* p = new juce::DynamicObject();
    p->setProperty ("id", id);
    p->setProperty ("format", "native");
    p->setProperty ("compatibility", "desktop-app");

    if (! hasPlugin)
    {
        // Only the preset's name: the recordings belong to Ableton and stay in its library.
        state->setProperty ("kind", "ableton");
        state->setProperty ("file", preset);
        for (auto* c : plugin.getAutomatableParameters()) state->getProperty ("parameters").getDynamicObject()->setProperty (c->paramID, (double) c->getCurrentValue());
        p->setProperty ("pluginId", "ableton:" + preset);
        p->setProperty ("name", File::createFileWithoutCheckingPath (preset).getFileNameWithoutExtension());
        p->setProperty ("vendor", "Ableton");
        p->setProperty ("latencySamples", 0);
    }
    else
    {
        juce::MemoryBlock data;
        external->getAudioPluginInstance()->getStateInformation (data);
        state->setProperty ("file", File (external->desc.fileOrIdentifier).getFileName());
        state->setProperty ("uid", external->desc.uniqueId);
        state->setProperty ("data", data.toBase64Encoding());
        p->setProperty ("pluginId", external->desc.createIdentifierString());
        p->setProperty ("name", external->desc.name);
        p->setProperty ("vendor", external->desc.manufacturerName);
        p->setProperty ("latencySamples", external->getAudioPluginInstance()->getLatencySamples());
    }
    p->setProperty ("state", var (state));

    // In its old place; else a sound goes first and an effect after this app's other plugins.
    auto* chain = t.json["pluginChain"].getArray();
    if (const int at = entryIndex (*chain, id); at >= 0) { chain->set (at, var (p)); return; }

    int at = 0;
    if (id != t.soundId) for (int i = 0; i < chain->size(); ++i) if (chain->getReference (i)["state"]["host"] == hostMark) at = i + 1;
    chain->insert (at, var (p));
}

void Session::storePlugins()
{
    for (auto* t : tracks)
    {
        if (t->plugin != nullptr) storePlugin (*t, *t->plugin, t->soundId, t->ableton);
        for (auto& i : t->inserts) storePlugin (*t, *i.plugin, i.id, {});
    }
}

void Session::restoreNext()
{
    if (toRestore.empty()) return;
    auto next = std::move (toRestore.front());
    toRestore.pop_front();
    next();
}

void Session::restorePlugins()
{
    const auto installed = pluginFiles();

    for (auto* t : tracks)
    {
        auto* chain = t->json["pluginChain"].getArray();
        if (chain == nullptr) continue;

        const auto entries = *chain;            // loading rewrites the entries
        for (auto& p : entries)
        {
            const auto saved = p["state"];
            if (saved["host"] != hostMark) continue;
            const auto name = p["name"].toString();

            if (saved["kind"] == "ableton")
            {
                if (auto r = loadAbleton (tracks.indexOf (t), saved["file"].toString()); r.failed())
                    problems.add (name + " (Ableton): " + r.getErrorMessage() + " Its name is kept in the song.");
                continue;
            }

            // Only a file name is trusted from the song, and only inside the Mac's own plugin folders.
            const auto fileName = File::createLegalFileName (saved["file"].toString());
            File file;
            for (auto& f : installed)
                if (f.getFileName() == fileName) file = f;

            if (file == File())
            {
                problems.add (name + " isn't installed on this Mac. Its settings are kept in the song.");
                continue;
            }

            toRestore.push_back ([this, which = generation, home = t->json["id"].toString(), file, name,
                                  wanted = Saved { p["id"].toString(), saved["data"].toString(), (int) saved["uid"], (bool) saved["bypass"] }]
            {
                int index = -1;
                for (auto* track : tracks) if (track->json["id"].toString() == home && entryIndex (*track->json["pluginChain"].getArray(), wanted.id) >= 0) index = tracks.indexOf (track);
                if (index < 0) return restoreNext();

                const bool before = dirty;
                load (index, file, [this, which, name, before] (Result r)
                {
                    if (which != generation) return;
                    if (r.failed()) problems.add (name + " couldn't be reopened: " + r.getErrorMessage());
                    else if (! before) dirty = false;
                    refreshNotes();
                    changed();
                    restoreNext();
                }, false, wanted);
            });
        }
    }

    dirty = false;
    refreshNotes();
    restoreNext();
}

Result Session::save (const File& file)
{
    storePlugins();

    auto r = song.save (file);
    if (r.wasOk()) dirty = false;
    return r;
}

Result Session::exportWav (const File& file)
{
    if (song.lengthSeconds() <= 0)
        return Result::fail ("There is nothing in the song to export yet.");

    stop();
    studioUI->lastWarning = {};
    juce::TemporaryFile temp (file);
    juce::WavAudioFormat wav;
    te::Renderer::Parameters p (*edit);
    p.destFile = temp.getFile();
    p.audioFormat = &wav;
    p.bitDepth = 24;
    p.canRenderInMono = false;
    p.useMasterPlugins = true;
    p.sampleRateForAudio = engine.getDeviceManager().getSampleRate() > 8000 ? engine.getDeviceManager().getSampleRate() : 48000.0;
    p.time = TimeRange (TimePosition(), TimeDuration::fromSeconds (song.lengthSeconds() + 2.0));     // room for echoes to ring out
    p.tracksToDo = te::toBitSet (te::getAllTracks (*edit));

    bool ok = false;
    {
        // Live playback uses the same instruments. Left running, it takes blocks of sound the export needs, so it is
        // shut down here and kept from coming back until the file is written.
        const te::Edit::ScopedRenderStatus rendering (*edit, true);
        edit->getTransport().freePlaybackContext();
        ok = te::Renderer::renderToFile ("Export", p).existsAsFile();
        ok = ok && ! edit->getTransport().isPlayContextActive();
    }
    edit->getTransport().ensureContextAllocated();
    setKeysTrack (keysTrack);

    if (! ok)
        return Result::fail (studioUI->lastWarning.isNotEmpty() ? studioUI->lastWarning : String ("The export didn't finish."));

    return temp.overwriteTargetFileWithTemporary() ? Result::ok() : Result::fail ("The export couldn't be saved there.");
}
