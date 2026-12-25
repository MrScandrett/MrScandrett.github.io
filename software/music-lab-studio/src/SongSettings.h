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
        sig.onChange = [this] { if (const int i = sig.getSelectedItemIndex(); i >= 0) session.setSig (sigs[i][0], sigs[i][1]); };
        fillKeys (root, scale);
        snap.setTooltip ("New notes land on the nearest note of the key. Hold Option for any note.");
        for (auto* c : { &root, &scale }) c->onChange = [this] { keyChosen(); };
        snap.onClick = [this] { keyChosen(); };
        for (juce::Component* c : { (juce::Component*) &tempo, (juce::Component*) &sig, (juce::Component*) &root, (juce::Component*) &scale, (juce::Component*) &snap }) addAndMakeVisible (c);
        refresh();
        setSize (330, 176);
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
    }

    static constexpr int sigs[][2] { { 4, 4 }, { 3, 4 }, { 2, 4 }, { 5, 4 }, { 6, 4 }, { 7, 4 }, { 6, 8 }, { 3, 8 }, { 5, 8 }, { 7, 8 }, { 9, 8 }, { 12, 8 } };
    Session& session;
    juce::Label tempoLabel { {}, "Tempo" }, sigLabel { {}, "Time" }, keyLabel { {}, "Key" };
    juce::Slider tempo;
    juce::ComboBox sig, root, scale;
    juce::ToggleButton snap { "Keep new notes in the key" };
};
