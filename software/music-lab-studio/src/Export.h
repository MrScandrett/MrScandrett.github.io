#pragma once
#include <juce_core/juce_core.h>

/** `--export song.mlab.zip --wav mix.wav`: opens a song without a window, waits for its plugins, writes what was asked for and
    says how it went, on standard output and in --report. The README lists the options and the exit codes. */
int runExport (const juce::StringArray& args);
