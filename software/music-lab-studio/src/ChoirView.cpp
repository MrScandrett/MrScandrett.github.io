#include "ChoirView.h"

//==============================================================================
ChoirAudition::ChoirAudition (juce::AudioDeviceManager& d) : devices (d)
{
    choir->reset();
    devices.addAudioCallback (this);
}

ChoirAudition::~ChoirAudition()    { devices.removeAudioCallback (this); }

void ChoirAudition::audioDeviceAboutToStart (juce::AudioIODevice* d)
{
    prepare (d->getCurrentSampleRate(), d->getCurrentBufferSizeSamples(), d->getActiveInputChannels());
}

void ChoirAudition::prepare (double sampleRate, int blockSize, const juce::BigInteger& inputs)
{
    const juce::SpinLock::ScopedLockType sl (lock);
    rate = sampleRate;
    open = inputs;
    work.setSize (2, juce::jmax (64, blockSize));
    taking = false;                                 // a take can't change speed halfway
    choir->reset();
}

void ChoirAudition::start (Source s, int input, std::shared_ptr<const juce::AudioBuffer<float>> sound, double soundRate)
{
    const juce::SpinLock::ScopedLockType sl (lock);
    source = wanted = s;
    socket = input;
    std::swap (loop, sound);                        // the old one is let go after the lock, on this thread
    loopRate = soundRate;
    place = phase = 0;
    gain = 0;
    choir->reset();
}

void ChoirAudition::stop()
{
    const juce::SpinLock::ScopedLockType sl (lock);
    source = none;                                  // `wanted` goes on for the moment it takes to fade out
}

void ChoirAudition::use (const LiveChoir::Settings& s)
{
    const juce::SpinLock::ScopedLockType sl (lock);
    settings = s;
    settings.on = true;
    settings.wet = 1;
}

void ChoirAudition::record()
{
    juce::AudioBuffer<float> room (2, (int) (rate * longest));
    const juce::SpinLock::ScopedLockType sl (lock);
    std::swap (take, room);
    taken = 0;
    taking = take.getNumSamples() > 0;
}

bool ChoirAudition::finish (const juce::File& f)
{
    { const juce::SpinLock::ScopedLockType sl (lock); taking = false; }
    const int length = taken;
    if (length == 0) return false;
    f.getParentDirectory().createDirectory();
    f.deleteFile();
    auto stream = std::make_unique<juce::FileOutputStream> (f);
    if (! stream->openedOk()) return false;
    juce::WavAudioFormat format;
    std::unique_ptr<juce::AudioFormatWriter> w (format.createWriterFor (stream.get(), rate, 2, 24, {}, 0));
    if (w == nullptr) return false;
    stream.release();
    const bool written = w->writeFromAudioSampleBuffer (take, 0, length);
    w.reset();
    taken = 0;
    take.setSize (0, 0);
    return written;
}

void ChoirAudition::render (const float* const* in, int numIn, float* const* out, int numOut, int total)
{
    for (int c = 0; c < numOut; ++c) if (out[c] != nullptr) juce::FloatVectorOperations::clear (out[c], total);
    const juce::SpinLock::ScopedTryLockType sl (lock);
    if (! sl.isLocked() || wanted == none || rate <= 0) return;

    const float* mic = nullptr;
    if (wanted == microphone && open[socket])
    {
        int nth = 0;                                // only the open sockets are handed over
        for (int i = 0; i < socket; ++i) nth += open[i];
        if (nth < numIn) mic = in[nth];
    }
    for (int from = 0; from < total; from += work.getNumSamples())
    {
        const int size = juce::jmin (work.getNumSamples(), total - from);
        auto* l = work.getWritePointer (0);
        auto* r = work.getWritePointer (1);
        for (int i = 0; i < size; ++i)
        {
            float x = 0;
            if (wanted == vowel)
            {
                static constexpr double parts[] { .24, .18, .33, .19, .05, .11, .07, .02, .01, .02 };       // the lesson's
                phase += 220 / rate; phase -= std::floor (phase);
                for (int n = 0; n < 10; ++n) x += (float) (parts[n] * std::sin (juce::MathConstants<double>::twoPi * (n + 1) * phase));
            }
            else if (wanted == microphone) x = mic != nullptr ? mic[from + i] : 0;
            else if (loop != nullptr && loop->getNumSamples() > 1)
            {
                const int length = loop->getNumSamples(), a = (int) place % length;
                const auto* d = loop->getReadPointer (0);
                x = d[a] + (d[(a + 1) % length] - d[a]) * (float) (place - std::floor (place));
                place += loopRate / rate;
                if (place >= length) place -= length;
            }
            l[i] = r[i] = x;
        }
        choir->render (l, r, size, rate, settings);
        if (taking)
        {
            const int n = juce::jmin (size, take.getNumSamples() - taken);
            for (int c = 0; c < 2; ++c) take.copyFrom (c, taken, work, c, 0, n);
            taken += n;
            if (taken >= take.getNumSamples()) taking = false;
        }
        for (int i = 0; i < size; ++i)
        {
            gain += ((source != none ? 0.32f : 0.0f) - gain) * 0.002f;
            if (numOut == 1) { if (out[0] != nullptr) out[0][from + i] = gain * 0.5f * (l[i] + r[i]); continue; }
            if (numOut > 0 && out[0] != nullptr) out[0][from + i] = gain * l[i];
            if (numOut > 1 && out[1] != nullptr) out[1][from + i] = gain * r[i];
        }
    }
    if (source == none && gain < 1.0e-4f) { wanted = none; gain = 0; choir->reset(); }
}

