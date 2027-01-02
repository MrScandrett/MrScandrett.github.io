#include "PresetBrowser.h"
#include "RackPrograms.h"
#include "DialIndex.h"
#include "MechanicalSlider.h"
#include "StudioMaterials.h"
#include "RackView.h"
#include "EQPanel.h"
#include "DynamicsPanel.h"
#include "SpatialPanel.h"
#include "RackHardware.h"
#include "ChannelPanel.h"

static const juce::Colour ink (0xffece6d8), dim (0xffa9a498), amber (0xffffb454), glow (0xff6ff0d8), navy (0xff10172e);
static constexpr int gap = 12, header = 36, foldedHeight = header;

RackView::Look::Look()
{
    const auto put = [this] (int id, juce::Colour c) { setColour (id, c); };
    put (juce::TextButton::buttonColourId, juce::Colour (0xff3a3d43)); put (juce::TextButton::buttonOnColourId, amber);
    put (juce::TextButton::textColourOffId, ink); put (juce::TextButton::textColourOnId, juce::Colour (0xff1b1305));
    put (juce::ComboBox::backgroundColourId, juce::Colour (0xff07130f)); put (juce::ComboBox::textColourId, glow);
    put (juce::Label::textColourId, ink); put (juce::Slider::textBoxTextColourId, ink);
    put (juce::Slider::textBoxBackgroundColourId, juce::Colour (0xff0c0d0f)); put (juce::Slider::textBoxOutlineColourId, juce::Colours::transparentBlack);
    put (juce::PopupMenu::backgroundColourId, juce::Colour (0xff1d1f23)); put (juce::PopupMenu::textColourId, ink); put (juce::PopupMenu::headerTextColourId, amber);
    put (juce::PopupMenu::highlightedBackgroundColourId, amber); put (juce::PopupMenu::highlightedTextColourId, juce::Colour (0xff1b1305));
    put (juce::ScrollBar::thumbColourId, juce::Colour (0xff6a6d75));
}

void RackView::Look::drawButtonBackground (juce::Graphics& g, juce::Button& b, const juce::Colour& fill, bool over, bool down)
{
    const auto box = b.getLocalBounds().toFloat().reduced (0.5f);
    auto c = b.isEnabled() ? fill : fill.withMultipliedAlpha (0.4f);
    if (down) c = c.darker (0.25f); else if (over) c = c.brighter (0.15f);
    const bool inset = down || b.getToggleState();
    g.setColour (juce::Colours::black.withAlpha (.65f));
    g.fillRoundedRectangle (box,4);
    const auto key = box.reduced (1,1.5f).translated (0,inset ? 1.f : -.6f);
    g.setGradientFill (juce::ColourGradient (inset ? c.darker(.2f) : c.brighter(.15f),0,key.getY(),
                                            inset ? c : c.darker(.25f),0,key.getBottom(),false));
    g.fillRoundedRectangle (key,3);
    g.setColour (juce::Colours::white.withAlpha (inset ? .12f : .32f));
    g.drawRoundedRectangle (key,3,.8f);
    if(b.hasKeyboardFocus(false)){g.setColour(glow);g.drawRoundedRectangle(box.reduced(.5f),4,1.5f);}
}

void RackView::Look::drawComboBox (juce::Graphics& g, int w, int h, bool, int, int, int, int, juce::ComboBox& box)
{
    const auto r = juce::Rectangle<float> (0, 0, (float) w, (float) h).reduced (0.5f);
    g.setColour (box.findColour (juce::ComboBox::backgroundColourId));
    g.fillRoundedRectangle (r, 3);
    g.setColour (glow.withAlpha (box.hasKeyboardFocus(true) || box.isMouseOver() ? .95f : .45f));
    g.drawRoundedRectangle (r, 3, 1);
    juce::Path p;
    p.addTriangle ((float) w - 14, (float) h / 2 - 2, (float) w - 6, (float) h / 2 - 2, (float) w - 10, (float) h / 2 + 3);
    g.setColour (glow);
    g.fillPath (p);
}

void RackView::Look::drawRotarySlider (juce::Graphics& g, int x, int y, int w, int h, float pos, float, float, juce::Slider& s)
{
    const float size = (float) juce::jmin (w, h) - 3, reach = 2.4f, angle = (pos * 2 - 1) * reach;
    const auto box = juce::Rectangle<int> (x, y, w, h).toFloat().withSizeKeepingCentre (size, size);
    const auto lit = s.isColourSpecified (juce::Slider::rotarySliderFillColourId) ? s.findColour (juce::Slider::rotarySliderFillColourId) : glow;
    juce::Path ring, turn;
    ring.addCentredArc (box.getCentreX(), box.getCentreY(), size / 2 - 1, size / 2 - 1, 0, -reach, reach, true);
    const float zero = s.getMinimum() < 0 && s.getMaximum() > 0 ? ((float) s.valueToProportionOfLength (0) * 2 - 1) * reach : -reach;
    turn.addCentredArc (box.getCentreX(), box.getCentreY(), size / 2 - 1, size / 2 - 1, 0, zero, angle, true);
    g.setColour (juce::Colours::black.withAlpha (0.7f));
    g.strokePath (ring, juce::PathStrokeType (3));
    g.setColour (lit.withMultipliedAlpha (s.isEnabled() ? 1.0f : 0.4f));
    g.strokePath (turn, juce::PathStrokeType (2.5f));
    studioFinish::resetIndex (g, s, box.getCentre(), size / 2 - 1, -reach, reach);
    const auto cap = box.reduced (size * 0.13f);
    const auto center = box.getCentre();
    g.setColour (juce::Colours::black.withAlpha (.65f));
    g.fillEllipse (cap.translated (0,2));
    rackart::metal (g,cap,juce::Colour (0xffe2dfd2),juce::Colour (0xff4e5153));
    g.fillEllipse (cap);
    for (int i=0;i<32;++i)
    {
        const float a = i*juce::MathConstants<float>::twoPi/32;
        g.setColour (juce::Colours::black.withAlpha (.48f));
        g.drawLine ({center.getPointOnCircumference (cap.getWidth()*.43f,a),center.getPointOnCircumference (cap.getWidth()*.49f,a)},1);
    }
    const auto family=int(s.getProperties().getWithDefault("rackSeries",-1));
    const bool valve=family==int(rackart::Series::valve), line=family==int(rackart::Series::line);
    const auto enamel=juce::Colour(valve ? 0xff3d2419 : line ? 0xff125353 : family==int(rackart::Series::limiter) ? 0xff141a24 : 0xff303236);
    studioFinish::grip (g,cap.reduced (cap.getWidth()*(valve ? .045f : .09f)),enamel);
    if (family>=0)
    {
        for (int k=0;k<=10;++k)
        {
            const auto a=reach*(k*.2f-1);
            g.setColour(juce::Colours::white.withAlpha(k%5==0?.88f:.46f));
            g.drawLine({center.getPointOnCircumference(size*.425f,a),center.getPointOnCircumference(size*.455f,a)},1);
        }
        if (valve)
        {
            g.setColour(juce::Colour(0xffd6b57b));
            g.fillEllipse(cap.withSizeKeepingCentre(7,7));
        }
    }
    g.setColour (juce::Colours::white.withAlpha (0.16f));
    g.drawEllipse (cap.reduced (0.5f), 1);
    g.setColour (ink.withMultipliedAlpha (s.isEnabled() ? 1.0f : 0.5f));
    g.drawLine ({ box.getCentre().getPointOnCircumference (cap.getWidth() * 0.2f, angle), box.getCentre().getPointOnCircumference (cap.getWidth() / 2 - 3, angle) }, 2.4f);
}

//==============================================================================
/** A small key in a unit's header. */
struct RackView::Glyph : juce::Button
{
    enum Shape { fold, up, down, out, remove };
    Glyph (Shape s, const juce::String& name, const juce::String& tip) : Button (name), shape (s)    { setTitle (name); setTooltip (tip); setWantsKeyboardFocus (false); }
    void paintButton (juce::Graphics& g, bool over, bool pressed) override
    {
        const auto r = getLocalBounds().toFloat().reduced (1);
        const auto line = juce::Colour (theme::now().text);
        if (isEnabled() && (over || pressed)) { g.setColour (line.withAlpha (pressed ? 0.25f : 0.13f)); g.fillRoundedRectangle (r, 5); }
        const auto c = r.getCentre();
        juce::Path p;
        switch (shape)
        {
            case fold:   p.startNewSubPath (-4, -2); p.lineTo (0, 3); p.lineTo (4, -2); if (getToggleState()) p.applyTransform (juce::AffineTransform::rotation (-juce::MathConstants<float>::halfPi)); break;
            case up:     p.startNewSubPath (-4, 2); p.lineTo (0, -3); p.lineTo (4, 2); break;
            case down:   p.startNewSubPath (-4, -2); p.lineTo (0, 3); p.lineTo (4, -2); break;
            case out:    p.addRectangle (-5, -2, 7, 7); p.startNewSubPath (-1, 1); p.lineTo (5, -5); p.startNewSubPath (1, -5); p.lineTo (5, -5); p.lineTo (5, -1); break;
            case remove: p.startNewSubPath (-4, -4); p.lineTo (4, 4); p.startNewSubPath (4, -4); p.lineTo (-4, 4); break;
        }
        g.setColour (line.withMultipliedAlpha (isEnabled() ? 1.0f : 0.35f));
        g.strokePath (p, juce::PathStrokeType (1.6f), juce::AffineTransform::translation (c));
    }
    const Shape shape;
};

/** The channel strip laid out as one wide plate. */
struct RackView::StripFace : ChannelPanel
{
    StripFace (Session& s, int index) : ChannelPanel (s, index)
    {
        for (auto* b : { &choirButton, &boardButton, &ampButton }) b->setVisible (false);
        setSize (820, 116);
    }
    void resized() override
    {
        auto r = getLocalBounds().reduced (10, 6);
        auto top = r.removeFromTop (46);
        knobs[ChannelStrip::trim]->setBounds (top.removeFromLeft (62).withTrimmedBottom (13));
        for (auto* b : { &phase, &lowCut }) { top.removeFromLeft (6); b->setBounds (top.removeFromLeft (52).withSizeKeepingCentre (52, 26)); }
        for (auto* b : { &lowpass, &eq }) { b->setBounds (top.removeFromRight (52).withSizeKeepingCentre (52, 26)); top.removeFromRight (6); }
        curve = top.reduced (8, 0);
        r.removeFromTop (8);
        const int first = ChannelStrip::lo, wide = r.getWidth() / (ChannelStrip::numValues - first);
        for (int i = first; i < ChannelStrip::numValues; ++i) knobs[i]->setBounds (r.removeFromLeft (wide).withTrimmedBottom (13));
    }
    void paint (juce::Graphics& g) override
    {
        g.setColour (juce::Colour (theme::now().panel));
        g.fillRoundedRectangle (getLocalBounds().toFloat(), 4);
        studioFinish::panel (g,getLocalBounds().toFloat(),false);
        ChannelPanel::paint (g);
    }
};

