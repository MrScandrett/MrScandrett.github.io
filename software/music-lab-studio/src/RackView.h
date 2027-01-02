#pragma once
#include "Session.h"
#include "Icons.h"
#include "Theme.h"

/** A channel's inserts as a chain of cards on one signal line: its sound, its strip, then every effect from top to bottom, the app's own units and
    VST3s alike. A VST3 shows its own live screen. Another way to see what the Devices row shows, so both always agree.

    Plugins draw their screens with macOS views, which nothing in the window can cover or cut off. So the rack fills the window's
    whole height from its left edge, and everything else is in the column on the right. */
class RackView : public juce::Component, private juce::Timer
{
public:
    RackView (Session&, int trackIndex);
    ~RackView() override;

    void open (int trackIndex);
    int trackIndex() const                      { return track; }
    void follow()                               { stale = true; }       // after any change to the song; the next tick reads it
    void reveal (const juce::String& id)        { wanted = id; stale = true; }
    /** Reads the song now rather than at the next tick. */
    void sync();

    std::function<void (int track)> onSelect, onChoir;
    std::function<void (int track, bool asEffect, juce::Component& near)> onChoose;
    std::function<void()> onChange;
    std::function<bool (const juce::KeyPress&)> onKey;
    std::function<void (int width)> onWiden;                            // the window, by this much

    // For the self-test
    juce::StringArray units() const;                                    // ids, top to bottom
    juce::AudioProcessorEditor* screenOf (const juce::String& id) const;
    void drop (const juce::String& id, juce::Point<int> screen, bool copy);
    juce::Rectangle<int> boundsOf (const juce::String& id) const;       // on the screen

    void paint (juce::Graphics&) override;
    void resized() override;
    bool keyPressed (const juce::KeyPress& k) override                  { return onKey && onKey (k); }

    static constexpr int rail = 48, edge = 12, pad = 12, side = 214;

private:
    struct Look : StudioLook
    {
        Look();
        void drawButtonBackground (juce::Graphics&, juce::Button&, const juce::Colour&, bool over, bool down) override;
        void drawComboBox (juce::Graphics&, int w, int h, bool down, int, int, int, int, juce::ComboBox&) override;
        void drawRotarySlider (juce::Graphics&, int x, int y, int w, int h, float pos, float, float, juce::Slider&) override;
    };
    struct Glyph;
    struct Unit;
    struct StripFace;
    struct RackMenu;
    struct TapeFace;
    struct ConsoleFace;
    struct FetFace;
    struct TubeFace;
    struct KaleidoFace;
    struct ChoirFace;
    struct SoundFace;
    struct PluginFace;
    struct ChannelRow;
    struct Bay : juce::Component { void paint (juce::Graphics&) override; void paintOverChildren (juce::Graphics&) override; struct Stop { int y, number; bool on; }; std::vector<Stop> stops; juce::Colour colour; int mark = -1; };

    void timerCallback() override;
    void layOut();
    void recolour();
    void touched();                             // a control in the rack changed the song
    void say (const juce::String&);
    int placeFor (const Unit&, int y) const;    // among the effects
    juce::String signature (const juce::String& id) const;
    void letGo (te::Plugin*);
    StripFace* stripFace() const;               // the pedalboard and amp panels work through it

    Session& session;
    Look look;
    int track = -1;
    const Theme* painted = nullptr;
    bool stale = true, locked = false;
    juce::String wanted;                        // the unit to scroll to
    juce::Viewport view, channelView;
    Bay bay;
    juce::OwnedArray<Unit> all;
    juce::Component channelHolder;
    juce::OwnedArray<ChannelRow> channels;
    juce::OwnedArray<juce::TextButton> adds;    // InsertUnit::types, then a VST3
    juce::Label title, status;
    juce::ComboBox category;
    std::set<juce::String> folded;              // by track and device id, while the window is open
    Tips tips { this };
};

struct RackWindow : juce::DocumentWindow
{
    RackWindow (Session& s, int track, juce::Component& near) : DocumentWindow ("Insert Rack", juce::Colour (0xff17181b), closeButton), view (s, track)
    {
        auto* display = juce::Desktop::getInstance().getDisplays().getDisplayForRect(near.getScreenBounds());
        auto area = display ? display->userArea : juce::Rectangle<int>(1280,880);
        view.setSize (juce::jlimit(860,1240,area.getWidth()-48),juce::jlimit(480,800,area.getHeight()-80));
        setUsingNativeTitleBar (true);
        setContentNonOwned (&view, true);
        setResizable (true, false);
        setResizeLimits (860, 480, 3000, 2000);
        centreAroundComponent (&near, getWidth(), getHeight());
        view.onWiden = [this] (int by)
        {
            const auto screen = juce::Desktop::getInstance().getDisplays().getDisplayForRect (getScreenBounds())->userArea;
            setBounds (getBounds().withWidth (juce::jmin (screen.getWidth(), getWidth() + by)).constrainedWithin (screen));
        };
        setVisible (near.isShowing());
        view.grabKeyboardFocus();
    }
    void closeButtonPressed() override    { if (onClose) onClose(); }
    std::function<void()> onClose;
    RackView view;
};
