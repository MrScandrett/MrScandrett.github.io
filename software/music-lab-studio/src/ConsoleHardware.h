#include "StudioMaterials.h"
#pragma once
#include "Theme.h"

// Used only by full-height console strips and the two shared return faders.
struct ConsoleHardware : StudioLook
{
    int getSliderThumbRadius (juce::Slider& s) override
    {
        return s.getSliderStyle()==juce::Slider::LinearVertical ? 14 : 8;
    }

    void drawLinearSlider (juce::Graphics& g, int x,int y,int w,int h,float pos,float a,float b,
                           juce::Slider::SliderStyle style, juce::Slider& s) override
    {
        if (style != juce::Slider::LinearVertical || h<20)
            return StudioLook::drawLinearSlider (g,x,y,w,h,pos,a,b,style,s);
        const bool gain = s.getMaximum()<2;
        const float cx = x+w*.5f;
        const auto cap = juce::Rectangle<float>(32,26).withCentre ({cx,pos});
        g.setColour (juce::Colour (0xff111417));
        g.fillRoundedRectangle (cx-4,float(y)-5,8,float(h)+10,3);
        g.setColour (juce::Colours::white.withAlpha (.22f));
        g.drawVerticalLine (int(cx)+4,float(y),float(y+h));
        float last = -100;
        for (int db : {0,-3,-6,-9,-12,-18,-24,-36,-48})
        {
            const float at = float(s.getPositionOfValue ((gain ? 1. : 100.)*juce::Decibels::decibelsToGain(double(db))));
            if (at-last<6) continue;
            g.setColour (db==0 ? theme::on : juce::Colour(theme::now().text).withAlpha (.58f));
            const float length = db==0 ? 22.f : 13.f;
            for (int sign : {-1,1}) g.drawLine (cx+sign*6,at,cx+sign*length,at,db==0 ? 2.f : 1.f);
            if (gain && at-last>=13 && w>=82 && (db==0 || db%6==0))
            {
                g.setFont (juce::FontOptions(10.f));
                g.drawText (juce::String(db),x,juce::roundToInt(at)-6,21,12,juce::Justification::centredRight);
            }
            last=at;
        }
        g.setColour (juce::Colours::black.withAlpha(.55f));
        if(!s.isMouseButtonDown()){
            g.setColour(juce::Colours::black.withAlpha(.23f));
            g.fillRoundedRectangle(cap.expanded(2).translated(2,4),5);
            g.setColour(juce::Colours::black.withAlpha(.55f));
        }
        g.fillRoundedRectangle (cap.translated(1,s.isMouseButtonDown() ? 1 : 3),3);
        const auto alloy = !gain ? juce::Colour(0xff99ded3) : bool(s.getProperties()["masterCap"]) ? juce::Colour(0xffffbe65) : juce::Colour(0xffece9df);
        juce::ColourGradient finish (alloy,cx,pos-13,alloy.darker(.65f),cx,pos+13,false);
        finish.addColour (.17,alloy.darker(.4f));
        finish.addColour (.72,alloy);
        g.setGradientFill (finish);
        g.fillRoundedRectangle (cap,3);
        studioFinish::panel (g,cap,true);
        for (float offset : {-9.f,-6.f,5.f,8.f})
        {
            g.setColour (juce::Colours::black.withAlpha (.24f));
            g.fillRect (cx-12,pos+offset,24.f,.85f);
            g.setColour (juce::Colours::white.withAlpha (.5f));
            g.fillRect (cx-12,pos+offset+1,24.f,.75f);
        }
        g.setColour (juce::Colour(0xff202123));
        g.fillRect (cx-16,pos-1,32.f,2.f);
        for (int dy : {-9,-6,6,9}) g.drawHorizontalLine (int(pos)+dy,cx-12,cx+12);
    }

    void drawRotarySlider (juce::Graphics& g,int x,int y,int w,int h,float pos,float,float,juce::Slider& s) override
    {
        const float radius = juce::jmax (2.f,juce::jmin(w,h)*.5f-2);
        juce::Point<float> c (x+w*.5f,y+h*.5f);
        const float angle = (2*pos-1)*2.4f;
        const auto colour = juce::Colour(theme::now().accent).withMultipliedAlpha(s.isEnabled()?1.f:.4f);
        juce::Path arc;
        arc.addCentredArc(c.x,c.y,radius,radius,0,s.getProperties()["fromLeft"] ? -2.4f : 0.f,angle,true);
        g.setColour(colour);
        g.strokePath(arc,juce::PathStrokeType(2.3f));
        const auto dial = juce::Rectangle<float>(2*radius-4,2*radius-4).withCentre(c);
        g.setColour(juce::Colours::black.withAlpha(.4f));
        g.fillEllipse(dial.expanded(1).translated(1.2f,1.8f));
        studioFinish::grip (g,dial,juce::Colour (0xff393e45));
        g.setColour(juce::Colours::black);
        g.drawEllipse(dial,1);
        if (s.isEnabled() && s.isMouseOverOrDragging())
        {
            g.setColour (colour.withAlpha (s.isMouseButtonDown() ? .9f : .42f));
            g.drawEllipse (dial.reduced(1),1.25f);
        }
        g.setColour(juce::Colours::ivory.withAlpha(s.isEnabled()?1.f:.45f));
        g.drawLine({c.getPointOnCircumference(radius*.23f,angle),c.getPointOnCircumference(radius-3,angle)},2);
    }
    void drawButtonBackground (juce::Graphics& g, juce::Button& button, const juce::Colour& fill, bool over, bool down) override
    {
        const auto bounds = button.getLocalBounds().toFloat().reduced(.5f);
        const bool latched = button.getToggleState();
        const float travel = down ? 2.f : latched ? 1.f : 0.f;
        g.setColour (juce::Colours::black.withAlpha (.65f));
        g.fillRoundedRectangle (bounds,3);
        const auto key = bounds.reduced (.65f,1.25f).translated(0,travel-1);
        g.setColour (!button.isEnabled() ? fill.withMultipliedAlpha(.55f)
                         : down ? fill.darker(.18f) : over ? fill.brighter(.14f) : fill);
        g.fillRoundedRectangle (key,2);
        studioFinish::panel (g,key,false);
        g.setColour (juce::Colours::white.withAlpha(latched ? .42f : .16f));
        g.drawRoundedRectangle (key,2,.8f);
        if (button.getTitle() == "Arm for recording")
        {
            g.setColour (button.findColour (latched ? juce::TextButton::textColourOnId : juce::TextButton::textColourOffId));
            g.fillEllipse (key.withSizeKeepingCentre (11,11));
        }
    }
    void drawButtonText (juce::Graphics& g, juce::TextButton& b, bool over, bool down) override
    {
        juce::Graphics::ScopedSaveState state (g);
        g.setOrigin (0,down ? 1 : b.getToggleState() ? 0 : -1);
        StudioLook::drawButtonText (g,b,over,down);
    }
};
