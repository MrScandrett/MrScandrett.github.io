#include "StudioMaterials.h"
#include "VuView.h"

static juce::Colour tint (juce::uint32 c)    { return juce::Colour (c); }
static juce::String dB (float v, bool sign = false)
{
    if (v <= -99) return "-inf";
    const auto n = juce::String (v, 1);
    return n == "-0.0" ? juce::String ("0.0") : (sign && v > 0 ? "+" : "") + n;
}
static juce::Colour colourOf (Probe::Heat h)
{
    return h == Probe::Heat::over ? theme::red : h == Probe::Heat::hot ? theme::on : h == Probe::Heat::fine ? theme::green : tint (theme::now().line);
}
static juce::String times (int n)    { return n == 1 ? "once" : n == 2 ? "twice" : juce::String (n) + " times"; }

static void drawLight (juce::Graphics& g, juce::Rectangle<float> area, Probe::Heat h)
{
    // Red is also bigger and ringed, for anyone who can't tell it from green.
    const bool over = h == Probe::Heat::over;
    const auto dot = area.withSizeKeepingCentre (over ? 10.0f : 7.0f, over ? 10.0f : 7.0f);
    g.setColour (colourOf (h));
    g.fillEllipse (dot);
    if (over) { g.setColour (juce::Colours::white); g.drawEllipse (dot.reduced (0.5f), 1.0f); }
}

void LevelLight::show (const Probe* p)
{
    const auto next = p != nullptr ? p->heat() : Probe::Heat::silent;
    if (isMouseOver() || next != heat)
        setTooltip (next == Probe::Heat::over ? "Too hot: the level going in went over 0 dBFS " + times (p->clips) + ", up to " + dB (p->highest, true) + ". Click for the VU meters."
                  : next == Probe::Heat::hot ? juce::String ("Hot: the level going in is close to 0 dBFS. Click for the VU meters.")
                  : next == Probe::Heat::fine ? juce::String ("A healthy level is going in. Click for the VU meters.") : juce::String ("The level going in. Click for the VU meters."));
    if (std::exchange (heat, next) != next) repaint();
}

void LevelLight::paint (juce::Graphics& g)    { drawLight (g, getLocalBounds().toFloat(), heat); }

//==============================================================================
/** One step of the channel in the list. */
struct VuView::Line : juce::Button
{
    explicit Line (VuView& o) : juce::Button ({}), owner (o) { setWantsKeyboardFocus (false); }

    void paintButton (juce::Graphics& g, bool over, bool) override
    {
        const auto& t = theme::now();
        const bool chosen = stage.id == owner.stage;
        auto r = getLocalBounds();
        g.setColour (tint (chosen ? t.raised : over ? t.panel : t.rowB));
        g.fillRect (r);
        if (chosen) { g.setColour (tint (t.accent)); g.fillRect (r.removeFromLeft (3)); } else r.removeFromLeft (3);
        const auto* p = stage.in != nullptr ? stage.in : stage.out;
        const auto h = p != nullptr ? p->heat() : Probe::Heat::silent;
        drawLight (g, r.removeFromLeft (22).toFloat(), h);

        const float level = p != nullptr ? juce::jmax (p->peak[0], p->peak[1]) : -100.0f;
        g.setFont (juce::FontOptions (13.0f));
        g.setColour (h == Probe::Heat::over ? theme::red.interpolatedWith (tint (t.text), 0.35f) : tint (t.text));
        g.drawText (p != nullptr ? dB (p->highest, true) : "-", r.removeFromRight (54).withTrimmedRight (8), juce::Justification::centredRight);
        const auto bar = r.removeFromRight (100).toFloat().withSizeKeepingCentre (92, 7);
        g.setColour (juce::Colours::black.withAlpha (0.5f));
        g.fillRect (bar);
        g.setColour (level >= 0 ? theme::red : level >= Probe::hotFrom ? theme::on : theme::green);
        g.fillRect (bar.withWidth (bar.getWidth() * juce::jlimit (0.0f, 1.0f, (level + 60) / 60)));
        g.setColour (tint (stage.on ? t.text : t.quiet));
        g.drawText (stage.name + (stage.on ? "" : " (off)"), r, juce::Justification::centredLeft, true);
    }

    VuView& owner;
    Session::Stage stage;
};

