#pragma once
#include "ConsoleHardware.h"

// Views of the existing session. Only the layout is stored outside the song.
struct MainView::ConsoleDeck : juce::Component
{
    ConsoleHardware hardware;
    const Theme* palette = &theme::now();
    juce::TextButton faders { "Faders" };
    juce::Component sockets;
    juce::Viewport patchView;
    struct Jack : juce::TextButton
    {
        void paintButton (juce::Graphics& g, bool hover, bool pressed) override
        {
            const auto active = getToggleState();
            g.setColour (juce::Colour (hover || pressed ? 0xff343c41 : 0xff181d21));
            g.fillRoundedRectangle (getLocalBounds().toFloat().reduced(1),4);
            g.setColour (active ? theme::on : juce::Colour (0xff949b99));
            g.fillEllipse (8,6,16,16);
            g.setColour (juce::Colours::black);
            g.fillEllipse (11,9,10,10);
            g.setColour (active ? theme::on : juce::Colours::white);
            if (active) g.fillEllipse (13,11,6,6);
            g.setFont (juce::FontOptions (13.f,juce::Font::bold));
            g.drawText (getButtonText(),31,0,getWidth()-36,28,juce::Justification::centredLeft,true);
        }
    };
    juce::OwnedArray<Jack> jacks;
    MainView& host;
    Session& s;
    juce::TextButton meters { "Bridge" }, returns { "Returns" }, patch { "Patch" }, dock { "Dock rack" }, clear { "Clear peaks" };
    juce::Component sends, cables;
    juce::Slider levels[2], amounts[2];
    juce::Label sendLabels[2], names[2], sources[2], title, outLabel, keyLabel;
    juce::ComboBox effects[2], output, trigger;
    juce::OwnedArray<juce::TextButton> pads;
    juce::StringArray kinds { "reverb", "studio-reverb", "delay", "chorus" };
    std::map<juce::String, float> peaks;
    bool dragging = false;
    int first = 0;

    juce::File file() const
    {
        auto base = SongFile::home == juce::File() ? juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
            .getChildFile ("Application Support/Music Lab Studio") : SongFile::home;
        return base.getChildFile ("console-layout.txt");
    }

