#include "../src/EngineerAnalysis.h"
#include <cassert>
#include <iostream>
#include <string>
using studioEngineer::Listening;
int main(){
    const float x[]{-120,-20,-40,-70},y[]{-120,-24,-15,-70};
    assert(studioEngineer::maskingBin(x,y,1,3)==1);
    assert(studioEngineer::maskingBin(x,y,2,3)==0);
    for(int rate:{44100,48000,96000}){
        Listening a(rate);
        auto tone=[&](double level,int sign){
            for(int i=0;i<rate;++i){
                double x=level*std::sin(2*std::acos(-1.)*1000*i/rate);
                a.push(x,sign*x);
            }
        };
        tone(.5,1);
        assert(std::abs(a.crest-3.01)<.03 && a.meter.rho>.99);
        assert(std::abs(a.truePeak-.5)<.001 && std::isfinite(a.meter.moment));
        float bins[1100]{};
        bins[8]=1;
        a.spectrum(bins,1100,10);
        assert(a.lowShare==1 && a.focusHz==80 && std::string(a.cue(false))=="Bass dominates");
        assert(std::string(a.cue(true))=="Check vocal clarity");
        bins[8]=0;bins[700]=1;
        a.spectrum(bins,1100,10);
        assert(std::string(a.cue(true))=="Listen for sharp S sounds");
        tone(.5,-1);
        assert(a.meter.rho<-.99 && std::string(a.cue(false))=="Check cancellation in mono");
        for(int i=0;i<rate;++i)a.push(i%4<2?.8:-.8,0);
        assert(a.truePeak>1 && std::string(a.cue(false))=="Peak at or above full scale");
        tone(0,1);
        assert(a.truePeak==0 && std::string(a.cue(true))=="Quiet");
        a.push(NAN,0);
        assert(a.invalid);
    }
    std::cout<<"Listening checks passed at 44.1, 48 and 96 kHz\n";
}
