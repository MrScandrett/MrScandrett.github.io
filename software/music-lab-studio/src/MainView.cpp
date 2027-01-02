#include "FlowWindow.h"
#include "MonumentRack.h"
#include "MechanicalSlider.h"
#include "RackHardware.h"
#include "StudioUpdates.h"
#include "RoutingPanel.h"
#include "TakeRange.h"
#include "MainView.h"
#include "LiveStage.h"
#include "ConsoleDeck.h"
#include "AutomationPanel.h"
#include "ChannelPanel.h"
#include "SongSettings.h"
#include "XTouch.h"

static constexpr int rowHeight = 92, headWidth = 330, stripHeight = 26, mixerHeight = 356, stripWidth = 112, consoleWidth = 142;
static constexpr int masterRow = Session::masterIndex;
static juce::Colour tint (juce::uint32 c)    { return juce::Colour (c); }

/** Where a moment of the song sits across the lanes, shared by the ruler and every row. */
struct MainView::Scale
{
    double beat, bar, total, start, perSecond;      // seconds, and pixels for one of them
    explicit Scale (const MainView& v)
    {
        auto& s = v.session;
        const auto* sig = s.song.project["sig"].getArray();
        beat = s.song.secondsPerBeat();
        bar = beat * (sig != nullptr && sig->size() == 2 ? (double) (*sig)[0] * 4 / juce::jmax (1.0, (double) (*sig)[1]) : 4.0);
        double end = juce::jmax (s.song.lengthSeconds(), s.isPlaying() || s.isRecording() ? s.position() : 0.0);
        if (auto* markers = s.song.project["markers"].getArray())
            for (auto& marker : *markers) end = std::max (end, SongFile::number (marker, "b", 0) * beat);
        total = juce::jmax (8.0, std::ceil (end / bar + 1.5)) * bar;
        perSecond = juce::jmax (1, v.laneWidth) / total * v.zoom;
        start = juce::jlimit (0.0, total - total / v.zoom, v.viewStart);
    }
    float x (juce::Rectangle<int> lane, double seconds) const    { return (float) (lane.getX() + (seconds - start) * perSecond); }
    double at (int fromLaneLeft) const                           { return juce::jmax (0.0, start + fromLaneLeft / perSecond); }
};

static juce::String decibels (double gain)
{
    return gain < 0.001 ? juce::String ("-inf") : juce::String (juce::Decibels::gainToDecibels (gain), 1) + " dB";
}

static juce::Colour colourOf (const juce::var& track)
{
    auto c=juce::Colour::fromString ("ff" + track["color"].toString().trimCharactersAtStart ("#"));
    if(juce::String(theme::now().name)=="High Contrast") {
        const juce::uint32 palette[]={0xff78d0ff,0xffffbf57,0xff7ee0bd,0xffedabd7,0xffffed83,0xffb4bfff};
        return juce::Colour(palette[unsigned(track["id"].toString().hashCode())%6]);
    }
    return c;
}

/** Two bars, left and right: green, amber near the top, red where it would clip. */
static void drawMeter (juce::Graphics& g, juce::Rectangle<float> area, const Levels& levels, float offset = 0)
{
    const float half = (area.getWidth() - 1) / 2;
    for (const float db : { levels.left + offset, levels.right + offset })
    {
        const auto bar = area.removeFromLeft (half);
        area.removeFromLeft (1);
        g.setColour (juce::Colours::black.withAlpha (0.55f));
        g.fillRect (bar);
        const auto y = [&] (float level) { return bar.getBottom() - juce::jlimit (0.0f, 1.0f, (level + 60) / 63) * bar.getHeight(); };
        const auto part = [&] (float from, float to, juce::Colour c)
        {
            if (db > from) { g.setColour (c); g.fillRect (juce::Rectangle<float>::leftTopRightBottom (bar.getX(), y (juce::jmin (db, to)), bar.getRight(), y (from))); }
        };
        part (-60, -9, theme::green);
        part (-9, 0, theme::on);
        part (0, 3, theme::red);
    }
}

/** A channel's volume and pan, the same in a track's header, in the mixer and on the console. masterRow is the master. */
struct MainView::Controls
{
    Controls (MainView& v, int i, bool vertical) : owner (v), index (i)
    {
        fader.setSliderStyle (vertical ? juce::Slider::LinearVertical : juce::Slider::LinearHorizontal);
        fader.setRange (0, 1.2, 0);
        fader.unit=MechanicalSlider::gainDb; pan.unit=MechanicalSlider::panPercent;
        fader.unity = 1.;
        fader.setSkewFactorFromMidPoint (0.35);
        fader.setDoubleClickReturnValue (true, 1.0);
        fader.textFromValueFunction = [] (double g) { return decibels (g); };
        fader.onValueChange = [this] { if (write(fader)) { if(!fader.isMouseButtonDown()) owner.session.releaseLane(index,target(fader)); return; } if (index < 0) owner.session.setMasterVolume (fader.getValue()); else owner.session.setVolume (index, fader.getValue()); owner.refreshControls(); };
        pan.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
        pan.setRange (-1, 1, 0);
        pan.setDoubleClickReturnValue (true, 0.0);
        pan.textFromValueFunction = [] (double p) { const int n = juce::roundToInt (std::abs (p) * 100); return n == 0 ? juce::String ("Centre") : (p < 0 ? "Left " : "Right ") + juce::String (n); };
        pan.onValueChange = [this] { if (write(pan)) { if(!pan.isMouseButtonDown()) owner.session.releaseLane(index,target(pan)); return; } owner.session.setPan (index, pan.getValue()); owner.refreshControls(); };
        pan.setTooltip ("Pan: left or right. Shift-drag for precision. Double-click for centre.");
        fader.setTooltip ("Volume. Shift-drag for precision. Double-click for 0 dB.");

        for (auto* s : { &fader, &pan })
        {
            s->setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
            s->setPopupDisplayEnabled (true, false, &owner);
            s->setScrollWheelEnabled (false);           // so scrolling the page can't change the mix
            s->setWantsKeyboardFocus (true); s->setMouseClickGrabsKeyboardFocus(false);
            s->setTitle(s==&pan?"Pan":"Volume");
            s->setTooltip(s->getTooltip()+" Right-click or press Return for exact values.");
            s->onDragStart = [this,s] { if (!write(*s)) owner.session.checkpoint(); };
            s->onDragEnd = [this,s] {
                owner.session.releaseLane(index,target(*s));
                owner.refreshButtons();
            };
        }
        refresh();
    }

    Session::Lane target (juce::Slider& slider) const
    {
        return {{},&slider==&pan ? "pan" : "volume",{}};
    }
    bool write (juce::Slider& slider)
    {
        auto& session=owner.session;
        if (index<0 || !session.isPlaying() || session.isRecording()) return false;
        const auto lane=target(slider);
        if (session.armed(index,lane))
        {
            session.ride(session.position()/session.song.secondsPerBeat(),slider.getValue());
            return true;
        }
        return session.lanePoints(index,lane).size()>0;
    }
    void motor (double beat)
    {
        if (index<0) return;
        for (auto* slider : {&fader,&pan})
        {
            const auto lane=target(*slider);
            if (!slider->isMouseButtonDown() && (owner.session.lanePoints(index,lane).size() || owner.session.armed(index,lane)))
                slider->setValue(owner.session.laneValue(index,lane,beat),juce::dontSendNotification);
        }
    }

    void refresh()
    {
        const auto name = index < 0 ? juce::String ("Master") : owner.session.tracks[index]->json["name"].toString();
        fader.setTitle (name + " volume");
        pan.setTitle (name + " pan");
        fader.setValue (index < 0 ? owner.session.masterVolume() : SongFile::number (owner.session.tracks[index]->json, "volume", 0.8), juce::dontSendNotification);
        if (index >= 0) pan.setValue (SongFile::number (owner.session.tracks[index]->json, "pan", 0), juce::dontSendNotification);
        for (auto* s : { &fader, &pan }) s->setEnabled (! owner.busy);
    }

    MainView& owner;
    const int index;
    MechanicalSlider fader, pan;
};

/** Arm, mute and solo, the same in both places too. */
struct MainView::Switches
{
    Switches (MainView& v, int i, juce::Component& parent) : owner (v), index (i)
    {
        arm.onClick = [this] { owner.selected = index; owner.session.setArmed (index, ! track()["armed"]); };
        mute.onClick = [this] { owner.session.setMute (index, ! (bool) track()["mute"]); };
        solo.onClick = [this] { owner.session.setSolo (index, ! (bool) track()["solo"]); };
        arm.setTooltip ("Arm: Record will record this track");
        arm.setComponentID ("track-arm");
        arm.setColour (juce::TextButton::buttonOnColourId, theme::red.darker (0.15f));
        arm.setColour (juce::TextButton::textColourOnId, juce::Colours::white);
        mute.setTooltip ("Mute this track");
        solo.setTooltip ("Hear only this track");
        for (auto* b : { &arm, &mute, &solo }) { parent.addAndMakeVisible (b); b->setWantsKeyboardFocus (true); b->setMouseClickGrabsKeyboardFocus(false); }
    }
    juce::var track() const    { return owner.session.tracks[index]->json; }
    void refresh()
    {
        arm.setColour (juce::TextButton::textColourOffId, theme::red.interpolatedWith (tint (theme::now().text), 0.25f));
        auto trackName=track()["name"].toString();
        arm.setTitle("Arm "+trackName); mute.setTitle("Mute "+trackName); solo.setTitle("Solo "+trackName);
        arm.setToggleState (track()["armed"], juce::dontSendNotification);
        mute.setToggleState (track()["mute"], juce::dontSendNotification);
        solo.setToggleState (track()["solo"], juce::dontSendNotification);
        for (auto* b : { &arm, &mute, &solo }) b->setEnabled (! owner.busy && ! owner.session.isRecording());
    }
    void setBounds (juce::Rectangle<int> r, int width)
    {
        for (auto* b : { &arm, &mute, &solo }) { b->setBounds (r.removeFromLeft (width)); r.removeFromLeft (4); }
    }
    MainView& owner;
    const int index;
    juce::TextButton arm, mute { "M" }, solo { "S" };
};

struct MainView::Row : juce::Component
{
    Row (MainView& o, int i) : owner (o), index (i), controls (o, i, false), switches (o, i, *this)
    {
        for (auto* b : { &soundButton, &removeButton, &fxButton }) { addAndMakeVisible (b); b->setWantsKeyboardFocus (true); b->setMouseClickGrabsKeyboardFocus(false); }
        addAndMakeVisible (controls.fader);
        addAndMakeVisible (controls.pan);
        addAndMakeVisible (name);
        name.setEditable (false, true);
        name.setFont (juce::FontOptions (15.0f, juce::Font::bold));
        name.setColour (juce::Label::textColourId, juce::Colour (0xff141414));
        name.setColour (juce::Label::textWhenEditingColourId, juce::Colour (0xff141414));
        name.setColour (juce::Label::backgroundWhenEditingColourId, juce::Colours::white);
        name.setTooltip ("Drag up or down to reorder. Double-click to rename. Right-click for more.");
        name.addMouseListener (this, false);
        name.onTextChange = [this] { owner.session.renameTrack (index, name.getText()); owner.grabKeyboardFocus(); };

        soundButton.onClick = [this]
        {
            owner.select (index);
            if (track().ableton=="Studio/Monument 55" && !juce::ModifierKeys::getCurrentModifiers().isAltDown()) monumentUI::open(owner.session,index,owner);
            else if (track().plugin != nullptr && track().ableton.isEmpty()) owner.session.showPlugin (index);
            else owner.choosePlugin (index, false, soundButton);
        };
        removeButton.onClick = [this] { owner.session.removePlugin (index); };
        removeButton.setTooltip ("Take this sound off the track");
        removeButton.setTitle ("Remove sound");
        fxButton.onClick = [this] { owner.select (index); owner.showInserts (index, fxButton); };
        fxButton.setTooltip ("This track's effect plugins");
        refresh();
    }

    Session::Track& track() const    { return *owner.session.tracks[index]; }

    void refresh()
    {
        auto& t = track();
        const bool has = t.plugin != nullptr;
        controls.fader.setTitle(t.json["name"].toString()+" volume");
        controls.pan.setTitle(t.json["name"].toString()+" pan");
        if (! name.isBeingEdited()) name.setText (t.json["name"].toString(), juce::dontSendNotification);
        setTitle ("Track " + juce::String (index + 1) + ", " + t.json["name"].toString());
        soundButton.setButtonText (! has ? juce::String ("Choose a sound") : t.ableton.isNotEmpty() ? juce::File::createFileWithoutCheckingPath (t.ableton).getFileNameWithoutExtension() : t.plugin->getName());
        soundButton.setTooltip (t.ableton=="Studio/Monument 55" ? "Open rack. Option-click to choose another sound." : ! has ? "Pick an Ableton sound or a plugin" : t.ableton.isNotEmpty() ? "Choose a different sound" : "Open the plugin's window");
        soundButton.setVisible (t.isInstrument());
        removeButton.setVisible (has);
        const int effects = owner.session.slots (index).size();
        fxButton.setButtonText (effects == 0 ? (t.isInstrument() ? juce::String ("FX") : juce::String ("Add plugin")) : (t.isInstrument() ? "FX " : "Plugins: ") + juce::String (effects));
        for (auto* b : { &soundButton, &removeButton, &fxButton }) b->setEnabled (! owner.busy && ! owner.session.isRecording());
        switches.refresh();
        controls.refresh();
        resized();
        repaint();
    }

    void resized() override
    {
        name.setBounds (36, 0, headWidth - 178, stripHeight);
        auto r = juce::Rectangle<int> (0, stripHeight, headWidth - 18, rowHeight - stripHeight).reduced (10, 6);
        auto top = r.removeFromTop (27);
        switches.setBounds (top.removeFromLeft (96), 27);
        if (track().isInstrument())
        {
            fxButton.setBounds (top.removeFromRight (46)); top.removeFromRight (4);
            if (removeButton.isVisible()) { removeButton.setBounds (top.removeFromRight (24)); top.removeFromRight (4); }
            soundButton.setBounds (top);
        }
        else fxButton.setBounds (top);
        r.removeFromTop (4);
        controls.pan.setBounds (r.removeFromRight (28));
        r.removeFromRight (58);         // the volume in dB
        controls.fader.setBounds (r);
    }

    juce::Rectangle<int> lane() const        { return getLocalBounds().withTrimmedLeft (headWidth); }
    juce::Rectangle<int> meterArea() const   { return { headWidth - 17, stripHeight + 4, 11, rowHeight - stripHeight - 9 }; }

    /** Where a clip is drawn, following the mouse while it is being dragged. */
    juce::Rectangle<float> boxOf (double start, double length, const Scale& scale) const
    {
        const float x = scale.x (lane(), start * scale.beat);
        return juce::Rectangle<float>::leftTopRightBottom (x, 4.0f, juce::jmax (x + 3, scale.x (lane(), (start + length) * scale.beat)), (float) getHeight() - 5);
    }

    juce::var clipAt (juce::Point<int> p) const
    {
        const Scale scale (owner);
        auto* clips = track().json["clips"].getArray();
        if (clips == nullptr || p.x < headWidth) return {};
        for (const bool muted : { false, true })        // the take you hear is on top
            for (int i = clips->size(); --i >= 0;)
                if (const auto c = clips->getReference (i); (bool) c["muted"] == muted && boxOf (SongFile::number (c, "start", 0), owner.session.clipLength (c), scale).contains (p.toFloat())) return c;
        return {};
    }

    /** The clips a dragged box touches. */
    juce::StringArray clipsIn (double from, double to) const
    {
        juce::StringArray ids;
        for (auto& c : *track().json["clips"].getArray())
            if (const double start = SongFile::number (c, "start", 0); start < to - 1.0e-6 && start + owner.session.clipLength (c) > from + 1.0e-6) ids.add (c["id"].toString());
        return ids;
    }

    /** -1 for the left edge, 1 for the right, 0 for the middle. */
    int edgeAt (const juce::var& c, int x) const
    {
        const auto box = boxOf (SongFile::number (c, "start", 0), owner.session.clipLength (c), Scale (owner));
        const float grip = juce::jmin (8.0f, box.getWidth() / 4);
        return x < box.getX() + grip ? -1 : x > box.getRight() - grip ? 1 : 0;
    }

    void mouseMove (const juce::MouseEvent& e) override
    {
        const auto c = e.eventComponent == this ? clipAt (e.getPosition()) : juce::var();
        setMouseCursor (! c.isObject() ? juce::MouseCursor::NormalCursor : edgeAt (c, e.x) != 0 ? juce::MouseCursor::LeftRightResizeCursor : juce::MouseCursor::DraggingHandCursor);
    }

    void mouseDown (const juce::MouseEvent& event) override
    {
        const auto e = event.getEventRelativeTo (this);
        if (! name.isBeingEdited()) owner.grabKeyboardFocus();
        owner.select (index);
        if (owner.busy || owner.session.isRecording()) return;

        if (e.x < headWidth)
        {
            if (e.mods.isPopupMenu()) owner.showTrackMenu (index);
            else carrying = ! name.isBeingEdited();
            return;
        }

        const auto c = clipAt (e.getPosition());
        const auto hit = c.isObject() ? c["id"].toString() : juce::String();
        if (hit.isNotEmpty() && e.mods.isShiftDown() && ! e.mods.isPopupMenu())
        {
            if (owner.chosenClip.isNotEmpty()) owner.selection.addIfNotAlreadyThere (owner.chosenClip);
            if (owner.selection.contains (hit)) owner.selection.removeString (hit);
            else owner.selection.add (hit);
            owner.chosenClip = owner.selection.isEmpty() ? juce::String() : owner.selection[owner.selection.size() - 1];
            owner.refreshButtons();
            owner.repaint();
            return;
        }
        if (! owner.selection.contains (hit)) owner.selection.clear();
        owner.chosenClip = hit;
        owner.refreshButtons();
        repaint();
        const Scale scale (owner);
        const double beat = scale.at (e.x - headWidth) / scale.beat;
        if (! c.isObject())
        {
            const bool inside = owner.range.on() && owner.range.track == index && beat >= owner.range.start() && beat <= owner.range.end();
            if (! (inside && e.mods.isPopupMenu())) owner.range = {};
            if (e.mods.isPopupMenu()) { owner.showTimelineMenu (index, beat); return; }
            const double at = owner.snap (beat, e.mods);
            owner.session.setPosition (at * scale.beat);
            owner.range = { index, at, at };
            choosing = true;
            owner.repaint();
            return;
        }
        owner.range = {};
        if (e.mods.isPopupMenu()) { owner.showClipMenu(); return; }

        auto& d = owner.drag;
        d.id = owner.chosenClip;
        d.track = d.toTrack = index;
        d.edge = owner.selection.size() > 1 ? 0 : edgeAt (c, e.x);
        d.start = d.wasStart = SongFile::number (c, "start", 0);
        d.length = d.wasLength = owner.session.clipLength (c);
        d.limits = owner.session.clipLimits (index, d.id);
        d.moved = false;
    }

    void mouseDrag (const juce::MouseEvent& event) override
    {
        auto& d = owner.drag;
        const auto e = event.getEventRelativeTo (this);
        if (carrying)
        {
            if (owner.dropSlot < 0 && std::abs (e.getDistanceFromDragStartY()) < 8) return;
            const auto at = event.getEventRelativeTo (&owner.view).getPosition();
            owner.view.autoScroll (owner.view.getWidth() / 2, at.y, 30, 10);
            owner.dropSlot = juce::jlimit (0, owner.rows.size(), juce::roundToInt ((getY() + e.y) / (double) rowHeight));
            for (auto* r : owner.rows) r->repaint();
            return;
        }
        if (choosing)
        {
            const Scale scale (owner);
            owner.range.to = owner.snap (scale.at (e.x - headWidth) / scale.beat, e.mods);
            if (owner.range.on()) owner.session.setPosition (owner.range.start() * scale.beat);
            const auto inside = owner.range.on() ? clipsIn (owner.range.start(), owner.range.end()) : juce::StringArray();
            owner.selection = inside.size() > 1 ? inside : juce::StringArray();
            owner.chosenClip = inside.isEmpty() ? juce::String() : inside[inside.size() - 1];
            owner.repaint();
            return;
        }
        if (d.id.isEmpty() || (! d.moved && e.getDistanceFromDragStart() < 4)) return;
        d.moved = true;

        const Scale scale (owner);
        const double by = e.getDistanceFromDragStartX() / scale.perSecond / scale.beat, end = d.wasStart + d.wasLength;
        if (d.edge < 0)      { d.start = juce::jlimit (d.limits.getStart(), end - 0.0625, owner.snap (d.wasStart + by, e.mods)); d.length = end - d.start; }
        else if (d.edge > 0) d.length = juce::jlimit (0.0625, d.limits.getEnd() - d.start, owner.snap (end + by, e.mods) - d.start);
        else
        {
            d.start = juce::jmax (0.0, owner.snap (d.wasStart + by, e.mods));
            const int over = juce::jlimit (0, owner.rows.size() - 1, (getY() + e.y) / rowHeight);
            if (owner.selection.size() > 1)
            {
                double first = d.wasStart;
                for (auto& id : owner.selection) first = std::min (first, SongFile::number (owner.session.clip (index, id), "start", first));
                d.start = std::max (d.start, d.wasStart - first);
            }
            else if (owner.session.tracks[over]->isInstrument() == track().isInstrument()) d.toTrack = over;
        }
        for (auto* r : owner.rows) r->repaint();
    }

