#include "PianoRoll.h"
#include "Notation.h"

static constexpr int rowHeight = 13, toolHeight = 34, rulerHeight = 18, laneHeight = 62;
static constexpr double shortest = 1.0 / 32;
static juce::Colour tint (juce::uint32 c)    { return juce::Colour (c); }
static bool isBlack (int pitch)              { return juce::MidiMessage::isMidiNoteBlack (pitch); }

static juce::String drumName (int pitch)
{
    static const std::map<int, const char*> names {
        { 35, "Kick 2" }, { 36, "Kick" }, { 37, "Rim" }, { 38, "Snare" }, { 39, "Clap" }, { 40, "Snare 2" }, { 41, "Low tom" }, { 42, "Hat shut" },
        { 43, "Low tom 2" }, { 44, "Hat foot" }, { 45, "Mid tom" }, { 46, "Hat open" }, { 47, "Mid tom 2" }, { 48, "High tom" }, { 49, "Crash" }, { 51, "Ride" } };
    const auto found = names.find (pitch);
    return found == names.end() ? juce::String() : juce::String (found->second);
}

PianoRoll::PianoRoll (Session& s) : session (s)
{
    for (juce::Component* c : { (juce::Component*) &gridBox, (juce::Component*) &quantize, (juce::Component*) &zoomOut, (juce::Component*) &zoomIn, (juce::Component*) &fit, (juce::Component*) &done, (juce::Component*) &scoreButton, (juce::Component*) &across, (juce::Component*) &down })
    {
        addAndMakeVisible (c);
        c->setWantsKeyboardFocus (false);
    }
    gridBox.addItemList ({ "1 beat", "1/2 beat", "1/3 beat", "1/4 beat", "1/6 beat", "1/8 beat", "Free" }, 1);
    gridBox.setSelectedId (4, juce::dontSendNotification);
    gridBox.setTitle ("Note grid");
    gridBox.setTooltip ("Notes line up with this. Hold Option while dragging to move freely.");
    gridBox.onChange = [this] { lastLength = 0; quantize.setEnabled (step() > 0); repaint(); };
    quantize.setTooltip ("Line up the starts of the chosen notes, or all of them, with the grid");
    quantize.onClick = [this] { lineUp(); };
    zoomIn.onClick = [this] { zoomBy (1.4, (float) grid.getCentreX()); };
    zoomOut.onClick = [this] { zoomBy (1 / 1.4, (float) grid.getCentreX()); };
    fit.onClick = [this] { showAll(); };
    zoomIn.setTitle ("Zoom in on notes"); zoomOut.setTitle ("Zoom out of notes"); fit.setTitle ("Show the whole clip");
    done.setTooltip ("Back to the mixer");
    done.onClick = [this] { if (onClose) onClose(); };
    scoreButton.setTooltip ("Read and edit these notes as sheet music, in its own window");
    scoreButton.onClick = [this] { if (onScore) onScore(); };
    for (auto* b : { &across, &down }) { b->setAutoHide (false); b->addListener (this); }
    head.ruler = rulerHeight + 4;       // the handle needs a little more height than the numbers
    head.toX = [this] (double seconds)
    {
        const double beat = seconds / session.song.secondsPerBeat() - clipStart;
        return beat < 0 || beat > clipLength ? -100.0f : xOf (beat) - (float) grid.getX();
    };
    head.onDrag = [this] (float x, const juce::ModifierKeys& mods) { scrub (x + (float) grid.getX(), mods); };
    addAndMakeVisible (head);
    startTimerHz (30);
}

//==============================================================================
bool PianoRoll::open (int trackIndex, const juce::String& clipId)
{
    track = trackIndex;
    id = clipId;
    known = {};
    lastLength = 0;
    if (! read()) return false;
    showAll();
    return true;
}

