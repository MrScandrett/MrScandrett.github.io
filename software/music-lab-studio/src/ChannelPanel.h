#pragma once
#include "Session.h"
#include "Theme.h"

/** The top of a console channel: trim, polarity and low cut, then the EQ, from the highest band to the lowest. */
struct ChannelPanel : juce::Component
{
    struct Knob : juce::Slider
    {
        Knob (ChannelPanel& p, int which) : value (which)
        {
            const auto& r = ChannelStrip::ranges[which];
            const juce::String key (r.key);
            setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
            setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
            setRange (r.low, r.high, 0);
            if (r.low > 0) setSkewFactorFromMidPoint (std::sqrt ((double) r.low * r.high));        // frequencies and widths by ear, not by number
            setDoubleClickReturnValue (true, r.normal);
            setPopupDisplayEnabled (true, false, &p);
            setScrollWheelEnabled (false);
            setWantsKeyboardFocus (false);
            textFromValueFunction = [which] (double v) { return words (which, v); };
            onDragStart = [&p] { p.session.checkpoint(); };
            onValueChange = [&p, this] { p.session.setStrip (p.track, ChannelStrip::ranges[value].key, getValue()); p.repaint(); };
            onDragEnd = [&p] { if (p.onChange) p.onChange(); };
        }
        const int value;
    };

    static juce::String words (int which, double v)
    {
        switch (which)
        {
            case ChannelStrip::loF: case ChannelStrip::midF: case ChannelStrip::upperF: case ChannelStrip::hiF: case ChannelStrip::cutoff:
                return v < 1000 ? juce::String (juce::roundToInt (v)) + " Hz" : juce::String (v / 1000, 1) + " kHz";
            case ChannelStrip::midQ: case ChannelStrip::upperQ: case ChannelStrip::resonance:
                return juce::String (v, 2);
            default: return (v > 0.05 ? "+" : "") + juce::String (v, 1) + " dB";
        }
    }

    ChannelPanel (Session& s, int index) : session (s), track (index)
    {
        static const char* names[] { "trim", "low gain", "low frequency", "low mid gain", "low mid frequency", "low mid width", "high mid gain", "high mid frequency", "high mid width", "high gain", "high frequency", "low-pass frequency", "low-pass emphasis" };
        for (int i = 0; i < ChannelStrip::numValues; ++i) { addAndMakeVisible (knobs.add (new Knob (*this, i))); knobs.getLast()->getProperties().set ("what", names[i]); }
        const std::tuple<juce::TextButton*, const char*, const char*> switches[] {
            { &phase, "phase", "Polarity: turns the wave upside down. Try it when two microphones on one sound make it thin." },
            { &lowCut, "hpf", "Low cut at 80 Hz: takes out rumble and bumps" },
            { &eq, "eqOn", "EQ on or off, to compare" },
            { &lowpass, "lowpass", "Low-pass: takes away everything above its frequency" } };
        for (auto& [b, key, tip] : switches)
        {
            addAndMakeVisible (b);
            b->setTooltip (tip);
            b->setWantsKeyboardFocus (false);
            b->onClick = [this, b, key]
            {
                session.checkpoint();
                session.setStrip (track, key, ! b->getToggleState());
                if (onChange) onChange();
            };
        }
        refresh (true);
    }

    void refresh (bool may)
    {
        const auto name = session.tracks[track]->json["name"].toString();
        settings = ChannelStrip::Settings (session.tracks[track]->json["strip"]);
        for (auto* k : knobs)
        {
            k->setValue (settings.value[(size_t) k->value], juce::dontSendNotification);
            k->setTitle (name + " " + k->getProperties()["what"].toString());
            k->setEnabled (may);
        }
        phase.setToggleState (settings.phase, juce::dontSendNotification);
        lowCut.setToggleState (settings.lowCut, juce::dontSendNotification);
        eq.setToggleState (settings.eqOn, juce::dontSendNotification);
        lowpass.setToggleState (settings.lowpass, juce::dontSendNotification);
        for (auto* b : { &phase, &lowCut, &eq, &lowpass }) b->setEnabled (may);
        repaint();
    }

    static constexpr int height = 306, line = 44;

