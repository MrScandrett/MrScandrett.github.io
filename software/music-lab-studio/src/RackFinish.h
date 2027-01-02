#pragma once
#include "StudioMaterials.h"

namespace rackart
{
using namespace juce;
enum class Series { reel, line, limiter, valve };

inline void vents(Graphics& g,int x,int y,int count)
{
    for (int i=0;i<count;++i)
    {
        const float a=float(x+9*i);
        g.setColour(Colours::white.withAlpha(.2f));
        g.fillRoundedRectangle(a,float(y+1),5,17,2);
        g.setColour(Colour(0xff090b0d));
        g.fillRoundedRectangle(a,float(y),5,17,2);
    }
}

inline void valve(Graphics& g,float x,float y,bool power,float warmth)
{
    Graphics::ScopedSaveState state(g);
    g.setOrigin(roundToInt(x),roundToInt(y));
    Rectangle<float> bulb(-21,0,42,69);
    if (power)
    {
        g.setGradientFill(ColourGradient(Colour(0xffff711c).withAlpha(.32f+.41f*warmth),0,41,Colour(0x00ff6710),49,41,true));
        g.fillRect(-53,0,106,80);
    }
    g.setColour(Colour(0xff07080a));
    g.fillRoundedRectangle(bulb,14);
    g.setColour(Colour(0xff373333));
    g.fillRoundedRectangle(-16,7,32,6,3);
    for (int side : {-1,1})
    {
        const float a=side*8.f;
        g.setColour(Colour(0xffac9c81));
        g.fillRect(a-1,10.f,2.f,50.f);
        g.setColour(Colour(0xff393536));
        g.fillRoundedRectangle(a-6,16,12,34,2);
        for (int k=0;k<6;++k)
        {
            g.setColour(Colours::black.withAlpha(.65f));
            g.fillRect(a-5,19.f+5*k,10.f,2.f);
        }
        if (power)
        {
            g.setGradientFill(ColourGradient(Colour(0xffd66421).interpolatedWith(Colour(0xffffbb4e),warmth),a,49,Colour(0x00ec3702),a,25,true));
            g.fillRect(a-7,14.f,14.f,47.f);
            g.setColour(Colour(0xffffb450).interpolatedWith(Colour(0xffffefb6),warmth));
            g.drawLine(a-2,55,a,35,1.4f);
            g.drawLine(a,35,a+2,55,1.4f);
        }
    }
    g.setGradientFill(ColourGradient(Colour(0x46deebff),-19,0,Colour(0x00ffffff),7,8,false));
    g.fillRoundedRectangle(bulb,14);
    g.setColour(Colours::white.withAlpha(.38f));
    g.drawRoundedRectangle(bulb,14,1);
    g.fillRoundedRectangle(-17,12,2,34,1);
    g.setColour(Colour(0xff141518));
    g.fillRoundedRectangle(-23,58,46,12,3);
    g.setColour(Colour(0xffa58b69));
    g.fillRect(-22,58,44,2);
}

inline void fascia(Graphics& g, Series kind, bool on, int height, float warmth)
{
    Graphics::ScopedSaveState state(g);
    const bool line=kind==Series::line, tube=kind==Series::valve, fet=kind==Series::limiter;
    const auto accent=Colour(tube?0xffedbe7e:line?0xff89e7cf:fet?0xff9dcaff:0xfff0a65e);
    g.setColour(accent.withAlpha(.72f));
    g.fillRect(40,39,411,1);
    for (int x : {5,879})
    {
        g.setColour(Colours::black.withAlpha(.55f));
        g.fillRoundedRectangle(float(x),float(height/2-15),16,30,4);
        g.setColour(Colours::white.withAlpha(.12f));
        g.drawRoundedRectangle(float(x),float(height/2-15),16,30,4,1);
    }
    if (kind==Series::reel) { vents(g,310,248,14); return; }
    if (tube)
    {
        g.setColour(Colour(0xff151619));
        g.fillRoundedRectangle(479,8,378,83,6);
        for(int k : {0,1})
        {
            const int x=571+194*k;
            valve(g,float(x),14,on,warmth);
            vents(g,x-77,38,5);
            vents(g,x+38,38,5);
        }
        studioFinish::glass(g,{479,8,378,83});
        g.setColour(Colour(0xff141518));
        g.fillRoundedRectangle(480,225,376,68,5);
        g.setColour(accent);
        g.setFont(FontOptions(13.f,Font::bold));
        g.drawText("V1    /    GAIN STAGE",483,233,180,22,Justification::centred);
        g.drawText("V2    /    OUTPUT",677,233,180,22,Justification::centred);
        g.setColour(Colour(0xffc3beb5));
        g.setFont(FontOptions(11.f));
        g.drawText("TREBLE    >    V1    >    BASS    >    V2    >    OUTPUT",480,258,376,22,Justification::centred);
    }
    else
    {
        vents(g,484,12,8); vents(g,788,12,8);
        g.setColour(accent);
        g.setFont(FontOptions(12.f,Font::bold));
        g.drawText(line ? "STEREO   /   BUS" : "FET   /   DYNAMICS",555,7,230,25,Justification::centred);
        g.setColour(Colours::black.withAlpha(.4f));
        g.fillRoundedRectangle(484,165,370,26,4);
        g.setColour(Colour(0xffe0e4e4));
        g.setFont(FontOptions(11.f,Font::bold));
        g.drawText(line ? "DRIVE     >     SUM     >     TRIM" : "INPUT     >     LIMIT     >     OUTPUT",484,165,370,26,Justification::centred);
    }
}
}
