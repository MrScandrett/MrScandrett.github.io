#pragma once
#include <cmath>
#include <cstdint>

// A channel or post-sum stereo line stage. No shared audio between tracks.
struct ConsoleSum
{
    static constexpr const char* keys[] { "drive", "bleed", "spread", "trim", "wet" };
    static constexpr double low[] {0,-90,0,-18,0}, high[] {24,-30,100,12,1};
    struct Settings
    {
        double value[5] {6,-60,35,0,1};
        uint32_t identity = 0;
        bool on = false;
    };
    double tone[2]{}, coupling[2]{}, gain[5]{};
    bool fresh = true;
    static double tolerance (uint32_t id, unsigned part)
    {
        uint32_t x = id + 0x9e3779b9u*(part+1);
        x ^= x >> 16;
        x *= 0x7feb352du;
        x ^= x >> 15;
        return (x & 65535u)/32767.5 - 1;
    }
    void render (float* l, float* r, int n, double rate, const Settings& s)
    {
        if (!s.on) { *this = {}; return; }
        auto db = [] (double v) { return std::pow (10., v/20.); };
        auto pole = [rate] (double hz) { return -std::expm1 (-6.28318530718*hz/rate); };
        const double target[] { .5*db(s.value[0]), s.value[1]<=-90 ? 0 : db(s.value[1]),
                                .01*s.value[2], db(s.value[3]), s.value[4] };
        const double smoothing = pole (30), bleed = pole (6500), shelf = pole (3300);
        double resistor[2], capacitor[2];
        for (unsigned c=0;c<2;++c)
        {
            resistor[c] = .025*tolerance (s.identity,2*c);
            capacitor[c] = .06*tolerance (s.identity,2*c+1);
        }
        for (int i=0;i<n;++i)
        {
            for (int j=0;j<5;++j)
                gain[j] = fresh ? target[j] : gain[j]+smoothing*(target[j]-gain[j]);
            fresh = false;
            const double x[] {l[i], r ? r[i] : 0.f};
            const int channels = r ? 2 : 1;
            for (int c=0;c<channels;++c) coupling[c] += bleed*(x[c]-coupling[c]);
            for (int c=0;c<channels;++c)
            {
                const double a = x[c] + (r ? gain[1]*coupling[1-c] : 0);
                tone[c] += shelf*(a-tone[c]);
                const double v = a + gain[2]*(resistor[c]*a + capacitor[c]*(a-tone[c]));
                const double wet = gain[3]*std::tanh (gain[0]*v)/gain[0];
                (c ? r : l)[i] = float (x[c]+gain[4]*(wet-x[c]));
            }
        }
    }
};