    explicit ConsoleDeck (MainView& h) : host (h), s (h.session)
    {
        sends.setLookAndFeel (&hardware);
        cables.setLookAndFeel (&hardware);
        cables.addAndMakeVisible (patchView);
        patchView.setViewedComponent (&sockets,false);
        patchView.setScrollBarsShown (true,false);
        patchView.setScrollBarThickness (8);
        faders.setTooltip ("Hide the input and EQ section for longer fader travel.");
        patch.setTooltip ("Choose the selected channel's output jack, sends and sidechain.");
        h.addChildComponent (*this);
        h.addChildComponent (sends);
        h.addChildComponent (cables);
        const auto saved = file().loadFileAsString();
        int i = 0;
        for (auto* b : { &meters, &returns, &patch, &dock, &faders })
        {
            h.addChildComponent (*b);
            b->setClickingTogglesState (true);
            b->setToggleState (saved.length() > i ? saved[i] == '1' : i < 2, juce::dontSendNotification);
            ++i;
            b->onClick = [this, b]
            {
                if (b->getToggleState() && (b == &dock || b == &patch))
                    (b == &dock ? patch : dock).setToggleState (false, juce::dontSendNotification);
                if (dock.getToggleState() && host.rack) host.rack->onClose();
                juce::String state;
                for (auto* item : { &meters, &returns, &patch, &dock, &faders }) state += item->getToggleState() ? "1" : "0";
                file().getParentDirectory().createDirectory();
                file().replaceWithText (state);
                host.resized();
                if (valid() && ! s.isRecording()) host.select (host.selected);
                host.repaint();
            };
        }
        addAndMakeVisible (clear);
        clear.onClick = [this] { peaks.clear(); repaint(); };
        for (int b : { 0, 1 })
        {
            const juce::String letter = b ? "B" : "A";
            cables.addAndMakeVisible (sendLabels[b]);
            sendLabels[b].setText ("Send " + letter, juce::dontSendNotification);
            sends.addAndMakeVisible (names[b]);
            names[b].setText ("RETURN " + letter, juce::dontSendNotification);
            sends.addAndMakeVisible (sources[b]);
            sends.addAndMakeVisible (effects[b]);
            effects[b].setTitle ("Return " + letter + " effect");
            effects[b].addItemList ({ "Hall", "Studio", "Echo", "Chorus" }, 1);
            effects[b].onChange = [this, b]
            {
                if (s.tracks.isEmpty() || ! effects[b].getSelectedId()) return;
                auto r = s.mixRoute (0);
                r.type[b] = kinds[effects[b].getSelectedItemIndex()];
                s.setMixRoute (Session::masterIndex, r);
            };
            for (bool shared : { false, true })
            {
                auto& f = shared ? levels[b] : amounts[b];
                (shared ? sends : cables).addAndMakeVisible (f);
                f.setTitle ((shared ? "Return " : "Send ") + letter);
                f.setSliderStyle (shared ? juce::Slider::LinearVertical : juce::Slider::LinearHorizontal);
                f.setTextBoxStyle (shared ? juce::Slider::TextBoxBelow : juce::Slider::TextBoxRight, false, 60, 24);
                f.setRange (0, shared ? 120 : 100, 1);
                f.setTextValueSuffix ("%");
                f.onDragStart = [this] { s.checkpoint(); dragging = true; };
                f.onDragEnd = [this] { dragging = false; };
                f.onValueChange = [this, b, shared, &f]
                {
                    const int row = shared ? 0 : host.selected;
                    if (! juce::isPositiveAndBelow (row, s.tracks.size())) return;
                    auto r = s.mixRoute (row);
                    (shared ? r.level[b] : r.send[b]) = f.getValue() / 100;
                    s.setMixRoute (shared ? Session::masterIndex : row, r, ! dragging);
                };
            }
        }
        for (auto* label : { &title, &outLabel, &keyLabel }) cables.addAndMakeVisible (*label);
        outLabel.setText ("Output", juce::dontSendNotification);
        keyLabel.setText ("Sidechain trigger", juce::dontSendNotification);
        for (auto* box : { &output, &trigger }) cables.addAndMakeVisible (*box);
        output.setTitle ("Patch output");
        trigger.setTitle ("Patch sidechain trigger");
        output.onChange = [this] { if (int id = output.getSelectedId()) s.setOutput (host.selected, id == 1 ? Session::masterIndex : id - 2); };
        trigger.onChange = [this]
        {
            if (! valid() || ! trigger.getSelectedId()) return;
            auto r = s.mixRoute (host.selected);
            r.source = trigger.getSelectedId() - 2;
            s.setMixRoute (host.selected, r);
        };
    }

    ~ConsoleDeck() override
    {
        sends.setLookAndFeel (nullptr);
        cables.setLookAndFeel (nullptr);
    }
    void patchJacks()
    {
        if (!cables.isVisible()) return;
        const int count = output.getNumItems();
        while (jacks.size()<count) sockets.addAndMakeVisible (jacks.add (new Jack()));
        const int width = juce::jmax (1,patchView.getWidth()-10);
        sockets.setSize (width,count*28);
        for (int i=0;i<jacks.size();++i)
        {
            auto& jack = *jacks[i];
            jack.setVisible (i<count);
            if (i>=count) continue;
            const int id=output.getItemId(i);
            jack.setBounds (0,i*28,width,28);
            jack.setButtonText (output.getItemText(i));
            jack.setTitle ("Patch to " + jack.getButtonText());
            jack.setTooltip ("Route " + title.getText() + " to " + jack.getButtonText());
            jack.setToggleState (output.getSelectedId()==id,juce::dontSendNotification);
            jack.onClick = [this,id] {
                if (valid() && !host.busy && !s.isRecording())
                    s.setOutput (host.selected,id==1 ? Session::masterIndex : id-2);
            };
        }
    }

    bool valid() const { return juce::isPositiveAndBelow (host.selected, s.tracks.size()); }