    void resized() override
    {
        auto r = getLocalBounds();
        auto top = r.removeFromTop (line);
        knobs[ChannelStrip::trim]->setBounds (top.removeFromLeft (top.getWidth() / 3).withTrimmedBottom (13));
        top.removeFromLeft (4);
        phase.setBounds (top.removeFromLeft (28).withSizeKeepingCentre (28, 24)); top.removeFromLeft (4);
        lowCut.setBounds (top.withSizeKeepingCentre (top.getWidth(), 24));
        curve = r.removeFromTop (38).reduced (1, 2);
        const auto band = [&] (std::initializer_list<int> which)
        {
            auto l = r.removeFromTop (line).withTrimmedBottom (13);
            const int w = l.getWidth() / 3;
            for (const int i : which) knobs[i]->setBounds (l.removeFromLeft (w));
            return l;
        };
        band ({ ChannelStrip::hi, ChannelStrip::hiF });
        eq.setBounds (knobs[ChannelStrip::hiF]->getBounds().translated (getWidth() / 3, 0).withSizeKeepingCentre (juce::jmin (34, getWidth() / 3), 22));
        band ({ ChannelStrip::upper, ChannelStrip::upperF, ChannelStrip::upperQ });
        band ({ ChannelStrip::mid, ChannelStrip::midF, ChannelStrip::midQ });
        band ({ ChannelStrip::lo, ChannelStrip::loF });
        band ({ ChannelStrip::cutoff, ChannelStrip::resonance });
        lowpass.setBounds (knobs[ChannelStrip::resonance]->getBounds().translated (getWidth() / 3, 0).withSizeKeepingCentre (juce::jmin (34, getWidth() / 3), 22));
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        const juce::Colour text (t.text), quiet (t.quiet);
        g.setFont (juce::FontOptions (11.0f));
        settings = ChannelStrip::Settings (session.tracks[track]->json["strip"]);
        static const char* labels[] { "Trim", "Low", "", "Lo mid", "", "", "Hi mid", "", "", "High", "", "LP", "Emph" };
        for (auto* k : knobs)
        {
            const float v = settings.value[(size_t) k->value];
            const bool gain = ChannelStrip::ranges[k->value].low < 0;
            // A band's name until it is used, then how much; a frequency always says itself.
            const juce::String name (labels[k->value]);
            const auto shown = name.isEmpty() ? words (k->value, v).replace (" Hz", "").replace (" kHz", "k") : gain && std::abs (v) > 0.05 ? words (k->value, v).replace (" dB", "") : name;
            g.setColour (gain && std::abs (v) > 0.05 ? theme::on : name.isEmpty() ? quiet : text);
            g.drawText (shown, k->getBounds().withY (k->getBottom() - 1).withHeight (13).expanded (3, 0), juce::Justification::centred, false);
        }

        g.setColour (juce::Colour (t.rowB));
        g.fillRect (curve);
        g.setColour (juce::Colour (t.line));
        g.drawRect (curve);
        g.fillRect (curve.getX(), curve.getCentreY(), curve.getWidth(), 1);
        juce::Path p;
        for (int x = 0; x <= curve.getWidth(); x += 2)
        {
            const double hz = 20 * std::pow (1000.0, x / (double) curve.getWidth());
            const float y = (float) curve.getCentreY() - (float) juce::jlimit (-18.0, 18.0, ChannelStrip::response (settings, hz, 48000)) / 18 * (float) curve.getHeight() / 2;
            if (x == 0) p.startNewSubPath ((float) curve.getX(), y); else p.lineTo ((float) (curve.getX() + x), y);
        }
        g.setColour (settings.eqOn || settings.lowCut ? theme::on : quiet);
        juce::Graphics::ScopedSaveState s (g);
        g.reduceClipRegion (curve);
        g.strokePath (p, juce::PathStrokeType (1.6f));
    }

    std::function<void()> onChange;
    Session& session;
    const int track;
    ChannelStrip::Settings settings;
    juce::OwnedArray<Knob> knobs;
    juce::TextButton phase { juce::String::charToString (0xd8) }, lowCut { "80 Hz" }, eq { "EQ" }, lowpass { "LP" };
    juce::Rectangle<int> curve;
};