bool PianoRoll::read()
{
    // A clip can have moved to another track, or have been put back by an undo.
    auto c = session.clip (track, id);
    for (int i = 0; i < session.tracks.size() && ! c.isObject(); ++i)
        if (c = session.clip (i, id); c.isObject()) track = i;

    auto* list = c["notes"].getArray();
    if (list == nullptr || c["type"] == "audio") return false;

    clipStart = SongFile::number (c, "start", 0);
    clipLength = juce::jmax (shortest, session.clipLength (c));
    if (const auto now = juce::JSON::toString (c["notes"], true); now != known)
    {
        known = now;
        notes.clear();
        drag = Drag::none;
        for (auto& n : *list)
            notes.push_back ({ n.clone(), juce::jlimit (0, 127, juce::roundToInt (SongFile::number (n, "pitch", 60))), SongFile::number (n, "start", 0),
                               SongFile::number (n, "duration", 0.25), SongFile::number (n, "velocity", 0.8), false });
    }
    return true;
}

bool PianoRoll::follow()
{
    if (! read()) return false;
    place();
    repaint();
    return true;
}

void PianoRoll::commit()
{
    std::stable_sort (notes.begin(), notes.end(), [] (auto& a, auto& b) { return a.start < b.start; });
    held = -1;
    juce::Array<juce::var> list;
    for (auto& n : notes)
    {
        auto o = n.json.isObject() ? n.json.clone() : juce::var (new juce::DynamicObject());
        o.getDynamicObject()->setProperty ("pitch", n.pitch);
        o.getDynamicObject()->setProperty ("start", n.start);
        o.getDynamicObject()->setProperty ("duration", n.length);
        o.getDynamicObject()->setProperty ("velocity", juce::roundToInt (n.velocity * 100) / 100.0);
        list.add (o);
    }
    if (const auto now = juce::JSON::toString (juce::var (list), true); now != known)
    {
        const auto was = std::exchange (known, now);
        if (! session.setNotes (track, id, list)) { known = was + " "; follow(); }      // refused: show what the song still has
    }
    repaint();
}

//==============================================================================
double PianoRoll::step() const
{
    static constexpr double steps[] = { 1, 0.5, 1.0 / 3, 0.25, 1.0 / 6, 0.125, 0 };
    return steps[juce::jlimit (0, 6, gridBox.getSelectedItemIndex())];
}

double PianoRoll::snap (double beats, const juce::ModifierKeys& mods) const
{
    const double s = mods.isAltDown() ? 0 : step();
    return s > 0 ? std::round (beats / s) * s : beats;
}

int PianoRoll::pitchAt (float y) const              { return juce::jlimit (0, 127, 127 - (int) std::floor ((y - (float) grid.getY()) / rowHeight + top)); }
float PianoRoll::yOf (int pitch) const              { return (float) (grid.getY() + (127 - pitch - top) * rowHeight); }
juce::Point<int> PianoRoll::placeOf (double beat, int pitch) const    { return { juce::roundToInt (xOf (beat)), juce::roundToInt (yOf (pitch)) + rowHeight / 2 }; }

juce::Rectangle<float> PianoRoll::boxOf (const Note& n) const
{
    return { xOf (n.start), yOf (n.pitch), juce::jmax (4.0f, (float) (n.length * perBeat)), (float) rowHeight };
}

int PianoRoll::noteAt (juce::Point<float> p) const
{
    for (int i = (int) notes.size(); --i >= 0;)
        if (boxOf (notes[(size_t) i]).contains (p)) return i;
    return -1;
}

PianoRoll::Drag PianoRoll::edgeOf (const Note& n, float x) const
{
    const auto box = boxOf (n);
    const float grip = juce::jmin (7.0f, box.getWidth() / 3);
    return x > box.getRight() - grip ? Drag::right : x < box.getX() + grip && box.getWidth() > 24 ? Drag::left : Drag::move;
}

bool PianoRoll::isDrums() const
{
    return juce::isPositiveAndBelow (track, session.tracks.size()) && (session.tracks[track]->json["instrument"] == "drums" || session.tracks[track]->ableton.contains ("Drum"));
}

bool PianoRoll::anyChosen() const    { return std::any_of (notes.begin(), notes.end(), [] (auto& n) { return n.chosen; }); }

void PianoRoll::hear (int pitch, double velocity)
{
    hush();
    if (session.isPlaying() || session.isRecording()) return;
    session.playKey (sounding = pitch, (float) velocity, true);
    soundsUntil = juce::Time::getMillisecondCounterHiRes() + 300;
}

