#pragma once
#include <algorithm>
#include <cmath>

// Behavioral 1176LN. Q1 attenuates both channels together. The GR amp
// senses the preamp output upstream of R27, so makeup never drives it.
struct Fet76
{
    static constexpr const char* keys[] {"input","output","attackUs","releaseMs","wet","ratioIndex"};
    static constexpr double low[] {-18,-36,20,50,0,0}, high[] {36,18,800,1100,1,4};
    struct Settings { double value[6] {6,-3,400,180,1,0}; bool on=false; };
    double reduction{}, drive{}, makeup{}, mix{};
    int hold{};
    void render (float* l, float* r, int n, double rate, const Settings& s)
    {
        if (!s.on) { *this = {}; return; }
        const auto* p = s.value;
        constexpr double ratios[] {4,8,12,20,16};
        const int mode = int (p[5]+.5);
        const double slope = 1-1/ratios[mode], knee = mode==4 ? 1.5 : 5;
        const double input = std::pow (10.,p[0]/20), output = std::pow (10.,p[1]/20);
        if (!drive) { drive=input; makeup=output; mix=p[4]; }
        const double smooth = -std::expm1 (-200/rate);
        const double attack = -std::expm1 (-1e6/(rate*p[2]));
        const double release = -std::expm1 (-1000/(rate*p[3]));
        const int peakHold = int (.002*rate);
        for (int i=0;i<n;++i)
        {
            drive += smooth*(input-drive);
            makeup += smooth*(output-makeup);
            mix += smooth*(p[4]-mix);
            const double peak = std::max (std::abs(l[i]),r ? std::abs(r[i]) : 0.f)*drive;
            const double pre = drive*std::pow (10.,-reduction/20);
            // Normalize feedback error by ratio to keep even 20:1 stable
            // at sub-sample attack times. Soft knee around -18 dBFS.
            const double sensed = 20*std::log10 (std::max (1e-10,peak*pre/drive));
            const double over = sensed + (mode==4 ? 22 : 18);
            const double x = over+reduction;
            const double error = x>=knee ? slope*over-reduction/ratios[mode]
                : x<=-knee ? -reduction : slope*(x+knee)*(x+knee)/(4*knee)-reduction;
            if (error>0) { reduction += attack*error; hold=peakHold; }
            else if (hold>0) --hold;
            else reduction += release*error;
            const auto line = [&] (float dry)
            {
                double y = dry*pre*makeup;
                if (mode==4) y = std::tanh (2*y)*.5;
                return float (dry + mix*(y-dry));
            };
            l[i]=line(l[i]);
            if (r) r[i]=line(r[i]);
        }
    }
};
