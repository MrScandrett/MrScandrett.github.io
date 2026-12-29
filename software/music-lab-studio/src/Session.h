#pragma once
#include "SongFile.h"
#include "AbletonLibrary.h"
#include "Tap.h"
#include "ChannelStrip.h"
#include <deque>

/** Runs a render while the window stays alive; plugins may need the message thread. */
struct StudioUI : te::UIBehaviour
{
    std::unique_ptr<juce::Component> createPluginWindow (te::PluginWindowState&) override;
    void runTaskWithProgressBar (te::ThreadPoolJobWithProgress&) override;
    void showWarningMessage (const juce::String& m) override                        { lastWarning = m; }
    void showWarningAlert (const juce::String&, const juce::String& m) override     { lastWarning = m; }
    std::function<void (float)> onProgress;
    juce::String lastWarning;
};

struct StudioBehaviour : te::EngineBehaviour
{
    /** 0 for every core. */
    static inline std::atomic<int> cores { 0 };
    int getNumberOfCPUsToUseForAudio() override    { const int n = cores; return n > 0 ? n : te::EngineBehaviour::getNumberOfCPUsToUseForAudio(); }

    bool autoInitialiseDeviceManager() override     { return false; }
    bool canScanPluginsOutOfProcess() override      { return true; }
    te::EditLimits getEditLimits() override         { auto l = te::EngineBehaviour::getEditLimits(); l.maxPluginsOnTrack = 128; return l; }     // half of them are taps
};

/** How loud a channel is right now, falling back slowly so the eye can follow it. */
struct Levels
{
    ~Levels()                               { attach (nullptr); }
    void attach (te::LevelMeterPlugin* p)
    {
        if (source != nullptr) measurer->removeClient (client);
        source = p;
        measurer = p != nullptr ? &p->measurer : nullptr;
        if (p != nullptr) measurer->addClient (client);
    }
    void update()
    {
        const int channels = client.getNumChannelsUsed();
        const float l = channels > 0 ? client.getAndClearAudioLevel (0).dB : -100.0f, r = channels > 1 ? client.getAndClearAudioLevel (1).dB : l;
        left = juce::jmax (l, left - 1.5f, -100.0f);
        right = juce::jmax (r, right - 1.5f, -100.0f);
    }
    float left = -100.0f, right = -100.0f;
private:
    te::Plugin::Ptr source;
    te::LevelMeasurer* measurer = nullptr;
    te::LevelMeasurer::Client client;
};

/** One open song: plays it, records into it and hosts a VST3 on a track.
    Every method is called on the message thread. */
class Session : private te::TransportControl::Listener, private juce::ChangeListener
{
public:
    /** A socket on the interface, or another channel of the song (its track id in `from`), which records what that channel puts out. */
    struct Input { int channel = -1; bool stereo = false; juce::String name, from; bool chosen() const { return channel >= 0 || from.isNotEmpty(); } };

    /** Stands for the master wherever a track's index is asked for: its effects work like any channel's. */
    static constexpr int masterIndex = -2;

    /** A take while it is being played. Times are seconds in the song. */
    struct LiveNote { int pitch = 60; double start = 0, end = 0; float velocity = 0; bool held = true; };
    struct Live
    {
        bool on = false, midi = false;
        double start = 0;
        std::vector<LiveNote> notes;
        te::RecordingThumbnailManager::Thumbnail::Ptr wave;      // grows with every block that is recorded
        double length() const    { return wave != nullptr ? wave->thumb->getTotalLength() : 0; }
    };

