#pragma once
#include "SampleInstrument.h"

/** Finds the Ableton Live library on this Mac and reads the presets that are made of recordings.
    Nothing is copied: the recordings stay where Live put them, and a song only stores a preset's name.
    Live's own synths and effects exist only inside Live, so presets that need a synth are not listed. */
class AbletonLibrary
{
public:
    struct Preset { juce::String library, path, name, group; bool drums = false; };

    ~AbletonLibrary();

    /** Lists the presets in the background (a few seconds the first time, then from a saved list). */
    void find (std::function<void()> whenDone);
    /** The same, on the calling thread. */
    void findNow();
    const juce::Array<Preset>& presets() const      { return found; }

    struct Sound { juce::Array<SampleZone> zones; bool drums = false; int effectsLeftOut = 0; };
    /** `id` is "library/path/to/preset.adg", looked up inside the Ableton folders and nowhere else. */
    juce::Result read (const juce::String& id, Sound&) const;

private:
    struct Library { juce::String name; juce::File folder; };
    static juce::Array<Library> libraries();
    static juce::Result parse (const juce::File&, const juce::File& library, const juce::Array<Library>&, Sound&);
    static juce::Array<Preset> scan (const juce::Array<Library>&, const std::atomic<bool>& stop);

    juce::Array<Preset> found;
    std::thread worker;
    std::atomic<bool> stopping { false };
    std::shared_ptr<bool> alive = std::make_shared<bool> (true);
};
