#pragma once
#include "Session.h"
#include "Notation.h"
#include "Theme.h"

/** Tempo, time signature and key: the session's own settings, in a small panel. */
struct SongSettings : juce::Component
{
    explicit SongSettings (Session& s) : session (s)
    {
        for (auto* l : { &tempoLabel, &sigLabel, &keyLabel }) { addAndMakeVisible (l); l->setFont (juce::FontOptions (13.0f)); }
        tempo.setSliderStyle (juce::Slider::LinearHorizontal);
        tempo.setTextBoxStyle (juce::Slider::TextBoxRight, false, 60, 24);
        tempo.setRange (40, 240, 1);
        tempo.setTitle ("Tempo in beats a minute");
        tempo.setChangeNotificationOnlyOnRelease (true);            // each new tempo lays every clip out again
        tempo.onValueChange = [this] { session.setTempo (tempo.getValue()); };
        for (int i = 0; i < (int) std::size (sigs); ++i) sig.addItem (juce::String (sigs[i][0]) + "/" + juce::String (sigs[i][1]), i + 1);
        sig.setTitle ("Time signature");
        sig.onChange = [this] { if (const int i = sig.getSelectedItemIndex(); i >= 0) session.setSig (sigs[i][0], sigs[i][1]); updateBeats(); };
        fillKeys (root, scale);
        snap.setTooltip ("New notes land on the nearest note of the key. Hold Option for any note.");
        for (auto* c : { &root, &scale }) c->onChange = [this] { keyChosen(); };
        snap.onClick = [this] { keyChosen(); };
        for (juce::Component* c : { (juce::Component*) &tempo, (juce::Component*) &sig, (juce::Component*) &root, (juce::Component*) &scale, (juce::Component*) &snap }) addAndMakeVisible (c);
        refresh();
        auto& c=s.monitorOut->click;
        for(auto* l:{&voiceLabel,&levelLabel,&leadLabel,&beatLabel,&hint}) addAndMakeVisible(l);
        voice.addItemList({"Tick","Wood","Soft tone","Bright stick"},1);
        voice.setSelectedId(c.sound+1,juce::dontSendNotification);
        voice.setTitle("Click sound");
        lead.addItemList({"Off","1 bar","2 bars"},1);
        lead.setSelectedId(s.countBars+1,juce::dontSendNotification);
        lead.setTitle("Count-in before recording");
        level.setRange(0,100,1); level.setValue(c.volume,juce::dontSendNotification);
        level.setTextBoxStyle(juce::Slider::TextBoxRight,false,60,24);
        level.setTextValueSuffix(" %"); level.setTitle("Click volume");
        level.setDoubleClickReturnValue(true,55);
        for(auto* b:{&enabled,&accent,&only})addAndMakeVisible(b);
        enabled.setToggleState(c.enabled,juce::dontSendNotification);
        accent.setToggleState(c.accent,juce::dontSendNotification);
        only.setToggleState(c.recordingOnly,juce::dontSendNotification);
        enabled.onClick=[this]{session.setClick(enabled.getToggleState());};
        accent.onClick=only.onClick=voice.onChange=lead.onChange=level.onValueChange=[this]{save();};
        addAndMakeVisible(voice);addAndMakeVisible(lead);addAndMakeVisible(level);
        for(int i=0;i<12;++i){
            auto& b=beats[i];addChildComponent(b);
            b.setButtonText(juce::String(i+1));b.setTitle("Click beat "+juce::String(i+1));
            b.setClickingTogglesState(true);
            b.setToggleState((c.mask&(1<<i))!=0,juce::dontSendNotification);
            b.onClick=[this]{save();};
        }
        addAndMakeVisible(all);
        all.onClick=[this]{for(auto& b:beats)b.setToggleState(true,juce::dontSendNotification);save();};
        setSize(480,400);
        updateBeats();
    }

