#include "Playhead.h"

double PlayClock::tick (Session& s, double now)
{
    const double since = juce::jlimit (0.0, 0.25, now - std::exchange (last, now));
    const bool plays = s.isPlaying() || s.isRecording();
    if (! plays || ! std::exchange (was, plays))
    {
        was = plays;
        trust = now + 0.12;             // the engine's first reports can still be about the place before
        return at = s.position();
    }

    const auto l = s.loop();
    const double spb = s.song.secondsPerBeat(), start = l.start * spb, end = l.end * spb, length = end - start;
    const bool round = l.on && ! s.isRecording() && at >= start - 0.1 && at <= end + 0.1;

    at += since;
    if (now > trust)
    {
        double off = s.heard() - at;
        if (round) off -= std::round (off / length) * length;       // the nearer way round the loop
        at += std::abs (off) > 0.1 ? off : off * juce::jmin (1.0, since * 5);
    }
    if (round) { while (at >= end) at -= length; while (at < start - 0.1) at += length; }
    return at = juce::jmax (0.0, at);
}

//==============================================================================
Playhead::Playhead (Session& s) : session (s)
{
    setTitle ("Playhead");
    setTooltip ("Drag to move through the song. Hold Option to move freely.");
    setWantsKeyboardFocus (false);
}

void Playhead::refresh()
{
    repaint (juce::roundToInt (x) - 30, 0, 44, getHeight());
    if (scrubbing) repaint (juce::roundToInt (x) - 150, ruler, 300, 30);
}

void Playhead::show (double seconds)
{
    const auto now = session.isRecording() ? State::recording : session.isPlaying() ? State::playing : State::still;
    const float next = toX ? toX (seconds) : -100.0f;
    at = seconds;
    if (now == state && std::abs (next - x) < 0.05f) return;
    refresh();
    x = next;
    state = now;
    refresh();
}

void Playhead::setScrubbing (bool on)
{
    if (on == scrubbing) return;
    scrubbing = true;                   // so the label's place is redrawn either way
    refresh();
    scrubbing = on;
}

bool Playhead::hitTest (int px, int py)    { return ! session.isRecording() && py < ruler - 9 && std::abs ((float) px - x) <= 9; }
void Playhead::mouseEnter (const juce::MouseEvent&)    { over = true; setMouseCursor (juce::MouseCursor::DraggingHandCursor); refresh(); }
void Playhead::mouseExit (const juce::MouseEvent&)     { over = false; refresh(); }

void Playhead::mouseDown (const juce::MouseEvent& e)
{
    held = e.position.x - x;            // a press alone never moves it
    setScrubbing (true);
}

void Playhead::mouseDrag (const juce::MouseEvent& e)
{
    beginDragAutoRepeat (30);           // keeps going while held past the edge
    if (e.mouseWasDraggedSinceMouseDown() && onDrag) onDrag (e.position.x - held, e.mods);
}

void Playhead::mouseUp (const juce::MouseEvent&)    { setScrubbing (false); }

void Playhead::paint (juce::Graphics& g)
{
    if (x < -8 || x > (float) getWidth() + 8) return;
    const auto& t = theme::now();
    const auto colour = state == State::recording ? theme::red : juce::Colour (t.text);
    const auto edge = juce::Colour (t.back);
    const float bottom = (float) getHeight(), foot = (float) ruler - 9;

    if (state != State::still)          // a short wake, so it reads as moving from across the room
    {
        g.setGradientFill (juce::ColourGradient (colour.withAlpha (0.0f), x - 22, 0, colour.withAlpha (0.16f), x, 0, false));
        g.fillRect (juce::Rectangle<float>::leftTopRightBottom (x - 22, (float) ruler, x, bottom));
    }

    g.setColour (edge.withAlpha (0.55f));       // keeps the line clear on any clip colour
    g.fillRect (juce::Rectangle<float>::leftTopRightBottom (x - 1.75f, foot, x + 1.75f, bottom));
    g.setColour (colour);
    g.fillRect (juce::Rectangle<float>::leftTopRightBottom (x - 0.75f, foot - 2, x + 0.75f, bottom));

    const float half = over || scrubbing ? 8.0f : 7.0f;
    juce::Path head;
    head.startNewSubPath (x - half, 1.0f);
    head.lineTo (x + half, 1.0f);
    head.lineTo (x + half, foot - 7);
    head.lineTo (x, foot + 1);
    head.lineTo (x - half, foot - 7);
    head.closeSubPath();
    head = head.createPathWithRoundedCorners (2.0f);
    g.setColour (edge);
    g.strokePath (head, juce::PathStrokeType (2.5f));
    g.setGradientFill (juce::ColourGradient (colour.brighter (0.15f), 0, 0, colour.darker (0.12f), 0, foot, false));
    g.fillPath (head);
    g.setColour (edge.withAlpha (0.6f));        // two ridges: this is for holding
    for (const float dx : { -2.0f, 2.0f }) g.fillRect (x + dx - 0.5f, 4.0f, 1.0f, foot - 11);

    if (scrubbing && label)
    {
        const auto words = label (at);
        const juce::Font font (juce::FontOptions (13.0f, juce::Font::bold));
        const float wide = juce::GlyphArrangement::getStringWidth (font, words) + 16;
        const auto box = juce::Rectangle<float> (x + 8 + wide > (float) getWidth() ? x - 8 - wide : x + 8, (float) ruler + 4, wide, 22);
        g.setColour (colour);
        g.fillRoundedRectangle (box, 3.0f);
        g.setColour (state == State::recording ? juce::Colours::white : edge);
        g.setFont (font);
        g.drawText (words, box, juce::Justification::centred);
    }
}
