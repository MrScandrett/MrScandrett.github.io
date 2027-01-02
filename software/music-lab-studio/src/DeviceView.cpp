#include "DeviceView.h"
#include "Tap.h"
#include "VuView.h"

static constexpr int titleHeight = 28, scopeHeight = 62, footHeight = 26, meterWidth = 14, perPage = 8;
static juce::Colour tint (juce::uint32 c)    { return juce::Colour (c); }

/** One control. It asks the engine for its value each time, so it follows the plugin's own window too. */
struct DeviceView::Dial : juce::Slider
{
    Dial() : juce::Slider (juce::Slider::RotaryHorizontalVerticalDrag, juce::Slider::NoTextBox)
    {
        setRange (0, 1);
        setScrollWheelEnabled (false);      // the wheel moves along the chain
        setWantsKeyboardFocus (false);
        getProperties().set ("fromLeft", true);
        setMouseDragSensitivity (180);
        setPopupMenuEnabled (false);
    }
    int parameter = -1;
    juce::String name, value;
};

struct DeviceView::Card : juce::Component, juce::SettableTooltipClient
{
    Card (DeviceView& o, const juce::String& deviceId) : owner (o), id (deviceId)
    {
        for (juce::Button* b : std::initializer_list<juce::Button*> { &power, &window, &back, &next }) { addChildComponent (b); b->setWantsKeyboardFocus (false); }
        power.setTitle ("Device on");
        power.setTooltip ("Turn this device on or off");
        power.onClick = [this] { owner.session.setSlotOn (owner.track, id, ! device.on); };
        window.onClick = [this]
        {
            if (device.sound && ! hasWindow()) { if (owner.onChoose) owner.onChoose (owner.track, false, window); }
            else if (device.sound) owner.session.showPlugin (owner.track);
            else if (device.unit.isNotEmpty()) { if (owner.onRack) owner.onRack (id); }
            else owner.session.showSlot (owner.track, id);
        };
        back.onClick = [this] { turnTo (page - 1); };
        next.onClick = [this] { turnTo (page + 1); };
        back.setTitle ("Earlier controls"); next.setTitle ("More controls");
        addAndMakeVisible (light);
        light.onOpen = [this] { if (owner.onVu) owner.onVu (owner.track, id); };
        addChildComponent (find);
        find.setTitle ("Find a control");
        find.setFont (juce::FontOptions (13.0f));
        find.onTextChange = [this] { page = 0; listControls(); };
        find.onEscapeKey = [this] { find.setText ({}); if (owner.onTouch) owner.onTouch(); };
        find.onReturnKey = [this] { if (owner.onTouch) owner.onTouch(); };

        for (int i = 0; i < perPage; ++i)
        {
            auto* d = dials.add (new Dial());
            addChildComponent (d);
            d->onDragStart = [this, d] {
                turning = true;
                if (!writeDial (*d)) owner.session.holdControl (owner.track, id, d->parameter);
            };
            d->onDragEnd = [this,d] {
                turning = false;
                if (auto param=parameterOf (*d)) owner.session.releaseLane (owner.track,{id,param->paramID,{}});
                owner.session.controlDone();
            };
            d->onValueChange = [this, d]
            {
                if (writeDial (*d))
                {
                    if (!turning) if (auto param=parameterOf (*d)) owner.session.releaseLane (owner.track,{id,param->paramID,{}});
                    return;
                }
                if (! turning) owner.session.holdControl (owner.track, id, d->parameter);
                owner.session.turnControl (owner.track, id, d->parameter, (float) d->getValue());
                if (! turning) owner.session.controlDone();
                readDials();
            };
        }
    }

    bool isFolded() const                       { return owner.folded.count (id) > 0; }
    bool hasWindow() const                      { return device.plugin != nullptr && dynamic_cast<te::ExternalPlugin*> (device.plugin) != nullptr && ! device.standIn; }
    bool hasControls() const                    { return device.plugin != nullptr && ! device.standIn; }
    int width() const                           { return (isFolded() ? 34 : hasControls() ? 280 : 200) + meterWidth; }
    juce::Rectangle<int> body() const           { return getLocalBounds().withTrimmedRight (meterWidth); }
    juce::Rectangle<int> title() const          { return isFolded() ? body() : body().removeFromTop (titleHeight); }
    juce::Rectangle<int> scope() const          { return isFolded() ? juce::Rectangle<int>() : body().withTrimmedTop (titleHeight).removeFromTop (scopeHeight + 8).reduced (8, 4); }

