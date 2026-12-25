#pragma once
#include "Common.h"

/** A Music Lab song (.mlab.zip). The project.json is kept whole and only added to, so anything
    this app doesn't understand yet (effects, EQ, automation) is still there when the song is
    opened on the website again. */
class SongFile
{
public:
    SongFile();
    ~SongFile();

    juce::Result load (const juce::File& zip);
    juce::Result save (const juce::File& zip) const;
    void makeNew (const juce::String& starter = {});

    juce::String name() const;
    double secondsPerBeat() const;
    double lengthSeconds() const;
    juce::Array<juce::var>* tracks() const;
    juce::var addTrack (bool instrument, const juce::String& name);

    juce::File audioFile (const juce::String& bufferId) const;
    /** Lists a finished recording in the song and returns its buffer id. */
    juce::String addRecording (const juce::File&, const juce::String& name, double sampleRate);

    juce::File recordingsFolder() const    { return folder.getChildFile ("recordings"); }

    static double number (const juce::var& object, const char* key, double fallback);
    static juce::String newId();

    juce::var project;

private:
    juce::File folder;                       // unpacked audio, removed when the song closes
    std::map<juce::String, juce::File> files;
    void clear();
};
