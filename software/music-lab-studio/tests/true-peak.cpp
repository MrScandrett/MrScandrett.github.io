#include "../src/LiveAnalysis.h"
#include <cassert>
#include <iostream>

int main(){
    for(int rate:{8000,44100,48000,96000,192000}) for(int ceiling:{-1,-2}){
        PeakEnvelope envelope(rate,ceiling);
        MixMeter before(rate),after(rate);
        LiveAnalysis live(rate);
        std::vector<double> samples(rate);
        for(int i=0;i<rate;++i){
            double x=.8*std::sin(std::acos(-1.)*(i*.5+.25))*std::sqrt(2.);
            if(i<rate/4)x=.05;
            if(i==rate-1)x=1.7;
            samples[i]=x;
            envelope.push(x,-x*.5);
            before.push(x,-x*.5);
            live.push(x,-x*.5);
        }
        assert(envelope.at(0)==1);
        envelope.prepare();
        assert(envelope.at(0)==1 && envelope.at(rate-1)*1.7<=std::pow(10.,ceiling/20.));
        for(int i=0;i<rate;++i){
            const auto x=samples[i]*envelope.at(i);
            after.push(x,-x*.5);
        }
        assert(after.truePeakDb()<=ceiling);
        assert(before.truePeakDb()>=before.peakDb());
        MixMeter burst(rate);
        for(int i=0;i<128;++i)burst.push(0,i%4<2?.8:-.8);
        assert(burst.peakDb()<-1.9 && burst.truePeakDb()>1);
        assert(live.peak>=1.7);
        std::cout<<rate<<" "<<ceiling<<" "<<after.truePeakDb()<<" dBTP\n";
    }
}
