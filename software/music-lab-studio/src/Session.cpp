#include "Monument.h"
#include "Common.h"
#include "XTouchName.h"
#include "MidiCurves.h"
#include "MusicXML.h"
#include "ScorePerformance.h"
#include "TakeRange.h"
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
    engine.getPluginManager().createBuiltInType<Monument>();
    engine.getPluginManager().createBuiltInType<Tap>();
    engine.getPluginManager().createBuiltInType<ChannelStrip>();
    engine.getPluginManager().createBuiltInType<InsertUnit>();
    engine.getDeviceManager().initialise (inputsToOpen, 2);
    auto monitor=std::make_unique<MonitorOut>();
    monitorOut=monitor.get();
    engine.getDeviceManager().setGlobalOutputAudioProcessor(std::move(monitor));
    lookOften (true);
    keyboardsOff.addLines (engine.getPropertyStorage().getPropertiesFile().getValue ("keyboardsOff"));
    engine.getDeviceManager().addChangeListener (this);
    // The engine finds keyboards a moment after it starts, and stops looking if macOS is slow to answer. macOS says when one is
    // plugged in, so ask then.
    plugs = juce::MidiDeviceListConnection::make ([this] { lookForKeyboards(); });
    build();
    ticker.tick = [this] { tick(); };
    ticker.startTimer (100);
}