//==============================================================================
namespace
{
    const juce::Colour ink (0xffe8f1ff), soft (0xffcdd9ef), teal (0xff72edda), deep (0xff090f1a), edge (0xff596a86), face (0xff303f56);

    juce::String noteName (int n)
    {
        static const char* names[] { "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B" };
        return juce::String (names[n % 12]).replace ("#", juce::String::charToString (0x266f)) + juce::String (n / 12 - 1);
    }
    bool isSharp (int n)                    { return juce::String (" 1 3 6 8 10 ").contains (" " + juce::String (n % 12) + " "); }
    const juce::String dot = juce::String (" ") + juce::String::charToString (0xb7) + " ";
    constexpr int firstKey = 48, lastKey = 72;

    struct Character { const char* name; double mix, glide, throat, human, breath, width; bool hard, preserve; };
    constexpr Character people[] { { "Natural choir", 85, 60, 100, 70, 100, 70, false, true }, { "Crystal", 100, 1, 100, 0, 40, 80, true, false },
                                   { "Giants", 90, 80, 135, 50, 60, 60, false, true }, { "Small voices", 90, 20, 75, 30, 60, 80, false, true } };
    const std::pair<const char*, std::vector<int>> presets[] { { "C major", { 60, 64, 67 } }, { "C minor", { 60, 63, 67 } }, { "Cmaj7", { 60, 64, 67, 71 } }, { "Open fifth", { 57, 64 } }, { "Clear", {} } };
}

const ChoirView::Dial ChoirView::dials[6] {
    { "Harmony", "Balance of your own voice and the choir", &LiveChoir::Settings::mix, 0, 100, 85 },
    { "Glide", "How slowly each voice slides to its next note", &LiveChoir::Settings::glide, 1, 400, 20 },
    { "Throat", "Singer size: longer sounds larger, shorter sounds smaller", &LiveChoir::Settings::throat, 70, 140, 100 },
    { "Humanize", "Late entries and drifting pitch, like separate people", &LiveChoir::Settings::human, 0, 100, 0 },
    { "Breath", "Consonants and air that pass around the pitch shifter", &LiveChoir::Settings::breath, 0, 100, 100 },
    { "Width", "How far apart the voices stand", &LiveChoir::Settings::width, 0, 100, 65 } };

//==============================================================================
ChoirView::Look::Look()
{
    setColour (juce::TextButton::buttonColourId, face);
    setColour (juce::TextButton::buttonOnColourId, teal);
    setColour (juce::TextButton::textColourOffId, juce::Colours::white);
    setColour (juce::TextButton::textColourOnId, juce::Colour (0xff09231f));
    setColour (juce::ToggleButton::textColourId, ink);
    setColour (juce::ToggleButton::tickColourId, teal);
    setColour (juce::ToggleButton::tickDisabledColourId, edge);
    setColour (juce::Label::textColourId, soft);
}

void ChoirView::Look::drawButtonBackground (juce::Graphics& g, juce::Button& b, const juce::Colour& fill, bool over, bool down)
{
    const bool key = b.getProperties().contains ("note"), sharp = b.getProperties()["sharp"];
    const auto box = b.getLocalBounds().toFloat().reduced (key ? 1.0f : 0.5f);
    auto colour = ! key || b.getToggleState() ? fill : juce::Colour (sharp ? 0xff090d16 : 0xffeef2fa);
    if (down) colour = colour.darker (0.2f); else if (over) colour = key && ! sharp ? colour.darker (0.08f) : colour.brighter (0.15f);
    const float round = key ? 4.0f : 8.0f;
    g.setColour (colour.withMultipliedAlpha (b.isEnabled() ? 1.0f : 0.5f));
    g.fillRoundedRectangle (box, round);
    const bool focus = b.hasKeyboardFocus (true);
    g.setColour (focus ? juce::Colours::orange : edge.withMultipliedAlpha (b.isEnabled() ? 1.0f : 0.5f));
    g.drawRoundedRectangle (focus ? box.reduced (1) : box, round, focus ? 2.5f : 1.0f);
}

void ChoirView::Look::drawButtonText (juce::Graphics& g, juce::TextButton& b, bool, bool)
{
    const bool key = b.getProperties().contains ("note"), light = key && ! b.getToggleState() && ! (bool) b.getProperties()["sharp"];
    g.setColour ((light ? juce::Colour (0xff101525) : b.findColour (b.getToggleState() ? juce::TextButton::textColourOnId : juce::TextButton::textColourOffId)).withMultipliedAlpha (b.isEnabled() ? 1.0f : 0.5f));
    g.setFont (juce::FontOptions (key ? 11.0f : 14.0f, juce::Font::bold));
    g.drawText (b.getButtonText(), key ? b.getLocalBounds().withTrimmedBottom (6).removeFromBottom (18) : b.getLocalBounds().reduced (4, 0), juce::Justification::centred);
}

