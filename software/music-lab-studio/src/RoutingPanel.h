#pragma once
#include "Session.h"

// The dialog is modal to the editor, while the transport can continue playing.
class RoutingPanel final : public juce::Component
{
public:
    RoutingPanel (Session& session, int row) : s (session), channel (row), route (s.mixRoute (row))
    {
        setSize (540, 414);
        label ("Parallel effects", 16, 8, 500, true);
        label ("Send from this track", 16, 38, 195);
        label ("Shared effect", 216, 38, 144);
        label ("Return to master", 365, 38, 165);
        for (int b : { 0, 1 })
        {
            const int y = 66 + b * 40;
            const juce::String name = b ? "B" : "A";
            label (name, 16, y, 24, true);
            slider (send[b], "Send " + name, 39, y, 115, 0, 100, route.send[b] * 100, "%");
            slider (level[b], "Return " + name, 362, y, 165, 0, 120, route.level[b] * 100, "%");
            addAndMakeVisible (pre[b]);
            pre[b].setButtonText ("Pre");
            pre[b].setTitle ("Pre-fader send " + name);
            pre[b].setBounds (154,y,60,28);
            pre[b].setToggleState (route.pre[b], juce::dontSendNotification);
            pre[b].onClick = [this,b] { route.pre[b] = pre[b].getToggleState(); update(); };
            auto& box = fx[b];
            addAndMakeVisible (box);
            box.setBounds (215, y, 142, 28);
            box.setTitle ("Shared effect " + name);
            box.addItemList ({ "Hall reverb", "Studio reverb", "Echo", "Chorus" }, 1);
            box.setSelectedId (types.indexOf (route.type[b]) + 1, juce::dontSendNotification);
            box.onChange = [this, b] { route.type[b] = types[fx[b].getSelectedItemIndex()]; update(); };
        }
        label ("Pre sends before the fader. Returns are shared across tracks.", 16, 141, 514);
        label ("Sidechain compression", 16, 183, 505, true);
        label ("Lower this track when", 16, 218, 191);
        addAndMakeVisible (key);
        key.setTitle ("Sidechain trigger");
        key.setBounds (210, 218, 310, 28);
        key.addItem ("Off", 1);
        for (int i = 0; i < s.tracks.size(); ++i)
            if (s.canTrigger (i, row)) key.addItem (juce::String (i + 1) + ". " + s.tracks[i]->json["name"].toString() + " plays", i + 2);
        key.setSelectedId (s.canTrigger (route.source, row) ? route.source + 2 : 1, juce::dontSendNotification);
        key.onChange = [this] { route.source = key.getSelectedId() - 2; update(); };
        label ("Threshold", 16, 258, 104);
        slider (threshold, "Threshold", 112, 258, 408, -40, 0, route.threshold, " dB");
        label ("Ratio", 16, 295, 104);
        slider (ratio, "Ratio", 112, 295, 408, 1, 20, route.ratio, ":1");
        enableKey();
        label ("Try the kick drum as the trigger on a bass track.", 16, 329, 506);
        addAndMakeVisible (done);
        done.setBounds (401, 371, 119, 30);
        done.onClick = [this] { if (auto* w = findParentComponentOfClass<juce::DialogWindow>()) w->exitModalState (0); };
    }

private:
    Session& s;
    int channel;
    Session::MixRoute route;
    const juce::StringArray types { "reverb", "studio-reverb", "delay", "chorus" };
    juce::OwnedArray<juce::Label> labels;
    juce::ToggleButton pre[2];
    juce::Slider send[2], level[2], threshold, ratio;
    juce::ComboBox fx[2], key;
    juce::TextButton done { "Done" };
    bool dragging = false;

    void label (juce::String text, int x, int y, int width, bool heading = false)
    {
        auto* l = labels.add (new juce::Label ({}, text));
        if (heading) l->setFont (l->getFont().boldened().withHeight (17));
        l->setBounds (x, y, width, 28);
        addAndMakeVisible (l);
    }
    void slider (juce::Slider& f, juce::String title, int x, int y, int width, int min, int max, double value, juce::String suffix)
    {
        addAndMakeVisible (f);
        f.setTitle (title);
        f.setSliderStyle (juce::Slider::LinearHorizontal);
        f.setTextBoxStyle (juce::Slider::TextBoxRight, false, 64, 24);
        f.setBounds (x, y, width, 28);
        f.setRange (min, max, 1);
        f.setTextValueSuffix (suffix);
        f.setValue (value, juce::dontSendNotification);
        f.onDragStart = [this] { s.checkpoint(); dragging = true; };
        f.onDragEnd = [this] { dragging = false; };
        f.onValueChange = [this, &f]
        {
            for (int b : { 0, 1 })
            {
                if (&f == &send[b]) route.send[b] = f.getValue() / 100;
                if (&f == &level[b]) route.level[b] = f.getValue() / 100;
            }
            if (&f == &threshold) route.threshold = f.getValue();
            if (&f == &ratio) route.ratio = f.getValue();
            update();
        };
    }
    void enableKey()
    {
        threshold.setEnabled (key.getSelectedId() > 1);
        ratio.setEnabled (key.getSelectedId() > 1);
    }
    void update()
    {
        enableKey();
        s.setMixRoute (channel, route, ! dragging);
    }
};
