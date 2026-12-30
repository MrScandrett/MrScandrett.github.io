#pragma once
#include <juce_core/juce_core.h>

extern "C" void studioStartUpdates (void (*quit)());
extern "C" void studioInstallUpdate();
extern "C" void studioUpdateText (int field, char* text, int capacity);

inline juce::String studioInfo (int field)
{
    char text[256] {};
    studioUpdateText (field, text, sizeof (text));
    return juce::String::fromUTF8 (text);
}

inline juce::String studioVersion()
{
    return studioInfo (0).isEmpty() ? juce::String (JUCE_APPLICATION_VERSION_STRING) : studioInfo (0);
}

inline juce::String studioTitle()
{
    return "Music Lab Studio " + studioVersion();
}