    void follow (const Session::Device& d)
    {
        const bool changed = d.plugin != device.plugin;
        device = d;
        if (changed) { all.clear(); page = 0; find.setText ({}, false); }
        if (all.empty() && hasControls())
        {
            // A plugin's macros come first; the hundreds of MIDI stand-ins some plugins publish don't belong here.
            const int count = device.plugin->getNumAutomatableParameters();
            for (int i = 0; i < count; ++i)
            {
                const auto p = device.plugin->getAutomatableParameter (i);
                const auto name = p->getParameterName();
                if (p->paramID == "dry level" || p->paramID == "wet level" || name.trim().isEmpty() || name.startsWithIgnoreCase ("MIDI CC") || name.equalsIgnoreCase ("bypass")) continue;
                all.push_back ({ i, name });
            }
            std::stable_partition (all.begin(), all.end(), [] (auto& c) { return c.second.startsWithIgnoreCase ("macro"); });
        }
        find.setTextToShowWhenEmpty ("Find a control", tint (theme::now().quiet));     // here, so it follows the theme
        setTitle (device.name + " device");
        setTooltip (isFolded() ? device.name + ". Double-click to unfold." : juce::String());
        power.setToggleState (device.on, juce::dontSendNotification);
        window.setButtonText (device.sound && ! hasWindow() ? "Choose" : "Open");
        window.setTooltip (device.sound && ! hasWindow() ? "Choose this track's sound" : device.unit.isNotEmpty() ? "Show this unit in the rack" : "Open the plugin's own window");
        listControls();
        resized();
        repaint();
    }

    void listControls()
    {
        shown.clear();
        const auto words = juce::StringArray::fromTokens (find.getText(), " ", {});
        for (auto& c : all) if (std::all_of (words.begin(), words.end(), [&] (auto& w) { return c.second.containsIgnoreCase (w); })) shown.push_back (c);
        turnTo (page);
    }

    int pages() const    { return juce::jmax (1, ((int) shown.size() + perPage - 1) / perPage); }

    void turnTo (int to)
    {
        page = juce::jlimit (0, pages() - 1, to);
        const bool open = ! isFolded() && hasControls();
        for (int i = 0; i < perPage; ++i)
        {
            auto& d = *dials[i];
            const auto at = (size_t) (page * perPage + i);
            d.parameter = open && at < shown.size() ? shown[at].first : -1;
            d.setVisible (d.parameter >= 0);
            if (d.parameter >= 0) { d.name = shown[at].second; d.setTitle (d.name); d.setTooltip (d.name + ". Double-click for its usual setting."); }
            d.setEnabled (! owner.locked);
            if (auto p = parameterOf (d); p != nullptr && p->getDefaultValue()) d.setDoubleClickReturnValue (true, p->valueRange.convertTo0to1 (juce::jlimit (p->getValueRange().getStart(), p->getValueRange().getEnd(), *p->getDefaultValue())));
            else d.setDoubleClickReturnValue (false, 0);
        }
        back.setVisible (open && pages() > 1); next.setVisible (open && pages() > 1);
        back.setEnabled (page > 0); next.setEnabled (page < pages() - 1);
        find.setVisible (open && (int) all.size() > 2 * perPage);
        readDials();
        repaint();
    }

    te::AutomatableParameter::Ptr parameterOf (const Dial& d) const
    {
        return device.plugin != nullptr && juce::isPositiveAndBelow (d.parameter, device.plugin->getNumAutomatableParameters()) ? device.plugin->getAutomatableParameter (d.parameter) : nullptr;
    }

    bool writeDial (const Dial& dial)
    {
        auto& s=owner.session;
        if (owner.track<0 || !s.isPlaying() || s.isRecording()) return false;
        auto p=parameterOf (dial);
        if (!p) return false;
        Session::Lane lane {id,p->paramID,{}};
        if (!s.armed(owner.track,lane)) return s.lanePoints(owner.track,lane).size()>0;
        s.ride(s.position()/s.song.secondsPerBeat(),dial.getValue());
        return true;
    }