    void mouseUp (const juce::MouseEvent&) override
    {
        if (std::exchange (carrying, false))
        {
            const int slot = std::exchange (owner.dropSlot, -1);
            for (auto* r : owner.rows) r->repaint();
            if (slot >= 0) owner.moveTrack (index, slot > index ? slot - 1 : slot);
            return;
        }
        if (std::exchange (choosing, false))
        {
            owner.refreshButtons();
            if (owner.range.on() && owner.chosenClip.isNotEmpty())
            {
                const int count = juce::jmax (1, owner.selection.size());
                owner.say (juce::String (count) + (count == 1 ? " clip" : " clips") + " chosen. Right-click an empty spot in the box to loop it.");
            }
            else if (owner.range.on()) owner.say ("Right-click the chosen part to add a clip or loop it.");
            else owner.range = {};
            return;
        }
        const auto d = std::exchange (owner.drag, {});
        if (d.id.isEmpty() || ! d.moved) return;
        if (owner.selection.size() > 1) owner.session.batch (index, owner.selection, Session::Batch::move, d.start - d.wasStart);
        else if (d.edge != 0) owner.session.trimClip (d.track, d.id, d.start, d.start + d.length);
        else if (owner.session.moveClip (d.track, d.id, d.toTrack, d.start)) owner.select (d.toTrack);
    }

    void mouseDoubleClick (const juce::MouseEvent& e) override
    {
        if (e.eventComponent != this) return;
        if (e.x < headWidth) { if (e.y < stripHeight) name.showEditor(); }
        else if (const auto c = clipAt (e.getPosition()); c["notes"].isArray()) owner.showNotes (true);
        else if (! c.isObject() && track().isInstrument() && ! owner.busy && ! owner.session.isRecording())
        {
            const Scale scale (owner);
            choosing = false;
            owner.newNotesClip (index, std::floor (scale.at (e.x - headWidth) / scale.bar) * scale.bar / scale.beat, scale.bar / scale.beat);
        }
    }

    void mouseWheelMove (const juce::MouseEvent& e, const juce::MouseWheelDetails& w) override
    {
        if (e.x >= headWidth && e.mods.isCommandDown())                        owner.zoomBy (std::exp (w.deltaY * 2.0), e.x - headWidth);
        else if (e.x >= headWidth && std::abs (w.deltaX) > std::abs (w.deltaY)) { owner.scrollTo (owner.viewStart - w.deltaX * 600 / Scale (owner).perSecond); owner.following = owner.sees (owner.clock.shown()); }
        else Component::mouseWheelMove (e, w);
    }
    void mouseMagnify (const juce::MouseEvent& e, float by) override            { if (e.x >= headWidth) owner.zoomBy (by, e.x - headWidth); }

    void paintClip (juce::Graphics& g, const juce::var& c, double start, double length, double wasStart, juce::Colour colour, const Scale& scale)
    {
        const auto box = boxOf (start, length, scale);
        const auto seen = box.getIntersection (lane().toFloat().expanded (4, 0));
        if (seen.isEmpty()) return;
        const bool muted = c["muted"], chosen = c["id"].toString() == owner.chosenClip || (owner.selected == index && owner.selection.contains (c["id"].toString()));
        const auto ink = muted ? tint (theme::now().quiet) : colour.brighter (0.9f);

        g.setColour (colour.withAlpha (muted ? 0.15f : 0.42f));
        g.fillRoundedRectangle (box, 3.0f);
        juce::Graphics::ScopedSaveState clipped (g);
        g.reduceClipRegion (box.toNearestInt());
        g.setColour (ink.withAlpha (muted ? 0.5f : 0.95f));

        if (c["type"] == "audio")
        {
            const auto file = owner.session.song.audioFile (c["bufferId"].toString());
            if (auto* wave = owner.waveform (file))
            {
                // Only the part on screen is drawn, so a long recording stays quick when zoomed in.
                const double left = scale.start + (seen.getX() - (float) lane().getX()) / scale.perSecond, right = left + seen.getWidth() / scale.perSecond;
                const double inside = SongFile::number (c, "offset", 0) - (owner.drag.id == c["id"].toString() && owner.drag.edge == 0 ? start : wasStart) * scale.beat;
                wave->drawChannels (g, seen.toNearestInt().withTrimmedTop (14).reduced (0, 1),
                                    { tracktion::TimePosition::fromSeconds (juce::jmax (0.0, left + inside)), tracktion::TimePosition::fromSeconds (juce::jmax (0.001, right + inside)) }, (float) SongFile::number (c, "gain", 1));
            }
        }
        else if (auto* list = c["notes"].getArray())
        {
            const double from = owner.drag.id == c["id"].toString() && owner.drag.edge == 0 ? start : wasStart;
            int low = 127, high = 0;
            for (auto& n : *list) { low = juce::jmin (low, (int) n["pitch"]); high = juce::jmax (high, (int) n["pitch"]); }
            const float step = juce::jmin (6.0f, (box.getHeight() - 22) / (float) juce::jmax (1, high - low + 1));
            for (auto& n : *list)
                g.fillRect (scale.x (lane(), (from + SongFile::number (n, "start", 0)) * scale.beat), box.getBottom() - 5 - (float) ((int) n["pitch"] - low + 1) * step,
                            juce::jmax (2.0f, (float) (SongFile::number (n, "duration", 0.25) * scale.beat * scale.perSecond) - 1), juce::jmax (2.0f, step - 1));
        }

        if (c["type"] == "audio")
        {
            g.setColour (theme::on.withAlpha (0.9f));
            for (bool left : { true, false })
            {
                const float w = std::min (box.getWidth() / 2, (float) (SongFile::number (c, left ? "fadeIn" : "fadeOut", 0) * scale.perSecond));
                const float x = left ? box.getX() : box.getRight();
                if (w > 0) g.drawLine (x, box.getBottom() - 2, x + (left ? w : -w), box.getY() + 14, 1.5f);
            }
        }
        g.setColour (tint (theme::now().text).withAlpha (muted ? 0.6f : 1.0f));
        g.setFont (juce::FontOptions (11.0f));
        g.drawText (c["name"].toString() + (muted ? " (muted)" : ""), box.withX (juce::jmax (box.getX(), (float) headWidth)).withRight (box.getRight()).reduced (5, 0).withHeight (14), juce::Justification::centredLeft, true);
        g.setColour (chosen ? theme::on : muted ? colour.withAlpha (0.4f) : colour.brighter (0.3f));
        g.drawRoundedRectangle (box.reduced (chosen ? 1.0f : 0.5f), 3.0f, chosen ? 2.0f : 1.0f);
    }

    /** The take as it is being played: the wave straight from the recorder, or the notes, up to the playhead. */
    void paintLive (juce::Graphics& g, const Scale& scale)
    {
        const auto& live = track().live;
        const double now = juce::jmax (owner.session.position(), live.start + live.length());
        const auto box = juce::Rectangle<float>::leftTopRightBottom (scale.x (lane(), live.start), 4.0f, juce::jmax (scale.x (lane(), live.start) + 2, scale.x (lane(), now)), (float) getHeight() - 5);
        const auto seen = box.getIntersection (lane().toFloat());
        if (seen.isEmpty()) return;

        g.setColour (theme::red.withAlpha (0.26f));
        g.fillRoundedRectangle (box, 3.0f);
        g.setColour (tint (theme::now().text));
        if (live.wave != nullptr && live.length() > 0)
        {
            const float end = juce::jmin (seen.getRight(), scale.x (lane(), live.start + live.length()));
            const double left = scale.start + (seen.getX() - (float) lane().getX()) / scale.perSecond - live.start;
            if (const auto part = seen.withRight (end).toNearestInt().withTrimmedTop (14).reduced (0, 1); part.getWidth() > 0)
                live.wave->thumb->drawChannels (g, part, juce::jmax (0.0, left), juce::jmax (0.0, left) + part.getWidth() / scale.perSecond, 1.0f);
        }
        if (! live.notes.empty())
        {
            int low = 127, high = 0;
            for (auto& n : live.notes) { low = juce::jmin (low, n.pitch); high = juce::jmax (high, n.pitch); }
            const float step = juce::jmin (6.0f, (box.getHeight() - 22) / (float) juce::jmax (1, high - low + 1));
            for (auto& n : live.notes)
            {
                g.setColour (n.held ? theme::on : tint (theme::now().text).withAlpha (0.55f + 0.45f * n.velocity));
                const float x = scale.x (lane(), n.start), to = scale.x (lane(), n.held ? now : n.end);
                g.fillRect (x, box.getBottom() - 5 - (float) (n.pitch - low + 1) * step, juce::jmax (2.0f, to - x), juce::jmax (2.0f, step - 1));
            }
        }
        g.setColour (theme::red);
        g.drawRoundedRectangle (box.reduced (0.5f), 3.0f, 1.5f);
        g.setFont (juce::FontOptions (11.0f, juce::Font::bold));
        g.drawText ("Recording", box.withX (juce::jmax (box.getX(), (float) headWidth)).withRight (box.getRight()).reduced (5, 0).withHeight (14), juce::Justification::centredLeft, true);
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        const bool chosen = owner.selected == index;
        const auto colour = colourOf (track().json);
        const Scale scale (owner);

        g.fillAll (tint (chosen ? t.raised : t.panel));
        g.setColour (chosen ? colour.brighter (0.25f) : colour);
        g.fillRect (0, 0, headWidth, stripHeight);
        g.fillRect (0, 0, chosen ? 6 : 3, getHeight());
        g.setColour (juce::Colour (0xff141414));
        g.setFont (juce::FontOptions (13.0f));
        g.drawText(juce::String(index+1).paddedLeft('0',2),6,0,29,stripHeight,juce::Justification::centred);
        g.drawText (track().isInstrument() ? "Instrument" : track().input.chosen() ? track().input.name : "Audio", headWidth - 140, 0, 130, stripHeight, juce::Justification::centredRight, true);
        g.setColour (tint (t.text));
        g.setFont (juce::FontOptions (12.0f));
        g.drawText (decibels (controls.fader.getValue()), controls.fader.getRight() + 2, controls.fader.getY(), 54, controls.fader.getHeight(), juce::Justification::centredRight);
        drawMeter (g, meterArea().toFloat(), track().levels);

        {
            juce::Graphics::ScopedSaveState state (g);
            g.reduceClipRegion (lane());

            for (int bar = (int) (scale.start / scale.bar); scale.x (lane(), bar * scale.bar) < (float) getWidth(); ++bar)
            {
                const float x = scale.x (lane(), bar * scale.bar), w = (float) (scale.bar * scale.perSecond);
                g.setColour (tint (bar % 2 == 0 ? t.rowA : t.rowB));
                g.fillRect (x, 0.0f, w + 1, (float) getHeight());
                g.setColour (tint (t.beat).withAlpha (0.45f));
                if (w > 60) for (double at = scale.beat; at < scale.bar - 0.001; at += scale.beat)
                    g.fillRect (scale.x (lane(), bar * scale.bar + at), 0.0f, 1.0f, (float) getHeight());
                g.setColour (tint (t.bar).withAlpha (0.7f));
                g.fillRect (x, 0.0f, 1.0f, (float) getHeight());
            }

            const auto& d = owner.drag;
            const bool groupDrag = d.moved && d.track == index && owner.selection.size() > 1;
            if (auto* clips = track().json["clips"].getArray())
                for (const bool loud : { false, true })
                    for (auto& c : *clips)
                        if ((bool) c["muted"] != loud && ! (d.moved && c["id"].toString() == d.id))
                        {
                            double at = SongFile::number (c, "start", 0);
                            if (groupDrag && owner.selection.contains (c["id"].toString())) at += d.start - d.wasStart;
                            paintClip (g, c, at, owner.session.clipLength (c), at, colour, scale);
                        }
            if (d.moved && d.toTrack == index) paintClip (g, owner.session.clip (d.track, d.id), d.start, d.length, d.wasStart, colour, scale);
            if (track().live.on && owner.session.isRecording()) paintLive (g, scale);

            if (owner.range.on() && owner.range.track == index)
            {
                const auto part = juce::Rectangle<float>::leftTopRightBottom (scale.x (lane(), owner.range.start() * scale.beat), 0, scale.x (lane(), owner.range.end() * scale.beat), (float) getHeight() - 1);
                g.setColour (tint (t.accent).withAlpha (0.28f));
                g.fillRect (part);
                g.setColour (tint (t.accent));
                g.drawRect (part, 1.5f);
            }
        }
        g.setColour (tint (t.line));
        g.fillRect (0, getHeight() - 1, getWidth(), 1);
        g.fillRect (headWidth - 1, 0, 1, getHeight());
    }

    /** Where a track being dragged would land. */
    void paintOverChildren (juce::Graphics& g) override
    {
        if (owner.dropSlot < 0) return;
        if (carrying) { g.setColour (juce::Colours::black.withAlpha (0.35f)); g.fillAll(); }
        g.setColour (tint (theme::now().accent));
        if (owner.dropSlot == index) g.fillRect (0, 0, getWidth(), 3);
        if (owner.dropSlot == index + 1) g.fillRect (0, getHeight() - 3, getWidth(), 3);
    }

    MainView& owner;
    const int index;
    Controls controls;
    Switches switches;
    bool carrying = false;              // dragging the whole track by its head
    bool choosing = false;              // dragging out a range
    juce::Label name;
    juce::TextButton soundButton, removeButton { "x" }, fxButton;
};

/** One channel of the mixer: its effects from top to bottom, then where it goes, pan, fader and meter. masterRow is the master.
    On the console it is taller, with its input, trim and EQ above the effects. */
struct MainView::Strip : juce::Component
{
    Strip (MainView& o, int i) : owner (o), index (i), controls (o, i, true)
    {
        addAndMakeVisible (controls.fader);
        addChildComponent (automation);
        automation.setTitle ("Automation lanes");
        automation.setTooltip ("Edit automation or arm a parameter for the next playback pass.");
        automation.onClick = [this] {
            owner.select(index);
            AutomationPanel::open(owner.session,index,owner);
        };
        addChildComponent (rackAccess);
        rackAccess.onClick = [this] {
            owner.select (index);
            owner.showRack (index);
        };
        addAndMakeVisible (slotView);
        slotView.setViewedComponent (&slotHolder, false);
        slotView.setScrollBarsShown (true, false);
        slotView.setScrollBarThickness (5);
        addChildComponent (top);
        top.setViewedComponent (&topHolder, false);
        top.setScrollBarsShown (true, false);
        top.setScrollBarThickness (5);
        top.moved = [this] (int y) { for (auto* s : owner.strips) s->top.setViewPosition (0, y); };     // the knobs stay in rows across the desk
        addAndMakeVisible (outButton);
        outButton.setWantsKeyboardFocus (true); outButton.setMouseClickGrabsKeyboardFocus(false);
        outButton.onClick = [this]
        {
            owner.select (index);
            if (isMaster()) owner.printChannel (index);
            else owner.outputMenu (index).showMenuAsync (juce::PopupMenu::Options().withTargetComponent (outButton));
        };
        if (! isMaster())
        {
            switches = std::make_unique<Switches> (o, i, *this);
            addAndMakeVisible (controls.pan);
            panel = std::make_unique<ChannelPanel> (o.session, i);
            panel->onChange = [this] { owner.refreshButtons(); };
            panel->onChoir = [this] { owner.showChoir (index); };
            panel->onVu = [this] (const juce::String& id) { owner.showVu (index, id); };
            topHolder.addAndMakeVisible (*panel);
            topHolder.addAndMakeVisible (inButton);
            inButton.setWantsKeyboardFocus (true); inButton.setMouseClickGrabsKeyboardFocus(false);
            inButton.onClick = [this]
            {
                owner.select (index);
                if (track().isInstrument()) owner.choosePlugin (index, false, inButton);
                else owner.showInputMenu (index, inButton);
            };
        }
        setupDesk();
        refresh();
    }

    MechanicalSlider aux[2];
    juce::TextButton previous { "<" }, next { ">" };
    juce::Label range, masterTitle;
    juce::Rectangle<int> sendRow;
    bool riding[2] {};
    int bankSize() const { return juce::jmax (1,owner.mixerView.getWidth()/consoleWidth); }
    int bankFirst() const
    {
        return juce::jmin (juce::jmax(0,owner.strips.size()-bankSize()),
                           (owner.mixerView.getViewPositionX()+consoleWidth/2)/consoleWidth);
    }
    void updateBank()
    {
        if (!isMaster() || !owner.consoleOpen) return;
        const int first = bankFirst(), count = owner.strips.size();
        const auto text = count ? juce::String(first+1) + "-" + juce::String(juce::jmin(count,first+bankSize())) : juce::String("-");
        if (range.getText()!=text) range.setText(text,juce::dontSendNotification);
        previous.setEnabled(owner.mixerView.getViewPositionX()>0);
        next.setEnabled(first+bankSize()<count);
    }
    void page (int direction)
    {
        const int start = juce::jlimit (0,juce::jmax(0,owner.strips.size()-bankSize()),bankFirst()+direction*bankSize());
        owner.mixerView.setViewPosition (start*consoleWidth,0);
        updateBank();
    }
    void setupDesk()
    {
        if (isMaster())
        {
            addChildComponent(previous);
            addChildComponent(next);
            addChildComponent(range);
            addChildComponent(masterTitle);
            masterTitle.setText("MASTER   /   L R",juce::dontSendNotification);
            masterTitle.setFont(juce::FontOptions(13.f,juce::Font::bold));
            masterTitle.setJustificationType(juce::Justification::centred);
            range.setJustificationType(juce::Justification::centred);
            range.setTitle("Visible channels");
            previous.setTitle("Previous channel bank");
            next.setTitle("Next channel bank");
            previous.setTooltip("Show the previous group of channels.");
            next.setTooltip("Show the next group of channels.");
            previous.onClick=[this] { page(-1); };
            next.onClick=[this] { page(1); };
            return;
        }
        for (int b : {0,1})
        {
            auto& knob=aux[b];
            addChildComponent(knob);
            knob.setSliderStyle(juce::Slider::RotaryHorizontalVerticalDrag);
            knob.setRange(0,100,.1);
            knob.setTextBoxStyle(juce::Slider::NoTextBox,false,0,0);
            knob.setTextValueSuffix("%");
            knob.setPopupDisplayEnabled(true,false,&owner);
            knob.setDoubleClickReturnValue(true,0);
            knob.setScrollWheelEnabled(false);
            knob.getProperties().set("fromLeft",true);
            knob.onDragStart=[this,b] { owner.session.checkpoint(); riding[b]=true; };
            knob.onDragEnd=[this,b] { riding[b]=false; };
            knob.onValueChange=[this,b] {
                if (owner.busy || owner.session.isRecording()) return;
                auto route=owner.session.mixRoute(index);
                route.send[b]=aux[b].getValue()/100.;
                repaint(sendRow);
                owner.session.setMixRoute(index,route,!riding[b]);
            };
        }
    }
    void syncSends()
    {
        if (isMaster() || !owner.consoleOpen) return;
        const auto route=owner.session.mixRoute(index);
        for (int b : {0,1})
        {
            auto& knob=aux[b];
            const auto title=track().json["name"].toString() + (b ? " send B" : " send A");
            knob.setTitle(title);
            knob.setTooltip(title+" to "+route.type[b]+". Double-click to turn off.");
            knob.setEnabled(!owner.busy && !owner.session.isRecording());
            if (!riding[b]) knob.setValue(route.send[b]*100,juce::dontSendNotification);
        }
        repaint(sendRow);
    }
    ~Strip() override { setLookAndFeel (nullptr); }
    juce::TextButton rackAccess, automation { "Auto" };
    void motor (double beat)
    {
        if (isMaster()) return;
        const bool armed=owner.session.armedRow()==index;
        const char* names[] {"","Read","Touch","Latch","Write"};
        const bool reading = owner.consoleOpen && (owner.session.lanePoints(index,controls.target(controls.fader)).size()
                                  || owner.session.lanePoints(index,controls.target(controls.pan)).size());
        automation.setButtonText (armed ? names[int(owner.session.pass.mode)] : reading ? "Read" : "Auto");
        const bool writing=armed && owner.session.pass.active();
        const int state=writing?3:armed?2:reading?1:0;
        if(state!=lampState){
            lampState=state;
            automation.setToggleState(state!=0,juce::dontSendNotification);
            automation.setColour(juce::TextButton::buttonOnColourId,juce::Colour(writing?0xffff7568:armed?0xffffbb51:0xff79dfc1));
            automation.setColour(juce::TextButton::textColourOnId,juce::Colour(0xff122025));
            automation.setTooltip(writing?"Writing automation now":armed?"Armed for automation":reading?"Reading automation":"Choose a lane and automation mode");
        }
        controls.motor(beat);
        repaint(0,controls.fader.getY()-22,getWidth(),22);
    }
    int lampState=-1;
    bool hardware = false;
    bool isMaster() const            { return index == masterRow; }
    Session::Track& track() const    { return owner.session.at (index); }

