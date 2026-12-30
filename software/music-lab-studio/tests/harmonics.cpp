// c++ -std=c++20 -O2 tests/harmonics.cpp -o /tmp/studio-harmonics && /tmp/studio-harmonics
#include "../src/TubePre.h"
#include "../src/FilteredDrive.h"
#include <algorithm>
#include <cstdio>
#include <vector>

// Coherent bins, with one second for filters to settle. Remove DC and every
// in-band harmonic. The residual also includes noise and numerical error.
int main()
{
    constexpr int n = 16384;
    const double tau = 2 * std::acos (-1.);
    std::printf ("Rate,Hz,Drive dB,Factor,Model,H2 dBc,H3 dBc,Residual dBc\n");
    for (int rate : { 44100, 48000, 96000 })
        for (int hz : { 1000, 7000 })
            for (int drive : { 0, 12, 24 })
            for (int factor : { 1, 2, 4, 8 })
            for (int mode : { 0, 1, 2 })
            {
                const int bin = int (std::round (double (hz) * n / rate)) | 1;
                const double step = tau * bin / n;
                std::vector<float> x (rate + n);
                for (int i = -rate; i < n; ++i) x[rate+i] = float (0.5 * std::sin (step*i));
                TubePre pre;
                TubePre::Settings settings;
                settings.on = true;
                settings.value[0] = drive;
                settings.value[TubePre::model] = mode;
                FilteredDrive bank;
                bank.run (x.data(), nullptr, rate+n, factor, [&] (float* l, float* r, int frames) {
                    pre.render (l, r, frames, rate*factor, settings, factor > 1);
                });
                std::vector<double> residual (x.begin()+rate, x.end());
                double power[4] {};
                for (int h = 0; h * bin < n/2; ++h)
                {
                    double re = 0, im = 0;
                    for (int i = 0; i < n; ++i)
                    {
                        re += residual[i] * std::cos (step*i*h);
                        im += residual[i] * std::sin (step*i*h);
                    }
                    const double scale = (h ? 2. : 1.) / n;
                    if (h < 4) power[h] = (re*re+im*im)*scale/n;
                    for (int i = 0; i < n; ++i)
                        residual[i] -= scale*(re*std::cos (step*i*h)+im*std::sin (step*i*h));
                }
                double rest = 0;
                for (auto v : residual) rest += v*v/n;
                if (! std::isfinite (rest) || ! (power[1] > 1.e-8)) return 1;
                auto db = [&] (double v) { return 10*std::log10 (std::max (1.e-20, v/power[1])); };
                std::printf ("%d,%.1f,%d,%d,%s,%.1f,%.1f,%.1f\n", rate, double (bin)*rate/n, drive, factor, mode == 0 ? "Classic" : mode == 1 ? "Dynamic" : "Dynamic + ADAA", db (power[2]), db (power[3]), db (rest));
            }
}