    void readDials()
    {
        for (auto* d : dials)
            if (auto p = parameterOf (*d))
            {
                const auto words = p->getCurrentValueAsStringWithLabel().trim();
                if (! d->isMouseButtonDown()) d->setValue (p->getCurrentNormalisedValue(), juce::dontSendNotification);
                if (words != d->value) { d->value = words; repaint (d->getBounds().expanded (12, 0).withBottom (d->getBottom() + 32)); }
            }
    }

    /** Reads the sound that just came out of this device. */
    void listen()
    {
        auto* tap = device.tap;
        const auto count = tap != nullptr ? tap->count() : 0;
        still = count == heard ? still + 1 : 0;
        heard = count;
        const bool silent = tap == nullptr || still > 6;

        for (int ch : { 0, 1 }) level[ch] = juce::jmax (level[ch] - 1.5f, silent ? -100.0f : juce::Decibels::gainToDecibels (tap->takePeak (ch)), -100.0f);
        repaint (getLocalBounds().removeFromRight (meterWidth));
        if (isFolded()) return;

        std::array<float, 2048> now {};
        if (! silent) tap->latest (now.data(), (int) now.size());
        const int points = (int) line.size();

        if (owner.spectra.count (id) > 0)
        {
            static juce::dsp::FFT fft (11);
            static juce::dsp::WindowingFunction<float> hann (2048, juce::dsp::WindowingFunction<float>::hann);
            std::array<float, 4096> work {};
            std::copy (now.begin(), now.end(), work.begin());
            hann.multiplyWithWindowingTable (work.data(), 2048);
            fft.performFrequencyOnlyForwardTransform (work.data(), true);
            const double rate = tap != nullptr ? tap->rate() : 44100;
            for (int i = 0; i < points; ++i)
            {
                const auto bin = [&] (double at) { return juce::jlimit (1, 1023, (int) (30 * std::pow (600.0, at / points) / rate * 2048)); };
                float top = 0;
                for (int b = bin (i); b <= bin (i + 1); ++b) top = juce::jmax (top, work[(size_t) b]);
                const float high = juce::jlimit (0.0f, 1.0f, (juce::Decibels::gainToDecibels (top / 512) + 84) / 84);
                line[(size_t) i] = juce::jmax (high, line[(size_t) i] - 0.04f);
            }
        }
        else
        {
            size_t from = 0;                    // starting where the wave rises through zero keeps the picture steady
            for (size_t i = 1; i < 1024; ++i) if (now[i - 1] <= 0 && now[i] > 0) { from = i; break; }
            const int step = 1024 / points;
            for (int i = 0; i < points; ++i) line[(size_t) i] = now[from + (size_t) (i * step)];
        }
        repaint (scope());
    }

