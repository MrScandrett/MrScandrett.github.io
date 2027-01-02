#include "PatchPanel.h"
#include "MasterBridge.h"
#include "ControlRoom.h"
#include "SceneMotors.h"
#include "MechanicalSlider.h"
#pragma once
#include "ConsoleHardware.h"

// Views of the existing session. Only the layout is stored outside the song.
struct MainView::ConsoleDeck : juce::Component
{
    ConsoleHardware hardware;
    const Theme* palette = &theme::now();
    juce::TextButton faders { "Faders" };
    PatchPanel board;
    juce::TextButton flow{"Signal Flow"};
    MainView& host;
    Session& s;
    MasterBridge bridge {s};
    ControlRoom room{s};
    SceneMotors scenes;
    juce::TextButton memory[2];
    juce::TextButton listen{"Monitor"};
    juce::TextButton meters { "Bridge" }, returns { "Returns" }, patch { "Patch" }, dock { "Dock rack" }, clear { "Clear peaks" };
    juce::Component sends, cables;
    MechanicalSlider levels[2], amounts[2];
    juce::Label sendLabels[2], names[2], sources[2], title, outLabel, keyLabel;
    juce::ComboBox effects[2], output, trigger;
    juce::OwnedArray<juce::TextButton> pads;
    juce::StringArray kinds { "reverb", "studio-reverb", "delay", "chorus" };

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
        room.setLookAndFeel(&hardware);
        h.addChildComponent(room);
        h.addChildComponent(listen);
        listen.setClickingTogglesState(true);
        listen.setTooltip("Control Room: monitor level, speakers, headphones, mono, dim and mute");
        listen.onClick=[this]{host.resized();};
        room.changed=[this]{
            listen.setButtonText(room.keys[5].getToggleState()?"MUTED":room.keys[4].getToggleState()?"DIM -20":room.keys[3].getToggleState()?"MONO":room.keys[6].getToggleState()?"SOLO L":room.keys[7].getToggleState()?"SOLO R":s.monitorOut->checks.load()?"CHECK":"Monitor");
        };
        sends.setLookAndFeel (&hardware);
        cables.setLookAndFeel (&hardware);
        cables.addAndMakeVisible(board);
        cables.addAndMakeVisible(flow);
        flow.onClick=[this]{host.showFlow();};
        board.refresh=[this]{patchJacks();};
        board.connect=[this](int mode,int id,bool active){
            if (!valid() || !cables.isVisible() || !host.consoleOpen || host.busy || s.isRecording()
                || board.source!=s.at(host.selected).json["id"].toString()) return;
            const int row=host.selected;
            if(mode==0) { if(s.canFeed(row,id)) s.setOutput(row,id); return; }
            auto route=s.mixRoute(row);
            if(mode==1) route.send[id]=active?0.:.25;
            else
            {
                if(id>=0 && !s.canTrigger(id,row)) return;
                route.source=active?-1:id;
                if(route.source==s.mixRoute(row).source)return;
            }
            s.setMixRoute(row,route);
        };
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
        addAndMakeVisible(bridge);
        for(int i:{0,1}){
            auto& key=memory[i];
            addAndMakeVisible(key);
            key.setTitle(i?"Mix B":"Mix A");
            key.setTooltip("Click to store levels and pans. Click again to recall. Shift-click to replace. Memories last for this project session.");
            key.onClick=[this,i]{
                if(host.busy)return;
                scenes.choose(s,i,juce::ModifierKeys::getCurrentModifiers().isShiftDown(),juce::Time::getMillisecondCounterHiRes());
            };
        }
        addAndMakeVisible (clear);
        clear.setTooltip("Reset held maxima and red clip indicators on every strip.");
        clear.onClick = [this] {
            for (auto& side : s.masterLevels.led) side.clear();
            for (auto* track : s.tracks) for (auto& side : track->levels.led) side.clear();
            repaint();
        };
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
                if (shared) f.unity = 100.;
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
        room.setLookAndFeel(nullptr);
        sends.setLookAndFeel (nullptr);
        cables.setLookAndFeel (nullptr);
    }
    void patchJacks()
    {
        if (!cables.isVisible() || !valid()) {board.setPorts({},{});return;}
        std::vector<PatchPanel::Port> ports;
        if(board.mode==1)
        {
            const auto route=s.mixRoute(host.selected);
            for(int i:{0,1}) ports.push_back({i,juce::String(i?"B   ":"A   ")+effects[i].getText(),route.send[i]>0});
        }
        else
        {
            auto& list=board.mode==0?output:trigger;
            for(int i=0;i<list.getNumItems();++i)
            {
                const int id=list.getItemId(i);
                ports.push_back({id==1 && board.mode==0 ? Session::masterIndex : id-2,list.getItemText(i),
                    list.getSelectedId()==id && !(board.mode==2 && id==1)});
            }
        }
        board.setPorts(s.at(host.selected).json["id"].toString(),std::move(ports));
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
        listen.setVisible(host.consoleOpen);
        room.setVisible(host.consoleOpen && listen.getToggleState());
        if (! host.consoleOpen) return;
        listen.setBounds(tools.removeFromLeft(83).reduced(2,1));
        if(room.isVisible() && !isVisible())room.setBounds(area.removeFromTop(102).withSizeKeepingCentre(465,102).reduced(2));
        else if(room.isVisible()){
            room.refresh();
            auto strip=area.removeFromTop(area.getHeight()<500?86:102);
            room.setBounds(strip.removeFromRight(465).reduced(2));
            if(isVisible())setBounds(strip);
        }
        else if (isVisible()) setBounds (area.removeFromTop (area.getHeight() < 500 ? 54 : 78));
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
            cables.setBounds(area.removeFromRight(260));
            auto r=cables.getLocalBounds().reduced(5);
            auto heading=r.removeFromTop(25);
            flow.setBounds(heading.removeFromRight(104));title.setBounds(heading);
            board.setBounds(r.removeFromTop(juce::jmin(172,juce::jmax(110,r.getHeight()-128))));
            auto out=r.removeFromTop(32);
            outLabel.setBounds(out.removeFromLeft(64));
            output.setBounds(out.reduced(0,2));
            for(int b:{0,1})
            {
                auto line=r.removeFromTop(31);
                sendLabels[b].setBounds(line.removeFromLeft(64));
                amounts[b].setBounds(line);
            }
            auto key=r.removeFromTop(32);
            keyLabel.setText("Key in",juce::dontSendNotification);
            keyLabel.setBounds(key.removeFromLeft(64));
            trigger.setBounds(key.reduced(0,2));
        }
        sync();
    }

    int index (int i) const { return i == pads.size() - 1 ? Session::masterIndex : first + i; }
    void arrangePads()
    {
        if (! isVisible()) return;
        const int count = juce::jmin (s.tracks.size(), juce::jmax (1, (getWidth() - (getWidth()<680?112:440)) / 102 - 1));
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
        auto bank=r.removeFromRight(108);
        clear.setBounds(bank.removeFromTop(bank.getHeight()/2).reduced(2,1));
        for(auto& k:memory)k.setBounds(bank.removeFromLeft(54).reduced(2,1));
        bridge.setVisible(getWidth()>=680);
        if(bridge.isVisible())bridge.setBounds(r.removeFromRight(328));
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
    void tick() {
        if(host.busy)scenes.moves.clear();
        if(scenes.advance(s,juce::Time::getMillisecondCounterHiRes()))host.refreshControls();
        if(isVisible()){
            for(int i:{0,1}){
                bool saved=!scenes.slots[i].empty();
                memory[i].setButtonText(juce::String(saved?"":"+")+(i?"B":"A"));
                memory[i].setToggleState(saved,juce::dontSendNotification);
                memory[i].setEnabled(!host.busy && !s.isRecording() && !s.pass.active());
            }
            repaint();
        }
        if(room.isVisible())room.refresh();
    }
    void paintOverChildren (juce::Graphics& g) override
    {
        for (int i = 0; i < pads.size(); ++i)
        {
            int row = index (i);
            if (! s.has (row)) continue;
            const auto& l = row < 0 ? s.masterLevels : s.at (row).levels;
            const float peak=juce::jmax(l.led[0].high,l.led[1].high);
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
            for (const auto& side : l.led)
            {
                auto lane = r.removeFromTop (height).reduced (4, 2);
                const float db=side.bar;
                g.setColour (juce::Colour(0xffcedbd4));
                g.setFont (juce::FontOptions (10.f,juce::Font::bold));
                g.drawText (channel++==0 ? "L" : "R",lane.removeFromLeft(12),juce::Justification::centred);
                for (int k = 0; k < 24; ++k)
                {
                    auto colour = k >= 23 ? theme::red : k >= 19 ? theme::on : theme::green;
                    const bool held = side.marker>=-46 && juce::jlimit(0,23,int((side.marker+46)/2))==k;
                    g.setColour (side.clipped() && k==23 ? theme::red : held ? juce::Colours::ivory : colour.withAlpha (db >= (k - 23) * 2.0f ? 1.0f : 0.15f));
                    int x = lane.getWidth() * k / 24;
                    g.fillRect (lane.getX() + x, lane.getY(), lane.getWidth() * (k + 1) / 24 - x - 1, lane.getHeight());
                }
            }
        }
    }
};
