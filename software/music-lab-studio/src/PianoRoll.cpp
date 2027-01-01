#include <set>
#include "PianoRoll.h"
#include "Notation.h"

static constexpr int toolHeight = 34, rulerHeight = 21;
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
    for (auto* b : { &names, &followHead, &smaller, &larger, &detach, &full })
    {
        addAndMakeVisible (b);
        b->setWantsKeyboardFocus (false);
    }
    for (auto* b : { &names, &followHead })
    {
        b->setClickingTogglesState (true);
        b->setToggleState (true, juce::dontSendNotification);
        b->onClick = [this] { repaint(); };
    }
    names.setTooltip ("Show pitch names on every key and note. Octave markers stay visible.");
    followHead.setTooltip ("Keep the playing beat in view");
    smaller.setTooltip ("Shorter pitch rows (Option + scroll)");
    larger.setTooltip ("Taller pitch rows (Option + scroll)");
    smaller.onClick = [this] { zoomRows (rowHeight - 2, grid.getCentreY()); };
    larger.onClick = [this] { zoomRows (rowHeight + 2, grid.getCentreY()); };
    detach.onClick = [this] { if (onWindow) onWindow (false); };
    full.onClick = [this] { if (onWindow) onWindow (true); };
    full.setTooltip ("Toggle full screen in a separate window. Escape leaves full screen.");
    addAndMakeVisible (preview);
    addAndMakeVisible (level);
    preview.setClickingTogglesState (true);
    preview.setToggleState (true, juce::dontSendNotification);
    preview.setTooltip ("Hear keys and note edits through this instrument, even during playback");
    preview.onClick = [this] { if (! preview.getToggleState()) hush(); };
    level.setSliderStyle (juce::Slider::LinearHorizontal);
    level.setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
    level.setRange (0, 100, 1);
    level.setValue (85, juce::dontSendNotification);
    level.setTitle ("Preview velocity");
    level.setTooltip ("Preview loudness (% of note velocity). Saved notes stay unchanged.");
    level.setTextValueSuffix ("%");
    level.setPopupDisplayEnabled (true, true, this);
    level.onValueChange = [this] { if (level.getValue() == 0) hush(); };
    const juce::StringArray titles { "Select", "Pencil", "Brush", "Eraser", "Scissors", "Glue", "Marquee" };
    const juce::StringArray help {
        "Move or resize. Option-drag a copy. Control bypasses snapping.",
        "Click to write a note or drag right to set its length.",
        "Drag across grid cells to write repeated notes.",
        "Drag through notes to remove them in one undo step.",
        "Click inside a note to split it. Control cuts between grid lines.",
        "Join this note to the next note of the same pitch, preserving the first velocity.",
        "Drag from anywhere to select notes. Shift adds to the selection." };
    toolBox.addItemList (titles, 1);
    toolBox.setTitle ("Editing tool");
    toolBox.onChange = [this] { chooseTool ((Tool) toolBox.getSelectedItemIndex()); };
    lengthBox.addItemList ({ "Auto length", "Grid length", "4 beats", "2 beats", "1 beat", "1/2 beat", "1/3 beat", "1/4 beat", "1/8 beat" }, 1);
    lengthBox.setTitle ("New note length");
    lengthBox.setTooltip ("Auto uses the last resized length or the current grid.");
    lengthBox.setSelectedId (1, juce::dontSendNotification);
    for (auto* b : { &toolBox, &lengthBox }) { addAndMakeVisible (b); b->setWantsKeyboardFocus (false); }
    for (int i = 0; i < 7; ++i)
    {
        auto& b = buttons[i];
        addAndMakeVisible (b);
        b.setWantsKeyboardFocus (false);
        b.setButtonText (titles[i]);
        b.setTooltip (help[i]);
        b.onClick = [this, i] { chooseTool ((Tool) i); };
    }
    chooseTool (pointerTool);
    setupControllers();
    setupHarmony();
    setupTiming();
    gridBox.addItemList ({ "1 beat", "1/2 beat", "1/3 triplet", "1/4 beat", "1/6 triplet", "1/8 beat", "Free", "Adaptive", "1.5 dotted", "3/4 dotted", "3/8 dotted", "2/3 triplet" }, 1);
    gridBox.setSelectedId (4, juce::dontSendNotification);
    gridBox.setTitle ("Note grid");
    gridBox.setTooltip ("Notes line up with this. Control bypasses snapping. Option-drag duplicates notes.");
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
    hush();
    playing.reset();
    track = trackIndex;
    id = clipId;
    known = {};
    lastLength = 0;
    if (! read()) return false;
    resized();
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

    syncHarmony();
    if (drag != Drag::controller)
    {
        bank = midiCurves::read (c);
        layoutControllers();
    }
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

static bool matchesTiming (const PianoRoll::Note& n, const juce::Array<juce::var>& base)
{
    if (base.size() != 6) return false;
    for (auto& v : base) if (! (v.isDouble() || v.isInt() || v.isInt64()) || ! std::isfinite ((double) v)) return false;
    if ((double) base[0] < 0 || (double) base[1] <= 0 || (double) base[2] < 0 || (double) base[2] > 1) return false;
    return std::abs (n.start - (double) base[3]) < 1e-8 && std::abs (n.length - (double) base[4]) < 1e-8
        && std::abs (n.velocity - (double) base[5]) < 1e-8;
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
        o.getDynamicObject()->setProperty ("velocity", n.velocity);
        // A later manual timing edit becomes the new performance for this note.
        if (auto* base = o["studioTiming"].getArray(); base && ! matchesTiming (n, *base))
            o.getDynamicObject()->removeProperty ("studioTiming");
        n.json = o;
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
    if (gridBox.getSelectedId() == 8)
    {
        double unit = 0.0625;
        while (unit < 4 && unit * perBeat < 22) unit *= 2;
        return unit;
    }
    static constexpr double steps[] = { 1, 0.5, 1.0 / 3, 0.25, 1.0 / 6, 0.125, 0, 0, 1.5, 0.75, 0.375, 2.0 / 3 };
    return steps[juce::jlimit (0, 11, gridBox.getSelectedItemIndex())];
}

