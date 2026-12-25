#pragma once
#include "Session.h"
#include "Theme.h"

/** Where the song is, for drawing. The engine reports it in steps of one audio block, so this runs on by itself
    between reports and leans gently toward them: smooth to look at, and in time with what is heard. */
class PlayClock
{
public:
    double tick (Session&, double now);
    double shown() const    { return at; }
private:
    double at = 0, last = 0, trust = 0;
    bool was = false;
};

/** The line and its handle, laid over a ruler and the lanes below it. Only the handle takes the mouse. */
class Playhead : public juce::Component, public juce::SettableTooltipClient
{
public:
    explicit Playhead (Session&);

    int ruler = 26;                                                     // height of the ruler at the top
    std::function<float (double)> toX;                                  // seconds to pixels in here; negative hides it
    std::function<void (float, const juce::ModifierKeys&)> onDrag;      // where the handle was pulled to
    std::function<juce::String (double)> label;

    void show (double seconds);
    /** While the song is being pulled along, the place is written beside the line. */
    void setScrubbing (bool);
    float lineX() const                          { return x; }
    juce::Point<int> handle() const              { return { juce::roundToInt (x), 6 }; }

    bool hitTest (int px, int py) override;
    void paint (juce::Graphics&) override;
    void mouseEnter (const juce::MouseEvent&) override;
    void mouseExit (const juce::MouseEvent&) override;
    void mouseDown (const juce::MouseEvent&) override;
    void mouseDrag (const juce::MouseEvent&) override;
    void mouseUp (const juce::MouseEvent&) override;

private:
    enum class State { still, playing, recording };
    Session& session;
    State state = State::still;
    double at = 0;
    float x = -100, held = 0;
    bool scrubbing = false, over = false;
    void refresh();
};