struct RackView::RackMenu : studioPresets::Picker
{
    template<class Face, class Unit, size_t N, class Setter>
    void bind (Face& face, const rackPrograms::Program<Unit> (&bank)[N], Setter setter,
               typename Unit::Settings InsertUnit::Settings::* field,
               typename Unit::Settings (*get)(const juce::var&, const juce::String&))
    {
        using namespace studioPresets;
        family=InsertUnit::nameOf(face.slot);
        for (int i=0;i<int(N);++i) addItem (bank[i].name,i+1);
        read=[&face,&bank,get](int i){
            auto settings=get(face.rack.session.at(face.rack.track).json,face.slot);
            auto& values=settings.value;
            if(i>=0)for(int k=0;k<int(std::size(values));++k)
                if(bank[i].includes(k))values[k]=bank[i].settings.value[k];
            return Values(std::begin(values),std::end(values));
        };
        valid=[](const Values& v){
            if(v.size()!=std::size(Unit::low))return false;
            for(size_t k=0;k<v.size();++k)
                if(!std::isfinite(v[k]) || v[k]<Unit::low[k] || v[k]>Unit::high[k])return false;
            return std::floor(v.back())==v.back() || std::is_same_v<Unit,ConsoleSum>;
        };
        audition=[&face,field](const Values& v)->Stop{
            auto& rack=face.rack;
            if(rack.session.isRecording())return {};
            for(auto& d:rack.session.devices(rack.track))
                if(d.id==face.slot && d.on)
                    if(auto* u=dynamic_cast<InsertUnit*>(d.plugin)){
                        auto settings=u->currentSettings();
                        std::copy(v.begin(),v.end(),(settings.*field).value);
                        return u->comparison->begin(settings);
                    }
            return {};
        };
        commit=[&face,setter](const Values& values){
            auto& rack=face.rack;
            if(rack.locked || rack.session.isRecording())return;
            rack.session.checkpoint();
            for(int k=0;k<int(values.size());++k)
                (rack.session.*setter)(rack.track,k,values[size_t(k)],face.slot);
            face.follow();
            rack.touched();
        };
        onChange=[this]{if(getSelectedId())commit(read(getSelectedItemIndex()));};
    }

    template<class Bank, class Settings>
    void reflect (const Bank& bank, const Settings& current)
    {
        int match = 0;
        for (int i=0; i<int(std::size(bank)); ++i)
        {
            bool same = true;
            for (int k=0; k<int(std::size(current.value)); ++k)
                if (bank[i].includes(k) && std::abs(current.value[k]-bank[i].settings.value[k]) > .0001) same = false;
            if (same) { match=i+1; break; }
        }
        setSelectedId (match, juce::dontSendNotification);
    }
};

struct RackView::TapeFace : rackart::Face
{
    RackView& rack;
    bool turning = false;
    MechanicalSlider knobs[8];
    juce::ComboBox speed;
    const char* labels[8] { "Drive", "Bias", "Bump", "Trim", "Mix", "Wow", "Flutter", "Hiss" };
    RackMenu programs;
    void refreshProgram()
    {
        programs.reflect (rackPrograms::tape, Session::tapeSettings (rack.session.at (rack.track).json, slot));
    }
    juce::String slot;
    explicit TapeFace (RackView& r, juce::String uid) : rack (r), slot (uid)
    {
        setSize (430, 266);
        addAndMakeVisible (programs);
        programs.setBounds (212, 3, 208, 26);
        programs.setTitle ("Tape presets");
        programs.setTextWhenNothingSelected ("Custom");
        programs.setTooltip ("Sets speed, mix and tape controls. Home reel and Worn loop include hiss.");
        programs.bind (*this, rackPrograms::tape, &Session::setTape, &InsertUnit::Settings::tape, &Session::tapeSettings);
        addAndMakeVisible (speed);
        speed.setBounds (267,191,143,32);
        speed.setTitle ("Tape speed");
        speed.addItemList ({"7.5 ips","15 ips","30 ips"},1);
        speed.setTooltip ("Faster tape extends treble and raises the head bump frequency.");
        speed.onChange = [this] {
            if (!speed.getSelectedId()) return;
            rack.session.checkpoint();
            rack.session.setTape (rack.track,TapeMachine::speed,speed.getSelectedItemIndex(), slot);
            refreshProgram();
            rack.touched();
        };
        for (int k=0;k<8;++k)
        {
            auto& d = knobs[k];
            addAndMakeVisible (d);
            d.setTitle (labels[k]);
            d.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
            d.setTextBoxStyle (juce::Slider::TextBoxBelow, false, 76, 21);
            d.setRange (TapeMachine::low[k], TapeMachine::high[k], k==4 ? .01 : .1);
            d.setTextValueSuffix (k==1 || k==5 || k==6 ? " %" : k==4 ? "" : " dB");
            const char* tips[] { "Push peaks into soft saturation.", "Positive bias softens treble and increases saturation.",
                "Boost bass resonance at the playback head.", "Match loudness before comparing.", "Blend dry and processed audio.",
                "Slow stereo pitch drift.", "Fast stereo pitch wobble.", "Tape noise level. Set to -100 dB for silence." };
            d.setTooltip (tips[k]);
            d.setDoubleClickReturnValue (true, TapeMachine::Settings{}.value[k]);
            d.setColour (juce::Slider::rotarySliderFillColourId, amber);
            d.setBounds (8+83*(k%5), k<5 ? 51 : 169, 82, 86);
            d.onDragStart = [this] { turning = true; rack.session.checkpoint(); };
            d.onDragEnd = [this] { turning = false; rack.touched(); };
            d.onValueChange = [this,k]
            {
                if (! turning) rack.session.checkpoint();
                rack.session.setTape (rack.track,k,knobs[k].getValue(), slot);
                refreshProgram();
                if (! turning) rack.touched();
            };
        }
        mount (rackart::Series::reel);
    }
    void follow()
    {
        const auto s = Session::tapeSettings (rack.session.at (rack.track).json, slot);
        for (int k=0;k<8;++k) knobs[k].setValue (s.value[k],juce::dontSendNotification);
        speed.setSelectedId (1+juce::roundToInt (s.value[TapeMachine::speed]),juce::dontSendNotification);
        refreshProgram();
        setEnabled (! rack.locked);
    }
    void paint (juce::Graphics& g) override
    {
        plate (g, juce::Colour (0xff30241f));
        g.setColour (amber);
        g.drawText ("TAPE MACHINE    /    REEL",12,4,196,24,juce::Justification::centredLeft);
        g.setColour (ink);
        for (int k=0;k<8;++k) g.drawText (labels[k],8+83*(k%5),k<5 ? 32 : 149,82,20,juce::Justification::centred);
        g.drawText ("TAPE SPEED",267,150,143,28,juce::Justification::centred);
    }
};

struct RackView::ConsoleFace : rackart::Face
{
    RackView& rack;
    bool turning = false;
    MechanicalSlider knobs[5];
    const char* labels[5] { "Drive", "Bleed", "Tolerance", "Trim", "Mix" };
    RackMenu programs;
    juce::String slot;
    explicit ConsoleFace (RackView& r, juce::String uid) : rack (r), slot (uid)
    {
        setSize (430, 182);
        addAndMakeVisible(programs);
        programs.setBounds(212,3,208,26);
        programs.setTitle("Console presets");
        programs.setTextWhenNothingSelected("Custom");
        programs.bind(*this,rackPrograms::console,&Session::setConsole,&InsertUnit::Settings::console,&Session::consoleSettings);
        for (int k=0;k<5;++k)
        {
            auto& d = knobs[k];
            addAndMakeVisible (d);
            d.setTitle (labels[k]);
            d.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
            d.setTextBoxStyle (juce::Slider::TextBoxBelow, false, 76, 21);
            d.setRange (ConsoleSum::low[k], ConsoleSum::high[k], k==4 ? .01 : .1);
            d.setTextValueSuffix (k==2 ? " %" : k==4 ? "" : " dB");
            const char* tips[] { "Push the summed signal into soft saturation with gain compensation.",
                "Low-frequency left/right leakage. Set to -90 dB for off.",
                "Track-specific gain and treble differences. Zero matches both channels.",
                "Match output loudness before comparing.", "Blend the processed and original signals." };
            d.setTooltip (tips[k]);
            d.setDoubleClickReturnValue (true, ConsoleSum::Settings{}.value[k]);
            d.setColour (juce::Slider::rotarySliderFillColourId, amber);
            d.setBounds (8+83*k, 51, 82, 86);
            d.onDragStart = [this] { turning = true; rack.session.checkpoint(); };
            d.onDragEnd = [this] { turning = false; rack.touched(); };
            d.onValueChange = [this,k]
            {
                if (! turning) rack.session.checkpoint();
                rack.session.setConsole (rack.track,k,knobs[k].getValue(), slot);
                programs.reflect(rackPrograms::console,Session::consoleSettings(rack.session.at(rack.track).json,slot));
                if (! turning) rack.touched();
            };
        }
        mount (rackart::Series::line);
    }
    void follow()
    {
        const auto s = Session::consoleSettings (rack.session.at (rack.track).json, slot);
        for (int k=0;k<5;++k) knobs[k].setValue (s.value[k],juce::dontSendNotification);
        programs.reflect(rackPrograms::console,s);
        setEnabled (! rack.locked);
    }
    void paint (juce::Graphics& g) override
    {
        plate (g, juce::Colour (0xff153537));
        g.setColour (amber);
        g.drawText ("CONSOLE SUM",12,4,192,24,juce::Justification::centredLeft);
        g.setColour (ink);
        for (int k=0;k<5;++k) g.drawText (labels[k],8+83*k,32,82,20,juce::Justification::centred);
        g.drawText ("Route tracks to this bus to saturate their sum.",8,143,414,28,juce::Justification::centred);
    }
};

