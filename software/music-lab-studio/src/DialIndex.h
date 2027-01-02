#pragma once
#include <juce_gui_basics/juce_gui_basics.h>

namespace studioFinish
{
inline void resetIndex (juce::Graphics& g, juce::Slider& dial, juce::Point<float> centre,
                        float radius, float start, float end)
{
    if (!dial.isEnabled() || !dial.isDoubleClickReturnEnabled() || radius < 12) return;
    const float home = float (dial.valueToProportionOfLength (dial.getDoubleClickReturnValue()));
    const auto point = centre.getPointOnCircumference (radius, start + home * (end - start));
    const bool active = dial.isMouseOverOrDragging() || dial.hasKeyboardFocus (true);
    const float r = active ? 3.f : 2.2f;
    const auto dot = juce::Rectangle<float> (2*r, 2*r).withCentre (point);
    g.setColour (juce::Colour (0xff101216));
    g.fillEllipse (dot);
    g.setColour (juce::Colour (active ? 0xffffdc88 : 0xfff5f3df));
    g.fillEllipse (dot.reduced (.9f));
}
}
