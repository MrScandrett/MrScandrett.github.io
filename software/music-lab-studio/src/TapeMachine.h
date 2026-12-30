#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

struct TapeMachine
{
    enum { drive, bias, bump, trim, mix, wow, flutter, hiss, speed, count };
    static constexpr const char* keys[] { "drive","bias","bump","trim","wet","wow","flutter","hiss","speed" };
    static constexpr double low[] {0,-100,0,-24,0,0,0,-100,0}, high[] {24,100,6,12,1,100,100,-40,2};
    struct Settings
    {
        double value[count] {6,0,2,0,1,0,0,-100,1};
        uint32_t identity = 0;
        bool on = false;
    };
    static constexpr int size = 8192;
    float line[2][size]{};
    struct Channel { double band{}, bass{}, treble{}, noise{}; } ch[2];
    double gain[count]{}, phase{}, fast{}, tone{};
    int pos = 0, filled = 0;
    uint32_t seed = 0;
    void reset()
    {
        ch[0] = ch[1] = {};
        pos = filled = 0;
        phase = fast = 0;
    }
    void render (float* l, float* r, int n, double rate, const Settings& s)
    {
        if (!s.on) { reset(); return; }
        constexpr double tau = 6.283185307179586;
        auto db = [](double x) { return std::pow (10.,x/20); };
        auto pole = [rate](double f) { return -std::expm1 (-tau*f/rate); };
        const auto& v = s.value;
        const int ips = std::clamp (int(v[speed]+.5),0,2);
        const double center[] {42,72,115}, cutoff[] {9000,15500,24000};
        const double target[count] { .5*db(v[drive] + .035*v[bias]), .01*v[bias],
            db(v[bump])-1, db(v[trim]), v[mix], v[wow]*.000012*rate, v[flutter]*.00000065*rate,
            v[hiss]<=-100 ? 0 : db(v[hiss]), std::tan (.5*tau*center[ips]/rate) };
        const double smooth = pole (20), noisePole = pole (8500);
        const double noiseScale = std::sqrt (3*(2-noisePole)/noisePole);
        const double top = pole (cutoff[ips]*db(-.04*v[bias]));
        if (!filled)
        {
            std::copy_n (target,count,gain);
            tone = top;
            seed = s.identity ^ 0xaf341209u;
        }
        for (int i=0;i<n;++i)
        {
            for (int j=0;j<count;++j) gain[j] += smooth*(target[j]-gain[j]);
            tone += smooth*(top-tone);
            // One transport for both channels. Zero motion reads the current sample.
            const double delay = std::min (double(size-2),gain[wow]*(1-std::cos(phase)) + gain[flutter]*(1-std::cos(fast)));
            phase += tau*.63/rate;
            fast += tau*8.7/rate;
            if (phase>=tau) phase-=tau;
            if (fast>=tau) fast-=tau;
            const int whole = int(delay);
            const double g = gain[speed], norm = 1/(1+g*(1+g));
            for (int c=0;c<(r?2:1);++c)
            {
                auto& a = ch[c];
                auto& sample = (c?r:l)[i];
                const double signal = std::tanh (gain[drive]*sample)/gain[drive];
                // Unit-peak state variable bandpass, mixed into playback EQ.
                const double band = norm*(a.band+g*(signal-a.bass));
                const double bass = a.bass+g*band;
                a.band = 2*band-a.band;
                a.bass = 2*bass-a.bass;
                a.treble += tone*(signal+gain[bump]*band-a.treble);
                line[c][pos] = float(a.treble);
                auto read = [&](int k) { return k<=filled ? line[c][(pos+size-k)%size] : 0.f; };
                const double x = read(whole);
                const double tape = x+(delay-whole)*(read(whole+1)-x);
                seed = 1664525u*seed+1013904223u;
                a.noise += noisePole*((double(seed)/2147483648.-1)*noiseScale-a.noise);
                const double wet = gain[trim]*(tape+gain[hiss]*a.noise);
                sample = float(sample+gain[mix]*(wet-sample));
            }
            pos = (pos+1)%size;
            filled = std::min (size-1,filled+1);
        }
    }
};
