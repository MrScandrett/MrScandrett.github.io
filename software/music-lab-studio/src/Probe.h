#pragma once
#include "Common.h"

/** Measures the sound at one point of a channel: the audio thread calls measure(), the message thread read() and clear().
    "Over" means past full scale (0 dBFS). Plugins pass that along in whole, but it is where many of them, and every converter, distort. */
class Probe
{
public:
    std::atomic<bool> monitorStereo {false};
    std::atomic<float> stereo {2.f};
    float correlation() const {return still>6?2.f:stereo.load(relaxed);}
    double leftPower=0,rightPower=0,crossPower=0;
    // Audio thread. One channel may be given twice.
    void measure (const float* l, const float* r, int count, double rate)
    {
        if(monitorStereo.load(relaxed) && count>0 && rate>0){
            double ll=0,rr=0,lr=0;
            for(int i=0;i<count;++i){ll+=l[i]*l[i];rr+=r[i]*r[i];lr+=l[i]*r[i];}
            const double a=1-std::exp(-count/(.15*rate));
            leftPower+=a*(ll/count-leftPower);
            rightPower+=a*(rr/count-rightPower);
            crossPower+=a*(lr/count-crossPower);
            stereo.store(ll>1e-10 && rr>1e-10 && leftPower*rightPower>0 ? (float)juce::jlimit(-1.,1.,crossPower/std::sqrt(leftPower*rightPower)):2.f,relaxed);
        }
        const float* in[] { l, r };
        const float follow = 1.0f - std::exp (-1.0f / (float) (0.065 * rate));      // a VU needle gets to 99% in 0.3 s
        float top[2] {}, mean[2] { average[0].load (relaxed), average[1].load (relaxed) };
        int over = 0;
        for (int i = 0; i < count; ++i)
        {
            bool now = false;
            for (int ch : { 0, 1 })
            {
                const float x = std::abs (in[ch][i]);
                top[ch] = juce::jmax (top[ch], x);
                mean[ch] += (x - mean[ch]) * follow;
                now = now || x >= 1.0f;
            }
            if (now) { if (calm > rate * 0.1) ++over; calm = 0; }                   // one loud moment counts once
            else calm += 1;
        }
        for (int ch : { 0, 1 })
        {
            average[ch].store (std::isfinite (mean[ch]) ? mean[ch] : 0.0f, relaxed);
            for (float was = loudest[ch].load (relaxed); top[ch] > was && ! loudest[ch].compare_exchange_weak (was, top[ch], relaxed);) {}
        }
        if (over > 0) overs.fetch_add (over, relaxed);
        blocks.fetch_add (1, relaxed);
    }

    // Message thread, 30 times a second.
    void read()
    {
        const auto count = blocks.load (relaxed);
        still = count == seen ? still + 1 : 0;
        seen = count;
        for (int ch : { 0, 1 })
        {
            const float now = juce::Decibels::gainToDecibels (loudest[ch].exchange (0, relaxed));
            peak[ch] = juce::jmax (now, peak[ch] - 1.5f, -100.0f);
            highest = juce::jmax (highest, now);
            // Full scale here is the loudest sine wave, so a sine that peaks at -18 dBFS reads -18.
            const float mean = still > 6 ? -100.0f : juce::Decibels::gainToDecibels (average[ch].load (relaxed) * juce::MathConstants<float>::halfPi);
            level[ch] = juce::jmax (mean, level[ch] - 3.0f, -100.0f);
        }
        clips += overs.exchange (0, relaxed);
    }
    void clear()
    {
        overs = 0;
        for (auto& l : loudest) l = 0;
        peak[0] = peak[1] = highest = -100;
        clips = 0;
    }

    enum class Heat { silent, fine, hot, over };
    static constexpr float hotFrom = -6;
    /** For the lights: `over` stays until clear(). */
    Heat heat() const
    {
        const float now = juce::jmax (peak[0], peak[1]);
        return clips > 0 ? Heat::over : now >= hotFrom ? Heat::hot : now > -60 ? Heat::fine : Heat::silent;
    }

    float peak[2] { -100, -100 };       // dBFS, falling back slowly
    float level[2] { -100, -100 };      // as a VU meter averages it, in dBFS
    float highest = -100;               // since clear()
    int clips = 0;

private:
    static constexpr auto relaxed = std::memory_order_relaxed;
    std::atomic<float> average[2] {}, loudest[2] {};
    std::atomic<int> overs { 0 };
    std::atomic<juce::uint32> blocks { 0 };
    double calm = 1.0e9;
    juce::uint32 seen = 0;
    int still = 0;
};
