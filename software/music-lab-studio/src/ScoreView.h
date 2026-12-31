#pragma once
#include "Session.h"
#include "Notation.h"
#include "Icons.h"
#include "Theme.h"

/** The notes of one clip as sheet music, to read and to edit. Like the piano roll it works on its own copy and hands the whole
    list back after each change, so every change is one undo step and the piano roll, the tracks and this page always agree. */
class ScoreView : public juce::Component, private juce::Timer
{
public:
    explicit ScoreView (Session&);
    ~ScoreView() override;

    bool open (int trackIndex, const juce::String& clipId);
    bool follow();                                      // false when the clip is gone
    int trackIndex() const                              { return track; }
    const juce::String& clipId() const                  { return id; }
    void showPlayhead (double seconds);

    std::function<void()> onTouch;
    std::function<bool (const juce::KeyPress&)> onKey;  // what this page doesn't use goes to the main window

    // For the self-test, and used by the buttons
    const notation::Page& page() const                  { return written; }
    const std::vector<notation::Finding>& findings() const    { return found; }
    juce::Point<float> placeOf (int note) const;        // the middle of its head, in this component
    juce::Point<float> placeOf (double beat, int step) const;
    void choose (std::vector<int> notes);
    void setWriting (bool);
    void press (const juce::KeyPress& k)                { keyPressed (k); }
    void toggleMark (const juce::String& id);
    void setDynamic (const juce::String& id);           // at the first chosen note; empty takes it away
    void addHairpin (bool louder);                      // under the chosen notes
    void addSlur();
    void fix (int finding);
    void addChord (const notation::Next&);
    void meterHere (int beats, int unit);
    void divideQuarter (int count);

    void paint (juce::Graphics&) override;
    void resized() override;
    bool keyPressed (const juce::KeyPress&) override;
    void mouseWheelMove (const juce::MouseEvent&, const juce::MouseWheelDetails&) override;

private:
    struct Sheet;
    struct Helper;
    struct Symbol;
    struct Head { int note, staff, step, piece; juce::Rectangle<float> box; };
    struct Column { int tick; float x; };
    struct Measure { int bar; float x, right; std::vector<Column> columns; };
    struct System { float top = 0, height = 0; std::vector<float> staffY; std::vector<Measure> measures; float left = 0, right = 0; };   // staffY: the bottom line

    Session& session;
    int track = -1;
    juce::String id, known;
    juce::Array<juce::var> notes;
    juce::var score;
    double clipStart = 0, clipLength = 4, offset = 0;   // offset: beats from the bar line to the clip's start
    int firstBar = 0;
    std::vector<int> chosen;
    notation::Key key;
    notation::Page written;
    std::vector<notation::In> in;
    std::vector<notation::Finding> found;
    std::vector<notation::Named> names;

    std::vector<System> systems;
    std::vector<Head> heads;
    float space = 9;                    // between two staff lines
    bool writing = false, showNames = true;
    notation::Value value { 24, 0, false };
    int sharpen = 0;                    // -1, 0, 1 for the next written note; 2 is a natural
    bool alterNext = false;
    double cursor = 0;                  // beats in the clip
    int lastPitch = 60;
    std::vector<int> sounding;
    double soundsUntil = 0, playhead = -1;

    juce::Viewport view;
    std::unique_ptr<Sheet> sheet;
    std::unique_ptr<Helper> helper;
    juce::OwnedArray<Symbol> values, marks, signs;
    juce::TextButton selectButton { "Select" }, writeButton { "Write" }, slurButton { "Slur" }, louder { "Louder" }, softer { "Softer" }, barButton { "+ Bar" }, namesButton { "Chords" }, zoomOut { "-" }, zoomIn { "+" };
    juce::ComboBox dynamicBox, staffBox, root, scale, sig;
    juce::ToggleButton snap { "Keep to the key" };
    std::vector<int> gaps;              // toolbar groups
    Tips tips { this };

    bool isDrums() const;
    int finest() const;
    void work();                        // notes to page, page to places
    void layOut();
    void refreshTools();
    void commit();
    void reLevel (const juce::var& before);
    std::vector<int> targets() const;   // the chosen notes, first to last
    double startOf (int note) const     { return (double) notes[note]["start"]; }
    double writtenAt (int note) const   { return written.start[(size_t) note] / 24.0 - offset; }
    double endOf (int note) const       { return startOf (note) + notation::lengthOf (notes[note]); }
    juce::var makeNote (int pitch, double at, double length) const;
    int bottomStep (int staff) const    { const auto s = written.staves[(size_t) staff]; return s == notation::Staff::bass ? 25 : 37; }
    int stepOf (int note) const;
    float yOf (const System&, int staff, int step) const;
    float xOf (const System&, double tick) const;
    const System* systemAt (double tick) const;
    void write (int pitch, double at, bool intoChord, int staff);
    void writeLetter (int letter, bool intoChord);
    void changeValue (notation::Value);
    void move (int steps, int halfSteps);
    void alter (int by);
    void removeChosen();
    void stepAlong (int way, bool extend);
    void hear (const std::vector<int>& pitches);
    void hush();
    void reveal (double tick);
    void timerCallback() override;
};

struct ScoreWindow : juce::DocumentWindow
{
    ScoreWindow (Session& s, juce::Component& near) : DocumentWindow ("Sheet music", juce::Colour (theme::now().back), closeButton | maximiseButton), view (s)
    {
        setUsingNativeTitleBar (true);
        setContentNonOwned (&view, false);
        setResizable (true, false);
        setResizeLimits (900, 420, 4000, 3000);
        const auto around = near.getScreenBounds();
        setBounds (around.withSizeKeepingCentre (juce::jmin (1120, around.getWidth() - 60), juce::jmin (640, around.getHeight() - 80)));
        setVisible (near.isShowing());
        view.grabKeyboardFocus();
    }
    void closeButtonPressed() override    { if (onClose) onClose(); }
    std::function<void()> onClose;
    ScoreView view;
};
