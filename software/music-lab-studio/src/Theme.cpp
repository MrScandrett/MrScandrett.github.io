#include "StudioMaterials.h"
#include "Theme.h"
#include "Icons.h"

static int chosen = 0;

const juce::Array<Theme>& theme::all()
{
    static const juce::Array<Theme> list {
        Theme { "Night", 0xff203150, 0xff26395e, 0xff314a76, 0xff3a598c, 0xff657591, 0xfff1f5fc, 0xffa2adc1, 0xff69a8ff, 0xff26395e, 0xff8c97ac, 0xff505f7a, 0xff203150, 0xff1a2945 },
        Theme { "Day", 0xffc2cfe0, 0xffd6e5f8, 0xffb7d0f2, 0xff9cbfed, 0xff919aa7, 0xff1d1d1f, 0xff595d65, 0xff0066cc, 0xffd6e5f8, 0xff61666e, 0xff929ca8, 0xffc2cfe0, 0xffafbbca },
        Theme { "Analog", 0xff453425, 0xff513e2c, 0xff6b5035, 0xff83603d, 0xff887663, 0xfffff2dc, 0xffbdad98, 0xffffb460, 0xff513e2c, 0xffa69784, 0xff716150, 0xff453425, 0xff3b2c1f },
        Theme { "Vaporwave", 0xff320647, 0xff3b0853, 0xff580c6d, 0xff720e84, 0xff795b8c, 0xffffffff, 0xffb4a3c0, 0xffff00ff, 0xff3b0853, 0xff9d8aaa, 0xff624575, 0xff320647, 0xff2a043c },
        Theme { "Cosmos", 0xff20314c, 0xff263a59, 0xff365273, 0xff456889, 0xff66758f, 0xfff2f5ff, 0xffa3adc1, 0xff91dcff, 0xff263a59, 0xff8c97ab, 0xff505f78, 0xff20314c, 0xff1a2941 },
        Theme { "Lava Lamp", 0xff360812, 0xff400a16, 0xff5c101f, 0xff761527, 0xff80585c, 0xffffffff, 0xffb9a1a2, 0xffff2a4d, 0xff400a16, 0xffa3888a, 0xff694246, 0xff360812, 0xff2e060e },
        Theme { "High Contrast", 0xff000000,0xff080b12,0xff17212d,0xff24354a,0xffb4c3d6,0xffffffff,0xffe0eaf5,0xff63e5ff,0xff07090e,0xffe0eaf5,0xff7a8a9d,0xff070a10,0xff111923 } };
    return list;
}

const Theme& theme::now()    { return all().getReference (chosen); }

void theme::use (const juce::String& name)
{
    for (int i = 0; i < all().size(); ++i)
        if (name == all().getReference (i).name) chosen = i;
}

static juce::File store()
{
    return juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory).getChildFile ("Application Support/Music Lab Studio/theme.txt");
}

juce::String theme::saved()    { return store().loadFileAsString().trim(); }

void theme::remember()
{
    store().getParentDirectory().createDirectory();
    store().replaceWithText (now().name);
}

//==============================================================================
void StudioLook::apply()
{
    const auto& t = theme::now();
    const auto c = [] (juce::uint32 v) { return juce::Colour (v); };
    setColourScheme ({ c (t.back), c (t.raised), c (t.panel), c (t.line), c (t.text), c (t.bright), theme::onInk, theme::on, c (t.text) });
    setDefaultSansSerifTypefaceName ("Helvetica Neue");
    setColour (juce::TextButton::buttonColourId, c (t.raised));
    setColour (juce::TextButton::buttonOnColourId, theme::on);
    setColour (juce::TextButton::textColourOffId, c (t.text));
    setColour (juce::TextButton::textColourOnId, theme::onInk);
    setColour (juce::ComboBox::backgroundColourId, c (t.raised));
    setColour (juce::ScrollBar::thumbColourId, c (t.line).interpolatedWith(c(t.text),.25f));
    setColour (juce::ComboBox::textColourId, c(t.text));
    setColour (juce::PopupMenu::backgroundColourId, c(t.panel));
    setColour (juce::PopupMenu::textColourId, c(t.text));
    setColour (juce::PopupMenu::highlightedBackgroundColourId, c(t.bright).interpolatedWith(c(t.accent),.2f));
    setColour (juce::PopupMenu::highlightedTextColourId, c(t.text));
    setColour (juce::TextEditor::focusedOutlineColourId, c(t.accent));
}

void StudioLook::drawPopupMenuBackground(juce::Graphics& g,int w,int h)
{
    g.fillAll(findColour(juce::PopupMenu::backgroundColourId));
    g.setColour(findColour(juce::PopupMenu::textColourId).withAlpha(.22f));
    g.drawRect(0,0,w,h);
}