void ChoirView::Look::drawLinearSlider (juce::Graphics& g, int x, int y, int w, int h, float pos, float, float, juce::Slider::SliderStyle, juce::Slider& s)
{
    const float middle = (float) y + (float) h / 2, zero = s.getMinimum() < 0 ? (float) x + (float) w / 2 : (float) x, strength = s.isEnabled() ? 1.0f : 0.35f;
    g.setColour (deep);
    g.fillRoundedRectangle ((float) x, middle - 2, (float) w, 4, 2);
    g.setColour (teal.withMultipliedAlpha (strength));
    g.fillRoundedRectangle (juce::jmin (zero, pos), middle - 2, std::abs (pos - zero), 4, 2);
    g.fillEllipse (pos - 6, middle - 6, 12, 12);
    if (s.hasKeyboardFocus (true)) { g.setColour (juce::Colours::orange); g.drawEllipse (pos - 7, middle - 7, 14, 14, 2.5f); }
}

void ChoirView::Look::drawRotarySlider (juce::Graphics& g, int x, int y, int w, int h, float pos, float, float, juce::Slider& s)
{
    constexpr float reach = juce::MathConstants<float>::pi * 0.75f;
    const float size = (float) juce::jmin (w, h) - 4, angle = (pos * 2 - 1) * reach, strength = s.isEnabled() ? 1.0f : 0.4f;
    const auto box = juce::Rectangle<int> (x, y, w, h).toFloat().withSizeKeepingCentre (size, size);
    const auto arc = [&] (float to, juce::Colour c)
    {
        juce::Path p;
        p.addCentredArc (box.getCentreX(), box.getCentreY(), size / 2 - 3, size / 2 - 3, 0, -reach, to, true);
        g.setColour (c);
        g.strokePath (p, juce::PathStrokeType (5));
    };
    arc (reach, juce::Colour (0xff0a101c));
    arc (angle, teal.withMultipliedAlpha (strength));
    const auto cap = box.reduced (8);
    g.setGradientFill (juce::ColourGradient (juce::Colour (0xff7488a8), cap.getX() + cap.getWidth() * .35f, cap.getY() + cap.getHeight() * .25f, juce::Colour (0xff26334a), cap.getRight(), cap.getBottom(), true));
    g.fillEllipse (cap);
    g.setColour (juce::Colours::white.withMultipliedAlpha (strength));
    const auto c = box.getCentre();
    g.drawLine ({ c.getPointOnCircumference (cap.getWidth() / 2 - 15, angle), c.getPointOnCircumference (cap.getWidth() / 2 - 3, angle) }, 3);
    if (s.hasKeyboardFocus (true)) { g.setColour (juce::Colours::orange); g.drawEllipse (box.reduced (1), 2.5f); }
}

//==============================================================================
ChoirView::ChoirView (Session& s, int index) : session (s), trial (s.getEngine().getDeviceManager().deviceManager)
{
    setLookAndFeel (&look);
    setTitle ("Live Choir");
    setWantsKeyboardFocus (true);
    status.setFont (juce::FontOptions (14.0f));
    status.setMinimumHorizontalScale (0.8f);
    addAndMakeVisible (status);

    button (power, "Turns Live Choir on or off on this channel", [this] { change ([this] { now.on = ! now.on; }); });
    button (playButton, "Plays the song, with this channel through the choir (Space)", [this] { trial.stop(); if (onPlay) onPlay(); sync(); });
    button (demoButton, "A steady sung A, to hear what each control does", [this] { start (ChoirAudition::vowel); });
    button (micButton, "Sing into the choir. Wear headphones, or it will howl.", [this] { start (ChoirAudition::microphone); });
    button (loopButton, "Tries the choir on a sound file, round and round", [this] { chooseFile(); });
    button (stopButton, "Stops the song or the sound you are trying", [this] { stop(); });
    button (midiButton, "Hold chords on a MIDI keyboard. The chord saved in the song comes back when you turn this off.", [this] { setMidi (! usingMidi); });
    button (recordButton, "Records what you are trying, up to 60 seconds", [this] { record(); });
    button (addButton, "Puts the take on a new track at the playhead", [this]
    {
        if (session.addTake (take, "Live Choir") < 0) return say ("Stop recording first.");
        take = juce::File();
        say ("The take is on a new track.");
        sync();
    });
    button (saveButton, "Saves the take as a file", [this] { saveTake(); });
    button (resetButton, "Every voice back to full level, its own place and exact tuning", [this]
    {
        change ([this] { now.level.fill (100); now.pan.fill (0); now.cents.fill (0); now.width = 65; });
    });
    recordButton.setColour (juce::TextButton::textColourOffId, juce::Colour (0xffffb9b1));
    recordButton.setColour (juce::TextButton::buttonOnColourId, theme::red);
    recordButton.setColour (juce::TextButton::textColourOnId, juce::Colours::white);

    for (int i = 0; i < 6; ++i)
    {
        const auto& d = dials[i];
        setUp (knobs[i], d.name, d.low, d.high, d.normal, [this, &d] (double v)
        {
            now.*d.value = v;
            if (d.value == &LiveChoir::Settings::throat && v != 100) now.preserve = true;        // another throat needs its own formants
        });
        knobs[i].setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
        knobs[i].setTooltip (d.tip);
    }
    for (auto* b : { &hard, &preserve }) addAndMakeVisible (b);
    hard.setTooltip ("Pulls your own voice to the nearest note");
    preserve.setTooltip ("Keeps the shape of the mouth while the pitch moves, so high voices don't sound like chipmunks");
    hard.onClick = [this] { change ([this] { now.hard = hard.getToggleState(); }); };
    preserve.onClick = [this] { change ([this] { now.preserve = preserve.getToggleState(); if (! now.preserve) now.throat = 100; }); };

    for (const auto& p : people)
        button (*characters.add (new juce::TextButton (p.name)), "Changes the sound and keeps your chord", [this, &p]
        {
            change ([this, &p] { now.mix = p.mix; now.glide = p.glide; now.throat = p.throat; now.human = p.human; now.breath = p.breath; now.width = p.width; now.hard = p.hard; now.preserve = p.preserve; });
        });
    for (const auto& p : presets)
        button (*chords.add (new juce::TextButton (p.first)), p.second.empty() ? "No harmony: only your own voice" : "Sings this chord", [this, &p] { setChord (p.second); });
    for (int n = firstKey; n <= lastKey; ++n)
    {
        auto* k = keys.add (new juce::TextButton (noteName (n)));
        k->getProperties().set ("note", n);
        k->getProperties().set ("sharp", isSharp (n));
        button (*k, {}, [this, n] { toggleNote (n); });
    }
    for (int i = 0; i < LiveChoir::maxVoices; ++i)
    {
        const auto n = (size_t) i;
        const auto name = "Voice " + juce::String (i + 1);
        setUp (voices[i].level, name + " level", 0, 100, 100, [this, n] (double v) { now.level[n] = v; });
        setUp (voices[i].pan, name + " pan", -100, 100, 0, [this, n] (double v) { now.pan[n] = v; });
        setUp (voices[i].cents, name + " cents", -50, 50, 0, [this, n] (double v) { now.cents[n] = v; });
    }
    session.onMidi = [this] (const juce::MidiMessage& m) { midi (m); };
    setSize (1000, 720);
    open (index);
    say ("Play the song, or try a sound below. Start low, with headphones.");
    startTimerHz (20);
}