    struct Track
    {
        juce::var json;
        te::AudioTrack::Ptr track;       // none for the master
        te::Plugin::Ptr plugin;          // an instrument track's sound: a VST3 or an Ableton one
        juce::String soundId;            // that sound's id in the song's pluginChain
        juce::String ableton;            // the preset, when it is an Ableton sound
        struct Insert { juce::String id; te::Plugin::Ptr plugin, tap; };
        std::vector<Insert> inserts;     // effects, in the order the sound goes through them
        te::Plugin::Ptr strip;           // trim and EQ, between the sound and the effects
        Live live;
        te::Plugin::Ptr soundTap;        // after the sound; every effect has its own
        Levels levels;
        te::Plugin::Ptr standIn;         // macOS's General MIDI synth, for sounds that only exist on the website
        Input input;                     // where an audio track records from; channel -1 until one is chosen
        bool isInstrument() const        { return json["kind"] != "audio"; }
        bool isArmed() const             { return json["armed"]; }
        te::Plugin::Ptr firstPlugin() const    { return plugin != nullptr ? plugin : inserts.empty() ? te::Plugin::Ptr() : inserts.front().plugin; }
    };


    Session (const juce::String& settingsName, int inputsToOpen);
    ~Session() override;

    juce::Result open (const juce::File&);
    juce::Result save (const juce::File&);
    /** Brings back a song from SongFile::unsaved(), with the take that was running when the app stopped. */
    juce::Result recover (const juce::File& unsavedFolder);
    /** Runs by itself every few seconds while something isn't saved. onProblem hears about a full disk. */
    juce::Result autosave();
    std::function<void (const juce::String&)> onProblem;
    /** A song that is ready to play: "Band", "Beat", "Singer-songwriter", "Podcast", or anything else for the default. */
    void makeNew (const juce::String& starter = {});
    int addTrack (bool instrument);
    void setMute (int trackIndex, bool);
    void setSolo (int trackIndex, bool);
    void setClick (bool);
    void removeTrack (int trackIndex);
    void renameTrack (int trackIndex, const juce::String&);

    // Gains run from 0 to 1.2, as on the website; 1 is 0 dB. Call checkpoint() when a drag begins.
    void setVolume (int trackIndex, double gain);
    void setPan (int trackIndex, double);
    void setMasterVolume (double gain);
    double masterVolume() const                     { return SongFile::number (song.project, "masterVolume", 0.85); }
    Levels masterLevels;                            // before the master fader
    int masterInserts() const                       { return (int) masterTrack.inserts.size(); }     // the ones that are loaded
    /** A track, or the master for masterIndex. */
    Track& at (int index)                           { return index == masterIndex ? masterTrack : *tracks[index]; }
    const Track& at (int index) const               { return index == masterIndex ? masterTrack : *tracks[index]; }
    bool has (int index) const                      { return index == masterIndex || juce::isPositiveAndBelow (index, tracks.size()); }

    /** The channel's trim and EQ, by the website's names ("trim", "lo", "loF", "phase", "hpf", "eqOn"...). Call checkpoint() first. */
    void setStrip (int trackIndex, const char* key, const juce::var& value);
    void setBoard (int trackIndex, const juce::var& fx, bool after);
    void setAmp (int trackIndex, const juce::var& fx);

    /** Live Choir on a channel, kept in the song as the website's insert. setChoir() is false when all eight inserts are in use. Call checkpoint() first. */
    static bool hasChoir (const juce::var& track);
    static LiveChoir::Settings choirSettings (const juce::var& track);
    bool setChoir (int trackIndex, const LiveChoir::Settings&);
    /** Notes held on a keyboard take the place of the track's own chord until this is called with no track. Never saved or exported. */
    void playChoir (const juce::String& trackId, const std::vector<int>& notes);
    double choirHears (int trackIndex) const;       // in Hz; 0 for nothing it can follow
    /** Every message from a connected keyboard, on the message thread. */
    std::function<void (const juce::MidiMessage&)> onMidi;
    /** Puts a sound file on a new audio track at the playhead, and gives back the track's index. */
    int addTake (const juce::File&, const juce::String& name);

    /** Where a channel's sound goes: the index of another audio track, or masterIndex. */
    int output (int trackIndex) const;
    /** Whether it may go there: only into an audio track, and never round in a circle. */
    bool canFeed (int from, int to) const;
    void setOutput (int trackIndex, int to);
    /** An audio track to send other channels to. */
    int addBus();
    /** Writes what a channel puts out, effects, fader and all, as a clip on a new track, and mutes the channel so it isn't heard twice.
        For the master it is the whole mix, and the new track is the muted one. */
    juce::Result print (int trackIndex);