    void resized() override
    {
        const bool open = ! isFolded();
        auto r = title().reduced (5, 4);
        power.setVisible (open && device.plugin != nullptr && ! device.standIn);
        window.setVisible (open && (device.sound || device.plugin != nullptr));
        for (juce::Button* b : std::initializer_list<juce::Button*> { &power, &window }) b->setEnabled (! owner.locked);
        light.setVisible (! device.sound);           // a sound has no level going in
        if (! open) { light.setBounds (body().removeFromBottom (24)); return; }
        power.setBounds (r.removeFromLeft (28));
        window.setBounds (r.removeFromRight (60));
        light.setBounds (r.removeFromRight (18));

        auto inside = body().withTrimmedTop (titleHeight + scopeHeight + 8).reduced (6, 0);
        auto foot = inside.removeFromBottom (footHeight).reduced (2, 3);
        back.setBounds (foot.removeFromLeft (26));
        next.setBounds (foot.removeFromRight (26));
        find.setBounds (foot.withTrimmedLeft (74).withTrimmedRight (6));
        const int wide = inside.getWidth() / 4, high = inside.getHeight() / 2, size = juce::jlimit (24, 46, high - 34);
        for (int i = 0; i < perPage; ++i) dials[i]->setBounds (inside.getX() + (i % 4) * wide + (wide - size) / 2, inside.getY() + (i / 4) * high + 2, size, size);
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        const auto colour = juce::Colour::fromString ("ff" + owner.session.at (owner.track).json["color"].toString().trimCharactersAtStart ("#"));
        const auto box = body();
        g.setColour (tint (t.panel));
        g.fillRect (box);
        g.setColour (tint (t.raised));
        g.fillRect (title());
        g.setColour (device.sound ? colour : tint (t.accent));
        g.fillRect (box.withHeight (3));

        g.setColour (tint (device.on ? t.text : t.quiet));
        g.setFont (juce::FontOptions (13.0f, juce::Font::bold));
        if (isFolded())
        {
            juce::Graphics::ScopedSaveState state (g);
            g.addTransform (juce::AffineTransform::rotation (-juce::MathConstants<float>::halfPi).translated (0, (float) getHeight()));
            g.drawText (device.name, 24, 0, getHeight() - 34, box.getWidth(), juce::Justification::centredLeft, true);
        }
        else
        {
            g.drawText (device.name, title().withTrimmedLeft (power.isVisible() ? 40 : 10).withTrimmedRight (window.isVisible() ? 90 : 26), juce::Justification::centredLeft, true);
            drawScope (g, colour);

            g.setFont (juce::FontOptions (11.0f));
            for (auto* d : dials)
                if (d->isVisible())
                {
                    const auto cell = d->getBounds().withSizeKeepingCentre (66, d->getHeight()).withY (d->getBottom());
                    g.setColour (tint (t.quiet));
                    g.drawFittedText (d->name, cell.withHeight (14), juce::Justification::centred, 1, 0.8f);
                    g.setColour (tint (t.text));
                    g.drawFittedText (d->value, cell.withHeight (14).translated (0, 14), juce::Justification::centred, 1, 0.8f);
                }
            g.setFont (juce::FontOptions (12.0f));
            g.setColour (tint (t.quiet));
            if (back.isVisible()) g.drawText (juce::String (page + 1) + " / " + juce::String (pages()), back.getRight() + 2, back.getY(), 46, back.getHeight(), juce::Justification::centred);
            const auto words = device.standIn ? "The Mac's built-in sound. Press Choose for an Ableton sound or a plugin."
                             : device.plugin == nullptr ? "Not open on this Mac. Its settings are kept in the song."
                             : device.unit.isNotEmpty() ? "Press Open to see its controls in the rack."
                             : shown.empty() ? (all.empty() ? "This plugin's controls are in its own window. Press Open." : "No control has that name.") : "";
            g.drawFittedText (words, box.withTrimmedTop (titleHeight + scopeHeight + 8).withTrimmedBottom (footHeight).reduced (14, 6), juce::Justification::centred, 5);
        }
        g.setColour (tint (t.line));
        g.drawRect (box);

        // What leaves this device and goes into the next one
        auto meter = getLocalBounds().removeFromRight (meterWidth).toFloat().reduced (3, 6);
        for (int ch : { 0, 1 })
        {
            const auto bar = meter.removeFromLeft (3.5f);
            meter.removeFromLeft (1);
            g.setColour (juce::Colours::black.withAlpha (0.45f));
            g.fillRect (bar);
            const float high = juce::jlimit (0.0f, 1.0f, (level[ch] + 60) / 60) * bar.getHeight();
            g.setColour (level[ch] > -0.1f ? theme::red : level[ch] > -9 ? theme::on : theme::green);
            g.fillRect (bar.withTop (bar.getBottom() - high));
        }
    }