void StudioLook::drawPopupMenuSectionHeader(juce::Graphics& g,const juce::Rectangle<int>& area,const juce::String& label)
{
    g.setColour(findColour(juce::PopupMenu::textColourId).withAlpha(.82f));
    g.setFont(juce::FontOptions(12.f,juce::Font::bold));
    g.drawFittedText(label.toUpperCase(),area.reduced(10,1),juce::Justification::centredLeft,1);
}

void StudioLook::drawButtonBackground (juce::Graphics& g, juce::Button& b, const juce::Colour& fill, bool over, bool down)
{
    const auto box = b.getLocalBounds().toFloat().reduced (0.5f);
    auto colour = b.isEnabled() ? fill : fill.withMultipliedAlpha (0.5f);
    if (down) colour = colour.darker (0.15f); else if (over && b.isEnabled()) colour = colour.brighter (0.15f);
    if(b.getProperties().contains("transportKey"))
    {
        g.setColour(juce::Colour(0xff090a0d)); g.fillRoundedRectangle(box,5);
        auto cap=box.reduced(1.5f,2.5f).translated(0,down?2.f:-1.f);
        g.setGradientFill(juce::ColourGradient(colour.brighter(.24f),0,0,colour.darker(.22f),0,38,false));
        g.fillRoundedRectangle(cap,4);
        g.setColour(juce::Colours::white.withAlpha(b.hasKeyboardFocus(false)?.95f:.24f));
        g.drawRoundedRectangle(cap,4,1);
        bool rec=b.getProperties().getWithDefault("recordLamp",false);
        bool lit=rec || b.getToggleState() || down;
        auto lamp=rec?juce::Colour(0xffff5349):juce::Colour(0xff72ffdb);
        auto slot=cap.withSizeKeepingCentre(14,2).withY(cap.getY()+3);
        if(lit){g.setColour(lamp.withAlpha(.24f));g.fillRoundedRectangle(slot.expanded(2),3);}
        g.setColour(lit?lamp:juce::Colour(0x99090b10));g.fillRoundedRectangle(slot,1);
        return;
    }
    const bool tab=b.getProperties().contains("workspaceTab");
    const bool selected=tab && b.getToggleState();
    const auto border=juce::Colour(theme::now().line);
    if(tab && !selected)colour=juce::Colour(over?theme::now().bright:theme::now().panel);
    g.setGradientFill(juce::ColourGradient(colour.brighter(.055f),0,0,colour.darker(.06f),0,box.getHeight(),false));
    g.fillRoundedRectangle(box,4);
    g.setColour(b.hasKeyboardFocus(false)?juce::Colour(theme::now().text):border.withAlpha(b.isEnabled()?.82f:.4f));
    g.drawRoundedRectangle(box.reduced(.5f),4,b.hasKeyboardFocus(false)?2.f:1.f);
    if(selected){
        g.setColour(theme::onInk.withAlpha(.72f));
        g.fillRoundedRectangle(box.reduced(10,0).withHeight(2).withY(box.getBottom()-4),1);
    }

    if (b.getComponentID() == "track-arm")        // a dot the size of the letters beside it
    {
        g.setColour (b.findColour (b.getToggleState() ? juce::TextButton::textColourOnId : juce::TextButton::textColourOffId).withMultipliedAlpha (b.isEnabled() ? 1.0f : 0.6f));
        g.fillEllipse (box.withSizeKeepingCentre (11.0f, 11.0f));
    }
}

void StudioLook::drawComboBox (juce::Graphics& g, int w, int h, bool, int, int, int, int, juce::ComboBox& box)
{
    const auto r = juce::Rectangle<float> (0, 0, (float) w, (float) h).reduced (0.5f);
    g.setColour (box.findColour (juce::ComboBox::backgroundColourId));
    g.fillRoundedRectangle (r, 4.0f);
    const bool focus=box.hasKeyboardFocus(true) || box.isPopupActive();
    g.setColour (juce::Colour (focus?theme::now().accent:theme::now().line));
    g.drawRoundedRectangle (r, 4.0f, focus?2.f:1.f);
    icons::draw (g, box, r.withTrimmedRight (14), box.findColour (juce::ComboBox::textColourId).withAlpha (box.isEnabled() ? 1.0f : 0.4f));
    juce::Path p;
    p.addTriangle ((float) w - 18, (float) h / 2 - 3, (float) w - 8, (float) h / 2 - 3, (float) w - 13, (float) h / 2 + 3);
    g.setColour (box.findColour (juce::ComboBox::textColourId).withAlpha (box.isEnabled() ? 1.0f : 0.4f));
    g.fillPath (p);
}

void StudioLook::positionComboBoxText (juce::ComboBox& box, juce::Label& label)
{
    LookAndFeel_V4::positionComboBoxText (box, label);
    if (box.getProperties().contains ("icon")) label.setBounds (0, 0, 0, 0);      // the icon stands in for the words
}

void StudioLook::drawButtonText (juce::Graphics& g, juce::TextButton& b, bool over, bool down)
{
    const auto ink = b.findColour (b.getToggleState() ? juce::TextButton::textColourOnId : juce::TextButton::textColourOffId);
    if (! icons::draw (g, b, b.getLocalBounds().toFloat(), ink.withMultipliedAlpha (b.isEnabled() ? 1.0f : 0.45f)))
        LookAndFeel_V4::drawButtonText (g, b, over, down);
}