struct RackView::FetFace : rackart::Face
{
    RackView& rack;
    bool turning = false;
    MechanicalSlider knobs[5];
    const char* labels[5] { "Input", "Output", "Attack", "Release", "Mix" };
    RackMenu programs;
    void refreshProgram()
    {
        programs.reflect (rackPrograms::fet, Session::fetSettings (rack.session.at (rack.track).json, slot));
    }
    juce::String slot;
    explicit FetFace (RackView& r, juce::String uid) : rack (r), slot (uid)
    {
        setSize (430, 182);
        addAndMakeVisible (programs);
        programs.setBounds (8, 3, 192, 26);
        programs.setTitle ("FET compressor presets");
        programs.setTextWhenNothingSelected ("Custom");
        programs.setTooltip ("Sets input, output, timing, mix and ratio. Adjust Input while watching GR.");
        programs.bind (*this, rackPrograms::fet, &Session::setFet, &InsertUnit::Settings::fet, &Session::fetSettings);
        for (int k=0;k<5;++k)
        {
            auto& d = knobs[k];
            addAndMakeVisible (d);
            d.setTitle (labels[k]);
            d.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
            d.setTextBoxStyle (juce::Slider::TextBoxBelow, false, 76, 21);
            d.setRange (Fet76::low[k], Fet76::high[k], k==4 ? .01 : .1);
            if (k<4) d.setTextValueSuffix (k==2 ? " us" : k==3 ? " ms" : " dB");
            if (k==2 || k==3) { d.setSkewFactor (.4); d.setRange (Fet76::low[k], Fet76::high[k], 1); }
            d.setDoubleClickReturnValue (true, Fet76::Settings{}.value[k]);
            d.setColour (juce::Slider::rotarySliderFillColourId, amber);
            d.setBounds (8+83*k, 51, 82, 86);
            d.onDragStart = [this] { turning = true; rack.session.checkpoint(); };
            d.onDragEnd = [this] { turning = false; rack.touched(); };
            d.onValueChange = [this,k]
            {
                if (! turning) rack.session.checkpoint();
                rack.session.setFet (rack.track,k,knobs[k].getValue(), slot);
                refreshProgram();
                if (! turning) rack.touched();
            };
        }
        const char* names[] {"4:1","8:1","12:1","20:1","ALL"};
        for (int k=0;k<5;++k)
        {
            auto& button = ratios[k];
            addAndMakeVisible (button);
            button.setButtonText (names[k]);
            button.setBounds (12+82*k,144,78,28);
            button.setColour (juce::TextButton::buttonOnColourId, amber);
            button.setColour (juce::TextButton::textColourOnId, juce::Colours::black);
            button.onClick = [this,k] {
                rack.session.checkpoint();
                rack.session.setFet (rack.track,5,k, slot);
                follow();
                rack.touched();
            };
        }
        mount (rackart::Series::limiter);
    }
    juce::TextButton ratios[5];
    float gr = 0;
    void tick (bool idle, double elapsed)
    {
        const float next = power ? std::max (idle ? 0.f : rack.session.fetReduction (rack.track, slot), gr-float(30*elapsed)) : 0.f;
        if (gr==next) return;
        gr=next;
        repaint (237,10,225,32);
    }
    void follow()
    {
        const auto s = Session::fetSettings (rack.session.at (rack.track).json, slot);
        for (int k=0;k<5;++k) knobs[k].setValue (s.value[k],juce::dontSendNotification);
        for (int k=0;k<5;++k) ratios[k].setToggleState (k==int(s.value[5]+.5),juce::dontSendNotification);
        refreshProgram();
        setEnabled (! rack.locked);
    }
    void paint (juce::Graphics& g) override
    {
        plate (g, juce::Colour (0xff111922));
        g.setColour (amber);

        for (int i=0; i<24; ++i)
        {
            const auto light=i>=12 ? theme::red : amber;
            const float amount=juce::jlimit(0.f,1.f,gr-i);
            if (amount>0)
            {
                g.setColour(light.withAlpha(.13f*amount));
                g.fillRoundedRectangle(float(300-i*4),9,7,13,2);
            }
            g.setColour(light.withAlpha(.16f+.84f*amount));
            g.fillRect(302-i*4,11,3,9);
        }
        g.setColour (juce::Colours::white);
        g.drawText ("GR  " + juce::String (gr,1) + " dB",310,4,108,24,juce::Justification::centredRight);
        for (int k=0;k<5;++k) g.drawText (labels[k],8+83*k,32,82,20,juce::Justification::centred);
    }
};

struct RackView::TubeFace : rackart::Face
{
    RackView& rack;
    bool turning = false;
    MechanicalSlider knobs[TubePre::model];
    juce::ComboBox mode;
    const char* labels[TubePre::model] { "Drive", "Treble", "Bass", "Output", "Mix", "Bias", "Shift", "Sag", "Recovery", "Core" };
    RackMenu programs;
    void refreshProgram()
    {
        programs.reflect (rackPrograms::valves, Session::tubeSettings (rack.session.at (rack.track).json, slot));
    }
    juce::String slot;
    explicit TubeFace (RackView& r, juce::String uid) : rack (r), slot (uid)
    {
        setSize (430, 288);
        addAndMakeVisible (programs);
        programs.setBounds (212, 3, 208, 26);
        programs.setTitle ("Tube presets");
        programs.setTextWhenNothingSelected ("Custom");
        programs.setTooltip ("Keeps Mix. Valve 47 restores the previous four-control tone and retains model settings.");
        programs.bind (*this, rackPrograms::valves, &Session::setTube, &InsertUnit::Settings::tube, &Session::tubeSettings);
        addAndMakeVisible (mode);
        mode.setBounds (161, 146, 259, 28);
        mode.setTitle ("Triode model");
        mode.setTooltip ("Classic keeps the original sound. Dynamic responds to input level. ADAA smooths the clipping between samples.");
        mode.addItemList ({ "Classic", "Dynamic", "Dynamic + ADAA" }, 1);
        mode.onChange = [this]
        {
            if (! mode.getSelectedId()) return;
            rack.session.checkpoint();
            rack.session.setTube (rack.track, TubePre::model, mode.getSelectedItemIndex(), slot);
            follow();
            rack.touched();
        };
        for (int k=0;k<TubePre::model;++k)
        {
            auto& d = knobs[k];
            addAndMakeVisible (d);
            d.setTitle (labels[k]);
            d.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
            d.setTextBoxStyle (juce::Slider::TextBoxBelow, false, 76, 21);
            d.setRange (TubePre::low[k], TubePre::high[k], k==4 ? .01 : k>=5 ? 1. : .1);
            if (k!=4) d.setTextValueSuffix (k==8 ? " ms" : k>=5 ? " %" : " dB");
            if (k>=5)
            {
                const char* tips[] { "Sets clipping asymmetry. Zero with Shift at zero gives symmetric saturation.",
                    "Moves the bias as the input gets louder.", "Loud passages reduce headroom on both channels.",
                    "Time for the simulated supply to recover after a loud passage.",
                    "Output transformer saturation and magnetic memory. Strongest on bass. Zero bypasses the transformer." };
                d.setTooltip (tips[k-5]);
            }
            d.setDoubleClickReturnValue (true, TubePre::Settings{}.value[k]);
            d.setColour (juce::Slider::rotarySliderFillColourId, amber);
            if (k<5) d.setBounds (8+83*k, 51, 82, 86);
            else d.setBounds (8+83*(k-5), 196, 82, 86);
            d.onDragStart = [this] { turning = true; rack.session.checkpoint(); };
            d.onDragEnd = [this] { turning = false; rack.touched(); };
            d.onValueChange = [this,k]
            {
                if (! turning) rack.session.checkpoint();
                rack.session.setTube (rack.track,k,knobs[k].getValue(), slot);
                refreshProgram();
                if (! turning) rack.touched();
            };
        }
        mount (rackart::Series::valve);
    }
    void follow()
    {
        const auto s = Session::tubeSettings (rack.session.at (rack.track).json, slot);
        for (int k=0;k<TubePre::model;++k) knobs[k].setValue (s.value[k],juce::dontSendNotification);
        mode.setSelectedId (1+juce::roundToInt (s.value[TubePre::model]), juce::dontSendNotification);
        for (int k=5; k<TubePre::core; ++k) knobs[k].setEnabled (mode.getSelectedId() > 1);
        refreshProgram();
        setEnabled (! rack.locked);
    }
    void paint (juce::Graphics& g) override
    {
        plate (g, juce::Colour (0xff473834));
        g.setColour (amber);
        g.drawText ("6SN7 GT   /   DUAL TRIODE", 0, 4, 210, 24, juce::Justification::centred);
        g.setColour (ink);
        g.setColour (juce::Colour (0xff211913));
        g.fillRect (0, 141, 430, 39);
        g.setColour (amber);
        g.drawText ("TRIODE MODEL", 12,146,143,28,juce::Justification::centredLeft);
        g.setColour (ink);
        for (int k=5;k<TubePre::model;++k) g.drawText (labels[k],8+83*(k-5),179,82,20,juce::Justification::centred);
        for (int k=0;k<5;++k) g.drawText (labels[k],8+83*k,32,82,20,juce::Justification::centred);
    }
};

struct RackView::KaleidoFace : juce::Component
{
    struct Dial : MechanicalSlider
    {
        juce::String name;
        int key = -1;           // of Kaleido::Settings, or -1 for the whole unit's mix
    };

    explicit KaleidoFace (RackView& r) : rack (r)
    {
        for (juce::Button* b : std::initializer_list<juce::Button*> { &back, &next }) { addAndMakeVisible (b); b->setWantsKeyboardFocus (false); }
        back.setTitle ("Previous program"); next.setTitle ("Next program");
        back.onClick = [this] { step (-1); };
        next.onClick = [this] { step (1); };
        combo (programs, "Program", [this] (int id) { if (id > 0) change ([&] { now.v = kaleido::programs[id - 1].values; }); });
        juce::String group;
        for (int i = 0; i < (int) std::size (kaleido::programs); ++i)
        {
            const auto& p = kaleido::programs[i];
            if (group != p.group) { group = p.group; programs.addSectionHeading (group); }
            programs.addItem (p.name, i + 1);
        }
        programs.setTextWhenNothingSelected ("Your own settings");
        programs.setWantsKeyboardFocus(true);
        programs.family="Kaleido 8";
        using namespace studioPresets;
        programs.read=[this](int i){
            const auto& patch=i<0 ? now.v : kaleido::programs[i].values;
            Values result(patch.begin(),patch.end());
            result.push_back(now.wet);
            return result;
        };
        programs.valid=[](const Values& v){
            if(v.size()!=kaleido::numKeys+1 || !(v.back()>=0 && v.back()<=1))return false;
            Kaleido::Settings checked;
            std::copy_n(v.begin(),checked.v.size(),checked.v.begin());
            checked.tidy();
            return std::equal(checked.v.begin(),checked.v.end(),v.begin());
        };
        programs.audition=[this](const Values& v)->Stop{
            if(rack.session.isRecording())return {};
            for(auto& d:rack.session.devices(rack.track))
                if(d.unit==InsertUnit::kaleidoType && d.on)
                    if(auto* u=dynamic_cast<InsertUnit*>(d.plugin)){
                        auto settings=u->currentSettings();
                        std::copy_n(v.begin(),settings.kaleido.v.size(),settings.kaleido.v.begin());
                        settings.kaleido.wet=v.back();
                        settings.kaleido.tidy();
                        return u->comparison->begin(settings);
                    }
            return {};
        };
        programs.commit=[this](const Values& v){
            if(!rack.session.isRecording())change([&]{
                std::copy_n(v.begin(),now.v.size(),now.v.begin());
                now.wet=v.back();
            });
        };
        for (int i = 0; i < 3; ++i)
        {
            auto& b = routes[i];
            addAndMakeVisible (b);
            b.setButtonText (kaleido::globals[kaleido::kRoute].names[i]);
            b.setWantsKeyboardFocus (false);
            b.onClick = [this, i] { change ([&] { now.v[kaleido::kRoute] = i; }); };
        }
        for (int e = 0; e < 2; ++e)
        {
            combo (types[e], juce::String ("Engine ") + (e == 0 ? "A" : "B") + " algorithm", [this, e] (int id) { change ([&] { now.load (e, id - 1); }); });
            for (int i = 0; i < (int) std::size (kaleido::algorithms); ++i) types[e].addItem (kaleido::algorithms[i].name, i + 1);
            for (int i = 0; i < 6; ++i)
            {
                dial (dials[e][i], Kaleido::Settings::keyOf (e, i));
                combo (lists[e][i], {}, [this, e, i] (int id) { const int key = Kaleido::Settings::keyOf (e, i); change ([&] { now.v[(size_t) key] = now.limits (key).low + id - 1; }); });
            }
            dial (mixes[e], e == 0 ? kaleido::kAMix : kaleido::kBMix);
        }
        for (int m = 0; m < 2; ++m) combo (movers[m], m == 0 ? "LFO moves" : "Loudness moves", [this, m] (int id) { change ([&] { now.v[m == 0 ? kaleido::kLfoTo : kaleido::kEnvTo] = id - 1; }); });
        combo (shape, "LFO shape", [this] (int id) { change ([&] { now.v[kaleido::kLfoShape] = id - 1; }); });
        for (int i = 0; i < 4; ++i) shape.addItem (kaleido::globals[kaleido::kLfoShape].names[i], i + 1);
        dial (rate, kaleido::kLfoRate); dial (depth, kaleido::kLfoDepth); dial (loud, kaleido::kEnvDepth); dial (level, kaleido::kLevel); dial (wet, -1);
        setSize (820, 384);
        follow (true);
    }

