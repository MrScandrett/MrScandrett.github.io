// Link against JUCE audio_basics and core.
#include "../src/GuitarAmp.h"
#include <cassert>
#include <cstdio>

int main()
{
    using namespace juce;
    const auto old = JSON::parse(R"({"params":{"model":1},"wet":1})");
    assert(GuitarAmp::State(old).placement.mic==0);
    const GuitarAmp::State loaded(JSON::parse(R"({"params":{"studioMic":3,"studioEdge":60,"studioAngle":45,"studioDistance":20}})"));
    assert((loaded.placement==CabinetMic::Placement{3,60,20,45}));
    for(double rate : {44100.,48000.,96000.,192000.})
    {
        CabinetMic direct;
        direct.configure({},rate,true);
        for(float x : {-.75f,0.f,.34f,.89f}) assert(direct.process(0,x)==x);
        auto rms=[&](CabinetMic::Placement placement, double frequency)
        {
            CabinetMic m;
            m.configure(placement,rate,true);
            double energy=0;
            for(int i=0;i<8192;++i)
            {
                const auto x=m.process(0,float(std::sin(i*frequency*6.283185307/rate)));
                energy+=x*x;
            }
            return std::sqrt(energy/8192);
        };
        assert(rms({1,0,5,0},4500)>rms({1,100,5,0},4500));
        assert(rms({1,0,5,0},4500)>rms({1,0,5,75},4500));
        assert(rms({3,0,1,0},85)>rms({3,0,100,0},85));
        assert(rms({4,0,5,0},5500)>rms({3,0,5,0},5500));
        GuitarAmp amp;
        for(const auto& patch:CabinetMic::presets)
        {
            GuitarAmp::State s;
            s.wet=1; s.model=patch.model; s.values=patch.knobs; s.placement=patch.placement;
            float left[4096],right[4096]{};
            for(int i=0;i<4096;++i) left[i]=float(.1*std::sin(i*.04)+.02*std::sin(i*.47));
            amp.render(s,rate,left,right,4096);
            double sum=0;
            for(int i=0;i<4096;++i)
            {
                assert(std::isfinite(left[i]) && right[i]==0);
                sum+=std::abs(left[i]);
            }
            assert(sum>1);
            s.wet=0;
            float dry=.234f;
            amp.render(s,rate,&dry,nullptr,1);
            assert(dry==.234f);
        }
        std::printf("Amp bank and placement checks passed at %.0f Hz\n", rate);
    }
}
