#pragma once
#include "Session.h"
#include "Theme.h"

/** The selected track's signal path, left to right: its sound, then each effect, with controls and live audio in every one. */
class DeviceView : public juce::Component
{
public:
    explicit DeviceView (Session&);
    ~DeviceView() override;

    void show (int trackIndex);             // also after any change to the song
    void tick();                            // 30 times a second
    void reveal (const juce::String& id);

    std::function<void (int track, bool asEffect, juce::Component& near)> onChoose;
    std::function<int (juce::Point<int> screen)> trackAt;           // the track under a dropped device, or -1
    std::function<void (const juce::String&)> say;
    std::function<void()> onTouch;
    std::function<void (int track, const juce::String& id)> onVu;       // a right click on a device, or its light
    void showMenu (const juce::String& id);
    std::function<void (const juce::String& id)> onRack;            // shows one of the app's own units

    void paint (juce::Graphics&) override;
    void resized() override;

private:
    struct Dial;
    struct Card;
    struct Holder : juce::Component { void paintOverChildren (juce::Graphics&) override; int mark = -1; };

    Session& session;
    int track = -1;
    bool locked = false;
    juce::Viewport view;
    Holder holder;
    juce::OwnedArray<Card> cards;
    juce::TextButton add { "+ Effect" };
    std::set<juce::String> folded, spectra;     // by device id, while the app is open

    void layOut();
    int placeFor (const Card&, int x) const;    // among the effects
    void drop (const juce::String& id, juce::Point<int> screen, bool copy);
};
