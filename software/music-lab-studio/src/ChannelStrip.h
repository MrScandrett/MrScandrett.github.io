#pragma once
#include "Common.h"
#include "GuitarAmp.h"
#include "Pedalboard.h"
#include "LiveChoir.h"

/** The front end of every channel, before its effects: trim, polarity, low cut, a four-band EQ and a low-pass.
    The same filters in the same order as applyStrip() in src/music-daw/mixer.mjs, so a song sounds alike in both. */
class ChannelStrip : public te::Plugin
{
public:
    enum { trim, lo, loF, mid, midF, midQ, upper, upperF, upperQ, hi, hiF, cutoff, resonance, numValues };
    struct Range { const char* key; float low, high, normal; };
    /** STRIP_LIMITS and makeStrip() in assets/js/music-daw-project.js. */
    static constexpr Range ranges[numValues] {
        { "trim", -20, 20, 0 }, { "lo", -15, 15, 0 }, { "loF", 30, 450, 100 }, { "mid", -15, 15, 0 }, { "midF", 200, 5000, 1000 }, { "midQ", 0.3f, 8, 1 },
        { "upper", -15, 15, 0 }, { "upperF", 600, 12000, 3000 }, { "upperQ", 0.3f, 8, 1 }, { "hi", -15, 15, 0 }, { "hiF", 1500, 18000, 8000 },
        { "cutoff", 40, 20000, 20000 }, { "resonance", 0.3f, 6, 0.707f } };

    struct Settings
    {
        std::array<float, numValues> value {};
        GuitarAmp::State amp;
        Pedalboard::State board;
        LiveChoir::Settings choir;
        bool phase = false, lowCut = false, eqOn = true, lowpass = false;
        Settings()    { for (size_t i = 0; i < numValues; ++i) value[i] = ranges[i].normal; }
        explicit Settings (const juce::var& strip) : Settings()
        {
            for (size_t i = 0; i < numValues; ++i)
                if (const auto v = strip[ranges[i].key]; ! v.isVoid() && std::isfinite ((double) v)) value[i] = juce::jlimit (ranges[i].low, ranges[i].high, (float) (double) v);
            phase = strip["phase"]; lowCut = strip["hpf"]; lowpass = strip["lowpass"];
            eqOn = ! strip.hasProperty ("eqOn") || (bool) strip["eqOn"];
        }
    };

    explicit ChannelStrip (te::PluginCreationInfo info) : Plugin (info) {}
    ~ChannelStrip() override                                { notifyListenersOfDeletion(); }
    static const char* getPluginName()                      { return "Channel strip"; }
    static inline const char* xmlTypeName = "musicLabStrip";
    static juce::ValueTree create()                         { juce::ValueTree v (te::IDs::PLUGIN); v.setProperty (te::IDs::type, xmlTypeName, nullptr); return v; }

    /** From the message thread; the sound glides there in a few milliseconds, so turning a knob doesn't click. */
    void use (const Settings& s)                            { const juce::SpinLock::ScopedLockType sl (lock); wanted = s; }

    /** How much the EQ lifts or cuts one frequency, in dB, for drawing the curve. */
    static double response (const Settings& s, double hz, double rate)
    {
        if (! s.eqOn && ! s.lowCut) return 0;
        double gain = 1;
        const auto all = design (s, rate);
        for (size_t i = 0; i < all.size(); ++i)
            if (used (s, i)) gain *= all[i].getMagnitudeForFrequency (hz, rate);
        return juce::Decibels::gainToDecibels (gain, -60.0);
    }

    /** The pitch Live Choir hears on this channel now, or 0. */
    double choirHears() const                               { return choir.heard(); }

