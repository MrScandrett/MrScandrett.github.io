#pragma once
#include "Common.h"
#include "AnalogCurve.h"

// One serial board per track. Route digits identify pedals, from input to output.
struct Pedalboard
{
    static constexpr const char* type = "browser-pedalboard";
    static constexpr const char* names[] {"Honey Drive","Velvet Fuzz","Pulse Trem","Orbit Echo"};
    static constexpr const char* keys[] {"drive","tone","fuzz","level","rate","depth","time","repeat"};
    static constexpr const char* switches[] {"driveOn","fuzzOn","tremOn","echoOn"};
    static constexpr unsigned colours[] {0xffe5a939,0xffcf5974,0xff51c9ae,0xff74abeb};
    static juce::var find (const juce::var& track)
    {
        if (auto* list = track["effects"].getArray())
            for (auto& fx : *list) if (fx["type"] == type) return fx;
        return {};
    }
    struct State
    {
        std::array<float,8> values {4,6,5,4,4,6,4,4};
        std::array<bool,4> on {true,false,false,false};
        std::array<int,4> order {0,1,2,3};
        bool after = false, adaa = false;
        float wet = 0;
        State() = default;
        explicit State (const juce::var& track)
        {
            auto fx = find (track);
            if (! fx.isObject()) return;
            for (auto& e : *track["effects"].getArray())
            {
                if (e["type"] == type) break;
                if (e["type"] == "browser-guitar-amp") after = true;
            }
            const auto& p = fx["params"];
            adaa = (bool) p["studioADAA"];
            wet = (bool)fx["bypass"] ? 0 : juce::jlimit (0.f,1.f,(float)(double)fx.getProperty ("wet",1.));
            for (size_t i=0;i<8;++i) values[i] = juce::jlimit (0.f,10.f,(float)(double)p.getProperty (keys[i],values[i]));
            for (size_t i=0;i<4;++i) on[i] = (double)p.getProperty (switches[i],(int)on[i]) >= .5;
            int route = (int)p["route"], mask = 0;
            auto next = order;
            for (size_t i=4;i>0;--i)
            {
                int id = route%10-1;
                if (id<0 || id>3) return;
                mask |= 1<<id;
                next[i-1] = id;
                route /= 10;
            }
            if (mask==15 && route==0) order = next;
        }
    };
    juce::AudioBuffer<float> delay;
    int cursor = 0;
    double phase = 0, aa = 0;
    AnalogCurve driveCurve[2], fuzzCurve[2];
    float tone[2] {};
    std::array<float,4> mix {};
    void prepare (double hz, const State& s)
    {
        delay.setSize (2,(int)hz+1);
        delay.clear();
        aa = s.adaa ? 1 : 0;
        for (int c : {0,1}) { driveCurve[c] = {}; fuzzCurve[c] = {}; }
        cursor = 0; phase = 0; tone[0] = tone[1] = 0;
        for (size_t i=0;i<4;++i) mix[i] = s.on[i] ? 1.f : 0.f;
    }
    void render (const State& s, double hz, float* left, float* right, int frames)
    {
        if (s.wet<=0 || ! delay.getNumSamples())
        {
            for (int c : {0,1}) driveCurve[c].ready = fuzzCurve[c].ready = false;
            return;
        }
        const auto& v = s.values;
        const int length = delay.getNumSamples(), lag = (int)(hz*(.06+.055*v[6]));
        const float alpha = (float)(1-std::exp (-6.283185*(500+650*v[1])/hz));
        const auto step = (float)(1/(.005*hz));
        for (int n=0;n<frames;++n)
        {
            for (size_t i=0;i<4;++i) mix[i] = juce::jlimit (0.f,1.f,mix[i]+(s.on[i]?step:-step));
            aa = std::clamp (aa + (s.adaa ? step : -step), 0., 1.);
            const float trem = 1-v[5]*.05f*(1+(float)std::sin (phase));
            phase = std::fmod (phase+6.283185*(.5+.9*v[4])/hz,6.283185);
            for (int ch=0;ch<(right ? 2 : 1);++ch)
            {
                auto& sample = (ch ? right : left)[n];
                float x = sample;
                for (auto id : s.order)
                {
                    float y = x;
                    switch (id)
                    {
                        case 0:
                            tone[ch] += alpha*(.42f*(aa == 0 ? std::tanh (x*(1+1.5f*v[0])) : (float) driveCurve[ch].process (x*(1+1.5f*v[0]),0,aa))-tone[ch]);
                            y = tone[ch]; break;
                        case 1: y = (aa == 0 ? juce::jlimit (-1.f,1.f,x*(4+5*v[2])) : (float) fuzzCurve[ch].process (x*(4+5*v[2]),0,aa,true))*.07f*v[3]; break;
                        case 2: y *= trem; break;
                        case 3:
                            auto* line = delay.getWritePointer (ch);
                            float echo = line[(cursor+length-lag)%length];
                            line[cursor] = x*mix[3]+echo*.075f*v[7];
                            y += .45f*echo; break;
                    }
                    x += mix[(size_t)id]*(y-x);
                }
                sample += s.wet*(x-sample);
            }
            cursor = (cursor+1)%length;
        }
    }
};
