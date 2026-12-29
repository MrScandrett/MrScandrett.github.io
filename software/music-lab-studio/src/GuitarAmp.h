#pragma once
#include "Common.h"

// Matches browser-guitar-amp in music-hardware-vst.js. One native slot per strip.
struct GuitarAmp
{
    struct Voice { const char* name; double cut, centre, cabinet, drive; std::array<double,5> defaults; };
    static constexpr Voice voices[] {
        {"Coast Clean",65,480,5800,1.3,{2,6,3,6,7}},
        {"Copper Chime",95,1250,5500,2,{4,4,6,7,5}},
        {"Gold Crunch",110,850,4500,3,{6,5,7,5,4}},
        {"Iron Lead",145,620,3900,6,{8,7,3,6,4}}
    };
    static constexpr const char* keys[] {"gain","bass","middle","treble","master"};
    static juce::var find (const juce::var& track)
    {
        if (auto* list = track["effects"].getArray())
            for (auto& e : *list) if (e["type"] == "browser-guitar-amp") return e;
        return {};
    }
    struct State
    {
        int model = 0;
        double wet = 0;
        std::array<double,5> values = voices[0].defaults;
        State() = default;
        explicit State (const juce::var& fx)
        {
            if (! fx.isObject()) return;
            const auto& p = fx["params"];
            model = juce::jlimit (0,3,juce::roundToInt (juce::jlimit (0.,3.,(double) p["model"])));
            wet = (bool) fx["bypass"] ? 0 : juce::jlimit (0.,1.,(double) fx.getProperty ("wet",1.));
            for (size_t i=0;i<5;++i) values[i] = juce::jlimit (0.,10.,(double) p.getProperty (keys[i],voices[0].defaults[i]));
        }
    };
    std::array<std::array<juce::IIRFilter,5>,2> filters;
    State last;
    double rate = 0;
    float drive = 0, master = 0;
    void reset() { rate = 0; for (auto& channel : filters) for (auto& f : channel) f.reset(); }
    void render (const State& s, double hz, const te::PluginRenderContext& c)
    {
        if (s.wet == 0) { if (rate != 0) reset(); return; }
        if (rate != hz || last.model != s.model || last.values != s.values)
        {
            using F = juce::IIRCoefficients;
            const auto& a = voices[s.model];
            const auto gain = [&s](size_t i) { return (float) std::pow (10.,(s.values[i]-5)/10); };
            const F shapes[] {F::makeHighPass (hz,a.cut), F::makeLowShelf (hz,180,.707,gain(1)),
                F::makePeakFilter (hz,a.centre,.8,gain(2)), F::makeHighShelf (hz,2400,.707,gain(3)),
                F::makeLowPass (hz,std::min (hz*.48,a.cabinet))};
            for (auto& channel : filters) for (size_t i=0;i<5;++i) channel[i].setCoefficients (shapes[i]);
            drive = (float) (a.drive * std::pow (10.,s.values[0]/10));
            master = (float) (s.values[4]*.06);
            last = s;
            rate = hz;
        }
        for (int ch=0;ch<juce::jmin (2,c.destBuffer->getNumChannels());++ch)
        {
            auto& f = filters[(size_t) ch];
            auto* x = c.destBuffer->getWritePointer (ch,c.bufferStartSample);
            for (int n=0;n<c.bufferNumSamples;++n)
            {
                float y = std::tanh (juce::jlimit (-3.f,3.f,drive*f[0].processSingleSampleRaw (x[n])));
                for (size_t i=1;i<5;++i) y = f[i].processSingleSampleRaw (y);
                x[n] += (float) s.wet * (master*y-x[n]);
            }
        }
    }
};
