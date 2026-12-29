#pragma once
#include "Session.h"
#include "Icons.h"
#include "Theme.h"

/** A voice to try Live Choir on without the song: a sung vowel, the microphone or a sound file, played beside the song's own sound. */
class ChoirAudition : private juce::AudioIODeviceCallback
{
public:
    enum Source { none, vowel, microphone, file };

    explicit ChoirAudition (juce::AudioDeviceManager&);
    ~ChoirAudition() override;

    /** The input is counted among the device's own sockets, open or not. */
    void start (Source, int input = 0, std::shared_ptr<const juce::AudioBuffer<float>> sound = {}, double soundRate = 0);
    void stop();
    Source playing() const                      { return source; }
    void use (const LiveChoir::Settings&);
    double heard() const                        { return choir->heard(); }

    void record();
    bool recording() const                      { return taking; }
    double recorded() const                     { return rate > 0 ? taken / rate.load() : 0; }
    /** Ends the take and writes it. False when there was nothing to write. */
    bool finish (const juce::File&);
    static constexpr int longest = 60;          // seconds

    /** One block, as the sound card asks for it; the self-test calls it without one. */
    void render (const float* const* in, int numIn, float* const* out, int numOut, int size);
    void prepare (double sampleRate, int blockSize, const juce::BigInteger& openInputs);

private:
    void audioDeviceIOCallbackWithContext (const float* const* in, int numIn, float* const* out, int numOut, int size, const juce::AudioIODeviceCallbackContext&) override    { render (in, numIn, out, numOut, size); }
    void audioDeviceAboutToStart (juce::AudioIODevice*) override;
    void audioDeviceStopped() override {}

    juce::AudioDeviceManager& devices;
    juce::SpinLock lock;                        // the sound card skips a block rather than wait
    std::unique_ptr<LiveChoir> choir = std::make_unique<LiveChoir>();
    LiveChoir::Settings settings;
    Source source = none, wanted = none;
    std::shared_ptr<const juce::AudioBuffer<float>> loop;
    double loopRate = 0, place = 0, phase = 0;
    int socket = 0;
    float gain = 0;
    juce::BigInteger open;
    juce::AudioBuffer<float> work, take;
    std::atomic<double> rate { 0 };
    std::atomic<int> taken { 0 };
    std::atomic<bool> taking { false };
};

/** The lesson's Live Choir screen (assets/js/live-choir.js) for one channel of the song. Every change is heard at once and is one undo step. */
class ChoirView : public juce::Component, private juce::Timer
{
public:
    ChoirView (Session&, int trackIndex);
    ~ChoirView() override;

    void open (int trackIndex);
    bool follow();                              // false when the track is gone
    int trackIndex() const;
    std::function<void()> onChange, onPlay;
    std::function<bool (const juce::KeyPress&)> onKey;

    // For the self-test, and used by the buttons
    const LiveChoir::Settings& settings() const    { return now; }
    std::vector<int> singing() const;           // low to high
    void toggleNote (int);
    void setMidi (bool);
    void midi (const juce::MidiMessage&);
    void start (ChoirAudition::Source);
    void stop();
    void record();
    ChoirAudition& audition()                   { return trial; }

    void paint (juce::Graphics&) override;
    void resized() override;
    bool keyPressed (const juce::KeyPress&) override;

private:
    struct Look : StudioLook
    {
        Look();
        void drawButtonBackground (juce::Graphics&, juce::Button&, const juce::Colour&, bool over, bool down) override;
        void drawButtonText (juce::Graphics&, juce::TextButton&, bool over, bool down) override;
        void drawLinearSlider (juce::Graphics&, int x, int y, int w, int h, float pos, float, float, juce::Slider::SliderStyle, juce::Slider&) override;
        void drawRotarySlider (juce::Graphics&, int x, int y, int w, int h, float pos, float, float, juce::Slider&) override;
    };
    struct Dial { const char *name, *tip; double LiveChoir::Settings::* value; double low, high, normal; };
    static const Dial dials[6];

    void load();
    void change (const std::function<void()>&, bool newStep = true);
    void setChord (std::vector<int>);
    void sync();
    void say (const juce::String&);
    void chooseFile();
    void saveTake();
    void endTake();
    void timerCallback() override;
    juce::TextButton& button (juce::TextButton&, const juce::String& tip, std::function<void()>);
    void setUp (juce::Slider&, const juce::String& title, double low, double high, double normal, std::function<void (double)>);

    Session& session;
    Look look;
    juce::String id;
    LiveChoir::Settings now, stored;            // stored: what the song says, to notice undo
    std::vector<int> chord, fingers;            // in the order they were chosen; fingers are the keyboard's and never saved
    bool usingMidi = false, turning = false, wasTaking = false;
    ChoirAudition trial;
    juce::File take;
    double hears = 0;
    std::unique_ptr<juce::FileChooser> chooser;

    juce::TextButton power, playButton { "Play song" }, demoButton { "Demo vowel" }, micButton { "Microphone" }, loopButton { "Loop audio..." }, stopButton { "Stop" },
                     midiButton { "Use MIDI keys" }, recordButton { "Record take" }, addButton { "Add to song" }, saveButton { "Save WAV..." }, resetButton { "Reset mixer" };
    juce::ToggleButton hard { "Hard-tune lead" }, preserve { "Preserve formants" };
    juce::Slider knobs[6];
    juce::OwnedArray<juce::TextButton> characters, chords, keys;
    struct Voice { juce::Slider level, pan, cents; };
    Voice voices[LiveChoir::maxVoices];
    juce::Label status;
    juce::Rectangle<int> display, knobPanel, characterRow, chordRow, mixer;
    Tips tips { this };
};

struct ChoirWindow : juce::DocumentWindow
{
    ChoirWindow (Session& s, int track, juce::Component& near) : DocumentWindow ("Live Choir", juce::Colour (0xff101523), closeButton), view (s, track)
    {
        setUsingNativeTitleBar (true);
        setContentNonOwned (&view, true);
        setResizable (true, false);
        setResizeLimits (900, 680, 1600, 1000);
        centreAroundComponent (&near, getWidth(), getHeight());
        setVisible (near.isShowing());
        view.grabKeyboardFocus();
    }
    void closeButtonPressed() override    { if (onClose) onClose(); }
    std::function<void()> onClose;
    ChoirView view;
};