    void combo (juce::ComboBox& b, const juce::String& name, std::function<void (int)> chosen)
    {
        addAndMakeVisible (b);
        b.setTitle (name);
        b.setWantsKeyboardFocus (false);
        b.onChange = [&b, chosen] { chosen (b.getSelectedId()); };
    }
    void dial (Dial& d, int key)
    {
        addAndMakeVisible (d);
        d.key = key;
        d.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
        d.setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
        d.setScrollWheelEnabled (false);        // the wheel moves the rack
        d.setWantsKeyboardFocus (false);
        d.onDragStart = [this] { turning = true; rack.session.checkpoint(); };
        d.onDragEnd = [this] { turning = false; rack.touched(); };
        d.onValueChange = [this, &d]
        {
            const double v = d.getValue();
            change ([&] { (d.key < 0 ? now.wet : now.v[(size_t) d.key]) = d.key < 0 ? v / 100 : v; }, ! turning);
        };
    }

    void step (int by)
    {
        const int count = (int) std::size (kaleido::programs), at = now.program();
        change ([&] { now.v = kaleido::programs[at < 0 ? 0 : (at + by + count) % count].values; });
    }

    void change (const std::function<void()>& edit, bool newStep = true)
    {
        if (rack.locked) return follow (true);
        if (newStep) rack.session.checkpoint();
        edit();
        now.tidy();
        rack.session.setKaleido (rack.track, now);
        show();
        if (newStep) rack.touched();
    }

    void follow (bool always = false)
    {
        const auto song = Session::kaleidoSettings (rack.session.at (rack.track).json);
        if (! always && song == now) return;
        now = song;
        show();
    }

    static juce::String words (const kaleido::Control& c, double v)
    {
        if (c.names != nullptr) return c.names[juce::roundToInt (v - c.low)];
        if (std::abs (v) >= 1000 && juce::String (c.unit) == "Hz") return juce::String (v / 1000, 1) + " kHz";
        const int places = c.step >= 1 || std::abs (v) >= 100 ? 0 : c.step >= 0.1 ? 1 : 2;
        return juce::String (v, places) + " " + c.unit;
    }

    void put (Dial& d, const kaleido::Control& c, double v, const juce::String& name, const juce::String& full)
    {
        juce::NormalisableRange<double> range (c.low, c.high, c.step);
        if (c.log) range.setSkewForCentre (std::sqrt (c.low * c.high));
        d.setNormalisableRange (range);
        d.name = name;
        d.setTitle (full);
        d.setTooltip (full + ". Double-click for its usual setting.");
        d.setDoubleClickReturnValue (true, c.normal);
        d.textFromValueFunction = [c] (double x) { return words (c, x); };
        d.setValue (v, juce::dontSendNotification);
    }

    void show()
    {
        const auto& v = now.v;
        programs.setSelectedId (now.program() + 1, juce::dontSendNotification);
        for (int i = 0; i < 3; ++i) routes[i].setToggleState ((int) v[kaleido::kRoute] == i, juce::dontSendNotification);
        juce::StringArray targets { "Nothing" };
        for (int e = 0; e < 2; ++e)
        {
            const juce::String letter (e == 0 ? "A" : "B");
            const auto& a = kaleido::algorithms[now.type (e)];
            types[e].setSelectedId (now.type (e) + 1, juce::dontSendNotification);
            for (int i = 0; i < 6; ++i)
            {
                const auto& c = a.controls[i];
                const bool used = i < a.count, list = used && c.names != nullptr;
                const double value = v[(size_t) Kaleido::Settings::keyOf (e, i)];
                dials[e][i].setVisible (used && ! list);
                lists[e][i].setVisible (list);
                if (list)
                {
                    lists[e][i].clear (juce::dontSendNotification);
                    for (int n = 0; n <= juce::roundToInt (c.high - c.low); ++n) lists[e][i].addItem (c.names[n], n + 1);
                    lists[e][i].setSelectedId (juce::roundToInt (value - c.low) + 1, juce::dontSendNotification);
                    lists[e][i].setTitle (letter + " " + c.label);
                }
                else if (used) put (dials[e][i], c, value, c.label, letter + " " + c.label);
                targets.add (letter + ": " + (used ? c.label : "(unused)"));
            }
            targets.add (letter + ": Mix");
            const int key = e == 0 ? kaleido::kAMix : kaleido::kBMix;
            put (mixes[e], kaleido::globals[key], v[(size_t) key], "Mix", letter + " mix");
            mixes[e].setVisible (a.count > 0);
        }
        for (int m = 0; m < 2; ++m)
        {
            movers[m].clear (juce::dontSendNotification);
            movers[m].addItemList (targets, 1);
            movers[m].setSelectedId ((int) v[m == 0 ? kaleido::kLfoTo : kaleido::kEnvTo] + 1, juce::dontSendNotification);
        }
        shape.setSelectedId ((int) v[kaleido::kLfoShape] + 1, juce::dontSendNotification);
        const auto one = [&] (Dial& d, const char* name) { const auto& c = kaleido::globals[d.key]; put (d, c, v[(size_t) d.key], name, c.label); };
        one (rate, "Rate"); one (depth, "Depth"); one (loud, "Depth"); one (level, "Level");
        put (wet, kaleido::Control { "Mix", 0, 100, 100, "%", 1, false, nullptr }, now.wet * 100, "Mix", "Kaleido 8 mix");
        for (auto* c : getChildren()) c->setEnabled (! rack.locked);
        repaint();
    }

    void resized() override
    {
        back.setBounds (184, 12, 26, 30); programs.setBounds (212, 12, 206, 30); next.setBounds (420, 12, 26, 30);
        int x = 566;
        for (int i = 0; i < 3; ++i) { const int w = i == 2 ? 100 : 72; routes[i].setBounds (x, 14, w, 26); x += w + 2; }
        for (int e = 0; e < 2; ++e)
        {
            const auto p = panel (e);
            types[e].setBounds (p.getX() + 34, p.getY() + 8, 190, 26);
            for (int i = 0; i < 7; ++i)
            {
                const auto cell = juce::Rectangle<int> (p.getX() + 6 + (i % 4) * 97, p.getY() + 72 + (i / 4) * 70, 97, 68);
                auto& d = i == 6 ? mixes[e] : dials[e][i];
                d.setBounds (cell.withHeight (40).withSizeKeepingCentre (42, 40));
                if (i < 6) lists[e][i].setBounds (cell.withHeight (40).withSizeKeepingCentre (92, 26));
            }
        }
        const auto l = panel (2), n = panel (3), o = panel (4);
        movers[0].setBounds (l.getX() + 10, l.getY() + 26, 130, 24); shape.setBounds (l.getX() + 10, l.getY() + 58, 130, 24);
        rate.setBounds (l.getX() + 170, l.getY() + 16, 42, 40); depth.setBounds (l.getX() + 254, l.getY() + 16, 42, 40);
        movers[1].setBounds (n.getX() + 10, n.getY() + 26, 130, 24); loud.setBounds (n.getX() + 166, n.getY() + 16, 42, 40);
        level.setBounds (o.getX() + 34, o.getY() + 16, 42, 40); wet.setBounds (o.getX() + 128, o.getY() + 16, 42, 40);
    }

    static juce::Rectangle<int> panel (int i)
    {
        static const juce::Rectangle<int> all[] { { 8, 54, 399, 216 }, { 413, 54, 399, 216 }, { 8, 278, 330, 98 }, { 344, 278, 236, 98 }, { 586, 278, 226, 98 } };
        return all[i];
    }

    void paint (juce::Graphics& g) override
    {
        g.setGradientFill ({ navy.brighter (0.1f), 0, 0, navy.darker (0.3f), 0, (float) getHeight(), false });
        g.fillRoundedRectangle (getLocalBounds().toFloat(), 4);
        studioFinish::panel (g,getLocalBounds().toFloat(),false);
        g.setColour (ink);
        g.setFont (juce::FontOptions (20.0f, juce::Font::bold));
        g.drawText ("KALEIDO", 14, 8, 100, 26, juce::Justification::centredLeft);
        g.setColour (amber);
        g.drawText ("8", 110, 8, 20, 26, juce::Justification::centredLeft);
        g.setFont (juce::FontOptions (9.5f, juce::Font::bold));
        g.setColour (dim);
        g.drawText ("TWO-ENGINE STUDIO EFFECTS", 14, 32, 166, 14, juce::Justification::centredLeft);

        g.setColour (juce::Colour (0xff07130f));
        g.fillRoundedRectangle (452, 12, 106, 30, 3);
        studioFinish::glass (g,{452,12,106,30});
        g.setColour (glow);
        g.setFont (juce::FontOptions (11.5f));
        g.drawFittedText (reading, 456, 12, 98, 30, juce::Justification::centred, 1);

        static const char* titles[] { "A", "B", "LFO", "YOUR LOUDNESS", "OUT" };
        for (int i = 0; i < 5; ++i)
        {
            const auto p = panel (i);
            g.setColour (juce::Colours::black.withAlpha (0.28f));
            g.fillRoundedRectangle (p.toFloat(), 4);
            g.setColour (juce::Colour (0xff3b4a78));
            g.drawRoundedRectangle (p.toFloat().reduced (0.5f), 4, 1);
            g.setColour (amber);
            g.setFont (juce::FontOptions (i < 2 ? 20.0f : 11.0f, juce::Font::bold));
            g.drawText (titles[i], p.getX() + 10, p.getY() + (i < 2 ? 8 : 5), 120, i < 2 ? 26 : 16, juce::Justification::centredLeft);
            if (i == 4) continue;
            const auto lamp = lampArea (i).toFloat().reduced (2);
            g.setColour (juce::Colour (0xff06120f)); g.fillEllipse (lamp.expanded (1));
            g.setColour (glow.withAlpha (0.12f + 0.88f * juce::jlimit (0.0f, 1.0f, lamps[i]))); g.fillEllipse (lamp);
            if (i > 1) continue;
            g.setColour (dim.brighter (0.25f));
            g.setFont (juce::FontOptions (11.0f));
            g.drawFittedText (kaleido::algorithms[now.type (i)].about, p.getX() + 10, p.getY() + 38, p.getWidth() - 20, 30, juce::Justification::topLeft, 2);
        }
        for (auto* c : getChildren())
        {
            if (auto* d = dynamic_cast<Dial*> (c); d != nullptr && d->isVisible())
            {
                const auto cell = d->getBounds().withSizeKeepingCentre (92, 40).withY (d->getBottom());
                g.setFont (juce::FontOptions (11.0f, juce::Font::bold)); g.setColour (ink);
                g.drawFittedText (d->name, cell.withHeight (13), juce::Justification::centred, 1, 0.8f);
                g.setFont (juce::FontOptions (11.0f)); g.setColour (glow);
                g.drawFittedText (d->getTextFromValue (d->getValue()), cell.withHeight (13).translated (0, 13), juce::Justification::centred, 1, 0.8f);
            }
        }
        g.setFont (juce::FontOptions (11.0f, juce::Font::bold)); g.setColour (ink);
        for (int e = 0; e < 2; ++e) for (int i = 0; i < 6; ++i)
            if (lists[e][i].isVisible()) g.drawFittedText (kaleido::algorithms[now.type (e)].controls[i].label, lists[e][i].getBounds().withY (lists[e][i].getBottom() + 7).withHeight (13), juce::Justification::centred, 1, 0.8f);
    }

