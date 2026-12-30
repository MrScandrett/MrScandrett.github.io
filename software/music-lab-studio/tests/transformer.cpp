// c++ -std=c++20 -O2 tests/transformer.cpp -o /tmp/core && /tmp/core
#include "../src/TubePre.h"
#include "../src/FilteredDrive.h"
#include <cassert>
#include <vector>
#include <cstdio>

int main()
{
    TubePre::Channel up, down;
    up.transformer (.5,1,1);
    down.transformer (-.5,1,1);
    assert (up.transformer (.1,1,1) != down.transformer (.1,1,1));
    assert (up.transformer (.4,0,1) == .4 && up.memory == 0 && up.flux == 0);
    constexpr double tau = 6.283185307179586;
    puts ("Rate Hz,Factor,Core %,Low Hz,High Hz,Low dBFS,High dBFS,Low H3 dBc,High minus low dBc,High plus low dBc,High minus twice low dBc,High plus twice low dBc");
    for (int rate : {44100,48000,96000})
    for (int factor : {1,2,4,8})
    for (int low : {60,600})
    for (int core : {0,50,100})
    {
        constexpr int high = 7000;
        std::vector<float> x (2*rate);
        for (int i=0;i<2*rate;++i)
            x[i] = float (.4*std::sin (tau*low*i/rate)+.1*std::sin (tau*high*i/rate));
        TubePre::Settings s;
        s.on = true;
        s.value[TubePre::model] = 2;
        s.value[TubePre::core] = core;
        TubePre pre;
        FilteredDrive bank;
        bank.run (x.data(),nullptr,2*rate,factor,[&](float* l,float* r,int n) {
            pre.render (l,r,n,rate*factor,s,factor>1);
        });
        auto db = [&](int hz) {
            double a=0,b=0;
            for (int i=0;i<rate;++i)
            {
                a += x[rate+i]*std::sin (tau*hz*i/rate);
                b += x[rate+i]*std::cos (tau*hz*i/rate);
            }
            const double amp = 2*std::hypot (a,b)/rate;
            assert (std::isfinite (amp));
            return 20*std::log10 (std::max (amp,1.e-15));
        };
        const double lo=db(low), hi=db(high);
        assert (hi > -50 && lo > -40);
        std::printf ("%d,%d,%d,%d,%d,%.3f,%.3f,%.3f",rate,factor,core,low,high,lo,hi,db(3*low)-lo);
        for (int k : {-1,1,-2,2}) std::printf (",%.3f",db(high+k*low)-hi);
        puts ("");
    }
}