Session::~Session()
{
    *alive = false;
    ticker.stopTimer();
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

    { const juce::ScopedLock lock(engine.getDeviceManager().deviceManager.getAudioCallbackLock());
      monitorOut->reference=nullptr; monitorOut->audition=nullptr;
      ++monitorOut->feed->generation;
      monitorOut->click.source=nullptr; monitorOut->click.counting=monitorOut->click.taking=false; }
    stopHearing();
    pass={}; armedTrack.clear();
    edit->getTransport().stop (true, true);
    edit->getTransport().removeListener (this);
    studioUI->release (nullptr);

    for (auto* t : allTracks())
    {
        if (t->plugin != nullptr) t->plugin->windowState->closeWindowExplicitly();
        for (auto& i : t->inserts) i.plugin->windowState->closeWindowExplicitly();
    }

    toRestore.clear();
    restoring = false;
    masterLevels.attach (nullptr);
    masterTrack.inserts.clear();
    masterTrack.entryTap = nullptr;
    tracks.clear();
    for (auto& bus : returns) bus = {};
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

//==============================================================================
/** The takes being recorded at this moment, for autosave. The sound itself is already on the disk. */
var Session::runningTakes()
{
    juce::Array<var> list;
    if (! isRecording()) return list;
    followTakes();
    for (auto* t : tracks)
    {
        if (! t->live.on) continue;
        auto* o = new juce::DynamicObject();
        o->setProperty ("track", t->json["id"]);
        o->setProperty ("start", t->live.start);
        if (t->live.wave != nullptr) o->setProperty ("file", t->live.wave->file.getFileName());
        juce::Array<var> played;
        for (auto& n : t->live.notes) played.add (juce::Array<var> { n.pitch, n.start, n.held ? juce::jmax (n.start + 0.05, position()) : n.end, n.velocity });
        o->setProperty ("notes", played);
        list.add (var (o));
    }
    return list;
}

Result Session::autosave()
{
    if (edit == nullptr || edit->isRendering() || (! dirty && ! isRecording())) return Result::ok();

    // Asking plugins for their settings can hold some of them up, so not while there is sound; and into a copy of the chains,
    // because the song's own are what Undo compares.
    std::map<Track*, var> chains;
    for (auto* t : allTracks()) chains[t] = t->json["pluginChain"].clone();
    if (! isPlaying() && ! isRecording())
    {
        storePlugins();
        settings.clear();
        for (auto* t : allTracks())
            if (auto* chain = t->json["pluginChain"].getArray())
                for (auto& p : *chain) if (p["state"]["host"] == hostMark) settings[p["id"].toString()] = p["state"];
    }
    else for (auto* t : allTracks())            // as they were the last time it was quiet
        if (auto* chain = t->json["pluginChain"].getArray())
            for (auto& p : *chain)
                if (const auto was = settings.find (p["id"].toString()); was != settings.end())
                    for (auto* key : { "data", "parameters" }) if (was->second.hasProperty (key)) set (p["state"], key, was->second[key]);
    set (song.project, "masterPluginChain", masterTrack.json["pluginChain"]);
    const auto r = song.keep (runningTakes());
    for (auto& [t, chain] : chains)
        if (chain.isArray()) set (t->json, "pluginChain", chain); else t->json.getDynamicObject()->removeProperty ("pluginChain");
    set (song.project, "masterPluginChain", masterTrack.json["pluginChain"]);
    return r;
}

void Session::tick()
{
    watchForGaps();
    if (quality.mode == PlaybackQuality::adaptive && ! edit->isRendering())
    {
        auto& manager = engine.getDeviceManager().deviceManager;
        if (auto* device = manager.getCurrentAudioDevice())
            if (quality.sample (isPlaying() || isRecording(), device->getCurrentBufferSizeSamples(),
                                outputRate(), manager.getCpuUsage(), manager.getXRunCount()))
                updateQuality();
    }
    if (outputRate() != matchedRate && ! isRecording() && ! edit->isRendering()) matchRates();
    const double now = juce::Time::getMillisecondCounterHiRes();
    if (now < nextAutosave) return;
    const auto r = autosave();
    const double took = juce::Time::getMillisecondCounterHiRes() - now;
    nextAutosave = now + took + juce::jmax (isRecording() ? 2000.0 : 4000.0, took * 25);      // a huge song is kept less often rather than felt
    if (std::exchange (autosaveFailed, r.failed()) != r.failed() && r.failed() && onProblem) onProblem (r.getErrorMessage());
}

double Session::outputRate() const
{
    if (exportRate > 0) return exportRate;
    const double rate = engine.getDeviceManager().getSampleRate();
    return rate > 8000 ? rate : 48000.0;
}

/** The engine's default converter rounds every block to whole samples, which wobbles the pitch, and lets sound above half the new
    rate fold back down. At the clip's own rate it changes nothing and costs nothing, so only the others get the clean one. */
void Session::matchRate (te::WaveAudioClip& clip)
{
    const bool same = std::abs (te::AudioFile (engine, clip.getOriginalFile()).getSampleRate() - outputRate()) < 0.5;
    const auto quality = same ? te::ResamplingQuality::lagrange : te::ResamplingQuality::sincMedium;
    if (clip.getResamplingQuality() != quality) clip.setResamplingQuality (quality);
}

void Session::matchRates()
{
    matchedRate = outputRate();
    for (auto* t : tracks)
        for (auto* c : t->track->getClips())
            if (auto* wave = dynamic_cast<te::WaveAudioClip*> (c)) matchRate (*wave);
}

void Session::watchForGaps()
{
    if (! watchingTake) return;
    watchingTake = isRecording();           // one more look after the end, for a dropout reported late
    auto* device = engine.getDeviceManager().deviceManager.getCurrentAudioDevice();
    if (device == nullptr) return;

    const int count = device->getXRunCount(), more = count - std::exchange (dropoutsSeen, count);
    if (more <= 0) return;                  // the count starts again when the interface restarts
    if (dropouts == 0) { const int s = (int) position(); firstGap = String (s / 60) + ":" + String (s % 60).paddedLeft ('0', 2); }
    const bool first = dropouts == 0;
    dropouts += more;
    gapNote = "Some sound was lost while recording, first near " + firstGap + " (" + String (dropouts) + (dropouts == 1 ? " dropout" : " dropouts")
                + "). Listen to the take before you keep it. A larger buffer size in Audio settings helps.";
    refreshNotes();
    if ((first || ! watchingTake) && onProblem) onProblem (gapNote);
}

Result Session::recover (const File& folder)
{
    closeEdit();
    var running;
    const auto r = song.recover (folder, running);
    past.clear(); future.clear();
    build();
    if (r.failed()) return r;

    if (auto* list = running.getArray())
        for (auto& take : *list)
        {
            const int i = trackWithId (take["track"].toString());
            if (i < 0) continue;
            auto& t = *tracks[i];
            const double start = SongFile::number (take, "start", 0), spb = song.secondsPerBeat();
            if (const auto name = take["file"].toString(); name.isNotEmpty())
            {
                const auto file = song.recordingsFolder().getChildFile (File::createLegalFileName (name));
                if (SongFile::repairWav (file))
                    if (const double length = te::AudioFile (engine, file).getLength(); length > 0.05) addWaveTake (t, file, start, 0, length);
            }
            juce::Array<var> played;
            if (auto* notes = take["notes"].getArray())
                for (auto& n : *notes)
                {
                    auto* o = new juce::DynamicObject();
                    o->setProperty ("pitch", n[0]);
                    o->setProperty ("start", (double) n[1] / spb);
                    o->setProperty ("duration", juce::jmax (0.05, ((double) n[2] - (double) n[1]) / spb));
                    o->setProperty ("velocity", juce::roundToInt ((double) n[3] * 100) / 100.0);
                    played.add (var (o));
                }
            addNotesTake (t, played);
            addClips (t);
        }
    dirty = true;               // it is still in no file of the user's
    nextAutosave = 0;
    changed();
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
    auto* device = engine.getDeviceManager().deviceManager.getCurrentAudioDevice();
    quality.reset (quality.mode, device ? device->getCurrentBufferSizeSamples() : 0, outputRate());
    keysTrack = -1;
    edit = te::createEmptyEdit (engine, song.recordingsFolder().getChildFile ("song.tracktionedit"));

    for (auto* t : te::getAudioTracks (*edit))
        edit->deleteTrack (t);

    applyTime();
    edit->getAutomationRecordManager().setReadingAutomation (true);

    problems.clear();
    gapNote = {};
    watchingTake = false;
    edit->setMasterVolumeSliderPos (te::decibelsToVolumeFaderPosition ((float) juce::Decibels::gainToDecibels (masterVolume())));
    if (auto p = edit->getPluginCache().createNewPlugin (te::LevelMeterPlugin::xmlTypeName, {}))
    {
        edit->getMasterPluginList().insertPlugin (p, -1, nullptr);
        masterLevels.attach (dynamic_cast<te::LevelMeterPlugin*> (p.get()));
    }
    edit->playInStopEnabled = true;
    applyLoop();
    edit->clickTrackEnabled = false;
    edit->getTransport().addListener (this);

    bool keysArmed = false;
    for (auto& t : *song.tracks())
    {
        if (t["kind"] != "audio" && (bool) t["armed"] && std::exchange (keysArmed, true)) set (t, "armed", false);
        addTrack (t);
    }

    // The master's effects have a list of their own in the song and otherwise work like a channel's.
    if (! song.project["masterPluginChain"].isArray()) set (song.project, "masterPluginChain", juce::Array<var>());
    masterTrack.json = juce::JSON::parse (R"({"id":"master","name":"Master","kind":"audio","color":"#9aa0a6"})");
    set (masterTrack.json, "pluginChain", song.project["masterPluginChain"]);
    orderInserts (masterTrack); // Keep a passive stereo tap even on a clean master.
    applyRouting();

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
    applyMix (*t);              // the strip exists only now

    addClips (*t);
}

void Session::applyMix (Track& t)
{
    if (auto* v = t.track->getVolumePlugin())
    {
        if (!pass.active() || !armed(indexOf(&t),{{},"volume",{}})) v->setVolumeDb ((float) juce::Decibels::gainToDecibels (SongFile::number (t.json, "volume", 0.8)));
        if (!pass.active() || !armed(indexOf(&t),{{},"pan",{}})) v->setPan ((float) SongFile::number (t.json, "pan", 0));
    }

    if (auto* strip = dynamic_cast<ChannelStrip*> (t.strip.get()))
    {
        strip->use (ChannelStrip::Settings (t.json["strip"]));

        // A unit was added, taken away or moved. Not during a take, which it would cut short: stop() comes back to it.
        juce::StringArray now;
        for (auto& i : t.inserts) now.add (i.id);
        auto wanted = played (t);
        for (int i = wanted.size(); --i >= 0;) if (! InsertUnit::plays (wanted[i]) && ! now.contains (wanted[i])) wanted.remove (i);       // a VST3 that isn't open
        if (now != wanted && ! isRecording()) { orderInserts (t); edit->restartPlayback(); }
        else useUnits (t);
    }
    t.track->setMute ((bool) t.json["mute"]);
    t.track->setSolo ((bool) t.json["solo"]);
}

void Session::useUnits (Track& t)
{
    InsertUnit::Settings settings;
    settings.choir = choirSettings (t.json);
    if (choirTrack.isNotEmpty() && choirTrack == t.json["id"].toString())       // a chord held on a keyboard
    {
        settings.choir.hard = settings.choir.tunesLead();
        settings.choir.mode = 0;
        for (size_t i = 0; i < settings.choir.note.size(); ++i) settings.choir.note[i] = i < choirNotes.size() ? choirNotes[i] : -1;
    }
    settings.board = Pedalboard::State (t.json);
    settings.space=spatialSettings(t.json);
    settings.dyn=dynamicsSettings(t.json);
    settings.eq=advancedSettings(t.json);




    settings.amp = GuitarAmp::State (GuitarAmp::find (t.json));
    settings.kaleido = kaleidoSettings (t.json);
    for (auto& i : t.inserts) if (auto* u = dynamic_cast<InsertUnit*> (i.plugin.get())) {
        const auto kind = InsertUnit::model (i.id);
        if (kind == InsertUnit::tubeType) settings.tube = tubeSettings (t.json, i.id);
        if (kind == InsertUnit::fetType) settings.fet = fetSettings (t.json, i.id);
        if (kind == InsertUnit::consoleType) settings.console = consoleSettings (t.json, i.id);
        if (kind == InsertUnit::tapeType) settings.tape = tapeSettings (t.json, i.id);
        settings.mode = stackMode (t.json, i.id);
        u->use (settings);
    }
}

static constexpr auto* choirType = InsertUnit::choirType;

int Session::effectIndex (const var& json, const String& type)
{
    if (auto* list = json["effects"].getArray())
        for (int i = 0; i < list->size(); ++i) if (list->getReference (i)["type"].toString() == type) return i;
    return -1;
}

bool Session::hasChoir (const var& json)
{
    return effectIndex (json, choirType) >= 0 || (int) json["strip"]["choirMode"] > 0;
}

bool Session::hasUnit (const var& json, const String& type)    { return type == choirType ? hasChoir (json) : effectIndex (json, type) >= 0; }

InsertUnit* Session::unit (int index, const String& type) const
{
    if (juce::isPositiveAndBelow (index, tracks.size()))
        for (auto& i : tracks[index]->inserts) if (i.id == type) return dynamic_cast<InsertUnit*> (i.plugin.get());
    return nullptr;
}

/** The first Kaleido 8 on the track, read as normalize() in assets/js/kaleido-dsp.js does. */
Kaleido::Settings Session::kaleidoSettings (const var& json)
{
    Kaleido::Settings s;
    const int at = effectIndex (json, InsertUnit::kaleidoType);
    if (at < 0) return s;
    const auto fx = json["effects"][at], params = fx["params"];
    for (int key = 0; key < kaleido::numKeys; ++key)
    {
        const double missing = key == kaleido::kAType ? 2 : key == kaleido::kBType ? 5 : std::numeric_limits<double>::quiet_NaN();
        const double v = SongFile::number (params, kaleido::keys[key], missing);
        s.v[(size_t) key] = std::isfinite (v) ? v : missing;
    }
    s.tidy();
    s.on = ! (bool) fx["bypass"];
    s.wet = juce::jlimit (0.0, 1.0, SongFile::number (fx, "wet", 1));
    return s;
}

TubePre::Settings Session::tubeSettings (const var& json, const String& slot)
{
    TubePre::Settings s;
    const int i = effectIndex (json, slot);
    if (i < 0) return s;
    const auto fx = json["effects"][i];
    s.on = ! (bool) fx["bypass"];
    for (int k=0;k<TubePre::count;++k)
        s.value[k] = juce::jlimit (TubePre::low[k], TubePre::high[k], SongFile::number (k == 4 ? fx : fx["params"], TubePre::keys[k], s.value[k]));
    return s;
}

void Session::setTube (int index, int key, double value, const String& slot)
{
    if (! juce::isPositiveAndBelow (key, TubePre::count) || ! std::isfinite (value)) return;
    value = juce::jlimit (TubePre::low[key], TubePre::high[key], value);
    auto& t = at (index);
    const int i = effectIndex (t.json, slot);
    if (i < 0) return;
    const auto fx = t.json["effects"][i];
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    set (key == 4 ? fx : fx["params"], TubePre::keys[key], value);
    applyMix (t);
    dirty = true;
}

ConsoleSum::Settings Session::consoleSettings (const var& json, const String& slot)
{
    ConsoleSum::Settings s;
    const int i = effectIndex (json, slot);
    if (i < 0) return s;
    const auto fx = json["effects"][i];
    s.identity = static_cast<uint32_t> (json["id"].toString().hashCode());
    s.on = ! (bool) fx["bypass"];
    for (int k=0;k<5;++k)
        s.value[k] = juce::jlimit (ConsoleSum::low[k], ConsoleSum::high[k], SongFile::number (k == 4 ? fx : fx["params"], ConsoleSum::keys[k], s.value[k]));
    return s;
}

void Session::setConsole (int index, int key, double value, const String& slot)
{
    if (! juce::isPositiveAndBelow (key, 5) || ! std::isfinite (value)) return;
    value = juce::jlimit (ConsoleSum::low[key], ConsoleSum::high[key], value);
    auto& t = at (index);
    const int i = effectIndex (t.json, slot);
    if (i < 0) return;
    const auto fx = t.json["effects"][i];
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    set (key == 4 ? fx : fx["params"], ConsoleSum::keys[key], value);
    applyMix (t);
    dirty = true;
}

SpatialMix::Settings Session::spatialSettings(const var& json)
{
    SpatialMix::Settings s;
    int index=effectIndex(json,InsertUnit::spaceType);
    if(index<0)return s;
    auto fx=json["effects"][index];s.on=!(bool)fx["bypass"];
    for(int i=0;i<SpatialMix::count;i++){
        auto key="param"+String(i);
        auto x=SongFile::number(fx["params"],key.toRawUTF8(),s.v[i]);
        if(std::isfinite(x))s.v[i]=std::clamp(x,SpatialMix::lo[i],SpatialMix::hi[i]);
    }
    s.v[5]=std::round(s.v[5]);return s;
}
void Session::setSpatial(int index,const SpatialMix::Settings& s)
{
    if(!has(index))return;
    auto& t=at(index);int i=effectIndex(t.json,InsertUnit::spaceType);if(i<0)return;
    auto fx=t.json["effects"][i];var params(new juce::DynamicObject());
    for(int j=0;j<SpatialMix::count;j++){
        if(!std::isfinite(s.v[j]))return;
        auto key="param"+String(j);
        set(params,key.toRawUTF8(),std::clamp(s.v[j],SpatialMix::lo[j],SpatialMix::hi[j]));
    }
    set(fx,"params",params);applyMix(t);dirty=true;
}

AdvancedDynamics::Settings Session::dynamicsSettings(const var& json)
{
    AdvancedDynamics::Settings s;
    int index=effectIndex(json,InsertUnit::dynType);
    if(index<0)return s;
    auto fx=json["effects"][index];s.on=!(bool)fx["bypass"];
    for(int i=0;i<AdvancedDynamics::count;i++){
        auto key="param"+String(i);
        auto x=SongFile::number(fx["params"],key.toRawUTF8(),s.v[i]);
        if(std::isfinite(x))s.v[i]=std::clamp(x,AdvancedDynamics::low(i),AdvancedDynamics::high(i));
    }
    return s;
}
void Session::setDynamics(int index,const AdvancedDynamics::Settings& s)
{
    if(!has(index))return;
    auto& t=at(index);int i=effectIndex(t.json,InsertUnit::dynType);if(i<0)return;
    auto fx=t.json["effects"][i];var params(new juce::DynamicObject());
    for(int j=0;j<AdvancedDynamics::count;j++){
        if(!std::isfinite(s.v[j]))return;
        auto key="param"+String(j);
        set(params,key.toRawUTF8(),std::clamp(s.v[j],AdvancedDynamics::low(j),AdvancedDynamics::high(j)));
    }
    set(fx,"params",params);applyMix(t);dirty=true;
}

AdvancedEQ::Settings Session::advancedSettings(const var& json)
{
    AdvancedEQ::Settings s;
    int index=effectIndex(json,InsertUnit::eqType);
    if(index<0)return s;
    auto fx=json["effects"][index];s.on=!(bool)fx["bypass"];
    auto p=fx["params"];s.linear=(bool)p["linear"];
    for(int i=0;i<4;i++)for(int k=0;k<8;k++){
        auto key="band"+String(i)+"_"+String(k);
        auto v=SongFile::number(p,key.toRawUTF8(),s.band[i][k]);
        if(std::isfinite(v))s.band[i][k]=juce::jlimit(AdvancedEQ::lo[k],AdvancedEQ::hi[k],k==7?std::round(v):v);
    }
    return s;
}
void Session::setAdvanced(int index,int band,int k,double v)
{
    if(!has(index)||!std::isfinite(v)||band<0||band>3||k<0||k>8)return;
    auto& t=at(index);int i=effectIndex(t.json,InsertUnit::eqType);if(i<0)return;
    auto fx=t.json["effects"][i];
    if(!fx["params"].isObject())set(fx,"params",var(new juce::DynamicObject()));
    if(k==8)set(fx["params"],"linear",v!=0);
    else {auto key="band"+String(band)+"_"+String(k);set(fx["params"],key.toRawUTF8(),v);}
    applyMix(t);dirty=true;
}

TapeMachine::Settings Session::tapeSettings (const var& json, const String& slot)
{
    TapeMachine::Settings s;
    const int i = effectIndex (json, slot);
    if (i < 0) return s;
    const auto fx = json["effects"][i];
    s.identity = static_cast<uint32_t> (json["id"].toString().hashCode());
    s.on = ! (bool) fx["bypass"];
    for (int k=0;k<TapeMachine::count;++k)
        s.value[k] = juce::jlimit (TapeMachine::low[k], TapeMachine::high[k], SongFile::number (k == 4 ? fx : fx["params"], TapeMachine::keys[k], s.value[k]));
    return s;
}

void Session::setTape (int index, int key, double value, const String& slot)
{
    if (! juce::isPositiveAndBelow (key, TapeMachine::count) || ! std::isfinite (value)) return;
    value = juce::jlimit (TapeMachine::low[key], TapeMachine::high[key], value);
    auto& t = at (index);
    const int i = effectIndex (t.json, slot);
    if (i < 0) return;
    const auto fx = t.json["effects"][i];
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    set (key == 4 ? fx : fx["params"], TapeMachine::keys[key], value);
    applyMix (t);
    dirty = true;
}

Fet76::Settings Session::fetSettings (const var& json, const String& slot)
{
    Fet76::Settings s;
    const int i = effectIndex (json, slot);
    if (i < 0) return s;
    const auto fx = json["effects"][i];
    s.on = ! (bool) fx["bypass"];
    for (int k=0;k<6;++k)
        s.value[k] = juce::jlimit (Fet76::low[k], Fet76::high[k], SongFile::number (k == 4 ? fx : fx["params"], Fet76::keys[k], s.value[k]));
    return s;
}

void Session::setFet (int index, int key, double value, const String& slot)
{
    auto& t = at (index);
    const int i = effectIndex (t.json, slot);
    if (i < 0) return;
    const auto fx = t.json["effects"][i];
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    set (key == 4 ? fx : fx["params"], Fet76::keys[key], value);
    applyMix (t);
    dirty = true;
}

float Session::fetReduction (int index, const String& slot) const
{
    auto* u = unit (index, slot);
    return u ? u->gainReduction() : 0;
}

bool Session::setKaleido (int index, const Kaleido::Settings& s)
{
    auto& t = *tracks[index];
    int at = effectIndex (t.json, InsertUnit::kaleidoType);
    if (at < 0)
    {
        at = t.json["effects"].size();
        if (at >= 8) return false;
        var fx (new juce::DynamicObject());
        set (fx, "type", InsertUnit::kaleidoType);
        insertEffect (t, at, fx);
    }
    const auto fx = t.json["effects"][at];
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    for (int key = 0; key < kaleido::numKeys; ++key) set (fx["params"], kaleido::keys[key], s.v[(size_t) key]);
    set (fx, "wet", s.wet);
    set (fx, "bypass", ! s.on);
    applyMix (t);
    dirty = true;
    return true;
}

Kaleido::Meter Session::kaleidoMeter (int index)
{
    auto* u = unit (index, InsertUnit::kaleidoType);
    return u != nullptr ? u->meter() : Kaleido::Meter();
}

bool Session::canAddUnit (int index, const String& type) const
{
    return ! isRecording() && juce::isPositiveAndBelow (index, tracks.size()) && InsertUnit::plays (type) && (InsertUnit::stackable (type) || ! hasUnit (tracks[index]->json, type)) && tracks[index]->json["effects"].size() < 8;
}

int Session::oversampling() const
{
    return FilteredDrive::valid ((int) song.project["studioOversampling"]);
}

void Session::setOversampling (int n)
{
    if (isPlaying() || isRecording() || edit->isRendering() || n != FilteredDrive::valid (n) || n == oversampling()) return;
    checkpoint();
    set (song.project, "studioOversampling", n);
    dirty = true;
    updateQuality();
}

int Session::pinnedQuality (const var& json, const String& id)
{
    const int slot = effectIndex (json, id);
    if (slot < 0 || ! InsertUnit::usesDrive (id)) return 0;
    const int n = (int) json["effects"][slot]["params"]["studioQuality"];
    return FilteredDrive::valid (n) == n ? n : 0;
}

bool Session::qualityMismatch (const Track& t) const
{
    for (const auto& i : t.inserts)
        if (InsertUnit::usesDrive (i.id))
        {
            const int pin = pinnedQuality (t.json, i.id);
            auto* u = dynamic_cast<InsertUnit*> (i.plugin.get());
            if (u && (u->multiplier() != quality.live (oversampling(), pin)
                   || u->exportMultiplier() != (pin ? pin : oversampling()))) return true;
        }
    return false;
}

void Session::updateQuality()
{
    bool restart = false;
    for (auto* t : allTracks())
        if (qualityMismatch (*t)) { orderInserts (*t); restart = true; }
    if (restart) edit->restartPlayback();
    changed();
}

void Session::setPlaybackMode (PlaybackQuality::Mode choice)
{
    if (isPlaying() || isRecording() || edit->isRendering()) return;
    auto* device = engine.getDeviceManager().deviceManager.getCurrentAudioDevice();
    quality.reset (choice, device ? device->getCurrentBufferSizeSamples() : 0, outputRate());
    updateQuality();  // local monitoring preference, never a song edit
}

void Session::setInsertQuality (int row, const String& id, int n)
{
    if (! has (row) || ! InsertUnit::usesDrive (id) || isPlaying() || isRecording() || edit->isRendering()) return;
    auto& json = at (row).json;
    const int slot = effectIndex (json, id);
    if (slot < 0 || (n && n != FilteredDrive::valid (n)) || n == pinnedQuality (json, id)) return;
    checkpoint();
    const auto fx = json["effects"][slot];
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    if (n) set (fx["params"], "studioQuality", n);
    else fx["params"].getDynamicObject()->removeProperty ("studioQuality");
    dirty = true;
    updateQuality();
}

String Session::performanceSummary (int row) const
{
    const double rate = outputRate();
    auto& manager = engine.getDeviceManager().deviceManager;
    auto* device = manager.getCurrentAudioDevice();
    const auto ms = [rate] (int frames) { return String (1000*frames/rate, 2) + " ms"; };
    String text;
    if (device)
    {
        const int frames = device->getCurrentBufferSizeSamples();
        text << String (rate/1000, 1) << " kHz     " << frames << " frames (" << ms (frames) << ")\n"
             << "Audio CPU " << String (manager.getCpuUsage()*100, 1) << "%     Dropouts ";
        int gaps = manager.getXRunCount();
        text << (gaps < 0 ? String ("unavailable") : String (gaps)) << "\n"
             << "Device input " << ms (device->getInputLatencyInSamples()) << "     Output " << ms (device->getOutputLatencyInSamples()) << "\n";
    }
    else text << "No live audio device. CPU and device latency unavailable.\n";
    text << "\nPlayback: " << (quality.mode == PlaybackQuality::fixed ? "Fixed" : quality.mode == PlaybackQuality::adaptive ? "Adaptive" : "Tracking");
    if (quality.mode != PlaybackQuality::fixed) text << "   Limit " << quality.ceiling << "x";
    if (quality.pending != quality.ceiling) text << "   Next stop: " << quality.pending << "x";
    text << "\nSong export: " << oversampling() << "x (1x = Legacy)\n";
    if (! has (row)) return text + "\nSelect a channel to inspect inserts.";
    text << "\n" << at (row).json["name"].toString().substring (0, 36) << "   /   Built-in oversampling\n";
    int frames = 0, count = 0;
    for (const auto& i : at (row).inserts)
        if(i.id==InsertUnit::eqType){frames+=AdvancedEQ::delay;++count;text<<"Advanced EQ   512 frames\n";}
        else if (InsertUnit::usesDrive (i.id))
        {
            const int pin = pinnedQuality (at (row).json, i.id);
            const int live = quality.live (oversampling(), pin);
            frames += FilteredDrive::latency (live);
            ++count;
            text << InsertUnit::nameOf (i.id) << "   " << live << "x live   " << (pin ? pin : oversampling()) << "x export"
                 << (pin ? "   pinned" : "") << "\n";
        }
    if (! count) return text + "No oversampled inserts on this channel.";
    return text + "Added live delay: " + String (frames) + " frames (" + ms (frames) + ")";
}

int Session::stackMode (const var& json, const String& id)
{
    const int n = effectIndex (json, id);
    if (n < 0 || ! InsertUnit::stackable (InsertUnit::model (id)) || (bool) json["effects"][n]["bypass"]) return 0;
    return juce::jlimit (0,2,(int) json["effects"][n]["channelMode"]);
}

void Session::cycleMode (int row, const String& id)
{
    if (! has (row) || isPlaying() || isRecording()) return;
    auto& t = at (row);
    const int n = effectIndex (t.json, id);
    if (n < 0 || ! InsertUnit::stackable (InsertUnit::model (id))) return;
    checkpoint();
    auto fx = t.json["effects"][n];
    set (fx, "channelMode", (juce::jlimit (0,2,(int) fx["channelMode"])+1)%3);
    applyMix (t);
    dirty = true;
    changed();
}

void Session::swapBank (int row, const String& id)
{
    if (! has (row) || isRecording() || ! InsertUnit::stackable (InsertUnit::model (id))) return;
    auto& t = at (row);
    const int n = effectIndex (t.json, id);
    if (n < 0) return;
    checkpoint();
    auto fx = t.json["effects"][n];
    auto prev = fx["otherBank"];
    var bank (new juce::DynamicObject());
    for (auto key : { "params", "wet" })
    {
        set (bank, key, fx[key].clone());
        if (prev.isObject()) set (fx, key, prev[key].clone());
    }
    set (fx, "otherBank", bank);
    set (fx, "bankB", ! (bool) fx["bankB"]);
    applyMix (t);
    dirty = true;
    changed();
}

bool Session::addUnit (int index, const String& model)
{
    if (! canAddUnit (index, model)) return false;
    const auto type = hasUnit (at (index).json, model) ? model + "@" + juce::Uuid().toString() : model;
    if (! canAddUnit (index, type)) return false;
    checkpoint();
    auto& t = *tracks[index];
    const int end = played (t).size();
    if (type == choirType) { LiveChoir::Settings s; s.on = true; setChoir (index, s); }
    else if (type == InsertUnit::kaleidoType) { Kaleido::Settings s; s.on = true; setKaleido (index, s); }
    else
    {
        var fx (new juce::DynamicObject());
        set (fx, "type", type); set (fx, "params", var (new juce::DynamicObject())); set (fx, "wet", 1); set (fx, "bypass", false);
        if (model == InsertUnit::tubeType) set (fx["params"], "studioModel", 2);
        if (type == Pedalboard::type) set (fx["params"], "studioADAA", 1);
        insertEffect (t, t.json["effects"].size(), fx);
    }
    putAt (t, type, end);
    applyMix (t);
    dirty = true;
    refreshNotes();
    changed();
    return true;
}

/** The first Live Choir on the track, read and limited as assets/js/music-lab-choir.js does. */
LiveChoir::Settings Session::choirSettings (const var& json)
{
    LiveChoir::Settings s;
    if (auto* list = json["effects"].getArray())
        for (const auto& fx : *list)
            if (fx["type"] == choirType)
            {
                const auto p = fx["params"];
                const auto get = [&p] (const String& key, double low, double high, double normal)
                {
                    const double v = SongFile::number (p, key.toRawUTF8(), normal);
                    return std::isfinite (v) ? juce::jlimit (low, high, v) : normal;
                };
                s.on = ! (bool) fx["bypass"];
                s.wet = juce::jlimit (0.0, 1.0, SongFile::number (fx, "wet", 1));
                s.mode = juce::roundToInt (get ("mode", 0, 4, 2));
                s.mix = get ("mix", 0, 100, 100);
                s.glide = get ("glide", 1, 400, 20);
                s.width = get ("width", 0, 100, 50);
                s.throat = get ("throat", 70, 140, 100);
                s.human = get ("human", 0, 100, 0);
                s.breath = get ("breath", 0, 100, 100);
                s.hard = get ("hard", 0, 1, 0) >= 0.5;
                s.preserve = get ("preserve", 0, 1, 0) >= 0.5;
                for (int i = 0; i < LiveChoir::maxVoices; ++i)
                {
                    const auto n = (size_t) i;
                    s.note[n] = juce::roundToInt (get ("note" + String (i), -1, 127, -1));
                    s.level[n] = get ("level" + String (i), 0, 100, 100);
                    s.pan[n] = get ("pan" + String (i), -100, 100, 0);
                    s.cents[n] = get ("cents" + String (i), -50, 50, 0);
                }
                return s;
            }
    s.mode = juce::jlimit (0, 4, (int) json["strip"]["choirMode"]);      // songs from the first version of this app
    s.on = s.mode > 0;
    return s;
}

bool Session::setChoir (int index, const LiveChoir::Settings& s)
{
    auto& t = *tracks[index];
    if (! t.json["effects"].isArray()) set (t.json, "effects", juce::Array<var>());
    auto& list = *t.json["effects"].getArray();
    int i = 0;
    while (i < list.size() && list.getReference (i)["type"] != choirType) ++i;
    if (i == list.size())
    {
        if (list.size() >= 8) return false;
        var fx (new juce::DynamicObject());
        set (fx, "type", choirType);
        insertEffect (t, 0, fx);
        i = 0;
    }
    auto& fx = list.getReference (i);
    if (! fx["params"].isObject()) set (fx, "params", var (new juce::DynamicObject()));
    const auto params = fx["params"];
    set (fx, "wet", s.wet);
    set (fx, "bypass", ! s.on);
    set (params, "mode", s.mode);
    set (params, "mix", s.mix);
    set (params, "glide", s.glide);
    set (params, "width", s.width);
    set (params, "throat", s.throat);
    set (params, "human", s.human);
    set (params, "breath", s.breath);
    set (params, "hard", s.hard ? 1 : 0);
    set (params, "preserve", s.preserve ? 1 : 0);
    for (int v = 0; v < LiveChoir::maxVoices; ++v)
    {
        const auto n = (size_t) v;
        params.getDynamicObject()->setProperty ("note" + String (v), s.note[n]);
        params.getDynamicObject()->setProperty ("level" + String (v), s.level[n]);
        params.getDynamicObject()->setProperty ("pan" + String (v), s.pan[n]);
        params.getDynamicObject()->setProperty ("cents" + String (v), s.cents[n]);
    }
    if (auto* strip = t.json["strip"].getDynamicObject()) strip->removeProperty ("choirMode");
    applyMix (t);
    dirty = true;
    return true;
}

void Session::playChoir (const String& trackId, const std::vector<int>& notes)
{
    if (edit->isRendering()) return;
    const auto before = choirTrack;
    choirTrack = trackId;
    choirNotes = notes;
    for (auto* t : tracks)
        if (const auto id = t->json["id"].toString(); id == before || id == trackId) applyMix (*t);
}

double Session::choirHears (int index) const
{
    auto* u = unit (index, choirType);
    return u != nullptr ? u->heard() : 0;
}

int Session::addTake (const File& file, const String& name)
{
    if (isRecording()) return -1;
    checkpoint();
    const te::AudioFile audio (engine, file);
    auto json = song.addTrack (false, name);
    auto* c = new juce::DynamicObject();
    c->setProperty ("id", SongFile::newId());
    c->setProperty ("type", "audio");
    c->setProperty ("name", name);
    c->setProperty ("bufferId", song.addRecording (file, name, audio.getSampleRate()));
    c->setProperty ("start", position() / song.secondsPerBeat());
    c->setProperty ("offset", 0.0);
    c->setProperty ("duration", audio.getLength());
    c->setProperty ("gain", 1.0);
    json["clips"].getArray()->add (var (c));
    addTrack (json);
    applyRouting();
    edit->restartPlayback();
    dirty = true;
    refreshNotes();
    changed();
    return tracks.size() - 1;
}

void Session::setBoard (int index, const var& fx, bool after)
{
    auto& t = *tracks[index];
    if (! t.json["effects"].isArray()) set (t.json,"effects",juce::Array<var>());
    auto& list = *t.json["effects"].getArray();
    int board = -1, amp = -1;
    for (int i=0;i<list.size();++i)
    {
        if (board<0 && list.getReference(i)["type"] == Pedalboard::type) board=i;
        if (amp<0 && list.getReference(i)["type"] == "browser-guitar-amp") amp=i;
    }
    if (board<0 && list.size()>=8) return;
    if (const int pin = pinnedQuality (t.json, Pedalboard::type); pin && fx["params"].isObject())
        set (fx["params"], "studioQuality", pin);
    if (board>=0 && ! fx.isVoid() && (amp<0 || (board>amp)==after)) list.set (board,fx);        // it stays where it is
    else
    {
        if (board>=0) { removeEffect (t,board); if (board<amp) --amp; }
        if (! fx.isVoid()) insertEffect (t, amp>=0 ? amp+(after?1:0) : list.size(), fx);
    }
    applyMix (t);
    dirty = true;
}

void Session::setAmp (int index, const var& fx)
{
    auto& t = *tracks[index];
    if (! t.json["effects"].isArray()) set (t.json,"effects",juce::Array<var>());
    auto& list = *t.json["effects"].getArray();
    int slot = 0;
    while (slot < list.size() && list.getReference(slot)["type"] != "browser-guitar-amp") ++slot;
    if (fx.isVoid()) { if (slot < list.size()) removeEffect (t,slot); }
    else if (slot < list.size())
    {
        if (const int pin = pinnedQuality (t.json, InsertUnit::ampType); pin && fx["params"].isObject())
            set (fx["params"], "studioQuality", pin);
        list.set (slot,fx);
    }
    else if (list.size() < 8) insertEffect (t,list.size(),fx);
    else return;
    applyMix (t);
    dirty = true;
}

void Session::setStrip (int index, const char* key, const var& value)
{
    auto& t = *tracks[index];
    if (! t.json["strip"].isObject()) set (t.json, "strip", var (new juce::DynamicObject()));
    set (t.json["strip"], key, value);
    applyMix (t);
    dirty = true;
}

//==============================================================================
juce::Array<Session::Track*> Session::allTracks()
{
    juce::Array<Track*> list;
    for (auto* t : tracks) list.add (t);
    list.add (&masterTrack);
    return list;
}

int Session::trackWithId (const String& id) const
{
    for (int i = 0; i < tracks.size(); ++i) if (tracks[i]->json["id"].toString() == id) return i;
    return -1;
}

Session::Track* Session::findTrack (const String& id)
{
    const int i = trackWithId (id);
    return i >= 0 ? tracks[i] : id == "master" ? &masterTrack : nullptr;
}

int Session::indexOf (const Track* t) const    { return t == &masterTrack ? masterIndex : tracks.indexOf (t); }

/** The website's patch cables: { from: <track>, to: <track>@input } with the track's own way to the master switched off. */
int Session::output (int index) const
{
    if (! juce::isPositiveAndBelow (index, tracks.size()) || ! tracks[index]->json.hasProperty ("patchMain") || (bool) tracks[index]->json["patchMain"]) return masterIndex;
    const auto id = tracks[index]->json["id"].toString();
    if (auto* cables = song.project["patchConnections"].getArray())
        for (auto& c : *cables)
            if (c["from"].toString() == id && c["to"].toString().endsWith ("@input"))
                if (const int to = trackWithId (c["to"].toString().dropLastCharacters (6)); to >= 0 && to != index && ! tracks[to]->isInstrument()) return to;
    return masterIndex;
}

bool Session::canFeed (int from, int to) const
{
    if (to == masterIndex) return true;
    if (from == to || ! juce::isPositiveAndBelow (from, tracks.size()) || ! juce::isPositiveAndBelow (to, tracks.size()) || tracks[to]->isInstrument()) return false;
    return canTrigger (from, to);
}

int Session::trigger (int target) const
{
    const auto id = tracks[target]->json["studioDuck"]["source"].toString();
    return id.isEmpty() ? -1 : trackWithId (id);
}

// Walk outgoing audio and detector connections. A key signal must never depend on its own compressor.
bool Session::canTrigger (int source, int target) const
{
    if (! juce::isPositiveAndBelow (source, tracks.size()) || ! juce::isPositiveAndBelow (target, tracks.size())) return false;
    juce::Array<int> pending { target };
    juce::BigInteger seen;
    while (! pending.isEmpty())
    {
        const int i = pending.removeAndReturn (pending.size() - 1);
        if (i == source) return false;
        if (seen[i]) continue;
        seen.setBit (i);
        if (const int next = output (i); next >= 0) pending.add (next);
        for (int j = 0; j < tracks.size(); ++j) if (trigger (j) == i) pending.add (j);
    }
    return true;
}

static void route (const var& project, const var& track, const String& to)
{
    const auto id = track["id"].toString();
    if (! project["patchConnections"].isArray()) set (project, "patchConnections", juce::Array<var>());
    auto* cables = project["patchConnections"].getArray();
    for (int i = cables->size(); --i >= 0;)
        if (cables->getReference (i)["from"].toString() == id && cables->getReference (i)["to"].toString().endsWith ("@input")) cables->remove (i);
    if (to.isNotEmpty())
    {
        auto* c = new juce::DynamicObject();
        c->setProperty ("from", id);
        c->setProperty ("to", to + "@input");
        cables->add (var (c));
    }
    set (track, "patchMain", to.isEmpty());
}

void Session::setOutput (int index, int to)
{
    if (isRecording() || ! juce::isPositiveAndBelow (index, tracks.size()) || ! canFeed (index, to) || output (index) == to) return;
    checkpoint();
    route (song.project, tracks[index]->json, to >= 0 ? tracks[to]->json["id"].toString() : String());
    applyRouting();
    dirty = true;
    changed();
}

Session::MixRoute Session::mixRoute (int row) const
{
    MixRoute r;
    const auto& json = tracks[row]->json;
    for (int b : { 0, 1 })
    {
        if (json["preSends"].size() > b) r.pre[b] = (bool) json["preSends"][b];
        if (json["sends"].size() > b) r.send[b] = juce::jlimit (0.0, 1.0, (double) json["sends"][b]);
        if (song.project["returns"].size() <= b) continue;
        const auto bus = song.project["returns"][b];
        r.level[b] = juce::jlimit (0.0, 1.2, SongFile::number (bus, "volume", 0.8));
        const auto type = bus["type"].toString();
        if (type == "delay" || type == "chorus" || type == "reverb" || type == "studio-reverb") r.type[b] = type;
    }
    r.source = trigger (row);
    r.threshold = juce::jlimit (-40.0, 0.0, SongFile::number (json["studioDuck"], "threshold", -24));
    r.ratio = juce::jlimit (1.0, 20.0, SongFile::number (json["studioDuck"], "ratio", 4));
    return r;
}

void Session::setMixRoute (int row, const MixRoute& r, bool saveStep)
{
    // Return faders belong to the master. Leave individual channel settings intact.
    const bool shared = row == masterIndex;
    if (isRecording() || (! shared && (! juce::isPositiveAndBelow (row, tracks.size()) || (r.source >= 0 && ! canTrigger (r.source, row))))) return;
    if (saveStep) checkpoint();
    auto& json = at (row).json;
    if (! shared) set (json, "preSends", juce::Array<var> { r.pre[0], r.pre[1] });
    if (! shared) set (json, "sends", juce::Array<var> { r.send[0], r.send[1] });
    juce::Array<var> list;
    for (int b : { 0, 1 })
    {
        var bus = song.project["returns"].size() > b ? song.project["returns"][b].clone() : var();
        if (! bus.isObject()) bus = var (new juce::DynamicObject());
        set (bus, "id", b ? "B" : "A");
        if (bus["type"].toString() != r.type[b])
        {
            set (bus, "params", var (new juce::DynamicObject()));
            set (bus, "name", r.type[b] == "delay" ? "Echo" : r.type[b] == "chorus" ? "Chorus" : "Reverb");
        }
        set (bus, "type", r.type[b]);
        set (bus, "volume", r.level[b]);
        list.add (bus);
    }
    set (song.project, "returns", list);
    if (shared) { applyAux(); dirty = true; changed(); return; }
    if (r.source < 0) json.getDynamicObject()->removeProperty ("studioDuck");
    else
    {
        var duck (new juce::DynamicObject());
        set (duck, "source", tracks[r.source]->json["id"]);
        set (duck, "threshold", r.threshold);
        set (duck, "ratio", r.ratio);
        set (json, "studioDuck", duck);
    }
    applyAux();
    dirty = true;
    changed();
}

void Session::groupChannels (const juce::Array<int>& rows)
{
    if (isRecording() || rows.isEmpty()) return;
    for (int row : rows) if (! juce::isPositiveAndBelow (row, tracks.size())) return;
    const int bus = addBus(); // one checkpoint for the bus and all its connections
    for (int row : rows) route (song.project, tracks[row]->json, tracks[bus]->json["id"].toString());
    applyRouting();
    changed();
}

void Session::applyAux()
{
    bool rebuild = false;
    const auto make = [this] (const char* name) { return edit->getPluginCache().createNewPlugin (name, {}); };
    bool active[2] {};
    for (int i = 0; i < tracks.size(); ++i)
    {
        auto& t = *tracks[i];
        const auto r = mixRoute (i);
        auto& plugins = t.track->pluginList;
        for (int b : { 0, 1 })
        {
            auto& send = t.sends[b];
            if (r.send[b] <= 0)
            {
                if (send) { send->removeFromParent(); send = nullptr; rebuild = true; }
                continue;
            }
            active[b] = true;
            const int fader = plugins.indexOf (t.track->getVolumePlugin());
            if (send && (plugins.indexOf (send.get()) < fader) != r.pre[b])
            {
                send->removeFromParent();
                send = nullptr;
                rebuild = true;
            }
            if (! send)
            {
                send = make (te::AuxSendPlugin::xmlTypeName);
                if (! send) continue;
                static_cast<te::AuxSendPlugin*> (send.get())->busNumber = b;
                plugins.insertPlugin (send, r.pre[b] ? plugins.indexOf (t.track->getVolumePlugin()) : -1, nullptr);
                rebuild = true;
            }
            static_cast<te::AuxSendPlugin*> (send.get())->setGainDb (juce::Decibels::gainToDecibels ((float) r.send[b]));
        }
        const bool keyed = r.source >= 0 && canTrigger (r.source, i);
        if (! keyed)
        {
            if (t.ducker) { t.ducker->removeFromParent(); t.ducker = nullptr; rebuild = true; }
            continue;
        }
        if (! t.ducker)
        {
            t.ducker = make (te::CompressorPlugin::xmlTypeName);
            if (! t.ducker) continue;
            plugins.insertPlugin (t.ducker, plugins.indexOf (t.track->getVolumePlugin()), nullptr);
            t.ducker->guessSidechainRouting();
            rebuild = true;
        }
        auto& comp = *static_cast<te::CompressorPlugin*> (t.ducker.get());
        const auto key = tracks[r.source]->track->itemID;
        if (comp.getSidechainSourceID() != key) { comp.setSidechainSourceID (key); rebuild = true; }
        comp.useSidechainTrigger = true;
        comp.setThreshold (juce::Decibels::decibelsToGain ((float) r.threshold));
        comp.setRatio (1.0f / (float) r.ratio);
    }
    for (int b : { 0, 1 })
    {
        auto& bus = returns[b];
        if (! active[b])
        {
            if (bus.track) { edit->deleteTrack (bus.track.get()); bus = {}; rebuild = true; }
            continue;
        }
        const auto r = mixRoute (0);
        if (! bus.track)
        {
            bus.track = edit->insertNewAudioTrack (te::TrackInsertPoint (nullptr, te::getAllTracks (*edit).getLast()), nullptr);
            bus.track->setName (b ? "Return B" : "Return A");
            auto receiver = make (te::AuxReturnPlugin::xmlTypeName);
            if (! receiver) continue;
            static_cast<te::AuxReturnPlugin*> (receiver.get())->busNumber = b;
            bus.track->pluginList.insertPlugin (receiver, 0, nullptr);
        }
        if (bus.type != r.type[b])
        {
            if (bus.effect) bus.effect->removeFromParent();
            bus.type = r.type[b];
            bus.effect = make (bus.type == "delay" ? te::DelayPlugin::xmlTypeName : bus.type == "chorus" ? te::ChorusPlugin::xmlTypeName : te::ReverbPlugin::xmlTypeName);
            if (auto* delay = dynamic_cast<te::DelayPlugin*> (bus.effect.get()))
            {
                delay->lengthMs = 300;
                delay->mixProportion->setParameter (1.0f, juce::sendNotification);
                delay->feedbackDb->setParameter (-10.0f, juce::sendNotification);
            }
            if (auto* chorus = dynamic_cast<te::ChorusPlugin*> (bus.effect.get())) chorus->mixProportion = 1.0f;
            if (auto* verb = dynamic_cast<te::ReverbPlugin*> (bus.effect.get()))
            {
                verb->setDry (0); verb->setWet (0.34f);
                verb->setRoomSize (bus.type == "studio-reverb" ? 0.38f : 0.76f);
            }
            if (bus.effect) bus.track->pluginList.insertPlugin (bus.effect, 1, nullptr);
            rebuild = true;
        }
        if (auto* fader = bus.track->getVolumePlugin()) fader->setVolumeDb (juce::Decibels::gainToDecibels ((float) r.level[b]));
    }
    if (rebuild) edit->restartPlayback();
}

void Session::applyRouting()
{
    for (int i=0; i<tracks.size(); ++i) syncLanes (i);
    applyAux();
    juce::Array<Track*> toMove;
    const auto goesTo = [&] (int i) -> te::AudioTrack* { const int to = output (i); return to >= 0 ? tracks[to]->track.get() : nullptr; };
    for (int i = 0; i < tracks.size(); ++i)
        if (auto& out = tracks[i]->track->getOutput(); out.getDestinationTrack() != goesTo (i))
        {
            out.setOutputToDefaultDevice (false);       // all of them first, or two channels changing places look like a loop
            toMove.add (tracks[i]);
        }
    if (toMove.isEmpty()) return;
    for (auto* t : toMove) if (auto* to = goesTo (tracks.indexOf (t))) t->track->getOutput().setOutputToTrack (to);
    edit->restartPlayback();
}

int Session::addBus()
{
    if (isRecording()) return -1;
    checkpoint();
    int number = 1;
    for (auto* t : tracks) number += t->json["name"].toString().startsWith ("Bus ");
    auto json = song.addTrack (false, "Bus " + String (number));
    set (json, "volume", 1.0);
    addTrack (json);
    dirty = true;
    refreshNotes();
    changed();
    return tracks.size() - 1;
}

//==============================================================================
/** Tempo and time signature into the engine. */
void Session::applyTime()
{
    syncClick();
    edit->tempoSequence.getTempo (0)->setBpm (60.0 / song.secondsPerBeat());
    // The engine's beats stay quarter notes, so 6/8 is given to it as 3/4: the same bar.
    const double quarters = barLength();
    edit->tempoSequence.getTimeSig (0)->setStringTimeSig (String (quarters == std::floor (quarters) ? (int) quarters : 4) + "/4");
}

void Session::setTempo (double bpm)
{
    bpm = juce::jlimit (40.0, 240.0, bpm);
    if (isRecording() || bpm == SongFile::number (song.project, "bpm", 100)) return;
    checkpoint();
    const double beat = position() / song.secondsPerBeat();
    set (song.project, "bpm", bpm);
    applyTime();
    for (auto* t : tracks) addClips (*t);
    for (int i=0; i<tracks.size(); ++i) syncLanes (i);
    applyLoop();
    setPosition (beat * song.secondsPerBeat());
    dirty = true;
    changed();
}

void Session::setSig (int beats, int unit)
{
    if (isRecording() || (beats == beatsInBar() && unit == beatUnit())) return;
    checkpoint();
    set (song.project, "sig", juce::Array<var> { beats, unit });
    applyTime();
    dirty = true;
    changed();
}

void Session::setKey (int root, const String& scale, bool snap)
{
    checkpoint();
    auto* k = new juce::DynamicObject();
    k->setProperty ("root", juce::jlimit (0, 11, root));
    k->setProperty ("scale", scale);
    k->setProperty ("snap", snap);
    set (song.project, "key", var (k));
    dirty = true;
    changed();
}

//==============================================================================
void Session::followTakes()
{
    if (! isRecording()) { for (auto* t : tracks) t->live = {}; return; }

    for (auto* instance : edit->getAllInputDevices())
        for (auto id : instance->getTargets())
            for (auto* t : tracks)
            {
                if (t->track->itemID != id || ! instance->isRecording (id)) continue;
                auto& live = t->live;
                if (! std::exchange (live.on, true)) live.start = juce::jmax (0.0, instance->getPunchInTime (id).inSeconds());

                if (auto fifo = instance->getRecordingNotes (id))
                {
                    live.midi = true;
                    for (juce::MidiMessage m; fifo->pop (m);)
                    {
                        const double when = juce::jmax (live.start, m.getTimeStamp());
                        for (auto& n : live.notes) if (n.held && n.pitch == m.getNoteNumber() && m.isNoteOnOrOff()) { n.held = false; n.end = when; }
                        if (m.isNoteOn()) live.notes.push_back ({ m.getNoteNumber(), when, when, m.getFloatVelocity(), true });
                        if (m.isAllNotesOff()) for (auto& n : live.notes) if (std::exchange (n.held, false)) n.end = when;
                    }
                }
                else if (const auto file = instance->getRecordingFile (id); file != File() && (live.wave == nullptr || live.wave->file != file))
                    live.wave = engine.getRecordingThumbnailManager().getThumbnailFor (file);
            }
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

            auto* synth = dynamic_cast<te::ExternalPlugin*> (t.standIn.get());
            if (synth && synth->getAudioPluginInstance())
            {
                t.track->pluginList.insertPlugin (t.standIn, 0, nullptr);
                return;
            }
        }
    }
    t.standIn = edit->getPluginCache().createNewPlugin (SampleInstrument::create());
    if (auto* synth = dynamic_cast<SampleInstrument*> (t.standIn.get()))
    {
        synth->loadFallback (t.json["instrument"] == "drums");
        t.track->pluginList.insertPlugin (t.standIn, 0, nullptr);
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
            matchRate (*clip);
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

            midiCurves::render (c, beats, [&] (double beat, int cc, int value)
            {
                const int type = cc == -1 ? te::MidiControllerEvent::pitchWheelType :
                                 cc == -2 ? te::MidiControllerEvent::channelPressureType : cc;
                sequence.addControllerEvent (BeatPosition::fromBeats (beat), type, cc == -1 ? value : value << 7, nullptr);
            });
            const auto instrument = drums ? String ("drums") : t.json["instrument"].toString();
            for (auto& e : performance38::play (c, instrument, spb, beats))
            {
                if (e.at < 0 || e.at >= beats) continue;
                sequence.addNote (e.pitch, BeatPosition::fromBeats (e.at),
                                  BeatDuration::fromBeats (std::min (beats-e.at, std::max (0.01,e.length))),
                                  juce::jlimit (1,127,juce::roundToInt (e.velocity*127)), 0, nullptr);
            }

            clip->setMuted ((bool) c["muted"]);
        }
    }
}