void PianoRoll::scrub (float x, const juce::ModifierKeys& mods)
{
    session.setPosition ((clipStart + juce::jlimit (0.0, clipLength, snap (beatAt (x), mods))) * session.song.secondsPerBeat());
    head.show (session.position());
}

void PianoRoll::hush()
{
    if (sounding >= 0) session.playKey (std::exchange (sounding, -1), 0, false);
}

void PianoRoll::timerCallback()
{
    if (sounding >= 0 && juce::Time::getMillisecondCounterHiRes() > soundsUntil && drag != Drag::keys) hush();
}

//==============================================================================
void PianoRoll::showAll()
{
    left = 0;
    perBeat = juce::jlimit (4.0, 400.0, (grid.getWidth() - 8) / clipLength);
    int low = 127, high = 0;
    for (auto& n : notes) { low = juce::jmin (low, n.pitch); high = juce::jmax (high, n.pitch); }
    if (notes.empty()) low = high = isDrums() ? 42 : 64;
    top = 127 - (low + high) / 2.0 - grid.getHeight() / 2.0 / rowHeight;
    place();
    repaint();
}

/** Keeps the view inside the clip and the keyboard, and the scroll bars where the view is. */
void PianoRoll::place()
{
    const double seen = grid.getWidth() / perBeat, rows = grid.getHeight() / (double) rowHeight;
    left = juce::jlimit (0.0, juce::jmax (0.0, clipLength - seen + 8 / perBeat), left);
    top = juce::jlimit (0.0, juce::jmax (0.0, 128 - rows), top);
    across.setRangeLimits (0, juce::jmax (clipLength, seen), juce::dontSendNotification);
    across.setCurrentRange (left, seen, juce::dontSendNotification);
    down.setRangeLimits (0, 128, juce::dontSendNotification);
    down.setCurrentRange (top, rows, juce::dontSendNotification);
}

void PianoRoll::scrollBarMoved (juce::ScrollBar* bar, double at)
{
    (bar == &across ? left : top) = at;
    repaint();
}

void PianoRoll::zoomBy (double factor, float x)
{
    const double at = beatAt (x);
    perBeat = juce::jlimit (4.0, 800.0, perBeat * factor);
    left = at - (x - (float) grid.getX()) / perBeat;
    place();
    repaint();
}

void PianoRoll::resized()
{
    auto r = getLocalBounds();
    auto tools = r.removeFromTop (toolHeight).reduced (6, 4);
    done.setBounds (tools.removeFromRight (64)); tools.removeFromRight (6);
    scoreButton.setBounds (tools.removeFromRight (100)); tools.removeFromRight (10);
    fit.setBounds (tools.removeFromRight (40)); tools.removeFromRight (3);
    zoomIn.setBounds (tools.removeFromRight (26)); tools.removeFromRight (3);
    zoomOut.setBounds (tools.removeFromRight (26)); tools.removeFromRight (10);
    quantize.setBounds (tools.removeFromRight (84)); tools.removeFromRight (6);
    gridBox.setBounds (tools.removeFromRight (104));

    auto right = r.removeFromRight (12);
    ruler = r.removeFromTop (rulerHeight).withTrimmedLeft (74);
    across.setBounds (r.removeFromBottom (12).withTrimmedLeft (74));
    lane = r.removeFromBottom (laneHeight).withTrimmedLeft (74);
    keyArea = r.removeFromLeft (74);
    grid = r;
    head.setBounds (grid.withTop (ruler.getY()));
    down.setBounds (right.withTop (grid.getY()).withBottom (grid.getBottom()));
    place();
}

//==============================================================================
void PianoRoll::mouseMove (const juce::MouseEvent& e)
{
    const int i = grid.contains (e.getPosition()) ? noteAt (e.position) : -1;
    const auto edge = i >= 0 ? edgeOf (notes[(size_t) i], e.position.x) : Drag::none;
    setMouseCursor (edge == Drag::left || edge == Drag::right ? juce::MouseCursor::LeftRightResizeCursor : edge == Drag::move ? juce::MouseCursor::DraggingHandCursor
                    : lane.contains (e.getPosition()) ? juce::MouseCursor::UpDownResizeCursor : juce::MouseCursor::NormalCursor);
}