ChoirView::~ChoirView()
{
    stopTimer();
    session.onMidi = nullptr;
    session.playChoir ({}, {});
    setLookAndFeel (nullptr);
}

juce::TextButton& ChoirView::button (juce::TextButton& b, const juce::String& tip, std::function<void()> press)
{
    b.setTooltip (tip);
    b.onClick = std::move (press);
    addAndMakeVisible (b);
    return b;
}

void ChoirView::setUp (juce::Slider& s, const juce::String& title, double low, double high, double normal, std::function<void (double)> use)
{
    s.setTitle (title);
    s.setSliderStyle (juce::Slider::LinearHorizontal);
    s.setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
    s.setRange (low, high, 1);
    s.setDoubleClickReturnValue (true, normal);
    s.setScrollWheelEnabled (false);
    s.setWantsKeyboardFocus (true);
    s.onDragStart = [this] { session.checkpoint(); turning = true; };
    s.onDragEnd = [this] { turning = false; if (onChange) onChange(); };
    s.onValueChange = [this, &s, use = std::move (use)] { change ([&] { use (s.getValue()); }, ! turning); };
    addAndMakeVisible (s);
}

int ChoirView::trackIndex() const
{
    for (int i = 0; i < session.tracks.size(); ++i) if (session.tracks[i]->json["id"].toString() == id) return i;
    return -1;
}

void ChoirView::open (int index)
{
    id = session.tracks[index]->json["id"].toString();
    load();
}

bool ChoirView::follow()
{
    const int i = trackIndex();
    if (i < 0) return false;
    if (! turning && ! (Session::choirSettings (session.tracks[i]->json) == stored)) load();
    return true;
}

/** From the song. A preset opens as the notes it sings, so it can be changed one voice at a time. */
void ChoirView::load()
{
    const auto& json = session.tracks[trackIndex()]->json;
    now = stored = Session::choirSettings (json);
    if (! Session::hasChoir (json)) { now.mix = 85; now.width = 65; now.mode = 2; }      // the lesson's own start
    chord = now.chord();
    now.hard = now.tunesLead();
    now.mode = 0;
    sync();
}

std::vector<int> ChoirView::singing() const
{
    auto list = usingMidi ? fingers : chord;
    std::sort (list.begin(), list.end());
    return list;
}

/** Any change to a channel that has no choir yet also turns it on. */
void ChoirView::change (const std::function<void()>& make, bool newStep)
{
    const int i = trackIndex();
    if (i < 0 || session.isRecording() || session.isExporting()) return sync();
    if (newStep) session.checkpoint();
    const bool isNew = ! Session::hasChoir (session.tracks[i]->json), was = now.on;
    make();
    if (isNew && was == now.on) now.on = true;
    auto saved = chord;
    std::sort (saved.begin(), saved.end());
    now.note.fill (-1);
    for (size_t n = 0; n < saved.size(); ++n) now.note[n] = saved[n];
    if (! session.setChoir (i, now)) say ("All eight effect slots on this channel are in use. Remove one to add Live Choir.");
    stored = Session::choirSettings (session.tracks[i]->json);
    sync();
    if (newStep && onChange) onChange();
}