    static juce::Rectangle<int> lampArea (int i)
    {
        const auto p = panel (i);
        return { p.getRight() - 26, p.getY() + (i < 2 ? 14 : 6), 14, 14 };
    }

    void tick()
    {
        const auto m = rack.session.kaleidoMeter (rack.track);
        const float to[] { now.on ? m.a * 1.5f : 0, now.on ? m.b * 1.5f : 0, now.on ? (m.lfo + 1) / 2 : 0, now.on ? m.loud : 0 };
        for (int i = 0; i < 4; ++i)
            if (const float v = juce::jmax (juce::jmin (1.0f, to[i]), i < 2 ? lamps[i] - 0.06f : 0.0f); std::abs (v - lamps[i]) > 0.01f) { lamps[i] = v; repaint (lampArea (i)); }
        const int note = juce::roundToInt (m.note);
        const auto say = ! now.on ? juce::String ("Bypassed") : note > 0 ? "Hears " + juce::MidiMessage::getMidiNoteName (note, true, true, 4)
                       : m.in > 0.001f ? "In " + juce::String (juce::roundToInt (juce::Decibels::gainToDecibels (m.in))) + " dB" : juce::String ("Listening");
        if (say != reading) { reading = say; repaint (450, 10, 112, 34); }
    }

    RackView& rack;
    Kaleido::Settings now;
    bool turning = false;
    juce::String reading { "Listening" };
    float lamps[4] {};
    juce::TextButton back { "<" }, next { ">" }, routes[3];
    studioPresets::Picker programs;
    juce::ComboBox types[2], lists[2][6], movers[2], shape;
    Dial dials[2][6], mixes[2], rate, depth, loud, level, wet;
};

/** Live Choir in the rack: what it sings, and the way to its own screen. */
struct RackView::ChoirFace : juce::Component
{
    explicit ChoirFace (RackView& r) : rack (r)
    {
        addAndMakeVisible (button);
        button.setWantsKeyboardFocus (false);
        button.onClick = [this] { if (rack.onChoir) rack.onChoir (rack.track); };
        setSize (820, 116);
    }
    void resized() override    { button.setBounds (getWidth() - 190, 42, 170, 34); }
    void paint (juce::Graphics& g) override
    {
        g.setGradientFill ({ juce::Colour (0xff33205a), 0, 0, juce::Colour (0xff141030), (float) getWidth(), (float) getHeight(), false });
        g.fillRoundedRectangle (getLocalBounds().toFloat(), 4);
        studioFinish::panel (g,getLocalBounds().toFloat(),false);
        g.setColour (ink);
        g.setFont (juce::FontOptions (22.0f, juce::Font::bold));
        g.drawText ("LIVE CHOIR", 18, 24, 170, 30, juce::Justification::centredLeft);
        g.setColour (dim);
        g.setFont (juce::FontOptions (11.5f));
        g.drawText ("Harmonies from one voice", 18, 54, 170, 18, juce::Justification::centredLeft);
        const auto s = Session::choirSettings (rack.session.at (rack.track).json);
        juce::StringArray notes;
        for (const int n : s.chord()) notes.add (juce::MidiMessage::getMidiNoteName (n, true, true, 4));
        const juce::Rectangle<int> screen (200, 24, getWidth() - 410, 68);
        g.setColour (juce::Colour (0xff07130f));
        g.fillRoundedRectangle (screen.toFloat(), 4);
        g.setColour (glow);
        g.setFont (juce::FontOptions (19.0f, juce::Font::bold));
        g.drawFittedText (s.mode > 0 ? "Harmony in the song's key" : notes.isEmpty() ? "No chord yet" : notes.joinIntoString ("   "), screen.reduced (12, 6).removeFromTop (32), juce::Justification::centred, 1);
        g.setFont (juce::FontOptions (12.0f));
        g.drawFittedText ("Mix " + juce::String (juce::roundToInt (s.mix)) + "%     Throat " + juce::String (juce::roundToInt (s.throat)) + "%     Width " + juce::String (juce::roundToInt (s.width)) + "%",
                          screen.reduced (12, 6).removeFromBottom (22), juce::Justification::centred, 1);
    }
    RackView& rack;
    juce::TextButton button { "Open its screen" };
};

/** A sound without a screen of its own: the Mac's built-in one, or an Ableton one. */
struct RackView::SoundFace : juce::Component
{
    explicit SoundFace (RackView& r) : rack (r)
    {
        addAndMakeVisible (choose);
        choose.setWantsKeyboardFocus (false);
        choose.onClick = [this] { if (rack.onChoose) rack.onChoose (rack.track, false, choose); };
        setSize (820, 84);
    }
    void resized() override    { choose.setBounds (getWidth() - 190, 25, 170, 34); }
    void paint (juce::Graphics& g) override
    {
        g.setColour (juce::Colour (0xff1c2230));
        g.fillRoundedRectangle (getLocalBounds().toFloat(), 4);
        studioFinish::panel (g,getLocalBounds().toFloat(),false);
        g.setColour (ink);
        g.setFont (juce::FontOptions (20.0f, juce::Font::bold));
        g.drawFittedText (name, 18, 16, getWidth() - 230, 28, juce::Justification::centredLeft, 1);
        g.setFont (juce::FontOptions (12.0f));
        g.setColour (dim.brighter (0.25f));
        g.drawText ("This channel's sound. Everything below changes it.", 18, 44, getWidth() - 230, 20, juce::Justification::centredLeft);
    }
    RackView& rack;
    juce::String name;
    juce::TextButton choose { "Choose a sound..." };
};

/** A VST3's own screen, live. A plugin has only one, so while its window is open the rack leaves it there. */
struct RackView::PluginFace : juce::Component
{
    explicit PluginFace (RackView& r, const juce::String& deviceId) : rack (r), id (deviceId)
    {
        addChildComponent (button);
        button.setWantsKeyboardFocus (false);
        setSize (820, 96);
    }
    ~PluginFace() override    { letGo(); }

    void letGo()
    {
        if (editor != nullptr) removeChildComponent (editor.get());
        editor.reset();
        plugin = nullptr;
        needs = 0;
        state = none;
    }

    enum State { none, shown, elsewhere, tooWide, missing };

    /** True when its size changed. */
    bool update (te::Plugin* p, int room)
    {
        if (auto* e = dynamic_cast<te::ExternalPlugin*> (p); e != plugin) { letGo(); plugin = e; }
        auto* instance = plugin != nullptr ? plugin->getAudioPluginInstance() : nullptr;
        const auto was = state;
        const int height = getHeight(), width = getWidth();
        if (instance == nullptr) state = missing;
        else if (editor == nullptr && plugin->windowState->isWindowShowing()) state = elsewhere;
        else if (editor == nullptr && needs <= room)
        {
            editor.reset (instance->createEditorIfNeeded());
            if (editor == nullptr) { editor = std::make_unique<juce::GenericAudioProcessorEditor> (*instance); editor->setSize (room, juce::jlimit (90, 420, editor->getHeight())); }
            state = shown;
        }
        if (editor != nullptr && editor->getWidth() > room) { needs = editor->getWidth(); editor.reset(); }
        if (editor == nullptr && needs > room && state != elsewhere && instance != nullptr) state = tooWide;
        if (editor != nullptr && editor->getParentComponent() != this) { addAndMakeVisible (*editor); editor->setTopLeftPosition (0, 0); }
        if (editor != nullptr) setSize (editor->getWidth(), editor->getHeight()); else setSize (juce::jmin (room, 820), 96);
        if (state != was)
        {
            button.setVisible (state == elsewhere || state == tooWide);
            button.setButtonText (state == elsewhere ? "Bring it back here" : "Make the rack wider");
            button.onClick = [this]
            {
                if (plugin == nullptr) return;
                if (state == elsewhere) plugin->windowState->closeWindowExplicitly();
                else if (rack.onWiden) rack.onWiden (needs + 24 + 2 * pad + rail + edge + side - rack.getWidth());
            };
            repaint();
        }
        return state != was || height != getHeight() || width != getWidth();
    }

    void childBoundsChanged (juce::Component* c) override
    {
        if (c == editor.get() && c != nullptr && (c->getWidth() != getWidth() || c->getHeight() != getHeight())) rack.stale = true;     // it resized itself
    }
    void resized() override    { button.setBounds (getWidth() - 190, getHeight() / 2 - 17, 170, 34); }
    void paint (juce::Graphics& g) override
    {
        if (editor != nullptr) return;
        g.setColour (juce::Colour (0xff202226));
        g.fillRoundedRectangle (getLocalBounds().toFloat(), 4);
        studioFinish::panel (g,getLocalBounds().toFloat(),false);
        g.setColour (ink);
        g.setFont (juce::FontOptions (14.0f));
        g.drawFittedText (state == elsewhere ? "Its screen is open in a window of its own." : state == tooWide ? "Its screen is " + juce::String (needs) + " points wide, too wide for the rack as it is."
                          : state == missing ? "Not open on this Mac. Its settings are kept in the song." : "Opening...", getLocalBounds().reduced (18, 8).withTrimmedRight (button.isVisible() ? 190 : 0), juce::Justification::centredLeft, 3);
    }

    RackView& rack;
    const juce::String id;
    te::ExternalPlugin* plugin = nullptr;
    std::unique_ptr<juce::AudioProcessorEditor> editor;
    int needs = 0;              // its width, when that didn't fit
    State state = none;
    juce::TextButton button;
};