void Session::refreshNotes()
{
    notes.clear();
    if (gapNote.isNotEmpty()) notes.add (gapNote);
    juce::StringArray standIns, fallbackSounds, effects;

    for (auto* t : tracks)
    {
        const auto name = t->json["name"].toString();

        if (t->isInstrument() && t->plugin == nullptr)
            (dynamic_cast<SampleInstrument*> (t->standIn.get()) ? fallbackSounds : standIns).add (name);

        bool processed = false;
        if (auto* list = t->json["effects"].getArray())
        {
            juce::StringArray heard;            // the first of each of the app's own units
            for (auto& e : *list)
            {
                if (const auto type = e["type"].toString(); InsertUnit::plays (type) && heard.addIfNotAlreadyThere (type)) continue;
                processed |= ! (bool) e["bypass"];
            }
        }


        if (processed) effects.add (name);


    }

    missing = problems;
    if (! fallbackSounds.isEmpty()) missing.add ("Mac sounds unavailable for: " + fallbackSounds.joinIntoString (", "));
    if (! fallbackSounds.isEmpty()) notes.add ("Mac sounds unavailable. Using basic Studio keys or drums for: " + fallbackSounds.joinIntoString (", "));
    if (! standIns.isEmpty())   notes.add ("Using the Mac's built-in sounds for: " + standIns.joinIntoString (", ") + ". Website instruments aren't in this app yet.");
    if (! effects.isEmpty())    notes.add ("Website effects are kept in the song but not heard here: " + effects.joinIntoString (", ") + ".");
    notes.addArray (problems);
    if (auto* cables = song.project["patchConnections"].getArray())
        for (auto& c : *cables)
            if (const int from = trackWithId (c["from"].toString()); from < 0 || output (from) < 0 || c["to"].toString() != tracks[output (from)]->json["id"].toString() + "@input")
            {
                notes.add ("Some of the website's patch cables are kept in the song but not heard here. Only a channel plugged into one other channel is.");
                break;
            }
}