void ChoirView::setChord (std::vector<int> notes)
{
    std::vector<int> list;
    for (const int n : notes) if (std::find (list.begin(), list.end(), n) == list.end()) list.push_back (n);
    if (list.size() > LiveChoir::maxVoices) list.erase (list.begin(), list.end() - LiveChoir::maxVoices);       // the oldest makes room
    if (usingMidi)
    {
        fingers = list;
        session.playChoir (id, singing());
        sync();
    }
    else change ([&] { chord = list; });
}

void ChoirView::toggleNote (int n)
{
    auto list = usingMidi ? fingers : chord;
    if (const auto at = std::find (list.begin(), list.end(), n); at != list.end()) list.erase (at); else list.push_back (n);
    setChord (list);
}

void ChoirView::setMidi (bool on)
{
    usingMidi = on;
    fingers.clear();
    if (on)
    {
        session.lookForKeyboards();
        say (session.keyboards().isEmpty() ? "No MIDI keyboard yet. Plug one in and hold a chord, or use the keys below."
                                           : "Hold MIDI keys to sing a chord. Turn this off to go back to the song's chord.");
        session.playChoir (id, {});
    }
    else
    {
        session.playChoir ({}, {});
        say ("Back to the chord saved in the song.");
    }
    sync();
}

void ChoirView::midi (const juce::MidiMessage& m)
{
    if (! usingMidi) return;
    auto list = fingers;
    if (m.isNoteOnOrOff()) list.erase (std::remove (list.begin(), list.end(), m.getNoteNumber()), list.end());
    if (m.isNoteOn()) list.push_back (m.getNoteNumber());
    if (m.isAllNotesOff() || m.isAllSoundOff()) list.clear();
    setChord (list);
}

//==============================================================================
void ChoirView::start (ChoirAudition::Source source)
{
    if (session.isRecording()) return say ("Stop recording first.");
    endTake();
    int input = 0;
    if (source == ChoirAudition::microphone)
    {
        const auto open = session.inputs();
        if (open.isEmpty()) return say ("No microphone is open. Choose an input in Audio settings, then try again.");
        input = open[0].channel;
        if (const int i = trackIndex(); i >= 0 && session.tracks[i]->input.channel >= 0) input = session.tracks[i]->input.channel;
        say ("Microphone" + dot + "input " + juce::String (input + 1) + dot + "wear headphones");
    }
    if (session.isPlaying()) session.stop();
    trial.start (source, input);
    if (source == ChoirAudition::vowel) say ("Demo vowel" + dot + "playing A3");
    sync();
}

void ChoirView::chooseFile()
{
    chooser = std::make_unique<juce::FileChooser> ("Choose a voice to loop", juce::File(), "*.wav;*.aif;*.aiff;*.mp3;*.m4a;*.flac");
    chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectFiles, [this] (const juce::FileChooser& c)
    {
        const auto f = c.getResult();
        if (f == juce::File() || session.isRecording()) return;
        juce::AudioFormatManager formats;
        formats.registerBasicFormats();
        std::unique_ptr<juce::AudioFormatReader> r (formats.createReaderFor (f));
        if (r == nullptr || r->lengthInSamples < 2 || r->sampleRate <= 0) return say ("That file couldn't be read as sound.");
        const int length = (int) juce::jmin (r->lengthInSamples, (juce::int64) (r->sampleRate * 300));       // five minutes is plenty to try
        juce::AudioBuffer<float> all (juce::jlimit (1, 2, (int) r->numChannels), length);
        r->read (&all, 0, length, 0, true, true);
        auto mono = std::make_shared<juce::AudioBuffer<float>> (1, length);
        mono->clear();
        for (int ch = 0; ch < all.getNumChannels(); ++ch) mono->addFrom (0, 0, all, ch, 0, length, 1.0f / (float) all.getNumChannels());
        endTake();
        if (session.isPlaying()) session.stop();
        trial.start (ChoirAudition::file, 0, mono, r->sampleRate);
        say ("Looping " + f.getFileName());
        sync();
    });
}

void ChoirView::stop()
{
    endTake();
    trial.stop();
    if (session.isPlaying() && ! session.isRecording()) session.stop();
    if (take == juce::File()) say ("Stopped");
    sync();
}

void ChoirView::record()
{
    if (trial.recording()) return endTake();
    if (trial.playing() == ChoirAudition::none) return say ("Start the demo vowel, the microphone or a loop first.");
    trial.record();
    wasTaking = true;
    sync();
}

void ChoirView::endTake()
{
    if (! wasTaking) return;
    wasTaking = false;
    const double seconds = trial.recorded();
    const auto f = session.song.recordingsFolder().getChildFile ("choir-" + SongFile::newId() + ".wav");
    if (trial.finish (f)) { take = f; say ("Take ready" + dot + juce::String (seconds, 1) + " s"); }
    else say ("The take couldn't be written.");
    sync();
}