    // The session's own settings, in the song where the website keeps them.
    void setTempo (double bpm);
    void setSig (int beats, int unit);
    void setKey (int root, const juce::String& scale, bool snap);
    int beatsInBar() const                          { return juce::jlimit (1, 32, juce::roundToInt (sigPart (0))); }
    int beatUnit() const                            { return juce::jlimit (1, 32, juce::roundToInt (sigPart (1))); }
    double barLength() const                        { return beatsInBar() * 4.0 / beatUnit(); }       // in beats (quarter notes)

    /** Call often while recording: brings every track's `live` up to date. */
    void followTakes();

    /** Remembers the song as it is now, so the next change can be undone. withPlugins also keeps every plugin's settings. */
    void checkpoint (bool withPlugins = false);
    bool undo()                                     { return travel (past, future); }
    bool redo()                                     { return travel (future, past); }
    bool canUndo() const                            { return ! past.isEmpty(); }
    bool canRedo() const                            { return ! future.isEmpty(); }

    // Clips are found by the id the song gives them; times are in beats.
    juce::var clip (int trackIndex, const juce::String& id) const;
    double clipLength (const juce::var& clip) const;
    /** How far a clip's edges can go: a recording can't grow past its own sound. */
    juce::Range<double> clipLimits (int trackIndex, const juce::String& id);
    bool moveClip (int trackIndex, const juce::String& id, int toTrack, double start);
    bool trimClip (int trackIndex, const juce::String& id, double start, double end);
    bool splitClip (int trackIndex, const juce::String& id, double at);
    /** An empty clip to write notes in; returns its id, or nothing on an audio track. */
    juce::String addNotesClip (int trackIndex, double start, double length);
    /** Lays copies end to end until the clip has played this many times. */
    void repeatClip (int trackIndex, const juce::String& id, int times);

    /** The part Play goes round, in beats. Kept in the song where the website keeps it. */
    struct Loop { bool on = false; double start = 0, end = 16; };
    Loop loop() const;
    void setLoop (Loop);

    /** Replaces a clip's notes, as one undo step. */
    bool setNotes (int trackIndex, const juce::String& id, const juce::Array<juce::var>&);
    /** The same, with the clip's sheet-music marks (dynamics, hairpins, slurs). */
    bool setScore (int trackIndex, const juce::String& id, const juce::Array<juce::var>&, const juce::var& score, double length);
    void muteClip (int trackIndex, const juce::String& id, bool);
    void deleteClip (int trackIndex, const juce::String& id);
    /** Adds a copy and returns its id, or nothing when the clip doesn't suit the track. */
    juce::String pasteClip (int trackIndex, const juce::var& clip, double start);
    bool clickIsOn() const;

    /** Computer keys and every connected MIDI keyboard play this track. -1 for none. */
    void setKeysTrack (int trackIndex);
    void playKey (int note, float velocity, bool down);
    /** Records what is played on the keys into an instrument track. */
    juce::Result recordKeys (int trackIndex);

    /** One keyboard plays one track, so arming an instrument track disarms the others. Audio tracks arm together. */
    void setArmed (int trackIndex, bool);
    void setInput (int trackIndex, const Input&);
    int armedCount() const;
    /** Records every armed track at once, each audio track from its own input. */
    juce::Result recordArmed();

    /** A connected MIDI keyboard, as the MIDI window shows it. */
    struct Keyboard { juce::String name; bool on = true; int lastNote = -1; double secondsSinceNote = 1.0e9; };
    juce::Array<Keyboard> keyboards() const;
    void setKeyboardOn (const juce::String& name, bool);
    void lookForKeyboards();
    std::function<void()> onKeyboardsChange;

    void play();
    void stop();
    void rewind();
    bool isPlaying() const;
    bool isRecording() const;
    bool isExporting() const                        { return edit->isRendering(); }
    double position() const;
    /** What is coming out of the speakers now: a little behind position() by the sound card's delay. */
    double heard() const;
    void setPosition (double seconds);

