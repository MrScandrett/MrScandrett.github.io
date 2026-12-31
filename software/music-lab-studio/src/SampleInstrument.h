#pragma once
#include "Common.h"

/** One recording and where on the keyboard it plays. */
struct SampleZone
{
    juce::File file;
    int lowKey = 0, highKey = 127, lowVelocity = 1, highVelocity = 127;
    double rootKey = 60;                // the key that plays the recording at its own pitch
    int playedKey = -1;                 // a drum pad plays this key whichever key was pressed
    double semitones = 0, gain = 1, pan = 0;
    double velocityAmount = 0.35;       // 0: every hit equally loud, 1: loudness follows the key fully
    juce::int64 start = 0, end = 0;     // in the file's own samples; end 0 means all of it
    juce::int64 loopStart = 0, loopEnd = 0;
    bool loops = false, oneShot = false;
    double attack = 0.001, decay = 0, sustain = 1, release = 0.05;     // seconds, level
    int chokeGroup = 0;
    int filter = -1;                    // 0 low-pass, 1 high-pass, 2 band-pass, 3 notch
    double cutoff = 20000, resonance = 0, cutoffFollowsKey = 0;
};

/** Plays sets of recordings: key and velocity ranges, loops, envelopes, choke groups and a filter. */
class SampleInstrument : public te::Plugin
{
public:
    explicit SampleInstrument (te::PluginCreationInfo);
    ~SampleInstrument() override;

    static const char* getPluginName()      { return "Sample instrument"; }
    static const char* xmlTypeName;
    static juce::ValueTree create();

    /** Loads every recording into memory, then swaps them in. Fails without changing the sound if any can't be read. */
    void loadFallback (bool drums);
    juce::Result load (const juce::Array<SampleZone>&);

    juce::String getName() const override                   { return getPluginName(); }
    juce::String getPluginType() override                   { return xmlTypeName; }
    juce::String getSelectableDescription() override        { return getPluginName(); }
    bool isSynth() override                                 { return true; }
    bool takesMidiInput() override                          { return true; }
    bool takesAudioInput() override                         { return true; }
    bool producesAudioWhenNoAudioInput() override           { return true; }
    double getTailLength() const override                   { return 2.0; }
    int getNumOutputChannelsGivenInputs (int) override      { return 2; }
    void initialise (const te::PluginInitialisationInfo&) override;
    void deinitialise() override;
    void applyToBuffer (const te::PluginRenderContext&) override;

private:
    struct Sound { SampleZone zone; std::shared_ptr<juce::AudioBuffer<float>> audio; double rate = 44100; };
    using Sounds = std::vector<Sound>;
    struct Voice
    {
        const Sound* sound = nullptr;
        int key = 0;
        double at = 0, step = 1;
        float left = 0, right = 0, level = 0, z1[2] {}, z2[2] {}, g = 0, k = 1;
        enum Stage { attack, decay, sustain, release } stage = attack;
        juce::uint32 age = 0;
    };

    enum { tune, attack, release, bright, level, controlCount };
    struct Control { juce::CachedValue<float> value; te::AutomatableParameter::Ptr parameter; };
    std::array<Control, controlCount> controls;     // on top of what the sound itself asks for
    float amount (int which) const                  { return controls[(size_t) which].parameter->getCurrentValue(); }
    void finish (juce::AudioBuffer<float>&, int start, int count);
    float low1[2] {}, low2[2] {}, gain = 1;

    void noteOn (int key, float velocity);
    void noteOff (int key);
    void render (juce::AudioBuffer<float>&, int start, int count);

    juce::SpinLock lock;
    std::shared_ptr<Sounds> sounds = std::make_shared<Sounds>();
    std::array<Voice, 64> voices;
    juce::uint32 clock = 0;
    struct MidiState
    {
        double bend = 0, mod = 0, phase = 0;
        float volume = 1, expression = 1, pressure = 0, pan = 0, tone = 0;
        float previous[2] {1, 1}, low[2] {};
    } midi;
    bool pedal = false;
    std::array<bool, 128> held {};
};
