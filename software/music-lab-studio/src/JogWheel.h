#pragma once
#include <juce_gui_basics/juce_gui_basics.h>

struct JogWheel final : juce::Component, juce::SettableTooltipClient
{
    std::function<void(int,bool)> move;
    float previous=0, remainder=0;
    double beat=0;
    bool turning=false;
    JogWheel()
    {
        setTitle("Jog playhead");
        setTooltip("Turn or scroll to jog by 1/16 beat. Shift for 1/100 second. Left and Right also jog.");
        setWantsKeyboardFocus(true);
        setMouseCursor(juce::MouseCursor::DraggingHandCursor);
    }
    float angle(juce::Point<float> p) const { return std::atan2(p.x-20,20-p.y); }
    void mouseDown(const juce::MouseEvent& e) override
    {
        turning=isEnabled(); previous=angle(e.position); remainder=0; repaint();
    }
    void mouseUp(const juce::MouseEvent&) override { turning=false; repaint(); }
    void step(float n,bool fine)
    {
        if(!isEnabled()) return;
        remainder+=n;
        int ticks=(int)remainder;
        remainder-=ticks;
        if(ticks && move) move(ticks,fine);
    }
    void mouseDrag(const juce::MouseEvent& e) override
    {
        if(!turning) return;
        float a=angle(e.position);
        step(std::remainder(a-previous,juce::MathConstants<float>::twoPi)*16/juce::MathConstants<float>::pi,e.mods.isShiftDown());
        previous=a;
    }
    void mouseWheelMove(const juce::MouseEvent& e,const juce::MouseWheelDetails& w) override
    {
        step((w.deltaY!=0?w.deltaY:w.deltaX)*12,e.mods.isShiftDown());
    }
    bool keyPressed(const juce::KeyPress& k) override
    {
        int n=k.isKeyCode(juce::KeyPress::leftKey)?-1:k.isKeyCode(juce::KeyPress::rightKey)?1:0;
        if(n && isEnabled() && move) move(n,k.getModifiers().isShiftDown());
        return n!=0;
    }
    void paint(juce::Graphics& g) override
    {
        const auto box=getLocalBounds().toFloat();
        g.setColour(juce::Colour(0xff090c10)); g.fillEllipse(box);
        g.setGradientFill(juce::ColourGradient(juce::Colour(0xffa2acb6),10,1,juce::Colour(0xff222831),25,36,false));
        g.fillEllipse(box.reduced(2));
        const auto centre=box.getCentre();
        for(int i=0;i<32;++i)
        {
            float a=(float)(beat*juce::MathConstants<double>::pi)+i*juce::MathConstants<float>::twoPi/32;
            g.setColour(i==0?juce::Colour(0xff65f6df):juce::Colour(0xff171b22));
            g.drawLine({centre.getPointOnCircumference(13.f,a),centre.getPointOnCircumference(18.f,a)},i==0?3.f:1.f);
        }
        g.setColour(juce::Colour(0xff232a32)); g.fillEllipse(box.reduced(7));
        g.setColour(juce::Colours::white); g.setFont(10.f); g.drawText("JOG",getLocalBounds(),juce::Justification::centred);
        if(turning || hasKeyboardFocus(false)){ g.setColour(juce::Colour(0xff65f6df)); g.drawEllipse(box.reduced(1),1.5f); }
        if(!isEnabled()){g.setColour(juce::Colours::black.withAlpha(.55f));g.fillEllipse(box);}
    }
};
