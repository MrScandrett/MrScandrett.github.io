#pragma once
#include <cmath>

// Two inverting, biased triodes. Approximate the bridged tone networks
// with shelves. C4 and C9 remove bias between stages and at the output.
struct TubePre
{
    static constexpr const char* keys[] { "drive", "treble", "bass", "output", "wet" };
    static constexpr double low[] { 0,-10,-10,-24,0 }, high[] { 24,10,10,6,1 };
    struct Settings { double value[5] { 6,0,0,0,1 }; bool on = false; };
    struct Channel
    {
        double prev{}, input{}, top{}, inter{}, bottom{}, dc{};
        static double lp (double x, double& state, double a) { return state += a * (x-state); }
        static double valve (double x)
        {
            return (std::tanh (.28) - std::tanh (x + .28)) / .92553;
        }
    } ch[2];
    bool fresh = true;
    double gain[5]{};
    void render (float* l, float* r, int n, double rate, const Settings& s, bool filtered = false)
    {
        if (! s.on) { *this = TubePre{}; return; }
        // Legacy sessions use the original midpoint pair. The filtered path
        // receives samples at the actual internal rate, one step per sample.
        if (filtered) rate *= 0.5;
        auto pole = [rate] (double hz) { return 1 - std::exp (-3.14159265359 * hz / rate); };
        const double hp = pole (15), treble = pole (3200), bass = pole (160), block = pole (7);
        double target[5];
        for (int k=0;k<4;++k) target[k] = std::pow (10., s.value[k]/20);
        target[3] /= target[0];
        target[4] = s.value[4];
        const double smooth = pole (32);
        for (int i=0;i<n;++i)
        {
            for (int k=0;k<5;++k) gain[k] = fresh ? target[k] : gain[k]+smooth*(target[k]-gain[k]);
            fresh = false;
            for (int c=0;c<(r ? 2 : 1);++c)
            {
                auto& a = ch[c];
                auto& sample = (c ? r : l)[i];
                auto step = [&] (double x)
                {
                    x -= Channel::lp (x,a.input,hp);
                    x += (gain[1]-1)*(x-Channel::lp (x,a.top,treble));
                    x = Channel::valve (gain[0]*x);
                    x -= Channel::lp (x,a.inter,block);
                    x += (gain[2]-1)*Channel::lp (x,a.bottom,bass);
                    x = Channel::valve (x);
                    return x-Channel::lp (x,a.dc,block);
                };
                if (filtered)
                {
                    sample += float (gain[4]*(gain[3]*step (sample)-sample));
                    continue;
                }
                const double mid = step ((a.prev+sample)*.5);
                a.prev = sample;
                const double end = step (sample);
                sample += float (gain[4]*(gain[3]*(mid+end)*.5-sample));
            }
        }
    }
};