//==============================================================================
/** One insert as a card: a header with its switch, name, meter and keys, and its face below. */
struct RackView::Unit : juce::Component
{
    Unit (RackView& r, const Session::Device& d, bool isStrip) : rack (r), id (d.id), strip (isStrip), device (d)
    {
        addChildComponent (routing);
        routing.setTooltip ("Stop playback to cycle stereo (ST), mono sum (M) and dual mono (D).");
        routing.onClick = [this] { rack.session.cycleMode (rack.track, id); rack.stale = true; };
        addChildComponent (bank);
        bank.setTooltip ("Current bank. Click to switch A/B. First switch copies your settings.");
        bank.onClick = [this] { rack.session.swapBank (rack.track, id); rack.stale = true; };
        addAndMakeVisible (fold);
        for (juce::Button* b : std::initializer_list<juce::Button*> { &power, &up, &down, &out, &remove }) addChildComponent (b);
        power.setWantsKeyboardFocus (false);
        power.setTooltip ("On, or bypassed: the sound passes through unchanged");
        fold.onClick = [this] { if (rack.folded.erase (key()) == 0) rack.folded.insert (key()); rack.sync(); };
        power.onClick = [this] { rack.session.setSlotOn (rack.track, id, ! device.on); rack.stale = true; };
        const auto move = [this] (int by) { const auto ids = rack.units(); int place = 0; for (auto* u : rack.all) { if (u == this) break; if (u->movable()) ++place; } rack.session.moveDevice (rack.track, id, place + by); rack.wanted = id; rack.stale = true; };
        up.onClick = [move] { move (-1); };
        down.onClick = [move] { move (1); };
        out.onClick = [this] { if (device.sound) rack.session.showPlugin (rack.track); else rack.session.showSlot (rack.track, id); rack.stale = true; };
        remove.onClick = [this]
        {
            // Afterwards, because this unit goes with it.
            juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<RackView> (&rack), id = id, name = device.name]
            {
                if (safe == nullptr) return;
                safe->session.removeSlot (safe->track, id);
                safe->say (name + " removed. Undo brings it back.");
                safe->stale = true;
            });
        };
    }

    bool movable() const                { return ! strip && ! device.sound; }
    juce::String key() const            { return rack.session.at (rack.track).json["id"].toString() + "/" + id; }
    bool isFolded() const               { return rack.folded.count (key()) > 0; }
    float scaleFor(int width) const
    {
        if (!face || face->getWidth()<=0 || dynamic_cast<PluginFace*>(face.get())) return 1.f;
        return juce::jlimit(.1f,1.f,float(width-2*pad)/float(face->getWidth()));
    }
    int height() const { return isFolded() || face==nullptr ? foldedHeight : header+juce::roundToInt(face->getHeight()*scaleFor(rack.view.getWidth()-rack.view.getScrollBarThickness()-rail-edge))+pad; }

    void follow (const Session::Device& d, int room, bool mayMove, bool isFirst, bool isLast)
    {
        device = d;
        bank.setVisible (InsertUnit::stackable (device.unit));
        bank.setEnabled (! rack.locked);
        routing.setVisible (bank.isVisible());
        routing.setEnabled (! rack.locked && ! rack.session.isPlaying());
        if (bank.isVisible())
            for (auto& fx : *rack.session.at (rack.track).json["effects"].getArray())
                if (fx["type"].toString() == id)
                {
                    bank.setButtonText ((bool) fx["bankB"] ? "B" : "A");
                    int m = (int) fx["channelMode"];
                    routing.setButtonText (m == 2 ? "D" : m == 1 ? "M" : "ST");
                }
        const bool plugin = ! device.standIn && dynamic_cast<te::ExternalPlugin*> (device.plugin) != nullptr;
        const auto isPlugin = [&] { return ! strip && device.unit.isEmpty() && (plugin || ! device.sound); };
        if (isFolded()) { if (isPlugin() || face == nullptr) face.reset(); }
        else if (const auto sign = rack.signature (id); face == nullptr || sign != seen || isPlugin() != (dynamic_cast<PluginFace*> (face.get()) != nullptr))
        {
            face.reset();
            seen = sign;
            auto* channel = rack.stripFace();
            if (strip)
            {
                auto s = std::make_unique<StripFace> (rack.session, rack.track);
                s->onChange = [r = &rack] { r->touched(); };
                face = std::move (s);
            }
            else if(device.unit==InsertUnit::spaceType)face=std::make_unique<SpatialPanel>(rack.session,rack.track,[r=&rack]{r->touched();});
            else if(device.unit==InsertUnit::dynType)face=std::make_unique<DynamicsPanel>(rack.session,rack.track,[r=&rack]{r->touched();});
            else if(device.unit==InsertUnit::eqType)face=std::make_unique<EQPanel>(rack.session,rack.track,[r=&rack]{r->touched();});
            else if (device.unit == InsertUnit::tapeType) face = std::make_unique<TapeFace> (rack, id);
            else if (device.unit == InsertUnit::consoleType) face = std::make_unique<ConsoleFace> (rack, id);
            else if (device.unit == InsertUnit::fetType) face = std::make_unique<FetFace> (rack, id);
            else if (device.unit == InsertUnit::tubeType) face = std::make_unique<TubeFace> (rack, id);
            else if (device.unit == InsertUnit::kaleidoType) face = std::make_unique<KaleidoFace> (rack);
            else if (device.unit == InsertUnit::choirType) face = std::make_unique<ChoirFace> (rack);
            else if (device.unit == InsertUnit::boardType && channel != nullptr) face = std::make_unique<ChannelPanel::BoardPanel> (*channel);
            else if (device.unit == InsertUnit::ampType && channel != nullptr) face = std::make_unique<ChannelPanel::AmpPanel> (*channel);
            else if (isPlugin()) face = std::make_unique<PluginFace> (rack, id);
            else face = std::make_unique<SoundFace> (rack);
            addAndMakeVisible (*face);
        }
        if (face != nullptr) face->setVisible (! isFolded());
        if (auto* s = dynamic_cast<SoundFace*> (face.get())) { s->name = device.name; s->choose.setEnabled (! rack.locked); s->repaint(); }
        if (auto* s = dynamic_cast<StripFace*> (face.get())) s->refresh (! rack.locked);
        if(auto* sp=dynamic_cast<SpatialPanel*>(face.get())){sp->follow();sp->setEnabled(!rack.locked);}
        if(auto* dyn=dynamic_cast<DynamicsPanel*>(face.get())){dyn->follow();dyn->setEnabled(!rack.locked);}
        if(auto* eq=dynamic_cast<EQPanel*>(face.get())){eq->follow();eq->setEnabled(!rack.locked);}
        if (auto* s = dynamic_cast<TapeFace*> (face.get())) s->follow();
        if (auto* s = dynamic_cast<ConsoleFace*> (face.get())) s->follow();
        if (auto* s = dynamic_cast<FetFace*> (face.get())) s->follow();
        if (auto* s = dynamic_cast<TubeFace*> (face.get())) s->follow();
        if (auto* s = dynamic_cast<KaleidoFace*> (face.get())) s->follow();
        if (auto* s = dynamic_cast<ChoirFace*> (face.get())) s->repaint();
        for (auto* c : { dynamic_cast<ChannelPanel::BoardPanel*> (face.get()) != nullptr || dynamic_cast<ChannelPanel::AmpPanel*> (face.get()) != nullptr ? face.get() : nullptr }) if (c != nullptr) c->setEnabled (! rack.locked);
        if (auto* s = dynamic_cast<PluginFace*> (face.get())) s->update (device.plugin, room);

        fold.setToggleState (isFolded(), juce::dontSendNotification);
        power.setVisible (! strip && ! device.standIn && device.plugin != nullptr);
        power.setToggleState (device.on, juce::dontSendNotification);
        if (auto* panel = dynamic_cast<rackart::Face*> (face.get())) panel->power = device.on;
        power.setTitle (device.name + " on");
        up.setVisible (movable()); down.setVisible (movable()); remove.setVisible (movable()); out.setVisible (plugin);
        up.setEnabled (mayMove && ! isFirst); down.setEnabled (mayMove && ! isLast); remove.setEnabled (mayMove);
        setTitle (device.name + " unit");
        resized();
        repaint();
    }

    void resized() override
    {
        fold.setBounds (6, 6, 24, 24);
        power.setBounds (36, 8, 38, 20);
        int x = getWidth() - 32;
        for (juce::Component* c : std::initializer_list<juce::Component*> { &remove, &out, &down, &up, &bank, &routing }) if (c->isVisible()) { c->setBounds (x, 6, 24, 24); x -= 27; }
        keysFrom = x + 20;
        if (face != nullptr)
        {
            const float scale=scaleFor(getWidth());
            face->setTopLeftPosition((getWidth()-juce::roundToInt(face->getWidth()*scale))/2,header);
            if (!dynamic_cast<PluginFace*>(face.get()))
                face->setTransform(juce::AffineTransform::scale(scale,scale,float(face->getX()),float(header)));
        }
    }

    juce::Rectangle<int> meter() const    { return { keysFrom - 112, header / 2 - 6, 100, 12 }; }

    void tick()
    {
        if (auto* f = dynamic_cast<KaleidoFace*> (face.get()); f != nullptr && f->isVisible()) f->tick();
        if (auto* f = dynamic_cast<PluginFace*> (face.get()); f != nullptr && f->state == PluginFace::elsewhere && f->plugin != nullptr && ! f->plugin->windowState->isWindowShowing()) rack.stale = true;
        if (strip) return;
        const double clock=juce::Time::getMillisecondCounterHiRes()*.001;
        const double dt=lastRead>0 ? juce::jlimit(0.,1.,clock-lastRead) : 1./30;
        lastRead=clock;
        // Read the stereo probe already collected by the main view. Summing
        // the waveform here would cancel equal, opposite-polarity signals.
        for (int c=0;c<2;++c)
        {
            auto& channel=peaks[c];
            const auto old=channel;
            const float db=device.tap ? device.tap->probe.peak[c] : -100.f;
            channel.read(db,dt);
            if (old.bar!=channel.bar || old.marker!=channel.marker) repaint(meter().expanded(2));
        }
        if (isFolded()) return;
        const auto count = device.tap != nullptr ? device.tap->count() : 0;
        still = count == heard ? still + 1 : 0;
        heard = count;
        if (auto* panel = dynamic_cast<rackart::Face*> (face.get()))
        {
            double ips = 0;
            if (auto* deck = dynamic_cast<TapeFace*> (panel); deck && (rack.session.isPlaying() || rack.session.isRecording()))
                ips = 7.5 * (1 << juce::jlimit (0,2,deck->speed.getSelectedItemIndex()));
            panel->update (device.tap != nullptr ? &device.tap->probe : nullptr, device.on, ips,
                           juce::Time::getMillisecondCounterHiRes()*.001);
        }
        if (auto* f = dynamic_cast<FetFace*> (face.get())) f->tick (still >= 7,dt);
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        const auto box = getLocalBounds().toFloat().reduced (0.5f);
        g.setColour (juce::Colour (t.panel));
        g.fillRoundedRectangle (box, 7);
        if (dynamic_cast<rackart::Face*>(face.get()) && !isFolded())
        {
            g.setColour(juce::Colour(0xff0b0c0f));
            g.fillRoundedRectangle(box.withTrimmedTop(header-2),4);
        }
        g.setColour (juce::Colour (t.line));
        g.drawRoundedRectangle (box, 10, 1);

        const juce::Colour text (t.text), quiet (t.quiet);
        const int from = power.isVisible() ? 84 : 38, to = strip ? keysFrom : meter().getX() - 12;
        const auto font = juce::Font (juce::FontOptions (15.0f, juce::Font::bold));
        const auto kind = strip ? "Built in" : device.sound ? "Sound" : device.unit.isNotEmpty() ? "Music Lab" : "VST3";
        const auto also = juce::String (device.on ? kind : "Bypassed");
        const int name = juce::jmin (to - from - 80, juce::GlyphArrangement::getStringWidthInt (font, device.name) + 6);
        g.setColour (device.on ? text : quiet);
        g.setFont (font);
        g.drawFittedText (device.name, from, 0, name, header, juce::Justification::centredLeft, 1, 0.7f);
        g.setColour (quiet);
        g.setFont (juce::FontOptions (12.0f));
        g.drawText (also, from + name + 8, 0, 72, header, juce::Justification::centredLeft);

        if (strip) return;
        const auto m = meter();
        g.setColour (juce::Colour (0xff0b1014));
        g.fillRoundedRectangle (m.expanded(2).toFloat(), 3);
        for (int c=0;c<2;++c)
        {
            const auto& channel=peaks[c];
            const int y=m.getY()+7*c;
            for (int i=0;i<25;++i)
            {
                const float threshold=i==24 ? 0.f : -60.f+2.5f*i;
                const auto lamp=i==24 ? theme::red : threshold>=-10 ? amber : theme::green;
                const bool lit=channel.bar>=threshold;
                g.setColour(lamp.withAlpha(lit ? .94f : .15f));
                g.fillRect(m.getX()+4*i,y,3,5);
            }
            if (channel.marker>=-60)
            {
                const int cell=juce::jlimit(0,24,int((channel.marker+60)/2.5f));
                g.setColour(channel.marker>=0 ? theme::red : juce::Colours::white);
                g.fillRect(m.getX()+4*cell,y,2,5);
            }
        }
    }

    void paintOverChildren (juce::Graphics& g) override
    {
        if (device.on || isFolded() || face == nullptr || dynamic_cast<PluginFace*> (face.get()) != nullptr) return;
        g.setColour (juce::Colours::black.withAlpha (0.35f));
        g.fillRoundedRectangle (face->getBoundsInParent().toFloat(), 4);
    }

    void mouseDown (const juce::MouseEvent&) override    { dragged = false; }
    void mouseDrag (const juce::MouseEvent& e) override
    {
        if (! movable() || rack.locked || (! dragged && e.getDistanceFromDragStart() < 6)) return;
        dragged = true;
        setAlpha (0.55f);
        setMouseCursor (e.mods.isAltDown() ? juce::MouseCursor::CopyingCursor : juce::MouseCursor::DraggingHandCursor);
        const auto at = e.getEventRelativeTo (&rack.view).getPosition();
        const bool inside = rack.view.getLocalBounds().contains (at);
        if (inside) rack.view.autoScroll (rack.view.getWidth() / 2, at.y, 50, 16);
        int mark = -1;
        if (inside)
        {
            const int place = rack.placeFor (*this, e.getEventRelativeTo (&rack.bay).y);
            int n = 0;
            for (auto* u : rack.all) { if (u == this) continue; if (! u->movable() || n < place) mark = u->getBottom() + gap / 2; if (u->movable()) ++n; }
            if (mark < 0) mark = gap / 2;
        }
        if (mark != rack.bay.mark) { rack.bay.mark = mark; rack.bay.repaint(); }
    }
    void mouseUp (const juce::MouseEvent& e) override
    {
        if (! std::exchange (dragged, false)) return;
        setAlpha (1);
        setMouseCursor (juce::MouseCursor::NormalCursor);
        rack.bay.mark = -1;
        rack.bay.repaint();
        juce::MessageManager::callAsync ([safe = juce::Component::SafePointer<RackView> (&rack), id = id, at = e.getScreenPosition(), copy = e.mods.isAltDown()] { if (safe != nullptr) safe->drop (id, at, copy); });
    }
    void mouseDoubleClick (const juce::MouseEvent&) override    { fold.triggerClick(); }

    /** On, or bypassed. */
    struct Switch : juce::Button
    {
        Switch() : Button ("On") {}
        void paintButton (juce::Graphics& g, bool over, bool pressed) override
        {
            const auto r = getLocalBounds().toFloat().reduced (1);
            const bool on = getToggleState();
            g.setColour (juce::Colour (0xff0b0c0d));
            g.fillRoundedRectangle (r,4);
            g.setColour (on ? glow : juce::Colour (0xff786452));
            g.fillEllipse (on ? 6.f : 25.f,7,6,6);
            auto cap = r.reduced (2).withWidth (17).translated (on ? 15.f : 0.f, pressed ? 1.f : 0.f);
            rackart::metal (g,cap,over ? juce::Colours::white : ink,dim.darker (.5f));
            g.fillRoundedRectangle (cap,2);
            g.setColour (juce::Colour (0xff383638));
            for (int dx : {-3,0,3}) g.drawVerticalLine (int(cap.getCentreX())+dx,6,14);

        }
    };

    RackView& rack;
    const juce::String id;
    const bool strip;
    juce::TextButton bank, routing;
    Session::Device device;
    juce::String seen;
    Glyph fold { Glyph::fold, "Fold", "Fold or unfold this unit" }, up { Glyph::up, "Move up", "Move up: the sound reaches it sooner" }, down { Glyph::down, "Move down", "Move down: the sound reaches it later" },
          out { Glyph::out, "Own window", "Open its screen in a window of its own" }, remove { Glyph::remove, "Remove", "Take this unit out of the rack" };
    Switch power;
    std::unique_ptr<juce::Component> face;
    deskMeter::Peak peaks[2];
    double lastRead=0;
    int still = 0, keysFrom = 0;
    juce::uint32 heard = 0;
    bool dragged = false;
};

