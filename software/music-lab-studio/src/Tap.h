#pragma once
#include "Common.h"
#include "Probe.h"

/** Sits after each device and lets the sound through untouched, keeping the last moment of it for the screen to draw. */
class Tap : public te::Plugin
{
public:
    static constexpr int size = 4096;

    explicit Tap (te::PluginCreationInfo info) : Plugin (info) {}
    ~Tap() override                                         { notifyListenersOfDeletion(); }
    static const char* getPluginName()                      { return "Tap"; }
    static inline const char* xmlTypeName = "musicLabTap";
    static juce::ValueTree create()                         { juce::ValueTree v (te::IDs::PLUGIN); v.setProperty (te::IDs::type, xmlTypeName, nullptr); return v; }

    /** The newest samples, oldest first. */
    void latest (float* out, int count) const
    {
        const auto end = written.load();
        for (int i = 0; i < count; ++i) out[i] = ring[(end - (juce::uint32) count + (juce::uint32) i) % size].load (std::memory_order_relaxed);
    }
    juce::uint32 count() const                              { return written; }
    float takePeak (int channel)                            { return peak[channel].exchange (0); }
    Probe probe;                                            // the same point, for the VU meters
    double rate() const                                     { return sampleRate > 0 ? sampleRate : 44100.0; }

    juce::String getName() const override                   { return getPluginName(); }
    juce::String getPluginType() override                   { return xmlTypeName; }
    juce::String getSelectableDescription() override        { return getPluginName(); }
    bool takesMidiInput() override                          { return true; }
    bool takesAudioInput() override                         { return true; }
    bool producesAudioWhenNoAudioInput() override           { return false; }
    int getNumOutputChannelsGivenInputs (int n) override    { return n; }
    void initialise (const te::PluginInitialisationInfo&) override {}
    void deinitialise() override {}
    void applyToBuffer (const te::PluginRenderContext& c) override
    {
        if (c.destBuffer == nullptr || c.destBuffer->getNumChannels() < 1) return;
        const auto* l = c.destBuffer->getReadPointer (0, c.bufferStartSample);
        const auto* r = c.destBuffer->getNumChannels() > 1 ? c.destBuffer->getReadPointer (1, c.bufferStartSample) : l;
        auto at = written.load (std::memory_order_relaxed);
        float loud[2] {};
        for (int i = 0; i < c.bufferNumSamples; ++i)
        {
            ring[at++ % size].store (0.5f * (l[i] + r[i]), std::memory_order_relaxed);
            loud[0] = juce::jmax (loud[0], std::abs (l[i]));
            loud[1] = juce::jmax (loud[1], std::abs (r[i]));
        }
        written = at;
        probe.measure (l, r, c.bufferNumSamples, rate());
        for (int ch : { 0, 1 }) if (loud[ch] > peak[ch].load()) peak[ch] = loud[ch];
    }

private:
    std::array<std::atomic<float>, size> ring {};
    std::atomic<juce::uint32> written { 0 };
    std::atomic<float> peak[2] {};
};
