#pragma once
#include "Session.h"

/** Drives the same Session the window uses, without a window, and prints what happened as JSON lines.
    tests/selftest.mjs makes the song, runs this and measures the audio it leaves behind. */
int runSelfTest (const juce::StringArray& args);

/** Presses the window's real buttons off-screen and saves pictures of it. */
int runWindowTest (const juce::StringArray& args);
int runChainTest (const juce::StringArray& args);

/** Real MIDI from another program, before and after the window opens. */
int runMidiTest (const juce::StringArray& args);
