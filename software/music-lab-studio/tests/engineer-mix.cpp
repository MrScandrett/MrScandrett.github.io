#include "../src/EngineerMix.h"
#include <cassert>
#include <iostream>
using namespace studioEngineer;

static Measurement input(std::string name,double level,bool locked=false){
    Measurement m{{name,"mix","volume",name+" / Volume","gain",.8,0,1.2,locked},-120,{}};
    for(int i=0;i<60;++i)m.read(level);
    return m;
}
int main(){
    std::vector<Measurement> sources{input("Lead Vocal",-24),input("Keys",-12),input("Drums",-12),
                                     input("Locked",-3,true),input("Quiet",-75),input("master",-10)};
    auto mix=plan(sources,Mode::balance);
    assert(mix.size()==1&&mix[0].from.track=="Lead Vocal"&&mix[0].to>.8);
    assert(plan(sources,Mode::vocal).size()==1);
    assert(plan(sources,Mode::headroom).empty());
    sources[0].read(-5);
    assert(plan(sources,Mode::balance).empty());
    sources[0]=input("Lead Vocal",-24);
    sources.back()=input("master",1);
    mix=plan(sources,Mode::balance);
    assert(mix.size()==1&&mix[0].from.track=="master"&&mix[0].to<.8);
    assert(std::abs(20*std::log10(mix[0].to/.8)+6)<1e-6);
    sources.back().fader.locked=true;
    assert(plan(sources,Mode::headroom).empty());
    sources.back()=input("master",-9);
    sources[2]=input("Drums",-1);
    mix=plan(sources,Mode::stage);
    assert(mix.size()==2&&mix[1].to<.8);
    sources.back()=input("master",-100);
    assert(plan(sources,Mode::stage).empty());
    assert(!lead("Backing Vocals / Volume"));
    std::cout<<"Measured mix checks passed\n";
}