//==============================================================================
void Session::play()
{
    if (! isPlaying()) clearProbes();
    if (const auto l = loop(); l.on && position() >= l.end * song.secondsPerBeat() - 0.01) setPosition (l.start * song.secondsPerBeat());
    edit->getTransport().play (false);
    followPass(position()/song.secondsPerBeat());
    changed();
}
void Session::stop()
{
    if (isPlaying() && pass.active()) followPass(position()/song.secondsPerBeat());
    finishPass();
    const bool wasRecording = isRecording();
    edit->getTransport().stop (false, false);
    if (wasRecording) finishTakeSetup();
    if (wasRecording) setKeysTrack (keysTrack);     // recording borrowed the keys
    if (wasRecording) { lookOften (true); lookForKeyboards(); }
    if (wasRecording) for (auto* t : tracks) applyMix (*t);     // units put in during the take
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
    if (pass.active()) finishPass();
    if (! isRecording())
        edit->getTransport().setPosition ({});
}

void Session::setPosition (double seconds)
{
    if (pass.active()) finishPass();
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

juce::Array<Session::Input> Session::channelInputs (int index) const
{
    juce::Array<Input> list;
    if (juce::isPositiveAndBelow (index, tracks.size()) && ! tracks[index]->isInstrument())
        for (int i = 0; i < tracks.size(); ++i)
            if (canFeed (i, index)) list.add ({ -1, true, "Channel: " + tracks[i]->json["name"].toString(), tracks[i]->json["id"].toString() });
    return list;
}

te::WaveInputDevice* Session::findInput (const Input& input)
{
    if (input.from.isNotEmpty())
    {
        const int i = trackWithId (input.from);
        if (i < 0) return nullptr;
        auto& d = tracks[i]->track->getWaveInputDevice();
        d.setEnabled (true);                                                    // off again by itself when nothing records from it
        edit->getTransport().ensureContextAllocated();
        edit->getEditInputDevices().getInstanceStateForInputDevice (d);
        return &d;
    }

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
    if (input.from.isNotEmpty()) return;            // a channel has its own meter
    watched = findInput (input);

    if (watched != nullptr)
    {
        if(!heardInputs.contains(watched->getDeviceID())) watched->setMonitorMode (te::InputDevice::MonitorMode::off);     // no surprise feedback through speakers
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
    if(hearingArmed() && !recording)
    {
        // Keyboard selection must leave the monitored wave targets alone.
        for(auto* instance:edit->getAllInputDevices())
            if(&instance->getInputDevice()==&device)
                for(auto id:instance->getTargets()) {
                    instance->setRecordingEnabled(id,false);
                    juce::ignoreUnused(instance->removeTarget(id,nullptr));
                }
    }
    else { stopHearing(); disconnectInputs(); }
    return addTarget (device, target, recording);
}

//==============================================================================
/** Finding a keyboard makes the engine connect every one again, which would end a take of notes. So it waits until the take is over. */
void Session::lookForKeyboards()    { if (! isRecording()) engine.getDeviceManager().rescanMidiDeviceList(); }
void Session::lookOften (bool on)   { engine.getDeviceManager().setMidiDeviceScanIntervalSeconds (on ? 4 : 0); }

bool Session::turnKeyboardsOn()
{
    if (edit != nullptr && isRecording()) return false;
    bool turned = false;
    for (auto& d : engine.getDeviceManager().getMidiInDevices())
    {
        const bool wanted = ! (dynamic_cast<te::PhysicalMidiInputDevice*> (d.get()) != nullptr && (keyboardsOff.contains (d->getName()) || isXTouchOne(d->getName())));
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
        if (dynamic_cast<te::PhysicalMidiInputDevice*> (d.get()) != nullptr && !isXTouchOne(d->getName()))
            watches.add (new Watch (*this, d));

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

void Session::stageCC(int number,int value)
{
    if(keysTrack<0 || edit->isRendering())return;
    if(auto* device=keys())
        device->handleIncomingMidiMessage(nullptr,juce::MidiMessage::controllerEvent(1,number,value).withTimeStamp(juce::Time::getMillisecondCounterHiRes()*.001));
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
    finishPass();
    if (isRecording()) return Result::fail ("Already recording.");
    if (! juce::isPositiveAndBelow (index, tracks.size()) || ! tracks[index]->isInstrument()) return Result::fail ("Choose an instrument track first.");
    if (isPlaying()) stop();

    setKeysTrack (index);
    auto* device = keys();
    if (device == nullptr || connect (*device, *tracks[index], true) == nullptr) return Result::fail ("The keyboard couldn't be connected to the track.");

    return startRecording (false);
}

void Session::setArmed (int index, bool on)
{
    if (isRecording()) return;
    stopHearing();
    if (on && tracks[index]->isInstrument())
        for (auto* t : tracks) if (t->isInstrument()) set (t->json, "armed", false);

    set (tracks[index]->json, "armed", on);

    if (auto& t = *tracks[index]; on && ! t.isInstrument() && ! t.input.chosen())      // the next input nobody is using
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
    stopHearing();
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

void Session::finishTakeSetup()
{
    { const juce::ScopedLock lock(engine.getDeviceManager().deviceManager.getAudioCallbackLock());
      monitorOut->click.counting=monitorOut->click.taking=false; }
    edit->recordingPunchInOut = false;
    edit->setCountInMode (te::Edit::CountIn::none);
    if (! monitoredInputs.isEmpty())
        for (auto* device : engine.getDeviceManager().getWaveInputDevices())
            if (monitoredInputs.contains (device->getDeviceID()))
                device->setMonitorMode (te::InputDevice::MonitorMode::off);
    monitoredInputs.clear();
    applyLoop();
}

Result Session::startRecording (bool sound)
{
    const auto region = loop();
    if (punchLoop && (! region.on || region.end <= region.start))
        return Result::fail ("Select a range and turn Loop on before punch recording.");
    gapNote = {};
    dropouts = 0;
    refreshNotes();
    checkpoint();
    autosave();                                 // the last quiet moment to ask the plugins how they are set
    for (auto* t : tracks) t->live = {};
    if (punchLoop) setPosition (region.start * song.secondsPerBeat());
    edit->recordingPunchInOut = punchLoop;
    using Count = te::Edit::CountIn;
    edit->setCountInMode (countBars == 2 ? Count::twoBar : countBars == 1 ? Count::oneBar : Count::none);
    if (sound && (monitorTake || hearNextTake))
        for (auto* instance : edit->getAllInputDevices())
            if (auto* wave = dynamic_cast<te::WaveInputDevice*> (&instance->getInputDevice()))
                for (auto* device : engine.getDeviceManager().getWaveInputDevices())
                    if (device == wave && ! instance->getTargets().isEmpty())
                        monitoredInputs.addIfNotAlreadyThere (wave->getDeviceID());
    for (auto* device : engine.getDeviceManager().getWaveInputDevices())
        if (monitoredInputs.contains (device->getDeviceID()))
            device->setMonitorMode (te::InputDevice::MonitorMode::automatic);
    edit->getTransport().looping = false;       // a take runs straight on; the loop comes back when it stops
    // Arming an input reaches the engine a moment later, and if that moment falls inside the take it ends it: a note played
    // straight away was the whole recording. Fresh connections have the arming in them and nothing left to come.
    edit->getTransport().freePlaybackContext();
    edit->getTransport().ensureContextAllocated();
    lookOften (false);
    { const juce::ScopedLock lock(engine.getDeviceManager().deviceManager.getAudioCallbackLock());
      auto& click=monitorOut->click;
      click.start=position(); click.counting=countBars>0; click.taking=true; }
    edit->getTransport().record (false);
    if (! isRecording()) { finishTakeSetup(); lookOften (true); }
    watchingTake = sound && isRecording();
    if (auto* device = engine.getDeviceManager().deviceManager.getCurrentAudioDevice()) dropoutsSeen = device->getXRunCount();
    nextAutosave = 0;
    changed();
    return isRecording() ? Result::ok() : Result::fail (studioUI->lastWarning.isNotEmpty() ? studioUI->lastWarning : String ("Recording couldn't start."));
}

Result Session::recordArmed()
{
    finishPass();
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
        if (! t->input.chosen()) return Result::fail ("Choose an input for " + name + " first.");
        if (t->input.from.isNotEmpty())
        {
            if (const int from = trackWithId (t->input.from); from < 0 || ! canFeed (from, tracks.indexOf (t))) return Result::fail (name + " can't record " + (from < 0 ? "a channel that is gone." : "a channel it feeds itself. Choose another input."));
            audio.add (t);
            continue;
        }
        for (int c = t->input.channel; c <= t->input.channel + (t->input.stereo ? 1 : 0); ++c)
        {
            if (used.count (c) > 0) return Result::fail (used[c] + " and " + name + " both use input " + String (c + 1) + ". Give one of them a different input.");
            used[c] = name;
        }
        audio.add (t);
    }

    const bool carryMonitor=hearingArmed();
    stopHearing();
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

    const juce::ScopedValueSetter<bool> carry(hearNextTake,carryMonitor);
    return startRecording (! audio.isEmpty());
}

//==============================================================================
void Session::removeTrack (int index)
{
    if (isRecording() || ! juce::isPositiveAndBelow (index, tracks.size())) return;
    stopHearing();
    checkpoint (true);
    setKeysTrack (-1);

    auto& t = *tracks[index];
    studioUI->release (nullptr);
    if (t.plugin != nullptr) t.plugin->windowState->closeWindowExplicitly();
    for (auto& i : t.inserts) i.plugin->windowState->closeWindowExplicitly();
    te::Track::Ptr gone = t.track.get();
    const auto id = t.json["id"].toString();
    for (auto* other : tracks)                      // what fed it goes to the master instead
    {
        if (output (tracks.indexOf (other)) == index) route (song.project, other->json, {});
        if (other->json["studioDuck"]["source"].toString() == id) other->json.getDynamicObject()->removeProperty ("studioDuck");
        if (other->input.from == id) other->input = {};
    }
    if (auto* cables = song.project["patchConnections"].getArray())
        for (int i = cables->size(); --i >= 0;)
            if (const auto a = cables->getReference (i)["from"].toString(), b = cables->getReference (i)["to"].toString(); a == id || a.startsWith (id + "@") || b.startsWith (id + "@")) cables->remove (i);
    tracks.remove (index);
    song.tracks()->remove (index);
    edit->deleteTrack (gone.get());
    applyRouting();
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

void Session::sceneLevel(int row,bool pan,double value)
{
    auto& t=at(row);
    set(t.json,pan?"pan":"volume",value);
    if(auto* f=t.track->getVolumePlugin()){
        if(pan)f->setPan(float(value));
        else f->setVolumeDb(juce::Decibels::gainToDecibels(float(value)));
    }
    dirty=true;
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
static constexpr const char* snapshotKeys[] { "masterPluginChain", "patchConnections", "bpm", "sig", "key", "returns", "markers", "studioOversampling", "scoreMeters" };

String Session::snapshot() const
{
    auto* o = new juce::DynamicObject();
    o->setProperty ("tracks", song.project["tracks"]);
    o->setProperty ("masterVolume", masterVolume());
    for (auto* key : snapshotKeys) o->setProperty (key, song.project[key]);
    return juce::JSON::toString (var (o), true);
}

// Keep the previous 100-step minimum. Small edits can go much further.
// Check in batches so normal knob gestures need no history scan.
static void trimHistory (juce::StringArray& steps)
{
    if (steps.size() <= 100 || steps.size() % 32 != 0) return;
    size_t bytes = 0;
    for (int i = steps.size(); --i >= 0;)
    {
        bytes += steps[i].getNumBytesAsUTF8();
        if (bytes > 64 * 1024 * 1024 && steps.size() - i > 100)
        {
            steps.removeRange (0, i + 1);
            break;
        }
    }
}

void Session::checkpoint (bool withPlugins)
{
    if (withPlugins) storePlugins();
    past.add (snapshot());
    trimHistory (past);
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
    if (has (index))
        for (auto& d : devices (index))
            if (d.id == id && d.plugin != nullptr && juce::isPositiveAndBelow (parameter, d.plugin->getNumAutomatableParameters())) return d.plugin->getAutomatableParameter (parameter);
    return {};
}

static String patchStep (const String& id, const var& values)
{
    var step (new juce::DynamicObject());
    step.getDynamicObject()->setProperty ("patchDevice", id);
    step.getDynamicObject()->setProperty ("patchValues", values);
    return juce::JSON::toString (step, true);
}

void Session::holdPatch (int index, const String& id, const juce::Array<int>& parameters)
{
    var values (new juce::DynamicObject());
    for (int i : parameters)
        if (auto p = control (index, id, i))
            values.getDynamicObject()->setProperty (p->paramID, double(p->getCurrentNormalisedValue()));
    if (values.getDynamicObject()->getProperties().size()==0) return;
    past.add (patchStep (id, values));
    trimHistory (past);
    future.clear();
}

void Session::holdControl (int index, const String& id, int parameter)
{
    if (auto p = control (index, id, parameter))
    {
        past.add (controlStep (id, *p));
        trimHistory (past);
        future.clear();
    }
}

void Session::turnControl (int index, const String& id, int parameter, float amount)
{
    if (auto p = control (index, id, parameter)) { p->setNormalisedParameter (juce::jlimit (0.0f, 1.0f, amount), juce::sendNotificationSync); dirty = true; }
}

/** Undo: the wanted order and on/off of the same plugins, whose own settings stay as they are now. */
bool Session::adoptChain (Track& t, const var& next)
{
    auto* chain = t.json["pluginChain"].getArray();
    if (chain == nullptr || ! next["pluginChain"].isArray()) return false;

    bool moved = false;
    juce::Array<var> ordered;
    for (auto& was : *next["pluginChain"].getArray())
    {
        const int at = entryIndex (*chain, was["id"].toString());
        const auto entry = chain->getReference (at);
        moved |= at != ordered.size();
        ordered.add (entry);
        if (entry["state"]["host"] != hostMark) continue;
        set (entry["state"], "bypass", was["state"]["bypass"]);
        if (was["state"].hasProperty ("place")) set (entry["state"], "place", was["state"]["place"]);
        else entry["state"].getDynamicObject()->removeProperty ("place");
        if (t.plugin != nullptr && t.soundId == entry["id"].toString()) t.plugin->setEnabled (! (bool) was["state"]["bypass"]);
        for (auto& insert : t.inserts) if (insert.id == entry["id"].toString()) insert.plugin->setEnabled (! (bool) was["state"]["bypass"]);
    }
    set (next, "pluginChain", ordered);
    return moved;
}

bool Session::travel (juce::StringArray& from, juce::StringArray& to)
{
    if (isRecording() || edit->isRendering()) return false;

    finishPass();
    const auto here = snapshot();
    while (! from.isEmpty() && from[from.size() - 1] == here) from.remove (from.size() - 1);      // a drag that changed nothing
    if (from.isEmpty()) return false;

    const auto there = juce::JSON::parse (from[from.size() - 1]);
    from.remove (from.size() - 1);

    if (auto* values = there["patchValues"].getDynamicObject())
    {
        for (auto* t : allTracks())
            for (auto& d : devices (indexOf (t)))
                if (d.plugin != nullptr && d.id == there["patchDevice"].toString())
                {
                    var previous (new juce::DynamicObject());
                    for (const auto& entry : values->getProperties())
                        if (auto p = d.plugin->getAutomatableParameterByID (entry.name.toString()))
                        {
                            previous.getDynamicObject()->setProperty (entry.name, double(p->getCurrentNormalisedValue()));
                            p->setNormalisedParameter (float(double(entry.value)), juce::sendNotificationSync);
                        }
                    to.add (patchStep (d.id, previous));
                    dirty = true;
                    changed();
                    return true;
                }
        return travel (from, to);
    }
    if (const auto turned = there["control"]; turned.isObject())        // one knob: put it back and leave everything else alone
    {
        for (auto* t : allTracks())
            for (auto& d : devices (indexOf (t)))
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
    const auto chainShape = [&] (const var& chain) { auto* o = new juce::DynamicObject(); o->setProperty ("pluginChain", chain); return shape (juce::Array<var> { var (o) }); };
    const bool qualityChanged = there["studioOversampling"] != song.project["studioOversampling"];
    const bool newTime = there["bpm"] != song.project["bpm"] || juce::JSON::toString (there["sig"]) != juce::JSON::toString (song.project["sig"]);
    const auto bringBack = [&]
    {
        for (auto* key : snapshotKeys)
            if (key != snapshotKeys[0])
            {
                if (there[key].isVoid()) song.project.getDynamicObject()->removeProperty (key);
                else set (song.project, key, there[key]);
            }
    };

    if (isPlaying())
    {
        bool stopForQuality = qualityChanged;
        for (int i = 0; i < juce::jmin (tracks.size(), list.size()); ++i)
            for (auto id : InsertUnit::types)
                if (pinnedQuality (tracks[i]->json, id) != pinnedQuality (list[i], id)) stopForQuality = true;
        if (stopForQuality) stop();
    }
    // Only the order of the tracks: put them back in place first, and their plugins needn't be opened again.
    if (list.size() == tracks.size())
    {
        bool all = true;
        for (auto& t : *list.getArray()) all = all && trackWithId (t["id"].toString()) >= 0;
        if (all) for (int i = 0; i < list.size(); ++i) if (const int at = trackWithId (list[i]["id"].toString()); at != i) reorder (at, i);
    }
    if (shape (list) == shape (song.project["tracks"]) && chainShape (there["masterPluginChain"]) == chainShape (song.project["masterPluginChain"]))
    {
        const double beat = position() / song.secondsPerBeat();
        bringBack();
        if (newTime) applyTime();
        const var wanted (new juce::DynamicObject());
        set (wanted, "pluginChain", there["masterPluginChain"].isArray() ? there["masterPluginChain"] : var (juce::Array<var>()));
        const bool masterMoved = adoptChain (masterTrack, wanted);
        bool again = masterMoved || newTime;
        set (masterTrack.json, "pluginChain", wanted["pluginChain"]);
        set (song.project, "masterPluginChain", masterTrack.json["pluginChain"]);
        if (masterMoved || qualityChanged) orderInserts (masterTrack);
        for (int i = 0; i < tracks.size(); ++i)
        {
            auto& t = *tracks[i];
            auto next = (*list.getArray())[i];
            const bool newClips = juce::JSON::toString (next["clips"]) != juce::JSON::toString (t.json["clips"]);
            const bool moved = adoptChain (t, next);
            set (next, "armed", t.json["armed"]);
            t.json = next;
            t.track->setName (next["name"].toString());
            applyMix (t);
            if (newClips || newTime) addClips (t);
            if (moved || qualityChanged || qualityMismatch (t)) { orderInserts (t); again = true; }
        }
        set (song.project, "tracks", list);
        applyRouting();
        if (again) edit->restartPlayback();
        if (newTime) { applyLoop(); setPosition (beat * song.secondsPerBeat()); }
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
        set (song.project, "masterPluginChain", there["masterPluginChain"].isArray() ? there["masterPluginChain"] : var (juce::Array<var>()));
        bringBack();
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
    midiCurves::trim (c, moved);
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

int Session::trimTo (int index, const juce::StringArray& ids, double beat, bool start)
{
    if (isRecording()) return 0;
    juce::Array<var> hit;
    for (auto& id : ids)
        if (const auto c = clip (index, id); c.isObject())
            if (const double a = SongFile::number (c, "start", 0); beat >= a + 1.0 / 32 && beat <= a + clipLength (c) - 1.0 / 32) hit.add (c);
    if (hit.isEmpty()) return 0;
    checkpoint();
    for (auto& c : hit)
    {
        const double a = SongFile::number (c, "start", 0), b = a + clipLength (c);
        setEdges (c, start ? beat : a, start ? b : beat, song.secondsPerBeat());
    }
    clipsChanged (index);
    return hit.size();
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

bool Session::setControllers (int index, const String& id, const var& data)
{
    const auto c = clip (index, id);
    if (! c["notes"].isArray() || isRecording() || isExporting()) return false;
    if (juce::JSON::toString (c["studioControllers"], true) == juce::JSON::toString (data, true)) return true;
    checkpoint();
    set (c, "studioControllers", data);
    clipsChanged (index);
    return true;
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

bool Session::setScore (int index, const String& id, const juce::Array<var>& list, const var& score, double length)
{
    const auto c = clip (index, id);
    if (! c["notes"].isArray() || isRecording()) return false;
    checkpoint();
    set (c, "notes", list);
    set (c, "score", score);
    if (length > clipLength (c)) set (c, "length", length);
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

juce::StringArray Session::pasteClips (int index, const juce::Array<var>& sources, double start)
{
    if (sources.isEmpty() || isRecording() || ! juce::isPositiveAndBelow (index, tracks.size())) return {};
    double first = 1.0e12;
    for (auto& c : sources)
    {
        if (! c.isObject() || (c["type"] == "audio") == tracks[index]->isInstrument()) return {};
        first = juce::jmin (first, SongFile::number (c, "start", 0));
    }
    checkpoint();
    juce::StringArray ids;
    for (auto& source : sources)
    {
        const auto c = copyOf (source);
        set (c, "start", juce::jmax (0.0, start) + SongFile::number (source, "start", 0) - first);
        tracks[index]->json["clips"].getArray()->add (c);
        ids.add (c["id"].toString());
    }
    clipsChanged (index);
    return ids;
}

/** Changes ids wherever a track mentions them, such as a lane that names its plugin. Names and recordings keep theirs. */
static void renameIds (const var& v, const std::map<String, String>& ids)
{
    if (auto* list = v.getArray()) { for (auto& i : *list) renameIds (i, ids); return; }
    auto* o = v.getDynamicObject();
    if (o == nullptr) return;
    const auto all = o->getProperties();
    for (int i = 0; i < all.size(); ++i)
    {
        const auto key = all.getName (i);
        const auto& value = all.getValueAt (i);
        if (! value.isString()) { renameIds (value, ids); continue; }
        if (key.toString() == "name" || key.toString() == "bufferId") continue;
        if (const auto found = ids.find (value.toString()); found != ids.end()) o->setProperty (key, found->second);
    }
}

void Session::reorder (int from, int to)
{
    auto* keysOn = juce::isPositiveAndBelow (keysTrack, tracks.size()) ? tracks[keysTrack] : nullptr;
    tracks.move (from, to);
    song.tracks()->move (from, to);
    keysTrack = keysOn != nullptr ? tracks.indexOf (keysOn) : -1;
}

bool Session::moveTrack (int from, int to)
{
    if (isRecording() || edit->isRendering() || from == to || ! juce::isPositiveAndBelow (from, tracks.size()) || ! juce::isPositiveAndBelow (to, tracks.size())) return false;
    checkpoint (true);
    reorder (from, to);
    dirty = true;
    refreshNotes();
    changed();
    return true;
}

int Session::duplicateTrack (int index)
{
    if (isRecording() || edit->isRendering() || ! juce::isPositiveAndBelow (index, tracks.size())) return -1;
    checkpoint (true);                  // the plugins' settings as they are now go into the song, and so into the copy

    const auto json = juce::JSON::parse (juce::JSON::toString (tracks[index]->json));
    const auto was = json["id"].toString();
    std::map<String, String> ids { { was, SongFile::newId() } };
    for (auto* key : { "clips", "pluginChain", "effects" })
        if (auto* list = json[key].getArray())
            for (auto& i : *list) if (const auto id = i["id"].toString(); id.isNotEmpty()) ids[id] = SongFile::newId();
    renameIds (json, ids);
    set (json, "name", (json["name"].toString().substring (0, 35) + " copy"));
    set (json, "armed", false);

    if (auto* cables = song.project["patchConnections"].getArray())         // it goes where the first one goes
    {
        juce::Array<var> more;
        for (auto& c : *cables)
            if (const auto from = c["from"].toString(); from == was || from.startsWith (was + "@"))
            {
                auto copy = c.clone();
                set (copy, "from", ids[was] + from.substring (was.length()));
                if (copy.hasProperty ("id")) set (copy, "id", SongFile::newId());
                more.add (copy);
            }
        cables->addArray (more);
    }

    song.tracks()->add (json);
    addTrack (json);
    reorder (tracks.size() - 1, index + 1);
    applyRouting();
    restorePlugins (tracks[index + 1]);
    edit->restartPlayback();
    dirty = true;
    refreshNotes();
    changed();
    return index + 1;
}

Result Session::exportMusicXML (const File& file)
{
    return studioXML::write (*this,file);
}

Result Session::importMusicXML (const File& file)
{
    if (isRecording() || isExporting()) return Result::fail ("Finish recording or rendering first.");
    studioXML::Song parsed;
    if (auto r = studioXML::read (file,parsed); r.failed()) return r;
    bool empty = true;
    for (auto* t:tracks) if (t->json["clips"].size()>0) empty=false;
    if (isPlaying()) stop();
    checkpoint();
    if (empty)
    {
        set (song.project,"sig",juce::Array<var>{parsed.beats,parsed.unit});
        set (song.project,"scoreMeters",parsed.meters);
        if (parsed.bpm>=40 && parsed.bpm<=240) set (song.project,"bpm",parsed.bpm);
        auto key=studioXML::obj();
        set (key,"root",(84+7*parsed.fifths+(parsed.minor?9:0))%12);
        set (key,"scale",parsed.minor?"minor":"major");
        set (song.project,"key",key);
        applyTime(); applyLoop();
    }
    for (auto& part:parsed.parts)
    {
        auto track=song.addTrack(true,part.name);
        set (track,"instrument",part.instrument);
        auto clip=studioXML::obj();
        set (clip,"type","midi"); set (clip,"id",SongFile::newId()); set (clip,"name",part.name);
        set (clip,"start",0.); set (clip,"length",part.length); set (clip,"score",part.score); set (clip,"notes",part.notes);
        track["clips"].getArray()->add(clip);
        addTrack(track);
    }
    dirty=true; refreshNotes(); changed();
    return Result::ok();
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
void Session::setClick (bool on)          { set (song.project, "metronome", on); syncClick(); dirty = true; changed(); }
bool Session::clickIsOn() const           { return (bool)song.project["metronome"]; }

Result Session::record (int index, const Input& input)
{
    if (isRecording())
        return Result::fail ("Already recording.");

    if (isPlaying())
        stop();

    if (input.from.isNotEmpty())
    {
        if (! juce::isPositiveAndBelow (index, tracks.size()) || tracks[index]->isInstrument()) return Result::fail ("Choose the audio track to record on first.");
        for (auto* t : tracks) set (t->json, "armed", false);
        tracks[index]->input = input;
        set (tracks[index]->json, "armed", true);
        return recordArmed();
    }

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

    return startRecording (true);
}

/** In whole bars, as on the website, with the notes counted from the clip's start. */
void Session::addNotesTake (Track& t, juce::Array<var> notes)
{
    if (notes.isEmpty()) return;
    const double bar = barLength();
    double first = 1.0e9, last = 0;
    for (auto& n : notes) { first = juce::jmin (first, (double) n["start"]); last = juce::jmax (last, (double) n["start"] + (double) n["duration"]); }

    const double start = std::floor (first / bar + 1.0e-6) * bar;
    for (auto& n : notes) set (n, "start", (double) n["start"] - start);
    auto* c = new juce::DynamicObject();
    c->setProperty ("id", SongFile::newId());
    c->setProperty ("type", "midi");
    c->setProperty ("name", t.json["name"]);
    c->setProperty ("start", start);
    c->setProperty ("length", juce::jmax (bar, std::ceil ((last - start) / bar - 1.0e-6) * bar));
    c->setProperty ("notes", notes);
    t.json["clips"].getArray()->add (var (c));
    dirty = true;
}

// Only the overlap changes mute state. Keep each side at its original source time.
static void selectPass (juce::Array<var>& clips, const String& selected, TakeRange range, double spb)
{
    for (int i = clips.size(); --i >= 0;)
    {
        const auto c = clips[i];
        if (c["type"] != "audio") continue;
        const bool mute = selected.isEmpty() || c["id"].toString() != selected;
        if ((bool) c["muted"] == mute) continue;
        const double start = SongFile::number (c, "start", 0);
        const TakeRange full { start, start + SongFile::number (c, "duration", 0) / spb };
        const auto middle = full.intersect (range);
        if (! middle.valid()) continue;
        auto piece = [&] (var part, TakeRange bounds)
        {
            setEdges (part, bounds.start, bounds.end, spb);
            if (bounds.start > full.start) set (part, "fadeIn", 0);
            if (bounds.end < full.end) set (part, "fadeOut", 0);
        };
        for (auto side : { TakeRange { start, middle.start }, TakeRange { middle.end, full.end } })
            if (side.valid())
            {
                auto part = copyOf (c);
                piece (part, side);
                clips.add (part);
            }
        piece (c, middle);
        set (c, "muted", mute);
    }
}

void Session::chooseTake (int row, const String& id, double start, double end)
{
    const auto c = clip (row, id);
    if (isRecording() || c["type"] != "audio") return;
    const double at = SongFile::number (c, "start", 0);
    const auto range = TakeRange { at, at + clipLength (c) }.intersect ({ start, end });
    if (! range.valid()) return;
    checkpoint();
    selectPass (*tracks[row]->json["clips"].getArray(), id, range, song.secondsPerBeat());
    clipsChanged (row);
}

void Session::addWaveTake (Track& t, const File& file, double from, double offset, double length)
{
    const double spb = song.secondsPerBeat(), start = from / spb, end = (from + length) / spb;
    const auto name = t.json["name"].toString() + " take";
    const auto id = song.addRecording (file, name, te::AudioFile (engine, file).getSampleRate());

    selectPass (*t.json["clips"].getArray(), {}, { start, end }, spb);

    auto* c = new juce::DynamicObject();
    c->setProperty ("id", SongFile::newId());
    c->setProperty ("type", "audio");
    c->setProperty ("name", name);
    c->setProperty ("bufferId", id);
    c->setProperty ("start", start);
    c->setProperty ("offset", offset);
    c->setProperty ("duration", length);
    c->setProperty ("gain", 1.0);
    t.json["clips"].getArray()->add (var (c));
    dirty = true;
}

void Session::recordingFinished (te::InputDeviceInstance&, te::EditItemID targetID, const juce::ReferenceCountedArray<te::Clip>& clips)
{
    for (auto* t : tracks)
    {
        if (t->track->itemID != targetID)
            continue;
        t->live = {};

        for (auto* clip : clips)
        {
            if (auto* midi = dynamic_cast<te::MidiClip*> (clip))
            {
                juce::Array<var> notes;
                for (auto* n : midi->getSequence().getNotes())
                {
                    auto* o = new juce::DynamicObject();
                    o->setProperty ("pitch", n->getNoteNumber());
                    o->setProperty ("start", juce::jmax (0.0, midi->getStartBeat().inBeats() + n->getStartBeat().inBeats() - midi->getOffsetInBeats().inBeats()));
                    o->setProperty ("duration", juce::jmax (0.05, n->getLengthBeats().inBeats()));
                    o->setProperty ("velocity", juce::roundToInt (n->getVelocity() / 1.27) / 100.0);
                    notes.add (var (o));
                }
                addNotesTake (*t, notes);
            }
            else if (auto* wave = dynamic_cast<te::WaveAudioClip*> (clip))
            {
                const auto p = wave->getPosition();
                addWaveTake (*t, wave->getOriginalFile(), p.getStart().inSeconds(), p.getOffset().inSeconds(), p.getLength().inSeconds());
            }
        }

        // The song is the record of what happened; redraw the track from it once the engine has finished stopping.
        juce::MessageManager::callAsync ([this, stillHere = alive, which = generation, t]
        {
            if (*stillHere && which == generation)
            {
                addClips (*t);
                nextAutosave = 0;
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

    // Search vendor subfolders, stopping at bundles and avoiding directory symlink cycles.
    auto folders = pluginFolders();
    for (int i = 0; i < folders.size(); ++i)
        for (auto& f : folders[i].findChildFiles (File::findFilesAndDirectories | File::ignoreHiddenFiles, false))
        {
            if (f.hasFileExtension ("vst3"))
            {
                if (seen.addIfNotAlreadyThere (f.getFileName())) files.add (f);
            }
            else if (f.isDirectory() && ! f.isSymbolicLink()) folders.add (f);
        }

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
    load (index, file.getFullPathName(), std::move (done), asEffect, {});
}

juce::Array<Session::Installed> Session::catalog()
{
    juce::StringArray stars;
    stars.addLines (engine.getPropertyStorage().getPropertiesFile().getValue ("studioFavorites"));
    juce::Array<Installed> items;
    for (auto& file : pluginFiles())
        items.add ({ file.getFullPathName(), file.getFileNameWithoutExtension(), false, stars.contains (file.getFullPathName()) });
    for (auto* format : engine.getPluginManager().pluginFormatManager.getFormats())
        if (format->getName() == "AudioUnit")
            for (auto& key : format->searchPathsForPlugins ({}, false, false))
                items.add ({ key, format->getNameOfPluginFromIdentifier (key), true, stars.contains (key) });
    std::sort (items.begin(), items.end(), [] (const auto& a, const auto& b) { return a.name.compareIgnoreCase (b.name) < 0; });
    return items;
}

void Session::favorite (const String& key, bool on)
{
    auto& storage = engine.getPropertyStorage();
    auto& props = storage.getPropertiesFile();
    juce::StringArray stars;
    stars.addLines (props.getValue ("studioFavorites"));
    stars.removeString (key);
    if (on) stars.add (key);
    props.setValue ("studioFavorites", stars.joinIntoString ("\n"));
    storage.flushSettingsToDisk();
}

void Session::loadInstalled (int index, const Installed& item, bool effect, std::function<void (Result)> done)
{
    load (index, item.identifier, std::move (done), effect, {});
}

void Session::load (int index, String identifier, std::function<void (Result)> done, bool asEffect, const Saved& saved, bool snapshotFirst)
{
    if (! has (index))
        return done (Result::fail ("Choose a track first."));

    const bool au = identifier.startsWith ("AudioUnit:");
    const String kind = au ? "AudioUnit" : "VST3";
    if (auto problem = au ? String() : unsupportedArchitecture (File (identifier)); problem.isNotEmpty())
        return done (Result::fail (problem));

    auto& manager = engine.getPluginManager();
    juce::AudioPluginFormat* format = nullptr;
    for (auto* f : manager.pluginFormatManager.getFormats())
        if (f->getName() == kind) format = f;

    const auto finish = [this, stillHere = alive, which = generation, track = at (index).json["id"].toString(), done, asEffect, saved, snapshotFirst] (juce::Array<juce::PluginDescription> found, bool timedOut)
    {
        if (! *stillHere) return;

        Track* home = which == generation ? findTrack (track) : nullptr;       // tracks can be added and deleted while a plugin is being checked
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

        if (asEffect && pick.isInstrument) return done (Result::fail ("Choose an effect here. Add instruments through the track sound menu."));
        if (saved.id.isEmpty() && snapshotFirst) checkpoint (true);
        done (attach (*home, pick, saved));
    };

    if (format == nullptr)
        return done (Result::fail (kind + " support is missing from this build."));

    // Checking runs the plugin's own code in a child process, so a crash there can't take the song down.
    ++checksRunning;
    std::thread ([this, &manager, format, identifier, finish]
    {
        juce::OwnedArray<juce::PluginDescription> found;
        std::atomic<bool> finished { false }, timedOut { false };
        std::thread watchdog ([&]
        {
            for (int i = 0; i < 600 && ! finished; ++i) juce::Thread::sleep (100);
            if (! finished) { timedOut = true; manager.abortCurrentPluginScan(); }
        });

        manager.knownPluginList.scanAndAddFile (identifier, true, found, *format);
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
    const bool before = dirty;
    place (t, plugin, d.isInstrument, saved.id);
    syncLanes (indexOf (&t));
    if (saved.id.isNotEmpty()) dirty = before;          // opening what the song already had is no change
    return Result::ok();
}

Result Session::loadAbleton (int index, const String& id)
{
    if (! juce::isPositiveAndBelow (index, tracks.size()) || ! tracks[index]->isInstrument())
        return Result::fail ("Ableton sounds go on instrument tracks.");

    const bool modularSound = id == "Studio/Monument 55";
    auto tree = SampleInstrument::create();
    if (modularSound) tree.setProperty(te::IDs::type, Monument::xmlTypeName, nullptr);
    auto plugin = edit->getPluginCache().createNewPlugin(tree);
    if (!plugin) return Result::fail("Instrument unavailable");
    if (!modularSound)
    {
        AbletonLibrary::Sound sound;
        if (auto r = ableton.read(id,sound); r.failed()) return r;
        auto* samples = dynamic_cast<SampleInstrument*>(plugin.get());
        if (!samples) return Result::fail("Sampler unavailable");
        if (auto r = samples->load(sound.zones); r.failed()) return r;
    }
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
    syncLanes (index);              // its automation was read before the sound was there
    return Result::ok();
}

/** Lets go of the track's sound without choosing what plays instead. */
void Session::takeOffSound (Track& t)
{
    if (t.plugin == nullptr) return;

    studioUI->release (t.plugin.get());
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

//==============================================================================
std::vector<Session::Step> Session::path (const Track& t)
{
    std::vector<Step> all;
    juce::StringArray seen;
    auto *effects = t.track != nullptr ? t.json["effects"].getArray() : nullptr, *chain = t.json["pluginChain"].getArray();
    const int count = effects != nullptr ? effects->size() : 0;
    if (t.track != nullptr && hasChoir (t.json) && effectIndex (t.json, choirType) < 0) all.push_back ({ true, -1, choirType, true });      // songs from the first version of this app
    int next = 0;
    const auto effectsUpTo = [&] (int place)
    {
        for (; next < juce::jmin (place, count); ++next)
        {
            const auto type = effects->getReference (next)["type"].toString();
            const bool mine = InsertUnit::plays (type) && seen.addIfNotAlreadyThere (type);
            all.push_back ({ true, next, mine ? type : String(), mine });
        }
    };
    if (chain != nullptr)
        for (int i = 0; i < chain->size(); ++i)
        {
            const auto& p = chain->getReference (i);
            if (p["state"]["host"] != hostMark || p["id"].toString() == t.soundId || p["state"]["kind"] == "ableton" || p["state"]["kind"] == "modular") continue;
            effectsUpTo (p["state"].hasProperty ("place") ? (int) p["state"]["place"] : count);
            all.push_back ({ false, i, p["id"].toString(), true });
        }
    effectsUpTo (count);
    return all;
}

juce::StringArray Session::played (const Track& t)
{
    juce::StringArray ids;
    for (auto& s : path (t)) if (s.played) ids.add (s.id);
    return ids;
}

/** Puts the effects and the VST3s in this order. Whatever else the song has in its pluginChain stays where it is. */
void Session::writePath (Track& t, const std::vector<Step>& steps)
{
    auto *effects = t.json["effects"].getArray(), *chain = t.json["pluginChain"].getArray();
    juce::Array<var> newEffects, plugins;
    std::vector<int> slots;
    for (auto& s : steps)
    {
        if (s.effect) { newEffects.add (effects->getReference (s.at)); continue; }
        const auto p = chain->getReference (s.at);
        set (p["state"], "place", newEffects.size());
        plugins.add (p);
        slots.push_back (s.at);
    }
    std::sort (slots.begin(), slots.end());
    for (size_t i = 0; i < slots.size(); ++i) chain->set (slots[i], plugins[(int) i]);
    if (effects != nullptr) *effects = newEffects;
}

/** Moves an effect to a place among the ones this app plays, counted from 0. */
void Session::putAt (Track& t, const String& id, int place)
{
    auto steps = path (t);
    const auto from = std::find_if (steps.begin(), steps.end(), [&] (auto& s) { return s.played && s.id == id; });
    if (from == steps.end()) return;
    const auto moving = *from;
    steps.erase (from);
    auto to = steps.begin(), last = steps.begin();
    int passed = 0;
    for (; to != steps.end() && passed < place; ++to) if (to->played) { ++passed; last = to + 1; }
    if (place > 0) to = last;
    steps.insert (to, moving);
    writePath (t, steps);
}

void Session::insertEffect (Track& t, int at, const var& fx)
{
    if (! t.json["effects"].isArray()) set (t.json, "effects", juce::Array<var>());
    t.json["effects"].getArray()->insert (at, fx);
    if (auto* chain = t.json["pluginChain"].getArray())
        for (auto& p : *chain) if (const auto place = p["state"]["place"]; ! place.isVoid() && (int) place >= at) set (p["state"], "place", (int) place + 1);
}

void Session::removeEffect (Track& t, int at)
{
    t.json["effects"].getArray()->remove (at);
    if (auto* chain = t.json["pluginChain"].getArray())
        for (auto& p : *chain) if (const auto place = p["state"]["place"]; ! place.isVoid() && (int) place > at) set (p["state"], "place", (int) place - 1);
}

/** Lays the plugins out in the song's order: the sound, the channel strip, then each effect, with a tap after every device. */
void Session::orderInserts (Track& t)
{
    const auto ids = played (t);
    const auto replace = [&] (const Track::Insert& i)
    {
        const int pin = pinnedQuality (t.json, i.id);
        auto* u = dynamic_cast<InsertUnit*> (i.plugin.get());
        return u && (u->multiplier() != quality.live (oversampling(), pin)
                    || u->exportMultiplier() != (pin ? pin : oversampling()));
    };
    for (size_t i = t.inserts.size(); i-- > 0;)         // units that left the song
        if (auto& gone = t.inserts[i]; InsertUnit::plays (gone.id)
            && (! ids.contains (gone.id) || (InsertUnit::usesDrive (gone.id) && replace (gone))))
        {
            gone.plugin->removeFromParent();
            if (gone.tap != nullptr) gone.tap->removeFromParent();
            t.inserts.erase (t.inserts.begin() + (long) i);
        }
    for (auto& id : ids)
        if (InsertUnit::plays (id) && std::none_of (t.inserts.begin(), t.inserts.end(), [&] (auto& i) { return i.id == id; }))
            if (auto made = edit->getPluginCache().createNewPlugin (InsertUnit::create()))
            {
                const int pin = pinnedQuality (t.json, id);
                if (auto* u = dynamic_cast<InsertUnit*> (made.get()))
                    u->become (InsertUnit::model (id), pin ? pin : oversampling(), quality.live (oversampling(), pin));
                t.inserts.push_back ({ id, made, nullptr });
            }
    useUnits (t);
    std::stable_sort (t.inserts.begin(), t.inserts.end(), [&] (auto& a, auto& b) { return ids.indexOf (a.id) < ids.indexOf (b.id); });

    const auto tapped = [&] (te::Plugin::Ptr& tap, int at)
    {
        if (tap == nullptr) tap = edit->getPluginCache().createNewPlugin (Tap::create());
        if (tap != nullptr) pluginsOf (t).insertPlugin (tap, at, nullptr);
    };

    if (t.soundTap != nullptr) t.soundTap->removeFromParent();
    for (auto& i : t.inserts) { i.plugin->removeFromParent(); if (i.tap != nullptr) i.tap->removeFromParent(); }

    int at = 0;
    if (t.plugin != nullptr || t.standIn != nullptr) { tapped (t.soundTap, 1); at = 2; }
    if (t.track != nullptr)
    {
        if (t.strip == nullptr) t.strip = edit->getPluginCache().createNewPlugin (ChannelStrip::create());
        else t.strip->removeFromParent();
        if (t.strip != nullptr) t.track->pluginList.insertPlugin (t.strip, at++, nullptr);
    }
    else
    {
        if (t.entryTap != nullptr) t.entryTap->removeFromParent();
        tapped (t.entryTap, at++);
    }
    for (auto& i : t.inserts) { pluginsOf (t).insertPlugin (i.plugin, at++, nullptr); tapped (i.tap, at++); }
    for (auto& s : stages (indexOf (&t))) for (auto* p : { s.in, s.out }) if (p != nullptr) p->clear();       // each one may follow something else now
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
    const auto& t = at (index);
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
    auto& t = at (index);
    if (t.plugin != nullptr)
    {
        String name;
        if (auto* chain = t.json["pluginChain"].getArray()) if (const int at = entryIndex (*chain, t.soundId); at >= 0) name = chain->getReference (at)["name"].toString();
        list.add ({ t.soundId, name.isEmpty() ? t.plugin->getName() : name, t.plugin->isEnabled(), true, false, t.plugin.get(), dynamic_cast<Tap*> (t.soundTap.get()) });
    }
    else if (t.isInstrument())
        list.add ({ "sound of " + t.json["id"].toString(), "Built-in sound", true, true, true, t.standIn.get(), dynamic_cast<Tap*> (t.soundTap.get()) });

    const auto plugins = slots (index);
    for (auto& id : played (t))
    {
        Device d { id };
        if (InsertUnit::plays (id))
        {
            d.name = InsertUnit::nameOf (id); d.unit = InsertUnit::model (id);
            if (id.contains ("@")) d.name += " [" + id.fromFirstOccurrenceOf ("@",false,false).substring (0,4) + "]";
            const int at = effectIndex (t.json, id);
            d.on = at < 0 || ! (bool) t.json["effects"][at]["bypass"];
        }
        else for (auto& s : plugins) if (s.id == id) { d.name = s.name; d.on = s.on; }
        for (auto& i : t.inserts) if (i.id == id) { d.plugin = i.plugin.get(); d.tap = dynamic_cast<Tap*> (i.tap.get()); }
        list.add (d);
    }
    return list;
}

juce::Array<Session::Stage> Session::stages (int index) const
{
    juce::Array<Stage> list;
    if (! has (index)) return list;
    auto& t = at (index);
    const auto probeOf = [] (te::Plugin* p) { auto* tap = dynamic_cast<Tap*> (p); return tap != nullptr ? &tap->probe : nullptr; };
    Probe* last = probeOf (t.entryTap.get());
    const auto all = devices (index);

    for (auto& d : all) if (d.sound) list.add ({ d.id, d.name, d.on, false, false, nullptr, d.tap != nullptr ? &d.tap->probe : nullptr });
    if (auto* strip = dynamic_cast<ChannelStrip*> (t.strip.get()))
    {
        using S = ChannelStrip;
        auto& p = strip->probes;
        list.add ({ "strip", "Trim and EQ", true, false, false, &p[S::arrives], &p[S::leaves] });
        last = &p[S::leaves];
        // Units the channel doesn't have yet: they would hear what leaves the strip
        for (auto* type : InsertUnit::types)
            if (std::none_of (all.begin(), all.end(), [&] (auto& d) { return d.unit == type; }))
                list.add ({ type, InsertUnit::nameOf (type), false, false, true, last, last });
    }
    for (auto& d : all)
        if (! d.sound)
        {
            auto* out = d.tap != nullptr ? &d.tap->probe : nullptr;
            list.add ({ d.id, d.name, d.on, d.unit.isEmpty(), d.unit.isNotEmpty(), d.plugin != nullptr ? last : nullptr, out });
            if (out != nullptr) last = out;
        }
    list.add ({ "fader", index == masterIndex ? "Master fader" : "Fader", true, false, false, last, nullptr });
    return list;
}

void Session::readProbes()
{
    for (auto* t : allTracks())
    {
        std::set<Probe*> each;              // one step's way out is the next one's way in
        for (auto& s : stages (indexOf (t))) for (auto* p : { s.in, s.out }) if (p != nullptr) each.insert (p);
        for (auto* p : each) {
            if(t==&masterTrack) p->monitorStereo.store(true,std::memory_order_relaxed);
            p->read();
        }
    }
}

void Session::clearProbes()
{
    for (auto* t : allTracks())
        for (auto& s : stages (indexOf (t))) for (auto* p : { s.in, s.out }) if (p != nullptr) p->clear();
}

int Session::trackWith (const String& id) const
{
    return id == "master" ? masterIndex : trackWithId (id);
}

void Session::moveDevice (int index, const String& id, int place)
{
    const auto ids = played (at (index));
    place = juce::jlimit (0, juce::jmax (0, ids.size() - 1), place);
    if (isRecording() || ! ids.contains (id) || ids.indexOf (id) == place) return;

    checkpoint();
    if (id == choirType && effectIndex (at (index).json, choirType) < 0) setChoir (index, choirSettings (at (index).json));
    putAt (at (index), id, place);
    orderInserts (at (index));
    dirty = true;
    edit->restartPlayback();
    changed();
}

Result Session::copyDevice (int index, const String& id, int toTrack, int place, bool keep)
{
    if (isRecording() || ! has (toTrack)) return Result::fail ("Stop recording first.");
    if (InsertUnit::plays (id))
    {
        if (toTrack == masterIndex) return Result::fail (InsertUnit::nameOf (id) + " works on channels, not on the master.");
        if ((! keep && index == toTrack) || (hasUnit (at (toTrack).json, id) && ! InsertUnit::stackable (InsertUnit::model (id)))) return Result::fail ("A channel can have one " + InsertUnit::nameOf (id) + ".");
        if (at (toTrack).json["effects"].size() >= 8) return Result::fail ("All eight inserts on that channel are in use.");
        checkpoint();
        if (id == choirType && effectIndex (at (index).json, choirType) < 0) setChoir (index, choirSettings (at (index).json));
        auto &from = at (index), &to = at (toTrack);
        const int source = effectIndex (from.json, id);
        const int end = played (to).size();
        if (source < 0) return Result::fail ("Missing insert");
        auto copy = from.json["effects"][source].clone();
        auto dest = hasUnit (to.json, id) ? InsertUnit::model (id) + "@" + juce::Uuid().toString() : id;
        set (copy, "type", dest);
        insertEffect (to, to.json["effects"].size(), copy);
        putAt (to, dest, place < 0 ? end : place);
        if (auto* lanes = from.json["studioLanes"].getArray())
        {
            auto list = to.json["studioLanes"].clone();
            if (!list.isArray()) list = juce::Array<var>();
            for (int n=lanes->size(); --n>=0;)
                if (lanes->getReference(n)["device"] == id)
                {
                    auto lane = lanes->getReference(n).clone();
                    set (lane, "device", dest);
                    list.getArray()->add (lane);
                    if (!keep) lanes->remove(n);
                }
            set (to.json, "studioLanes", list);
        }
        if (! keep) removeEffect (from, source);
        applyMix (from);
        applyMix (to);
        syncLanes (toTrack);
        dirty = true;
        refreshNotes();
        changed();
        return Result::ok();
    }
    te::ExternalPlugin* source = nullptr;
    for (auto& i : at (index).inserts) if (i.id == id) source = dynamic_cast<te::ExternalPlugin*> (i.plugin.get());
    if (source == nullptr || source->getAudioPluginInstance() == nullptr) return Result::fail ("That effect isn't open on this Mac, so it can't be copied.");

    checkpoint (true);
    juce::MemoryBlock data;
    source->getAudioPluginInstance()->getStateInformation (data);
    auto& to = at (toTrack);
    if (auto r = attach (to, source->desc, { {}, data.toBase64Encoding(), 0, ! source->isEnabled() }); r.failed()) return r;

    if (place >= 0)
    {
        putAt (to, slots (toTrack).getLast().id, place);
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
    for (auto& i : at (index).inserts) if (i.id == id) i.plugin->showWindowExplicitly();
}

void Session::setSlotOn (int index, const String& id, bool on)
{
    auto& t = at (index);
    if (InsertUnit::plays (id))
    {
        if (! hasUnit (t.json, id)) return;
        checkpoint();
        if (id == choirType) { auto s = choirSettings (t.json); s.on = on; setChoir (index, s); }
        else set (t.json["effects"][effectIndex (t.json, id)], "bypass", ! on);
        applyMix (t);
        dirty = true;
        refreshNotes();
        return changed();
    }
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

    moveDevice (index, id, played (at (index)).indexOf (list[from + by].id));
}

void Session::removeSlot (int index, const String& id)
{
    if (isRecording()) return;
    checkpoint (true);
    auto& t = at (index);

    if (InsertUnit::plays (id))
    {
        if (auto* lanes = t.json["studioLanes"].getArray())
            for (int n = lanes->size(); --n >= 0;) if (lanes->getReference(n)["device"] == id) lanes->remove(n);
        if (const int at = effectIndex (t.json, id); at >= 0) removeEffect (t, at);
        if (id == choirType) if (auto* strip = t.json["strip"].getDynamicObject()) strip->removeProperty ("choirMode");
        applyMix (t);
        dirty = true;
        refreshNotes();
        return changed();
    }

    for (size_t i = 0; i < t.inserts.size(); ++i)
        if (t.inserts[i].id == id)
        {
            studioUI->release (t.inserts[i].plugin.get());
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
        const bool isMod = preset == "Studio/Monument 55";
        state->setProperty ("kind", isMod ? "modular" : "ableton");
        state->setProperty ("file", preset);
        for (auto* c : plugin.getAutomatableParameters()) state->getProperty ("parameters").getDynamicObject()->setProperty (c->paramID, (double) c->getCurrentValue());
        p->setProperty ("pluginId", (isMod ? "modular:" : "ableton:") + preset);
        p->setProperty ("name", File::createFileWithoutCheckingPath (preset).getFileNameWithoutExtension());
        p->setProperty ("vendor", isMod ? "Music Lab" : "Ableton");
        p->setProperty ("latencySamples", 0);
    }
    else
    {
        juce::MemoryBlock data;
        external->getAudioPluginInstance()->getStateInformation (data);
        if (external->desc.pluginFormatName == "AudioUnit")
        {
            state->setProperty ("kind", "au");
            state->setProperty ("file", external->desc.fileOrIdentifier);
        }
        else state->setProperty ("file", File (external->desc.fileOrIdentifier).getFileName());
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
    if (const int at = entryIndex (*chain, id); at >= 0)
    {
        if (const auto place = chain->getReference (at)["state"]["place"]; ! place.isVoid()) state->setProperty ("place", place);
        chain->set (at, var (p));
        return;
    }

    int at = 0;
    if (id != t.soundId) for (int i = 0; i < chain->size(); ++i) if (chain->getReference (i)["state"]["host"] == hostMark) at = i + 1;
    chain->insert (at, var (p));
}

bool Session::hostsPlugins() const
{
    const auto external = [] (const te::Plugin::Ptr& p) { return dynamic_cast<te::ExternalPlugin*> (p.get()) != nullptr; };
    const auto any = [&] (const Track& t) { return external (t.plugin) || std::any_of (t.inserts.begin(), t.inserts.end(), [&] (auto& i) { return external (i.plugin); }); };
    return any (masterTrack) || std::any_of (tracks.begin(), tracks.end(), [&] (auto* t) { return any (*t); });
}

void Session::storePlugins()
{
    for (auto* t : allTracks())
    {
        if (t->plugin != nullptr) storePlugin (*t, *t->plugin, t->soundId, t->ableton);
        for (auto& i : t->inserts) storePlugin (*t, *i.plugin, i.id, {});
    }
}

void Session::restoreNext()
{
    restoring = ! toRestore.empty();
    if (! restoring) return;
    auto next = std::move (toRestore.front());
    toRestore.pop_front();
    next();
}

// Never pass paths from an imported project to a scanner.
static String installedKey (const juce::Array<Session::Installed>& list, const var& state)
{
    const bool au = state["kind"] == "au";
    for (auto& item : list)
        if (item.au == au && (au ? item.identifier : File (item.identifier).getFileName()) == state["file"].toString())
            return item.identifier;
    return {};
}

var Session::captureChain (int row, const String& only)
{
    if (! has (row) || isRecording()) return {};
    auto& t = at (row);
    storePlugins();
    juce::Array<var> result;
    for (auto& device : devices (row))
    {
        if (device.sound || (only.isNotEmpty() && device.id != only)) continue;
        if (device.unit.isNotEmpty())
        {
            const int n = effectIndex (t.json, device.id);
            if (n < 0) return {};
            result.add (t.json["effects"][n].clone());
        }
        else
        {
            if (device.plugin == nullptr || ! t.json["pluginChain"].isArray()) return {};
            const int n = entryIndex (*t.json["pluginChain"].getArray(), device.id);
            if (n < 0) return {};
            result.add (t.json["pluginChain"][n].clone());
        }
    }
    return result;
}

void Session::appendChain (int row, var items, std::function<void (Result)> done)
{
    if (! has (row) || isRecording() || ! items.isArray() || items.size() == 0 || items.size() > 128)
        return done (Result::fail ("Choose a valid insert preset while recording is stopped."));
    const auto installed = catalog();
    juce::StringArray units;
    items = items.clone();
    for (auto& entry : *items.getArray())
    {
        if (! entry.isObject()) return done (Result::fail ("Invalid preset entry."));
        auto type = entry["type"].toString();
        if (InsertUnit::stackable (InsertUnit::model (type)) && (hasUnit (at (row).json, type) || units.contains (type)))
        {
            type = InsertUnit::model (type) + "@" + juce::Uuid().toString();
            set (entry, "type", type);
        }
        if (InsertUnit::plays (type))
        {
            if (row == masterIndex || hasUnit (at (row).json, type) || ! units.addIfNotAlreadyThere (type))
                return done (Result::fail ("Choose a channel without " + InsertUnit::nameOf (type) + "."));
            if (at (row).json["effects"].size() + units.size() > 8)
                return done (Result::fail ("This chain needs more free built-in inserts."));
        }
        else
        {
            const auto key = installedKey (installed, entry["state"]);
            if (key.isEmpty()) return done (Result::fail ("Missing plugin: " + entry["name"].toString()));
            set (entry, "resolved", key);
        }
    }
    checkpoint (true);
    appendNext (row, items, 0, std::move (done));
}

void Session::appendNext (int row, var items, int pos, std::function<void (Result)> done)
{
    auto& t = at (row);
    for (; pos < items.size(); ++pos)
    {
        const auto item = items[pos];
        if (const auto type = item["type"].toString(); InsertUnit::plays (type))
        {
            const int end = played (t).size();
            insertEffect (t, t.json["effects"].size(), item);
            putAt (t, type, end);
            applyMix (t);
            dirty = true;
            changed();
            continue;
        }
        const auto state = item["state"];
        load (row, item["resolved"].toString(), [this, items, pos, done, home = t.json["id"].toString()] (Result r)
        {
            if (r.failed()) return done (Result::fail (r.getErrorMessage() + (pos > 0 ? " Undo removes the partial chain." : "")));
            auto* track = findTrack (home);
            if (! track || isRecording()) return done (Result::fail ("Track changed during loading."));
            appendNext (indexOf (track), items, pos + 1, done);
        }, true, { {}, state["data"].toString(), (int) state["uid"], (bool) state["bypass"] }, false);
        return;
    }
    done (Result::ok());
}

/** Opens the plugins the song names, on every track or on one that was just copied. */
void Session::restorePlugins (Track* only)
{
    juce::Array<Installed> installed;
    bool scanned = false;

    for (auto* t : allTracks())
    {
        if (only != nullptr && t != only) continue;
        auto* chain = t->json["pluginChain"].getArray();
        if (chain == nullptr) continue;

        const auto entries = *chain;            // loading rewrites the entries
        for (auto& p : entries)
        {
            const auto saved = p["state"];
            if (saved["host"] != hostMark) continue;
            const auto name = p["name"].toString();

            if (saved["kind"] == "ableton" || saved["kind"] == "modular")
            {
                if (auto r = loadAbleton (tracks.indexOf (t), saved["file"].toString()); r.failed())
                    problems.add (name + " (Ableton): " + r.getErrorMessage() + " Its name is kept in the song.");
                continue;
            }

            if (! scanned) { installed = catalog(); scanned = true; }
            const auto file = installedKey (installed, saved);
            if (file.isEmpty())
            {
                problems.add (name + " isn't installed on this Mac. Its settings are kept in the song.");
                continue;
            }

            toRestore.push_back ([this, which = generation, home = t->json["id"].toString(), file, name,
                                  wanted = Saved { p["id"].toString(), saved["data"].toString(), (int) saved["uid"], (bool) saved["bypass"] }]
            {
                auto* track = findTrack (home);
                if (track == nullptr || entryIndex (*track->json["pluginChain"].getArray(), wanted.id) < 0) return restoreNext();
                const int index = indexOf (track);

                load (index, file, [this, which, name] (Result r)
                {
                    if (which != generation) return;
                    if (r.failed()) problems.add (name + " couldn't be reopened: " + r.getErrorMessage());
                    refreshNotes();
                    changed();
                    restoreNext();
                }, false, wanted);
            });
        }
    }

    if (only == nullptr) dirty = false;
    refreshNotes();
    if (! restoring) restoreNext();
}

Result Session::save (const File& file)
{
    if (pass.active()) finishPass();
    storePlugins();

    auto r = song.save (file);
    if (r.wasOk()) { dirty = false; song.forget(); }
    return r;
}

Result Session::exportWav (const File& file, int ceiling)
{
    return render (file, te::getAllTracks (*edit), true, false, ceiling);
}

Result Session::exportLoop (const File& file)
{
    if (! loop().on) return Result::fail ("Choose a loop first.");
    return render (file, te::getAllTracks (*edit), true, true);
}

/** An export starts from silence: nothing still rings from playback or from the export before it. */
void Session::quietInstruments()
{
    for (auto* plugin : te::getAllPlugins (*edit, true)) plugin->reset();

    // macOS's General MIDI synth keeps its reverb and chorus through a reset. Only starting it again clears them.
    for (auto* t : tracks)
        if (auto* synth = dynamic_cast<te::ExternalPlugin*> (t->standIn.get()))
            if (auto* unit = synth->getAudioPluginInstance(); unit != nullptr && unit->getSampleRate() > 0)
                unit->prepareToPlay (unit->getSampleRate(), unit->getBlockSize());
}

Result Session::render (const File& file, const juce::Array<te::Track*>& list, bool master, bool loopOnly, int ceiling)
{
    playChoir ({}, {});             // the chord in the song, not the one under someone's fingers
    if (song.lengthSeconds() <= 0)
        return Result::fail ("There is nothing in the song to export yet.");

    stop();
    studioUI->lastWarning = {};
    juce::TemporaryFile temp (file);
    juce::WavAudioFormat wav;
    te::Renderer::Parameters p (*edit);
    p.destFile = temp.getFile();
    p.audioFormat = &wav;
    p.bitDepth = ceiling ? 32 : 24;
    p.canRenderInMono = false;
    p.useMasterPlugins = master;
    p.sampleRateForAudio = outputRate();
    matchRates();
    p.time = TimeRange (TimePosition(), TimeDuration::fromSeconds (song.lengthSeconds() + 2.0));     // room for echoes to ring out
    if (loopOnly)
    {
        const auto range = loop();
        const auto beat = song.secondsPerBeat();
        p.time = TimeRange (TimePosition::fromSeconds (range.start * beat), TimePosition::fromSeconds (range.end * beat));
    }
    const auto everything = te::getAllTracks (*edit);        // the engine's toBitSet picks every track, whatever it is given
    for (auto* t : list) p.tracksToDo.setBit (everything.indexOf (t));

    bool ok = false;
    {
        // Live playback uses the same instruments. Left running, it takes blocks of sound the export needs, so it is
        // shut down here and kept from coming back until the file is written.
        const te::Edit::ScopedRenderStatus rendering (*edit, true);
        edit->getTransport().freePlaybackContext();
        quietInstruments();
        ok = te::Renderer::renderToFile ("Export", p).existsAsFile();
        ok = ok && ! edit->getTransport().isPlayContextActive();
    }
    edit->getTransport().ensureContextAllocated();
    setKeysTrack (keysTrack);

    if (! ok)
        return Result::fail (studioUI->lastWarning.isNotEmpty() ? studioUI->lastWarning : String ("The export didn't finish."));

    // A full disk cuts the file short without an error. Keep whatever was there before.
    {
        std::unique_ptr<juce::AudioFormatReader> made (wav.createReaderFor (new juce::FileInputStream (temp.getFile()), true));
        const auto frames = (juce::int64) (p.time.getLength().inSeconds() * p.sampleRateForAudio) - 4096;
        if (made == nullptr || made->lengthInSamples < frames || temp.getFile().getSize() < frames * (juce::int64) made->numChannels * p.bitDepth / 8)
            return Result::fail ("The export was cut short. Make some room on the disk and try again.");
    }

    if (ceiling)
        if (auto result = limitWav (temp.getFile(), ceiling); result.failed()) return result;

    return temp.overwriteTargetFileWithTemporary() ? Result::ok() : Result::fail ("The export couldn't be saved there.");
}

Result Session::print (int index)
{
    if (isRecording()) return Result::fail ("Stop recording first.");
    if (! has (index)) return Result::fail ("Choose a channel first.");
    const bool whole = index == masterIndex;
    const auto name = at (index).json["name"].toString();
    const auto file = song.recordingsFolder().getChildFile ("print-" + SongFile::newId() + ".wav");

    juce::Array<te::Track*> list;
    if (whole) list = te::getAllTracks (*edit);
    else
    {
        // The channel and everything that feeds it, whatever is soloed or muted after it.
        for (int i = 0; i < tracks.size(); ++i)
            for (int to = i; to >= 0; to = output (to)) if (to == index) list.add (tracks[i]->track.get());
        for (auto* t : tracks) t->track->setSolo (false);
        tracks[index]->track->setMute (false);
        tracks[index]->track->getOutput().setOutputToDefaultDevice (false);
    }
    const auto r = render (file, list, whole);
    if (! whole) { for (auto* t : tracks) applyMix (*t); applyRouting(); }
    if (r.failed()) return r;

    checkpoint();
    const te::AudioFile audio (engine, file);
    auto json = song.addTrack (false, (whole ? String ("Mix") : name) + " print");
    set (json, "volume", 1.0);
    auto* c = new juce::DynamicObject();
    c->setProperty ("id", SongFile::newId());
    c->setProperty ("type", "audio");
    c->setProperty ("name", name + " print");
    c->setProperty ("bufferId", song.addRecording (file, name + " print", audio.getSampleRate()));
    c->setProperty ("start", 0.0);
    c->setProperty ("offset", 0.0);
    c->setProperty ("duration", audio.getLength());
    c->setProperty ("gain", 1.0);
    json["clips"].getArray()->add (var (c));
    if (whole) set (json, "mute", true);
    else
    {
        set (tracks[index]->json, "mute", true);
        applyMix (*tracks[index]);
        if (const int to = output (index); to >= 0) route (song.project, json, tracks[to]->json["id"].toString());       // it takes the channel's place
    }
    addTrack (json);
    applyRouting();
    edit->restartPlayback();
    dirty = true;
    refreshNotes();
    changed();
    return Result::ok();
}

void Session::syncClick()
{
    auto read=[&](const char* key,int fallback){return (int)SongFile::number(song.project,key,fallback);};
    const juce::ScopedLock lock(engine.getDeviceManager().deviceManager.getAudioCallbackLock());
    auto& c=monitorOut->click;
    c.source=edit.get(); c.enabled=clickIsOn();
    c.beats=beatsInBar(); c.step=song.secondsPerBeat()*4./beatUnit();
    c.mask=read("clickMask",-1); c.sound=juce::jlimit(0,3,read("clickSound",0));
    c.volume=juce::jlimit(0,100,read("clickVolume",55));
    c.accent=read("clickAccent",1)!=0; c.recordingOnly=read("clickRecordOnly",0)!=0;
    countBars=juce::jlimit(0,2,read("countBars",0));
}
void Session::configureClick(int mask,int sound,int volume,bool accent,int bars,bool only)
{
    auto& p=song.project;
    set(p,"clickMask",mask); set(p,"clickSound",sound); set(p,"clickVolume",volume);
    set(p,"clickAccent",int(accent)); set(p,"countBars",bars); set(p,"clickRecordOnly",int(only));
    syncClick(); dirty=true; changed();
}

void Session::stopHearing()
{
    if(!hearingArmed())return;
    for(auto* device:engine.getDeviceManager().getWaveInputDevices())
        if(heardInputs.contains(device->getDeviceID()))device->setMonitorMode(te::InputDevice::MonitorMode::off);
    heardInputs.clear();
    for(auto* instance:edit->getAllInputDevices())
        if(dynamic_cast<te::WaveInputDevice*>(&instance->getInputDevice()))
            for(auto id:instance->getTargets()){
                instance->setRecordingEnabled(id,false);
                juce::ignoreUnused(instance->removeTarget(id,nullptr));
            }
}
Result Session::hearArmed()
{
    if(isRecording() || edit->isRendering())return Result::fail("Stop the take or render first.");
    if(hearingArmed())return Result::ok();
    juce::Array<Track*> listen;
    juce::Array<int> channels;
    for(auto* t:tracks){
        if(!t->isArmed() || t->isInstrument())continue;
        auto& input=t->input;
        if(input.channel<0 || input.from.isNotEmpty())return Result::fail("Choose a hardware input for "+t->json["name"].toString()+".");
        for(int ch=input.channel; ch<=input.channel+int(input.stereo); ++ch){
            if(channels.contains(ch))return Result::fail("Armed inputs overlap. Choose separate audio inputs.");
            channels.add(ch);
        }
        listen.add(t);
    }
    if(listen.isEmpty())return Result::fail("Arm an audio channel and choose an input first.");
    for(auto* t:listen)if(!findInput(t->input))return Result::fail("Input unavailable. Check Audio settings.");
    edit->getTransport().ensureContextAllocated();
    // Remove any previous take's wave routes, retaining MIDI keyboard monitoring.
    for(auto* instance:edit->getAllInputDevices())
        if(dynamic_cast<te::WaveInputDevice*>(&instance->getInputDevice()))
            for(auto id:instance->getTargets()){
                instance->setRecordingEnabled(id,false);
                juce::ignoreUnused(instance->removeTarget(id,nullptr));
            }
    for(auto* t:listen){
        auto* d=findInput(t->input);
        if(!d || !addTarget(*d,*t,false)){
            stopHearing();return Result::fail("Cannot route input. Check Audio settings.");
        }
        heardInputs.add(d->getDeviceID());
    }
    for(auto* d:engine.getDeviceManager().getWaveInputDevices())
        if(heardInputs.contains(d->getDeviceID()))d->setMonitorMode(te::InputDevice::MonitorMode::on);
    edit->restartPlayback();
    edit->getTransport().ensureContextAllocated();
    return Result::ok();
}

#include "EngineerSession.inc"