    juce::Array<Input> inputs();
    /** The channels this track could record from. */
    juce::Array<Input> channelInputs (int trackIndex) const;
    juce::Result record (int trackIndex, const Input&);
    float inputLevelDb();
    void watchInput (const Input&);

    static juce::Array<juce::File> pluginFiles();
    /** Checks the plugin in a separate process, then loads it. Calls back on the message thread. */
    void loadPlugin (int trackIndex, const juce::File&, std::function<void (juce::Result)>, bool asEffect = false);
    juce::Result loadAbleton (int trackIndex, const juce::String& id);
    AbletonLibrary ableton;
    void removePlugin (int trackIndex);             // the instrument
    void showPlugin (int trackIndex);

    /** A track's effects as the mixer lists them, plugins missing from this Mac included. */
    struct Slot { juce::String id, name; bool on = true, loaded = false; };
    juce::Array<Slot> slots (int trackIndex) const;
    void showSlot (int trackIndex, const juce::String& id);
    void setSlotOn (int trackIndex, const juce::String& id, bool);
    void moveSlot (int trackIndex, const juce::String& id, int by);
    void removeSlot (int trackIndex, const juce::String& id);

    /** A track's whole path as the device view draws it: the sound first, then the effects.
        The pointers are only good until the song next changes, so ask again rather than keeping them. */
    struct Device { juce::String id, name; bool on = true, sound = false, standIn = false; te::Plugin* plugin = nullptr; Tap* tap = nullptr; };
    juce::Array<Device> devices (int trackIndex) const;
    /** Puts an effect at a place among the track's effects, counted from 0. */
    void moveDevice (int trackIndex, const juce::String& id, int place);
    /** Copies an effect with its settings to a place on any track; -1 for the end. Without keep it moves. */
    juce::Result copyDevice (int trackIndex, const juce::String& id, int toTrack, int place, bool keep);
    /** Turning a control: hold it once (that is the undo step), turn it as often as needed (0 to 1), then say it is done. */
    void holdControl (int trackIndex, const juce::String& id, int parameter);
    void turnControl (int trackIndex, const juce::String& id, int parameter, float amount);
    void controlDone()                              { changed(); }

    juce::Result exportWav (const juce::File&);

    te::Engine& getEngine()                         { return engine; }
    StudioUI& ui()                                  { return *studioUI; }
    SongFile song;
    juce::OwnedArray<Track> tracks;
    juce::StringArray notes;                        // what this app can't play yet, in plain words
    std::function<void()> onChange;
    bool dirty = false;

private:
    StudioUI* studioUI;                             // owned by the engine
    te::Engine engine;
    std::unique_ptr<te::Edit> edit;
    te::LevelMeasurer::Client meter;
    te::WaveInputDevice* watched = nullptr;
    int generation = 0;                             // a scan that outlives its song is ignored
    std::atomic<int> checksRunning { 0 };
    std::shared_ptr<bool> alive = std::make_shared<bool> (true);

    Track masterTrack;
    juce::String choirTrack;                        // the track a keyboard is singing through, and what it holds
    std::vector<int> choirNotes;
    double sigPart (int i) const                    { const auto v = song.project["sig"]; return v.size() == 2 && (double) v[i] > 0 ? (double) v[i] : 4.0; }
    te::PluginList& pluginsOf (Track& t) const      { return t.track != nullptr ? t.track->pluginList : edit->getMasterPluginList(); }
    juce::Array<Track*> allTracks();                // the master last
    Track* findTrack (const juce::String& id);
    int indexOf (const Track*) const;
    int trackWithId (const juce::String& id) const;
    void applyRouting();
    void applyTime();
    bool adoptChain (Track&, const juce::var& next);        // whether anything changed places
    juce::Result render (const juce::File&, const juce::Array<te::Track*>&, bool master);
    void build();
    void closeEdit();
    void addTrack (const juce::var&);
    void addClips (Track&);
    void addStandIn (Track&);
    void refreshNotes();
    void restorePlugins();
    /** A plugin the song already names: which entry it is and how it was set. */
    struct Saved { juce::String id, data; int uid = 0; bool bypass = false; };
    void load (int trackIndex, const juce::File&, std::function<void (juce::Result)>, bool asEffect, const Saved&);
    juce::Result attach (Track&, const juce::PluginDescription&, const Saved&);
    void place (Track&, te::Plugin::Ptr, bool isInstrument, juce::String id);
    void orderInserts (Track&);
    void takeOffSound (Track&);
    te::AutomatableParameter::Ptr control (int trackIndex, const juce::String& id, int parameter) const;
    static void order (juce::Array<juce::var>& chain, const juce::StringArray& effects, const juce::String& id, int place);
    void storePlugin (Track&, te::Plugin&, const juce::String& id, const juce::String& ableton);
    void storePlugins();
    std::deque<std::function<void()>> toRestore;    // one plugin check at a time
    void restoreNext();
    juce::StringArray problems;