void ChoirView::saveTake()
{
    chooser = std::make_unique<juce::FileChooser> ("Save the take", juce::File::getSpecialLocation (juce::File::userMusicDirectory).getChildFile ("Live Choir.wav"), "*.wav");
    chooser->launchAsync (juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::canSelectFiles | juce::FileBrowserComponent::warnAboutOverwriting, [this] (const juce::FileChooser& c)
    {
        if (const auto f = c.getResult(); f != juce::File()) say (take.copyFileTo (f) ? "Saved " + f.getFileName() : "The file couldn't be saved there.");
    });
}

//==============================================================================
void ChoirView::say (const juce::String& words)    { status.setText (words, juce::dontSendNotification); }

/** Everything on screen, and the sound being tried, from `now`. */
void ChoirView::sync()
{
    const int index = trackIndex();
    const auto notes = singing();
    const bool free = index >= 0 && ! session.isRecording() && ! session.isExporting();

    auto heard = now;
    heard.note.fill (-1);
    for (size_t n = 0; n < notes.size(); ++n) heard.note[n] = notes[n];
    trial.use (heard);

    power.setButtonText (now.on ? "On" : "Off");
    power.setTitle ("Live Choir on this channel");
    power.setToggleState (now.on, juce::dontSendNotification);
    for (int i = 0; i < 6; ++i) { knobs[i].setValue (now.*dials[i].value, juce::dontSendNotification); knobs[i].setEnabled (free); }
    hard.setToggleState (now.hard, juce::dontSendNotification);
    preserve.setToggleState (now.preserve, juce::dontSendNotification);
    for (int i = 0; i < LiveChoir::maxVoices; ++i)
    {
        auto& v = voices[i];
        v.level.setValue (now.level[(size_t) i], juce::dontSendNotification);
        v.pan.setValue (now.pan[(size_t) i], juce::dontSendNotification);
        v.cents.setValue (now.cents[(size_t) i], juce::dontSendNotification);
        for (auto* s : { &v.level, &v.pan, &v.cents }) s->setEnabled (free && i < (int) notes.size());
    }
    for (int i = 0; i < characters.size(); ++i)
    {
        const auto& p = people[i];
        characters[i]->setToggleState (now.mix == p.mix && now.glide == p.glide && now.throat == p.throat && now.human == p.human && now.breath == p.breath && now.width == p.width && now.hard == p.hard && now.preserve == p.preserve, juce::dontSendNotification);
    }
    for (int i = 0; i < chords.size(); ++i) chords[i]->setToggleState (! notes.empty() && notes == presets[i].second, juce::dontSendNotification);
    for (auto* k : keys) k->setToggleState (std::find (notes.begin(), notes.end(), (int) k->getProperties()["note"]) != notes.end(), juce::dontSendNotification);
    for (auto* list : { &characters, &chords, &keys }) for (auto* b : *list) b->setEnabled (free);
    for (auto* b : { (juce::Button*) &power, (juce::Button*) &hard, (juce::Button*) &preserve, (juce::Button*) &resetButton, (juce::Button*) &demoButton, (juce::Button*) &micButton, (juce::Button*) &loopButton }) b->setEnabled (free);

    const auto source = trial.playing();
    demoButton.setToggleState (source == ChoirAudition::vowel, juce::dontSendNotification);
    micButton.setToggleState (source == ChoirAudition::microphone, juce::dontSendNotification);
    loopButton.setToggleState (source == ChoirAudition::file, juce::dontSendNotification);
    midiButton.setToggleState (usingMidi, juce::dontSendNotification);
    playButton.setToggleState (session.isPlaying(), juce::dontSendNotification);
    stopButton.setEnabled (source != ChoirAudition::none || (session.isPlaying() && free));
    recordButton.setEnabled (source != ChoirAudition::none);
    recordButton.setToggleState (trial.recording(), juce::dontSendNotification);
    recordButton.setButtonText (trial.recording() ? "Finish take" : "Record take");
    for (auto* b : { &addButton, &saveButton }) b->setVisible (take != juce::File() && ! trial.recording());
    repaint();
}

void ChoirView::timerCallback()
{
    if (! follow()) return;                         // the main window closes this one
    if (session.isPlaying() && trial.playing() != ChoirAudition::none) { endTake(); trial.stop(); }     // Space in the main window
    if (wasTaking)
    {
        if (! trial.recording()) endTake();         // a minute is up
        else say ("Recording" + dot + juce::String (trial.recorded(), 1) + " s of " + juce::String (ChoirAudition::longest));
    }
    const double hz = trial.playing() != ChoirAudition::none ? trial.heard() : session.isPlaying() ? session.choirHears (trackIndex()) : 0;
    if (hz != hears) { hears = hz; repaint (display); }
    if (playButton.getToggleState() != session.isPlaying() || hard.isEnabled() == (session.isRecording() || session.isExporting())) sync();
}

bool ChoirView::keyPressed (const juce::KeyPress& k)
{
    // Only what belongs to the whole song: the main window also has keys that delete clips.
    const bool passes = k == juce::KeyPress::spaceKey || (k.getModifiers().isCommandDown() && juce::String ("zZsS").containsChar ((juce::juce_wchar) k.getKeyCode()));
    return passes && onKey && onKey (k);
}

