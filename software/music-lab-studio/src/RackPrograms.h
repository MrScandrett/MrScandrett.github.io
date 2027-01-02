#pragma once
#include <type_traits>
#include "Fet76.h"
#include "ConsoleSum.h"
#include "TubePre.h"
#include "TapeMachine.h"

namespace rackPrograms
{
template<class Unit> struct Program
{
    const char* name;
    typename Unit::Settings settings;
    bool toneOnly = false;
    constexpr bool includes (int k) const
    {
        return (!std::is_same_v<Unit, TubePre> || k!=4) && (!toneOnly || k<4);
    }
};

inline constexpr Program<ConsoleSum> console[] {
    {"Studio default",{}},
    {"Mix / Clean",{{2,-90,0,0,1}}},
    {"Bus / Amber",{{8,-65,25,0,1}}},
    {"Drums / Parallel",{{14,-70,42,-1,.55}}}
};

// The preamp keeps the user's wet blend. The original four-knob tone
// also leaves the selected valve model and its advanced controls alone.
inline constexpr Program<TubePre> valves[] {
    {"Studio default", {}},
    {"Valve 47 tone", {{12,.5,1.5,1}}, true},
    {"Vocal / Silk", {{5,1.4,-1,0,1,18,12,10,150,5,2}}},
    {"Vocal / Chest", {{9,-.7,1.8,.3,1,44,24,21,240,30,2}}},
    {"Voice / Broadcast", {{7,1,-2,0,1,26,20,14,130,14,2}}},
    {"Piano / Open", {{2,.6,0,0,1,12,8,5,190,4,2}}},
    {"Bass / Iron", {{11,-1,2,.5,1,40,34,27,260,66,2}}},
    {"Guitar / Edge", {{15,2,-2,.5,1,57,43,32,120,24,2}}},
    {"Drums / Hot room", {{18,-1,1,1,1,64,50,48,95,44,2}}},
    {"Bus / Soft gold", {{3,-.5,.5,0,1,20,14,9,300,18,2}}}
};
// Input, output, attack (us), release (ms), wet, ratio switch.
inline constexpr Program<Fet76> fet[] {
    {"Studio default", {}},
    {"Snare / Crack", {{8,-3,800,80,.85,1}}},
    {"Snare / Body", {{10,-3,110,145,.8,1}}},
    {"Kick / Punch", {{6,-2,750,105,.85,0}}},
    {"Room / Crush", {{16,-5,55,65,.32,4}}},
    {"Drum bus / Glue", {{2,0,800,210,.6,0}}},
    {"Vocal / Intimate", {{3,-1,550,290,1,0}}},
    {"Vocal / Airy", {{5,-2,360,165,.78,0}}},
    {"Vocal / Baritone", {{4,-1,620,240,.9,0}}},
    {"Vocal / Belt", {{8,-2,105,115,1,1}}},
    {"Vocal / Rap", {{7,-2,210,75,.95,1}}},
    {"Backing stack", {{9,-3,150,310,.85,2}}},
    {"Speech / Even", {{5,-1,275,230,1,0}}},
    {"Bass / Anchor", {{7,-2,490,330,1,0}}},
    {"Guitar / Pick", {{5,-2,720,125,.75,0}}},
    {"Peak catch", {{0,0,25,85,1,3}}}
};
// Drive, bias, head bump, trim, wet, wow, flutter, hiss, speed switch.
inline constexpr Program<TapeMachine> tape[] {
    {"Studio default", {}},
    {"Master / Clear 30", {{2,-4,.4,0,1,0,0,-100,2}}},
    {"Piano / Wide 30", {{4,5,.8,0,1,.5,.2,-100,2}}},
    {"Vocal / Velvet 15", {{7,14,1,.2,1,1,.4,-100,1}}},
    {"Bass / Round 15", {{9,18,3,-.6,1,0,0,-100,1}}},
    {"Drums / Punch 15", {{12,8,2.4,.4,.8,0,0,-100,1}}},
    {"Bus / Warm 15", {{5,10,1.4,0,1,0,0,-100,1}}},
    {"Keys / Drift 7.5", {{8,24,1.8,0,.85,12,5,-100,0}}},
    {"Home reel 7.5", {{10,34,2,.2,1,6,4,-78,0}}},
    {"Worn loop 7.5", {{15,52,2.8,.5,.7,24,14,-70,0}}}
};
}
