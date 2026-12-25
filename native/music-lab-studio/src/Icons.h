#pragma once
#include "Common.h"

/** The studio's own icons, drawn on a 24 by 24 grid. A button keeps its words as its name, for VoiceOver and the hover tip;
    icons::put() only changes what is drawn. */
namespace icons
{
    void put (juce::Component&, const char* name);
    bool draw (juce::Graphics&, const juce::Component&, juce::Rectangle<float> area, juce::Colour);     // false if it has none
}

/** Hover tips that show only while the pointer really is on their control. JUCE can keep an old one in mind after a menu
    or a plugin window closes, and then shows its tip wherever the pointer went. */
struct Tips : juce::TooltipWindow
{
    using juce::TooltipWindow::TooltipWindow;
    static bool isOn (const juce::Component& c, juce::Point<int> pointer)    { return c.getScreenBounds().contains (pointer); }
    juce::String getTipFor (juce::Component& c) override
    {
        return isOn (c, juce::Desktop::getMousePosition()) ? juce::TooltipWindow::getTipFor (c) : juce::String();
    }
};
