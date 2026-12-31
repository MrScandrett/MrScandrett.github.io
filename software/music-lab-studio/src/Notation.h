#pragma once
#include "Common.h"

/** Turns a clip's notes into written music: bars, note values, ties, rests, beams and spelling. No drawing and no engine,
    so the self-test can check it on its own. Lengths are ticks, 24 to a quarter note (a sixteenth is 6, a triplet eighth 8). */
namespace notation
{
constexpr int quarter = 24;

/** The song's key, as project.key keeps it. "chromatic" means none was chosen. */
struct Key
{
    int root = 0;
    juce::String scale { "chromatic" };
    bool snap = false;

    static Key of (const juce::var& project);
    static juce::StringArray scales();
    bool known() const                       { return scale != "chromatic"; }
    bool minorish() const                    { return scale.contains ("minor") || scale == "blues" || scale == "dorian"; }
    juce::Array<int> tones() const;          // half steps above the root
    bool contains (int pitch) const;
    int nearest (int pitch) const;           // the closest note of the scale; ties go down, as on the website
    /** The key signature: sharps above zero, flats below. */
    int fifths() const;
    juce::String name() const;               // "E-flat major"
    static juce::String rootName (int root, const juce::String& scale);
};

/** A place on the staff: 7 to an octave, middle C is 35. */
struct Spelled
{
    int step = 35, alter = 0;
    juce::String name() const;               // "F-sharp"
    juce::String sign() const;               // "F♯"
};
Spelled spell (int pitch, const Key&);
int naturalPitch (int step);
/** What a place on the staff means in this key: its natural note with the signature's sharp or flat. */
int pitchAt (int step, const Key&);
int signatureAlter (int step, int fifths);
/** Up or down by steps of the scale, or of the staff when no key is chosen. */
int stepwise (int pitch, int by, const Key&);

// Drums are written where drummers read them.
int drumStep (int pitch);
int drumAt (int step);
bool drumCross (int pitch);

struct Value { int base = 24, dots = 0; bool triplet = false; int ticks() const; int flags() const { return base >= 24 ? 0 : base == 12 ? 1 : base == 6 ? 2 : 3; } };

struct In { int pitch = 60; double start = 0, length = 1; };       // beats from the start of the clip

/** A note, chord or rest as it is drawn. Long ones are several pieces tied together. */
struct Piece
{
    int staff = 0, voice = 0, start = 0;    // ticks from the start of the first bar
    Value value;
    std::vector<int> notes;                 // places in the list that came in; none for a rest
    bool tied = false, whole = false;       // tied to the next piece; a rest for the whole bar
    int beam = -1, tuplet = -1;             // which group in its bar
    bool rest() const    { return notes.empty(); }
    int end() const      { return start + value.ticks(); }
};
struct Bar { int start = 0, length = 96; std::vector<Piece> pieces; };

enum class Staff { automatic, treble, bass, grand, drums };
struct Options
{
    int beats = 4, unit = 4;
    double offset = 0;                      // beats from the bar line to the clip's start
    double length = 4;                      // the clip's
    int finest = 6;
    Staff staff = Staff::automatic;
    Key key;
};
struct Page
{
    std::vector<Bar> bars;
    std::vector<Staff> staves;              // top to bottom
    std::vector<int> start, end, staffOf;   // for every note: written ticks from the first bar line
    std::vector<int> groups;                // the beats of one bar
    int tight = 0;                          // notes that had to be shortened because three parts overlap
};
Page write (const std::vector<In>&, const Options&);
// Per-note voice: 0 automatic, 1 upper, 2 lower.
Page write (const std::vector<In>&, const Options&, const std::vector<int>&);
/** The values that fill a stretch of one bar, as a musician would write it. */
std::vector<Value> fill (int from, int to, const std::vector<int>& groups, const std::vector<bool>& tripletBeats, bool rest);
std::vector<int> beatsOf (int beats, int unit);

//==============================================================================
// Marks. They are kept on the notes ("marks", "written") and on the clip ("score"), and change how the notes sound, so the
// website plays them too: `duration` is always how long a note sounds, `written` how long it looks.
struct Mark { const char* id; const char* words; double length, loud; };
const std::vector<Mark>& marks();
double lengthOf (const juce::var& note);                                // as written
bool isMarked (const juce::var& note, const juce::String& id);
void mark (const juce::var& note, const juce::String& id, bool on);     // length and velocity follow
void setWritten (const juce::var& note, double length);

struct Dynamic { const char* id; double level; };
const std::vector<Dynamic>& dynamics();                                 // ppp to fff, as velocity
/** How loud the page asks for at a beat. 0.8, the website's own default, where nothing is written. */
double levelAt (const juce::var& score, double beat);

//==============================================================================
/** The grammar check: what a listener might trip over, in plain words. Hints, not mistakes. */
struct Finding { juce::String kind, words; int note = -1; double beat = 0; juce::String fix; int to = -1; };      // `to` is the pitch the fix gives
std::vector<Finding> check (const std::vector<In>&, const Page&, const Key&, bool drums);

struct Chord { int root = -1, bass = -1; juce::String quality; bool found() const { return root >= 0; } };
Chord chordOf (const std::vector<std::pair<int, double>>& pitchesAndWeights);
juce::String name (const Chord&, const Key&);
juce::String roman (const Chord&, const Key&);
struct Named { double beat = 0; Chord chord; };
std::vector<Named> chords (const std::vector<In>&, const Page&);

/** Chords that commonly come next, most usual first. */
struct Next { Chord chord; juce::String roman, name, why; std::vector<int> pitches; };
std::vector<Next> after (const Chord&, const Key&);
}