    void drawScope (juce::Graphics& g, juce::Colour colour)
    {
        const auto area = scope().toFloat();
        const bool spectrum = owner.spectra.count (id) > 0;
        g.setGradientFill (juce::ColourGradient (juce::Colour (0xff081016), area.getCentreX(), area.getY(),
                                                 juce::Colour (0xff192730), area.getCentreX(), area.getBottom(), false));
        g.fillRoundedRectangle (area, 3);
        juce::Graphics::ScopedSaveState state (g);
        g.reduceClipRegion (scope());
        const auto trace = colour.brighter (0.3f).withMultipliedAlpha (device.on ? 1.0f : 0.4f);
        g.setColour (juce::Colours::white.withAlpha (.07f));
        for (int i = 1; i < 4; ++i)
            g.fillRect (area.withHeight (1).withY (area.getY() + area.getHeight() * i / 4));
        if (!spectrum)
            for (int i = 1; i < 10; ++i)
                g.fillRect (area.withWidth (1).withX (area.getX() + area.getWidth() * i / 10));

        juce::Path p;
        for (size_t i = 0; i < line.size(); ++i)
        {
            const float x = area.getX() + (float) i / (float) (line.size() - 1) * area.getWidth();
            const float y = spectrum ? area.getBottom() - line[i] * area.getHeight() : area.getCentreY() - juce::jlimit (-1.0f, 1.0f, line[i]) * area.getHeight() * 0.48f;
            if (i == 0) p.startNewSubPath (x, y); else p.lineTo (x, y);
        }
        g.setColour (juce::Colours::white.withAlpha (0.1f));
        if (! spectrum) g.fillRect (area.withHeight (1).withY (area.getCentreY()));
        else for (const double hz : { 100.0, 1000.0, 10000.0 }) g.fillRect (area.withWidth (1).withX (area.getX() + (float) (std::log (hz / 30) / std::log (600.0)) * area.getWidth()));
        if (spectrum)
        {
            auto fill = p;
            fill.lineTo (area.getBottomRight()); fill.lineTo (area.getBottomLeft()); fill.closeSubPath();
            g.setGradientFill (juce::ColourGradient (trace.withMultipliedAlpha (.55f), 0, area.getY(),
                                                     trace.withMultipliedAlpha (.04f), 0, area.getBottom(), false));
            g.fillPath (fill);
        }
        g.setColour (trace.withMultipliedAlpha (.16f));
        g.strokePath (p, juce::PathStrokeType (4));
        g.setColour (trace);
        g.strokePath (p, juce::PathStrokeType (1.5f));

        const auto cursor = getMouseXYRelative();
        const bool probing = isMouseOver() && scope().contains (cursor);
        juce::String caption = spectrum ? "SPECTRUM" : "WAVE";
        if (probing)
        {
            const float fraction = (cursor.x - area.getX()) / area.getWidth();
            g.setColour (juce::Colours::white.withAlpha (.65f));
            g.drawVerticalLine (cursor.x, area.getY(), area.getBottom());
            // Read the logarithmic axis, not a detected fundamental.
            if (spectrum)
                caption = juce::String (juce::roundToInt (30.0 * std::pow (600.0, fraction))) + " Hz";
            else
                caption = juce::String (line[size_t (juce::roundToInt (fraction * (line.size()-1)))], 3);
            caption += spectrum ? "  /  Click for wave" : "  /  Click for spectrum";
        }
        const float width = juce::jmin (area.getWidth()-6, probing ? 148.f : 72.f);
        auto badge = area.reduced (3).withSize (width, 15);
        if (!probing || cursor.x < area.getCentreX()) badge = badge.withRightX (area.getRight()-3);
        g.setColour (juce::Colour (0xe3091117));
        g.fillRoundedRectangle (badge, 3);
        g.setColour (juce::Colour (0xffdeedf4));
        g.setFont (juce::FontOptions (11.f, juce::Font::bold));
        g.drawText (caption, badge, juce::Justification::centred);
    }

    void mouseDown (const juce::MouseEvent& e) override
    {
        dragged = false;
        if (owner.onTouch) owner.onTouch();
        if (e.mods.isPopupMenu()) { if (owner.onVu) owner.onVu (owner.track, id); return; }
        if (scope().contains (e.getPosition()))
        {
            if (owner.spectra.erase (id) == 0) owner.spectra.insert (id);
            line.fill (0);
            repaint();
        }
    }

    void mouseDrag (const juce::MouseEvent& e) override
    {
        if (e.mods.isPopupMenu() || device.sound || owner.locked || ! title().contains (e.getMouseDownPosition()) || (! dragged && e.getDistanceFromDragStart() < 6)) return;
        dragged = true;
        setAlpha (0.5f);
        const auto at = e.getEventRelativeTo (&owner.view).getPosition();
        owner.view.autoScroll (at.x, owner.view.getHeight() / 2, 40, 14);
        const auto inside = owner.getLocalPoint (nullptr, e.getScreenPosition());
        const int place = owner.getLocalBounds().contains (inside) ? owner.placeFor (*this, owner.holder.getLocalPoint (nullptr, e.getScreenPosition()).x) : -1;
        int mark = -1;
        if (place >= 0)
        {
            juce::Array<Card*> others;
            Card* before = nullptr;
            for (auto* c : owner.cards) { if (c->device.sound) before = c; else if (c != this) others.add (c); }
            if (place > 0) before = others[place - 1];
            mark = before != nullptr ? before->getRight() - meterWidth / 2 : 0;
        }
        if (mark != owner.holder.mark) { owner.holder.mark = mark; owner.holder.repaint(); }
        setMouseCursor (e.mods.isAltDown() ? juce::MouseCursor::CopyingCursor : juce::MouseCursor::DraggingHandCursor);
    }

