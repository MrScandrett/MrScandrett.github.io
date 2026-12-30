// c++ -std=c++20 -O2 tests/tape-machine.cpp -o /tmp/tape && /tmp/tape
#include "../src/TapeMachine.h"
#include "../src/FilteredDrive.h"
#include <vector>
#include <cassert>
#include <cstdio>

int main()
{
    using T = TapeMachine;
    using Samples = std::vector<float>;
    constexpr double tau = 6.283185307179586;
    puts ("Rate Hz,Factor,Speed ips,Drive dB,Bias percent,Tone Hz,Gain dB,H3 dBc");
    for (int rate : {44100,48000,96000})
    for (int factor : {1,2,4,8})
    {
        T::Settings s;
        Samples src(rate/2);
        auto signal = [&](int hz) {
            for (int i=0;i<int(src.size());++i) src[i]=float(.5*std::sin(tau*i*hz/rate));
        };
        auto run = [&](int block,int oversample) {
            T unit;
            FilteredDrive filters;
            auto a=src,b=src;
            for (int i=0;i<int(a.size());i+=block)
                filters.run (a.data()+i,b.data()+i,std::min(block,int(a.size())-i),oversample,
                    [&](float* l,float* r,int n) { unit.render(l,r,n,rate*oversample,s); });
            for (auto x:a) assert(std::isfinite(x));
            return std::make_pair(a,b);
        };
        signal(1000);
        assert(run(64,1).first==src);
        s.on=true;
        s.value[T::mix]=0;
        assert(run(64,1).first==src);
        s.value[T::mix]=1;
        const auto steady=run(128,factor);
        s.value[T::wow]=100;
        const auto slow=run(128,factor);
        assert(slow!=steady && slow.first==slow.second);
        s.value[T::flutter]=100;
        const auto both=run(128,factor);
        assert(both!=slow && both.first==both.second);
        s.value[T::hiss]=-60;
        auto noisy=run(128,factor);
        assert(noisy.first!=noisy.second && noisy==run(37,factor));
        signal(0);
        double power=0;
        const auto silenceNoise=run(128,factor).first; for(auto x:silenceNoise) power+=x*x;
        assert(power/src.size()>3e-7 && power/src.size()<2e-6);
        s=T::Settings{};
        s.on=true;
        assert(run(128,factor).first==src);
        for (int speed : {0,1,2})
        for (int drive : {6,18})
        for (int bias : {-50,0,50})
        for (int hz : {40,72,116,1000,12000})
        {
            signal(hz);
            s.value[T::speed]=speed;
            s.value[T::drive]=drive;
            s.value[T::bias]=bias;
            auto out=run(128,factor).first;
            auto level=[&](int f) {
                double re=0,im=0;
                for(int i=rate/4;i<rate/2;++i)
                {
                    re+=out[i]*std::cos(tau*f*i/rate);
                    im+=out[i]*std::sin(tau*f*i/rate);
                }
                return 20*std::log10(std::hypot(re,im)*16/rate);
            };
            const double gain=level(hz);
            assert(std::isfinite(gain) && gain<3 && gain>-20);
            std::printf("%d,%d,%.1f,%d,%d,%d,%.3f,",rate,factor,7.5*(1<<speed),drive,bias,hz,gain);
            if(3*hz<rate/2) std::printf("%.3f",level(3*hz)-gain);
            puts("");
        }
    }
}
