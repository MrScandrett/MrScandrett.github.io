#pragma once
#include <algorithm>
#include <array>
#include <cmath>

// Spectral approximations, not measured impulse responses. Fixed crossover
// frequencies let us smooth the band gains without moving filter poles.
struct CabinetMic
{
    struct Profile { const char* name; float body, presence, air, proximity; };
    static constexpr Profile profiles[] {
        {"Direct cabinet",0,0,0,0}, {"Dynamic / Bite",-1,3,1,3},
        {"Dynamic / Full",1,1,-1,4}, {"Ribbon / Velvet",1,-1,-4,6},
        {"Condenser / Air",0,1,3,2}, {"Omni / Flat",0,0,0,0}
    };
    struct Placement
    {
        int mic=0, edge=30, distance=8, angle=0;
        bool operator==(const Placement&) const = default;
    };
    struct Preset
    {
        const char* name;
        int model;
        std::array<double,5> knobs;
        Placement placement;
    };
    static constexpr Preset presets[] {
        {"1950s / Small combo",0,{4,5,7,4,5},{3,48,15,20}},
        {"1950s / Jump blues",2,{3,4,7,6,5},{2,35,12,10}},
        {"1960s / Surf clean",0,{2,5,3,8,6},{4,32,25,15}},
        {"1960s / Bell chime",1,{4,4,6,7,5},{3,18,12,10}},
        {"1970s / Stadium crunch",2,{6,5,7,5,4},{1,43,5,15}},
        {"1970s / Funk rhythm",0,{2,3,5,7,6},{5,16,22,0}},
        {"1980s / Sunset lead",3,{7,5,7,6,3},{1,47,6,22}},
        {"1980s / Glass clean",1,{2,4,4,7,6},{4,44,30,25}},
        {"1990s / Garage wall",2,{8,6,6,5,4},{2,60,4,30}},
        {"1990s / Deep scoop",3,{8,7,2,7,3},{1,30,5,10}},
        {"2000s / Pop punk",2,{7,4,6,7,4},{1,36,4,20}},
        {"2000s / Heavy stack",3,{8,6,5,5,3},{2,33,5,5}},
        {"2010s / Indie edge",1,{5,5,5,6,5},{3,27,18,20}},
        {"2010s / Tight rhythm",3,{6,4,5,6,4},{1,23,6,18}},
        {"2020s / Soft focus",0,{3,6,5,4,6},{3,73,36,35}},
        {"2020s / Clean detail",0,{2,4,5,6,6},{4,30,16,20}}
    };

    using Bands = std::array<float,4>;
    struct Channel { std::array<float,3> lp{}; Bands gain{}; };
    Channel channels[2];
    Bands target{};
    std::array<float,3> poles{};
    float slew=0;
    void configure (Placement p, double rate, bool reset)
    {
        const auto& m = profiles[p.mic];
        const float edge=p.edge*.01f, tilt=p.angle/75.f, far=(p.distance-1)/99.f;
        const float close=10.f/(9+p.distance);
        const auto linear=[](float db){ return std::pow(10.f,db/20.f)-1.f; };
        target = p.mic==0 ? Bands{} : Bands{
            linear(m.body + m.proximity*close - 1.5f*far), 0,
            linear(m.presence - 3*edge - 2*tilt - far),
            linear(m.air - 6*edge - 6*tilt - 3*far)};
        if (reset)
        {
            constexpr double hz[]{220,1500,3800};
            for (int i=0;i<3;++i) poles[i]=float(-std::expm1(-6.283185307*hz[i]/rate));
            slew=float(-std::expm1(-1/(.006*rate)));
            for (auto& c : channels) c={{},target};
        }
    }
    float process (int ch, float x)
    {
        auto& c=channels[ch];
        for (int i=0;i<3;++i) c.lp[i]+=poles[i]*(x-c.lp[i]);
        for (int i : {0,2,3}) c.gain[i]+=slew*(target[i]-c.gain[i]);
        return x + c.gain[0]*c.lp[0] + c.gain[2]*(c.lp[2]-c.lp[1]) + c.gain[3]*(x-c.lp[2]);
    }
};
