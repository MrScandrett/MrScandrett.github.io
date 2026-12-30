// c++ -std=c++20 -O2 tests/console-sum.cpp -o /tmp/sum && /tmp/sum
#include "../src/ConsoleSum.h"
#include "../src/FilteredDrive.h"
#include <cassert>
#include <cstdio>
#include <vector>

int main()
{
    using Samples = std::vector<float>;
    puts ("Rate Hz,Factor,Tone Hz,Drive dB,Bleed dB,Tolerance %,Left gain dB,Right leakage dBc");
    for (int rate : {44100,48000,96000})
    for (int factor : {1,2,4,8})
    for (int hz : {100,1000,10000})
    {
        Samples source (rate/5), silence (source.size());
        for (int i=0;i<int(source.size());++i)
            source[i] = float (.5*std::sin (6.28318530718*hz*i/rate));
        ConsoleSum::Settings s;
        s.identity = 15;
        auto run = [&](int step, int oversample)
        {
            ConsoleSum unit;
            FilteredDrive filters;
            auto l=source, r=silence;
            for (int i=0;i<int(l.size());i+=step)
                filters.run (l.data()+i,r.data()+i,std::min (step,int(l.size())-i),oversample,
                    [&](float* a,float* b,int n) { unit.render (a,b,n,rate*oversample,s); });
            return std::make_pair (l,r);
        };
        assert (run (128,1).first == source);
        s.on = true;
        s.value[4] = 0;
        assert (run (64,1).first == source);
        s.value[4] = 1;
        s.value[1] = -90;
        assert (run (128,factor).second == silence);
        s.value[1] = -60;
        auto rms = [](const Samples& x) {
            double sum=0;
            for (size_t i=x.size()/2;i<x.size();++i) sum+=double(x[i])*x[i];
            return std::sqrt (2*sum/x.size());
        };
        for (int drive : {6,18})
        for (int spread : {0,35})
        {
            s.value[0]=drive;
            s.value[2]=spread;
            const auto pair=run (128,factor);
            assert (pair == run (37,factor));
            ++s.identity;
            assert ((pair == run (128,factor)) == (spread==0));
            --s.identity;
            const double gain=20*std::log10 (rms(pair.first)/rms(source));
            const double leak=20*std::log10 (rms(pair.second)/rms(pair.first));
            assert (gain<1 && gain>-15 && leak<-40 && leak>-80);
            std::printf ("%d,%d,%d,%d,-60,%d,%.3f,%.3f\n",rate,factor,hz,drive,spread,gain,leak);
        }
    }
}