    void refresh()
    {
        controls.refresh();
        const auto name = track().json["name"].toString();
        const bool may = ! owner.busy && ! owner.session.isRecording();
        setTitle (name + " channel");
        if (! isMaster())
        {
            syncSends();
            switches->refresh();
            panel->refresh (may);
            const int to = owner.session.output (index);
            outButton.setButtonText ("Out: " + owner.session.at (to).json["name"].toString());
            outButton.setTooltip ("Sends, shared effects, sidechain compression, groups, output and printing.");
            outButton.setToggleState (to != masterRow, juce::dontSendNotification);
            auto& t = track();
            inButton.setButtonText (t.isInstrument() ? (t.plugin == nullptr ? juce::String ("Choose a sound") : t.ableton.isNotEmpty() ? juce::File::createFileWithoutCheckingPath (t.ableton).getFileNameWithoutExtension() : t.plugin->getName())
                                                     : t.input.chosen() ? t.input.name : juce::String ("Input"));
            inButton.setTooltip (t.isInstrument() ? "This channel's sound" : "What this channel records: a socket on your interface, or another channel");
            inButton.setTitle (name + (t.isInstrument() ? " sound" : " input"));
            inButton.setEnabled (may);
        }
        else
        {
            outButton.setButtonText ("Print mix");
            outButton.setTooltip ("Print: write the whole mix, master effects and all, onto a new track");
        }
        outButton.setTitle (name + (isMaster() ? " print" : " output"));
        outButton.setEnabled (may);

        juce::StringArray chain;
        for (const auto& d : owner.session.devices (index))
            if (!d.sound) chain.add (d.name + (d.on ? "" : " (off)"));
        rackAccess.setTitle (name + " rack");
        rackAccess.setButtonText (chain.isEmpty() ? "Rack" : "Rack " + juce::String(chain.size()));
        rackAccess.setToggleState (!chain.isEmpty(), juce::dontSendNotification);
        rackAccess.setEnabled (may);
        automation.setEnabled (may);
        rackAccess.setTooltip (chain.isEmpty() ? "Open this channel's insert rack" : chain.joinIntoString (" → "));
        const auto slots = owner.session.slots (index);
        while (buttons.size() > slots.size() + 1) buttons.removeLast();
        while (buttons.size() < slots.size() + 1) { slotHolder.addAndMakeVisible (buttons.add (new VuButton())); buttons.getLast()->setWantsKeyboardFocus (false); }
        while (lights.size() > slots.size()) lights.removeLast();
        while (lights.size() < slots.size()) slotHolder.addAndMakeVisible (lights.add (new LevelLight()));
        for (int i = 0; i < slots.size(); ++i) lights[i]->onOpen = [this, id = slots[i].id] { owner.showVu (index, id); };

        for (int i = 0; i < buttons.size(); ++i)
        {
            auto* b = buttons[i];
            const bool add = i == slots.size();
            const auto slot = add ? Session::Slot() : slots[i];
            b->setButtonText (add ? juce::String ("+ Insert") : slot.name);
            b->setToggleState (! add && slot.on && slot.loaded, juce::dontSendNotification);
            b->setColour (juce::TextButton::buttonOnColourId, tint (theme::now().accent).withAlpha (0.45f));
            b->setColour (juce::TextButton::textColourOnId, tint (theme::now().text));
            b->setTooltip (add ? juce::String (isMaster() ? "Add an effect to the whole mix" : "Add an effect plugin") : ! slot.loaded ? slot.name + " isn't open on this Mac" : slot.name + (slot.on ? "" : " (off)") + ". Click for its window, on and off, order and remove. Right-click for its VU meters.");
            b->setEnabled (may);
            b->onVu = [this, id = slot.id] { owner.showVu (index, id); };
            b->onClick = [this, b, id = slot.id, add]
            {
                // select() refreshes this strip, which replaces this very function: everything needed after it is copied out first.
                auto& main = owner;
                auto* const button = b;
                const int row = index;
                const bool adding = add;
                const auto slotId = id;
                main.select (row);
                if (adding) main.choosePlugin (row, true, *button);
                else main.devices.reveal (slotId), main.slotMenu (row, slotId).showMenuAsync (juce::PopupMenu::Options().withTargetComponent (button));
            };
        }
        resized();
        repaint();
    }

    juce::Rectangle<int> analog;
    deskMeter::Needle movements[2];
    float vu[2] {-100,-100};
    double lastVu=0;
    void showLevels()
    {
        const auto stages = owner.session.stages (index);
        if (!analog.isEmpty() && !stages.isEmpty())
        {
            const auto now=juce::Time::getMillisecondCounterHiRes()*.001;
            const auto* probe=stages.getLast().in;
            const auto gain=float(juce::Decibels::gainToDecibels(owner.session.masterVolume()));
            for (int ch : {0,1}) vu[ch]=movements[ch].step(probe ? probe->level[ch]+gain : -100.f,now-lastVu);
            lastVu=now;
            repaint(analog);
        }
        if (panel != nullptr) panel->showLevels (stages);
        int i = 0;
        for (auto& s : stages) if (s.plugin && i < lights.size()) lights[i++]->show (s.in);
    }

    juce::Rectangle<int> meterArea() const    { return { getWidth() - (owner.consoleOpen ? 38 : 34), controls.fader.getY() + 6, owner.consoleOpen ? 22 : 16, controls.fader.getHeight() - 12 }; }

    void resized() override
    {
        const bool console = owner.consoleOpen;
        const bool focus = console && owner.deck->faders.getToggleState();
        if (hardware!=console)
        {
            hardware=console;
            controls.fader.getProperties().set ("masterCap",isMaster());
            setLookAndFeel (console ? &owner.deck->hardware : nullptr);
        }
        syncSends();
        rackAccess.setVisible(console);
        automation.setVisible(console && !isMaster());
        slotView.setVisible(!focus);
        auto r = getLocalBounds().reduced (6, 6);
        r.removeFromBottom (24);                 // name

        // On the console the channel's front end sits above the effects, and scrolls when the window is short.
        const bool withSends = console && !focus && !isMaster() && getHeight()>=310;
        const int sendHeight = withSends ? 46 : 0;
        for (auto& knob : aux) knob.setVisible(withSends);
        sendRow = {};
        analog={};
        if (isMaster())
        {
            previous.setVisible(console); next.setVisible(console);
            range.setVisible(console); masterTitle.setVisible(console);
            if (console)
            {
                masterTitle.setBounds(r.removeFromTop(23));
                auto banks=r.removeFromTop(30);
                previous.setBounds(banks.removeFromLeft(36));
                next.setBounds(banks.removeFromRight(36));
                range.setBounds(banks);
                r.removeFromTop(7);
                updateBank();
                if (!focus && r.getHeight()>=385) analog=r.removeFromTop(164);
            }
        }
        const bool front = console && !focus && ! isMaster() && getHeight() >= 410;
        top.setVisible (front);
        if (front)
        {
            constexpr int wanted = 28 + ChannelPanel::height;
            top.setBounds (r.removeFromTop (juce::jlimit (80, wanted, r.getHeight() - 330 - sendHeight)));
            const int width = top.getWidth() - (top.getHeight() < wanted ? 6 : 0);
            topHolder.setSize (width, wanted);
            inButton.setBounds (0, 0, width, 24);
            panel->setBounds (0, 28, width, ChannelPanel::height);
            r.removeFromTop (6);
        }

        slotView.setBounds (r.removeFromTop (focus ? 0 : console ? (isMaster() ? juce::jmax (48, r.getHeight() - 310) : juce::jlimit (49, 124, r.getHeight() - 270 - sendHeight)) : isMaster() ? 112 : 74));
        const int width = slotView.getWidth() - (buttons.size() * 25 > slotView.getHeight() + 3 ? 6 : 0);
        slotHolder.setSize (width, buttons.size() * 25);
        for (int i = 0; i < buttons.size(); ++i) { const int in = i < lights.size() ? 15 : 0; buttons[i]->setBounds (in, i * 25, width - in, 22); if (in > 0) lights[i]->setBounds (0, i * 25, 14, 22); }
        r.removeFromTop (4);
        auto routing = r.removeFromTop (24);
        if (console) rackAccess.setBounds (routing.removeFromRight (51).withTrimmedLeft(2));
        outButton.setBounds (routing);
        r.removeFromTop (4);
        if (! isMaster())
        {
            if (withSends)
            {
                sendRow = r.removeFromTop(sendHeight);
                for (int b : {0,1})
                    aux[b].setBounds(sendRow.getX()+b*sendRow.getWidth()/2+1,sendRow.getY()+4,36,36);
            }
            auto p = r.removeFromTop (console ? 42 : 34);
            if (console) automation.setBounds (p.removeFromLeft (60).reduced(0,7));
            controls.pan.setBounds (p);
            r.removeFromTop (4);
            switches->setBounds (r.removeFromTop (24), (r.getWidth() - 8) / 3);
        }
        r.removeFromTop (22);                    // dB
        controls.fader.setBounds (r.removeFromLeft (r.getWidth() - 34));
    }

    void mouseDown (const juce::MouseEvent& e) override
    {
        owner.select (index);
        owner.grabKeyboardFocus();
        if (e.mods.isPopupMenu()) owner.showTrackMenu (index);
    }
    void mouseDoubleClick (const juce::MouseEvent& e) override
    {
        if (e.y > getHeight() - 24 && ! isMaster()) owner.renameTrack (index);
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        const bool chosen = owner.selected == index;
        const auto base = tint (chosen ? t.raised : t.panel);
        g.fillAll (base);
        if (owner.consoleOpen)
        {
            g.setGradientFill (juce::ColourGradient(base.brighter(.09f),0,0,base.darker(.24f),float(getWidth()),0,false));
            g.fillRect (getLocalBounds());
            studioFinish::metal (g,getLocalBounds().toFloat());
            g.setColour (juce::Colours::black.withAlpha(.18f));
            g.fillRoundedRectangle (6,float(controls.fader.getY()-21),float(getWidth()-12),float(controls.fader.getHeight()+21),4);
            g.setColour (chosen ? theme::on : tint(t.line));
            g.fillRect (0,0,getWidth(),3);
            if (!sendRow.isEmpty())
            {
                g.setColour(juce::Colours::black.withAlpha(.18f));
                g.fillRoundedRectangle(sendRow.toFloat(),4);
                for (int b : {0,1})
                {
                    const int x=aux[b].getRight();
                    g.setColour(tint(t.text));
                    g.setFont(juce::FontOptions(12.f,juce::Font::bold));
                    g.drawText(b ? "B" : "A",x,sendRow.getY()+5,27,16,juce::Justification::centred);
                    g.setFont(juce::FontOptions(10.f));
                    g.drawText(juce::String(juce::roundToInt(aux[b].getValue()))+"%",x,sendRow.getY()+21,27,16,juce::Justification::centred);
                }
            }
        }
        const auto bottom = getLocalBounds().removeFromBottom (24);
        g.setColour (isMaster() ? tint (t.accent) : colourOf (track().json));
        g.fillRect (bottom);
        g.setColour (juce::Colour (0xff141414));
        g.setFont (juce::FontOptions (13.0f, juce::Font::bold));
        const auto prefix = owner.consoleOpen && !isMaster() ? juce::String(index+1).paddedLeft('0',2)+"   " : juce::String();
        if(owner.consoleOpen){
            studioFinish::panel(g,bottom.toFloat(),true);
            for(int x:{8,getWidth()-8})studioFinish::fastener(g,float(x),float(bottom.getCentreY()),4);
        }
        g.drawText (prefix + track().json["name"].toString(), bottom.reduced (owner.consoleOpen?15:6, 0), juce::Justification::centred, true);
        if (owner.consoleOpen)
        {
            const juce::Rectangle<float> display (float(getWidth()/2-36),float(controls.fader.getY()-21),72,19);
            g.setColour (juce::Colour (0xff11191b));
            g.fillRoundedRectangle (display,3);
            studioFinish::glass (g,display);
            g.setColour (juce::Colour (0xffceefe6));
        }
        else g.setColour (tint (t.text));
        g.setFont (juce::FontOptions (12.0f));
        g.drawText (decibels (controls.fader.getValue()), 0, controls.fader.getY() - 21, getWidth(), 20, juce::Justification::centred);

        auto& s = owner.session;
        if (const auto m = meterArea(); owner.consoleOpen && m.getHeight() > 120)        // the scale between fader and meter
        {
            g.setFont (juce::FontOptions (10.0f));
            for (const int db : { 0, -6, -12, -20, -30, -40, -50 })
            {
                const float y = (float) m.getBottom() - (float) (db + 60) / 60 * (float) m.getHeight();
                g.setColour (tint (t.quiet));
                g.drawText (juce::String (db), m.getX() - 22, juce::roundToInt (y) - 6, 18, 12, juce::Justification::centredRight);
                g.setColour (tint (t.line));
                g.fillRect ((float) m.getX() - 3, y, 3.0f, 1.0f);
            }
        }
        const auto& levels=isMaster() ? s.masterLevels : track().levels;
        if (!analog.isEmpty())
        {
            for (int ch : {0,1})
            {
                juce::Graphics::ScopedSaveState state(g);
                g.setOrigin(analog.getCentreX()-69,analog.getY()+ch*74);
                g.addTransform(juce::AffineTransform::scale(.74f));
                rackart::meter(g,0,0,vu[ch],true,ch==0);
            }
            g.setColour(tint(t.text));
            g.setFont(juce::FontOptions(10.f,juce::Font::bold));
            g.drawText("0 VU = -18 dBFS",analog.withTrimmedTop(147),juce::Justification::centred);
        }
        if (!owner.consoleOpen) drawMeter(g,meterArea().toFloat(),levels,isMaster() ? float(juce::Decibels::gainToDecibels(s.masterVolume())) : 0);
        else
        {
            auto area=meterArea();
            const int count=juce::jlimit(8,42,area.getHeight()/5);
            g.setColour(juce::Colour(0xff080e11));
            g.fillRoundedRectangle(area.toFloat().expanded(1),2);
            for (int ch : {0,1})
            {
                const auto& led=levels.led[ch];
                const int x=area.getX()+ch*12;
                for (int k=0;k<count;++k)
                {
                    const int y=area.getBottom()-(k+1)*area.getHeight()/count;
                    const int h=juce::jmax(1,area.getBottom()-k*area.getHeight()/count-y-1);
                    const float threshold=k==count-1 ? 0.f : -60.f+60.f*k/(count-1);
                    const auto colour=k==count-1 ? theme::red : threshold>=-9 ? theme::on : theme::green;
                    const bool active=led.bar>=threshold || (k==count-1 && led.clipped());
                    g.setColour(colour.withAlpha(active ? 1.f : .14f));
                    g.fillRect(x,y,10,h);
                    if (active && h>3) {g.setColour(juce::Colours::white.withAlpha(.28f));g.fillRect(x,y,10,1);}
                }
                if (led.marker>=-60 && led.marker<0)
                {
                    const int marker=juce::roundToInt((led.marker+60)*(count-1)/60);
                    g.setColour(juce::Colours::ivory);
                    g.fillRect(x,area.getBottom()-(juce::jmin(count-2,marker)+1)*area.getHeight()/count,10,2);
                }
            }
        }
        g.setColour (chosen && owner.consoleOpen ? theme::on : tint (chosen ? t.accent : t.line));
        g.drawRect (getLocalBounds(), chosen && owner.consoleOpen ? 2 : 1);
    }

    struct Front : juce::Viewport
    {
        std::function<void (int)> moved;
        void visibleAreaChanged (const juce::Rectangle<int>& r) override    { if (moved) moved (r.getY()); }
    };

    std::unique_ptr<ChannelPanel> panel;
    juce::TextButton inButton, outButton;
    juce::Component topHolder;
    Front top;
    MainView& owner;
    const int index;
    Controls controls;
    std::unique_ptr<Switches> switches;
    juce::Viewport slotView;
    juce::Component slotHolder;
    juce::OwnedArray<VuButton> buttons;
    juce::OwnedArray<LevelLight> lights;         // one beside each plugin
};