    void mouseUp (const juce::MouseEvent& e) override
    {
        if (! std::exchange (dragged, false)) return;
        setAlpha (1);
        setMouseCursor (juce::MouseCursor::NormalCursor);
        owner.holder.mark = -1;
        owner.holder.repaint();
        // Afterwards, because the drop can delete this card.
        juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<DeviceView> (&owner), id = id, at = e.getScreenPosition(), copy = e.mods.isAltDown()] { if (safe != nullptr) safe->drop (id, at, copy); });
    }

    void mouseDoubleClick (const juce::MouseEvent& e) override
    {
        if (! title().contains (e.getPosition())) return;
        if (owner.folded.erase (id) == 0) owner.folded.insert (id);
        follow (device);
        owner.layOut();
    }

    DeviceView& owner;
    const juce::String id;
    Session::Device device;
    juce::ToggleButton power;
    juce::TextButton window { "Open" }, back { "<" }, next { ">" };
    juce::TextEditor find;
    LevelLight light;
    juce::OwnedArray<Dial> dials;
    std::vector<std::pair<int, juce::String>> all, shown;       // parameter number and name
    int page = 0, still = 0;
    bool turning = false, dragged = false;
    juce::uint32 heard = 0;
    float level[2] { -100, -100 };
    std::array<float, 128> line {};
};

//==============================================================================
void DeviceView::Holder::paintOverChildren (juce::Graphics& g)
{
    if (mark < 0) return;
    g.setColour (theme::on);
    g.fillRect (mark - 1, 0, 3, getHeight());
}

DeviceView::DeviceView (Session& s) : session (s)
{
    setTitle ("Devices");
    addAndMakeVisible (view);
    view.setViewedComponent (&holder, false);
    view.setScrollBarsShown (false, true);
    view.setScrollBarThickness (10);
    holder.addAndMakeVisible (add);
    add.setWantsKeyboardFocus (false);
    add.setTooltip ("Add an effect to the end of the chain");
    add.onClick = [this] { if (onChoose && session.has (track)) onChoose (track, true, add); };
}

DeviceView::~DeviceView() = default;

void DeviceView::show (int index)
{
    const bool other = index != track;
    track = session.has (index) ? index : -1;
    locked = session.isRecording();
    add.setVisible (session.has (track));
    add.setEnabled (! locked);
    const auto devices = session.has (track) ? session.devices (track) : juce::Array<Session::Device>();

    // Cards stay while their device does, so nothing is deleted under the mouse.
    for (int i = cards.size(); --i >= 0;)
        if (std::none_of (devices.begin(), devices.end(), [&] (auto& d) { return d.id == cards[i]->id; })) cards.remove (i);
    for (int i = 0; i < devices.size(); ++i)
    {
        int at = -1;
        for (int c = 0; c < cards.size(); ++c) if (cards[c]->id == devices[i].id) at = c;
        if (at < 0) holder.addAndMakeVisible (cards.insert (i, new Card (*this, devices[i].id)));
        else cards.move (at, i);
        cards[i]->follow (devices[i]);
    }
    layOut();
    if (other) view.setViewPosition (0, 0);
    repaint();
}

void DeviceView::layOut()
{
    const int all = std::accumulate (cards.begin(), cards.end(), 0, [] (int sum, auto* c) { return sum + c->width() + 2; }) + 104;
    const int high = view.getHeight() - (all > view.getWidth() ? view.getScrollBarThickness() : 0);
    holder.setSize (juce::jmax (all, view.getWidth()), high);
    int x = 0;
    for (auto* c : cards) { c->setBounds (x, 0, c->width(), high); x += c->width() + 2; }
    add.setBounds (x + 6, juce::jmax (0, high / 2 - 16), 88, 32);
}

void DeviceView::resized()    { view.setBounds (getLocalBounds().withTrimmedLeft (26)); layOut(); }

void DeviceView::paint (juce::Graphics& g)
{
    const auto& t = theme::now();
    g.fillAll (tint (t.rowB));
    if (! session.has (track)) return;
    const auto& json = session.at (track).json;
    const auto bar = getLocalBounds().removeFromLeft (24);
    g.setColour (juce::Colour::fromString ("ff" + json["color"].toString().trimCharactersAtStart ("#")));
    g.fillRect (bar);
    g.setColour (juce::Colour (0xff141414));
    g.setFont (juce::FontOptions (13.0f, juce::Font::bold));
    g.addTransform (juce::AffineTransform::rotation (-juce::MathConstants<float>::halfPi).translated (0, (float) getHeight()));
    g.drawText (json["name"].toString(), 10, 0, getHeight() - 20, bar.getWidth(), juce::Justification::centredLeft, true);
}

