#include "MainView.h"

/** The menus at the top of the Mac's screen. Every item does what a button or a key already does, and is grey when that is.
    macOS shows a shortcut only for a command it knows, so `commands` is just the list of those keys; the item's own action runs. */
static constexpr int cmd = juce::ModifierKeys::commandModifier, shift = juce::ModifierKeys::shiftModifier;

struct MainView::MenuMaker
{
    MainView& v;
    juce::PopupMenu menu;

    void add (const juce::String& words, std::function<void()> action, bool enabled = true, bool ticked = false, juce::KeyPress key = {})
    {
        juce::PopupMenu::Item item (words);
        item.itemID = 1;
        item.isEnabled = enabled;
        item.isTicked = ticked;
        if (key.isValid())
        {
            item.itemID = key.getKeyCode() * 64 + (key.getModifiers().isShiftDown() ? 1 : 0) + 1000;
            if (v.commands.getCommandForID (item.itemID) == nullptr)
            {
                juce::ApplicationCommandInfo info (item.itemID);
                info.setInfo (words, words, "Menus", 0);
                info.defaultKeypresses.add (key);
                v.commands.registerCommand (info);
            }
            item.commandManager = &v.commands;
        }
        // A dialog that is waiting for an answer comes first.
        item.action = [safe = juce::Component::SafePointer<MainView> (&v), action] { if (safe != nullptr && juce::Component::getCurrentlyModalComponent() == nullptr) action(); };
        menu.addItem (item);
    }
    void press (juce::Button& b, const juce::String& words, juce::KeyPress key = {}, bool ticks = false)
    {
        add (words, [&b] { if (b.isEnabled()) b.triggerClick(); }, b.isEnabled(), ticks && b.getToggleState(), key);
    }
    /** What the key does where you are: in a name being typed, in the piano roll, or on the timeline. */
    void type (const juce::String& words, juce::KeyPress key, bool enabled, bool show = true)
    {
        add (words, [&view = v, key]
        {
            auto* editor = dynamic_cast<juce::TextEditor*> (juce::Component::getCurrentlyFocusedComponent());
            if (editor == nullptr || ! editor->keyPressed (key)) view.keyPressed (key);
        }, enabled, false, show ? key : juce::KeyPress());
    }
    void line()    { menu.addSeparator(); }
};

juce::StringArray MainView::getMenuBarNames()    { return { "File", "Edit", "View", "Track", "Transport", "Window", "Help" }; }