//==============================================================================
MainView::MainView (Session& s) : session (s)
{
    for (auto* b : { &newButton, &openButton, &saveButton, &exportButton, &undoButton, &redoButton, &mixerButton, &consoleButton, &rackButton, &notesButton, &scoreButton, &settingsButton, &splitButton, &copyButton, &deleteButton, &zoomOut, &zoomIn, &zoomFit, &midiButton, &audioButton, &startButton, &playButton, &recordButton, &clickButton, &loopButton })
    {
        addAndMakeVisible (b);
        b->setWantsKeyboardFocus (true); b->setMouseClickGrabsKeyboardFocus(false);
    }
    for (auto* b : { &addInstrument, &addAudio, &addBusButton }) { rowsHolder.addAndMakeVisible (b); b->setWantsKeyboardFocus (true); b->setMouseClickGrabsKeyboardFocus(false); }
    stripsHolder.addChildComponent (addChannel);
    addChannel.setWantsKeyboardFocus (true); addChannel.setMouseClickGrabsKeyboardFocus(false);
    for (auto* l : { &time, &message, &inputLabel }) addAndMakeVisible (l);

    time.setFont (juce::FontOptions (juce::Font::getDefaultMonospacedFontName(), 20.0f, juce::Font::bold));
    time.setJustificationType (juce::Justification::centred);
    const std::tuple<juce::Button*, const char*, const char*> pictured[] {
        { &newButton, "new", "New song" }, { &openButton, "open", "Open song (Command-O)" }, { &saveButton, "save", "Save song (Command-S)" },
        { &exportButton, "export", "Export WAV: the whole song as one sound file" },
        { &undoButton, "undo", "Undo (Command-Z)" }, { &redoButton, "redo", "Redo (Shift-Command-Z)" },
        { &startButton, "start", "Back to the start (Return)" }, { &playButton, "play", "Play (Space)" }, { &recordButton, "record", "Record (R)" },
        { &clickButton, "click", "Metronome on/off. Shift-click for sound, beats, level and count-in." }, { &loopButton, "loop", "" },
        { &midiButton, "midi", "" }, { &audioButton, "audio", "Audio settings: speakers, inputs and delay" },
        { &mixerButton, "mixer", "" }, { &consoleButton, "console", "" }, { &rackButton, "rack", "" }, { &notesButton, "notes", "" }, { &scoreButton, "score", "" }, { &splitButton, "split", "" }, { &copyButton, "duplicate", "" }, { &deleteButton, "delete", "" },
        { &zoomFit, "fit", "" } };
    for (auto& [button, icon, tip] : pictured) { icons::put (*button, icon); button->setTooltip (tip); button->setTitle(button->getButtonText().isNotEmpty()?button->getButtonText():juce::String(icon)); }
    icons::put (themeBox, "theme");
    icons::put (addChannel, "add");
    addAndMakeVisible (themeBox);
    themeBox.setTitle ("Theme");
    themeBox.setWantsKeyboardFocus (true); themeBox.setMouseClickGrabsKeyboardFocus(false);
    inputBox.setWantsKeyboardFocus (true); inputBox.setMouseClickGrabsKeyboardFocus(false);
    for (int i = 0; i < theme::all().size(); ++i) themeBox.addItem (theme::all().getReference (i).name, i + 1);
    themeBox.onChange = [this] { theme::use (themeBox.getText()); theme::remember(); applyTheme(); };
    message.setJustificationType (juce::Justification::topLeft);
    addAndMakeVisible (inputBox);
    inputBox.setTitle ("Record from");
    inputBox.setTextWhenNothingSelected ("Choose an input");
    inputBox.setTextWhenNoChoicesAvailable ("Turn on an input in Audio settings");
    addAndMakeVisible (view);
    view.setViewedComponent (&rowsHolder, false);
    view.setScrollBarsShown (true, false);

    deck = std::make_unique<ConsoleDeck> (*this);
    auto saved = juce::StringArray::fromTokens (deck->file().getSiblingFile ("workspace-sizes.txt").loadFileAsString(), " ", "");
    const char* names[] = { "Compose", "Perform", "Record view", "Mix", "Master" };
    const char* hints[] = { "Show notes for the selected MIDI clip or arrange tracks", "Large console faders and meters", "Focus on the timeline and inputs", "Open the console with channel processing", "Show meters and monitor controls" };
    for (int i = 0; i < 5; ++i)
    {
        if (saved[i].getIntValue() >= 230) sizes[i] = juce::jmin (520, saved[i].getIntValue());
        addAndMakeVisible (layouts[i]);
        layouts[i].getProperties().set("workspaceTab",true);
        layouts[i].setButtonText (names[i]);
        layouts[i].setTooltip (hints[i]);
        layouts[i].onClick = [this,i] { applyLayout (i); };
    }
    addAndMakeVisible (panelSize);
    panelSize.setSliderStyle (juce::Slider::LinearHorizontal);
    panelSize.setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
    panelSize.setRange (230,520,1);
    panelSize.setValue (360, juce::dontSendNotification);
    panelSize.onValueChange = [this] { sizes[workspace] = (int) panelSize.getValue(); resized(); repaint(); };
    panelSize.onDragEnd = [this] { saveSizes(); };
    addAndMakeVisible(stageButton);
    stageButton.setTooltip("Full-screen instrument and MIDI Learn (Command-Shift-P)");
    stageButton.onClick=[this]{toggleStage();};
    addAndMakeVisible(hearButton);
    hearButton.setTitle("Hear armed audio channels");
    hearButton.setTooltip("Hear armed hardware inputs through track EQ and inserts. Use headphones. Changing input or arm cancels monitoring.");
    hearButton.onClick=[this]{
        if(session.hearingArmed()){session.stopHearing();refreshButtons();say("Input monitoring off.");return;}
        if(!session.armedCount()){say("Arm an audio channel and choose its input first.");return;}
        juce::AlertWindow::showOkCancelBox(juce::MessageBoxIconType::WarningIcon,"Hear armed audio inputs?",
            "Use headphones and start at low volume. Turn off interface direct monitoring to avoid doubling. Audio will pass through the armed channels and their effects until you switch off, change arming or finish the take.",
            "Hear armed","Cancel",this,juce::ModalCallbackFunction::create([safe=juce::Component::SafePointer<MainView>(this)](int answer){
                if(!safe || !answer || safe->busy)return;
                auto result=safe->session.hearArmed();
                safe->refreshButtons();
                safe->say(result.wasOk()?"Live inputs through channel FX. Press Hear armed to stop.":result.getErrorMessage());
            }));
    };
    addAndMakeVisible (foldPanel);
    foldPanel.onClick = [this] {
        if (consoleOpen) {
            if (rack && !deck->dock.getToggleState()) rack->onClose();
            deck->patch.setToggleState (false, juce::dontSendNotification);
            deck->dock.setToggleState (!deck->dock.getToggleState(), juce::dontSendNotification);
            resized(); repaint();
        } else if (rollOpen || mixerView.isVisible()) { mixerOpen = false; showNotes (false); }
        else if (workspace == 0 && choseNotes()) showNotes (true);
        else if (getHeight() > mixerHeight + 300) { mixerOpen = true; showNotes (false); }
        else showConsole (true);
    };
    addAndMakeVisible (resetPanel);
    resetPanel.onClick = [this] {
        const int defaults[] = {360,380,356,400,440};
        sizes[workspace] = defaults[workspace]; saveSizes(); applyLayout (workspace);
    };
    addAndMakeVisible (mixerView);
    mixerView.setViewedComponent (&stripsHolder, false);
    mixerView.setScrollBarsShown (false, true);
    addAndMakeVisible (across);
    across.setAutoHide (true);
    across.addListener (this);
    addAndMakeVisible (snapBox);
    snapBox.setTitle ("Snap");
    snapBox.setTooltip ("Clips line up with this. Hold Option while dragging to move freely.");
    snapBox.addItemList ({ "Bar", "Beat", "1/2 beat", "1/4 beat", "Free" }, 1);
    snapBox.setSelectedId (2, juce::dontSendNotification);
    snapBox.setWantsKeyboardFocus (true); snapBox.setMouseClickGrabsKeyboardFocus(false);

    addChildComponent (devices);
    devices.onChoose = [this] (int row, bool asEffect, juce::Component& near) { choosePlugin (row, asEffect, near); };
    devices.onTouch = [this] { grabKeyboardFocus(); };
    devices.onVu = [this] (int row, const juce::String& id) { showVu (row, id); };
    devices.say = [this] (const juce::String& words) { say (words); };
    devices.onRack = [this] (const juce::String& id) { showRack (selected, id); };
    devices.trackAt = [this] (juce::Point<int> screen)
    {
        for (int i = 0; i < rows.size(); ++i)
            if ((view.isVisible() && view.getScreenBounds().contains (screen) && rows[i]->getScreenBounds().contains (screen))
                || (mixerView.isVisible() && mixerView.getScreenBounds().contains (screen) && strips[i]->getScreenBounds().contains (screen))) return i;
        return -1;
    };
    addChildComponent (roll);
    roll.onWindow = [this] (bool fullScreen) { floatRoll (fullScreen); };
    roll.onClose = [this] { showNotes (false); };
    roll.onTouch = [this]
    {
        grabKeyboardFocus();
        if (selected == roll.trackIndex() && chosenClip == roll.clipId()) return;
        select (roll.trackIndex());         // so its notes are heard on the right sound
        chosenClip = roll.clipId();
        refreshButtons();
    };
    notesButton.onClick = [this] { showNotes (! rollOpen); };
    notesButton.setTooltip ("Notes: edit the chosen clip. Double-clicking the clip does the same.");
    mixerButton.onClick = [this] { mixerOpen = rollOpen || consoleOpen || ! mixerOpen; consoleOpen = false; showNotes (false); };
    mixerButton.setTooltip ("Mixer: show or hide it");
    rackButton.onClick = [this] { if (rack != nullptr) rack->onClose(); else showRack (selected); };
    rackButton.setTooltip ("Rack: the channel's inserts one under another, with every plugin's own screen");
    undoButton.onClick = [this] { travel (false); };
    redoButton.onClick = [this] { travel (true); };
    splitButton.onClick = [this] { splitChosen(); };
    splitButton.setTooltip ("Split: cut the chosen clip where the playhead is (Command-E)");
    copyButton.onClick = [this] { duplicateChosen(); };
    copyButton.setTooltip ("Duplicate: copy the chosen clip right after itself (Command-D)");
    deleteButton.onClick = [this]
    {
        if (selection.size() > 1) session.batch (selected, selection, Session::Batch::erase);
        else session.deleteClip (selected, chosenClip);
        selection.clear();
    };
    deleteButton.setTooltip ("Delete the chosen clip (Delete key)");
    zoomIn.onClick = [this] { zoomBy (1.5, laneWidth / 2); };
    zoomOut.onClick = [this] { zoomBy (1 / 1.5, laneWidth / 2); };
    zoomFit.onClick = [this] { zoom = 1; scrollTo (0); };
    zoomIn.setTitle ("Zoom in"); zoomOut.setTitle ("Zoom out"); zoomFit.setTitle ("Show the whole song");
    zoomIn.setTooltip ("Zoom in (pinch, or Command and scroll)"); zoomOut.setTooltip ("Zoom out"); zoomFit.setTooltip ("Show the whole song");
    newButton.onClick = [this] { chooseNew(); };
    loopButton.onClick = [this] { toggleLoop(); };
    loopButton.setTooltip ("Loop: play the same part round and round (Command-L). Drag across a track first to choose the part.");
    clickButton.onClick = [this] { if (juce::ModifierKeys::getCurrentModifiers().isShiftDown() && settingsButton.isEnabled()) return showSettings(); session.setClick (! session.clickIsOn()); };
    addInstrument.onClick = [this] { select (session.addTrack (true)); };
    addAudio.onClick = [this] { select (session.addTrack (false)); };
    addBusButton.onClick = [this] { addTrackOf (2); };
    addBusButton.setTooltip ("Bus: an empty channel to send other channels to, so they share one fader and its effects");
    addChannel.setTooltip ("Add a channel to the console");
    addChannel.onClick = [this]
    {
        juce::PopupMenu menu;
        menu.addItem ("Instrument", [this] { addTrackOf (0); });
        menu.addItem ("Audio", [this] { addTrackOf (1); });
        menu.addItem ("Bus, to send other channels to", [this] { addTrackOf (2); });
        menu.showMenuAsync (juce::PopupMenu::Options().withTargetComponent (addChannel));
    };
    consoleButton.onClick = [this] { showConsole (! consoleOpen); };
    consoleButton.setTooltip ("Console: tall channels and no timeline, for mixing and mastering (Shift-Command-C)");
    scoreButton.onClick = [this] { showScore(); };
    scoreButton.setTooltip ("Sheet music: read and edit the chosen clip as notation, with theory help (Shift-Command-N)");
    settingsButton.onClick = [this] { showSettings(); };
    settingsButton.setTooltip ("Tempo, time signature and key");
    roll.onScore = [this] { showScore(); };
    openButton.onClick = [this]
    {
        whenSafe ([this]
        {
            chooser = std::make_unique<juce::FileChooser> ("Open a Music Lab song", juce::File::getSpecialLocation (juce::File::userHomeDirectory).getChildFile ("Downloads"), "*.zip");
            chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectFiles,
                                  [this] (const juce::FileChooser& c) { if (c.getResult().existsAsFile()) openFile (c.getResult()); });
        });
    };
    saveButton.onClick = [this] { save(); };
    exportButton.onClick = [this] { exportSong(); };
    audioButton.onClick = [this] { showAudioSettings(); };
    midiButton.onClick = [this] { showKeyboards(); };
    midiButton.setTooltip ("MIDI keyboards. The light flashes when you play one.");
    addAndMakeVisible(jog);
    jog.move=[this](int ticks,bool fine){
        if(busy || session.isRecording()) return;
        const Scale scale(*this);
        session.setPosition(juce::jlimit(0.,(double)scale.total,session.position()+ticks*(fine?.01:scale.beat/16.)));
        if(!sees(session.position())) scrollTo(session.position()-scale.total/zoom/2);
        drawFrame();
    };
    for(auto* key:{&startButton,&playButton,&recordButton,&clickButton,&loopButton})
        key->getProperties().set("transportKey",true);
    startButton.onClick = [this] { session.rewind(); };
    playButton.onClick = [this] { if (session.isPlaying()) session.stop(); else session.play(); };
    recordButton.onClick = [this] { toggleRecord(); };
    inputBox.onChange = [this]
    {
        const int i = inputBox.getSelectedItemIndex();
        if (! juce::isPositiveAndBelow (i, inputs.size()) || session.isRecording()) return;
        session.watchInput (inputs[i]);
        if (juce::isPositiveAndBelow (selected, session.tracks.size()) && ! session.tracks[selected]->isInstrument()) session.setInput (selected, inputs[i]);
    };

    session.onChange = [this] { rebuild(); };
    session.onProblem = [this] (const juce::String& what) { say (what); };
    session.onKeyboardsChange = [this]
    {
        juce::StringArray on;
        for (auto& k : session.keyboards()) if (k.on) on.add (k.name);
        if (! busy) say (on.isEmpty() ? juce::String ("No MIDI keyboard is connected. The letter keys A to L play too.") : on.joinIntoString (", ") + (on.size() == 1 ? " is ready to play." : " are ready to play."));
        repaint (midiLight.expanded (2));
    };
    session.getEngine().getDeviceManager().addChangeListener (this);
    session.getEngine().getDeviceManager().deviceManager.addChangeListener (this);
    setWantsKeyboardFocus (true);
    auto screen = juce::Rectangle<int> (1280, 900);
    if (auto* d = juce::Desktop::getInstance().getDisplays().getPrimaryDisplay()) screen = d->userArea;
    setSize (juce::jmin (1280, screen.getWidth() - 40), juce::jmin (880, screen.getHeight() - 60));
    refreshInputs();
    rebuild();
    applyTheme();
    select (0);
    say ("Ready. Play the letter keys A to L or a MIDI keyboard, or press Record.");
    session.ableton.find ([safe = juce::Component::SafePointer<MainView> (this)]
    {
        if (safe == nullptr) return;        // the window can close before the library has been read
        safe->abletonReady = true;
        if (const int n = safe->session.ableton.presets().size(); n > 0 && ! safe->busy) safe->say (juce::String (n) + " Ableton sounds are ready under Choose a sound.");
    });
    head.toX = [this] (double seconds) { return Scale (*this).x ({}, seconds); };
    head.onDrag = [this] (float x, const juce::ModifierKeys& mods) { scrub (x, mods); };
    head.label = roll.head.label = [this] (double seconds) { return placeName (seconds); };
    addAndMakeVisible (head);
    startTimerHz (30);
    frames = std::make_unique<juce::VBlankAttachment> (this, [this] { drawFrame(); });
}

MainView::~MainView()
{
    for(int i=juce::TopLevelWindow::getNumTopLevelWindows();i-->0;)
        if(auto* w=dynamic_cast<monumentUI::Window*>(juce::TopLevelWindow::getTopLevelWindow(i)))
            if(static_cast<monumentUI::Frame*>(w->getContentComponent())->rack.owner.getComponent()==this)delete w;
    flowWindow.reset();
    referenceWindow.reset();
    if(liveStage && liveStage->active)liveStage->leave();
    liveStage.reset();
    if (rollWindow) rollWindow->clearContentComponent();
    session.onChange = nullptr;
    session.onKeyboardsChange = nullptr;
    session.onProblem = nullptr;
    midiWindow.deleteAndZero();
    session.getEngine().getDeviceManager().removeChangeListener (this);
    session.getEngine().getDeviceManager().deviceManager.removeChangeListener (this);
}

void MainView::say (const juce::String& text)
{
    auto lines = session.notes;
    if (text.isNotEmpty()) { lines.removeString (text); lines.insert (0, text); }
    message.setText (lines.joinIntoString ("\n"), juce::dontSendNotification);
}

void MainView::rebuild()
{
    // Rows are kept while the number of tracks is the same, so a button or a drag is never deleted under the mouse.
    if (rows.size() != session.tracks.size())
    {
        drag = {};
        range = {};
        rows.clear();
        strips.clear();
        for (int i = 0; i < session.tracks.size(); ++i)
        {
            rowsHolder.addAndMakeVisible (rows.add (new Row (*this, i)));
            stripsHolder.addAndMakeVisible (strips.add (new Strip (*this, i)));
        }
    }
    if (master == nullptr) addAndMakeVisible (*(master = std::make_unique<Strip> (*this, masterRow)));

    if (selected != masterRow)
    {
        // The same track stays chosen when tracks change places.
        if (selectedId.isNotEmpty()) for (int i = 0; i < session.tracks.size(); ++i) if (session.tracks[i]->json["id"].toString() == selectedId) selected = i;
        if (! juce::isPositiveAndBelow (selected, rows.size())) selected = -1;
        if (selected < 0 && ! rows.isEmpty()) selected = 0;
    }
    selectedId = juce::isPositiveAndBelow (selected, session.tracks.size()) ? session.tracks[selected]->json["id"].toString() : juce::String();
    session.setKeysTrack (selected);
    showInput();
    refreshButtons();
    if (! busy) say ({});
    devices.show (selected);
    resized();
}

void MainView::refreshButtons()
{
    menusOld = true;
    const bool playing = session.isPlaying(), recording = session.isRecording();
    playButton.setButtonText (playing ? "Stop" : "Play");
    playButton.setTitle(playButton.getButtonText());
    playButton.setTooltip (playing ? "Stop (Space)" : "Play (Space)");
    icons::put (playButton, playing ? "stop" : "play");
    recordButton.setTooltip (recording ? "Stop recording (R)" : "Record (R)");
    icons::put (recordButton, recording ? "stop" : "record");
    playButton.setToggleState (playing && ! recording, juce::dontSendNotification);
    recordButton.setButtonText (recording ? "Stop recording" : "Record");
    recordButton.setTitle(recordButton.getButtonText());
    recordButton.setColour (juce::TextButton::buttonColourId, recording ? theme::red.darker (0.15f) : tint (theme::now().raised));
    recordButton.setColour (juce::TextButton::textColourOffId, recording ? juce::Colours::white : theme::red.interpolatedWith (tint (theme::now().text), 0.25f));
    loopButton.setToggleState (session.loop().on, juce::dontSendNotification);
    loopButton.setEnabled (! recording && ! busy);
    clickButton.setToggleState (session.clickIsOn(), juce::dontSendNotification);
    for (auto* b : { &newButton, &openButton, &saveButton, &exportButton, &audioButton, &startButton, &addInstrument, &addAudio, &addBusButton, &addChannel, &settingsButton }) b->setEnabled (! recording && ! busy);
    inputBox.setVisible (! keysAreChosen() && selected != masterRow);
    inputLabel.setText (selected == masterRow ? "The master: everything goes through it" : keysAreChosen() ? "Keys play this track: A to L, Z and X change octave" : "Record from", juce::dontSendNotification);
    themeBox.setText (theme::now().name, juce::dontSendNotification);
    themeBox.setTooltip ("Colors: " + themeBox.getText());
    hearButton.setEnabled(!busy && !recording);
    hearButton.setToggleState(session.hearingArmed(),juce::dontSendNotification);
    hearButton.setButtonText(recording?"In take":"Hear armed");
    jog.setEnabled(!busy && !recording);
    recordButton.getProperties().set("recordLamp",recording);
    playButton.setEnabled (! busy);
    recordButton.setEnabled (! busy);
    inputBox.setEnabled (! recording && ! busy);
    if (recording)
    {
        juce::StringArray names;
        for (auto* t : session.tracks) if (t->isArmed()) names.add (t->json["name"].toString());
        if (! names.isEmpty()) { inputBox.setVisible (false); inputLabel.setText ("Recording " + names.joinIntoString (", "), juce::dontSendNotification); }
    }
    const bool free = ! recording && ! busy;
    if (! session.clip (selected, chosenClip).isObject()) chosenClip = {};
    if (! selection.contains (chosenClip)) selection.clear();
    for (int i = selection.size(); --i >= 0;) if (! session.clip (selected, selection[i]).isObject()) selection.remove (i);
    undoButton.setEnabled (free && session.canUndo());
    redoButton.setEnabled (free && session.canRedo());
    for (auto* b : { &splitButton, &copyButton, &deleteButton }) b->setEnabled (free && chosenClip.isNotEmpty());
    if (selection.size() > 1) splitButton.setEnabled (false);
    if (rollOpen && choseNotes() && chosenClip != roll.clipId()) roll.open (selected, chosenClip);
    if (rollOpen && ! roll.follow()) { rollOpen = false; resized(); }
    notesButton.setEnabled (free && (rollOpen || choseNotes()));
    notesButton.setToggleState (rollOpen, juce::dontSendNotification);
    mixerButton.setToggleState (mixerOpen && ! rollOpen && ! consoleOpen, juce::dontSendNotification);
    if (deck) deck->sync();
    consoleButton.setToggleState (consoleOpen, juce::dontSendNotification);
    settingsButton.setButtonText (SongSettings::summary (session));
    settingsButton.setTitle("Session settings "+settingsButton.getButtonText());
    if (score != nullptr && choseNotes() && (chosenClip != score->view.clipId() || selected != score->view.trackIndex())) score->view.open (selected, chosenClip);
    if (score != nullptr && ! score->view.follow()) score.reset();
    if (choir != nullptr && ! choir->view.follow()) choir.reset();
    if (vu != nullptr && ! vu->view.follow()) vu.reset();
    if (rack != nullptr) { if (rack->view.trackIndex() != selected && session.has (selected)) rack->view.open (selected); else rack->view.follow(); }
    rackButton.setEnabled (rack != nullptr || session.has (selected));
    rackButton.setToggleState (rack != nullptr, juce::dontSendNotification);
    scoreButton.setEnabled (free && (score != nullptr || choseNotes()));
    scoreButton.setToggleState (score != nullptr, juce::dontSendNotification);
    for (auto* r : rows) r->refresh();
    for (auto* s : strips) s->refresh();
    if (master != nullptr) master->refresh();
}

/** A fader moved: the same channel's other fader follows. */
void MainView::refreshControls()
{
    menusOld = true;
    for (auto* r : rows) { r->controls.refresh(); r->repaint (0, stripHeight, headWidth, rowHeight - stripHeight); }
    for (auto* s : strips) { s->controls.refresh(); s->syncSends(); s->repaint(); }
    if (master != nullptr) { master->controls.refresh(); master->repaint(); }
    devices.show (selected);
}

double MainView::snap (double beats, const juce::ModifierKeys& mods) const
{
    const Scale scale (*this);
    const double steps[] = { scale.bar / scale.beat, 1, 0.5, 0.25, 0 };
    const double step = mods.isAltDown() ? 0 : steps[juce::jlimit (0, 4, snapBox.getSelectedItemIndex())];
    return step > 0 ? std::round (beats / step) * step : beats;
}

void MainView::scrollTo (double seconds)
{
    viewStart = juce::jmax (0.0, seconds);
    const Scale scale (*this);
    viewStart = scale.start;
    across.setRangeLimits (0, scale.total, juce::dontSendNotification);
    across.setCurrentRange (scale.start, scale.total / zoom, juce::dontSendNotification);
    repaint (rulerArea);
    for (auto* r : rows) r->repaint();
}

void MainView::scrollBarMoved (juce::ScrollBar*, double start)    { scrollTo (start); following = sees (clock.shown()); }

bool MainView::sees (double seconds) const
{
    const Scale scale (*this);
    return seconds >= scale.start - 1.0e-6 && seconds <= scale.start + scale.total / zoom + 1.0e-6;
}

juce::String MainView::placeName (double t) const
{
    const Scale scale (*this);
    return juce::String::formatted ("%d.%d   %d:%05.2f", (int) (t / scale.bar + 1.0e-6) + 1, (int) (std::fmod (t + 1.0e-6, scale.bar) / scale.beat) + 1, (int) t / 60, std::fmod (t, 60.0));
}

/** Once for every frame the screen shows. Only the strip round the line is drawn again. */
void MainView::drawFrame()
{
    const bool was = session.isPlaying() || session.isRecording();
    const double t = clock.tick (session, juce::Time::getMillisecondCounterHiRes() * 0.001);
    if (! was) following = true;                            // the next Play brings it back into view

    if (!reducedMotion && was && following && drag.id.isEmpty() && ! head.isMouseButtonDown() && ! onRuler)       // turn the page
    {
        const Scale scale (*this);
        const double seen = scale.total / zoom;
        if (t < scale.start || (t > scale.start + seen * 0.96 && scale.start + seen < scale.total - 1.0e-6)) scrollTo (t - seen * 0.04);
    }
    const Scale scale (*this);
    if (scale.start != drawnAt || scale.perSecond != drawnScale) { drawnAt = scale.start; drawnScale = scale.perSecond; repaint (rulerArea); for (auto* r : rows) r->repaint(); }     // the song grew
    head.show (t);
    if (rollOpen) roll.showPlayhead (t);
    if (score != nullptr) score->view.showPlayhead (t);
}

void MainView::scrub (float x, const juce::ModifierKeys& mods)
{
    if (busy || session.isRecording()) return;
    const float past = x < 0 ? x : juce::jmax (0.0f, x - (float) laneWidth);
    if (zoom > 1 && past != 0) scrollTo (viewStart + juce::jlimit (-60.0f, 60.0f, past) * 0.5 / Scale (*this).perSecond);
    const Scale scale (*this);
    session.setPosition (snap (scale.at (juce::roundToInt (juce::jlimit (0.0f, (float) laneWidth, x))) / scale.beat, mods) * scale.beat);
    following = true;
    drawFrame();
}

/** Keeps the moment under the mouse where it is. */
void MainView::zoomBy (double factor, int fromLaneLeft)
{
    const double at = Scale (*this).at (fromLaneLeft);
    zoom = juce::jlimit (1.0, 200.0, zoom * factor);
    scrollTo (at - fromLaneLeft / Scale (*this).perSecond);
}

te::SmartThumbnail* MainView::waveform (const juce::File& file)
{
    if (! file.existsAsFile()) return nullptr;
    auto& w = waveforms[file.getFullPathName()];
    if (w == nullptr) w = std::make_unique<te::SmartThumbnail> (session.getEngine(), te::AudioFile (session.getEngine(), file), rowsHolder, nullptr);
    return w.get();
}

//==============================================================================
void MainView::travel (bool forward)
{
    if (! (forward ? session.redo() : session.undo())) refreshButtons();
}

void MainView::splitChosen()
{
    if (! session.splitClip (selected, chosenClip, session.position() / session.song.secondsPerBeat()))
        say ("Put the playhead inside the clip first: click the numbers above the tracks.");
}

juce::StringArray MainView::chosenClips() const    { return selection.size() > 1 ? selection : chosenClip.isEmpty() ? juce::StringArray() : juce::StringArray (chosenClip); }
double MainView::playheadBeat() const              { return session.position() / session.song.secondsPerBeat(); }

