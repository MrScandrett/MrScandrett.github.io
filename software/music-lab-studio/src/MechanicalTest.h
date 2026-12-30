#pragma once
#include "MechanicalSlider.h"
static void testMechanicalControls()
{
    MechanicalSlider f;
    f.setSliderStyle (juce::Slider::LinearVertical);
    f.setRange (0,1.2);
    f.setTextBoxStyle (juce::Slider::NoTextBox,false,0,0);
    f.setSize (60,256);
    f.unity = 1;
    f.setValue (1,juce::dontSendNotification);
    const auto source = juce::Desktop::getInstance().getMainMouseSource();
    const auto now = juce::Time::getCurrentTime();
    const auto y = f.getPositionOfValue (1) + 6;
    auto event = [&] (float dy, bool fine = false)
    {
        return juce::MouseEvent (source,{30,y+dy},juce::ModifierKeys::leftButtonModifier
            | (fine ? juce::ModifierKeys::shiftModifier : 0),1,0,0,0,0,&f,&f,now,{30,y},now,1,dy!=0);
    };
    f.mouseDown (event (0));
    report ("controls: off-centre grab preserves level",f.getValue()==1);
    f.mouseDrag (event (2));
    report ("controls: unity detent",f.getValue()==1);
    f.mouseDrag (event (12));
    const auto coarse = f.getValue();
    report ("controls: release past detent",coarse<.97 && coarse>.9);
    f.mouseDrag (event (12,true));
    report ("controls: modifier does not jump",std::abs(f.getValue()-coarse)<.00001);
    f.mouseDrag (event (24,true));
    report ("controls: fine travel is one fifth",std::abs(coarse-f.getValue()-(1-coarse)/5)<.00001);
    f.mouseUp (event (24,true));
    f.setValue (.999,juce::dontSendNotification);
    report ("controls: recall bypasses detent",std::abs(f.getValue()-.999)<.00001);
    f.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
    f.setRange (-1,1);
    f.unity=0;
    f.setValue (0,juce::dontSendNotification);
    f.mouseDown (event (0));
    f.mouseDrag (event (2));
    report ("controls: centre catch",f.getValue()==0);
    f.mouseDrag (event (5));
    report ("controls: pan releases",f.getValue()<0);
    f.mouseUp (event (5));
}