static juce::TextLayout tipText (const juce::String& words)
{
    juce::AttributedString s;
    s.setJustification (juce::Justification::centredLeft);
    s.append (words, juce::FontOptions (13.0f), juce::Colour (theme::now().text));
    juce::TextLayout l;
    l.createLayoutWithBalancedLineLengths (s, 300.0f);
    return l;
}

juce::Rectangle<int> StudioLook::getTooltipBounds (const juce::String& words, juce::Point<int> pointer, juce::Rectangle<int> parent)
{
    const auto l = tipText (words);
    const int w = juce::roundToInt (std::ceil (l.getWidth())) + 18, h = juce::roundToInt (std::ceil (l.getHeight())) + 12;
    const bool above = pointer.y + 22 + h > parent.getBottom();
    return juce::Rectangle<int> (pointer.x - 12, above ? pointer.y - h - 8 : pointer.y + 22, w, h).constrainedWithin (parent);
}

void StudioLook::drawTooltip (juce::Graphics& g, const juce::String& words, int w, int h)
{
    const auto& t = theme::now();
    g.fillAll (juce::Colour (t.panel));
    g.setColour (juce::Colour (t.quiet));
    g.drawRect (0, 0, w, h);
    tipText (words).draw (g, juce::Rectangle<int> (w, h).reduced (9, 6).toFloat());
}

juce::Font StudioLook::getTextButtonFont (juce::TextButton&, int height)
{
    return juce::FontOptions (juce::jmin (14.0f, (float) height * 0.6f), juce::Font::bold);
}

void StudioLook::drawLinearSlider (juce::Graphics& g, int x, int y, int w, int h, float pos, float, float, juce::Slider::SliderStyle style, juce::Slider& s)
{
    const auto& t = theme::now();
    const auto area = juce::Rectangle<int> (x, y, w, h).toFloat();
    const bool up = style == juce::Slider::LinearVertical;
    g.setColour (juce::Colour (t.rowB).darker (0.3f));
    g.fillRoundedRectangle (up ? area.withSizeKeepingCentre (4, area.getHeight()) : area.withSizeKeepingCentre (area.getWidth(), 4), 2.0f);

    // The mark is 0 dB, where a fader changes nothing.
    const float zero = (float) s.getPositionOfValue (1.0);
    g.setColour (juce::Colour (t.quiet));
    if (up) g.fillRect (area.getCentreX() - 9, zero, 18.0f, 1.0f); else g.fillRect (zero, area.getCentreY() - 7, 1.0f, 14.0f);

    const auto cap = up ? juce::Rectangle<float> (24, 14).withCentre ({ area.getCentreX(), pos }) : juce::Rectangle<float> (10, 18).withCentre ({ pos, area.getCentreY() });
    g.setColour (juce::Colour (t.bright).withMultipliedAlpha (s.isEnabled() ? 1.0f : 0.6f));
    g.fillRoundedRectangle (cap, 2.0f);
    studioFinish::panel (g,cap,true);
    g.setColour (juce::Colour (t.text));
    g.drawRoundedRectangle (cap, 2.0f, 1.0f);
    if (up) g.fillRect (cap.getX() + 3, pos - 0.5f, cap.getWidth() - 6, 1.0f); else g.fillRect (pos - 0.5f, cap.getY() + 3, 1.0f, cap.getHeight() - 6);
}

void StudioLook::drawRotarySlider (juce::Graphics& g, int x, int y, int w, int h, float pos, float, float, juce::Slider& s)
{
    const auto& t = theme::now();
    const float size = (float) juce::jmin (w, h) - 4, reach = 2.4f, angle = (pos * 2 - 1) * reach;
    const auto box = juce::Rectangle<int> (x, y, w, h).toFloat().withSizeKeepingCentre (size, size);
    g.setColour (juce::Colour (t.bright));
    studioFinish::grip (g,box.reduced (3),juce::Colour (t.bright));
    juce::Path ring, turn;
    ring.addCentredArc (box.getCentreX(), box.getCentreY(), size / 2, size / 2, 0, -reach, reach, true);
    turn.addCentredArc (box.getCentreX(), box.getCentreY(), size / 2, size / 2, 0, s.getProperties()["fromLeft"] ? -reach : 0.0f, angle, true);
    g.setColour (juce::Colour (t.line));
    g.strokePath (ring, juce::PathStrokeType (2.0f));
    g.setColour (juce::Colour (t.accent).withMultipliedAlpha (s.isEnabled() ? 1.0f : 0.6f));
    g.strokePath (turn, juce::PathStrokeType (2.5f));
    g.setColour (juce::Colour (t.text));
    g.drawLine ({ box.getCentre(), box.getCentre().getPointOnCircumference (size / 2 - 3, angle) }, 2.0f);
}
