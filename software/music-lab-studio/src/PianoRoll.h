#pragma once
#include "Session.h"
#include "Playhead.h"

/** Edits the notes of one clip: pitch up and down, time across, velocity in the lane below.
    It works on its own copy and hands the whole list back after each change, so every change is one undo step. */
class PianoRoll : public juce::Component, private juce::Timer, private juce::ScrollBar::Listener
{
public:
    struct Note { juce::var json; int pitch = 60; double start = 0, length = 0.25, velocity = 0.8; bool chosen = false; };

    explicit PianoRoll (Session&);
private:
    Session& session;
public:

    /** Shows a clip; false when it isn't one with notes. */
    bool open (int trackIndex, const juce::String& clipId);
    /** Follows the song after an undo or an edit elsewhere; false when the clip is gone. */
    bool follow();
    bool handleKey (const juce::KeyPress&);
    int trackIndex() const                       { return track; }
    const juce::String& clipId() const           { return id; }
    const std::vector<Note>& allNotes() const    { return notes; }
    /** Where a note is drawn, and the velocity lane. */
    juce::Rectangle<float> boxOf (const Note&) const;
    juce::Rectangle<int> velocityLane() const    { return lane; }
    juce::Point<int> placeOf (double beat, int pitch) const;

    std::function<void()> onTouch, onClose, onScore;
    Playhead head { session };
    void showPlayhead (double seconds)           { head.show (seconds); }

    void paint (juce::Graphics&) override;
    void resized() override;
    void mouseDown (const juce::MouseEvent&) override;
    void mouseDrag (const juce::MouseEvent&) override;
    void mouseUp (const juce::MouseEvent&) override;
    void mouseMove (const juce::MouseEvent&) override;
    void mouseDoubleClick (const juce::MouseEvent&) override;
    void mouseWheelMove (const juce::MouseEvent&, const juce::MouseWheelDetails&) override;
    void mouseMagnify (const juce::MouseEvent&, float) override;

private:
    enum class Drag { none, move, left, right, velocity, choose, keys, ruler };

    int track = -1;
    juce::String id, known;             // the clip, and its notes as last read or written
    double clipStart = 0, clipLength = 4;
    std::vector<Note> notes, before, copied;
    Drag drag = Drag::none;
    int held = -1, sounding = -1;       // the note under the mouse; the one being heard
    double soundsUntil = 0, lastLength = 0;
    juce::Point<float> from;
    juce::Rectangle<float> marquee;

    double perBeat = 40, left = 0;      // pixels for a beat; beats at the left edge
    double top = 40;                    // rows scrolled past
    juce::Rectangle<int> ruler, keyArea, grid, lane;
    juce::ScrollBar across { false }, down { true };
    juce::ComboBox gridBox;
    juce::TextButton quantize { "Quantize" }, zoomOut { "-" }, zoomIn { "+" }, fit { "Fit" }, done { "Done" }, scoreButton { "Sheet music" };

    bool read();
    void commit();
    void showAll();
    void place();
    double step() const;
    double snap (double beats, const juce::ModifierKeys&) const;
    double beatAt (float x) const                { return left + (x - (float) grid.getX()) / perBeat; }
    int pitchAt (float y) const;
    float xOf (double beat) const                { return (float) (grid.getX() + (beat - left) * perBeat); }
    float yOf (int pitch) const;
    int noteAt (juce::Point<float>) const;
    Drag edgeOf (const Note&, float x) const;
    bool isDrums() const;
    bool anyChosen() const;
    void hear (int pitch, double velocity);
    void hush();
    void scrub (float x, const juce::ModifierKeys&);
    void zoomBy (double factor, float x);
    void lineUp();
    void nudge (int semitones, double beats);
    void removeChosen();
    void paste (std::vector<Note>, double at);
    void timerCallback() override;
    void scrollBarMoved (juce::ScrollBar*, double) override;
};