void MainView::trimChosen (bool start)
{
    if (busy || session.isRecording()) return;
    const int count = session.trimTo (selected, chosenClips(), playheadBeat(), start);
    if (count == 0) return say (chosenClip.isEmpty() ? "Choose a clip first." : "Put the playhead inside the chosen clip first.");
    say (juce::String (start ? "Start" : "End") + " trimmed to the playhead" + (count > 1 ? " on " + juce::String (count) + " clips." : juce::String (".")) + " Drag the edge to bring it back.");
}

void MainView::fadeChosen (bool in)
{
    if (busy || session.isRecording()) return;
    if (choseNotes()) return say ("Fades are for audio clips.");
    const int count = session.fadeTo (selected, chosenClips(), playheadBeat(), in);
    if (count == 0) return say (chosenClip.isEmpty() ? "Choose an audio clip first." : "Put the playhead inside the chosen clip first.");
    say (juce::String (in ? "Fade in to the playhead" : "Fade out from the playhead") + (count > 1 ? " on " + juce::String (count) + " clips." : juce::String (".")) + " A fade can reach the middle of the clip.");
}

void MainView::crossfadeChosen()
{
    if (busy || session.isRecording()) return;
    const auto r = session.crossfade (selected, chosenClip);
    say (r.wasOk() ? "Crossfade applied." : r.getErrorMessage());
}

/** The same fades for every chosen clip. */
void MainView::editFades()
{
    if (busy || session.isRecording()) return;
    const auto ids = chosenClips();
    const auto c = session.clip (selected, chosenClip);
    if (c["type"] != "audio") return say (choseNotes() ? "Fades are for audio clips." : "Choose one or more audio clips first.");
    if (juce::Desktop::getInstance().getDisplays().getPrimaryDisplay() == nullptr)
        return say ("Connect a display to open the fade editor.");
    auto* box = new juce::AlertWindow (ids.size() == 1 ? juce::String ("Fades") : "Fades on " + juce::String (ids.size()) + " clips", "Fades can extend to the middle of each clip. 0 means no fade.", juce::MessageBoxIconType::NoIcon, this);
    for (auto* field : { "fadeIn", "fadeOut" })
    {
        const double now = 1000 * SongFile::number (c, field, 0);
        box->addTextEditor (field, juce::String (now > 0 ? now : 10.0, 0), juce::String (field) == "fadeIn" ? "Fade in (ms)" : "Fade out (ms)");
    }
    box->addButton ("Apply", 1, juce::KeyPress (juce::KeyPress::returnKey));
    box->addButton ("Cancel", 0, juce::KeyPress (juce::KeyPress::escapeKey));
    box->enterModalState (true, juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (this), box, row = selected, ids] (int ok)
    {
        if (! safe || ! ok) return;
        for (auto* field : { "fadeIn", "fadeOut" })
        {
            const auto text = box->getTextEditorContents (field).trim();
            if (! text.containsAnyOf ("0123456789") || ! text.containsOnly ("0123456789.") || text.indexOfChar ('.') != text.lastIndexOfChar ('.'))
                return safe->say ("Enter positive numbers or zero. No changes applied.");
        }
        const int count = safe->session.fadeClips (row, ids, box->getTextEditorContents ("fadeIn").getDoubleValue() / 1000, box->getTextEditorContents ("fadeOut").getDoubleValue() / 1000);
        if (count > 0) safe->say ("Fades set on " + juce::String (count) + (count == 1 ? " clip." : " clips."));
    }), true);
}

/** M, also while the song plays: a marker on the grid nearest to what is heard. */
void MainView::dropMarker()
{
    if (busy || session.isRecording()) return;
    const double beat = juce::jmax (0.0, snap ((session.isPlaying() ? session.heard() : session.position()) / session.song.secondsPerBeat(), {}));
    juce::StringArray names;
    if (auto* list = session.song.project["markers"].getArray())
    {
        for (auto& m : *list)
        {
            if (std::abs (SongFile::number (m, "b", 0) - beat) < 1.0e-6) return say ("There is a marker here already: " + m["name"].toString() + ". Right-click the ruler to rename it.");
            names.add (m["name"].toString());
        }
        if (list->size() >= 64) return say ("Remove a marker before adding another. Songs support 64 markers.");
    }
    int n = 1;
    while (names.contains ("Marker " + juce::String (n))) ++n;
    session.marker (beat, "Marker " + juce::String (n));
    say ("Marker " + juce::String (n) + " added. Right-click the ruler to rename it.");
}

void MainView::goTo (double seconds)
{
    session.setPosition (seconds);
    if (! sees (seconds)) scrollTo (juce::jmax (0.0, seconds - Scale (*this).total / zoom / 2));
    drawFrame();
}

void MainView::goToMarker (int way)
{
    if (busy || session.isRecording()) return;
    const double now = playheadBeat(), slack = session.isPlaying() && way < 0 ? 1.0 : 1.0e-3;       // while it plays, a second press goes further back
    double best = -1;
    juce::String name;
    if (auto* list = session.song.project["markers"].getArray())
        for (auto& m : *list)
            if (const double b = SongFile::number (m, "b", 0); way > 0 ? b > now + slack && (best < 0 || b < best) : b < now - slack && b > best) { best = b; name = m["name"].toString(); }
    if (best < 0) return say (way > 0 ? "No marker after the playhead. Press M to add one." : "No marker before the playhead. Press M to add one.");
    goTo (best * session.song.secondsPerBeat());
    say (name);
}

void MainView::chooseImport()
{
    if (busy || session.isRecording()) return;
    chooser = std::make_unique<juce::FileChooser> ("Import onto new tracks", juce::File(), "*.wav;*.wave;*.aif;*.aiff;*.flac;*.mp3;*.mid;*.midi");
    chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectFiles | juce::FileBrowserComponent::canSelectMultipleItems,
        [this, beat = playheadBeat()] (const juce::FileChooser& dialog)
        {
            juce::StringArray paths;
            for (auto file : dialog.getResults()) paths.add (file.getFullPathName());
            importFiles (paths, beat);
        });
}

void MainView::chooseClips (const juce::StringArray& ids)
{
    selection = ids.size() > 1 ? ids : juce::StringArray();
    chosenClip = ids.isEmpty() ? juce::String() : ids[ids.size() - 1];
    refreshButtons();
    repaint();
}

void MainView::chooseAllClips()
{
    if (busy || session.isRecording() || ! juce::isPositiveAndBelow (selected, session.tracks.size())) return;
    juce::StringArray ids;
    for (auto& c : *session.tracks[selected]->json["clips"].getArray()) ids.add (c["id"].toString());
    range = {};
    chooseClips (ids);
    say (ids.isEmpty() ? juce::String ("There are no clips on this track.") : juce::String (ids.size()) + (ids.size() == 1 ? " clip chosen." : " clips chosen."));
}

void MainView::copyChosen()
{
    juce::Array<juce::var> list;
    for (auto& id : selection.size() > 1 ? selection : juce::StringArray (chosenClip))
        if (const auto c = session.clip (selected, id); c.isObject()) list.add (juce::JSON::parse (juce::JSON::toString (c)));
    if (list.isEmpty()) return;
    copied = list;
    menusOld = true;
    if (list.size() > 1) say (juce::String (list.size()) + " clips copied.");
}

void MainView::pasteCopied (int row, double start)
{
    if (copied.isEmpty() || busy || session.isRecording()) return;
    const auto ids = session.pasteClips (row, copied, start);
    if (ids.isEmpty()) return say ("Those clips belong on the other kind of track.");
    if (selected != row) select (row);
    range = {};
    chooseClips (ids);
}

void MainView::duplicateTrack (int row)
{
    if (busy) return;
    if (const int made = session.duplicateTrack (row); made >= 0) { select (made); say ("Track duplicated. Undo takes the copy away."); }
}

void MainView::moveTrack (int from, int to)
{
    if (busy || ! session.moveTrack (from, to)) return;
    reveal (to);
    repaint();
}

void MainView::joinChosen()
{
    if (busy || session.isRecording()) return;
    if (selection.size() < 2) return say ("Shift-click two or more clips on one track, then join them.");
    juce::String joined;
    working ([this, ids = selection, &joined] { return session.joinClips (selected, ids, &joined); }, "Joining clips",
             juce::String (selection.size()) + " clips are now one. Undo brings them back.");
    if (joined.isEmpty()) return;
    selection.clear();
    chosenClip = joined;
    refreshButtons();
}

void MainView::duplicateChosen()
{
    if (selection.size() > 1) return session.batch (selected, selection, Session::Batch::duplicate);
    const auto c = session.clip (selected, chosenClip);
    if (const auto id = session.pasteClip (selected, c, SongFile::number (c, "start", 0) + session.clipLength (c)); id.isNotEmpty()) { chosenClip = id; refreshButtons(); }
}

bool MainView::choseNotes() const    { return session.clip (selected, chosenClip)["notes"].isArray(); }

namespace {
struct NoteWindow final : juce::DocumentWindow
{
    MainView& owner;
    std::function<void()> dock;
    explicit NoteWindow (MainView& v)
        : DocumentWindow ("Piano Roll", juce::Colour (0xff1b1e25), allButtons), owner (v)
    {
        setUsingNativeTitleBar (true);
        setResizable (true, false);
        setResizeLimits (760, 320, 8192, 8192);
        centreWithSize (1120, 640);
    }
    void closeButtonPressed() override { dock(); }
    bool keyPressed (const juce::KeyPress& k) override
    {
        if (k.isKeyCode (juce::KeyPress::escapeKey) && isFullScreen()) { setFullScreen (false); return true; }
        return owner.keyPressed (k);
    }
};
}

void MainView::dockRoll()
{
    if (! rollWindow || ! rollWindow->getContentComponent()) return;
    rollWindow->setFullScreen (false);
    rollWindow->setVisible (false);
    rollWindow->clearContentComponent();
    addChildComponent (roll);
    roll.setFloating (false);
    roll.setVisible (rollOpen);
}

void MainView::floatRoll (bool fullScreen)
{
    if (! rollWindow)
    {
        auto w = std::make_unique<NoteWindow> (*this);
        w->dock = [this] { dockRoll(); resized(); grabKeyboardFocus(); };
        rollWindow = std::move (w);
    }
    if (rollWindow->getContentComponent() && ! fullScreen)
    {
        dockRoll();
        resized();
        grabKeyboardFocus();
        return;
    }
    if (! rollWindow->getContentComponent())
    {
        rollWindow->setContentNonOwned (&roll, false);
        roll.setFloating (true);
        rollWindow->setVisible (true);
        resized();
    }
    if (fullScreen) rollWindow->setFullScreen (! rollWindow->isFullScreen());
    rollWindow->toFront (true);
}

void MainView::showNotes (bool open)
{
    if (open && ! choseNotes()) return;
    rollOpen = open;
    if (open) consoleOpen = false;
    resized();                              // gives the roll its size before it decides what fits
    if (open) roll.open (selected, chosenClip);
    refreshButtons();
    repaint();
    grabKeyboardFocus();
}

/** The channels fill the window. Playing, recording and every key still work; only the timeline is away. */
void MainView::showConsole (bool open)
{
    consoleOpen = open;
    if (open) rollOpen = false;
    refreshButtons();
    resized();
    repaint();
    grabKeyboardFocus();
}

void MainView::showScore()
{
    if (score != nullptr) { score->toFront (true); return; }
    if (! choseNotes()) return;
    score = std::make_unique<ScoreWindow> (session, *this);
    score->view.open (selected, chosenClip);
    score->onClose = [this]
    {
        juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<MainView> (this)] { if (safe != nullptr) { safe->score.reset(); safe->refreshButtons(); } });
    };
    score->view.onTouch = [this]                    // so its notes are heard on the right sound
    {
        if (score == nullptr || (selected == score->view.trackIndex() && chosenClip == score->view.clipId())) return;
        chosenClip = score->view.clipId();
        select (score->view.trackIndex());
    };
    score->view.onKey = [this] (const juce::KeyPress& k) { return keyPressed (k); };
    refreshButtons();
}

void MainView::showChoir (int row)
{
    select (row);
    if (choir != nullptr) { choir->view.open (row); choir->toFront (true); return; }
    choir = std::make_unique<ChoirWindow> (session, row, *this);
    choir->onClose = [this]
    {
        juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<MainView> (this)] { if (safe != nullptr) safe->choir.reset(); });
    };
    choir->view.onChange = [this] { refreshButtons(); };
    choir->view.onPlay = [this] { playButton.triggerClick(); };
    choir->view.onKey = [this] (const juce::KeyPress& k) { return keyPressed (k); };
}

void MainView::showVu (int row, const juce::String& id)
{
    if (! session.has (row)) return;
    if (vu == nullptr)
    {
        vu = std::make_unique<VuWindow> (session, *this);
        vu->onClose = [this]
        {
            juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<MainView> (this)] { if (safe != nullptr) safe->vu.reset(); });
        };
        vu->view.onKey = [this] (const juce::KeyPress& k) { return keyPressed (k); };
        vu->view.onMenu = [this] (int at, const juce::String& device) { if (busy || session.isRecording()) return; select (at); devices.showMenu (device); };
    }
    vu->view.open (row, id);
    if (isShowing()) vu->toFront (true);
}

void MainView::showFlow()
{
    if(!flowWindow)
    {
        auto window=std::make_unique<signalFlow::Window>(session,*this);
        auto& p=window->panel;
        p.busy=[this]{return busy;};
        p.showRack=[this](int i){showRack(i);};
        p.routing=[this](int i){return outputMenu(i);};
        p.undoEdit=[this]{travel(false);};
        flowWindow=std::move(window);
    }
    auto& p=static_cast<signalFlow::Window*>(flowWindow.get())->panel;
    p.refresh();
    if(session.has(selected))p.choose(p.trackID(selected));
    p.centre();
    flowWindow->setVisible(true);
    flowWindow->toFront(true);
}

void MainView::showRack (int row, const juce::String& id)
{
    if (! session.has (row)) return;
    if (rack == nullptr)
    {
        rack = std::make_unique<RackWindow> (session, row, *this);
        rack->onClose = [this]
        {
            juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<MainView> (this)] { if (safe != nullptr) { safe->rack.reset(); safe->refreshButtons(); safe->resized(); } });
        };
        rack->view.onSelect = [this] (int to) { select (to); };
        rack->view.onChange = [this] { refreshButtons(); };
        rack->view.onChoir = [this] (int to) { showChoir (to); };
        rack->view.onChoose = [this] (int to, bool asEffect, juce::Component& near) { choosePlugin (to, asEffect, near); };
        rack->view.onKey = [this] (const juce::KeyPress& k) { return keyPressed (k); };
    }
    else { rack->view.open (row); rack->toFront (true); }
    if (consoleOpen) resized();
    if (id.isNotEmpty()) rack->view.reveal (id);
    refreshButtons();
}

void MainView::showSettings()
{
    juce::CallOutBox::launchAsynchronously (std::make_unique<SongSettings> (session), settingsButton.getScreenBounds(), nullptr);
}

void MainView::addTrackOf (int kind)
{
    const int row = kind == 2 ? session.addBus() : session.addTrack (kind == 0);
    if (row < 0) return;
    select (row);
    if (kind == 2) say ("New bus. Send a channel to it with that channel's Out button in the mixer.");
}

juce::PopupMenu MainView::outputMenu (int row)
{
    juce::PopupMenu menu;
    const int now = session.output (row);
    const bool may = ! busy && ! session.isRecording();
    menu.addItem ("Signal Flow…", [this]{showFlow();});
    menu.addItem ("Sends, returns and sidechain…", may, false, [this, row]
    {
        juce::DialogWindow::LaunchOptions o;
        o.content.setOwned (new RoutingPanel (session, row));
        o.dialogTitle = session.at (row).json["name"].toString() + " • Routing";
        o.dialogBackgroundColour = tint (theme::now().panel);
        o.componentToCentreAround = this;
        o.useNativeTitleBar = true;
        o.resizable = false;
        o.launchAsync();
    });
    menu.addItem ("Group channels on a new bus…", may && session.tracks.size() > 1, false, [this, row]
    {
        auto* box = new juce::AlertWindow ("Group channels", "Choose channels to route through one new fader. This replaces their current outputs.", juce::MessageBoxIconType::NoIcon, this);
        auto list = std::make_shared<juce::Component>();
        auto checks = std::make_shared<juce::OwnedArray<juce::ToggleButton>>();
        auto view = std::make_shared<juce::Viewport>();
        for (int i = 0; i < session.tracks.size(); ++i)
        {
            auto* button = checks->add (new juce::ToggleButton (session.tracks[i]->json["name"].toString()));
            button->setToggleState (i == row, juce::dontSendNotification);
            button->setBounds (0, i * 30, 288, 30);
            list->addAndMakeVisible (button);
        }
        list->setSize (288, checks->size() * 30);
        view->setSize (310, juce::jmin (260, list->getHeight()));
        view->setViewedComponent (list.get(), false);
        box->addCustomComponent (view.get());
        box->addButton ("Group", 1, juce::KeyPress (juce::KeyPress::returnKey));
        box->addButton ("Cancel", 0, juce::KeyPress (juce::KeyPress::escapeKey));
        box->enterModalState (true, juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (this), list, checks, view] (int answer)
        {
            if (! safe || ! answer) return;
            juce::Array<int> chosen;
            for (int i = 0; i < checks->size(); ++i) if ((*checks)[i]->getToggleState()) chosen.add (i);
            if (chosen.size() < 2) return safe->say ("Choose at least two channels to group.");
            safe->session.groupChannels (chosen);
            safe->select (safe->session.tracks.size() - 1);
        }), true);
    });
    menu.addSectionHeader ("Send this channel to");
    menu.addItem ("Master", may, now == masterRow, [this, row] { session.setOutput (row, masterRow); });
    for (int i = 0; i < session.tracks.size(); ++i)
        if (i != row && ! session.tracks[i]->isInstrument())
            menu.addItem (session.tracks[i]->json["name"].toString() + (session.canFeed (row, i) ? "" : " (already feeds this one)"), may && session.canFeed (row, i), now == i, [this, row, i] { session.setOutput (row, i); });
    menu.addItem ("A new bus", may, false, [this, row] { if (const int bus = session.addBus(); bus >= 0) session.setOutput (row, bus); });
    menu.addSeparator();
    menu.addItem ("Print to a new track", may, false, [this, row] { printChannel (row); });
    return menu;
}

void MainView::showInputMenu (int row, juce::Component& near)
{
    juce::PopupMenu menu;
    auto list = session.inputs();
    const int sockets = list.size();
    list.addArray (session.channelInputs (row));
    const auto now = session.tracks[row]->input;
    const auto choose = [&] (int i) { menu.addItem (list[i].name.replace ("Channel: ", ""), true, now.channel == list[i].channel && now.stereo == list[i].stereo && now.from == list[i].from, [this, row, in = list[i]] { session.setInput (row, in); showInput(); refreshButtons(); }); };
    menu.addSectionHeader ("Your interface");
    if (sockets == 0) menu.addItem (-1, "None is open. See Audio settings.", false);
    for (int i = 0; i < sockets; ++i) choose (i);
    if (list.size() > sockets) menu.addSectionHeader ("Another channel, to print it as you play");
    for (int i = sockets; i < list.size(); ++i) choose (i);
    menu.showMenuAsync (juce::PopupMenu::Options().withTargetComponent (near));
}

/** Something that renders: the window says how far it is, and nothing else can start. */
void MainView::working (std::function<juce::Result()> action, const juce::String& doing, const juce::String& done)
{
    busy = true;
    refreshButtons();
    session.ui().onProgress = [this, doing] (float p) { say (doing + ": " + juce::String (juce::roundToInt (p * 100)) + "%"); };
    const auto r = action();
    session.ui().onProgress = nullptr;
    busy = false;
    refreshButtons();
    say (r.wasOk() ? done : r.getErrorMessage());
}

void MainView::printChannel (int row)
{
    if (busy || ! session.has (row)) return;
    const auto name = session.at (row).json["name"].toString();
    working ([this, row] { return session.print (row); }, "Printing " + name,
             row == masterRow ? juce::String ("The mix is on a new track, muted so you don't hear it twice.") : name + " is printed on a new track. The channel itself is muted; Undo takes both back.");
}