void DeviceView::tick()
{
    if (! isVisible() || ! session.has (track)) return;
    static int turn = 0;
    const bool read = ++turn % 4 == 0;
    const auto stages = session.stages (track);
    for (auto* c : cards) for (auto& s : stages) if (s.id == c->id) c->light.show (s.in);
    for (auto* c : cards)
        if (c->getRight() > view.getViewPositionX() && c->getX() < view.getViewPositionX() + view.getWidth())
        {
            c->listen();
            if (read) c->readDials();
        }
}

void DeviceView::reveal (const juce::String& id)
{
    for (auto* c : cards) if (c->id == id) view.setViewPosition (juce::jmax (0, c->getX() - 8), 0);
}

int DeviceView::placeFor (const Card& moving, int x) const
{
    int place = 0;
    for (auto* c : cards) if (c != &moving && ! c->device.sound && c->getBounds().getCentreX() < x) ++place;
    return place;
}

void DeviceView::drop (const juce::String& id, juce::Point<int> screen, bool copy)
{
    if (session.isRecording()) return;
    const Card* moving = nullptr;
    for (auto* c : cards) if (c->id == id) moving = c;
    if (moving == nullptr) return;

    if (getLocalBounds().contains (getLocalPoint (nullptr, screen)))
    {
        const int place = placeFor (*moving, holder.getLocalPoint (nullptr, screen).x);
        if (! copy) return session.moveDevice (track, id, place);
        const auto r = session.copyDevice (track, id, track, place, true);
        if (r.failed() && say) say (r.getErrorMessage());
        return;
    }
    const int to = trackAt ? trackAt (screen) : -1;
    if (to < 0 || to == track) return;
    const auto name = moving->device.name, home = session.tracks[to]->json["name"].toString();
    const auto r = session.copyDevice (track, id, to, -1, copy);
    if (say) say (r.failed() ? r.getErrorMessage() : name + (copy ? " copied to " : " moved to ") + home + ".");
}

void DeviceView::showMenu (const juce::String& id)
{
    juce::PopupMenu menu, copies;
    const auto devices = session.devices (track);
    int effects = 0, at = -1;
    Session::Device d;
    for (auto& x : devices) { if (x.id == id) { d = x; at = x.sound ? -1 : effects; } if (! x.sound) ++effects; }
    const bool may = ! session.isRecording(), real = d.plugin != nullptr && ! d.standIn;

    menu.addItem (folded.count (id) > 0 ? "Unfold" : "Fold", [this, id] { if (folded.erase (id) == 0) folded.insert (id); show (track); });
    if (real) menu.addItem ("On", may, d.on, [this, id, on = d.on] { session.setSlotOn (track, id, ! on); });
    if (d.sound)
    {
        menu.addItem ("Choose a sound...", may, false, [this] { if (onChoose) onChoose (track, false, *this); });
        if (real) menu.addItem ("Remove", may, false, [this] { session.removePlugin (track); });
    }
    else
    {
        menu.addItem ("Move left", may && at > 0, false, [this, id, at] { session.moveDevice (track, id, at - 1); });
        menu.addItem ("Move right", may && at < effects - 1, false, [this, id, at] { session.moveDevice (track, id, at + 1); });
        menu.addItem ("Duplicate", may && real && d.unit.isEmpty(), false, [this, id, at] { session.copyDevice (track, id, track, at + 1, true); });
        for (int i = 0; i < session.tracks.size(); ++i)
            if (i != track) copies.addItem (session.tracks[i]->json["name"].toString(), [this, id, i] { session.copyDevice (track, id, i, -1, true); });
        if (track != Session::masterIndex && d.unit.isEmpty()) copies.addItem ("Master", [this, id] { session.copyDevice (track, id, Session::masterIndex, -1, true); });
        menu.addSubMenu ("Copy to", copies, may && real && copies.getNumItems() > 0);
        menu.addSeparator();
        menu.addItem ("Remove", may, false, [this, id] { session.removeSlot (track, id); });
    }
    menu.showMenuAsync ({});
}