    juce::StringArray past, future;
    juce::String snapshot() const;
    bool travel (juce::StringArray& from, juce::StringArray& to);
    void applyMix (Track&);
    void applyLoop();
    void clipsChanged (int trackIndex);
    te::MidiInputDevice* keys();
    te::InputDeviceInstance* connect (te::InputDevice&, Track&, bool recording);
    void disconnectInputs();
    te::InputDeviceInstance* addTarget (te::InputDevice&, Track&, bool recording);
    void prepareTake (te::WaveInputDevice&);
    juce::Result startRecording();

    /** Notices the notes one keyboard sends, for the lights in the MIDI window. */
    struct Watch : te::PhysicalMidiInputDevice::Listener
    {
        Watch (Session& s, std::shared_ptr<te::MidiInputDevice> d) : session (s), alive (s.alive), device (std::move (d))    { physical().addListener (this); }
        ~Watch() override                                                                   { physical().removeListener (this); }
        te::PhysicalMidiInputDevice& physical() const                                       { return static_cast<te::PhysicalMidiInputDevice&> (*device); }
        void handleIncomingMidiMessage (const juce::MidiMessage& m) override
        {
            if (m.isNoteOn()) { note = m.getNoteNumber(); at = juce::Time::getMillisecondCounterHiRes(); }
            if (m.isNoteOnOrOff() || m.isAllNotesOff() || m.isAllSoundOff())
                juce::MessageManager::callAsync ([&s = session, still = std::weak_ptr<bool> (alive), m] { if (! still.expired() && s.onMidi) s.onMidi (m); });
        }
        Session& session;
        std::weak_ptr<bool> alive;
        std::shared_ptr<te::MidiInputDevice> device;
        std::atomic<int> note { -1 };
        std::atomic<double> at { 0 };
    };
    juce::OwnedArray<Watch> watches;

    struct Ticker : juce::Timer { std::function<void()> tick; void timerCallback() override { tick(); } };
    Ticker ticker;
    void tick();
    double nextAutosave = 0;
    bool autosaveFailed = false;
    std::map<juce::String, juce::var> settings;     // each plugin's, from the last time it could be asked
    void lookOften (bool);
    juce::var runningTakes();
    /** A finished take, written into the song: notes in beats from the song's start, or a sound file. */
    void addNotesTake (Track&, juce::Array<juce::var> notes);
    void addWaveTake (Track&, const juce::File&, double startSeconds, double offsetSeconds, double lengthSeconds);
    juce::StringArray knownInputs, keyboardsOff;
    juce::MidiDeviceListConnection plugs;
    void changeListenerCallback (juce::ChangeBroadcaster*) override;
    bool turnKeyboardsOn();
    int keysTrack = -1;
    void unwatch();
    te::WaveInputDevice* findInput (const Input&);
    static juce::String unsupportedArchitecture (const juce::File&);
    void recordingFinished (te::InputDeviceInstance&, te::EditItemID, const juce::ReferenceCountedArray<te::Clip>&) override;
    void changed()                                  { if (onChange) onChange(); }
};