VuView::VuView (Session& s) : session (s)
{
    setTitle ("VU meters");
    setWantsKeyboardFocus (true);
    addAndMakeVisible (view);
    view.setViewedComponent (&holder, false);
    view.setScrollBarsShown (true, false);
    view.setScrollBarThickness (8);
    for (juce::Component* c : std::initializer_list<juce::Component*> { &clear, &more, &reference }) { addAndMakeVisible (c); c->setWantsKeyboardFocus (false); }
    clear.setTooltip ("Put out every red light in the song and forget the highest levels. Pressing Play does this too.");
    clear.onClick = [this] { session.clearProbes(); };
    more.setTooltip ("Open, move, copy or remove this plugin");
    more.onClick = [this] { if (const int i = session.trackWith (channel); onMenu && session.has (i)) onMenu (i, stage); };
    for (const int db : { 20, 18, 16, 14, 12 }) reference.addItem ("0 VU = -" + juce::String (db) + " dBFS", db);
    reference.setTitle ("Level at 0 VU");
    reference.setTooltip ("Where 0 on the needles sits. Plugins modelled on old studio gear usually expect about -18.");
    reference.setSelectedId (juce::jlimit (12, 20, session.getEngine().getPropertyStorage().getPropertiesFile().getIntValue ("vuZero", 18)), juce::dontSendNotification);
    if (reference.getSelectedId() == 0) reference.setSelectedId (18, juce::dontSendNotification);
    reference.onChange = [this] { session.getEngine().getPropertyStorage().getPropertiesFile().setValue ("vuZero", reference.getSelectedId()); };
    setSize (400, 500);
}

VuView::~VuView() = default;

float VuView::zero() const    { return -(float) reference.getSelectedId(); }

const Session::Stage* VuView::now() const
{
    for (auto& s : stages) if (s.id == stage) return &s;
    return nullptr;
}

void VuView::open (int track, const juce::String& id)
{
    channel = session.at (track).json["id"].toString();
    stage = id;
    needle[0] = needle[1] = -100; motion[0]={}; motion[1]={}; lastTick=0;
    follow();
}

bool VuView::follow()
{
    const int track = session.trackWith (channel);
    if (! session.has (track)) return false;

    stages = session.stages (track);
    if (now() == nullptr)
    {
        stage = stages.getLast().id;
        for (auto& s : stages) if (s.plugin) { stage = s.id; break; }
    }
    // The built-in effects are listed while they are on, or when one was asked for.
    stages.removeIf ([this] (auto& s) { return s.optional && ! s.on && s.id != stage; });

    while (lines.size() > stages.size()) lines.removeLast();
    while (lines.size() < stages.size()) holder.addAndMakeVisible (lines.add (new Line (*this)));
    for (int i = 0; i < lines.size(); ++i)
    {
        auto& l = *lines[i];
        l.stage = stages[i];
        l.setButtonText (stages[i].name);
        l.setTitle (stages[i].name);
        l.onClick = [this, id = stages[i].id] { if (stage == id) return; stage = id; needle[0] = needle[1] = -100; motion[0]={}; motion[1]={}; lastTick=0; follow(); };
    }
    more.setVisible (now()->plugin);
    more.setEnabled (! session.isRecording());
    if (auto* w = getTopLevelComponent(); w != this) w->setName ("VU: " + session.at (track).json["name"].toString());
    resized();
    repaint();
    return true;
}

void VuView::tick()
{
    // The pointers live only until the song next changes, so they are asked for again.
    const int track = session.trackWith (channel);
    if (! session.has (track)) return;
    const auto fresh = session.stages (track);
    for (auto& s : stages) { s.in = s.out = nullptr; for (auto& f : fresh) if (f.id == s.id) { s.in = f.in; s.out = f.out; s.on = f.on; } }
    for (int i = 0; i < lines.size(); ++i) lines[i]->stage = stages[i];
    const auto time=juce::Time::getMillisecondCounterHiRes()*.001;
    const auto* point=now();
    const auto* probe=point ? (point->in ? point->in : point->out) : nullptr;
    for (int ch : {0,1}) needle[ch]=motion[ch].step(probe ? probe->level[ch] : -100.f,lastTick>0 ? time-lastTick : .033);
    lastTick=time;
    repaint();
}

juce::Rectangle<int> VuView::dials() const      { return getLocalBounds().reduced (12, 0).withTop (50).withHeight (122); }
juce::Rectangle<int> VuView::numbers() const    { return getLocalBounds().reduced (12, 0).withTop (180).withHeight (70); }

