#include "StudioMaterials.h"
#pragma once
#include "Tap.h"
#include "MeterMotion.h"
#include "RackFinish.h"

namespace rackart
{
using namespace juce;
inline void metal (Graphics& g, Rectangle<float> r, Colour light, Colour dark)
{
    ColourGradient grad (light, r.getX(), r.getY(), dark, r.getRight(), r.getBottom(), false);
    grad.addColour (.34, dark);
    grad.addColour (.67, light);
    g.setGradientFill (grad);
}

inline void screw (Graphics& g, float x, float y)
{
    Rectangle<float> r (x-6,y-6,12,12);
    g.setColour (Colour (0xff070809));
    g.fillEllipse (r.expanded (1));
    g.setColour (Colours::white.withAlpha (.32f));
    g.drawEllipse (r.expanded (1).translated (0, .6f), .9f);
    metal (g,r,Colour (0xffdedbd1),Colour (0xff514e4a));
    g.fillEllipse (r);
    g.setColour (Colour (0xff202125));
    g.drawLine (x-3,y+3,x+3,y-3,2);
}

inline void reel (Graphics& g, float x, float angle, float spool)
{
    Graphics::ScopedSaveState state (g);
    g.setOrigin (int(x),82);
    auto disc = [] (float r) { return Rectangle<float> (-r,-r,2*r,2*r); };
    g.setColour (Colour (0xff0a0909));
    g.fillEllipse (disc(69).translated(0,3));
    metal (g,disc(67),Colour (0xffeee8d9),Colour (0xff696663));
    g.fillEllipse (disc(67));
    g.setColour (Colour (0xff252223));
    g.fillEllipse (disc(61));
    g.setColour (Colour (0xff53352a));
    g.fillEllipse (disc(spool));
    g.setColour (Colour (0xff291812));
    for (float r=24;r<spool;r+=3) g.drawEllipse (disc(r),.65f);
    Path spokes;
    for (int i=0;i<3;++i)
    {
        Path bar;
        bar.addRoundedRectangle (-11,-64,22,62,4);
        spokes.addPath (bar,AffineTransform::rotation (angle+i*MathConstants<float>::twoPi/3));
    }
    metal (g,disc(60),Colour (0xfff9f3e5),Colour (0xff8e8983));
    g.fillPath (spokes);
    g.fillEllipse (disc(25));
    g.setColour (Colour (0xff1c1e20));
    g.fillEllipse (disc(19));
    g.setColour (Colour (0xffdba35f));
    g.drawEllipse (disc(16),1);
    screw (g,0,0);
}

inline void meter (Graphics& g, int x, int y, float level, bool power, bool left, int warning=0)
{
    Graphics::ScopedSaveState state (g);
    g.setOrigin (x,y);
    const Rectangle<float> lens (5,5,176,88);
    // Machined bezel, recessed aperture and two warm bulbs behind the diffuser.
    g.setGradientFill (ColourGradient (Colour (0xff777572),0,0,Colour (0xff161619),0,98,false));
    g.fillRoundedRectangle (0,0,186,98,7);
    g.setColour (Colour (0xff101011));
    g.fillRoundedRectangle (1,1,184,96,6);
    Path aperture;
    aperture.addRoundedRectangle (lens, 4);
    g.reduceClipRegion (aperture);
    g.setGradientFill (ColourGradient (Colour (power ? 0xffffefc6 : 0xffa59f92),93,48,
                                      Colour (power ? 0xffbd8548 : 0xff635f59),3,8,true));
    g.fillRect (lens);
    if (power)
        for (float bulbX : {27.f,159.f})
        {
            g.setGradientFill (ColourGradient (Colour (0xbaffdf91),bulbX,9,Colour (0x00ffb849),bulbX,65,true));
            g.fillRect (lens);
        }
    const Colour black (0xff241c14), red (0xffa7281b);
    const Point<float> pivot (93,102);
    const auto angle = [](float db) { return 1.66f*jlimit (0.f,1.f,std::pow (10.f,(db-3)/20))-.83f; };
    for (int zone=0;zone<2;++zone)
    {
        Path p;
        p.addCentredArc (93,102,72,72,0,angle(zone ? 0 : -100),angle(zone ? 3 : 0),true);
        g.setColour (zone ? red : black);
        g.strokePath (p,PathStrokeType (zone ? 4.f : 1.4f));
    }
    g.setFont (FontOptions (11.f,Font::bold));
    for (int db : {-20,-10,-7,-5,-3,-1,0,1,2,3})
    {
        const auto at = [&](float r) { return pivot.getPointOnCircumference (r,angle(float(db))); };
        g.setColour (db>0 ? red : black);
        g.drawLine ({at(72),at(78)},1.3f);
        if (db!=-1 && db!=1 && db!=2)
            g.drawText (String (std::abs(db)),Rectangle<float> (20,12).withCentre(at(85)),Justification::centred);
    }
    g.setColour (black);
    g.drawText (left ? "L" : "R",14,68,18,18,Justification::centred);
    g.drawText ("PK",136,68,19,18,Justification::centred);
    const Colour led (warning==2 ? 0xffff3925 : 0xffffaa16);
    if (power && warning)
    {
        g.setGradientFill (ColourGradient (led.withAlpha (.82f),163,77,led.withAlpha (0.f),178,77,true));
        g.fillEllipse (148,62,30,30);
    }
    g.setColour (black);
    g.fillEllipse (157,71,12,12);
    g.setColour (power && warning ? led : Colour (0xff522b23));
    g.fillEllipse (158,72,10,10);
    g.setColour (Colours::white.withAlpha (.6f));
    g.fillEllipse (160,73,4,2);
    g.setColour (black);
    g.setFont (FontOptions (17.f,Font::bold));
    g.drawText ("VU",66,52,54,21,Justification::centred);
    const auto end = pivot.getPointOnCircumference (79,angle(power ? level+18 : -100));
    g.setColour (Colours::black.withAlpha (.22f));
    g.drawLine ({pivot.translated(2,2),end.translated(2,2)},2.3f);
    g.setColour (Colour (0xff201913));
    g.drawLine ({pivot,end},1.6f);
    g.fillEllipse (83,83,20,20);
    g.setColour (Colour (0xff796753));
    g.drawEllipse (84,84,18,18,1);
    // The reflection crosses the needle. Keep the centre of the scale clear.
    ColourGradient reflection (Colour (0x4fd5edff),19,3,Colour (0x00f4fbff),44,76,false);
    reflection.addColour (.44, Colour (0x16e7f6ff));
    reflection.addColour (.46, Colour (0x00ffffff));
    g.setGradientFill (reflection);
    g.fillRect (lens);
    Path softbox;
    softbox.startNewSubPath (6,6);
    softbox.lineTo (166,6);
    softbox.quadraticTo (93,15,6,52);
    softbox.closeSubPath();
    g.setGradientFill (ColourGradient (Colour (0x48f5faff),6,30,Colour (0x0affffff),124,6,false));
    g.fillPath (softbox);
    g.setGradientFill (ColourGradient (Colour (0x880e0b09),0,5,Colour (0x000e0b09),0,16,false));
    g.fillRect (lens);
    g.setColour (Colour (0x70000000));
    g.drawRoundedRectangle (lens.reduced(1),4,2);
    g.setColour (Colour (0x90fff9e7));
    g.drawLine (11,91,174,91,1);
    g.setColour (Colour (0x78ffffff));
    g.drawLine (9,11,9,44,1);

}

struct Face : Component
{
    float levels[2] {-100,-100}, displayed[2] {-100,-100};
    deskMeter::Needle movements[2];
    deskMeter::Lamp lamps[2];
    float warmth=0;
    double phase = 0, last = 0;
    bool power = true, tape = false;
    Series series=Series::line;
    bool mounted=false;
    void mount (Series family)
    {
        if (mounted) return;
        mounted=true;
        series=family;
        tape=family==Series::reel;
        for (auto* child : getChildren())
            if (auto* knob=dynamic_cast<Slider*>(child))
            {
                knob->getProperties().set("rackSeries",int(family));
                knob->setColour(Slider::rotarySliderFillColourId,Colour(family==Series::line ? 0xff89e7cf : family==Series::limiter ? 0xff98caff : 0xffffbb6b));
            }
        for (auto* child : getChildren()) child->setBounds (child->getBounds().translated (32,10));
        setSize (900,getHeight()+20);
    }
    int meterY() const { return tape ? 160 : (getHeight()-116)/2; }
    void update (const Probe* probe, bool on, double ips, double now)
    {
        const double elapsed = last>0 ? jlimit (0.,.1,now-last) : 0;
        last = now;
        if (on!=power) { power=on; repaint(); }
        for (int c=0;c<2;++c)
        {
            const float next = on && probe ? probe->level[c] : -100.f;
            levels[c]=next;
            const int previous=lamps[c].warning();
            lamps[c].update(probe ? probe->peak[c] : -100.f,next,on,elapsed);
            if (!on) movements[c]={};
            const auto reading=movements[c].step(next,elapsed);
            if (std::abs (reading-displayed[c])>.03f || previous!=lamps[c].warning())
            {
                displayed[c]=reading;
                repaint (478+194*c,meterY(),186,98);
            }
        }
        if (series==Series::valve)
        {
            // V1 and V2 are serial stages, not separate left/right channels.
            const float energy=std::max(lamps[0].warmth,lamps[1].warmth);
            if (!on || std::abs(energy-warmth)>.008f)
            {
                const bool changed=warmth!=energy;
                warmth=energy;
                if (changed) repaint(478,8,380,86);
            }
        }
        if (tape && on && ips>0)
        {
            phase = std::fmod (phase+elapsed*ips,MathConstants<double>::twoPi*12);
            repaint (474,8,394,150);
        }
    }
    void plate (Graphics& g, Colour base)
    {
        const float h = float(getHeight());
        g.setGradientFill (ColourGradient (base.brighter(.18f),0,0,base.darker(.25f),0,h,false));
        g.fillRect (getLocalBounds());
        studioFinish::panel (g,getLocalBounds().toFloat(),true);
        for (int x : {0,874})
        {
            g.setColour (Colour (0xff161719));
            g.fillRect (x,0,26,getHeight());
            studioFinish::panel (g,{float(x),0,26,h},false);
            g.setColour (Colours::white.withAlpha (.15f));
            g.drawVerticalLine (x+1,0,h);
            screw (g,float(x+13),17);
            screw (g,float(x+13),h-17);
        }
        g.setColour (Colours::black.withAlpha (.6f));
        g.drawVerticalLine (468,12,h-12);
        g.setColour (Colours::white.withAlpha (.15f));
        g.drawVerticalLine (469,12,h-12);
        if (tape)
        {
            g.setColour (Colour (0xff120e0b));
            g.fillRoundedRectangle (478,9,380,145,8);
            g.setColour (Colour (0xff996948));
            g.drawLine (559,137,633,147,2);
            g.drawLine (633,147,703,147,2);
            g.drawLine (703,147,777,126,2);
            reel (g,559,float(phase/4),55);
            reel (g,777,float(phase/3),44);
            screw (g,633,140);
            screw (g,703,140);
            g.setColour (Colour (0xffaaa59a));
            g.fillRoundedRectangle (646,118,44,26,4);
            g.setColour (Colour (0xff302b26));
            g.fillRect (651,124,34,14);
            g.setColour (power ? Colour (0xffffbb5c) : Colour (0xff665440));
            g.fillEllipse (664,127,8,8);
        }
        for (int c=0;c<2;++c) meter (g,478+194*c,meterY(),displayed[c],power,c==0,lamps[c].warning());
        g.setColour (Colour (0xffe4d5b8));
        g.setFont (FontOptions (11.f,Font::bold));
        g.drawText (power ? "OUTPUT     /     0 VU = -18 dBFS" : "BYPASS",478,meterY()+99,380,18,Justification::centred);
        fascia(g,series,power,getHeight(),warmth);
        g.setOrigin (32,10);
        g.setFont (FontOptions (14.f,Font::bold));
    }
};
}