//==============================================================================
void ChoirView::resized()
{
    auto r = getLocalBounds().reduced (24, 14);
    const auto gap = [&r] { r.removeFromTop (10); };
    auto top = r.removeFromTop (36);
    top.removeFromLeft (300);                       // the name, painted
    power.setBounds (top.removeFromRight (70));
    top.removeFromRight (10);
    status.setBounds (top);
    gap();

    auto row = r.removeFromTop (36);
    const std::pair<juce::TextButton*, int> tools[] { { &playButton, 96 }, { &demoButton, 108 }, { &micButton, 106 }, { &loopButton, 106 }, { &stopButton, 62 }, { &midiButton, 124 }, { &recordButton, 108 }, { &addButton, 104 }, { &saveButton, 96 } };
    int wanted = 0;
    for (auto& t : tools) wanted += t.second + 6;
    const double fit = juce::jmin (1.0, (double) row.getWidth() / wanted);
    for (auto& [b, w] : tools) { b->setBounds (row.removeFromLeft (juce::roundToInt (w * fit))); row.removeFromLeft (juce::roundToInt (6 * fit)); }
    gap();

    // Whatever height is left over goes to the picture and the keys.
    const int extra = juce::jmax (0, r.getHeight() - 560);
    display = r.removeFromTop (112 + extra / 2);
    gap();
    knobPanel = r.removeFromTop (118);
    auto k = knobPanel.reduced (10, 8);
    auto switches = k.removeFromRight (176).withSizeKeepingCentre (170, 64);
    hard.setBounds (switches.removeFromTop (30));
    preserve.setBounds (switches.removeFromBottom (30));
    const int wide = k.getWidth() / 6;
    for (auto& s : knobs) s.setBounds (k.removeFromLeft (wide).withTrimmedTop (18).withTrimmedBottom (20).withSizeKeepingCentre (64, 64));
    gap();

    const auto set = [&] (juce::OwnedArray<juce::TextButton>& list, juce::Rectangle<int>& area)
    {
        area = r.removeFromTop (34);
        auto a = area.withTrimmedLeft (90);
        for (auto* b : list) { b->setBounds (a.removeFromLeft (118)); a.removeFromLeft (6); }
        r.removeFromTop (8);
    };
    set (characters, characterRow);
    set (chords, chordRow);

    auto board = r.removeFromTop (70 + (extra + 1) / 2);
    for (int i = 0; i < keys.size(); ++i)
    {
        const int a = board.getWidth() * i / keys.size(), b = board.getWidth() * (i + 1) / keys.size();
        keys[i]->setBounds (board.getX() + a, board.getY(), b - a, isSharp (firstKey + i) ? board.getHeight() * 7 / 10 : board.getHeight());
    }
    gap();
    mixer = r;
    resetButton.setBounds (r.removeFromTop (26).removeFromRight (110));
    const int column = r.getWidth() / LiveChoir::maxVoices;
    for (auto& v : voices)
    {
        auto c = r.removeFromLeft (column).withTrimmedRight (12).withTrimmedTop (20);
        for (auto* s : { &v.level, &v.pan, &v.cents }) s->setBounds (c.removeFromTop (32).withTrimmedTop (14));
    }
}