    juce::String getName() const override                   { return getPluginName(); }
    juce::String getPluginType() override                   { return xmlTypeName; }
    juce::String getSelectableDescription() override        { return getPluginName(); }
    bool takesMidiInput() override                          { return true; }
    bool takesAudioInput() override                         { return true; }
    bool producesAudioWhenNoAudioInput() override           { return false; }
    int getNumOutputChannelsGivenInputs (int n) override    { return n; }
    void initialise (const te::PluginInitialisationInfo& i) override
    {
        choir.reset();
        amp.reset();
        rate = i.sampleRate;
        { const juce::SpinLock::ScopedLockType sl (lock); now = wanted; }
        board.prepare (rate,now.board);
        gain = (now.phase ? -1.0f : 1.0f) * juce::Decibels::decibelsToGain (now.value[trim]);
        for (auto& channel : filters) for (auto& f : channel) f.reset();
        setFilters();
    }
    void deinitialise() override {}
    void applyToBuffer (const te::PluginRenderContext& c) override
    {
        if (c.destBuffer == nullptr || c.destBuffer->getNumChannels() < 1) return;
        Settings to = now;
        if (const juce::SpinLock::ScopedTryLockType sl (lock); sl.isLocked()) to = wanted;

        bool moved = to.lowCut != now.lowCut || to.eqOn != now.eqOn || to.lowpass != now.lowpass;
        const float step = 1.0f - std::exp (-(float) c.bufferNumSamples / (float) (0.015 * rate));
        for (size_t i = 0; i < numValues; ++i)
        {
            auto& v = now.value[i];
            if (v == to.value[i]) continue;
            v = std::abs (to.value[i] - v) < 1.0e-3f * (ranges[i].high - ranges[i].low) ? to.value[i] : v + (to.value[i] - v) * step;
            moved = true;
        }
        now.amp = to.amp;
        now.board = to.board;
        now.phase = to.phase; now.lowCut = to.lowCut; now.eqOn = to.eqOn; now.lowpass = to.lowpass;
        if (moved) setFilters();

        const float next = (now.phase ? -1.0f : 1.0f) * juce::Decibels::decibelsToGain (now.value[trim]);
        c.destBuffer->applyGainRamp (c.bufferStartSample, c.bufferNumSamples, gain, next);
        gain = next;
        for (int ch = 0; ch < juce::jmin (2, c.destBuffer->getNumChannels()); ++ch)
            for (size_t i = 0; i < filters[0].size(); ++i)
                if (used (now, i)) filters[(size_t) ch][i].processSamples (c.destBuffer->getWritePointer (ch, c.bufferStartSample), c.bufferNumSamples);
        choir.render (c.destBuffer->getWritePointer (0,c.bufferStartSample),
                      c.destBuffer->getNumChannels()>1 ? c.destBuffer->getWritePointer (1,c.bufferStartSample) : nullptr,
                      c.bufferNumSamples,rate,to.choir);
        if (! now.board.after) board.render (now.board,rate,c);
        amp.render (now.amp, rate, c);
        if (now.board.after) board.render (now.board,rate,c);
    }

private:
    LiveChoir choir;
    GuitarAmp amp;
    Pedalboard board;
    using Shape = juce::IIRCoefficients;
    struct Curve : Shape { double getMagnitudeForFrequency (double hz, double rate) const
    {
        const std::complex<double> z = std::polar (1.0, -juce::MathConstants<double>::twoPi * hz / rate);
        const auto* k = coefficients;           // b0 b1 b2 a1 a2
        return std::abs (((double) k[0] + (double) k[1] * z + (double) k[2] * z * z) / (1.0 + (double) k[3] * z + (double) k[4] * z * z));
    } };

    /** Low cut, low shelf, two bells, high shelf, then two low-passes. */
    static std::array<Curve, 7> design (const Settings& s, double rate)
    {
        const auto hz = [&] (float f) { return juce::jmin ((double) f, rate * 0.49); };
        const auto by = [&] (int i) { return juce::Decibels::decibelsToGain (s.value[(size_t) i]); };
        constexpr double shelf = juce::MathConstants<double>::sqrt2 / 2;
        return { Curve { Shape::makeHighPass (rate, 80.0, std::pow (10.0, 0.707 / 20)) },      // Web Audio counts this Q in dB
                 Curve { Shape::makeLowShelf (rate, hz (s.value[loF]), shelf, by (lo)) },
                 Curve { Shape::makePeakFilter (rate, hz (s.value[midF]), s.value[midQ], by (mid)) },
                 Curve { Shape::makePeakFilter (rate, hz (s.value[upperF]), s.value[upperQ], by (upper)) },
                 Curve { Shape::makeHighShelf (rate, hz (s.value[hiF]), shelf, by (hi)) },
                 Curve { Shape::makeLowPass (rate, hz (s.value[cutoff]), s.value[resonance]) },
                 Curve { Shape::makeLowPass (rate, hz (s.value[cutoff]), shelf) } };
    }
    static bool used (const Settings& s, size_t filter)
    {
        constexpr int gains[] { -1, lo, mid, upper, hi };
        if (filter == 0) return s.lowCut;
        return s.eqOn && (filter > 4 ? s.lowpass : s.value[(size_t) gains[filter]] != 0);
    }
    void setFilters()
    {
        const auto all = design (now, rate);
        for (auto& channel : filters) for (size_t i = 0; i < all.size(); ++i) channel[i].setCoefficients (all[i]);
    }

    juce::SpinLock lock;
    Settings wanted, now;
    double rate = 44100;
    float gain = 1;
    std::array<std::array<juce::IIRFilter, 7>, 2> filters;
};