juce::PopupMenu MainView::getMenuForIndex (int, const juce::String& name)
{
    MenuMaker m { *this, {} };
    const auto key = [] (int code, int mods = cmd) { return juce::KeyPress (code, mods, 0); };
    const bool free = ! busy && ! session.isRecording(), here = juce::isPositiveAndBelow (selected, session.tracks.size());
    const bool typing = dynamic_cast<juce::TextEditor*> (juce::Component::getCurrentlyFocusedComponent()) != nullptr;
    const bool clip = free && (rollOpen || typing || chosenClip.isNotEmpty());

    if (name == "File")
    {
        m.press (newButton, "New Song...", key ('n'));
        m.press (openButton, "Open Song...", key ('o'));
        m.line();
        m.press (saveButton, "Save Song...", key ('s'));
        m.add ("Recover Unsaved Song...", [this] { offerRecovery (true); }, free);
        m.press (exportButton, "Export WAV...", key ('e', cmd | shift));
    }
    else if (name == "Edit")
    {
        m.press (undoButton, "Undo", key ('z'));
        m.press (redoButton, "Redo", key ('z', cmd | shift));
        m.line();
        m.type ("Cut", key ('x'), clip);
        m.type ("Copy", key ('c'), clip);
        m.type ("Paste", key ('v'), free && (rollOpen || typing || copied.isObject()));
        m.type ("Duplicate", key ('d'), clip);
        m.type ("Delete", key (juce::KeyPress::deleteKey, 0), clip, false);
        m.line();
        m.press (splitButton, "Split Clip at Playhead", key ('e'));
        m.type ("Select All Notes", key ('a'), free && (rollOpen || typing));
    }
    else if (name == "View")
    {
        m.press (mixerButton, "Mixer", {}, true);
        m.press (consoleButton, "Console", key ('c', cmd | shift), true);
        m.press (notesButton, "Notes", {}, true);
        m.press (scoreButton, "Sheet Music", key ('n', cmd | shift), true);
        m.line();
        m.press (zoomIn, "Zoom In", key ('='));
        m.press (zoomOut, "Zoom Out", key ('-'));
        m.press (zoomFit, "Show Whole Song");
        m.line();
        MenuMaker colours { *this, {} };
        for (int i = 0; i < theme::all().size(); ++i)
            colours.add (theme::all().getReference (i).name, [this, i] { themeBox.setSelectedId (i + 1, juce::sendNotificationSync); }, true, juce::String (theme::now().name) == theme::all().getReference (i).name);
        m.menu.addSubMenu ("Colors", colours.menu);
    }
    else if (name == "Track")
    {
        m.press (addInstrument, "Add Instrument Track");
        m.press (addAudio, "Add Audio Track");
        m.press (addBusButton, "Add Bus");
        m.press (settingsButton, "Tempo, Time and Key...");
        m.line();
        const auto json = here ? session.tracks[selected]->json : juce::var();
        const int row = selected;
        m.add ("Choose a Sound...", [this, row] { if (row < session.tracks.size()) choosePlugin (row, false, mixerButton); }, free && here && session.tracks[row]->isInstrument());
        m.add ("Add an Effect...", [this, row] { if (row < session.tracks.size()) choosePlugin (row, true, mixerButton); }, free && here);
        m.add ("Live Choir...", [this, row] { if (row < session.tracks.size()) showChoir (row); }, free && here);
        m.add ("Add an Effect to the Master...", [this] { select (Session::masterIndex); choosePlugin (Session::masterIndex, true, mixerButton); }, free);
        m.line();
        m.add ("Arm for Recording", [this, row] { session.setArmed (row, ! session.tracks[row]->isArmed()); }, free && here, json["armed"]);
        m.add ("Mute", [this, row, on = (bool) json["mute"]] { session.setMute (row, ! on); }, free && here, json["mute"]);
        m.add ("Solo", [this, row, on = (bool) json["solo"]] { session.setSolo (row, ! on); }, free && here, json["solo"]);
        m.line();
        if (free && here) m.menu.addSubMenu ("Output", outputMenu (row));
        m.add ("Print to a New Track", [this, row] { printChannel (row); }, free && here);
        m.add ("Print the Mix to a New Track", [this] { printChannel (Session::masterIndex); }, free);
        m.line();
        m.add ("Rename...", [this, row] { renameTrack (row); }, free && here);
        m.add ("Delete Track", [this, row] { session.removeTrack (row); say ("Track deleted. Undo brings it back."); }, free && here);
    }
    else if (name == "Transport")
    {
        // Space, Return and R work without Command, so they are written out rather than given to macOS.
        m.press (playButton, session.isPlaying() ? "Stop (Space)" : "Play (Space)");
        m.press (startButton, "Back to the Start (Return)");
        m.press (recordButton, session.isRecording() ? "Stop Recording (R)" : "Record (R)");
        m.line();
        m.press (loopButton, "Loop", key ('l'), true);
        m.press (clickButton, "Metronome", {}, true);
    }
    else if (name == "Window")
    {
        m.add ("Minimize", [this] { if (auto* w = dynamic_cast<juce::ResizableWindow*> (getTopLevelComponent())) w->setMinimised (true); }, true, false, key ('m'));
    }
    else if (name == "Help")
    {
        m.add ("Keyboard Shortcuts", [this] { showShortcuts(); });
        m.add ("Music Lab on the Web", [] { juce::URL ("https://mrscandrett.github.io/music-lab.html").launchInDefaultBrowser(); });
    }
    return m.menu;
}

/** For the menu with the app's own name, above Hide and Quit. */
juce::PopupMenu MainView::appMenu()
{
    MenuMaker m { *this, {} };
    m.add ("About Music Lab Studio", [this]
    {
        juce::AlertWindow::showMessageBoxAsync (juce::MessageBoxIconType::InfoIcon, "Music Lab Studio " + juce::JUCEApplication::getInstance()->getApplicationVersion(),
            "The desktop companion to Music Lab. Songs open in both.\n\nFree software under the AGPL. Built with JUCE and Tracktion Engine.", "OK", this);
    });
    m.add ("Check for Updates...", [] { classroomUpdaterCheck(); });
    m.line();
    m.add ("Audio Settings...", [this] { if (audioButton.isEnabled()) audioButton.triggerClick(); }, true, false, juce::KeyPress (',', cmd, 0));
    m.add ("MIDI Keyboards...", [this] { midiButton.triggerClick(); });
    return m.menu;
}

void MainView::showShortcuts()
{
    juce::AlertWindow::showMessageBoxAsync (juce::MessageBoxIconType::InfoIcon, "Keyboard shortcuts",
        "Space: play or stop\nReturn: back to the start\nR: record\nLeft and Right: move the playhead, by a bar with Shift\nCommand-L: loop\n\n"
        "Command-E: split a clip\nCommand-D: duplicate\nCommand-X, C, V: cut, copy, paste\nDelete: delete\nCommand-Z: undo, with Shift to redo\n\n"
        "Command-plus and minus: zoom\nShift-Command-C: console\nShift-Command-N: sheet music\nCommand-N, O, S: new, open, save\n\n"
        "On an instrument track, A to L play notes like a piano, and Z and X change octave.\n"
        "In the piano roll, arrows move the chosen notes, and Command-A chooses all.", "OK", this);
}