void VuView::resized()
{
    auto r = getLocalBounds().reduced (12, 0).withTrimmedTop (258).withTrimmedBottom (10);
    auto foot = r.removeFromBottom (28);
    clear.setBounds (foot.removeFromLeft (64));
    foot.removeFromLeft (6);
    more.setBounds (foot.removeFromLeft (108));
    reference.setBounds (foot.removeFromRight (170));
    r.removeFromBottom (8);
    r.removeFromTop (18);                    // the list's headings
    view.setBounds (r);
    const int high = lines.size() * 27;
    holder.setSize (r.getWidth() - (high > r.getHeight() ? view.getScrollBarThickness() : 0), high);
    for (int i = 0; i < lines.size(); ++i) lines[i]->setBounds (0, i * 27, holder.getWidth(), 26);
}

/** The scale of a real VU meter: even in volts, so 0 sits at about 70% and +3 at the end. */
void VuView::drawNeedle (juce::Graphics& g, juce::Rectangle<float> box, float vu, const char* side, bool lit) const
{
    const juce::Colour ink (0xff2a2418), hot (0xffb3261e);
    g.setGradientFill (juce::ColourGradient(juce::Colour(0xfffff3cd),box.getCentre(),juce::Colour(0xffd19a52),box.getTopLeft(),true));          // lamp-lit paper, in every theme
    g.fillRoundedRectangle (box, 4);
    juce::Graphics::ScopedSaveState state (g);
    g.reduceClipRegion (box.toNearestInt());

    const auto place = [] (float v) { return juce::jlimit (-0.02f, 1.03f, std::pow (10.0f, (v - 3) / 20)); };
    const juce::Point<float> hub (box.getCentreX(), box.getBottom() + 30);
    const float radius = box.getHeight() - 4, spread = 0.72f;
    const auto at = [&] (float amount, float far) { return hub.getPointOnCircumference (far, (amount * 2 - 1) * spread); };
    const auto arc = [&] (float from, float to, juce::Colour c, float thick)
    {
        juce::Path p;
        p.addCentredArc (hub.x, hub.y, radius, radius, 0, (place (from) * 2 - 1) * spread, (place (to) * 2 - 1) * spread, true);
        g.setColour (c);
        g.strokePath (p, juce::PathStrokeType (thick));
    };
    arc (-40, 0, ink, 1.5f);
    arc (0, 3, hot, 5);
    g.setFont (juce::FontOptions (10.0f, juce::Font::bold));
    for (const int v : { -20, -10, -7, -5, -3, -1, 0, 1, 2, 3 })
    {
        const float a = place ((float) v);
        g.setColour (v > 0 ? hot : ink);
        g.drawLine ({ at (a, radius), at (a, radius + 6) }, 1.5f);
        if (v == -1 || v == 1 || v == 2) continue;
        g.drawText (juce::String (std::abs (v)), juce::Rectangle<float> (24, 12).withCentre (at (a, radius + 13)), juce::Justification::centred);
    }
    g.setColour (ink);
    g.setFont (juce::FontOptions (15.0f, juce::Font::bold));
    g.drawText ("VU", box.withTrimmedTop (box.getHeight() * 0.55f).withHeight (18), juce::Justification::centred);
    g.setFont (juce::FontOptions (11.0f));
    g.drawText (side, box.reduced (7, 4), juce::Justification::bottomLeft);
    g.setColour (lit ? theme::red : juce::Colour (0xffcbb98d));
    g.fillEllipse (box.getRight() - 16, box.getBottom() - 16, 9, 9);

    const float a = juce::jmax (0.0f, place (vu));
    g.setColour (juce::Colours::black);
    g.drawLine ({ hub, at (a, radius + 3) }, 1.8f);
    studioFinish::glass(g,box);
}