struct RackView::ChannelRow : juce::Button
{
    explicit ChannelRow (const juce::String& name) : Button (name) { setWantsKeyboardFocus (false); }
    void paintButton (juce::Graphics& g, bool over, bool) override
    {
        const auto r = getLocalBounds().reduced (0, 1);
        const auto& t = theme::now();
        g.setColour (getToggleState() ? theme::on : juce::Colour (t.raised).interpolatedWith (juce::Colour (t.text), over ? 0.1f : 0.0f));
        g.fillRoundedRectangle (r.toFloat(), 6);
        g.setColour (colour);
        g.fillEllipse ((float) r.getX() + 9, (float) r.getCentreY() - 4, 8, 8);
        g.setColour (getToggleState() ? theme::onInk : juce::Colour (t.text));
        g.setFont (juce::FontOptions (13.0f, juce::Font::bold));
        g.drawFittedText (getButtonText(), r.withTrimmedLeft (25).withTrimmedRight (28), juce::Justification::centredLeft, 1);
        g.setFont (juce::FontOptions (12.0f));
        if (count > 0) g.drawText (juce::String (count), r.withTrimmedRight (8), juce::Justification::centredRight);
    }
    int index = 0, count = 0;
    juce::Colour colour;
};

//==============================================================================
/** The signal's path: a line in the channel's color, through a stop for each insert. A bypassed one is hollow. */
void RackView::Bay::paint (juce::Graphics& g)
{
    const auto& t = theme::now();
    g.fillAll (juce::Colour (t.back));
    if (stops.empty()) return;
    const float x = rail / 2.0f, end = (float) stops.back().y + 34;
    g.setColour (colour);
    g.fillRect (x - 1.5f, 0.0f, 3.0f, end);
    juce::Path tip;
    tip.addTriangle (x - 7, end - 1, x + 7, end - 1, x, end + 9);
    g.fillPath (tip);
    g.setFont (juce::FontOptions (12.0f, juce::Font::bold));
    for (auto& s : stops)
    {
        const juce::Rectangle<float> dot (x - 12, (float) s.y - 12, 24, 24);
        g.setColour (s.on ? colour : juce::Colour (t.back));
        g.fillEllipse (dot);
        g.setColour (colour);
        g.drawEllipse (dot.reduced (1), 2);
        g.setColour (s.on ? (colour.getPerceivedBrightness() > 0.55f ? juce::Colour (0xff111111) : juce::Colours::white) : juce::Colour (t.text));
        if (s.number > 0) g.drawText (juce::String (s.number), dot, juce::Justification::centred);
        else g.fillEllipse (dot.withSizeKeepingCentre (6, 6));
    }
}

void RackView::Bay::paintOverChildren (juce::Graphics& g)
{
    if (mark < 0) return;
    g.setColour (theme::on);
    g.fillRoundedRectangle ((float) rail, (float) mark - 2, (float) (getWidth() - rail - edge), 4, 2);
    g.fillEllipse (rail / 2.0f - 6, (float) mark - 6, 12, 12);
}

RackView::RackView (Session& s, int index) : session (s)
{
    setLookAndFeel (&look);
    setTitle ("Insert rack");
    setWantsKeyboardFocus (true);
    addAndMakeVisible (view);
    view.setViewedComponent (&bay, false);
    view.setScrollBarsShown (true, false);
    view.setScrollBarThickness (12);
    addAndMakeVisible (channelView);
    channelView.setViewedComponent (&channelHolder, false);
    channelView.setScrollBarsShown (true, false);
    channelView.setScrollBarThickness (8);
    for (auto* l : { &title, &status }) addAndMakeVisible (l);
    addAndMakeVisible(category);
    category.setTitle("Filter rack effects");
    category.addItemList({"All effects","Dynamics and EQ","Tone and tape","Guitar","Voice and space"},1);
    category.setSelectedId(1,juce::dontSendNotification);
    category.onChange=[this]{resized();};
    title.setFont (juce::FontOptions (17.0f, juce::Font::bold));
    title.setMinimumHorizontalScale (0.7f);
    status.setFont (juce::FontOptions (12.5f));
    status.setJustificationType (juce::Justification::topLeft);
    say ("Drag headers to reorder. Option-drag to copy. Open a preset menu to compare sounds.");
    for (int i = 0; i <= InsertUnit::count; ++i)
    {
        auto* b = adds.add (new juce::TextButton (i < InsertUnit::count ? "+ " + InsertUnit::nameOf (InsertUnit::types[i]) : juce::String ("Browse plug-ins and chains…")));
        addAndMakeVisible (b);
        b->setWantsKeyboardFocus (true);
        b->onClick = [this, i, b]
        {
            if (i == InsertUnit::count) { if (onChoose && session.has (track)) onChoose (track, true, *b); return; }
            if (session.addUnit (track, InsertUnit::types[i])) reveal (session.devices (track).getLast().id);
        };
    }
    session.ui().letGo = [this] (te::Plugin* p) { letGo (p); };
    recolour();
    painted = &theme::now();
    open (index);
    startTimerHz (30);
}

RackView::~RackView()
{
    stopTimer();
    session.ui().letGo = nullptr;
    all.clear();
    setLookAndFeel (nullptr);
}