void MainView::showClipMenu()
{
    const auto c = session.clip (selected, chosenClip);
    const bool muted = c["muted"];
    juce::PopupMenu menu;
    if (selection.size() > 1)
    {
        menu.addSectionHeader (juce::String (selection.size()) + " clips selected");
        menu.addItem ("Join clips", [this] { joinChosen(); });
        if (c["type"] == "audio") menu.addItem ("Fades...", [this] { editFades(); });
        menu.addItem ("Copy selection", [this] { copyChosen(); });
        menu.addItem ("Duplicate selection", [this] { duplicateChosen(); });
        menu.addItem ("Mute selection", [this] { session.batch (selected, selection, Session::Batch::mute); });
        menu.addItem ("Unmute selection", [this] { session.batch (selected, selection, Session::Batch::unmute); });
        menu.addItem ("Delete selection", [this] { deleteButton.triggerClick(); });
        menu.showMenuAsync (juce::PopupMenu::Options());
        return;
    }
    if (c["type"] == "audio")
    {
        menu.addItem ("Clip gain and fades…", [this] { editAudio(); });
        menu.addItem ("Crossfade into next clip", [this] { crossfadeChosen(); });
        menu.addItem ("Fade in to the playhead", [this] { fadeChosen (true); });
        menu.addItem ("Fade out from the playhead", [this] { fadeChosen (false); });
        juce::PopupMenu stretch;
        for (int percent : { 50, 75, 90, 95, 105, 110, 125, 150, 200 })
            stretch.addItem (juce::String (percent) + "% length", [this, percent]
            {
                busy = true; refreshButtons();
                const auto result = session.stretchAudio (selected, chosenClip, percent / 100.0);
                busy = false; refreshButtons();
                say (result.wasOk() ? "Stretched a new copy. Undo restores the original." : result.getErrorMessage());
            });
        menu.addSubMenu ("Stretch without changing pitch", stretch);
        menu.addSeparator();
    }
    if (choseNotes()) menu.addItem ("Edit notes", [this] { showNotes (true); });
    if (choseNotes()) menu.addItem ("Sheet music", [this] { showScore(); });
    juce::PopupMenu again;
    for (const int times : { 2, 4, 8, 16 }) again.addItem (juce::String (times) + " times", [this, times] { session.repeatClip (selected, chosenClip, times); });
    menu.addItem ("Loop this clip", [this, c] { session.setLoop ({ true, SongFile::number (c, "start", 0), SongFile::number (c, "start", 0) + session.clipLength (c) }); });
    menu.addSubMenu ("Repeat", again);
    if (c["type"] == "audio")
    {
        const double at = SongFile::number (c, "start", 0);
        TakeRange part { at, at + session.clipLength (c) };
        const auto loop = session.loop();
        const auto inside = part.intersect ({ loop.start, loop.end });
        const bool limited = loop.on && inside.valid();
        if (limited) part = inside;
        juce::PopupMenu passes;
        int n = 0;
        for (auto& other : *session.tracks[selected]->json["clips"].getArray())
        {
            if (other["type"] != "audio") continue;
            const double from = SongFile::number (other, "start", 0);
            const auto overlap = part.intersect ({ from, from + session.clipLength (other) });
            if (! overlap.valid()) continue;
            const auto id = other["id"].toString();
            passes.addItem (juce::String (++n) + ". " + other["name"].toString() + " (" +
                juce::String ((overlap.end - overlap.start) * session.song.secondsPerBeat(), 2) + " s)",
                true, ! (bool) other["muted"], [this, row = selected, id, overlap]
                {
                    session.chooseTake (row, id, overlap.start, overlap.end);
                    chosenClip = id;
                });
        }
        if (n > 1) menu.addSubMenu (limited ? "Use take inside loop" : "Use overlapping take", passes);
    }
    menu.addSeparator();
    menu.addItem ("Split at the playhead", [this] { splitChosen(); });
    menu.addItem ("Trim start to the playhead", [this] { trimChosen (true); });
    menu.addItem ("Trim end to the playhead", [this] { trimChosen (false); });
    menu.addItem ("Duplicate", [this] { duplicateChosen(); });
    menu.addItem ("Copy", [this] { copyChosen(); });
    menu.addItem (muted ? "Unmute" : "Mute", [this, muted] { session.muteClip (selected, chosenClip, ! muted); });
    menu.addSeparator();
    menu.addItem ("Delete", [this] { session.deleteClip (selected, chosenClip); });
    menu.showMenuAsync ({});
}

void MainView::newNotesClip (int row, double start, double length)
{
    select (row);
    const auto id = session.addNotesClip (row, start, length);
    if (id.isEmpty()) return;
    range = {};
    chosenClip = id;
    showNotes (true);
    say ("New clip. Double-click in the grid to add notes.");
}

/** With a part chosen, the loop moves there and starts; otherwise it goes on or off. */
void MainView::toggleLoop()
{
    auto l = session.loop();
    if (range.on() && ! (l.on && l.start == range.start() && l.end == range.end())) l = { true, range.start(), range.end() };
    else l.on = ! l.on;
    range = {};                             // used up, so the next press turns the loop off
    session.setLoop (l);
    repaint();
}

void MainView::showTimelineMenu (int row, double beat)
{
    const Scale scale (*this);
    const double bar = scale.bar / scale.beat;
    const bool part = range.on() && (row < 0 || range.track == row);
    const double start = part ? range.start() : std::floor (beat / bar) * bar, length = part ? range.end() - range.start() : bar;
    const bool instrument = row >= 0 && session.tracks[row]->isInstrument();
    const auto l = session.loop();
    juce::PopupMenu menu;

    menu.addItem ("Add section marker here…", [this, at = snap (beat, {})] { editMarker (at, {}); });
    if (auto* list = session.song.project["markers"].getArray(); list && ! list->isEmpty())
    {
        juce::PopupMenu jump, rename, remove;
        for (auto m : *list)
        {
            const double b = SongFile::number (m, "b", 0);
            const auto name = m["name"].toString();
            const auto title = juce::String (1 + b / bar, 2) + "   " + name;
            jump.addItem (title, [this, b] { const double at = b * session.song.secondsPerBeat(); session.setPosition (at); scrollTo (std::max (0.0, at - 0.5)); });
            rename.addItem (title, [this, b, name] { editMarker (b, name); });
            remove.addItem (title, [this, b] { session.marker (b, {}); });
        }
        menu.addSubMenu ("Go to marker", jump);
        menu.addSubMenu ("Rename marker", rename);
        menu.addSubMenu ("Remove marker", remove);
    }
    menu.addSeparator();
    if (row >= 0)
    {
        menu.addItem (instrument ? "New clip in the piano roll" : "New clip in the piano roll (instrument tracks only)", instrument, false, [this, row, start, length] { newNotesClip (row, start, length); });
        menu.addItem (copied.size() > 1 ? "Paste " + juce::String (copied.size()) + " clips here" : juce::String ("Paste clip here"), ! copied.isEmpty() && (copied[0]["type"] == "audio") != instrument, false,
                      [this, row, start] { pasteCopied (row, start); });
        menu.addSeparator();
    }
    menu.addItem (part ? "Loop this part" : "Loop this bar", [this, start, length] { session.setLoop ({ true, start, start + length }); });
    menu.addItem ("Loop the whole song", session.song.lengthSeconds() > 0, false, [this, bar, beats = session.song.lengthSeconds() / scale.beat] { session.setLoop ({ true, 0, std::ceil (beats / bar - 1.0e-6) * bar }); });
    menu.addItem ("Loop on", true, l.on, [this, l] { session.setLoop ({ ! l.on, l.start, l.end }); });
    menu.addSeparator();
    menu.addItem ("Play from here", [this, at = (part ? start : beat) * scale.beat] { session.setPosition (at); if (! session.isPlaying()) session.play(); });
    menu.addItem ("Add instrument track", [this] { select (session.addTrack (true)); });
    menu.addItem ("Add audio track", [this] { select (session.addTrack (false)); });
    menu.showMenuAsync ({});
}

void MainView::renameTrack (int row)
{
    if (! juce::isPositiveAndBelow (row, rows.size())) return;
    if (! consoleOpen) return rows[row]->name.showEditor();
    auto* box = new juce::AlertWindow ("Rename channel", {}, juce::MessageBoxIconType::NoIcon, this);
    box->addTextEditor ("name", session.tracks[row]->json["name"].toString());
    box->addButton ("Rename", 1, juce::KeyPress (juce::KeyPress::returnKey));
    box->addButton ("Cancel", 0, juce::KeyPress (juce::KeyPress::escapeKey));
    box->enterModalState (true, juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (this), box, row] (int answer)
    {
        if (safe != nullptr && answer == 1 && row < safe->session.tracks.size()) safe->session.renameTrack (row, box->getTextEditorContents ("name"));
    }), true);
}

void MainView::showTrackMenu (int row)
{
    juce::PopupMenu menu;
    const bool may = ! busy && ! session.isRecording();
    menu.addItem ("VU meters", [this, row] { showVu (row); });
    if (row == masterRow)
    {
        menu.addItem ("Print the mix to a new track", may, false, [this] { printChannel (masterRow); });
        menu.showMenuAsync ({});
        return;
    }
    menu.addItem ("Rename", [this, row] { renameTrack (row); });
    menu.addItem ("Duplicate track", may, false, [this, row] { duplicateTrack (row); });
    menu.addItem ("Move up", may && row > 0, false, [this, row] { moveTrack (row, row - 1); });
    menu.addItem ("Move down", may && row < session.tracks.size() - 1, false, [this, row] { moveTrack (row, row + 1); });
    menu.addSubMenu ("Output", outputMenu (row));
    menu.addItem ("Print to a new track", may, false, [this, row] { printChannel (row); });
    menu.addSeparator();
    menu.addItem ("Delete track", ! busy && ! session.isRecording(), false, [this, row] { session.removeTrack (row); say ("Track deleted. Undo brings it back."); });
    menu.showMenuAsync ({});
}

juce::PopupMenu MainView::slotMenu (int row, const juce::String& id)
{
    juce::PopupMenu menu;
    const auto slots = session.slots (row);
    for (int i = 0; i < slots.size(); ++i)
        if (const auto slot = slots[i]; slot.id == id)
        {
            menu.addItem ("Open", slot.loaded, false, [this, row, id] { session.showSlot (row, id); });
            menu.addItem ("On", slot.loaded, slot.on, [this, row, id, on = slot.on] { session.setSlotOn (row, id, ! on); });
            menu.addItem ("VU meters", [this, row, id] { showVu (row, id); });
            menu.addItem ("Move up", i > 0, false, [this, row, id] { session.moveSlot (row, id, -1); });
            menu.addItem ("Move down", i < slots.size() - 1, false, [this, row, id] { session.moveSlot (row, id, 1); });
            menu.addSeparator();
            menu.addItem ("Remove", [this, row, id] { session.removeSlot (row, id); });
        }
    return menu;
}

void MainView::showInserts (int row, juce::Component& near)
{
    const auto slots = session.slots (row);
    if (slots.isEmpty()) return choosePlugin (row, true, near);

    juce::PopupMenu menu;
    presetMenu (menu, row);
    for (auto& slot : slots) menu.addSubMenu (slot.name + (slot.on ? "" : " (off)"), slotMenu (row, slot.id));
    menu.addSeparator();
    menu.addItem ("Add another...", [this, row, safe = juce::Component::SafePointer<juce::Component> (&near)] { if (safe != nullptr) choosePlugin (row, true, *safe); });
    menu.showMenuAsync (juce::PopupMenu::Options().withTargetComponent (near));
}

void MainView::refreshInputs()
{
    const auto before = inputBox.getText();
    inputs = session.inputs();
    inputs.addArray (session.channelInputs (selected));
    inputBox.clear (juce::dontSendNotification);

    for (int i = 0; i < inputs.size(); ++i)
    {
        inputBox.addItem (inputs[i].name, i + 1);
        if (inputs[i].name == before) inputBox.setSelectedId (i + 1, juce::dontSendNotification);
    }
}

void MainView::changeListenerCallback (juce::ChangeBroadcaster*)
{
    if (! session.isRecording()) refreshInputs();
}

bool MainView::keysAreChosen() const
{
    return juce::isPositiveAndBelow (selected, session.tracks.size()) && session.tracks[selected]->isInstrument();
}

void MainView::select (int row)
{
    if (session.isRecording()) return;
    selected = row;
    selectedId = juce::isPositiveAndBelow (row, session.tracks.size()) ? session.tracks[row]->json["id"].toString() : juce::String();
    session.setKeysTrack (row);
    showInput();
    refreshButtons();
    devices.show (row);
    resized();
    reveal (row);
    if (juce::isPositiveAndBelow (row, strips.size()))      // bring its channel into view
        if (const int stripWidth = strips[row]->getWidth(), x = strips[row]->getX(), seen = mixerView.getViewPositionX(); x < seen || x + stripWidth > seen + mixerView.getWidth()) mixerView.setViewPosition (x < seen ? x : x + stripWidth - mixerView.getWidth(), 0);
    repaint();
}

/** Scrolls a track's lane into view, but never while the mouse is down on the timeline: a clip would jump out from under it. */
void MainView::reveal (int row)
{
    if (! juce::isPositiveAndBelow (row, rows.size()) || view.isMouseButtonDown (true)) return;
    const int top = rows[row]->getY(), low = rows[row]->getBottom(), seen = view.getViewPositionY();
    if (top < seen || low > seen + view.getViewHeight()) view.setViewPosition (view.getViewPositionX(), top < seen ? top : juce::jmin (top, low - view.getViewHeight()));
}

/** The input box and meter follow the chosen track's own input. */
void MainView::showInput()
{
    if (keysAreChosen() || ! juce::isPositiveAndBelow (selected, session.tracks.size())) return;
    if (! session.isRecording()) refreshInputs();
    const auto& chosen = session.tracks[selected]->input;
    int found = -1;
    for (int i = 0; i < inputs.size(); ++i) if (chosen.channel == inputs[i].channel && chosen.stereo == inputs[i].stereo && chosen.from == inputs[i].from) found = i;
    inputBox.setSelectedItemIndex (found, juce::dontSendNotification);
    if (found >= 0 && ! session.isRecording()) session.watchInput (inputs[found]);
}

void MainView::applyTheme()
{
    if (auto* look = dynamic_cast<StudioLook*> (&getLookAndFeel())) look->apply();
    const auto& t = theme::now();
    time.setColour (juce::Label::textColourId, tint (t.text));
    for (auto* l : { &message, &inputLabel }) l->setColour (juce::Label::textColourId, tint (t.quiet));
    if (auto* w = getTopLevelComponent()) w->sendLookAndFeelChange();
    refreshButtons();
    devices.show (selected);
    repaint();
}

void MainView::chooseNew()
{
    juce::PopupMenu menu;
    const juce::StringArray starters { "Band", "Beat", "Singer-songwriter", "Podcast" };
    menu.addItem (1, "Keys, drums and vocals");
    for (int i = 0; i < starters.size(); ++i) menu.addItem (i + 2, starters[i]);
    menu.showMenuAsync (juce::PopupMenu::Options().withTargetComponent (newButton), [this, starters] (int choice)
    {
        if (choice > 0) whenSafe ([this, starters, choice]
        {
            selected = 0;
            session.makeNew (choice > 1 ? starters[choice - 2] : juce::String());
            if (auto* w = getTopLevelComponent()) w->setName (session.song.name() + " - " + studioTitle());
            say ("Ready. Choose a sound for each track, or press Record.");
        });
    });
}

void MainView::openFile (const juce::File& f)
{
    selected = 0;
    auto r = session.open (f);
    say (r.wasOk() ? "Opened " + session.song.name() + "." : r.getErrorMessage());
    if (auto* w = getTopLevelComponent(); r.wasOk() && w != nullptr) w->setName (session.song.name() + " - " + studioTitle());
}

void MainView::whenSafe (std::function<void()> action)
{
    if (busy) return;
    if (session.isRecording()) session.stop();
    if (! session.dirty) return action();

    juce::AlertWindow::showYesNoCancelBox (juce::MessageBoxIconType::QuestionIcon, "Save this song first?",
        "It has changes that haven't been saved.", "Save", "Don't save", "Cancel", this,
        juce::ModalCallbackFunction::create ([this, action] (int answer)
        {
            if (answer == 1) save (action);
            else if (answer == 2) { session.dirty = false; action(); }
        }));
}

void MainView::offerRecovery (bool askedFor)
{
    if (busy || session.isRecording()) return;
    const auto list = SongFile::unsaved();
    if (list.isEmpty()) { if (askedFor) say ("There is no unsaved song to bring back."); return; }

    const auto found = list.getFirst();
    const auto when = found.when.formatted ("%A %B %e at %l:%M %p").replace ("  ", " ");
    juce::AlertWindow::showYesNoCancelBox (juce::MessageBoxIconType::QuestionIcon, "Bring back \"" + found.name + "\"?",
        "Music Lab Studio stopped before this song was saved. It was last kept on " + when + "."
            + (list.size() > 1 ? "\n\n" + juce::String (list.size() - 1) + " older " + (list.size() == 2 ? "song is" : "songs are") + " waiting too, under File > Recover Unsaved Song." : juce::String()),
        "Bring it back", "Delete it", "Not now", this,
        juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (this), found] (int answer)
        {
            if (safe == nullptr || answer == 0) return;
            if (answer == 2)
            {
                juce::AlertWindow::showOkCancelBox (juce::MessageBoxIconType::WarningIcon, "Delete \"" + found.name + "\" for good?", "Its recordings go with it. This can't be undone.", "Delete", "Keep it", safe,
                    juce::ModalCallbackFunction::create ([safe, found] (int sure) { if (sure == 1) SongFile::discard (found.folder); if (safe != nullptr && sure == 1) safe->say ("Deleted " + found.name + "."); }));
                return;
            }
            safe->whenSafe ([safe, found]
            {
                if (safe == nullptr) return;
                safe->selected = 0;
                const auto r = safe->session.recover (found.folder);
                if (auto* w = safe->getTopLevelComponent(); r.wasOk() && w != nullptr) w->setName (safe->session.song.name() + " - " + studioTitle());
                safe->say (r.wasOk() ? found.name + " is back. Save it to keep it." : r.getErrorMessage());
            });
        }));
}

void MainView::save (std::function<void()> then)
{
    const auto name = juce::File::createLegalFileName (session.song.name()) + ".mlab.zip";
    chooser = std::make_unique<juce::FileChooser> ("Save the song", juce::File::getSpecialLocation (juce::File::userMusicDirectory).getChildFile (name), "*.zip");
    chooser->launchAsync (juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::warnAboutOverwriting,
        [this, then] (const juce::FileChooser& c)
        {
            if (c.getResult() == juce::File()) return;
            auto r = session.save (c.getResult());
            say (r.wasOk() ? "Saved " + c.getResult().getFileName() + "." : r.getErrorMessage());
            if (r.wasOk() && then) then();
        });
}

void MainView::exportSong (int ceiling)
{
    const auto name = juce::File::createLegalFileName (session.song.name()) + (ceiling ? juce::String (ceiling) + "dBTP.wav" : juce::String (".wav"));
    chooser = std::make_unique<juce::FileChooser> ("Export the song as a WAV", juce::File::getSpecialLocation (juce::File::userMusicDirectory).getChildFile (name), "*.wav");
    chooser->launchAsync (juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::warnAboutOverwriting,
        [this, ceiling] (const juce::FileChooser& c)
        {
            if (c.getResult() == juce::File()) return;
            juce::String report;
            working ([&]
            {
                const auto result = session.exportWav (c.getResult(), ceiling);
                if (result.wasOk()) report = Session::measureMix (c.getResult());
                return result;
            }, "Exporting", "WAV exported.");
            if (report.isNotEmpty()) say ("Exported " + c.getResult().getFileName() + "  •  " + report);
        });
}

/** Every connected keyboard with an on switch, a light and the last note it sent. */
struct KeyboardList : juce::Component, private juce::Timer
{
    explicit KeyboardList (Session& s) : session (s)
    {
        addAndMakeVisible (again);
        again.onClick = [this] { session.lookForKeyboards(); };
        startTimerHz (20);
        setSize (440, 280);
        timerCallback();
    }

    void timerCallback() override
    {
        const auto now = session.keyboards();
        bool same = now.size() == switches.size();
        for (int i = 0; same && i < now.size(); ++i) same = switches[i]->getButtonText() == now[i].name;
        list = now;

        if (! same)
        {
            switches.clear();
            for (auto& k : list)
            {
                auto* b = switches.add (new juce::ToggleButton (k.name));
                b->setToggleState (k.on, juce::dontSendNotification);
                b->onClick = [this, b, name = k.name] { session.setKeyboardOn (name, b->getToggleState()); };
                addAndMakeVisible (b);
            }
            resized();
        }
        repaint();
    }

    void resized() override
    {
        auto r = getLocalBounds().reduced (18);
        again.setBounds (r.removeFromBottom (32).removeFromLeft (110));
        r.removeFromTop (34);
        for (auto* b : switches) b->setBounds (r.removeFromTop (34).withTrimmedRight (110));
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        g.fillAll (tint (t.panel));
        g.setColour (tint (t.quiet));
        g.setFont (juce::FontOptions (14.0f));
        g.drawFittedText (list.isEmpty() ? "No MIDI keyboard found. Plug one in and it appears here by itself." : "Play a key: its light flashes and the note shows here.",
                          getLocalBounds().reduced (18).removeFromTop (28), juce::Justification::centredLeft, 2);

        for (int i = 0; i < juce::jmin (list.size(), switches.size()); ++i)
        {
            auto r = switches[i]->getBounds().withX (getWidth() - 118).withWidth (100);
            const auto& k = list.getReference (i);
            g.setColour (tint (t.text));
            if (k.lastNote >= 0) g.drawText (juce::MidiMessage::getMidiNoteName (k.lastNote, true, true, 4), r.removeFromLeft (60), juce::Justification::centredRight);
            g.setColour (k.secondsSinceNote < 0.25 ? theme::green : tint (t.line));
            g.fillEllipse (juce::Rectangle<float> (12, 12).withCentre ({ (float) getWidth() - 28, (float) r.getCentreY() }));
        }
    }

    Session& session;
    juce::Array<Session::Keyboard> list;
    juce::OwnedArray<juce::ToggleButton> switches;
    juce::TextButton again { "Look again" };
};

void MainView::showKeyboards()
{
    juce::DialogWindow::LaunchOptions o;
    o.content.setOwned (new KeyboardList (session));
    o.dialogTitle = "MIDI keyboards";
    o.dialogBackgroundColour = tint (theme::now().panel);
    o.componentToCentreAround = this;
    o.useNativeTitleBar = true;
    o.resizable = false;
    midiWindow = o.launchAsync();
}

void MainView::showAudioSettings()
{
    session.stopHearing(); refreshButtons();
    auto* panel = new juce::AudioDeviceSelectorComponent (session.getEngine().getDeviceManager().deviceManager, 0, 256, 1, 256, false, false, false, false);
    panel->setSize (560, 520);
    juce::DialogWindow::LaunchOptions o;
    o.content.setOwned (panel);
    o.dialogTitle = "Audio settings";
    o.dialogBackgroundColour = tint (theme::now().panel);
    o.componentToCentreAround = this;
    o.useNativeTitleBar = true;
    o.resizable = false;
    o.launchAsync();
}