double PianoRoll::snap (double beats, const juce::ModifierKeys& mods) const
{
    const double s = mods.isCtrlDown() ? 0 : step();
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

void PianoRoll::hear (int pitch, double velocity, double chordStart)
{
    hush();
    if (! preview.getToggleState() || level.getValue() == 0 || session.isRecording() || session.isExporting()) return;
    const auto play = [this] (int p, double v)
    {
        if (sounding.test (p) || v <= 0) return;
        sounding.set (p);
        session.playKey (p, juce::jlimit (1.0f / 127, 1.0f, (float) (v * level.getValue() / 100)), true);
    };
    play (pitch, velocity);
    // A selected phrase should sound like a chord at the anchor, never a cluster of every bar.
    if (chordStart >= 0)
        for (const auto& n : notes)
            if (n.chosen && std::abs (n.start - chordStart) < 0.001) play (n.pitch, n.velocity);
    soundsUntil = juce::Time::getMillisecondCounterHiRes() + 420;
    repaint (keyArea);
}

void PianoRoll::scrub (float x, const juce::ModifierKeys& mods)
{
    session.setPosition ((clipStart + juce::jlimit (0.0, clipLength, snap (beatAt (x), mods))) * session.song.secondsPerBeat());
    head.show (session.position());
}

void PianoRoll::hush()
{
    if (sounding.none()) return;
    for (int p = 0; p < 128; ++p) if (sounding.test (p)) session.playKey (p, 0, false);
    sounding.reset();
    repaint (keyArea);
}

void PianoRoll::timerCallback()
{
    if (! analysisArea.isEmpty() && isShowing())
        hearNext.setEnabled (preview.getToggleState() && level.getValue() > 0 && ! session.isRecording() && ! reading().next.empty());
    if (sounding.any() && (session.isRecording() || (getPeer() != nullptr && ! juce::Process::isForegroundProcess())
        || (drag != Drag::keys && juce::Time::getMillisecondCounterHiRes() > soundsUntil))) hush();
}

void PianoRoll::showPlayhead (double seconds)
{

    std::bitset<128> active;
    const double beat = seconds / session.song.secondsPerBeat() - clipStart;
    if (session.isPlaying() && followHead.getToggleState() && drag == Drag::none && beat >= 0 && beat < clipLength)
    {
        const double seen = grid.getWidth() / perBeat;
        if (beat < left || (beat > left + seen * 0.9 && left + seen < clipLength))
        {
            left = beat - seen * 0.15;
            place();
            repaint();
        }
    }
    head.show (seconds);
    if (session.isPlaying() && beat >= 0 && beat < clipLength)
        for (const auto& n : notes)
            if (beat >= n.start && beat < n.start + n.length) active.set (n.pitch);
    if (active != playing) { playing = active; if (! analysisArea.isEmpty()) repaint(); else repaint (keyArea); }
}

//==============================================================================
void PianoRoll::showAll()
{
    left = 0;
    perBeat = juce::jlimit (4.0, 400.0, (grid.getWidth() - 8) / clipLength);
    int low = 127, high = 0;
    for (auto& n : notes) { low = juce::jmin (low, n.pitch); high = juce::jmax (high, n.pitch); }
    if (notes.empty()) low = high = isDrums() ? 42 : 64;
    rowHeight = juce::jlimit (10, 19, grid.getHeight() / (high - low + 3));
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

int PianoRoll::keyAt (juce::Point<float> point) const
{
    const int pitch = pitchAt (point.y);
    if (isDrums() || ! isBlack (pitch) || point.x < keyWidth * 0.62f) return pitch;
    return pitch + (point.y < yOf (pitch) + rowHeight * 0.5f ? 1 : -1);
}

void PianoRoll::zoomRows (int size, float y)
{
    const double dy = y - grid.getY(), anchor = top + dy / rowHeight;
    rowHeight = juce::jlimit (10, 40, size);
    top = anchor - dy / rowHeight;
    place();
    repaint();
}

void PianoRoll::resized()
{
    const double centre = top + grid.getHeight() * 0.5 / rowHeight;
    auto r = getLocalBounds();
    auto tools = r.removeFromTop (toolHeight).reduced (6, 4);
    done.setBounds (tools.removeFromRight (64)); tools.removeFromRight (6);
    scoreButton.setBounds (tools.removeFromRight (100)); tools.removeFromRight (10);
    fit.setBounds (tools.removeFromRight (40)); tools.removeFromRight (3);
    zoomIn.setBounds (tools.removeFromRight (26)); tools.removeFromRight (3);
    zoomOut.setBounds (tools.removeFromRight (26)); tools.removeFromRight (10);
    quantize.setBounds (tools.removeFromRight (84)); tools.removeFromRight (6);
    gridBox.setBounds (tools.removeFromRight (104));
    tools.removeFromRight (6);
    level.setBounds (tools.removeFromRight (getWidth() < 820 ? 40 : 86));
    preview.setBounds (tools.removeFromRight (72));
    tools.removeFromRight (5);
    timing.setBounds (tools.removeFromRight (70));
    tools.removeFromRight (4);
    stack.setBounds (tools.removeFromRight (65));

    const bool panel = timing.getToggleState();
    auto edit = r.removeFromTop (panel ? 66 : 31).reduced (6, 2);
    layoutTiming (edit);
    lengthBox.setVisible (! panel);
    for (auto* b : { &full, &detach, &followHead, &names, &larger, &smaller }) b->setVisible (! panel);
    const bool compact = getWidth() < 1060;
    toolBox.setVisible (compact && ! panel);
    if (compact) toolBox.setBounds (edit.removeFromLeft (116));
    for (auto& b : buttons)
    {
        b.setVisible (! compact && ! panel);
        if (! compact) { b.setBounds (edit.removeFromLeft (70)); edit.removeFromLeft (3); }
    }
    edit.removeFromLeft (5);
    lengthBox.setBounds (edit.removeFromLeft (116));
    harmony.setVisible (! panel);
    edit.removeFromLeft (5);
    harmony.setBounds (edit.removeFromLeft (85));
    auto options = edit;
    for (auto* b : { &full, &detach, &followHead, &names, &larger, &smaller })
    {
        options.removeFromRight (3);
        b->setBounds (options.removeFromRight (b == &larger || b == &smaller ? 33 : b == &full ? 46 : 62));
    }
    const bool assist = ! panel && harmony.getToggleState() && ! isDrums();
    layoutHarmony (assist ? r.removeFromTop (64).reduced (5, 1) : juce::Rectangle<int>());
    auto right = r.removeFromRight (12);
    const int available = juce::jmax (34, r.getHeight() - 83);
    const int minimum = stack.getToggleState() && available >= 108 ? 108 : controller (0) >= 0 ? 50 : 34;
    laneHeight = juce::jlimit (juce::jmin (minimum, available), available,
                               stack.getToggleState() && available >= 108 ? wantedLane * 2 : wantedLane);
    ruler = r.removeFromTop (rulerHeight).withTrimmedLeft (keyWidth);
    across.setBounds (r.removeFromBottom (12).withTrimmedLeft (keyWidth));
    lane = r.removeFromBottom (laneHeight).withTrimmedLeft (keyWidth);
    keyArea = r.removeFromLeft (keyWidth);
    grid = r;
    layoutControllers();
    top = centre - grid.getHeight() * 0.5 / rowHeight;
    head.setBounds (grid.withTop (ruler.getY()));
    down.setBounds (right.withTop (grid.getY()).withBottom (grid.getBottom()));
    place();
}

//==============================================================================
void PianoRoll::chooseTool (Tool next)
{
    if (next < pointerTool || next > marqueeTool) return;
    tool = next;
    for (int i = 0; i < 7; ++i) buttons[i].setToggleState (i == tool, juce::dontSendNotification);
    toolBox.setSelectedId (tool + 1, juce::dontSendNotification);
    toolBox.setTooltip (buttons[tool].getTooltip());
    repaint();
}

double PianoRoll::defaultLength() const
{
    constexpr double lengths[] { 4, 2, 1, 0.5, 1.0 / 3, 0.25, 0.125 };
    const int choice = lengthBox.getSelectedId();
    if (choice >= 3) return lengths[choice - 3];
    if (choice == 1 && lastLength > 0) return lastLength;
    return step() > 0 ? step() : 0.25;
}

void PianoRoll::joinNext (int index)
{
    auto& first = notes[(size_t) index];
    for (size_t i = (size_t) index + 1; i < notes.size(); ++i)
    {
        const auto& next = notes[i];
        if (next.pitch != first.pitch) continue;
        first.length = juce::jmax (first.length, next.start + next.length - first.start);
        for (auto& n : notes) n.chosen = false;
        first.chosen = true;
        hear (first.pitch, first.velocity);
        notes.erase (notes.begin() + (int) i);
        commit();
        return;
    }
}

void PianoRoll::strokeTo (juce::Point<float> point)
{
    const auto a = previous;
    previous = point;
    if (drag == Drag::eraseNotes)
    {
        // Test the whole segment so fast strokes cannot skip a short note.
        const juce::Line<float> path (a, point);
        notes.erase (std::remove_if (notes.begin(), notes.end(), [&] (const Note& n)
        {
            const auto box = boxOf (n);
            return box.contains (a) || box.contains (point) || box.intersects (path);
        }), notes.end());
    }
    else
    {
        const double cell = step() > 0 ? step() : defaultLength();
        const auto key = notation::Key::of (session.song.project);
        const auto index = [&] (float x) { return (int) std::floor (beatAt (x) / cell + 1e-6); };
        const int start = index (a.x), finish = index (point.x);
        const int count = std::abs (finish - start);
        int last = -1;
        for (int i = 0; i <= count; ++i)
        {
            const double at = (start + (finish < start ? -i : i)) * cell;
            if (at < 0 || at > clipLength - shortest) continue;
            int pitch = pitchAt (count ? a.y + (point.y - a.y) * i / count : point.y);
            if (key.snap && ! isDrums()) pitch = key.nearest (pitch);
            if (std::any_of (notes.begin(), notes.end(), [&] (const Note& n)
                { return n.pitch == pitch && std::abs (n.start - at) < 1e-6; })) continue;
            notes.push_back ({ {}, pitch, at, juce::jmin (cell, defaultLength(), clipLength - at), 0.8, true });
            last = pitch;
        }
        if (last >= 0) hear (last, 0.8);
    }
    repaint();
}

void PianoRoll::mouseMove (const juce::MouseEvent& e)
{
    pointer = e.getPosition();
    repaint();
    if (atWidth (pointer)) return setMouseCursor (juce::MouseCursor::LeftRightResizeCursor);
    if (atHeight (pointer)) return setMouseCursor (juce::MouseCursor::UpDownResizeCursor);
    const int i = grid.contains (e.getPosition()) ? noteAt (e.position) : -1;
    if (tool != pointerTool && grid.contains (pointer)) return setMouseCursor (juce::MouseCursor::CrosshairCursor);
    const auto edge = i >= 0 ? edgeOf (notes[(size_t) i], e.position.x) : Drag::none;
    setMouseCursor (edge == Drag::left || edge == Drag::right ? juce::MouseCursor::LeftRightResizeCursor : edge == Drag::move ? juce::MouseCursor::DraggingHandCursor
                    : lane.contains (e.getPosition()) ? juce::MouseCursor::UpDownResizeCursor : juce::MouseCursor::NormalCursor);
}

void PianoRoll::mouseDown (const juce::MouseEvent& e)
{
    if (onTouch) onTouch();
    drag = Drag::none;
    held = -1;
    duplicate = false;
    from = e.position;
    before = notes;
    if (session.isRecording()) return;

    if (atWidth (e.getPosition())) { drag = Drag::width; initial = keyWidth; return; }
    if (atHeight (e.getPosition())) { drag = Drag::height; initial = laneHeight; return; }
    if (keyArea.contains (e.getPosition())) { drag = Drag::keys; hear (keyAt (e.position), 0.8); return; }
    if (ruler.contains (e.getPosition()) && e.mods.isShiftDown())
    {
        drag = Drag::loopRange;
        rangeStart = rangeEnd = loopPoint (e);
        return;
    }
    if (ruler.contains (e.getPosition()))   { drag = Drag::ruler; mouseDrag (e); return; }

    if (lane.contains (e.getPosition()))
    {
        activeBand = bands[1].contains (e.getPosition()) ? 1 : 0;
        if (controller (activeBand) >= 0) return editController (e, true);
        // The nearest stem; in a chord, one that is already chosen, else the one whose height is closest.
        double best = 9;
        for (int i = 0; i < (int) notes.size(); ++i)
        {
            const auto& n = notes[(size_t) i];
            const double away = std::abs (xOf (n.start) - e.position.x), high = bands[0].getBottom() - n.velocity * (bands[0].getHeight() - 8);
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

    const int hit = noteAt (e.position);
    if (tool == brush || tool == eraser)
    {
        drag = tool == brush ? Drag::paintNotes : Drag::eraseNotes;
        if (tool == brush) for (auto& n : notes) n.chosen = false;
        previous = e.position;
        return strokeTo (previous);
    }
    if (tool == glue || tool == scissors)
    {
        if (hit < 0) return;
        if (tool == glue) return joinNext (hit);
        auto& n = notes[(size_t) hit];
        const double cut = snap (beatAt (e.position.x), e.mods), end = n.start + n.length;
        if (cut < n.start + shortest || end - cut < shortest) return;
        for (auto& other : notes) other.chosen = false;
        n.length = cut - n.start;
        n.chosen = true;
        auto tail = n;
        tail.start = cut;
        tail.length = end - cut;
        notes.push_back (tail);
        return commit();
    }
    if (tool == pencil)
    {
        const double unit = e.mods.isCtrlDown() ? 0 : step();
        const double time = beatAt (e.position.x);
        const double at = unit > 0 ? std::floor (time / unit + 1e-6) * unit : time;
        if (at < 0 || at > clipLength - shortest) return;
        int pitch = pitchAt (e.position.y);
        if (const auto key = notation::Key::of (session.song.project); key.snap && ! isDrums() && ! e.mods.isCtrlDown()) pitch = key.nearest (pitch);
        for (auto& n : notes) n.chosen = false;
        for (size_t i = 0; i < notes.size(); ++i)
            if (notes[i].pitch == pitch && std::abs (notes[i].start - at) < 1e-6) held = (int) i;
        if (held < 0)
        {
            held = (int) notes.size();
            notes.push_back ({ {}, pitch, at, juce::jmin (defaultLength(), clipLength - at), 0.8, true });
        }
        notes[(size_t) held].chosen = true;
        drag = Drag::drawNote;
        hear (pitch, notes[(size_t) held].velocity);
        repaint();
        return;
    }
    held = tool == marqueeTool ? -1 : hit;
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
    duplicate = n.chosen && e.mods.isAltDown();
    if (n.chosen) drag = duplicate ? Drag::move : edgeOf (n, e.position.x);
    hear (n.pitch, n.velocity);
    repaint();
}

void PianoRoll::mouseDrag (const juce::MouseEvent& e)
{
    pointer = e.getPosition();
    if (drag == Drag::controller) return editController (e, false);
    if (drag == Drag::width || drag == Drag::height)
    {
        if (drag == Drag::width) keyWidth = juce::jlimit (66, 180, initial + e.getDistanceFromDragStartX());
        else wantedLane = juce::jlimit (34, juce::jmax (34, getHeight() - 180), (initial - e.getDistanceFromDragStartY()) / (bands[1].isEmpty() ? 1 : 2));
        resized();
        repaint();
        return;
    }
    if (drag == Drag::loopRange) { rangeEnd = loopPoint (e); repaint(); return; }
    if (drag == Drag::ruler)
    {
        head.setScrubbing (true);
        return scrub (e.position.x, e.mods);
    }
    if (drag == Drag::keys)
    {
        if (const int p = keyAt (e.position); ! sounding.test (p)) hear (p, 0.8);
        return;
    }
    if (drag == Drag::eraseNotes || drag == Drag::paintNotes)
    {
        if (grid.contains (e.getPosition()))
        {
            if (! grid.toFloat().contains (previous)) previous = e.position;
            strokeTo (e.position);
        }
        else previous = e.position;
        return;
    }
    if (drag == Drag::drawNote)
    {
        auto& n = notes[(size_t) held];
        if (e.position.x > from.x + 3)
            n.length = juce::jlimit (shortest, clipLength - n.start, snap (beatAt (e.position.x), e.mods) - n.start);
        repaint();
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
        if (n.chosen) { low = juce::jmin (low, (double) n.pitch); high = juce::jmax (high, (double) n.pitch); first = juce::jmin (first, n.start); last = juce::jmax (last, n.start + (duplicate ? n.length - shortest : 0)); }

    if (drag == Drag::velocity)
    {
        const double change = (from.y - e.position.y) / (bands[0].getHeight() - 8);
        for (size_t i = 0; i < notes.size(); ++i) if (before[i].chosen) notes[i].velocity = juce::jlimit (0.01, 1.0, before[i].velocity + change);
    }
    else if (drag == Drag::move)
    {
        const double shift = juce::jlimit (-first, juce::jmax (-first, clipLength - shortest - last), snap (grabbed.start + by, e.mods) - grabbed.start);
        const int turn = juce::jlimit (-(int) low, 127 - (int) high, juce::roundToInt ((from.y - e.position.y) / rowHeight));
        if (duplicate) notes.resize (before.size());
        const auto key = notation::Key::of (session.song.project);
        const bool locked = key.snap && key.known() && ! isDrums() && ! e.mods.isCtrlDown() && turn != 0;
        int steps = 0;
        if (locked)
        {
            const int target = key.nearest (grabbed.pitch + turn);
            const int way = target > grabbed.pitch ? 1 : -1;
            for (int p = grabbed.pitch; p != target; ) if (key.contains (p += way)) steps += way;
        }
        const int was = notes[(size_t) held].pitch;
        for (size_t i = 0; i < before.size(); ++i)
            if (before[i].chosen) { notes[i].start = before[i].start + shift; notes[i].pitch = locked ? key.nearest (notation::stepwise (before[i].pitch, steps, key)) : before[i].pitch + turn; }
        if (duplicate && (std::abs (shift) > 1e-8 || notes[(size_t) held].pitch != grabbed.pitch))
            for (auto original : before) if (original.chosen) { original.chosen = false; notes.push_back (original); }
        if (notes[(size_t) held].pitch != was) hear (notes[(size_t) held].pitch, notes[(size_t) held].velocity, notes[(size_t) held].start);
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
    if (was == Drag::controller) saveControllers();
    if (was == Drag::keys) hush();
    if (was == Drag::loopRange && std::abs (rangeEnd - rangeStart) >= 0.25)
        session.setLoop ({ true, juce::jmin (rangeStart, rangeEnd), juce::jmax (rangeStart, rangeEnd) });
    head.setScrubbing (false);
    marquee = {};
    if ((was == Drag::right || was == Drag::drawNote) && held >= 0) lastLength = notes[(size_t) held].length;
    if (was == Drag::paintNotes || was == Drag::eraseNotes || was == Drag::drawNote || was == Drag::move || was == Drag::left || was == Drag::right || was == Drag::velocity) commit();
    repaint();
}

void PianoRoll::mouseDoubleClick (const juce::MouseEvent& e)
{
    if (tool != pointerTool || ! grid.contains (e.getPosition()) || session.isRecording() || e.mods.isShiftDown()) return;
    drag = Drag::none;

    if (const int i = noteAt (e.position); i >= 0)
    {
        notes.erase (notes.begin() + i);
        return commit();
    }

    const double s = e.mods.isCtrlDown() ? 0 : step(), at = beatAt (e.position.x);
    const double start = s > 0 ? std::floor (at / s + 1.0e-6) * s : at;
    if (start < 0 || start > clipLength - shortest) return;
    for (auto& n : notes) n.chosen = false;
    Note n;
    n.pitch = pitchAt (e.position.y);
    if (const auto key = notation::Key::of (session.song.project); key.snap && ! isDrums() && ! e.mods.isCtrlDown()) n.pitch = key.nearest (n.pitch);
    n.start = start;
    n.length = juce::jmin (defaultLength(), clipLength - start);
    n.chosen = true;
    notes.push_back (n);
    hear (n.pitch, n.velocity);
    commit();
}

void PianoRoll::mouseWheelMove (const juce::MouseEvent& e, const juce::MouseWheelDetails& w)
{
    if (e.mods.isAltDown() && w.deltaY != 0) return zoomRows (rowHeight + (w.deltaY > 0 ? 1 : -1), e.position.y);
    if (e.mods.isCommandDown()) return zoomBy (std::exp (w.deltaY * 2.0), e.position.x);
    left -= w.deltaX * 600 / perBeat;
    top -= w.deltaY * 24;
    place();
    repaint();
}

void PianoRoll::mouseMagnify (const juce::MouseEvent& e, float by)    { zoomBy (by, e.position.x); }

//==============================================================================
void PianoRoll::setupControllers()
{
    addAndMakeVisible (stack);
    stack.setWantsKeyboardFocus (false);
    stack.setClickingTogglesState (true);
    stack.setTooltip ("Show two MIDI lanes. Drag the divider above them to resize.");
    stack.onClick = [this] { resized(); repaint(); };
    for (int i = 0; i < 2; ++i)
    {
        auto& pick = picker[i];
        addAndMakeVisible (pick);
        pick.setWantsKeyboardFocus (false);
        pick.setTitle (i ? "Second MIDI lane" : "MIDI lane");
        pick.setTooltip ("Select a controller. Click to add, drag to move, Shift-drag to draw, right-click to delete.");
        if (! i) pick.addItem ("Velocity", 1);
        for (int k = 0; k < midiCurves::count; ++k) pick.addItem (midiCurves::kinds[k].name, k + 2);
        pick.setSelectedId (i ? 5 : 1, juce::dontSendNotification);
        pick.onChange = [this, i]
        {
            if (picker[0].getSelectedId() == picker[1].getSelectedId())
                picker[1-i].setSelectedId (i ? 1 : picker[0].getSelectedId() == 5 ? 2 : 5, juce::dontSendNotification);
            resized();
            repaint();
        };
        auto& mode = shape[i];
        addChildComponent (mode);
        mode.setTitle (i ? "Second curve shape" : "Curve shape");
        mode.setWantsKeyboardFocus (false);
        mode.addItemList ({ "Ramp", "Smooth", "Step" }, 1);
        mode.setTooltip ("Choose how this lane changes between points. Sustain is always stepped.");
        mode.onChange = [this, i]
        {
            const int k = controller (i);
            if (k < 0 || midiCurves::kinds[k].cc == 64) return;
            bank[k].shape = shape[i].getSelectedId();
            if (! bank[k].points.empty()) saveControllers();
            repaint();
        };
    }
}

void PianoRoll::layoutControllers()
{
    const bool two = stack.getToggleState() && laneHeight >= 108;
    stack.setButtonText (two ? "1 lane" : "2 lanes");
    stack.setEnabled (two || lane.getHeight() + grid.getHeight() >= 158);
    bands[0] = lane;
    bands[1] = two ? bands[0].removeFromBottom (laneHeight / 2) : juce::Rectangle<int>();
    for (int i = 0; i < 2; ++i)
    {
        const int k = controller (i);
        const auto r = bands[i];
        const bool active = i == 0 || two;
        picker[i].setVisible (active);
        shape[i].setVisible (active && k >= 0 && r.getHeight() >= 48);
        picker[i].setBounds (3, r.getCentreY() - (shape[i].isVisible() ? 23 : 12), keyWidth - 6, 23);
        if (k >= 0)
        {
            shape[i].setBounds (3, r.getCentreY() + 1, keyWidth - 6, 22);
            shape[i].setSelectedId (bank[k].shape, juce::dontSendNotification);
            shape[i].setEnabled (midiCurves::kinds[k].cc != 64);
        }
    }
}

void PianoRoll::saveControllers()
{
    if (! session.setControllers (track, id, midiCurves::write (bank))) follow();
    repaint();
}

float PianoRoll::controllerY (int i, int value) const
{
    const auto r = bands[i];
    return r.getBottom() - 7.f - (r.getHeight() - 14.f) * value / midiCurves::limit (controller (i));
}

void PianoRoll::editController (const juce::MouseEvent& e, bool begin)
{
    const int i = activeBand, k = controller (i);
    if (k < 0) return;
    auto& points = bank[k].points;
    const auto r = bands[i];
    const auto maxTime = juce::jmax (0., clipLength - 2. / 960);
    const auto raw = beatAt (e.position.x);
    double at = juce::jlimit (0., maxTime, snap (raw, e.mods));
    const auto cc = midiCurves::kinds[k].cc;
    const float frac = (r.getBottom() - 7.f - e.position.y) / (r.getHeight() - 14.f);
    int value = juce::roundToInt (juce::jlimit (0.f, 1.f, frac) * midiCurves::limit (k));
    if (cc == 64) value = frac >= 0.5f ? 127 : 0;
    if ((cc == -1 || cc == 10) && std::abs (e.position.y - r.getCentreY()) < 2) value = midiCurves::kinds[k].neutral;
    if (begin)
    {
        if (raw > clipLength) return;
        oldCurve = bank[k];
        drawing = e.mods.isShiftDown() || tool == brush;
        auto hit = points.end();
        float distance = 8;
        for (auto it = points.lower_bound (raw - 8 / perBeat); it != points.end() && it->first <= raw + 8 / perBeat; ++it)
        {
            const auto d = e.position.getDistanceFrom ({ xOf (it->first), controllerY (i, it->second) });
            if (d < distance) { distance = d; hit = it; }
        }
        if (e.mods.isRightButtonDown() || tool == eraser)
        {
            if (hit != points.end()) { points.erase (hit); saveControllers(); }
            return;
        }
        drag = Drag::controller;
        if (hit != points.end() && ! drawing)
        {
            activeTime = hit->first;
            repaint();
            return;
        }
    }
    if (drawing)
    {
        at = juce::jlimit (0., maxTime, std::round (raw * 48) / 48);
        if (! begin && at != activeTime) points.erase (points.upper_bound (std::min (at, activeTime)), points.lower_bound (std::max (at, activeTime)));
    }
    else if (! begin && at != activeTime) points.erase (activeTime);
    points[at] = value;
    activeTime = at;
    repaint();
}

void PianoRoll::paintControllers (juce::Graphics& g)
{
    const auto& t = theme::now();
    for (int i = 0; i < 2; ++i)
    {
        auto r = bands[i];
        if (r.isEmpty()) continue;
        juce::Graphics::ScopedSaveState state (g);
        g.reduceClipRegion (r);
        g.setColour (tint (t.line));
        g.drawHorizontalLine (r.getY(), r.getX(), r.getRight());
        const int k = controller (i);
        if (k < 0) continue;
        const auto& curve = bank[k];
        const int right = std::min (r.getRight(), juce::roundToInt (xOf (clipLength)));
        const auto ink = i ? juce::Colour (0xff50caae) : juce::Colour (0xff559eea);
        const float base = controllerY (i, midiCurves::kinds[k].neutral);
        g.setColour (tint (t.text).withAlpha (0.25f));
        g.drawHorizontalLine (juce::roundToInt (base), r.getX(), right);
        if (curve.points.empty())
        {
            g.setFont (juce::FontOptions (12.f));
            g.setColour (tint (t.quiet));
            g.drawText ("Click to add a point    /    Shift-drag to draw    /    Right-click to remove", r.reduced (12, 0), juce::Justification::centredLeft);
            continue;
        }
        juce::Path line;
        line.startNewSubPath ((float) r.getX(), controllerY (i, curve.value (left, k)));
        for (int x = r.getX() + 1; x <= right; ++x)
            line.lineTo ((float) x, controllerY (i, curve.value (beatAt ((float) x), k)));
        g.setColour (ink);
        g.strokePath (line, juce::PathStrokeType (2.f));
        line.lineTo ((float) right, base);
        line.lineTo ((float) r.getX(), base);
        line.closeSubPath();
        g.setColour (ink.withAlpha (0.17f));
        g.fillPath (line);
        for (auto [at, v] : curve.points)
        {
            const float x = xOf (at), y = controllerY (i, v);
            if (x < r.getX() - 4 || x > right) continue;
            g.setColour (ink);
            g.fillEllipse (x - 4, y - 4, 8, 8);
            if ((drag == Drag::controller && activeBand == i && activeTime == at)
                || (drag == Drag::none && pointer.toFloat().getDistanceFrom ({x,y}) < 8))
            {
                const auto text = midiCurves::kinds[k].cc == 64 ? juce::String (v >= 64 ? "Down" : "Up")
                    : juce::String (v - (midiCurves::kinds[k].cc == -1 ? 8192 : 0));
                const auto box = juce::Rectangle<int> ((int) x + 7, (int) y - 11, 54, 22).constrainedWithin (r);
                g.setColour (tint (t.text)); g.fillRoundedRectangle (box.toFloat(), 4);
                g.setColour (tint (t.panel)); g.drawText (text, box, juce::Justification::centred);
            }
        }
    }
}

void PianoRoll::setupHarmony()
{
    for (auto* b : { &harmony, &lockScale, &degrees, &hearNext, &scalesLink, &chordsLink, &circleLink })
    {
        addChildComponent (b);
        b->setWantsKeyboardFocus (false);
    }
    for (auto* b : { &harmony, &lockScale, &degrees }) b->setClickingTogglesState (true);
    for (auto* c : { &rootBox, &scaleBox })
    {
        addChildComponent (c);
        c->setWantsKeyboardFocus (false);
    }
    rootBox.setTitle ("Song tonic");
    scaleBox.setTitle ("Song scale");
    rootBox.addItemList ({ "C", "C#/Db", "D", "D#/Eb", "E", "F", "F#/Gb", "G", "G#/Ab", "A", "A#/Bb", "B" }, 1);
    scaleBox.addItemList (notation::Key::scales(), 1);
    rootBox.setTooltip ("Song key shared with sheet music. Existing pitches stay unchanged.");
    scaleBox.setTooltip ("Choose chromatic for all twelve notes.");
    lockScale.setTooltip ("Snap new notes and move by scale steps. Hold Control while drawing or dragging to bypass.");
    harmony.setTooltip ("Scale shading and chord analysis. Closing this panel leaves the song's scale lock unchanged.");
    degrees.setTooltip ("Show scale degrees beside the keys");
    degrees.setToggleState (true, juce::dontSendNotification);
    degrees.onClick = [this] { repaint(); };
    harmony.onClick = [this] { syncHarmony(); resized(); repaint(); };
    const auto change = [this]
    {
        if (! isDrums() && ! session.isRecording() && ! session.isExporting())
            session.setKey (rootBox.getSelectedId() - 1, scaleBox.getText(), scaleBox.getSelectedId() > 1 && lockScale.getToggleState());
        syncHarmony();
        repaint();
    };
    rootBox.onChange = scaleBox.onChange = lockScale.onClick = change;
    hearNext.setTooltip ("Preview the next chord. Numbers show semitone movement. An equals sign means hold that pitch.");
    hearNext.onClick = [this]
    {
        if (isDrums() || ! preview.getToggleState() || level.getValue() <= 0 || session.isRecording() || session.isExporting()) return;
        const auto pitches = reading().next;
        if (pitches.empty()) return;
        if (onTouch) onTouch();
        hush();
        for (int p : pitches)
        {
            sounding.set (p);
            session.playKey (p, (float) (0.007 * level.getValue()), true);
        }
        soundsUntil = juce::Time::getMillisecondCounterHiRes() + 850;
        repaint();
    };
    const auto link = [] (juce::TextButton& button, juce::String path)
    {
        button.setTooltip ("Open the lesson at mrscandrett.fun");
        button.onClick = [path] { juce::URL ("https://mrscandrett.fun/lessons/music/theory/" + path).launchInDefaultBrowser(); };
    };
    link (scalesLink, "scales-and-modes.html#scale-library");
    link (chordsLink, "chords-and-extended-harmony.html#chord-library");
    link (circleLink, "circle-of-fifths.html");
}

void PianoRoll::syncHarmony()
{
    const auto key = notation::Key::of (session.song.project);
    rootBox.setSelectedId (key.root + 1, juce::dontSendNotification);
    scaleBox.setSelectedId (notation::Key::scales().indexOf (key.scale) + 1, juce::dontSendNotification);
    lockScale.setEnabled (key.known());
    lockScale.setToggleState (key.known() && key.snap, juce::dontSendNotification);
    harmony.setEnabled (! isDrums());
    harmony.setButtonText (key.snap && ! isDrums() && ! harmony.getToggleState() ? "Key lock" : "Harmony");
}

void PianoRoll::layoutHarmony (juce::Rectangle<int> area)
{
    for (auto* c : { &rootBox, &scaleBox }) c->setVisible (! area.isEmpty());
    for (auto* b : { &lockScale, &degrees, &hearNext, &scalesLink, &chordsLink, &circleLink }) b->setVisible (! area.isEmpty());
    analysisArea = {};
    if (area.isEmpty()) return;
    auto topRow = area.removeFromTop (28);
    const auto put = [&] (juce::Component& c, int w) { c.setBounds (topRow.removeFromLeft (w).reduced (2, 1)); };
    put (rootBox, 86); put (scaleBox, 160); put (lockScale, 90); put (degrees, 78);
    circleLink.setBounds (topRow.removeFromRight (80).reduced (2, 1));
    chordsLink.setBounds (topRow.removeFromRight (78).reduced (2, 1));
    scalesLink.setBounds (topRow.removeFromRight (76).reduced (2, 1));
    hearNext.setBounds (area.removeFromRight (95).reduced (2, 3));
    analysisArea = area.reduced (6, 0);
}

rollHarmony::Reading PianoRoll::reading() const
{
    std::vector<int> pitches;
    if (anyChosen())
    {
        double first = clipLength;
        for (const auto& n : notes) if (n.chosen) first = std::min (first, n.start);
        for (const auto& n : notes) if (n.chosen && n.start <= first + 0.001) pitches.push_back (n.pitch);
        if (pitches.size() == 1 && std::count_if (notes.begin(), notes.end(), [] (auto& n) { return n.chosen; }) == 2)
            for (const auto& n : notes) if (n.chosen && n.start > first + 0.001) pitches.push_back (n.pitch);
    }
    else if (playing.any())
    {
        for (int p = 0; p < 128; ++p) if (playing.test (p)) pitches.push_back (p);
    }
    else if (grid.contains (pointer))
    {
        const double at = beatAt (pointer.x);
        for (const auto& n : notes) if (n.start <= at && n.start + n.length > at) pitches.push_back (n.pitch);
        if (pitches.empty()) pitches.push_back (pitchAt (pointer.y));
    }
    return rollHarmony::analyse (pitches, notation::Key::of (session.song.project));
}

void PianoRoll::setupTiming()
{
    for (auto* b : { &timing, &applyTiming, &restoreTiming, &loopNotes, &loopOff })
    {
        addAndMakeVisible (b);
        b->setWantsKeyboardFocus (false);
    }
    timing.setClickingTogglesState (true);
    timing.setTooltip ("Groove, note lengths, humanize and loop controls");
    timing.onClick = [this] { resized(); repaint(); };
    for (auto* b : { &groove, &articulation })
    {
        addChildComponent (b);
        b->setWantsKeyboardFocus (false);
    }
    groove.setTitle ("Groove");
    groove.addItemList ({ "Straight", "Light swing", "Shuffle", "Loose pocket", "Human only", "Custom" }, 1);
    groove.setSelectedId (1, juce::dontSendNotification);
    groove.onChange = [this] { setGroove(); };
    articulation.setTitle ("Articulation");
    articulation.addItemList ({ "As played", "Legato", "Staccato", "Grid length" }, 1);
    articulation.setSelectedId (1, juce::dontSendNotification);
    articulation.setTooltip ("Legato connects to the next selected onset. Staccato halves the original duration.");
    const auto setup = [this] (juce::Slider& slider, juce::String name, int low, int high, int value, juce::String hint)
    {
        addChildComponent (slider);
        slider.setSliderStyle (juce::Slider::LinearBar);
        slider.setTextBoxStyle (juce::Slider::TextBoxLeft, true, 160, 26);
        slider.setTitle (name);
        slider.setTooltip (hint);
        slider.setRange (low, high, 1);
        slider.textFromValueFunction = [name] (double v) { return name + "  " + juce::String ((int) v) + "%"; };
        slider.setValue (value, juce::dontSendNotification);
        slider.updateText();
        slider.onValueChange = [this] { groove.setSelectedId (6, juce::dontSendNotification); };
    };
    setup (strength, "Strength", 0, 100, 100, "0 keeps performed starts. 100 moves fully to the chosen grid.");
    setup (swing, "Swing", 50, 75, 50, "Position of the second step in each pair. 50% is straight. 67% is a shuffle.");
    setup (gate, "Gate", 10, 200, 100, "Scale the articulated length. 100% leaves it unchanged.");
    setup (human, "Humanize", 0, 100, 0, "Repeatable variations up to 20 ms and 8% velocity. Chord tones move together.");
    applyTiming.setTooltip ("Apply to the selection, or the entire clip if nothing is selected. Reapply from original timing.");
    restoreTiming.setTooltip ("Recover original starts, lengths and velocities for these notes.");
    applyTiming.onClick = [this] { lineUp(); };
    restoreTiming.onClick = [this] { lineUp (true); };
    loopNotes.setTooltip ("Loop selected notes or the whole clip. Shift-drag the ruler to set a custom range.");
    loopNotes.onClick = [this] { loopSelection(); };
    loopOff.onClick = [this] { auto l = session.loop(); l.on = false; session.setLoop (l); repaint(); };
}

void PianoRoll::layoutTiming (juce::Rectangle<int> r)
{
    const bool open = timing.getToggleState();
    auto first = r.removeFromTop (29);
    auto second = r.removeFromBottom (29);
    const int w = first.getWidth() / 4;
    const auto put = [open] (juce::Component& c, juce::Rectangle<int> box)
    {
        c.setVisible (open);
        if (open) c.setBounds (box.reduced (2, 1));
    };
    put (groove, first.removeFromLeft (w));
    put (articulation, first.removeFromLeft (w));
    put (applyTiming, first.removeFromLeft (w / 2));
    put (restoreTiming, first.removeFromLeft (w / 2));
    put (loopNotes, first.removeFromLeft (w / 2));
    put (loopOff, first);
    for (auto* slider : { &strength, &swing, &gate, &human }) put (*slider, second.removeFromLeft (w));
}

void PianoRoll::setGroove()
{
    const int preset = groove.getSelectedId();
    if (preset < 1 || preset > 5) return;
    const int amounts[][3] { {100,50,0}, {100,56,0}, {100,67,0}, {70,58,35}, {0,50,50} };
    const auto& values = amounts[preset - 1];
    strength.setValue (values[0], juce::dontSendNotification);
    swing.setValue (values[1], juce::dontSendNotification);
    human.setValue (values[2], juce::dontSendNotification);
    gate.setValue (100, juce::dontSendNotification);
}

double PianoRoll::loopPoint (const juce::MouseEvent& e) const
{
    return clipStart + juce::jlimit (0.0, clipLength, snap (beatAt (e.position.x), e.mods));
}

void PianoRoll::loopSelection()
{
    double start = 0, end = clipLength;
    if (anyChosen())
    {
        start = clipLength;
        end = 0;
        for (auto& n : notes) if (n.chosen)
        {
            start = juce::jmin (start, n.start);
            end = juce::jmax (end, n.start + n.length);
        }
        end = juce::jmin (clipLength, juce::jmax (start + 0.25, end));
        start = juce::jmax (0.0, juce::jmin (start, end - 0.25));
    }
    session.setLoop ({ true, clipStart + start, clipStart + end });
    repaint();
}

void PianoRoll::lineUp (bool restore)
{
    if (session.isRecording() || session.isExporting() || drag != Drag::none) return;
    const bool selected = anyChosen();
    const double unit = step(), amount = strength.getValue() / 100;
    const double offset = (swing.getValue() - 50) / 50 * unit;
    const double jitter = human.getValue() / 100;
    const int mode = articulation.getSelectedId();
    struct Change { Note* note; double start, length, velocity; };
    std::vector<Change> changes;
    std::set<double> starts;
    for (auto& n : notes)
    {
        if ((selected && ! n.chosen) || n.start >= clipLength) continue;
        auto meta = n.json.isObject() ? n.json.clone() : juce::var (new juce::DynamicObject());
        const auto* base = meta["studioTiming"].getArray();
        if (base && matchesTiming (n, *base) && (double) (*base)[0] < clipLength)
        {
            n.start = (double) (*base)[0];
            n.length = (double) (*base)[1];
            n.velocity = (double) (*base)[2];
            meta.getDynamicObject()->removeProperty ("studioTiming");
        }
        else if (restore) continue;
        n.json = meta;
        if (restore) continue;
        changes.push_back ({ &n, n.start, n.length, n.velocity });
        // Use the original onset as the seed, keeping simultaneous notes together.
        juce::Random random (juce::roundToInt (n.start * 960) + 1907);
        double at = n.start;
        if (unit > 0 && amount > 0)
        {
            const auto last = juce::jmax (0, (int) std::ceil (clipLength / unit - 1e-6) - 1);
            int i = juce::jlimit (0, last, juce::roundToInt (at / unit));
            if (i % 2 && i * unit + offset > clipLength - shortest) --i;
            at += (i * unit + (i % 2 ? offset : 0) - at) * amount;
        }
        const double variation = juce::jmin (0.020 / session.song.secondsPerBeat(), (unit > 0 ? unit : 0.25) * 0.2);
        at += (random.nextDouble() * 2 - 1) * variation * jitter;
        n.start = juce::jlimit (0.0, juce::jmax (0.0, clipLength - shortest), at);
        if (jitter > 0)
            n.velocity = juce::jlimit (0.01, 1.0, n.velocity * (1 + (random.nextDouble() * 2 - 1) * 0.08 * jitter));
        starts.insert (n.start);
    }
    // A delayed note-off must not silence the next attack on the same key.
    std::set<double> attacks[128];
    for (const auto& n : notes) attacks[n.pitch].insert (n.start);
    for (const auto& change : changes)
    {
        auto& n = *change.note;
        if (mode == 2)
        {
            const auto next = starts.upper_bound (n.start + 1e-6);
            if (next != starts.end()) n.length = *next - n.start;
        }
        if (mode == 3) n.length *= 0.5;
        if (mode == 4 && unit > 0) n.length = unit;
        n.length = juce::jlimit (shortest, juce::jmax (shortest, clipLength - n.start), n.length * gate.getValue() / 100);
        const auto nextAttack = attacks[n.pitch].upper_bound (n.start + 1e-6);
        if (nextAttack != attacks[n.pitch].end() && (mode != 1 || gate.getValue() != 100 || jitter > 0 || amount > 0))
            n.length = juce::jmin (n.length, *nextAttack - n.start);
        juce::Array<juce::var> data { change.start, change.length, change.velocity, n.start, n.length, n.velocity };
        n.json.getDynamicObject()->setProperty ("studioTiming", juce::var (data));
    }
    commit();
}

void PianoRoll::nudge (int semitones, double beats)
{
    const auto key = notation::Key::of (session.song.project);
    const auto movePitch = [&] (int p)
    {
        if (! key.snap || ! key.known() || isDrums() || std::abs (semitones) != 1) return p + semitones;
        do p += semitones; while (p >= 0 && p <= 127 && ! key.contains (p));
        return p;
    };
    for (auto& n : notes)
        if (n.chosen && (movePitch (n.pitch) < 0 || movePitch (n.pitch) > 127 || n.start + beats < -1.0e-9 || n.start + beats > clipLength - shortest)) return;     // together or not at all
    const Note* one = nullptr;
    for (auto& n : notes) if (n.chosen) { n.pitch = movePitch (n.pitch); n.start = juce::jmax (0.0, n.start + beats); if (! one) one = &n; }
    if (one == nullptr) return;
    if (semitones != 0)
    {
        if (onTouch) onTouch();
        hear (one->pitch, one->velocity, one->start);
        if (const float y = yOf (one->pitch); y < (float) grid.getY() || y + rowHeight > (float) grid.getBottom()) { top = 127 - one->pitch - grid.getHeight() * 0.5 / rowHeight; place(); }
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

    if (drag != Drag::none)
    {
        if (k.isKeyCode (juce::KeyPress::escapeKey))
        {
            if (drag == Drag::controller) bank[controller (activeBand)] = oldCurve;
            else if (drag != Drag::keys && drag != Drag::ruler) notes = before;
            held = -1;
            drag = Drag::none;
            head.setScrubbing (false);
            marquee = {};
            hush();
            repaint();
        }
        return true;
    }
    if (tool != pointerTool && k.isKeyCode (juce::KeyPress::escapeKey)) { chooseTool (pointerTool); return true; }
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
    const auto songKey = notation::Key::of (session.song.project);

    const auto* sig = session.song.project["sig"].getArray();
    const double unit = sig && sig->size() == 2 ? 4.0 / juce::jmax (1.0, (double) (*sig)[1]) : 1.0;
    const double measure = unit * (sig && sig->size() == 2 ? juce::jmax (1, (int) (*sig)[0]) : 4);
    const auto position = [&] (const Note& n)
    {
        const double song = clipStart + n.start;
        const int m = (int) std::floor (song / measure + 1.0e-6);
        return "Bar " + juce::String (m + 1) + "  Beat " + juce::String (1 + (song - m * measure) / unit, 2);
    };
    // What is chosen, in words
    juce::String about = "Double-click to add a note or remove one. Drag to move it, drag its end to change its length.";
    int count = 0;
    const Note* one = nullptr;
    for (auto& n : notes) if (n.chosen) { ++count; one = &n; }
    if (count == 1) about = rollHarmony::pitchName (one->pitch, drums ? notation::Key{} : songKey) + "    " + position (*one);
    else if (count > 1) about = juce::String (count) + " notes chosen";
    if (! analysisArea.isEmpty()) about = "Blue: scale    Gold: tonic    Green: chord tones";
    else if (tool != pointerTool) about = buttons[tool].getTooltip();
    if (timing.getToggleState()) about = (count ? juce::String (count) + " selected" : "Whole clip") + juce::String ("   /   Shift-drag ruler to loop");
    g.setColour (tint (t.text));
    g.setFont (juce::FontOptions (14.0f, juce::Font::bold));
    const int infoEnd = stack.getX();
    if (infoEnd >= 58)
        g.drawText (session.tracks[track]->json["name"].toString(), 10, 0, juce::jlimit (0, 90, infoEnd - 14), toolHeight, juce::Justification::centredLeft, true);
    g.setFont (juce::FontOptions (13.0f));
    g.setColour (tint (t.quiet));
    if (infoEnd > 164)
        g.drawText (about, 104, 0, infoEnd - 114, toolHeight, juce::Justification::centredLeft, true);

    g.drawText (drums ? "Drums" : "Pitch", 8, ruler.getY(), keyWidth - 12, rulerHeight, juce::Justification::centredLeft);
    const float end = xOf (clipLength);

    const bool assist = ! analysisArea.isEmpty() && ! drums;
    const auto info = assist ? reading() : rollHarmony::Reading {};
    const auto scale = songKey.tones();
    if (assist)
    {
        auto area = analysisArea;
        g.setFont (juce::FontOptions (14.f, juce::Font::bold));
        g.setColour (tint (t.text));
        if (info.suggestion.isNotEmpty())
        {
            g.setColour (juce::Colour (0xff53c49f));
            g.drawText (info.suggestion, area.removeFromRight (juce::jmin (386, area.getWidth() / 2)), juce::Justification::centredLeft);
        }
        g.setColour (tint (t.text));
        g.drawText (info.title, area.removeFromLeft (info.title.length() > 20 ? 242 : 164), juce::Justification::centredLeft);
        g.setFont (juce::FontOptions (13.f));
        g.setColour (tint (t.quiet));
        g.drawText (info.detail, area, juce::Justification::centredLeft);
    }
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

            if (assist)
            {
                const bool tonic = songKey.known() && p % 12 == songKey.root;
                const bool chordTone = info.tones.count() >= 2 && info.tones.test (p % 12);
                if (tonic || chordTone || (songKey.known() && songKey.contains (p)))
                {
                    const auto tintRow = tonic ? juce::Colour (0xffffba53) : chordTone ? juce::Colour (0xff53c49f) : juce::Colour (0xff5698ef);
                    g.setColour (tintRow.withAlpha (tonic || chordTone ? 0.24f : 0.12f));
                    g.fillRect ((float) grid.getX(), y, (float) grid.getWidth(), (float) rowHeight);
                    g.setColour (chordTone ? juce::Colour (0xff53c49f) : tintRow);
                    g.fillRect ((float) grid.getX(), y, 3.f, (float) rowHeight - 1);
                }
            }
            const int hovered = keyArea.contains (pointer) ? keyAt (pointer.toFloat()) : grid.contains (pointer) ? pitchAt (pointer.y) : -1;
            if (hovered == p || keyLit (p))
            {
                g.setColour (tint (t.accent).withAlpha (keyLit (p) ? 0.24f : 0.13f));
                g.fillRect ((float) grid.getX(), y, (float) grid.getWidth(), (float) rowHeight);
            }
        }
        // Natural keys extend under the shorter accidentals. The exposed halves play their neighbours.
        for (int pass = 0; pass < (drums ? 1 : 2); ++pass)
        for (int p = 127; p >= 0; --p)
        {
            const bool black = ! drums && isBlack (p);
            if (black != (pass == 1)) continue;
            const float y = yOf (p);
            const bool on = keyLit (p);
            g.setColour (on ? theme::on : drums ? tint (t.raised) : juce::Colour (isBlack (p) ? 0xff22252b : 0xffe9e9e4));
            const float above = ! drums && ! black && p < 127 && isBlack (p + 1) ? rowHeight * 0.5f : 0;
            const float below = ! drums && ! black && p > 0 && isBlack (p - 1) ? rowHeight * 0.5f : 0;
            const float width = keyWidth * (black ? 0.62f : 1.0f);
            g.fillRoundedRectangle (-2, y - above, width + 1, rowHeight + above + below - 0.8f, black ? 2.5f : 1.0f);
            if (assist && degrees.getToggleState() && songKey.known())
            {
                const int degree = scale.indexOf ((p + 12 - songKey.root) % 12);
                if (degree >= 0)
                {
                    g.setColour (on ? theme::onInk : black ? juce::Colours::white : juce::Colour (0xff193951));
                    g.setFont (juce::FontOptions (juce::jmin (12.f, rowHeight * 0.84f), juce::Font::bold));
                    g.drawText (rollHarmony::degreeLabel ((p + 12 - songKey.root) % 12, degree, songKey.scale), 2, (int) y, 16, rowHeight, juce::Justification::centred);
                }
            }
            const auto label = drums ? (drumName (p).isNotEmpty() ? drumName (p) : juce::String (p))
                : names.getToggleState() || p % 12 == 0 || on ? rollHarmony::pitchName (p, songKey) : juce::String();
            g.setColour (on ? theme::onInk : drums ? tint (t.text) : black ? juce::Colours::white : juce::Colour (0xff22252b));
            g.setFont (juce::FontOptions (juce::jmin (13.0f, rowHeight * 0.84f), p % 12 == 0 ? juce::Font::bold : juce::Font::plain));
            g.drawText (label, 3, (int) y, (int) width - 10, rowHeight, drums ? juce::Justification::centredLeft : juce::Justification::centredRight);
        }
    }

    {
        juce::Graphics::ScopedSaveState state (g);
        g.reduceClipRegion (ruler.getUnion (grid).getUnion (lane));
        g.setColour (tint (t.ruler));
        g.fillRect (ruler);
        g.setColour (tint (t.rowB));
        g.fillRect (lane);

        auto loop = session.loop();
        if (drag == Drag::loopRange) loop = { true, juce::jmin (rangeStart, rangeEnd), juce::jmax (rangeStart, rangeEnd) };
        if (loop.on)
        {
            const float x = juce::jmax ((float) ruler.getX(), xOf (loop.start - clipStart));
            const float right = juce::jmin ((float) ruler.getRight(), end, xOf (loop.end - clipStart));
            if (right > x)
            {
                g.setColour (theme::on.withAlpha (0.19f));
                g.fillRect (x, (float) ruler.getY(), right - x, (float) rulerHeight);
                g.setColour (theme::on);
                g.fillRect (x, (float) ruler.getY(), right - x, 3.0f);
            }
        }

        // Snap divisions belong to the clip. Measure lines belong to the song, even for pickups.
        const double division = step() > 0 ? step() : 0.25;
        const double limit = juce::jmin (clipLength, left + grid.getWidth() / perBeat);
        if (division * perBeat >= 7)
        {
            g.setColour (tint (t.beat).withAlpha (0.32f));
            for (double b = std::ceil (left / division) * division; b <= limit; b += division)
                g.drawVerticalLine (juce::roundToInt (xOf (b)), grid.getY(), lane.getBottom());
        }
        const int stride = juce::jmax (1, (int) std::ceil (34 / (measure * perBeat)));
        for (int m = (int) std::floor ((clipStart + left) / measure); m * measure <= clipStart + limit; ++m)
        {
            const double start = m * measure - clipStart;
            if (m % 2 == 1)
            {
                g.setColour (tint (t.text).withAlpha (0.037f));
                g.fillRect (xOf (start), (float) ruler.getY(), (float) (measure * perBeat), (float) getHeight());
            }
            for (int j = 0; j * unit < measure - 1.0e-6; ++j)
            {
                const double beat = start + j * unit;
                if (beat < left - 1.0e-6 || beat > limit || (j && unit * perBeat < 7)) continue;
                const int x = juce::roundToInt (xOf (beat));
                g.setColour (j ? tint (t.beat).withAlpha (0.85f) : tint (t.text).withAlpha (0.42f));
                g.fillRect (x, ruler.getY(), j ? 1 : 2, lane.getBottom() - ruler.getY());
                if (j ? unit * perBeat < 48 : m % stride != 0) continue;
                g.setColour (tint (j ? t.quiet : t.text));
                g.setFont (juce::FontOptions (12.0f, j ? juce::Font::plain : juce::Font::bold));
                g.drawText (juce::String (m + 1) + (j ? "." + juce::String (j + 1) : juce::String()), x + 5,
                            ruler.getY(), 42, rulerHeight, juce::Justification::centredLeft);
            }
        }

        g.setColour (juce::Colours::black.withAlpha (0.35f));       // past the clip's end
        g.fillRect (juce::Rectangle<float>::leftTopRightBottom (end, (float) ruler.getY(), juce::jmax (end, (float) grid.getRight()), (float) lane.getBottom()));
        g.setColour (tint (t.line));
        g.fillRect (lane.getX(), lane.getY(), lane.getWidth(), 1);

        paintControllers (g);
        if (controller (0) < 0)
        {
            juce::Graphics::ScopedSaveState velocityClip (g);
            g.reduceClipRegion (bands[0]);
            for (const bool chosen : { false, true })
                for (auto& n : notes)
                {
                    if (n.chosen != chosen) continue;
                    const float faint = n.start >= clipLength ? 0.3f : 1.0f;
                    const auto stem = juce::Rectangle<float>::leftTopRightBottom (xOf (n.start), (float) bands[0].getBottom() - (float) n.velocity * (bands[0].getHeight() - 8), xOf (n.start) + 3, (float) bands[0].getBottom());
                    g.setColour ((n.chosen ? theme::on : colour).withMultipliedAlpha (faint));
                    g.fillRect (stem);
                    g.fillEllipse (juce::Rectangle<float> (8, 8).withCentre ({ stem.getCentreX(), stem.getY() }));
                }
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
                if (names.getToggleState() && box.getWidth() > 30) { g.setColour ((n.chosen ? theme::on : colour).contrasting()); g.setFont (juce::FontOptions (juce::jmin (13.0f, rowHeight * 0.8f), juce::Font::bold)); g.drawText (rollHarmony::pitchName (n.pitch, drums ? notation::Key{} : songKey), box.reduced (4, 0), juce::Justification::centredLeft); }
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

    g.setColour (tint (t.line));
    g.drawRect (getLocalBounds());
    g.setColour (tint (t.quiet));
    g.fillRoundedRectangle (keyWidth - 4.0f, grid.getCentreY() - 12.0f, 3, 24, 1.5f);
    g.fillRoundedRectangle (grid.getCentreX() - 18.0f, lane.getY() - 1.0f, 36, 3, 1.5f);
    const int i = drag != Drag::none && held >= 0 ? held : grid.contains (pointer) ? noteAt (pointer.toFloat()) : -1;
    if (juce::isPositiveAndBelow (i, (int) notes.size()))
    {
        const auto& n = notes[(size_t) i];
        const auto label = rollHarmony::pitchName (n.pitch, drums ? notation::Key{} : songKey)
            + "   " + position (n) + "   Length " + juce::String (n.length / unit, 2)
            + "   Vel " + juce::String (juce::roundToInt (127 * n.velocity));
        const auto bubble = juce::Rectangle<int> (pointer.x + 12, pointer.y < grid.getY() + 58 ? pointer.y + 28 : pointer.y - 55, 312, 28).constrainedWithin (grid);
        g.setColour (tint (t.text));
        g.fillRoundedRectangle (bubble.toFloat(), 5);
        g.setColour (tint (t.panel));
        g.setFont (juce::FontOptions (13.0f));
        g.drawText (label, bubble, juce::Justification::centred);
    }
    g.fillRect (keyArea.getRight() - 1, ruler.getY(), 1, lane.getBottom() - ruler.getY());
}