    static void fillKeys (juce::ComboBox& root, juce::ComboBox& scale)
    {
        scale.addItem ("No key chosen", 1);
        const auto names = notation::Key::scales();
        for (int i = 1; i < names.size(); ++i) scale.addItem (names[i], i + 1);
        root.setTitle ("Home note");
        scale.setTitle ("Scale");
        root.setTooltip ("The home note of the key");
        scale.setTooltip ("Major sounds bright, minor darker. The others are common in jazz, blues and folk.");
    }
    /** Home notes are named the way the scale writes them: E flat minor, but D sharp nowhere. */
    static void showKey (juce::ComboBox& root, juce::ComboBox& scale, const notation::Key& key)
    {
        root.clear (juce::dontSendNotification);
        for (int i = 0; i < 12; ++i) root.addItem (notation::Key::rootName (i, key.scale), i + 1);
        root.setSelectedId (key.root + 1, juce::dontSendNotification);
        scale.setSelectedId (notation::Key::scales().indexOf (key.scale) + 1, juce::dontSendNotification);
        root.setEnabled (key.known());
    }
    static juce::String summary (Session& s)
    {
        const auto key = notation::Key::of (s.song.project);
        return juce::String (juce::roundToInt (60.0 / s.song.secondsPerBeat())) + " BPM   " + juce::String (s.beatsInBar()) + "/" + juce::String (s.beatUnit()) + "   " + key.name();
    }

    void refresh()
    {
        tempo.setValue (60.0 / session.song.secondsPerBeat(), juce::dontSendNotification);
        sig.setText (juce::String (session.beatsInBar()) + "/" + juce::String (session.beatUnit()), juce::dontSendNotification);
        const auto key = notation::Key::of (session.song.project);
        showKey (root, scale, key);
        snap.setToggleState (key.snap, juce::dontSendNotification);
        snap.setEnabled (key.known());
    }
    void keyChosen()
    {
        session.setKey (juce::jmax (0, root.getSelectedItemIndex()), notation::Key::scales()[juce::jmax (0, scale.getSelectedItemIndex())], snap.getToggleState());
        refresh();
    }
    void updateBeats()
    {
        for(int i=0;i<12;i++)beats[i].setVisible(i<session.beatsInBar());
    }
    void save()
    {
        int mask=~4095;
        for(int i=0;i<12;++i)if(beats[i].getToggleState())mask|=1<<i;
        session.configureClick(mask,voice.getSelectedItemIndex(),(int)level.getValue(),accent.getToggleState(),lead.getSelectedItemIndex(),only.getToggleState());
    }
    juce::Label voiceLabel{{},"Sound"},levelLabel{{},"Volume"},leadLabel{{},"Count-in"},beatLabel{{},"Beats"},hint{{},"Count-in plays every beat before recording, even with Click off."};
    juce::ComboBox voice,lead;
    juce::Slider level;
    juce::ToggleButton enabled{"Click"},accent{"Accent beat 1"},only{"Recording only"};
    juce::TextButton beats[12],all{"All"};
    void resized() override
    {
        auto r = getLocalBounds().reduced (12);
        const auto line = [&] (juce::Label& l) { auto row = r.removeFromTop (30); r.removeFromTop (8); l.setBounds (row.removeFromLeft (70)); return row; };
        tempo.setBounds (line (tempoLabel));
        sig.setBounds (line (sigLabel).removeFromLeft (90));
        auto k = line (keyLabel);
        root.setBounds (k.removeFromLeft (68)); k.removeFromLeft (6);
        scale.setBounds (k);
        snap.setBounds (r.removeFromTop (28).withTrimmedLeft (66));
        r.removeFromTop(6);
        auto toggles=r.removeFromTop(32);
        enabled.setBounds(toggles.removeFromLeft(100));accent.setBounds(toggles.removeFromLeft(160));only.setBounds(toggles);
        auto row=line(beatLabel);
        all.setBounds(row.removeFromRight(46));
        for(auto& b:beats)b.setBounds(row.removeFromLeft(28).reduced(1,0));
        voice.setBounds(line(voiceLabel));level.setBounds(line(levelLabel));lead.setBounds(line(leadLabel));
        hint.setBounds(r);
    }

    static constexpr int sigs[][2] { { 4, 4 }, { 3, 4 }, { 2, 4 }, { 5, 4 }, { 6, 4 }, { 7, 4 }, { 6, 8 }, { 3, 8 }, { 5, 8 }, { 7, 8 }, { 9, 8 }, { 12, 8 } };
    Session& session;
    juce::Label tempoLabel { {}, "Tempo" }, sigLabel { {}, "Time" }, keyLabel { {}, "Key" };
    juce::Slider tempo;
    juce::ComboBox sig, root, scale;
    juce::ToggleButton snap { "Keep new notes in the key" };
};