void MainView::toggleRecord()
{
    if (busy) return;
    if (session.isRecording()) { session.stop(); return; }

    // With nothing armed, Record arms the track you're on.
    if (session.armedCount() == 0 && juce::isPositiveAndBelow (selected, session.tracks.size())) session.setArmed (selected, true);

    if (session.armedCount() > 0)
    {
        const auto r = session.recordArmed();
        refreshButtons();
        for (int i = 0; i < session.tracks.size(); ++i) if (r.wasOk() && (bool) session.tracks[i]->json["armed"]) { reveal (i); break; }       // watch the take being drawn
        if (r.failed()) say (inputs.isEmpty() && ! keysAreChosen() ? juce::String ("Open Audio settings and choose your interface as the input.") : r.getErrorMessage());
        return;
    }

    const int i = inputBox.getSelectedItemIndex();
    if (! juce::isPositiveAndBelow (i, inputs.size()))
        return say (inputs.isEmpty() ? "Open Audio settings and choose your interface as the input." : "Choose an input to record from first.");

    if (auto r = session.record (selected, inputs[i]); r.failed()) say (r.getErrorMessage());
    else reveal (juce::isPositiveAndBelow (selected, session.tracks.size()) && ! session.tracks[selected]->isInstrument() ? selected : session.tracks.size() - 1);
    refreshButtons();
}

static void pluginPrompt (MainView& view, juce::String title, juce::String initial, std::function<void (juce::String)> accept)
{
    auto* box = new juce::AlertWindow (title, {}, juce::MessageBoxIconType::NoIcon, &view);
    box->addTextEditor ("value", initial);
    box->addButton ("OK", 1, juce::KeyPress (juce::KeyPress::returnKey));
    box->addButton ("Cancel", 0, juce::KeyPress (juce::KeyPress::escapeKey));
    box->enterModalState (true, juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (&view), box, accept] (int answer)
    {
        if (safe && answer == 1) accept (box->getTextEditorContents ("value").trim());
    }), true);
}

void MainView::presetMenu (juce::PopupMenu& menu, int row, juce::String filter)
{
    const auto folder = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
        .getChildFile ("Application Support/Music Lab Studio/Insert Presets");
    auto safe = juce::Component::SafePointer<MainView> (this);
    auto save = [safe, folder, row] (juce::String id, juce::String label)
    {
        if (! safe || safe->busy) return;
        const auto data = safe->session.captureChain (row, id);
        if (! data.size()) return safe->say ("Open all the effects before saving this preset.");
        pluginPrompt (*safe, "Name this insert preset", label, [safe, folder, data] (juce::String value)
        {
            const auto name = juce::File::createLegalFileName (value).substring (0, 80);
            if (name.isEmpty()) return safe->say ("Enter a preset name.");
            if (auto r = folder.createDirectory(); r.failed()) return safe->say (r.getErrorMessage());
            const auto file = folder.getNonexistentChildFile (name, ".json");
            safe->say (file.replaceWithText (juce::JSON::toString (data)) ? "Saved " + file.getFileNameWithoutExtension() : "Could not save the preset.");
        });
    };
    juce::PopupMenu singles, saved;
    for (auto& device : session.devices (row))
        if (! device.sound && device.plugin != nullptr)
            singles.addItem (device.name, [save, id = device.id, name = device.name] { save (id, name); });
    if (filter.isEmpty() && singles.getNumItems())
    {
        menu.addSubMenu ("Save effect preset", singles);
        menu.addItem ("Save insert chain…", [save] { save ({}, "My chain"); });
    }
    auto files = folder.findChildFiles (juce::File::findFiles, false, "*.json");
    files.sort();
    for (auto file : files)
        if(file.getFileNameWithoutExtension().containsIgnoreCase(filter)) saved.addItem (file.getFileNameWithoutExtension(), [safe, file, row]
        {
            if (! safe || safe->busy || safe->session.isRecording()) return;
            safe->busy = true;
            safe->refreshButtons();
            safe->say ("Loading " + file.getFileNameWithoutExtension() + "…");
            safe->session.appendChain (row, juce::JSON::parse (file), [safe] (juce::Result r)
            {
                if (! safe) return;
                safe->busy = false;
                safe->refreshButtons();
                safe->say (r.wasOk() ? "Preset added after the existing inserts. Undo removes it." : r.getErrorMessage());
            });
        });
    if (saved.getNumItems())
    {
        menu.addSubMenu ("Saved inserts and chains", saved);
        menu.addItem ("Manage presets in Finder", [folder] { folder.revealToUser(); });
    }
    menu.addSeparator();
}

void MainView::choosePlugin (int row, bool asEffect, juce::Component& near, juce::String filter)
{
    juce::PopupMenu menu, plugins, units, favorites, editStars, vstStars, auStars;
    const auto files = session.catalog();
    const auto presets = abletonReady ? session.ableton.presets() : juce::Array<AbletonLibrary::Preset>();
    const int firstPreset = files.size() + 1;
    auto safe = juce::Component::SafePointer<MainView> (this);
    if (!asEffect && juce::String("Music Lab Modular Monument 55").containsIgnoreCase(filter))
        menu.addItem ("Music Lab Modular / Monument 55", [safe,row] {
            if (!safe || safe->busy || safe->session.isRecording() || !safe->session.has(row)) return;
            auto result=safe->session.loadAbleton(row,"Studio/Monument 55");
            if(result.wasOk())monumentUI::open(safe->session,row,*safe);
            safe->say(result.wasOk() ? "Monument 55 ready. Use Devices for oscillator, filter and CV controls." : result.getErrorMessage());
            safe->grabKeyboardFocus();
        });
    menu.addItem (asEffect ? "Search effects and chains…" : "Search instruments and sounds…", [safe, row, asEffect, filter]
    {
        if (! safe) return;
        pluginPrompt (*safe, asEffect ? "Search effects and saved chains" : "Search instruments and library sounds", filter, [safe, row, asEffect] (juce::String text)
        {
            if (safe->session.has (row)) safe->choosePlugin (row, asEffect, *safe, text.trim());
        });
    });
    if (filter.isNotEmpty())
    {
        menu.addSectionHeader ("Results for “" + filter + "”");
        menu.addItem ("Show all plugins", [safe, row, asEffect] { if (safe && safe->session.has (row)) safe->choosePlugin (row, asEffect, *safe); });
    }
    for (int i = 0; i < files.size(); ++i)
    {
        const auto item = files[i];
        if (filter.isNotEmpty() && ! item.name.containsIgnoreCase (filter)) continue;
        const auto name = item.name + (item.au ? "  ·  AU" : "  ·  VST3");
        if (item.favorite) favorites.addItem (i + 1, name);
        (item.au ? units : plugins).addItem (i + 1, item.name);
        (item.au ? auStars : vstStars).addItem (item.name, true, item.favorite, [safe, item]
        {
            if (! safe) return;
            safe->session.favorite (item.identifier, ! item.favorite);
            safe->say (item.name + (item.favorite ? " removed from favorites." : " added to favorites."));
        });
    }
    const int beforeResults=menu.getNumItems();
    if (asEffect && row!=masterRow)
    {
        juce::PopupMenu builtIn;
        for (auto* type : InsertUnit::types)
        {
            const auto label=InsertUnit::nameOf(type);
            juce::String tags=label;
            if(type==InsertUnit::fetType)tags+=" compressor limiter";
            if(type==InsertUnit::tubeType)tags+=" preamp valve";
            if(type==InsertUnit::ampType)tags+=" amplifier cabinet microphone";
            if(!tags.containsIgnoreCase(filter))continue;
            builtIn.addItem(label,session.canAddUnit(row,type),false,[safe,row,type]{
                if(!safe || safe->busy || !safe->session.canAddUnit(row,type))return;
                if(safe->session.addUnit(row,type))
                    safe->showRack(row,safe->session.devices(row).getLast().id);
            });
        }
        if(builtIn.getNumItems())menu.addSubMenu("Music Lab effects",builtIn);
    }
    if (favorites.getNumItems()) menu.addSubMenu ("Favorites", favorites);
    if (plugins.getNumItems()) { menu.addSubMenu ("VST3", plugins); editStars.addSubMenu ("VST3", vstStars); }
    if (units.getNumItems()) { menu.addSubMenu ("Audio Units", units); editStars.addSubMenu ("Audio Units", auStars); }
    if (! units.getNumItems() && filter.isEmpty()) menu.addItem (-1, "No compatible Audio Units registered", false);
    if (editStars.getNumItems()) menu.addSubMenu ("Edit favorites", editStars);
    if (asEffect) presetMenu (menu, row, filter);
    if(asEffect && beforeResults==menu.getNumItems())menu.addItem(-1,"No matching effects or chains",false);

    if (! asEffect && session.at (row).isInstrument())
    {
        std::map<juce::String, juce::PopupMenu> groups;
        for (int i = 0; i < presets.size(); ++i)
        {
            const auto& p=presets.getReference(i);
            if((p.group+" "+p.name).containsIgnoreCase(filter))groups[p.group].addItem(firstPreset+i,p.name);
        }

        menu.addSectionHeader ("Ableton sounds");
        if (groups.empty()) menu.addItem (-1, filter.isNotEmpty() ? "No matching library sounds" : abletonReady ? "No Ableton Live library on this Mac" : "Still looking through your Ableton library...", false);
        if (auto kits = groups.find ("Drum kits"); kits != groups.end()) { menu.addSubMenu (kits->first, kits->second); groups.erase (kits); }
        for (auto& [name, sounds] : groups) menu.addSubMenu (name, sounds);
    }

    menu.showMenuAsync (juce::PopupMenu::Options().withTargetComponent (near), [this, safe, row, files, presets, asEffect, firstPreset] (int choice)
    {
        if (! safe || choice <= 0 || busy || session.isRecording() || ! session.has (row)) return;

        if (choice >= firstPreset)
        {
            const auto p = presets[choice - firstPreset];
            const auto r = session.loadAbleton (row, p.library + "/" + p.path);
            say (r.wasOk() ? p.name + " is ready to play. Live's own effects aren't included, so it can sound plainer than in Live." : p.name + ": " + r.getErrorMessage());
            grabKeyboardFocus();
            return;
        }

        const auto file = files[choice - 1];
        busy = true;
        refreshButtons();
        say ("Checking " + file.name + "...");
        session.loadInstalled (row, file, asEffect, [this, safe, row, file, asEffect] (juce::Result r)
        {
            if (! safe) return;
            busy = false;
            refreshButtons();
            say (r.wasOk() ? file.name + (row == masterRow ? " is on the master." : " is on the track.") : file.name + ": " + r.getErrorMessage());
            if (r.failed() || ! session.has (row)) return;
            if (rack != nullptr)                // its screen appears there
            {
                select (row);
                if (const auto slots = session.slots (row); asEffect && ! slots.isEmpty()) rack->view.reveal (slots.getLast().id);
                return;
            }
            if (devices.isVisible())            // its controls are already in the chain
            {
                select (row);
                if (const auto slots = session.slots (row); asEffect && ! slots.isEmpty()) devices.reveal (slots.getLast().id);
                return;
            }
            if (const auto slots = session.slots (row); (asEffect || ! session.at (row).isInstrument()) && ! slots.isEmpty()) session.showSlot (row, slots.getLast().id);
            else session.showPlugin (row);
        });
    });
}

/** The letter keys as a piano, the way most music apps lay it out. */
bool MainView::keyStateChanged (bool)
{
    static const juce::String keys ("awsedftgyhujkolp");
    const auto mods = juce::ModifierKeys::getCurrentModifiers();
    const bool typing = dynamic_cast<juce::TextEditor*> (juce::Component::getCurrentlyFocusedComponent()) != nullptr;
    const bool mayPlay = !(liveStage && liveStage->active) && ! typing && keysAreChosen() && ! busy && ! mods.isCommandDown() && ! mods.isCtrlDown() && ! mods.isAltDown();
    const bool drums = keysAreChosen() && (session.tracks[selected]->json["instrument"] == "drums" || session.tracks[selected]->ableton.contains ("Drum"));
    bool used = false;

    for (int i = 0; i < keys.length(); ++i)
    {
        const int code = keys[i];
        const bool down = juce::KeyPress::isKeyCurrentlyDown (code) || juce::KeyPress::isKeyCurrentlyDown (juce::CharacterFunctions::toUpperCase ((juce::juce_wchar) code));
        const auto playing = keysDown.find (code);

        if (down && playing == keysDown.end() && mayPlay)
        {
            const int note = juce::jlimit (0, 127, (drums ? 36 : 60) + 12 * octave + i);
            keysDown[code] = note;
            session.playKey (note, 0.8f, true);
            used = true;
        }
        else if (! down && playing != keysDown.end())
        {
            session.playKey (playing->second, 0, false);
            keysDown.erase (playing);
            used = true;
        }
    }
    return used;
}

bool MainView::keyPressed (const juce::KeyPress& k)
{
    if (busy) return false;
    if(k.isKeyCode(juce::KeyPress::escapeKey) && !hasKeyboardFocus(false)){grabKeyboardFocus();return true;}
    if(k.isKeyCode(juce::KeyPress::F6Key)){
        if(layouts[0].hasKeyboardFocus(false)) playButton.grabKeyboardFocus();
        else if(playButton.hasKeyboardFocus(false) && settingsButton.isEnabled()) settingsButton.grabKeyboardFocus();
        else layouts[0].grabKeyboardFocus();
        return true;
    }
    if(liveStage && liveStage->active)return false;
    // Before the piano roll, whose arrows move notes
    const auto held = k.getModifiers().withoutMouseButtons();
    if (held == juce::ModifierKeys (juce::ModifierKeys::altModifier))
    {
        if (k.isKeyCode (juce::KeyPress::rightKey) || k.isKeyCode (juce::KeyPress::leftKey)) { goToMarker (k.isKeyCode (juce::KeyPress::rightKey) ? 1 : -1); return true; }
        if (k.isKeyCode (juce::KeyPress::returnKey)) { if (! session.isRecording()) goTo (session.song.lengthSeconds()); return true; }
    }
    if (rollOpen && roll.handleKey (k)) return true;
    if (! k.getModifiers().isAnyModifierKeyDown() && keysAreChosen())
    {
        if (k.isKeyCode ('z') || k.isKeyCode ('Z')) { octave = juce::jmax (-3, octave - 1); return true; }
        if (k.isKeyCode ('x') || k.isKeyCode ('X')) { octave = juce::jmin (3, octave + 1); return true; }
        if (juce::String ("awsedftgyhujkolp").containsChar (juce::CharacterFunctions::toLowerCase (k.getTextCharacter()))) return true;     // played in keyStateChanged
    }
    const auto command = [&] (int key, bool shift = false) { return k == juce::KeyPress (key, juce::ModifierKeys::commandModifier | (shift ? juce::ModifierKeys::shiftModifier : 0), 0); };
    if (command ('z', true) || command ('Z', true))     { travel (true); return true; }
    if (command ('z'))                                  { travel (false); return true; }
    if (command ('e'))                                  { splitButton.triggerClick(); return true; }
    if (command ('a'))                                  { chooseAllClips(); return true; }
    if (command ('d', true) || command ('D', true))     { duplicateTrack (selected); return true; }
    for (const int way : { -1, 1 })
        if (k == juce::KeyPress (way < 0 ? juce::KeyPress::upKey : juce::KeyPress::downKey, juce::ModifierKeys::commandModifier | juce::ModifierKeys::altModifier, 0)) { moveTrack (selected, selected + way); return true; }
    // Shift turns [ into { on many keyboards.
    if (held.isCommandDown() && ! held.isAltDown())
    {
        const bool open = k.isKeyCode ('[') || k.isKeyCode ('{'), close = k.isKeyCode (']') || k.isKeyCode ('}');
        if (open || close) { if (held.isShiftDown()) fadeChosen (open); else trimChosen (open); return true; }
    }
    if (command ('f', true) || command ('F', true))     { crossfadeChosen(); return true; }
    if (command ('f'))                                  { editFades(); return true; }
    if (command ('i', true) || command ('I', true))     { chooseImport(); return true; }
    if (k == juce::KeyPress ('a', juce::ModifierKeys::commandModifier | juce::ModifierKeys::altModifier, 0)) { addAudio.triggerClick(); return true; }
    if (k == juce::KeyPress ('s', juce::ModifierKeys::commandModifier | juce::ModifierKeys::altModifier, 0)) { addInstrument.triggerClick(); return true; }
    if (k == juce::KeyPress ('m'))                      { dropMarker(); return true; }
    if (command ('j'))                                  { joinChosen(); return true; }
    if (command ('d'))                                  { copyButton.triggerClick(); return true; }
    if (command ('c', true) || command ('C', true))     { consoleButton.triggerClick(); return true; }
    if (command ('n', true) || command ('N', true))     { scoreButton.triggerClick(); return true; }
    if (command ('c') || command ('x'))
    {
        copyChosen();
        if (command ('x') && session.clip (selected, chosenClip).isObject()) deleteButton.triggerClick();
        return true;
    }
    if (command ('v'))
    {
        pasteCopied (selected, snap (session.position() / session.song.secondsPerBeat(), {}));
        return true;
    }
    if (command ('l'))                                  { toggleLoop(); return true; }
    if (command ('=') || command ('+', true))           { zoomIn.triggerClick(); return true; }
    if (command ('-'))                                  { zoomOut.triggerClick(); return true; }
    if (k == juce::KeyPress::deleteKey || k == juce::KeyPress::backspaceKey)    { deleteButton.triggerClick(); return true; }
    if (k == juce::KeyPress::spaceKey)                                          { playButton.triggerClick(); return true; }
    if (k == juce::KeyPress ('r'))                                              { recordButton.triggerClick(); return true; }
    if (const int way = k.isKeyCode (juce::KeyPress::rightKey) ? 1 : k.isKeyCode (juce::KeyPress::leftKey) ? -1 : 0; way != 0 && ! session.isRecording())
    {
        const Scale scale (*this);          // by the grid, or by a bar with Shift
        const double steps[] = { scale.bar, scale.beat, scale.beat / 2, scale.beat / 4, scale.beat / 16 };
        const double by = k.getModifiers().isShiftDown() ? scale.bar : steps[juce::jlimit (0, 4, snapBox.getSelectedItemIndex())], now = session.position() / by;
        session.setPosition ((way > 0 ? std::floor (now + 1.001) : std::ceil (now - 1.001)) * by);
        if (! sees (session.position())) scrollTo (session.position() - scale.total / zoom / 2);
        drawFrame();
        return true;
    }
    if (k == juce::KeyPress::returnKey)                                         { startButton.triggerClick(); return true; }
    if (k == juce::KeyPress ('s', juce::ModifierKeys::commandModifier, 0))      { saveButton.triggerClick(); return true; }
    if (k == juce::KeyPress ('o', juce::ModifierKeys::commandModifier, 0))      { openButton.triggerClick(); return true; }
    return false;
}

void MainView::mouseDown (const juce::MouseEvent& e)
{
    grabKeyboardFocus();
    const auto lane = rulerArea.withTrimmedLeft (headWidth);
    onRuler = lane.contains (e.getPosition());
    loopEdge = 0;
    if (! onRuler || busy || session.isRecording()) return;

    const Scale scale (*this);
    if (e.mods.isPopupMenu()) { onRuler = false; showTimelineMenu (-1, scale.at (e.x - lane.getX()) / scale.beat); return; }
    if (const auto l = session.loop(); l.on)
        for (const int edge : { -1, 1 })
            if (std::abs (scale.x (lane, (edge < 0 ? l.start : l.end) * scale.beat) - e.position.x) < 6) loopEdge = edge;
    mouseDrag (e);
}

void MainView::mouseDrag (const juce::MouseEvent& e)
{
    if (! onRuler || busy || session.isRecording()) return;
    const Scale scale (*this);
    if (loopEdge != 0)
    {
        auto l = session.loop();
        const double at = snap (scale.at (e.x - rulerArea.getX() - headWidth) / scale.beat, e.mods);
        if (loopEdge < 0) l.start = juce::jmin (at, l.end - 0.25); else l.end = juce::jmax (at, l.start + 0.25);
        session.setLoop (l);
        repaint();
        return;
    }
    beginDragAutoRepeat (30);
    head.setScrubbing (true);
    scrub (e.position.x - (float) (rulerArea.getX() + headWidth), e.mods);
}

void MainView::mouseUp (const juce::MouseEvent&)
{
    onRuler = false;
    loopEdge = 0;
    head.setScrubbing (false);
}

void MainView::mouseMove (const juce::MouseEvent& e)
{
    const auto lane = rulerArea.withTrimmedLeft (headWidth);
    bool edge = false;
    if (const auto l = session.loop(); l.on && lane.contains (e.getPosition()))
        for (const double beat : { l.start, l.end })
            if (const Scale scale (*this); std::abs (scale.x (lane, beat * scale.beat) - e.position.x) < 6) edge = true;
    setMouseCursor (edge ? juce::MouseCursor::LeftRightResizeCursor : juce::MouseCursor::NormalCursor);
}