void PianoRoll::mouseDown (const juce::MouseEvent& e)
{
    if (onTouch) onTouch();
    drag = Drag::none;
    held = -1;
    from = e.position;
    before = notes;
    if (session.isRecording()) return;

    if (keyArea.contains (e.getPosition())) { drag = Drag::keys; hear (pitchAt (e.position.y), 0.8); return; }
    if (ruler.contains (e.getPosition()))   { drag = Drag::ruler; mouseDrag (e); return; }

    if (lane.contains (e.getPosition()))
    {
        // The nearest stem; in a chord, one that is already chosen, else the one whose height is closest.
        double best = 9;
        for (int i = 0; i < (int) notes.size(); ++i)
        {
            const auto& n = notes[(size_t) i];
            const double away = std::abs (xOf (n.start) - e.position.x), high = lane.getBottom() - n.velocity * (laneHeight - 8);
            const double score = away + (n.chosen ? 0 : 0.5 + std::abs (high - e.position.y) / laneHeight);
            if (away < 8 && score < best) { best = score; held = i; }
        }
        if (held < 0) return;
        drag = Drag::velocity;
        if (! notes[(size_t) held].chosen) for (int i = 0; i < (int) notes.size(); ++i) notes[(size_t) i].chosen = i == held;
        before = notes;
        repaint();
        return;
    }
    if (! grid.contains (e.getPosition())) return;

    held = noteAt (e.position);
    if (held < 0)
    {
        if (! e.mods.isShiftDown()) for (auto& n : notes) n.chosen = false;
        before = notes;
        drag = Drag::choose;
        marquee = {};
        repaint();
        return;
    }

    auto& n = notes[(size_t) held];
    if (e.mods.isShiftDown()) n.chosen = ! n.chosen;
    else if (! n.chosen) for (int i = 0; i < (int) notes.size(); ++i) notes[(size_t) i].chosen = i == held;
    before = notes;
    if (n.chosen) drag = edgeOf (n, e.position.x);
    hear (n.pitch, n.velocity);
    repaint();
}

void PianoRoll::mouseDrag (const juce::MouseEvent& e)
{
    if (drag == Drag::ruler)
    {
        head.setScrubbing (true);
        return scrub (e.position.x, e.mods);
    }
    if (drag == Drag::keys)
    {
        if (const int p = pitchAt (e.position.y); p != sounding) hear (p, 0.8);
        return;
    }
    if (drag == Drag::none || (drag != Drag::velocity && e.position.getDistanceFrom (from) < 3 && notes.size() == before.size() && marquee.isEmpty())) return;

    if (drag == Drag::choose)
    {
        marquee = juce::Rectangle<float> (from, e.position);
        for (size_t i = 0; i < notes.size(); ++i) notes[i].chosen = before[i].chosen || boxOf (notes[i]).intersects (marquee);
        repaint();
        return;
    }

    // Everything is worked out from where the drag began, so nothing drifts.
    const auto& grabbed = before[(size_t) held];
    const double by = (e.position.x - from.x) / perBeat;
    double low = 127, high = 0, first = 1.0e9, last = 0;
    for (auto& n : before)
        if (n.chosen) { low = juce::jmin (low, (double) n.pitch); high = juce::jmax (high, (double) n.pitch); first = juce::jmin (first, n.start); last = juce::jmax (last, n.start); }

    if (drag == Drag::velocity)
    {
        const double change = (from.y - e.position.y) / (laneHeight - 8);
        for (size_t i = 0; i < notes.size(); ++i) if (before[i].chosen) notes[i].velocity = juce::jlimit (0.01, 1.0, before[i].velocity + change);
    }
    else if (drag == Drag::move)
    {
        const double shift = juce::jlimit (-first, juce::jmax (-first, clipLength - shortest - last), snap (grabbed.start + by, e.mods) - grabbed.start);
        const int turn = juce::jlimit (-(int) low, 127 - (int) high, juce::roundToInt ((from.y - e.position.y) / rowHeight));
        const int was = notes[(size_t) held].pitch;
        for (size_t i = 0; i < notes.size(); ++i)
            if (before[i].chosen) { notes[i].start = before[i].start + shift; notes[i].pitch = before[i].pitch + turn; }
        if (notes[(size_t) held].pitch != was) hear (notes[(size_t) held].pitch, notes[(size_t) held].velocity);
    }
    else if (drag == Drag::right)
    {
        const double change = snap (grabbed.start + grabbed.length + by, e.mods) - grabbed.start - grabbed.length;
        for (size_t i = 0; i < notes.size(); ++i)
            if (before[i].chosen) notes[i].length = juce::jmax (shortest, juce::jmin (before[i].length + change, juce::jmax (before[i].length, clipLength - before[i].start)));
    }
    else if (drag == Drag::left)
    {
        const double change = snap (grabbed.start + by, e.mods) - grabbed.start;
        for (size_t i = 0; i < notes.size(); ++i)
            if (before[i].chosen)
            {
                const double end = before[i].start + before[i].length;
                notes[i].start = juce::jlimit (0.0, end - shortest, before[i].start + change);
                notes[i].length = end - notes[i].start;
            }
    }
    repaint();
}

