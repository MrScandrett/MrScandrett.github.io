#pragma once
#include "ModularCore.h"

namespace modular
{
struct Program
{
    const char* name;
    int engine, shape;
    float cutoff, resonance, blend, cents, attack, decay, sustain, release;
    int source, target;
    float depth, rate;
    Patch patch() const
    {
        auto p=defaults();
        p[29]=float(engine); p[18]=float(shape);
        p[0]=cutoff; p[1]=resonance; p[2]=blend; p[3]=cents;
        p[4]=attack; p[5]=decay; p[6]=sustain; p[7]=release;
        p[8]=float(source); p[9]=float(target); p[10]=depth; p[11]=rate;
        if(engine) p[12]=0;
        return p;
    }
};
inline constexpr Program programs[]{
    {"1960s / Relay pulses",0,1,960,.32f,.18f,0,3,120,.72f,95,3,0,.48f,4},
    {"1960s / Lunar drift",0,2,700,.62f,.48f,-9,320,720,.65f,1400,2,0,.32f,.4f},
    {"1970s / Ladder bass",0,0,240,.48f,.52f,0,3,330,.19f,140,1,0,.72f,4},
    {"1970s / Brass stack",0,0,820,.2f,.42f,8,42,460,.65f,410,1,0,.54f,5},
    {"1980s / FM mallet",1,2,5900,.1f,0,0,2,850,.04f,550,1,0,.24f,4},
    {"1980s / Neon keys",1,2,3200,.16f,.13f,4,12,1150,.32f,730,2,2,.1f,4.5f},
    {"1990s / Table tide",2,2,3200,.31f,.12f,5,460,880,.74f,1850,2,0,.26f,.3f},
    {"1990s / Prism pluck",2,1,1600,.46f,.08f,-4,2,420,.12f,280,1,0,.44f,3},
    {"2000s / Glass orbit",3,2,3800,.22f,.14f,-6,65,890,.38f,1200,2,3,.12f,.6f},
    {"2020s / Night bloom",3,0,970,.25f,.24f,7,780,1600,.68f,2650,2,0,.28f,.2f}
};
}
