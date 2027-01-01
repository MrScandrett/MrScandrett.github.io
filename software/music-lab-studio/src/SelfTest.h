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

/** The console, printing, live takes and sheet music. */
int runDeskTest (const juce::StringArray& args);
/** Joining clips. Runs beside the desk test, in its own program, to save time. */
int runJoinTest (const juce::StringArray& args);
/** Part of the desk test, and alone with --vutest: the level going into every step of a channel, its lights and the VU window. */
int runVuTest (const juce::StringArray& args);
/** Part of the desk test: clips at other sample rates, and dropouts while recording. */
void testSound (const juce::StringArray& args);

/** Kaleido 8, the order of units and VST3s, and the rack window. */
int runRackTest (const juce::StringArray& args);

/** Phase 2: autosave and coming back from a crash, count-in, punch, takes, hearing yourself, and a long recording. */
int runTakeTest (const juce::StringArray& args);

int runRoomTest(const juce::StringArray&);