void PianoRoll::mouseUp (const juce::MouseEvent&)
{
    const auto was = std::exchange (drag, Drag::none);
    if (was == Drag::keys) hush();
    head.setScrubbing (false);
    marquee = {};
    if (was == Drag::right && held >= 0) lastLength = notes[(size_t) held].length;
    if (was == Drag::move || was == Drag::left || was == Drag::right || was == Drag::velocity) commit();
    repaint();
}

void PianoRoll::mouseDoubleClick (const juce::MouseEvent& e)
{
    if (! grid.contains (e.getPosition()) || session.isRecording() || e.mods.isShiftDown()) return;
    drag = Drag::none;

    if (const int i = noteAt (e.position); i >= 0)
    {
        notes.erase (notes.begin() + i);
        return commit();
    }

    const double s = e.mods.isAltDown() ? 0 : step(), at = beatAt (e.position.x);
    const double start = s > 0 ? std::floor (at / s + 1.0e-6) * s : at;
    if (start < 0 || start > clipLength - shortest) return;
    for (auto& n : notes) n.chosen = false;
    Note n;
    n.pitch = pitchAt (e.position.y);
    if (const auto key = notation::Key::of (session.song.project); key.snap && ! isDrums() && ! e.mods.isAltDown()) n.pitch = key.nearest (n.pitch);
    n.start = start;
    n.length = juce::jmin (lastLength > 0 ? lastLength : s > 0 ? s : 0.25, clipLength - start);
    n.chosen = true;
    notes.push_back (n);
    hear (n.pitch, n.velocity);
    commit();
}

void PianoRoll::mouseWheelMove (const juce::MouseEvent& e, const juce::MouseWheelDetails& w)
{
    if (e.mods.isCommandDown()) return zoomBy (std::exp (w.deltaY * 2.0), e.position.x);
    left -= w.deltaX * 600 / perBeat;
    top -= w.deltaY * 24;
    place();
    repaint();
}

void PianoRoll::mouseMagnify (const juce::MouseEvent& e, float by)    { zoomBy (by, e.position.x); }

//==============================================================================
void PianoRoll::lineUp()
{
    const double s = step();
    if (s <= 0 || session.isRecording()) return;
    const bool some = anyChosen();
    for (auto& n : notes)
        if ((n.chosen || ! some) && n.start < clipLength)
        {
            n.start = juce::jlimit (0.0, juce::jmax (0.0, std::ceil (clipLength / s - 1.0e-6) - 1) * s, std::round (n.start / s) * s);
            n.length = juce::jmax (shortest, juce::jmin (n.length, clipLength - n.start));
        }
    commit();
}

