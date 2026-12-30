#pragma once
#include "Session.h"
#include "Theme.h"
#include "Icons.h"

/** The little light beside a plugin: green for a healthy level going in, amber for hot, red and staying lit once it went over. Click it for the VU meters. */
struct LevelLight : juce::Component, juce::SettableTooltipClient
{
    LevelLight()    { setMouseCursor (juce::MouseCursor::PointingHandCursor); setWantsKeyboardFocus (false); }
    void show (const Probe*);
    void paint (juce::Graphics&) override;
    void mouseUp (const juce::MouseEvent& e) override    { if (onOpen && getLocalBounds().contains (e.getPosition())) onOpen(); }
    std::function<void()> onOpen;
    Probe::Heat heat = Probe::Heat::silent;
};

/** A button whose right click opens the VU meters. It works while the button itself is off, as it is during a take. */
struct VuButton : juce::TextButton
{
    using juce::TextButton::TextButton;
    void mouseDown (const juce::MouseEvent& e) override    { if (e.mods.isPopupMenu() && onVu) onVu(); else juce::TextButton::mouseDown (e); }
    std::function<void()> onVu;
};

/** How hard every step of one channel is being hit: two needles and exact numbers for the chosen step, and a line for each of the others. */
class VuView : public juce::Component
{
public:
    explicit VuView (Session&);
    ~VuView() override;

    /** An empty id chooses the first plugin. */
    void open (int track, const juce::String& id);
    /** After any change to the song; false when the channel is gone. */
    bool follow();
    void tick();
    juce::String chosen() const                  { return stage; }

    std::function<void (int track, const juce::String& id)> onMenu;
    std::function<bool (const juce::KeyPress&)> onKey;

    void paint (juce::Graphics&) override;
    void resized() override;
    bool keyPressed (const juce::KeyPress& k) override    { return onKey && onKey (k); }

private:
    struct Line;
    Session& session;
    juce::String channel, stage;            // ids, so undo and deleting other tracks can't mix channels up
    juce::Array<Session::Stage> stages;
    juce::OwnedArray<Line> lines;
    juce::Viewport view;
    juce::Component holder;
    juce::TextButton clear { "Clear" }, more { "Plugin menu" };
    juce::ComboBox reference;
    deskMeter::Needle motion[2];
    double lastTick=0;
    float needle[2] { -100, -100 };
    Tips tips { this };

    const Session::Stage* now() const;
    float zero() const;                     // dBFS at 0 VU
    void drawNeedle (juce::Graphics&, juce::Rectangle<float>, float vu, const char* side, bool lit) const;
    juce::Rectangle<int> dials() const;
    juce::Rectangle<int> numbers() const;
};

struct VuWindow : juce::DocumentWindow
{
    VuWindow (Session&, juce::Component& near);
    void closeButtonPressed() override    { if (onClose) onClose(); }
    std::function<void()> onClose;
    VuView view;
};
