#pragma once
#include "AnalogCurve.h"

// Two inverting, biased triodes. Approximate the bridged tone networks
// with shelves. C4 and C9 remove bias between stages and at the output.
struct TubePre
{
    enum { bias = 5, shift, sag, recovery, core, model, count };
    static constexpr const char* keys[] { "drive", "treble", "bass", "output", "wet", "studioBias", "studioShift", "studioSag", "studioRecovery", "studioCore", "studioModel" };
    static constexpr double low[] { 0,-10,-10,-24,0,-100,0,0,30,0,0 }, high[] { 24,10,10,6,1,100,100,100,600,100,2 };
    struct Settings { double value[count] { 6,0,0,0,1,35,30,35,180,0,0 }; bool on = false; };
    struct Channel
    {
        AnalogCurve first, second;
        double cathode = 0;
        // Normalized output transformer approximation. A leaky integrator
        // weights low frequencies. A play operator retains magnetization
        // inside a dead band until flux reverses far enough to move it.
        double flux = 0, memory = 0;
        double transformer (double x, double amount, double coefficient)
        {
            if (amount == 0) { flux = memory = 0; return x; }
            lp (x, flux, coefficient);
            memory = std::clamp (memory, flux-.045, flux+.045);
            const double field = amount * (2.8*flux + 1.4*memory);
            return x / std::sqrt (1 + field*field);
        }
        double prev{}, input{}, top{}, inter{}, bottom{}, dc{};
        static double lp (double x, double& state, double a) { return state += a * (x-state); }
        static double valve (double x)
        {
            return (std::tanh (.28) - std::tanh (x + .28)) / .92553;
        }
    } ch[2];
    bool fresh = true;
    double gain[count]{};
    double supply = 0, anti = 0;
    static double triode (AnalogCurve& curve, double x, double offset, double rail, double aa)
    {
        const double idle = std::tanh (offset);
        return rail * (idle - curve.process (x/rail, offset, aa)) / (1-idle*idle);
    }
    void render (float* l, float* r, int n, double rate, const Settings& s, bool filtered = false)
    {
        if (! s.on) { *this = TubePre{}; return; }
        // Legacy sessions use the original midpoint pair. The filtered path
        // receives samples at the actual internal rate, one step per sample.
        const double hz = rate;
        if (filtered) rate *= 0.5;
        auto pole = [rate] (double hz) { return 1 - std::exp (-3.14159265359 * hz / rate); };
        const double hp = pole (15), treble = pole (3200), bass = pole (160), block = pole (7);
        double target[count] {};
        const double magnetize = pole (85);
        target[core] = .01*s.value[core];
        target[bias] = s.value[bias]*.008;
        target[shift] = s.value[shift]*.004;
        target[sag] = s.value[sag]*.005;
        target[model] = s.value[model] >= .5 ? 1 : 0;
        const double aa = s.value[model] >= 1.5 ? 1 : 0;
        const double charge = -std::expm1 (-1/(.008*hz));
        const double release = -std::expm1 (-1000/(hz*std::clamp (s.value[recovery],30.,600.)));
        const double cathodeRate = -std::expm1 (-1/(.035*hz));
        for (int k=0;k<4;++k) target[k] = std::pow (10., s.value[k]/20);
        target[3] /= target[0];
        target[4] = s.value[4];
        const double smooth = pole (32);
        for (int i=0;i<n;++i)
        {
            for (int k=0;k<count;++k) gain[k] = fresh ? target[k] : gain[k]+smooth*(target[k]-gain[k]);
            anti = fresh ? aa : anti + smooth*(aa-anti);
            if (std::abs (gain[model]-target[model]) < 1.e-7) gain[model] = target[model];
            if (gain[core] < 1.e-7 && target[core] == 0) gain[core] = 0;
            if (std::abs (anti-aa) < 1.e-7) anti = aa;
            fresh = false;
            // Stereo-linked supply load, independent cathode memory per channel.
            const double peak = gain[0]*std::max (std::abs (l[i]), r ? std::abs (r[i]) : 0.f);
            const double load = peak/(1+peak);
            supply += (load-supply)*(load > supply ? charge : release);
            const double rail = 1-gain[sag]*supply;
            const double blend = gain[model];
            for (int c=0;c<(r ? 2 : 1);++c)
            {
                auto& a = ch[c];
                auto& sample = (c ? r : l)[i];
                const double drive = gain[0]*std::abs (sample);
                a.cathode += cathodeRate*(drive/(1+drive)-a.cathode);
                const double offset = gain[bias]-gain[shift]*a.cathode;
                auto valve = [&] (AnalogCurve& curve, double x, double b)
                {
                    if (blend == 0) { curve.ready = false; return Channel::valve (x); }
                    const double y = triode (curve, x, b, rail, anti);
                    if (blend == 1) return y;
                    const double old = Channel::valve (x);
                    return old + blend*(y-old);
                };
                auto step = [&] (double x)
                {
                    x -= Channel::lp (x,a.input,hp);
                    x += (gain[1]-1)*(x-Channel::lp (x,a.top,treble));
                    x = valve (a.first, gain[0]*x, offset);
                    x -= Channel::lp (x,a.inter,block);
                    x += (gain[2]-1)*Channel::lp (x,a.bottom,bass);
                    x = valve (a.second, x, .55*offset);
                    x = a.transformer (x, gain[core], magnetize);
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