void PianoRoll::nudge (int semitones, double beats)
{
    for (auto& n : notes)
        if (n.chosen && (n.pitch + semitones < 0 || n.pitch + semitones > 127 || n.start + beats < -1.0e-9 || n.start + beats > clipLength - shortest)) return;     // together or not at all
    const Note* one = nullptr;
    for (auto& n : notes) if (n.chosen) { n.pitch += semitones; n.start = juce::jmax (0.0, n.start + beats); one = &n; }
    if (one == nullptr) return;
    if (semitones != 0)
    {
        hear (one->pitch, one->velocity);
        if (const float y = yOf (one->pitch); y < (float) grid.getY() || y + rowHeight > (float) grid.getBottom()) { top -= semitones; place(); }
    }
    commit();
}

void PianoRoll::removeChosen()
{
    notes.erase (std::remove_if (notes.begin(), notes.end(), [] (auto& n) { return n.chosen; }), notes.end());
    commit();
}

void PianoRoll::paste (std::vector<Note> list, double at)
{
    if (list.empty()) return;
    for (auto& n : notes) n.chosen = false;
    double first = 1.0e9;
    for (auto& n : list) first = juce::jmin (first, n.start);
    for (auto n : list)
    {
        n.start += at - first;
        if (n.start < 0 || n.start > clipLength - shortest) continue;
        n.length = juce::jmin (n.length, clipLength - n.start);
        n.json = juce::var();                    // a new note, with nothing carried over from the old one
        n.chosen = true;
        notes.push_back (n);
    }
    commit();
}

bool PianoRoll::handleKey (const juce::KeyPress& k)
{
    const auto command = [&] (int key) { return k == juce::KeyPress (key, juce::ModifierKeys::commandModifier, 0); };
    const bool shift = k.getModifiers().isShiftDown();
    if (session.isRecording()) return false;

    std::vector<Note> chosen;
    for (auto& n : notes) if (n.chosen) chosen.push_back (n);

    // Delete and the clipboard mean notes while the roll is open, so they can never take the whole clip by surprise.
    if (k.isKeyCode (juce::KeyPress::deleteKey) || k.isKeyCode (juce::KeyPress::backspaceKey)) { if (! chosen.empty()) removeChosen(); return true; }
    if (command ('a')) { for (auto& n : notes) n.chosen = true; repaint(); return true; }
    if (command ('c') || command ('x')) { if (! chosen.empty()) copied = chosen; if (command ('x') && ! chosen.empty()) removeChosen(); return true; }
    if (command ('v'))
    {
        const double playhead = session.position() / session.song.secondsPerBeat() - clipStart;
        paste (copied, playhead >= 0 && playhead < clipLength ? snap (playhead, {}) : 0);
        return true;
    }
    if (command ('d'))
    {
        double first = 1.0e9, last = 0;
        for (auto& n : chosen) { first = juce::jmin (first, n.start); last = juce::jmax (last, n.start + n.length); }
        if (! chosen.empty()) paste (chosen, first + (step() > 0 ? std::ceil ((last - first) / step() - 1.0e-6) * step() : last - first));
        return true;
    }
    if (k.isKeyCode (juce::KeyPress::escapeKey))
    {
        if (chosen.empty()) { if (onClose) onClose(); }
        else { for (auto& n : notes) n.chosen = false; repaint(); }
        return true;
    }
    if (k.isKeyCode (juce::KeyPress::upKey))      { nudge (shift ? 12 : 1, 0); return true; }
    if (k.isKeyCode (juce::KeyPress::downKey))    { nudge (shift ? -12 : -1, 0); return true; }
    const double move = step() > 0 ? step() : shortest;
    if (k.isKeyCode (juce::KeyPress::leftKey))    { nudge (0, -move); return true; }
    if (k.isKeyCode (juce::KeyPress::rightKey))   { nudge (0, move); return true; }
    return false;
}