    void sync()
    {
        if (! host.consoleOpen) return;
        if (palette!=&theme::now()) { palette=&theme::now(); hardware.apply(); }
        const bool free = ! s.isRecording() && ! host.busy && ! s.tracks.isEmpty();
        sends.setEnabled (free);
        cables.setEnabled (free && valid());
        const int row = host.selected;
        const auto r = s.tracks.isEmpty() ? Session::MixRoute() : s.mixRoute (valid() ? row : 0);
        for (int b : { 0, 1 })
        {
            effects[b].setSelectedId (kinds.indexOf (r.type[b]) + 1, juce::dontSendNotification);
            levels[b].setValue (100 * r.level[b], juce::dontSendNotification);
            amounts[b].setValue (valid() ? 100 * r.send[b] : 0, juce::dontSendNotification);
            juce::StringArray list;
            for (auto* t : s.tracks)
                if (t->json["sends"].size() > b && (double) t->json["sends"][b] > 0) list.add (t->json["name"].toString());
            sources[b].setText (list.isEmpty() ? "No sends" : juce::String (list.size()) + " feeding", juce::dontSendNotification);
            sources[b].setTooltip (list.joinIntoString (", "));
            effects[b].setTooltip ("Shared by " + (list.isEmpty() ? juce::String ("no tracks") : list.joinIntoString (", ")));
        }
        title.setText (valid() ? s.at (row).json["name"].toString() : "Choose a track", juce::dontSendNotification);
        output.clear (juce::dontSendNotification);
        trigger.clear (juce::dontSendNotification);
        if (valid() && patch.getToggleState())
        {
            output.addItem ("Master", 1);
            trigger.addItem ("Off", 1);
            for (int i = 0; i < s.tracks.size(); ++i)
            {
                const auto name = juce::String (i + 1) + "  " + s.at (i).json["name"].toString();
                if (s.canFeed (row, i)) output.addItem (name, i + 2);
                if (s.canTrigger (i, row)) trigger.addItem (name, i + 2);
            }
            output.setSelectedId (s.output (row) < 0 ? 1 : s.output (row) + 2, juce::dontSendNotification);
            trigger.setSelectedId (r.source + 2, juce::dontSendNotification);
        }
        patchJacks();
        arrangePads();
    }

    void layout (juce::Rectangle<int>& tools, juce::Rectangle<int>& area)
    {
        for (auto* b : { &meters, &returns, &patch, &dock, &faders })
        {
            b->setVisible (host.consoleOpen);
            if (host.consoleOpen) b->setBounds (tools.removeFromLeft (b == &dock ? 86 : 72).reduced (2, 1));
        }
        setVisible (host.consoleOpen && meters.getToggleState());
        sends.setVisible (host.consoleOpen && returns.getToggleState());
        cables.setVisible (host.consoleOpen && patch.getToggleState());
        if (! host.consoleOpen) return;
        if (isVisible()) setBounds (area.removeFromTop (area.getHeight() < 500 ? 54 : 78));
        if (sends.isVisible())
        {
            sends.setBounds (area.removeFromRight (184));
            for (int b : { 0, 1 })
            {
                auto col = sends.getLocalBounds().withWidth (92).translated (92 * b, 0).reduced (3, 4);
                names[b].setBounds (col.removeFromTop (26));
                effects[b].setBounds (col.removeFromTop (28));
                sources[b].setBounds (col.removeFromTop (26));
                levels[b].setBounds (col);
            }
        }
        if (cables.isVisible())
        {
            cables.setBounds (area.removeFromRight (220));
            auto r = cables.getLocalBounds().reduced (6);
            title.setBounds (r.removeFromTop (28));
            outLabel.setBounds (r.removeFromTop (24));
            output.setBounds (r.removeFromTop (30));
            patchView.setBounds (r.removeFromTop (juce::jlimit (0,196,r.getHeight()-162)));
            for (int b : { 0, 1 })
            {
                sendLabels[b].setBounds (r.removeFromTop (21));
                amounts[b].setBounds (r.removeFromTop (30));
            }
            keyLabel.setBounds (r.removeFromTop (24));
            trigger.setBounds (r.removeFromTop (30));
        }
        sync();
    }