void MainView::timerCallback()
{
    tickSurface();
    const bool typing = dynamic_cast<juce::TextEditor*> (juce::Component::getCurrentlyFocusedComponent()) != nullptr;
    if (std::exchange (wasTyping, typing) != typing) menusOld = true;
    if (menusOld && ! juce::ModifierKeys::getCurrentModifiers().isAnyMouseButtonDown()) { menusOld = false; menuItemsChanged(); }      // not on every step of a fader

    session.followTakes();
    if (session.isPlaying() && !session.isRecording()) session.followPass(session.position()/session.song.secondsPerBeat());
    else if (session.pass.active()) session.finishPass();
    const double beat=session.heard()/session.song.secondsPerBeat();
    deck->tick();
    for (auto* row:rows) row->controls.motor(beat);
    for (auto* strip:strips) strip->motor(beat);
    if (master && consoleOpen) master->updateBank();
    drawFrame();                        // screens that are asleep or hidden send no frames
    const double t = session.position();
    if (session.isRecording() && session.punchLoop && t >= session.loop().end * session.song.secondsPerBeat())
        session.stop();
    const auto phase=t/session.song.secondsPerBeat();
    if(!reducedMotion && jog.beat!=phase){ jog.beat=phase; jog.repaint(); }
    time.setText (placeName (clock.shown()), juce::dontSendNotification);

    // Stop by itself a moment after the last clip, unless a take is running.
    if (session.isPlaying() && ! session.isRecording() && ! busy && ! session.loop().on && session.song.lengthSeconds() > 0 && t > session.song.lengthSeconds() + 2.0)
    {
        session.stop();
        session.rewind();
    }

    repaint (midiLight.expanded (2));
    level = juce::jmax (session.inputLevelDb(), level - 1.5f);
    if (juce::isPositiveAndBelow (selected, session.tracks.size()))         // an input that is a channel shows that channel
        for (auto* tr : session.tracks)
            if (const auto& from = session.tracks[selected]->input.from; from.isNotEmpty() && tr->json["id"].toString() == from) level = juce::jmax (tr->levels.left, tr->levels.right);
    repaint (meterArea);
    for (auto* tr : session.tracks) tr->levels.update();
    session.masterLevels.update(float(juce::Decibels::gainToDecibels(session.masterVolume())));
    session.readProbes();
    if (mixerView.isVisible()) { for (auto* s : strips) s->showLevels(); if (master != nullptr) master->showLevels(); }
    if (vu != nullptr)
    {
        // Above the plugins' own windows, but not above other apps
        if (const bool front = juce::Process::isForegroundProcess(); isShowing() && vu->isAlwaysOnTop() != front) vu->setAlwaysOnTop (front);
        vu->view.tick();
    }
    for (auto* r : rows) r->repaint (r->meterArea());
    if (mixerView.isVisible()) { for (auto* s : strips) s->repaint (s->meterArea()); if (master != nullptr) master->repaint (master->meterArea()); }
    devices.tick();

    if (session.isRecording()) for (auto* r : rows) r->repaint (r->getLocalBounds().withTrimmedLeft (headWidth));      // the take grows
}

void MainView::paint (juce::Graphics& g)
{
    const auto& t = theme::now();
    g.fillAll (tint (t.back));
    if(consoleOpen){
        auto free=mixerView.getBounds().withTrimmedLeft(strips.size()*consoleWidth+46);
        studioFinish::blank(g,free.reduced(2).toFloat());
    }

    g.setColour (tint (t.rowB));
    g.fillRoundedRectangle (displayArea.toFloat(), 2.0f);
    g.setColour (tint (t.line));
    g.drawRoundedRectangle (displayArea.toFloat().reduced (0.5f), 2.0f, 1.0f);

    double since = 1.0e9;
    bool any = false;
    for (auto& k : session.keyboards()) if (k.on) { any = true; since = juce::jmin (since, k.secondsSinceNote); }
    g.setColour (since < 0.2 ? theme::green : any ? tint (t.quiet) : tint (t.line).withAlpha (0.5f));
    g.fillEllipse (midiLight.toFloat());
    g.setColour (tint (t.line));

    if (inputBox.isVisible())
    {
        g.fillRoundedRectangle (meterArea.toFloat(), 2.0f);
        const float amount = juce::jlimit (0.0f, 1.0f, (level + 60.0f) / 60.0f);
        g.setColour (level > -1.0f ? theme::red : theme::green);
        g.fillRoundedRectangle (meterArea.toFloat().withWidth (amount * (float) meterArea.getWidth()), 2.0f);
    }

    if (consoleOpen) return;
    g.setColour (tint (t.ruler));
    g.fillRect (rulerArea);
    g.setColour (tint (t.quiet));
    g.setFont (juce::FontOptions (13.0f));
    g.drawText (juce::String (rows.size()) + (rows.size() == 1 ? " track" : " tracks"), rulerArea.withWidth (headWidth).withTrimmedLeft (12), juce::Justification::centredLeft);

    const Scale scale (*this);
    const auto lane = rulerArea.withTrimmedLeft (headWidth);
    {
        juce::Graphics::ScopedSaveState state (g);
        g.reduceClipRegion (lane);
        const int step = juce::jmax (1, (int) std::ceil (32.0 / (scale.bar * scale.perSecond)));
        for (int bar = (int) (scale.start / scale.bar) / step * step; scale.x (lane, bar * scale.bar) < (float) lane.getRight(); bar += step)
        {
            const float x = scale.x (lane, bar * scale.bar);
            g.setColour (tint (t.bar));
            g.fillRect (x, (float) lane.getY(), 1.0f, (float) lane.getHeight());
            g.setColour (tint (t.text));
            g.setFont (juce::FontOptions (12.0f, juce::Font::bold));
            g.drawText (juce::String (bar + 1), (int) x + 5, lane.getY(), 40, lane.getHeight(), juce::Justification::centredLeft);
        }
        if (auto* markers = session.song.project["markers"].getArray())
            for (int i = 0; i < markers->size(); ++i)
            {
                const auto marker = (*markers)[i];
                const int x = juce::roundToInt (scale.x (lane, SongFile::number (marker, "b", 0) * scale.beat));
                const int next = i + 1 == markers->size() ? lane.getRight() : juce::roundToInt (scale.x (lane, SongFile::number ((*markers)[i+1], "b", 0) * scale.beat));
                const int w = juce::jlimit (1, 108, next - x - 1);
                g.setColour (theme::on);
                g.fillRect (x, lane.getY(), w, 16);
                g.setColour (juce::Colours::black);
                g.drawText (marker["name"].toString(), x + 4, lane.getY(), juce::jmax (0, w - 6), 16, juce::Justification::centredLeft);
            }
        if (const auto l = session.loop(); l.on)
        {
            const auto band = juce::Rectangle<float>::leftTopRightBottom (scale.x (lane, l.start * scale.beat), (float) lane.getBottom() - 9, scale.x (lane, l.end * scale.beat), (float) lane.getBottom() - 2);
            g.setColour (theme::on.withAlpha (0.75f));
            g.fillRect (band);
            g.setColour (theme::on);
            g.fillRect (band.withWidth (3).withTop ((float) lane.getY()));
            g.fillRect (band.withLeft (band.getRight() - 3).withTop ((float) lane.getY()));
        }
    }
    g.setColour (tint (t.accent));
    g.fillRect (rulerArea.withTop (rulerArea.getBottom() - 2));
}

void MainView::saveSizes()
{
    auto file = deck->file().getSiblingFile ("workspace-sizes.txt");
    file.getParentDirectory().createDirectory();
    juce::StringArray values;
    for (auto size : sizes) values.add (juce::String (size));
    file.replaceWithText (values.joinIntoString (" "));
}

void MainView::toggleStage()
{
    if(liveStage && liveStage->active){
        liveStage->leave();liveStage->setVisible(false);
        grabKeyboardFocus();refreshButtons();return;
    }
    if(busy || session.isRecording()) {say("Stop the take before opening Live stage.");return;}
    for(auto& key:keysDown)session.playKey(key.second,0,false);
    keysDown.clear();
    if(!liveStage) {
        liveStage=std::make_unique<LiveStage>(*this);
        liveStage->onExit=[this]{toggleStage();};
        addChildComponent(*liveStage);
    }
    liveStage->setBounds(getLocalBounds());liveStage->setVisible(true);
    liveStage->toFront(true);liveStage->enter();
}

void MainView::applyLayout (int index)
{
    if(liveStage && liveStage->active)toggleStage();
    workspace = index;
    for (int i=0; i<5; ++i) layouts[i].setToggleState (i == index, juce::dontSendNotification);
    panelSize.setValue (sizes[index], juce::dontSendNotification);
    mixerOpen = false;
    if (index == 0 || index == 2)
    {
        consoleOpen = false;
        showNotes (index == 0 && choseNotes());
        if (index == 0 && !rollOpen) say ("Select a MIDI clip and press Compose to edit notes.");
        return;
    }
    auto set = [] (juce::Button& b, bool state) { b.setToggleState (state, juce::dontSendNotification); };
    set (deck->faders, index == 1);
    set (deck->patch, false);
    set (deck->returns, false);
    set (deck->meters, index != 3);
    set (deck->listen, index == 4);
    set (deck->dock, index == 3 && !rack);
    showConsole (true);
}

void MainView::resized()
{
    if(liveStage)liveStage->setBounds(getLocalBounds());
    auto r = getLocalBounds().reduced (12);
    auto top = r.removeFromTop (40);
    const auto row = [&top] (std::initializer_list<juce::Component*> group, int wide)
    {
        for (auto* c : group) { c->setBounds (top.removeFromLeft (wide)); top.removeFromLeft (4); }
        top.removeFromLeft (12);
    };
    row ({ &newButton, &openButton, &saveButton, &exportButton }, 38);
    row ({ &undoButton, &redoButton }, 38);
    row ({ &startButton, &playButton, &recordButton, &clickButton, &loopButton }, 38);
    jog.setBounds(top.removeFromLeft(40)); top.removeFromLeft(4);
    audioButton.setBounds (top.removeFromRight (38)); top.removeFromRight (4);
    midiButton.setBounds (top.removeFromRight (38));
    midiLight = top.removeFromRight (18).withSizeKeepingCentre (10, 10); top.removeFromRight (4);
    themeBox.setBounds (top.removeFromRight (54)); top.removeFromRight (12);

    // The input goes on the same line where there's room, and under it in a narrow window.
    auto bar = top;
    if (getWidth() < 1180)
    {
        displayArea = top.removeFromLeft (170);
        r.removeFromTop (6);
        bar = r.removeFromTop (32);
    }
    else
    {
        displayArea = bar.removeFromLeft (170);
        bar.removeFromLeft (12);
    }
    time.setBounds (displayArea);

    if (keysAreChosen() || ! inputBox.isVisible())
        inputLabel.setBounds (bar);
    else
    {
        auto meter = bar.removeFromRight (90);
        meterArea = meter.withSizeKeepingCentre (meter.getWidth(), 10);
        bar.removeFromRight (10);
        inputLabel.setBounds (bar.removeFromLeft (90));
        inputBox.setBounds (bar.withWidth (juce::jmin (300, bar.getWidth())).withSizeKeepingCentre (juce::jmin (300, bar.getWidth()), 32));
    }
    const bool shortWindow = getHeight() < 600;      // the console's strips need the height more than the workspace bar does
    r.removeFromTop (shortWindow ? 4 : 10);

    auto strip = r.removeFromTop (shortWindow ? 26 : 32);
    const int tabWidth=juce::jlimit(79,111,(strip.getWidth()-514)/5);
    for (auto& b : layouts) { b.setBounds (strip.removeFromLeft (tabWidth).reduced (2,0)); }
    hearButton.setBounds(strip.removeFromLeft(112).reduced(2,0));
    resetPanel.setBounds (strip.removeFromRight (72).reduced (2,0));
    foldPanel.setBounds (strip.removeFromRight (122).reduced (2,0));
    const bool expanded = consoleOpen ? deck && deck->dock.getToggleState() && !rack : rollOpen || (mixerOpen && getHeight() > mixerHeight + 300);
    foldPanel.setButtonText (expanded ? "Hide panel" : "Show panel");
    stageButton.setBounds(strip.removeFromLeft(100).reduced(2,0));
    panelSize.setBounds (strip.reduced (5,0));
    panelSize.setEnabled (expanded && (!rollOpen || roll.getParentComponent() == this));
    panelSize.setTitle (consoleOpen ? "Rack width" : "Panel height");
    panelSize.setTooltip (panelSize.getTitle());
    r.removeFromTop (shortWindow ? 2 : 6);
    if (! rollOpen) dockRoll();
    roll.setVisible (rollOpen);
    if (rollOpen && roll.getParentComponent() == this)
    {
        roll.setBounds (r.removeFromBottom (juce::jmin (juce::jlimit (230, sizes[workspace], getHeight() - 370), r.getHeight() - 98)));
        r.removeFromBottom (8);
    }
    auto tools = r.removeFromBottom (44);
    r.removeFromBottom (6);
    for (juce::Component* c : { (juce::Component*) &view, (juce::Component*) &across, (juce::Component*) &head, (juce::Component*) &snapBox, (juce::Component*) &zoomIn, (juce::Component*) &zoomOut, (juce::Component*) &zoomFit,
                                (juce::Component*) &splitButton, (juce::Component*) &copyButton, (juce::Component*) &deleteButton }) c->setVisible (! consoleOpen);
    addChannel.setVisible (consoleOpen);
    tools = tools.withSizeKeepingCentre (tools.getWidth(), 34);
    for (auto* b : { &mixerButton, &consoleButton, &rackButton, &notesButton, &scoreButton, &splitButton, &copyButton, &deleteButton })
        if (b->isVisible()) { b->setBounds (tools.removeFromLeft (42)); tools.removeFromLeft (b == &scoreButton ? 16 : 4); }
    settingsButton.setBounds (tools.removeFromRight (218)); tools.removeFromRight (10);
    if (deck) deck->layout (tools, r);
    message.setBounds (tools.withTrimmedLeft (8).expanded (0, 5));

    if (consoleOpen)
    {
        rulerArea = {};
        mixerView.setVisible (true);
        devices.setVisible (deck && deck->dock.getToggleState() && ! rack);
        if (devices.isVisible()) devices.setBounds (r.removeFromRight (juce::jmin (juce::jmax (320, sizes[workspace]), r.getWidth() / 2)));
        if (master != nullptr) { master->setVisible (true); master->setBounds (r.removeFromRight (consoleWidth + 14)); r.removeFromRight (8); }
        mixerView.setBounds (r);
        if (master) master->updateBank();
        const int wide = strips.size() * consoleWidth + 46, high = r.getHeight() - (wide > r.getWidth() ? mixerView.getScrollBarThickness() : 0);
        stripsHolder.setSize (wide, high);
        for (int i = 0; i < strips.size(); ++i) strips[i]->setBounds (i * consoleWidth, 0, consoleWidth, high);
        addChannel.setBounds (strips.size() * consoleWidth + 8, 0, 34, 34);
        return;
    }

    const bool mixes = mixerOpen && ! rollOpen && getHeight() > mixerHeight + 300;       // a short window keeps room for the tracks
    mixerView.setVisible (mixes);
    devices.setVisible (mixes);
    if (master != nullptr) master->setVisible (mixes);
    if (mixes)
    {
        auto desk = r.removeFromBottom (juce::jlimit (mixerHeight, juce::jmax (mixerHeight, sizes[workspace]), getHeight() - 300));
        if (master != nullptr) master->setBounds (desk.removeFromRight (stripWidth));
        desk.removeFromRight (6);
        const int room = juce::jmax (2 * stripWidth, desk.getWidth() * 2 / 5);
        auto channels = desk.removeFromLeft (juce::jmin (strips.size() * stripWidth, room));
        desk.removeFromLeft (6);
        devices.setBounds (desk);
        desk = channels;
        mixerView.setBounds (desk);
        const int high = desk.getHeight() - (strips.size() * stripWidth > desk.getWidth() ? mixerView.getScrollBarThickness() : 0);
        stripsHolder.setSize (strips.size() * stripWidth, high);
        for (int i = 0; i < strips.size(); ++i) strips[i]->setBounds (i * stripWidth, 0, stripWidth, high);
        r.removeFromBottom (8);
    }

    rulerArea = r.removeFromTop (26);
    auto corner = rulerArea.withWidth (headWidth).reduced (4, 2);
    zoomFit.setBounds (corner.removeFromRight (36)); corner.removeFromRight (3);
    zoomIn.setBounds (corner.removeFromRight (24)); corner.removeFromRight (3);
    zoomOut.setBounds (corner.removeFromRight (24)); corner.removeFromRight (6);
    snapBox.setBounds (corner.removeFromRight (92));
    across.setBounds (r.removeFromBottom (12).withTrimmedLeft (headWidth));
    view.setBounds (r);
    rowsHolder.setSize (view.getMaximumVisibleWidth(), rows.size() * rowHeight + 46);
    laneWidth = rowsHolder.getWidth() - headWidth;
    for (int i = 0; i < rows.size(); ++i) rows[i]->setBounds (0, i * rowHeight, rowsHolder.getWidth(), rowHeight);
    addInstrument.setBounds (10, rows.size() * rowHeight + 9, 120, 28);
    addAudio.setBounds (136, rows.size() * rowHeight + 9, 90, 28);
    addBusButton.setBounds (232, rows.size() * rowHeight + 9, 80, 28);
    head.setBounds (rulerArea.withTrimmedLeft (headWidth).withWidth (laneWidth).withBottom (view.getBottom()));
    scrollTo (viewStart);
}

bool MainView::isInterestedInFileDrag (const juce::StringArray& files)
{
    if (busy || session.isRecording()) return false;
    for (auto& path : files)
        if (juce::File (path).hasFileExtension ("wav;wave;aif;aiff;flac;mp3;mid;midi")) return true;
    return false;
}

void MainView::filesDropped (const juce::StringArray& paths, int x, int y)
{
    const auto lane = rulerArea.withTrimmedLeft (headWidth);
    const Scale scale (*this);
    const double beat = ! consoleOpen && y >= lane.getY() && x >= lane.getX() && x < lane.getRight()
        ? scale.at (x - lane.getX()) / scale.beat : session.position() / scale.beat;
    importFiles (paths, snap (beat, {}));
}

void MainView::importFiles (const juce::StringArray& paths, double beat)
{
    if (busy || session.isRecording() || paths.isEmpty()) return;
    busy = true;
    refreshButtons();
    int count = 0;
    juce::StringArray failures;
    for (auto& path : paths)
    {
        const juce::File file (path);
        const auto r = session.importMedia (file, beat);
        if (r.wasOk()) ++count;
        else failures.add (file.getFileName() + ": " + r.getErrorMessage());
    }
    busy = false;
    refreshButtons();
    if (count) select (session.tracks.size() - 1);
    say (juce::String (count) + (count == 1 ? " track imported. " : " tracks imported. ") + failures.joinIntoString ("  "));
}

void MainView::editMarker (double beat, juce::String name)
{
    if (auto* list = session.song.project["markers"].getArray(); list && name.isEmpty())
    {
        for (auto m : *list) if (std::abs (SongFile::number (m, "b", 0) - beat) < 1.e-6) name = m["name"].toString();
        if (name.isEmpty() && list->size() >= 64) return say ("Remove a marker before adding another. Songs support 64 markers.");
    }
    pluginPrompt (*this, "Section name", name.isEmpty() ? "Section" : name, [this, beat] (juce::String text)
    {
        if (text.isNotEmpty()) session.marker (beat, text);
    });
}

void MainView::editAudio()
{
    const auto c = session.clip (selected, chosenClip);
    if (c["type"] != "audio") return;
    auto* box = new juce::AlertWindow ("Clip gain and fades", "Fades can extend to the middle of the clip.", juce::MessageBoxIconType::NoIcon, this);
    box->addTextEditor ("gain", juce::String (100 * SongFile::number (c, "gain", 1), 2), "Gain (%)   100 = unchanged");
    for (auto* field : { "fadeIn", "fadeOut" })
        box->addTextEditor (field, juce::String (1000 * SongFile::number (c, field, 0), 2), juce::String (field) == "fadeIn" ? "Fade in (ms)" : "Fade out (ms)");
    box->addButton ("Apply", 1, juce::KeyPress (juce::KeyPress::returnKey));
    box->addButton ("Cancel", 0, juce::KeyPress (juce::KeyPress::escapeKey));
    box->enterModalState (true, juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (this), box, row = selected, id = chosenClip] (int ok)
    {
        if (! safe || ! ok) return;
        for (auto* field : { "gain", "fadeIn", "fadeOut" })
        {
            const auto text = box->getTextEditorContents (field).trim();
            if (! text.containsAnyOf ("0123456789") || ! text.containsOnly ("0123456789.") || text.indexOfChar ('.') != text.lastIndexOfChar ('.'))
                return safe->say ("Enter positive numbers or zero. No changes applied.");
        }
        safe->session.clipLevel (row, id, box->getTextEditorContents ("gain").getDoubleValue() / 100,
            box->getTextEditorContents ("fadeIn").getDoubleValue() / 1000, box->getTextEditorContents ("fadeOut").getDoubleValue() / 1000);
    }), true);
}

void MainView::restoreAccess()
{
    auto values=juce::StringArray::fromTokens(deck->file().getSiblingFile("access-v1.txt").loadFileAsString()," ","");
    setAccess(values[0].getIntValue(),values[1]=="1",false);
}
void MainView::setAccess(int scale,bool reduced,bool persist)
{
    interfaceScale=(scale==110||scale==125||scale==150||scale==175||scale==200)?scale:100;
    reducedMotion=reduced;
    if(persist){
        auto f=deck->file().getSiblingFile("access-v1.txt");
        f.getParentDirectory().createDirectory();
        f.replaceWithText(juce::String(interfaceScale)+(reducedMotion?" 1":" 0"));
    }
    if(onScale)onScale();
    menusOld=true; repaint();
}
void MainView::paintOverChildren(juce::Graphics& g)
{
    auto* c=juce::Component::getCurrentlyFocusedComponent();
    if(!c || !isParentOf(c) || !c->isShowing())return;
    auto r=getLocalArea(c,c->getLocalBounds()).expanded(2).toFloat();
    for(auto* p=c->getParentComponent();p && p!=this;p=p->getParentComponent())
        g.reduceClipRegion(getLocalArea(p,p->getLocalBounds()));
    g.setColour(juce::Colours::black);g.drawRoundedRectangle(r,4,4);
    g.setColour(juce::Colour(0xff69eeff));g.drawRoundedRectangle(r,4,2);
}