//==============================================================================
void PianoRoll::paint (juce::Graphics& g)
{
    const auto& t = theme::now();
    g.fillAll (tint (t.panel));
    if (! juce::isPositiveAndBelow (track, session.tracks.size())) return;
    const auto colour = juce::Colour::fromString ("ff" + session.tracks[track]->json["color"].toString().trimCharactersAtStart ("#"));
    const bool drums = isDrums();

    // What is chosen, in words
    juce::String about = "Double-click to add a note or remove one. Drag to move it, drag its end to change its length.";
    int count = 0;
    const Note* one = nullptr;
    for (auto& n : notes) if (n.chosen) { ++count; one = &n; }
    if (count == 1) about = juce::MidiMessage::getMidiNoteName (one->pitch, true, true, 4) + ", beat " + juce::String (one->start + 1, 2) + ", length " + juce::String (one->length, 2) + ", velocity " + juce::String (juce::roundToInt (one->velocity * 100));
    else if (count > 1) about = juce::String (count) + " notes chosen";
    g.setColour (tint (t.text));
    g.setFont (juce::FontOptions (14.0f, juce::Font::bold));
    g.drawText (session.tracks[track]->json["name"].toString(), 10, 0, 90, toolHeight, juce::Justification::centredLeft, true);
    g.setFont (juce::FontOptions (13.0f));
    g.setColour (tint (t.quiet));
    g.drawText (about, 104, 0, gridBox.getX() - 114, toolHeight, juce::Justification::centredLeft, true);

    const auto* sig = session.song.project["sig"].getArray();
    const double bar = sig != nullptr && sig->size() == 2 ? (double) (*sig)[0] * 4 / juce::jmax (1.0, (double) (*sig)[1]) : 4.0;
    const float end = xOf (clipLength);

    // Keys and rows
    {
        juce::Graphics::ScopedSaveState state (g);
        g.reduceClipRegion (keyArea.getUnion (grid));
        for (int p = pitchAt ((float) grid.getY()); p >= 0 && yOf (p) < (float) grid.getBottom(); --p)
        {
            const float y = yOf (p);
            g.setColour (tint (isBlack (p) ? t.rowB : t.rowA));
            g.fillRect ((float) grid.getX(), y, (float) grid.getWidth(), (float) rowHeight);
            g.setColour (tint (t.beat).withAlpha (p % 12 == 0 ? 0.9f : 0.25f));
            g.fillRect ((float) grid.getX(), y + rowHeight - 1, (float) grid.getWidth(), 1.0f);

            const bool on = p == sounding;
            g.setColour (on ? theme::on : drums ? tint (t.raised) : juce::Colour (isBlack (p) ? 0xff22252b : 0xffe9e9e4));
            g.fillRect ((float) keyArea.getX(), y, (float) keyArea.getWidth() * (isBlack (p) && ! drums ? 0.62f : 1.0f) - 1, (float) rowHeight - 1);
            if (isBlack (p) && ! drums) { g.setColour (juce::Colour (0xffe9e9e4)); g.fillRect ((float) keyArea.getX() + (float) keyArea.getWidth() * 0.62f, y, (float) keyArea.getWidth() * 0.38f - 1, (float) rowHeight - 1); }
            const auto label = drums ? (drumName (p).isNotEmpty() ? drumName (p) : juce::String (p)) : p % 12 == 0 ? juce::MidiMessage::getMidiNoteName (p, true, true, 4) : juce::String();
            g.setColour (on ? theme::onInk : drums ? tint (t.text) : juce::Colour (0xff22252b));
            g.setFont (juce::FontOptions (10.5f));
            g.drawText (label, keyArea.getX() + 4, (int) y, keyArea.getWidth() - 9, rowHeight, drums ? juce::Justification::centredLeft : juce::Justification::centredRight);
        }
    }

    {
        juce::Graphics::ScopedSaveState state (g);
        g.reduceClipRegion (ruler.getUnion (grid).getUnion (lane));
        g.setColour (tint (t.ruler));
        g.fillRect (ruler);
        g.setColour (tint (t.rowB));
        g.fillRect (lane);

        // Lines thin out before they crowd together
        double each = step() > 0 ? step() : 0.25;
        while (each * perBeat < 7) each = each < 1 ? 1 : each * 2;
        for (int i = (int) std::floor (left / each); xOf (i * each) < juce::jmin (end + 1, (float) grid.getRight()); ++i)
        {
            const double beat = i * each, song = clipStart + beat;
            const bool onBar = std::abs (song / bar - std::round (song / bar)) < 1.0e-6, onBeat = std::abs (beat - std::round (beat)) < 1.0e-6;
            const float x = xOf (beat);
            g.setColour (tint (onBar ? t.bar : t.beat).withAlpha (onBar ? 0.9f : onBeat ? 0.75f : 0.3f));
            g.fillRect (x, (float) (onBeat ? ruler.getY() : grid.getY()), 1.0f, (float) lane.getBottom());
            if (onBeat && (onBar || perBeat > 44))
            {
                g.setColour (tint (onBar ? t.text : t.quiet));
                g.setFont (juce::FontOptions (11.0f, onBar ? juce::Font::bold : juce::Font::plain));
                const int number = (int) std::floor (song / bar + 1.0e-6) + 1;
                g.drawText (onBar ? juce::String (number) : juce::String (number) + "." + juce::String (juce::roundToInt (std::fmod (song + 1.0e-6, bar)) + 1), (int) x + 4, ruler.getY(), 40, rulerHeight, juce::Justification::centredLeft);
            }
        }

        g.setColour (juce::Colours::black.withAlpha (0.35f));       // past the clip's end
        g.fillRect (juce::Rectangle<float>::leftTopRightBottom (end, (float) ruler.getY(), juce::jmax (end, (float) grid.getRight()), (float) lane.getBottom()));
        g.setColour (tint (t.line));
        g.fillRect (lane.getX(), lane.getY(), lane.getWidth(), 1);

        for (const bool chosen : { false, true })
            for (auto& n : notes)
            {
                if (n.chosen != chosen) continue;
                const float faint = n.start >= clipLength ? 0.3f : 1.0f;
                const auto stem = juce::Rectangle<float>::leftTopRightBottom (xOf (n.start), (float) lane.getBottom() - (float) n.velocity * (laneHeight - 8), xOf (n.start) + 3, (float) lane.getBottom());
                g.setColour ((n.chosen ? theme::on : colour).withMultipliedAlpha (faint));
                g.fillRect (stem);
                g.fillEllipse (juce::Rectangle<float> (8, 8).withCentre ({ stem.getCentreX(), stem.getY() }));
            }

        g.reduceClipRegion (ruler.getUnion (grid));
        for (const bool chosen : { false, true })
            for (auto& n : notes)
            {
                if (n.chosen != chosen) continue;
                const auto box = boxOf (n).reduced (0.5f);
                if (! box.intersects (grid.toFloat())) continue;
                const float faint = n.start >= clipLength ? 0.3f : 1.0f;
                g.setColour ((n.chosen ? theme::on : colour.interpolatedWith (juce::Colours::black, (float) (1 - n.velocity) * 0.45f)).withMultipliedAlpha (faint));
                juce::Graphics::ScopedSaveState inGrid (g);
                g.reduceClipRegion (grid);
                g.fillRoundedRectangle (box, 2.0f);
                g.setColour (juce::Colours::black.withAlpha (0.55f * faint));
                g.drawRoundedRectangle (box, 2.0f, 1.0f);
                if (box.getWidth() > 30) { g.setColour (juce::Colour (0xff141414)); g.setFont (juce::FontOptions (10.0f)); g.drawText (juce::MidiMessage::getMidiNoteName (n.pitch, true, true, 4), box.reduced (4, 0), juce::Justification::centredLeft); }
            }

        if (! marquee.isEmpty())
        {
            g.setColour (tint (t.accent).withAlpha (0.2f));
            g.fillRect (marquee);
            g.setColour (tint (t.accent));
            g.drawRect (marquee, 1.0f);
        }
    }

    g.setColour (tint (t.quiet));
    g.setFont (juce::FontOptions (12.0f));
    g.drawText ("Velocity", 8, lane.getY(), 62, laneHeight, juce::Justification::centredLeft);
    g.setColour (tint (t.line));
    g.drawRect (getLocalBounds());
    g.fillRect (keyArea.getRight() - 1, ruler.getY(), 1, lane.getBottom() - ruler.getY());
}