    float offset (int row) const
    {
        return row < 0 ? float(juce::Decibels::gainToDecibels(s.masterVolume())) : 0.f;
    }
    int index (int i) const { return i == pads.size() - 1 ? Session::masterIndex : first + i; }
    void arrangePads()
    {
        if (! isVisible()) return;
        const int count = juce::jmin (s.tracks.size(), juce::jmax (1, (getWidth() - 112) / 102 - 1));
        if (valid() && (host.selected < first || host.selected >= first + count)) first = host.selected;
        first = juce::jlimit (0, s.tracks.size() - count, first);
        while (pads.size() > count + 1) pads.removeLast();
        while (pads.size() <= count)
        {
            int i = pads.size();
            auto* p = pads.add (new juce::TextButton());
            addAndMakeVisible (p);
            p->onClick = [this, i] { if (s.has (index (i))) host.select (index (i)); };
        }
        auto r = getLocalBounds();
        clear.setBounds (r.removeFromRight (108).reduced (3, 10));
        int w = r.getWidth() / pads.size();
        for (int i = 0; i < pads.size(); ++i)
        {
            auto* p = pads[i];
            p->setBounds (r.removeFromLeft (w).reduced (2, 2));
            p->setTooltip ("Stereo peak in dBFS. Click to select this channel.");
            p->setTitle ("Select " + s.at (index (i)).json["name"].toString());
            p->setToggleState (host.selected == index (i), juce::dontSendNotification);
        }
    }
    void tick()
    {
        if (! isVisible()) return;
        for (int i = -1; i < s.tracks.size(); ++i)
        {
            const auto& l = i < 0 ? s.masterLevels : s.at (i).levels;
            auto id = i < 0 ? juce::String ("master") : s.at (i).json["id"].toString();
            auto peak = juce::jmax (l.left, l.right) + offset(i);
            if (peaks.count (id) == 0 || peak > peaks[id]) peaks[id] = peak;
        }
        repaint();
    }
    void paintOverChildren (juce::Graphics& g) override
    {
        for (int i = 0; i < pads.size(); ++i)
        {
            int row = index (i);
            if (! s.has (row)) continue;
            const auto& l = row < 0 ? s.masterLevels : s.at (row).levels;
            auto id = row < 0 ? juce::String ("master") : s.at (row).json["id"].toString();
            float peak = peaks.count (id) ? peaks.at (id) : -100;
            auto r = pads[i]->getBounds().reduced (3, 3);
            const auto accent = row<0 ? theme::on : juce::Colour::fromString ("ff" + s.at(row).json["color"].toString().trimCharactersAtStart("#"));
            g.setColour (juce::Colour (0xff101915));
            g.fillRect (r);
            g.setColour (accent);
            g.fillRect (r.removeFromTop (3));
            auto line = r.removeFromTop (19);
            g.setFont (juce::FontOptions (12.0f, juce::Font::bold));
            g.setColour (peak >= 0 ? theme::red : theme::on);
            g.drawText (peak < -90 ? "--" : juce::String (peak, 1), line.removeFromRight (42), juce::Justification::centred);
            g.setColour (juce::Colours::white);
            g.drawText (row < 0 ? "MASTER" : s.at (row).json["name"].toString(), line.reduced (4, 0), juce::Justification::centredLeft);
            const int height = r.getHeight() / 2;
            int channel = 0;
            for (float db : { l.left, l.right })
            {
                auto lane = r.removeFromTop (height).reduced (4, 2);
                db += offset(row);
                g.setColour (juce::Colour(0xffcedbd4));
                g.setFont (juce::FontOptions (10.f,juce::Font::bold));
                g.drawText (channel++==0 ? "L" : "R",lane.removeFromLeft(12),juce::Justification::centred);
                for (int k = 0; k < 24; ++k)
                {
                    auto colour = k >= 23 ? theme::red : k >= 19 ? theme::on : theme::green;
                    const bool held = peak>=-46 && juce::jlimit(0,23,int((peak+46)/2))==k;
                    g.setColour (held ? juce::Colours::ivory : colour.withAlpha (db >= (k - 23) * 2.0f ? 1.0f : 0.15f));
                    int x = lane.getWidth() * k / 24;
                    g.fillRect (lane.getX() + x, lane.getY(), lane.getWidth() * (k + 1) / 24 - x - 1, lane.getHeight());
                }
            }
        }
    }
};
