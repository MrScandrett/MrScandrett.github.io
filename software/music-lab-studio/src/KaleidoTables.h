#pragma once
// Written by tools/make-kaleido.mjs from assets/js/kaleido-dsp.js. Change that file, not this one.
#include <array>

namespace kaleido
{
struct Control { const char* label = ""; double low = 0, high = 0, normal = 0; const char* unit = ""; double step = 1; bool log = false; const char* const* names = nullptr; };
struct Algorithm { const char *name, *about; int count; Control controls[6]; };
struct Program { const char *group, *name; std::array<double, 24> values; };
inline constexpr const char* names0[] { "C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B" };
inline constexpr const char* names1[] { "Major", "Minor", "Harmonic minor", "Dorian", "Mixolydian" };
inline constexpr const char* names2[] { "Octave down", "7th down", "6th down", "5th down", "4th down", "3rd down", "2nd down", "Unison", "2nd up", "3rd up", "4th up", "5th up", "6th up", "7th up", "Octave up" };
inline constexpr const char* names3[] { "Phaser", "Flanger", "Chorus" };
inline constexpr const char* names4[] { "Shift", "Ring" };
inline constexpr const char* names5[] { "A into B", "A beside B", "Left A, right B" };
inline constexpr const char* names6[] { "Sine", "Triangle", "Square", "Random" };
/** The settings, in the order every array of them uses. */
inline constexpr int numKeys = 24;
inline constexpr const char* keys[numKeys] { "route", "aMix", "bMix", "lfoRate", "lfoShape", "lfoDepth", "lfoTo", "envDepth", "envTo", "level", "aType", "a1", "a2", "a3", "a4", "a5", "a6", "bType", "b1", "b2", "b3", "b4", "b5", "b6" };
enum Key { kRoute, kAMix, kBMix, kLfoRate, kLfoShape, kLfoDepth, kLfoTo, kEnvDepth, kEnvTo, kLevel, kAType, kA1, kA2, kA3, kA4, kA5, kA6, kBType, kB1, kB2, kB3, kB4, kB5, kB6 };
/** Limits of the settings that mean the same in every algorithm; the others are blank here. */
inline constexpr Control globals[numKeys] {
    { "Routing", 0, 2, 0, "", 1, false, names5 },
    { "Mix A", 0, 100, 50, "%", 1, false, nullptr },
    { "Mix B", 0, 100, 35, "%", 1, false, nullptr },
    { "LFO rate", 0.02, 12, 0.5, "Hz", 0.01, true, nullptr },
    { "LFO shape", 0, 3, 0, "", 1, false, names6 },
    { "LFO depth", 0, 100, 0, "%", 1, false, nullptr },
    { "LFO moves", 0, 14, 0, "", 1, false, nullptr },
    { "Loudness depth", -100, 100, 0, "%", 1, false, nullptr },
    { "Loudness moves", 0, 14, 0, "", 1, false, nullptr },
    { "Output", -24, 12, 0, "dB", 0.5, false, nullptr },
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    {} };
inline constexpr Algorithm algorithms[] {
    { "Off", "Sound passes straight through this engine.", 0, {  } },
    { "Pitch Twins", "Two pitch shifters with their own echoes. Feedback goes back through the shifter, so each repeat climbs or falls again.", 6, { { "Voice 1", -24, 24, 12, "st", 0.1, false, nullptr },
        { "Voice 2", -24, 24, 7, "st", 0.1, false, nullptr },
        { "Delay 1", 0, 1000, 0, "ms", 1, false, nullptr },
        { "Delay 2", 0, 1000, 0, "ms", 1, false, nullptr },
        { "Feedback", 0, 90, 0, "%", 1, false, nullptr },
        { "Spread", 0, 100, 60, "%", 1, false, nullptr } } },
    { "Micro Shift", "One copy a few cents sharp, one a few cents flat, both slightly late. Makes one voice or guitar sound wide.", 6, { { "Sharp", 0, 50, 9, "ct", 1, false, nullptr },
        { "Flat", 0, 50, 9, "ct", 1, false, nullptr },
        { "Delay 1", 0, 100, 12, "ms", 1, false, nullptr },
        { "Delay 2", 0, 100, 18, "ms", 1, false, nullptr },
        { "Spread", 0, 100, 100, "%", 1, false, nullptr },
        { "Tone", 500, 20000, 14000, "Hz", 10, true, nullptr } } },
    { "Key Harmony", "Listens for one note at a time and adds two voices that stay in the key, so a third is major or minor as the scale asks.", 6, { { "Key", 0, 11, 0, "", 1, false, names0 },
        { "Scale", 0, 4, 0, "", 1, false, names1 },
        { "Voice 1", -7, 7, 2, "", 1, false, names2 },
        { "Voice 2", -7, 7, 4, "", 1, false, names2 },
        { "Glide", 1, 400, 20, "ms", 1, true, nullptr },
        { "Spread", 0, 100, 60, "%", 1, false, nullptr } } },
    { "Reverse Shards", "Cuts the sound into grains, plays each one backwards at a new pitch and feeds them round again.", 6, { { "Voice 1", -12, 12, 12, "st", 0.1, false, nullptr },
        { "Voice 2", -12, 12, 0, "st", 0.1, false, nullptr },
        { "Grain", 50, 800, 320, "ms", 1, true, nullptr },
        { "Feedback", 0, 90, 45, "%", 1, false, nullptr },
        { "Tone", 500, 20000, 9000, "Hz", 10, true, nullptr },
        { "Spread", 0, 100, 80, "%", 1, false, nullptr } } },
    { "Halo Reverb", "A large reverb. Shimmer sends its tail back in through a pitch shifter, so the room itself rises.", 6, { { "Size", 0, 100, 70, "%", 1, false, nullptr },
        { "Decay", 0.2, 30, 4, "s", 0.1, true, nullptr },
        { "Shimmer", 0, 100, 35, "%", 1, false, nullptr },
        { "Interval", -12, 12, 12, "st", 1, false, nullptr },
        { "Tone", 500, 20000, 7000, "Hz", 10, true, nullptr },
        { "Pre-delay", 0, 250, 20, "ms", 1, false, nullptr } } },
    { "Band Echoes", "Eight echoes in a row, each letting through a different slice of the sound from low to high.", 6, { { "Time", 100, 2000, 800, "ms", 1, true, nullptr },
        { "First band", 60, 2000, 200, "Hz", 1, true, nullptr },
        { "Last band", 500, 12000, 5000, "Hz", 1, true, nullptr },
        { "Focus", 0.5, 12, 2.5, "Q", 0.1, true, nullptr },
        { "Feedback", 0, 90, 35, "%", 1, false, nullptr },
        { "Spread", 0, 100, 90, "%", 1, false, nullptr } } },
    { "Swirl", "Slow movement in stereo: a phaser, a flanger or a chorus.", 6, { { "Type", 0, 2, 0, "", 1, false, names3 },
        { "Rate", 0.02, 10, 0.3, "Hz", 0.01, true, nullptr },
        { "Depth", 0, 100, 60, "%", 1, false, nullptr },
        { "Centre", 0, 100, 45, "%", 1, false, nullptr },
        { "Feedback", -90, 90, 30, "%", 1, false, nullptr },
        { "Spread", 0, 100, 50, "%", 1, false, nullptr } } },
    { "Spiral Shift", "Adds the same number of hertz to every overtone, which bends notes into bells. In the echo it spirals up or down.", 6, { { "Shift", -1000, 1000, 4, "Hz", 0.5, false, nullptr },
        { "Type", 0, 1, 0, "", 1, false, names4 },
        { "Delay", 1, 1000, 180, "ms", 1, true, nullptr },
        { "Feedback", 0, 90, 40, "%", 1, false, nullptr },
        { "Tone", 500, 20000, 9000, "Hz", 10, true, nullptr },
        { "Spread", 0, 100, 100, "%", 1, false, nullptr } } } };
inline constexpr Program programs[] {
    { "Voice", "Wide Double", { 0, 45, 15, 0.5, 0, 0, 0, 0, 0, 0, 2, 9, 9, 12, 18, 100, 14000, 5, 45, 1.4, 0, 12, 7000, 15 } },
    { "Voice", "Thirds and Fifths", { 0, 45, 20, 0.5, 0, 0, 0, 0, 0, 0, 3, 0, 0, 2, 4, 20, 70, 5, 60, 2.2, 0, 12, 7000, 25 } },
    { "Voice", "Low Monks", { 0, 50, 40, 0.5, 0, 0, 0, 0, 0, 0, 1, -12, -5, 14, 22, 0, 60, 5, 90, 6, 0, 12, 3500, 40 } },
    { "Voice", "Choir of Glass", { 0, 45, 50, 0.5, 0, 0, 0, 0, 0, 0, 3, 0, 0, 7, 4, 60, 100, 5, 90, 8, 60, 12, 9000, 40 } },
    { "Voice", "Little Robot", { 0, 85, 40, 0.5, 0, 0, 0, 0, 0, 0, 8, 90, 1, 1, 0, 9000, 0, 2, 20, 20, 6, 11, 100, 9000 } },
    { "Guitar", "Slow Swirl", { 0, 100, 25, 0.5, 0, 0, 0, 0, 0, 0, 7, 0, 0.25, 65, 45, 45, 50, 5, 60, 2.8, 0, 12, 6000, 20 } },
    { "Guitar", "Twin Lead", { 0, 45, 25, 0.5, 0, 0, 0, 0, 0, 0, 3, 9, 1, 2, 0, 8, 60, 6, 750, 300, 4500, 1.2, 25, 70 } },
    { "Guitar", "Jet Flanger", { 0, 100, 35, 0.5, 0, 0, 0, 0, 0, 0, 7, 1, 0.12, 90, 35, 70, 40, 0, 0, 0, 0, 0, 0, 0 } },
    { "Guitar", "Rising Stairs", { 0, 40, 30, 0.5, 0, 0, 0, 0, 0, 0, 1, 7, 12, 375, 500, 55, 80, 5, 70, 4, 0, 12, 7000, 20 } },
    { "Guitar", "Quiet Chorus", { 0, 45, 20, 0.5, 0, 0, 0, 0, 0, 0, 7, 2, 0.5, 45, 40, 0, 50, 5, 50, 1.8, 0, 12, 7000, 10 } },
    { "Space", "Angel Room", { 0, 40, 50, 0.5, 0, 0, 0, 0, 0, 0, 2, 7, 7, 20, 30, 100, 12000, 5, 95, 12, 65, 12, 8000, 60 } },
    { "Space", "Dark Star", { 0, 60, 40, 0.5, 0, 0, 0, 0, 0, 0, 5, 100, 25, 45, -12, 2500, 100, 7, 0, 0.06, 70, 40, 40, 60 } },
    { "Space", "Fifth Cathedral", { 0, 45, 35, 0.5, 0, 0, 0, 0, 0, 0, 5, 100, 9, 55, 7, 6000, 50, 0, 0, 0, 0, 0, 0, 0 } },
    { "Space", "Backwards Rain", { 0, 45, 45, 0.5, 0, 0, 0, 0, 0, 0, 4, 12, 0, 280, 55, 9000, 100, 5, 85, 7, 25, 12, 8000, 30 } },
    { "Space", "Tide", { 0, 50, 45, 0.07, 0, 25, 5, 0, 0, 0, 6, 1600, 150, 6000, 3, 55, 100, 5, 90, 9, 20, 12, 5000, 0 } },
    { "Strange", "Barber Pole", { 0, 60, 20, 0.5, 0, 0, 0, 0, 0, 0, 8, 2.5, 0, 120, 75, 12000, 100, 5, 60, 3, 0, 12, 7000, 20 } },
    { "Strange", "Broken Clock", { 0, 60, 50, 2, 3, 50, 3, 0, 0, 0, 4, -12, 7, 110, 70, 6000, 100, 6, 1200, 400, 8000, 6, 50, 100 } },
    { "Strange", "Bell Foundry", { 0, 60, 45, 0.5, 0, 0, 0, 0, 0, 0, 8, 340, 1, 1, 0, 14000, 0, 5, 80, 10, 40, 12, 9000, 0 } },
    { "Strange", "Falling Forever", { 0, 50, 40, 0.5, 0, 0, 0, 0, 0, 0, 1, -1, -2, 180, 260, 85, 100, 7, 0, 0.1, 60, 55, 20, 50 } },
    { "Strange", "Play Harder", { 0, 100, 15, 0.5, 0, 0, 0, 90, 4, 0, 7, 0, 0.02, 0, 10, 65, 0, 6, 500, 250, 5000, 1.5, 20, 80 } } };
inline constexpr int scales[5][7] { { 0, 2, 4, 5, 7, 9, 11 }, { 0, 2, 3, 5, 7, 8, 10 }, { 0, 2, 3, 5, 7, 8, 11 }, { 0, 2, 3, 5, 7, 9, 10 }, { 0, 2, 4, 5, 7, 9, 10 } };
}