RackView::StripFace* RackView::stripFace() const
{
    for (auto* u : all) if (u->strip) return dynamic_cast<StripFace*> (u->face.get());
    return nullptr;
}

void RackView::open (int index)
{
    index = session.has (index) ? index : -1;
    if (index == track && ! all.isEmpty()) return follow();
    all.clear();                            // before the track changes: units ask it for their colours
    track = index;
    view.setViewPosition (0, 0);
    sync();
}

/** The engine is about to use or drop this plugin. Its screen has to be gone when this returns. */
void RackView::letGo (te::Plugin* p)
{
    for (auto* u : all)
    {
        if (p != nullptr && u->device.plugin != p) continue;
        if (auto* f = dynamic_cast<PluginFace*> (u->face.get())) f->letGo();
        u->device.plugin = nullptr;
        u->device.tap = nullptr;
    }
    stale = true;
}

juce::String RackView::signature (const juce::String& id) const
{
    if (id != InsertUnit::boardType && id != InsertUnit::ampType) return {};
    const auto& json = session.at (track).json;
    const auto amp = GuitarAmp::find (json), board = Pedalboard::find (json);
    return id == InsertUnit::ampType ? juce::JSON::toString (amp, true)
         : juce::JSON::toString (board, true) + (Pedalboard::State (json).after ? "after" : "") + (amp.isObject() ? "amp" : "");
}

void RackView::touched()
{
    for (auto* u : all) u->seen = signature (u->id);
    stale = true;
    if (onChange) onChange();
}

void RackView::say (const juce::String& words)    { status.setText (words, juce::dontSendNotification); }

void RackView::sync()
{
    stale = false;
    if (! session.has (track)) { all.clear(); track = -1; }
    locked = session.isRecording();

    juce::Array<Session::Device> devices;
    int stripAt = -1;
    if (session.has (track))
    {
        devices = session.devices (track);
        if (track != Session::masterIndex)
        {
            Session::Device strip;
            strip.id = "strip"; strip.name = "Channel strip";
            stripAt = ! devices.isEmpty() && devices.getReference (0).sound ? 1 : 0;
            devices.insert (stripAt, strip);
        }
    }
    for (int i = all.size(); --i >= 0;)
        if (std::none_of (devices.begin(), devices.end(), [&] (auto& d) { return d.id == all[i]->id; })) all.remove (i);
    for (int i = 0; i < devices.size(); ++i)
    {
        int at = -1;
        for (int u = 0; u < all.size(); ++u) if (all[u]->id == devices.getReference (i).id) at = u;
        if (at < 0) bay.addAndMakeVisible (all.insert (i, new Unit (*this, devices.getReference (i), i == stripAt)));
        else all.move (at, i);
    }

    const int room = view.getWidth() - view.getScrollBarThickness() - rail - edge - 2 * pad - 8;
    int first = -1, last = -1;
    for (int i = 0; i < devices.size(); ++i) if (i != stripAt && ! devices.getReference (i).sound) { if (first < 0) first = i; last = i; }
    for (int i = 0; i < devices.size(); ++i) all[i]->follow (devices.getReference (i), room, ! locked, i == first, i == last);
    layOut();

    // The column on the right
    const int count = session.tracks.size() + 1;
    while (channels.size() > count) channels.removeLast();
    while (channels.size() < count)
    {
        auto* c = channels.add (new ChannelRow ("Channel"));
        channelHolder.addAndMakeVisible (c);
        c->onClick = [this, c] { const int to = c->index; if (to == track) return; open (to); if (onSelect) onSelect (to); };
    }
    for (int i = 0; i < count; ++i)
    {
        auto& c = *channels[i];
        c.index = i < count - 1 ? i : Session::masterIndex;
        const auto& json = session.at (c.index).json;
        c.count = 0;
        for (auto& d : session.devices (c.index)) if (! d.sound) ++c.count;
        c.colour = juce::Colour::fromString ("ff" + json["color"].toString().trimCharactersAtStart ("#"));
        c.setButtonText (json["name"].toString());
        c.setTitle (json["name"].toString() + (c.count == 1 ? ", 1 insert" : ", " + juce::String (c.count) + " inserts"));
        c.setToggleState (c.index == track, juce::dontSendNotification);
        c.repaint();
    }
    channelHolder.setSize (channelView.getMaximumVisibleWidth(), count * 32);
    for (int i = 0; i < count; ++i) channels[i]->setBounds (0, i * 32, channelHolder.getWidth(), 32);
    title.setText (session.has (track) ? session.at (track).json["name"].toString() : "No channel", juce::dontSendNotification);
    for (int i = 0; i < adds.size(); ++i)
    {
        const bool may = i == InsertUnit::count ? session.has (track) && ! locked : session.canAddUnit (track, InsertUnit::types[i]);
        adds[i]->setEnabled (may);
        adds[i]->setTooltip (i == InsertUnit::count ? "Search Music Lab effects, VST3, Audio Units and saved chains." : may ? "Put it at the bottom of the rack"
                             : track == Session::masterIndex ? "The app's own units go on channels. The master takes VST3 plugins."
                             : session.has (track) && Session::hasUnit (session.at (track).json, InsertUnit::types[i]) ? "This channel has one already" : "Not now, or all eight inserts are in use");
    }
    if (wanted.isNotEmpty())
    {
        for (auto* u : all) if (u->id == wanted) view.setViewPosition (0, juce::jmax (0, u->getY() - 12));
        wanted = {};
    }
}

void RackView::layOut()
{
    int y = gap;
    for (auto* u : all) y += u->height() + gap;
    bay.setSize (view.getWidth() - view.getScrollBarThickness(), juce::jmax (y + 60, view.getHeight()));
    y = gap;
    for (auto* u : all) { u->setBounds (rail, y, bay.getWidth() - rail - edge, u->height()); u->resized(); y += u->height() + gap; }
    bay.stops.clear();
    int n = 0;
    for (auto* u : all) bay.stops.push_back ({ u->getY() + header / 2, u->movable() ? ++n : 0, u->device.on });
    const auto hex = session.has (track) ? session.at (track).json["color"].toString().trimCharactersAtStart ("#") : juce::String();
    bay.colour = hex.isEmpty() ? juce::Colour (theme::now().quiet) : juce::Colour::fromString ("ff" + hex);
    bay.repaint();
}

/** The column on the right follows the app's theme, which may change while the rack is open. */
void RackView::recolour()
{
    const auto& t = theme::now();
    for (auto* l : { &title, &status }) l->setColour (juce::Label::textColourId, juce::Colour (t.text));
    for (auto* b : adds)
    {
        b->setColour (juce::TextButton::buttonColourId, juce::Colour (t.bright));
        b->setColour (juce::TextButton::textColourOffId, juce::Colour (t.text));
    }
    view.setColour (juce::ScrollBar::thumbColourId, juce::Colour (t.quiet));
    repaint();
}

void RackView::resized()
{
    auto r = getLocalBounds();
    auto column = r.removeFromRight (side).reduced (12, 10);
    view.setBounds (r);
    title.setBounds (column.removeFromTop (28));
    column.removeFromTop (4);
    const bool compact=getHeight()<620;
    status.setBounds(column.removeFromBottom(compact?54:86));
    column.removeFromBottom(5);
    // Keep at least two channel rows visible, even with all effects shown.
    const int id=category.getSelectedId();
    int visible=0;
    for(int i=0;i<adds.size();++i)
    {
        const auto type=i==InsertUnit::count ? juce::String() : juce::String(InsertUnit::types[i]);
        const int group=type==InsertUnit::fetType || type==InsertUnit::dynType || type==InsertUnit::eqType ? 2
                       :type==InsertUnit::tubeType || type==InsertUnit::consoleType || type==InsertUnit::tapeType ? 3
                       :type==InsertUnit::ampType || type==InsertUnit::boardType ? 4 : 5;
        adds[i]->setVisible(id==1 || group==id || i==InsertUnit::count);
        if(adds[i]->isVisible())++visible;
    }
    const int h=juce::jlimit(20,34,(column.getHeight()-112)/juce::jmax(1,visible));
    for(int i=adds.size();--i>=0;)if(adds[i]->isVisible())
        adds[i]->setBounds(column.removeFromBottom(h).reduced(0,1));
    column.removeFromBottom(5);
    category.setBounds(column.removeFromBottom(28));
    column.removeFromBottom (10);
    channelView.setBounds (column);
    sync();
}

void RackView::paint (juce::Graphics& g)
{
    const auto& t=theme::now();
    g.fillAll(juce::Colour(t.panel));
    const auto railArea=getLocalBounds().removeFromRight(side);
    g.setGradientFill(juce::ColourGradient(juce::Colour(t.raised),0,0,juce::Colour(t.panel),0,float(getHeight()),false));
    g.fillRect(railArea);
    g.setColour(juce::Colour(t.line));
    g.drawVerticalLine(railArea.getX(),0,float(getHeight()));
    g.drawHorizontalLine(category.getY()-5,float(railArea.getX()+12),float(getWidth()-12));
}

void RackView::timerCallback()
{
    if (const auto* t = &theme::now(); t != painted) { painted = t; recolour(); stale = true; }
    // A face may be replaced here, so not while something on it is held.
    if (stale && ! juce::ModifierKeys::getCurrentModifiers().isAnyMouseButtonDown()) sync();
    for (auto* u : all) u->tick();
}

int RackView::placeFor (const Unit& moving, int y) const
{
    int place = 0;
    for (auto* u : all) if (u != &moving && u->movable() && u->getBounds().getCentreY() < y) ++place;
    return place;
}

void RackView::drop (const juce::String& id, juce::Point<int> screen, bool copy)
{
    if (session.isRecording()) return;
    const Unit* moving = nullptr;
    for (auto* u : all) if (u->id == id) moving = u;
    if (moving == nullptr) return;
    const auto name = moving->device.name;
    stale = true;

    if (view.getScreenBounds().contains (screen))
    {
        const int place = placeFor (*moving, bay.getLocalPoint (nullptr, screen).y);
        if (! copy) return session.moveDevice (track, id, place);
        if (const auto r = session.copyDevice (track, id, track, place, true); r.failed()) say (r.getErrorMessage());
        return;
    }
    if (! channelView.getScreenBounds().contains (screen)) return;
    for (auto* c : channels)
        if (c->getScreenBounds().contains (screen) && c->index != track)
        {
            const auto home = c->getButtonText();
            const auto r = session.copyDevice (track, id, c->index, -1, copy);
            return say (r.failed() ? r.getErrorMessage() : name + (copy ? " copied to " : " moved to ") + home + ".");
        }
}

juce::StringArray RackView::units() const
{
    juce::StringArray ids;
    for (auto* u : all) ids.add (u->id);
    return ids;
}

juce::AudioProcessorEditor* RackView::screenOf (const juce::String& id) const
{
    for (auto* u : all) if (u->id == id) if (auto* f = dynamic_cast<PluginFace*> (u->face.get())) return f->editor.get();
    return nullptr;
}

juce::Rectangle<int> RackView::boundsOf (const juce::String& id) const
{
    for (auto* u : all) if (u->id == id) return u->getScreenBounds();
    return {};
}
