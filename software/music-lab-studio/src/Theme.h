#pragma once
#include "Common.h"

/** Music Lab's own colors: the --daw-* values its web studio uses in each site theme. */
struct Theme
{
    const char* name;
    juce::uint32 back, panel, raised, bright, line, text, quiet, accent, ruler, bar, beat, rowA, rowB;
};

namespace theme
{
    const juce::Array<Theme>& all();
    const Theme& now();
    void use (const juce::String& name);
    juce::String saved();
    void remember();

    // The same in every theme, as on the website: amber means on, red means recording.
    const juce::Colour on (0xffffb02e), onInk (0xff1b1305), red (0xffe5484d), green (0xff2fbf62);
}

/** The shared workspace, menu and control surfaces. */
struct StudioLook : juce::LookAndFeel_V4
{
    StudioLook()    { apply(); }
    void apply();
    juce::Font getPopupMenuFont() override { return juce::FontOptions(15.f); }
    void drawPopupMenuBackground(juce::Graphics&,int,int) override;
    void drawPopupMenuSectionHeader(juce::Graphics&,const juce::Rectangle<int>&,const juce::String&) override;
    void drawButtonBackground (juce::Graphics&, juce::Button&, const juce::Colour&, bool over, bool down) override;
    void drawComboBox (juce::Graphics&, int w, int h, bool down, int, int, int, int, juce::ComboBox&) override;
    void drawLinearSlider (juce::Graphics&, int x, int y, int w, int h, float pos, float, float, juce::Slider::SliderStyle, juce::Slider&) override;
    void drawRotarySlider (juce::Graphics&, int x, int y, int w, int h, float pos, float, float, juce::Slider&) override;
    int getSliderThumbRadius (juce::Slider&) override    { return 8; }
    juce::Font getTextButtonFont (juce::TextButton&, int height) override;
    void drawButtonText (juce::Graphics&, juce::TextButton&, bool over, bool down) override;
    void positionComboBoxText (juce::ComboBox&, juce::Label&) override;
    juce::Rectangle<int> getTooltipBounds (const juce::String&, juce::Point<int>, juce::Rectangle<int>) override;
    void drawTooltip (juce::Graphics&, const juce::String&, int w, int h) override;
};
