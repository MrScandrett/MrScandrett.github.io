#pragma once
#include <bitset>
#include "Session.h"
#include "RollHarmony.h"
#include "MidiCurves.h"
#include "Playhead.h"

/** Edits the notes of one clip: pitch up and down, time across, velocity in the lane below.
    It works on its own copy and hands the whole list back after each change, so every change is one undo step. */
class PianoRoll : public juce::Component, private juce::Timer, private juce::ScrollBar::Listener
{
public:
    struct Note { juce::var json; int pitch = 60; double start = 0, length = 0.25, velocity = 0.8; bool chosen = false; };

    explicit PianoRoll (Session&);
    ~PianoRoll() override { stopTimer(); hush(); }
    void visibilityChanged() override { if (! isShowing()) hush(); }
    bool keyLit (int pitch) const { return sounding.test (pitch) || playing.test (pitch); }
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
    juce::Rectangle<int> velocityLane() const    { return bands[0]; }
    juce::Point<int> placeOf (double beat, int pitch) const;

    std::function<void()> onTouch, onClose, onScore;
    std::function<void(bool)> onWindow;
    void setFloating (bool b) { detach.setButtonText (b ? "Dock" : "Detach"); }
    void mouseExit (const juce::MouseEvent&) override { pointer = {-1, -1}; repaint(); }
    Playhead head { session };
    void showPlayhead (double seconds);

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
    enum Tool { pointerTool, pencil, brush, eraser, scissors, glue, marqueeTool };
    Tool tool = pointerTool;
    juce::TextButton buttons[7];
    juce::ComboBox toolBox, lengthBox;
    void chooseTool (Tool);
    void strokeTo (juce::Point<float>);
    void joinNext (int);
    double defaultLength() const;
    bool duplicate = false;
    juce::Point<float> previous;
    midiCurves::Bank bank;
    midiCurves::Lane oldCurve;
    juce::TextButton stack { "2 lanes" };
    juce::ComboBox picker[2], shape[2];
    juce::Rectangle<int> bands[2];
    int activeBand = 0;
    bool drawing = false;
    double activeTime = 0;
    int controller (int i) const { return picker[i].getSelectedId() - 2; }
    void setupControllers();
    void layoutControllers();
    void saveControllers();
    float controllerY (int i, int value) const;
    void editController (const juce::MouseEvent&, bool);
    void paintControllers (juce::Graphics&);
    enum class Drag { none, controller, loopRange, paintNotes, eraseNotes, drawNote, width, height, move, left, right, velocity, choose, keys, ruler };

    int track = -1;
    juce::String id, known;             // the clip, and its notes as last read or written
    double clipStart = 0, clipLength = 4;
    std::vector<Note> notes, before, copied;
    Drag drag = Drag::none;
    int held = -1;
    std::bitset<128> sounding, playing;
    juce::TextButton preview { "Preview" };
    juce::Slider level;
    juce::TextButton names { "Names" }, followHead { "Follow" }, smaller { "A-" }, larger { "A+" }, detach { "Detach" }, full { "Full" };
    int rowHeight = 17, keyWidth = 88, laneHeight = 62, wantedLane = 62, initial = 0;
    juce::Point<int> pointer {-1, -1};
    int keyAt (juce::Point<float>) const;
    void zoomRows (int size, float y);
    bool atWidth (juce::Point<int> p) const { return std::abs (p.x - grid.getX()) <= 3 && keyArea.contains (p); }
    bool atHeight (juce::Point<int> p) const { return std::abs (p.y - lane.getY()) <= 3 && p.x < lane.getRight(); }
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
    void hear (int pitch, double velocity, double chordStart = -1);
    void hush();
    void scrub (float x, const juce::ModifierKeys&);
    void zoomBy (double factor, float x);
    juce::TextButton timing { "Timing" }, applyTiming { "Apply" }, restoreTiming { "Restore" },
                     loopNotes { "Loop notes" }, loopOff { "Loop off" };
    juce::ComboBox groove, articulation;
    juce::Slider strength, swing, gate, human;
    double rangeStart = 0, rangeEnd = 0;
    juce::TextButton harmony { "Harmony" }, lockScale { "Scale lock" }, degrees { "Degrees" },
                     hearNext { "Hear next" }, scalesLink { "Scales" }, chordsLink { "Chords" }, circleLink { "Fifths" };
    juce::ComboBox rootBox, scaleBox;
    juce::Rectangle<int> analysisArea;
    void setupHarmony();
    void syncHarmony();
    void layoutHarmony (juce::Rectangle<int>);
    rollHarmony::Reading reading() const;
    void setupTiming();
    void layoutTiming (juce::Rectangle<int>);
    void setGroove();
    void lineUp (bool restore = false);
    void loopSelection();
    double loopPoint (const juce::MouseEvent&) const;
    void nudge (int semitones, double beats);
    void removeChosen();
    void paste (std::vector<Note>, double at);
    void timerCallback() override;
    void scrollBarMoved (juce::ScrollBar*, double) override;
};