void ChoirView::paint (juce::Graphics& g)
{
    g.setGradientFill (juce::ColourGradient (juce::Colour (0xff202d42), 0, 0, juce::Colour (0xff101523), (float) getWidth(), (float) getHeight(), false));
    g.fillAll();
    const auto text = [&g] (const juce::String& words, juce::Rectangle<int> where, float size, juce::Colour c, juce::Justification j = juce::Justification::centredLeft, bool bold = false)
    {
        g.setColour (c);
        g.setFont (juce::FontOptions (size, bold ? juce::Font::bold : juce::Font::plain));
        g.drawText (words, where, j);
    };
    const int index = trackIndex();
    auto name = getLocalBounds().reduced (24, 14).removeFromTop (36).removeFromLeft (292);
    text ("Live Choir", name.removeFromLeft (126), 24, ink, juce::Justification::centredLeft, true);
    text (index >= 0 ? session.tracks[index]->json["name"].toString() : juce::String(), name.withTrimmedTop (3), 16, teal);

    // One ray in, one out per voice: height is pitch, strength is level.
    const auto notes = singing();
    const int count = (int) notes.size();
    g.setColour (deep);
    g.fillRoundedRectangle (display.toFloat(), 10);
    auto d = display.reduced (14, 8);
    const auto left = d.removeFromLeft (150), right = d.removeFromRight (190);
    const auto quiet = juce::Colour (0xffa4b3c9), bright = juce::Colour (0xff80f5da);
    const double midi = hears > 0 ? 69 + 12 * std::log2 (hears / 440) : 0;
    const bool sounding = session.isPlaying() || trial.playing() != ChoirAudition::none;
    text ("INPUT", left.withSizeKeepingCentre (left.getWidth(), 46).removeFromTop (18), 12, quiet);
    text (hears > 0 ? noteName (juce::jlimit (0, 127, juce::roundToInt (midi))) + dot + juce::String (juce::roundToInt (hears)) + " Hz" : juce::String (sounding ? "Listening..." : "-"),
          left.withSizeKeepingCentre (left.getWidth(), 46).removeFromBottom (26), 17, bright, juce::Justification::centredLeft, true);
    juce::StringArray names;
    for (const int n : notes) names.add (noteName (n));
    text ("TARGETS", right.withSizeKeepingCentre (right.getWidth(), 58).removeFromTop (18), 12, quiet, juce::Justification::centredRight);
    g.setColour (bright);
    g.setFont (juce::FontOptions (16.0f, juce::Font::bold));
    g.drawFittedText (names.isEmpty() ? juce::String (now.hard ? "Tuned lead" : "Dry voice") : names.joinIntoString (dot), right.withSizeKeepingCentre (right.getWidth(), 58).removeFromBottom (40), juce::Justification::centredRight, 2, 0.8f);

    const auto pic = d.toFloat().reduced (6, 0);
    const float sx = pic.getWidth() / 600, sy = pic.getHeight() / 110;
    const auto at = [&] (float x, float y) { return juce::Point<float> (pic.getX() + x * sx, pic.getY() + y * sy); };
    const auto height = [] (double n) { return (float) (102 - 94 * juce::jlimit (0.0, 1.0, (n - 43) / 34)); };       // G2 at the bottom to F5 at the top
    juce::Path ray;
    ray.startNewSubPath (at (0, hears > 0 ? height (midi) : 55));
    ray.lineTo (at (282, 55));
    if (hears <= 0) { const float dashes[] { 3, 9 }; juce::PathStrokeType (3).createDashedStroke (ray, ray, dashes, 2); g.setColour (juce::Colour (0xff52617a)); g.fillPath (ray); }
    else { g.setColour (juce::Colours::white); g.strokePath (ray, juce::PathStrokeType (3)); }
    std::vector<float> ends;
    for (const int n : notes) ends.push_back (height (n));
    const float apart = 15 / juce::jmax (1.0f, sy);         // close notes are nudged apart to stay readable
    for (size_t i = 1; i < ends.size(); ++i) ends[i] = juce::jmin (ends[i], ends[i - 1] - apart);
    float ceiling = 10;
    for (size_t i = ends.size(); i-- > 0; ceiling += apart) ends[i] = juce::jmax (ends[i], ceiling);
    for (int i = 0; i < count; ++i)
    {
        const auto n = (size_t) i;
        g.setColour (juce::Colour::fromHSL ((float) (i * 52 + 5) / 360, 0.9f, 0.66f, (float) (.15 + .85 * now.level[n] / 100 * now.mix / 100)));
        g.drawLine ({ at (318, 55), at (548, ends[n]) }, 3);
        const auto p = at (556, ends[n]);
        text (noteName (notes[n]), juce::Rectangle<float> (p.x, p.y - 8, 44, 16).toNearestInt(), 12, juce::Colour (0xffdfe9fa));
    }
    juce::Path prism;
    prism.addTriangle (at (300, 18), at (338, 90), at (262, 90));
    g.setColour (juce::Colour (0xff17243a)); g.fillPath (prism);
    g.setColour (juce::Colour (0xffa9c3e6)); g.strokePath (prism, juce::PathStrokeType (2, juce::PathStrokeType::curved));

    g.setColour (juce::Colours::white.withAlpha (0.03f)); g.fillRoundedRectangle (knobPanel.toFloat(), 12);
    g.setColour (juce::Colour (0xff435470)); g.drawRoundedRectangle (knobPanel.toFloat().reduced (0.5f), 12, 1);
    for (int i = 0; i < 6; ++i)
    {
        const auto b = knobs[i].getBounds().expanded (20, 0);
        text (dials[i].name, b.withY (knobPanel.getY() + 6).withHeight (18), 13, soft, juce::Justification::centred);
        text (juce::String (juce::roundToInt (now.*dials[i].value)) + (i == 1 ? " ms" : "%"), b.withY (b.getBottom() + 1).withHeight (18), 13, teal, juce::Justification::centred, true);
    }
    text ("Character", characterRow, 14, soft);
    text ("Chord", chordRow, 14, soft);

    text ("Voice mixer" + dot + "low to high", mixer.withHeight (26), 14, teal, juce::Justification::centredLeft, true);
    for (int i = 0; i < LiveChoir::maxVoices; ++i)
    {
        const auto n = (size_t) i;
        const bool on = i < count;
        const auto& v = voices[i];
        text (on ? noteName (notes[n]) : "Voice " + juce::String (i + 1), v.level.getBounds().translated (0, -34).withHeight (18), 14, on ? juce::Colour (0xff83efda) : edge, juce::Justification::centredLeft, true);
        const int place = juce::roundToInt (100 * now.place (i, count));
        const std::tuple<const juce::Slider*, const char*, juce::String> lines[] { { &v.level, "Level", juce::String (juce::roundToInt (now.level[n])) + "%" },
            { &v.pan, "Pan", place == 0 ? juce::String ("C") : juce::String (std::abs (place)) + (place < 0 ? "L" : "R") }, { &v.cents, "Cents", juce::String (juce::roundToInt (now.cents[n])) } };
        for (auto& [s, label, value] : lines)
        {
            const auto b = s->getBounds().translated (0, -14).withHeight (14);
            text (label, b, 12, on ? soft : edge);
            if (on) text (value, b, 12, teal, juce::Justification::centredRight);
        }
    }
}
