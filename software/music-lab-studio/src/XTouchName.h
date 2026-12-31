#pragma once
inline bool isXTouchOne(juce::String name)
{
    return name.toLowerCase().retainCharacters("abcdefghijklmnopqrstuvwxyz0123456789").contains("xtouchone");
}