void VuView::paint (juce::Graphics& g)
{
    const auto& t = theme::now();
    g.fillAll (tint (t.back));
    const auto* s = now();
    const int track = session.trackWith (channel);
    if (s == nullptr || ! session.has (track)) return;
    const bool in = s->in != nullptr;
    const auto* p = in ? s->in : s->out;

    auto top = getLocalBounds().reduced (12, 6).removeFromTop (40);
    g.setColour (tint (t.quiet));
    g.setFont (juce::FontOptions (12.0f));
    g.drawText ((p == nullptr || in ? "Going into, on " : "Coming out of, on ") + session.at (track).json["name"].toString(), top.removeFromTop (16), juce::Justification::centredLeft, true);
    g.setColour (tint (t.text));
    g.setFont (juce::FontOptions (17.0f, juce::Font::bold));
    g.drawText (s->name + (s->on ? "" : " (off)"), top, juce::Justification::centredLeft, true);

    auto pair = dials().toFloat();
    const auto left = pair.removeFromLeft (pair.getWidth() / 2 - 4);
    pair.removeFromLeft (8);
    drawNeedle (g, left, needle[0] - zero(), "Left", p != nullptr && p->clips > 0);
    drawNeedle (g, pair, needle[1] - zero(), "Right", p != nullptr && p->clips > 0);

    auto r = numbers();
    if (p == nullptr)
    {
        g.setColour (tint (t.quiet));
        g.setFont (juce::FontOptions (13.0f));
        g.drawFittedText ("This plugin isn't open on this Mac, so there is nothing to measure.", r, juce::Justification::centredLeft, 2);
    }
    else
    {
        const float peak = juce::jmax (p->peak[0], p->peak[1]), vu = juce::jmax (p->level[0], p->level[1]);
        auto row = r.removeFromTop (40);
        const int wide = row.getWidth() / 4;
        const float out = in && s->out != nullptr ? juce::jmax (s->out->peak[0], s->out->peak[1]) : -100.0f;
        const std::tuple<const char*, juce::String, juce::Colour> cells[] {
            { "Peak dBFS", dB (peak, true), colourOf (peak >= 0 ? Probe::Heat::over : peak >= Probe::hotFrom ? Probe::Heat::hot : Probe::Heat::silent) },
            { "Highest dBFS", dB (p->highest, true), colourOf (p->highest >= 0 ? Probe::Heat::over : p->highest >= Probe::hotFrom ? Probe::Heat::hot : Probe::Heat::silent) },
            { "Average VU", vu <= -99 ? juce::String ("-inf") : dB (vu - zero(), true), tint (t.line) },
            { in ? "Coming out" : "", in ? (s->out != nullptr ? dB (out, true) : juce::String ("-")) : juce::String(), tint (t.line) } };
        for (auto& [label, value, colour] : cells)
        {
            const auto cell = row.removeFromLeft (wide);
            if (juce::String (label).isEmpty()) continue;
            g.setColour (tint (t.quiet));
            g.setFont (juce::FontOptions (11.0f));
            g.drawText (label, cell.withHeight (14), juce::Justification::centredLeft);
            g.setColour (tint (t.text));
            g.setFont (juce::FontOptions (juce::Font::getDefaultMonospacedFontName(), 18.0f, juce::Font::bold));
            g.drawText (value, cell.withTrimmedTop (14).withHeight (21), juce::Justification::centredLeft);
            if (colour != tint (t.line)) { g.setColour (colour); g.fillRect (cell.getX(), cell.getY() + 36, cell.getWidth() - 14, 3); }
        }
        r.removeFromTop (4);
        const auto h = p->heat();
        drawLight (g, r.removeFromLeft (16).toFloat(), h);
        r.removeFromLeft (6);
        g.setFont (juce::FontOptions (13.0f));
        g.setColour (tint (t.text));
        g.drawFittedText (h == Probe::Heat::over ? "Went over 0 dBFS " + times (p->clips) + (p->highest > 0.05f ? ". Turn it down by " + dB (p->highest) + " dB or more before this point." : ". Turn it down a little before this point.")
                        : p->highest >= Probe::hotFrom ? "Hot: " + dB (-p->highest) + " dB left before 0 dBFS."
                        : p->highest > -60 ? "Healthy: " + dB (-p->highest) + " dB left before 0 dBFS." : juce::String ("Play the song to see the level."),
                          r, juce::Justification::centredLeft, 2, 0.9f);
    }

    const auto head = view.getBounds().withY (view.getY() - 18).withHeight (16);
    g.setColour (tint (t.quiet));
    g.setFont (juce::FontOptions (11.0f));
    g.drawText ("The whole chain: level going into each", head.withTrimmedLeft (3), juce::Justification::centredLeft);
    g.drawText ("Highest", head.withTrimmedRight (8), juce::Justification::centredRight);
}

//==============================================================================
VuWindow::VuWindow (Session& s, juce::Component& near) : DocumentWindow ("VU", juce::Colour (theme::now().back), closeButton), view (s)
{
    setUsingNativeTitleBar (true);
    setContentNonOwned (&view, true);
    setResizable (true, false);
    setResizeLimits (380, 400, 640, 1000);
    const auto by = near.getScreenBounds();
    setTopLeftPosition (by.getRight() - getWidth() - 30, by.getY() + 90);
    setVisible (near.isShowing());
}
