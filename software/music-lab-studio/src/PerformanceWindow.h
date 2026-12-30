#pragma once
#include "Session.h"
#include "Theme.h"

// Non-modal so the operator can watch the device while playing and selecting tracks.
class PerformanceWindow : public juce::DocumentWindow, private juce::Timer
{
public:
    explicit PerformanceWindow (std::function<juce::String()> read)
        : DocumentWindow ("Audio Performance", juce::Colour (theme::now().panel), closeButton),
          summary (std::move (read))
    {
        setUsingNativeTitleBar (true);
        auto* panel = new juce::Component();
        panel->setSize (436, 352);
        panel->addAndMakeVisible (report);
        report.setBounds (14, 10, 408, 280);
        report.setFont (juce::Font (juce::FontOptions (15.f)));
        report.setJustificationType (juce::Justification::topLeft);
        panel->addAndMakeVisible (help);
        help.setBounds (14, 290, 408, 52);
        help.setText ("Transport > Playback quality changes live load.\nPinned inserts keep their quality during tracking.", juce::dontSendNotification);
        setContentOwned (panel,true);
        centreWithSize (getWidth(),getHeight());
        timerCallback();
    }
    ~PerformanceWindow() override { stopTimer(); clearContentComponent(); }
    void closeButtonPressed() override { setVisible (false); }
    void visibilityChanged() override
    {
        juce::DocumentWindow::visibilityChanged();
        if (isVisible()) { timerCallback(); startTimer (250); }
        else stopTimer();
    }
private:
    std::function<juce::String()> summary;
    juce::Label report, help;
    void timerCallback() override
    {
        report.setText (summary(), juce::dontSendNotification);
        report.setColour (juce::Label::textColourId, juce::Colour (theme::now().text));
        help.setColour (juce::Label::textColourId, juce::Colour (theme::now().quiet));
        setBackgroundColour (juce::Colour (theme::now().panel));
    }
};
