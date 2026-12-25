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

    /** Autosave. The open song's own folder holds its sound; this puts the song itself beside it, so nothing the user saved is touched.
        `running` is what is being recorded at this moment (Session writes and reads it). */
    juce::Result keep (const juce::var& running);
    /** The song is safe in a file of the user's, so there is nothing to bring back. */
    void forget();

    /** A song whose app stopped before it was saved. */
    struct Unsaved { juce::File folder; juce::String name; juce::Time when; };
    /** The newest first. Songs open in another copy of the app are left out, and folders with nothing to save in them are cleared away. */
    static juce::Array<Unsaved> unsaved();
    /** Takes such a song over, in the folder it is in. Gives back what was being recorded. */
    juce::Result recover (const juce::File& unsavedFolder, juce::var& running);
    static void discard (const juce::File& unsavedFolder);
    /** A recording that was cut off says it is shorter than it is. Makes its header match the sound that reached the disk. */
    static bool repairWav (const juce::File&);
    /** Where open songs live. The tests use a place of their own. */
    static inline juce::File home;

    static double number (const juce::var& object, const char* key, double fallback);
    static juce::String newId();

    juce::var project;

private:
    juce::File folder;                       // unpacked audio, removed when the song closes
    std::map<juce::String, juce::File> files;
    /** Held while the song is open. macOS lets go of it if the app dies, which is how a crash is told from a second copy. */
    struct Lock
    {
        ~Lock();
        static std::unique_ptr<Lock> take (const juce::File& folder);
        int handle = -1;
    };
    std::unique_ptr<Lock> lock;
    juce::int64 kept = 0;                    // what was last written, to skip writing it again
    void letGo();
    void clear();
};
