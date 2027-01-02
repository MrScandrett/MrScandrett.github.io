#include "PerformanceWindow.h"
#include "VersionHistory.h"
#include "StudioUpdates.h"
#include "AutomationPanel.h"
#include "BeatRoom.h"
#include <cmath>
#include "MainView.h"
#include "MixPanel.h"
#include "SpectrumPanel.h"
#include "ReferencePanel.h"
#include "CorrectionPanel.h"
#include "EnvironmentPanel.h"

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
            item.itemID = key.getKeyCode() * 64 + (key.getModifiers().isShiftDown() ? 1 : 0) + (key.getModifiers().isAltDown() ? 2 : 0) + 1000;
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
        m.add ("Import Audio or MIDI…", [this] { chooseImport(); }, free, false, key ('i', cmd | shift));
        m.line();
        m.press (saveButton, "Save Song...", key ('s'));
        m.add ("Recover Unsaved Song...", [this] { offerRecovery (true); }, free);
        m.add ("Export loop as WAV…", [this]
        {
            const auto f = juce::File::getSpecialLocation (juce::File::userMusicDirectory)
                .getChildFile (juce::File::createLegalFileName (session.song.name()) + " Loop.wav");
            chooser = std::make_unique<juce::FileChooser> ("Export active loop", f, "*.wav");
            chooser->launchAsync (juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::warnAboutOverwriting,
                [this] (const juce::FileChooser& dialog)
                {
                    const auto dest = dialog.getResult();
                    if (dest != juce::File()) working ([&] { return session.exportLoop (dest); }, "Rendering loop", "Saved " + dest.getFileName());
                });
        }, free && session.loop().on);
        m.add ("Import MusicXML…", [this]
        {
            chooser = std::make_unique<juce::FileChooser> ("Add pitched MusicXML parts as new tracks", juce::File(), "*.musicxml;*.xml;*.mxl");
            chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectFiles,
                [this] (const juce::FileChooser& dialog)
                {
                    const auto source=dialog.getResult();
                    if (!source.existsAsFile()) return;
                    const int first=session.tracks.size();
                    working ([&]{ return session.importMusicXML(source); }, "Reading score", "Added pitched tracks from " + source.getFileName());
                    if (session.tracks.size()>first)
                    {
                        select(first);
                        chosenClip=session.tracks[first]->json["clips"][0]["id"].toString();
                        refreshButtons();
                        showScore();
                    }
                });
        }, free);
        m.add ("Export MusicXML…", [this]
        {
            const auto dest=juce::File::getSpecialLocation(juce::File::userMusicDirectory)
                .getChildFile(juce::File::createLegalFileName(session.song.name())+".musicxml");
            chooser=std::make_unique<juce::FileChooser>("Export pitched MIDI tracks as MusicXML",dest,"*.musicxml");
            chooser->launchAsync(juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::warnAboutOverwriting,
                [this](const juce::FileChooser& dialog)
                {
                    const auto file=dialog.getResult();
                    if (file!=juce::File()) working([&]{return session.exportMusicXML(file);},"Writing score","Saved pitched parts to "+file.getFileName());
                });
        }, free);
        m.add ("Export MIDI…", [this]
        {
            const auto f = juce::File::getSpecialLocation (juce::File::userMusicDirectory)
                .getChildFile (juce::File::createLegalFileName (session.song.name()) + ".mid");
            chooser = std::make_unique<juce::FileChooser> ("Export MIDI tracks", f, "*.mid");
            chooser->launchAsync (juce::FileBrowserComponent::saveMode | juce::FileBrowserComponent::warnAboutOverwriting,
                [this] (const juce::FileChooser& dialog)
                {
                    const auto dest = dialog.getResult();
                    if (dest != juce::File()) working ([&] { return session.exportMidi (dest); }, "Writing MIDI", "Saved " + dest.getFileName());
                });
        }, free);
        m.add ("Export stems by output…", [this]
        {
            chooser = std::make_unique<juce::FileChooser> ("Choose a folder for the new stems subfolder", juce::File::getSpecialLocation (juce::File::userMusicDirectory));
            chooser->launchAsync (juce::FileBrowserComponent::openMode | juce::FileBrowserComponent::canSelectDirectories,
                [this] (const juce::FileChooser& dialog)
                {
                    if (! dialog.getResult().isDirectory()) return;
                    const auto dir = dialog.getResult().getNonexistentChildFile (juce::File::createLegalFileName (session.song.name()) + " Stems", "");
                    working ([&] { return session.exportStems (dir); }, "Rendering stems", "Saved stems in " + dir.getFullPathName());
                });
        }, free);
        m.add ("Export limited WAV (-1 dBTP)…", [this] { exportSong (-1); }, free);
        m.add ("Export limited WAV (-2 dBTP)…", [this] { exportSong (-2); }, free);
        m.press (exportButton, "Export WAV...", key ('e', cmd | shift));
    }
    else if (name == "Edit")
    {
        m.press (undoButton, "Undo", key ('z'));
        m.press (redoButton, "Redo", key ('z', cmd | shift));
        m.line();
        m.type ("Cut", key ('x'), clip);
        m.type ("Copy", key ('c'), clip);
        m.type ("Paste", key ('v'), free && (rollOpen || typing || ! copied.isEmpty()));
        m.type ("Duplicate", key ('d'), clip);
        m.type ("Delete", key (juce::KeyPress::deleteKey, 0), clip, false);
        m.line();
        m.press (splitButton, "Split Clip at Playhead", key ('e'));
        m.type ("Join Clips", key ('j'), free && selection.size() > 1);
        const bool audio = clip && ! rollOpen && ! typing && session.clip (selected, chosenClip)["type"] == "audio", some = free && chosenClip.isNotEmpty();
        m.add ("Trim Start to Playhead", [this] { trimChosen (true); }, some, false, key ('['));
        m.add ("Trim End to Playhead", [this] { trimChosen (false); }, some, false, key (']'));
        m.line();
        m.add ("Fade In to Playhead", [this] { fadeChosen (true); }, audio, false, key ('[', cmd | shift));
        m.add ("Fade Out from Playhead", [this] { fadeChosen (false); }, audio, false, key (']', cmd | shift));
        m.add ("Fades...", [this] { editFades(); }, audio, false, key ('f'));
        m.add ("Crossfade into Next Clip", [this] { crossfadeChosen(); }, audio && selection.size() < 2, false, key ('f', cmd | shift));
        m.line();
        m.type (rollOpen ? "Select All Notes" : typing ? "Select All" : "Select All Clips on Track", key ('a'), free && (rollOpen || typing || (here && session.tracks[selected]->json["clips"].size() > 0)));
    }
    else if (name == "View")
    {
        MenuMaker listen { *this, {} };
        listen.add("Listening Environments", [this]{
            if(!environmentWindow)environmentWindow=std::make_unique<EnvironmentWindow>(session);
            environmentWindow->setVisible(true);environmentWindow->toFront(true);
        },true,session.monitorOut->environment.requested.enabled);
        listen.add("Monitoring Correction", [this]{
            if(!correctionWindow)correctionWindow=std::make_unique<CorrectionWindow>(session);
            correctionWindow->setVisible(true);correctionWindow->toFront(true);
        });
        listen.add("Reference Studio", [this]{
            if(!referenceWindow)referenceWindow=std::make_unique<ReferenceWindow>(session);
            static_cast<ReferenceWindow*>(referenceWindow.get())->open();
        });
        listen.add("Studio Engineer", [this]{
            if(!spectrumWindow)spectrumWindow=std::make_unique<SpectrumWindow>(session);
            static_cast<SpectrumWindow*>(spectrumWindow.get())->command(selected);
        }, !busy, false, key('k',cmd|shift));
        listen.add("Spectrum Analyzer", [this]{
            if(!spectrumWindow)spectrumWindow=std::make_unique<SpectrumWindow>(session);
            static_cast<SpectrumWindow*>(spectrumWindow.get())->open();
        });
        listen.add("Mix Meters", [this]{
            if(!mixMeters)mixMeters=std::make_unique<MixWindow>(*session.monitorOut->feed);
            static_cast<MixWindow*>(mixMeters.get())->open();
        });
        m.menu.addSubMenu("Monitoring and analysis",listen.menu);
        m.line();
        MenuMaker access { *this, {} };
        for(int scale:{100,110,125,150,175,200})
            access.add("Interface "+juce::String(scale)+"%",[this,scale]{setAccess(scale,reducedMotion);},true,interfaceScale==scale);
        access.line();
        access.add("High Contrast",[this]{
            theme::use(juce::String(theme::now().name)=="High Contrast"?"Night":"High Contrast");
            theme::remember();applyTheme();
        },true,juce::String(theme::now().name)=="High Contrast");
        access.add("Reduce Motion (jog wheel and scrolling)",[this]{setAccess(interfaceScale,!reducedMotion);},true,reducedMotion);
        access.add("Focus Workspaces (F6)",[this]{layouts[0].grabKeyboardFocus();});
        access.add("Reset Interface Size",[this]{setAccess(100,reducedMotion);},true,false,key('0',cmd|shift));
        m.menu.addSubMenu("Accessibility",access.menu);
        m.line();
        MenuMaker spaces { *this, {} };
        for (int i=0;i<5;++i) spaces.press (layouts[i],layouts[i].getButtonText(),key ('1'+i,cmd|shift),true);
        m.menu.addSubMenu("Workspaces",spaces.menu);
        m.press (rackButton, "Insert Rack", {}, true);
        m.add ("Signal Flow…", [this]{showFlow();}, !busy);
        m.press (stageButton, "Toggle Live Stage", key ('p',cmd|shift));
        m.press (foldPanel, foldPanel.getButtonText());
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
        m.add ("Automation lanes…", [this]
        {
            if (! juce::isPositiveAndBelow (selected, session.tracks.size())) return;
            AutomationPanel::open(session,selected,*this);
        }, free && here);
        m.add ("Beat Room…", [this]
        {
            int target = -1;
            for (int i = 0; i < session.tracks.size(); ++i)
                if (session.tracks[i]->isInstrument() && session.tracks[i]->json["instrument"] == "drums"
                    && (target < 0 || selected == i)) target = i;
            if (target < 0 && juce::isPositiveAndBelow (selected, session.tracks.size()) && session.tracks[selected]->isInstrument())
                target = selected;
            if (target < 0) return say ("Select a drum instrument or open the Beat starter.");
            if (session.isPlaying()) session.stop();
            select (target);
            juce::DialogWindow::LaunchOptions options;
            options.content.setOwned (new BeatRoom (session, target));
            options.dialogTitle = "Beat Room  /  " + session.tracks[target]->json["name"].toString();
            options.componentToCentreAround = this;
            options.useNativeTitleBar = true;
            options.resizable = false;
            options.launchAsync();
        }, free);
        const auto editable = free && here && session.clip (selected, chosenClip)["notes"].isArray();
        auto transform = [this] (int semitones, double scale, bool quantize)
        {
            const auto c = session.clip (selected, chosenClip);
            if (! c["notes"].isArray() || session.isRecording()) return;
            if (c.hasProperty ("score")) return say ("Edit this scored clip in Sheet Music to preserve notation.");
            auto notes = c["notes"].clone();
            const double length = session.clipLength (c);
            for (auto& n : *notes.getArray())
            {
                auto* obj = n.getDynamicObject();
                if (obj == nullptr) return;
                const int pitch = (int) n["pitch"] + semitones;
                if (pitch < 0 || pitch > 127) return say ("A note would be out of range. Clip unchanged.");
                if (semitones) obj->setProperty ("pitch", pitch);
                if (scale != 1) obj->setProperty ("velocity", juce::jlimit (0.0, 1.0, scale * SongFile::number (n, "velocity", 0.8)));
                if (quantize)
                {
                    const double old = SongFile::number (n, "start", 0);
                    const double t = std::round (old * 4) / 4;
                    if (t >= 0 && t + SongFile::number (n, "duration", 0) <= length)
                        obj->setProperty ("start", t);
                }
            }
            session.setNotes (selected, chosenClip, *notes.getArray());
        };
        m.add ("MIDI • Quantize to sixteenths", [transform] { transform (0, 1, true); }, editable);
        m.add ("MIDI • Velocity +10%", [transform] { transform (0, 1.1, false); }, editable);
        m.add ("MIDI • Velocity −10%", [transform] { transform (0, 0.9, false); }, editable);
        m.add ("MIDI • Octave up", [transform] { transform (12, 1, false); }, editable);
        m.add ("MIDI • Octave down", [transform] { transform (-12, 1, false); }, editable);
        m.line();
        m.press (addInstrument, "Add Instrument Track", key ('s', cmd | juce::ModifierKeys::altModifier));
        m.press (addAudio, "Add Audio Track", key ('a', cmd | juce::ModifierKeys::altModifier));
        m.press (addBusButton, "Add Bus");
        m.press (settingsButton, "Session Settings and Metronome...", key (',',cmd|shift));
        m.line();
        const auto json = here ? session.tracks[selected]->json : juce::var();
        const int row = selected;
        m.add ("Choose a Sound...", [this, row] { if (row < session.tracks.size()) choosePlugin (row, false, mixerButton); }, free && here && session.tracks[row]->isInstrument());
        m.add ("Add an Effect...", [this, row] { if (row < session.tracks.size()) choosePlugin (row, true, mixerButton); }, free && here);
        m.add ("Live Choir...", [this, row] { if (row < session.tracks.size()) showChoir (row); }, free && here);
        m.add ("VU Meters", [this, row] { showVu (row); }, here || selected == Session::masterIndex);
        m.add ("Insert Rack...", [this] { showRack (selected); }, session.has (selected));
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
        m.add ("Duplicate Track", [this, row] { duplicateTrack (row); }, free && here, false, key ('d', cmd | shift));
        m.add ("Move Track Up", [this, row] { moveTrack (row, row - 1); }, free && here && row > 0, false, key (juce::KeyPress::upKey, cmd | juce::ModifierKeys::altModifier));
        m.add ("Move Track Down", [this, row] { moveTrack (row, row + 1); }, free && here && row < session.tracks.size() - 1, false, key (juce::KeyPress::downKey, cmd | juce::ModifierKeys::altModifier));
        m.add ("Delete Track", [this, row] { session.removeTrack (row); say ("Track deleted. Undo brings it back."); }, free && here);
    }
    else if (name == "Transport")
    {
        // Space, Return and R work without Command, so they are written out rather than given to macOS.
        m.press (playButton, session.isPlaying() ? "Stop (Space)" : "Play (Space)");
        m.press (startButton, "Back to the Start (Return)");
        m.add ("Go to the End (Option-Return)", [this] { goTo (session.song.lengthSeconds()); }, free);
        m.press (recordButton, session.isRecording() ? "Stop Recording (R)" : "Record (R)");
        m.line();
        const bool marked = free && session.song.project["markers"].size() > 0;
        m.add ("Add a Marker (M)", [this] { dropMarker(); }, free);
        m.add ("Next Marker (Option-Right)", [this] { goToMarker (1); }, marked);
        m.add ("Previous Marker (Option-Left)", [this] { goToMarker (-1); }, marked);
        m.line();
        m.press (loopButton, "Loop", key ('l'), true);
        m.press (clickButton, "Metronome", {}, true);
        m.add ("Audio Performance...", [this]
        {
            if (! performance)
                performance = std::make_unique<PerformanceWindow> ([this] { return session.performanceSummary (selected); });
            performance->setVisible (true);
            performance->toFront (true);
        });
        const bool stopped = free && ! session.isPlaying() && ! session.isExporting();
        MenuMaker playback { *this, {} };
        for (auto mode : { PlaybackQuality::fixed, PlaybackQuality::adaptive, PlaybackQuality::tracking })
        {
            const auto label = mode == PlaybackQuality::fixed ? "Fixed - match export" :
                               mode == PlaybackQuality::adaptive ? "Adaptive - adjust between takes" : "Tracking - limit to 2x";
            playback.add (label, [this, mode] { if (! busy) session.setPlaybackMode (mode); }, stopped, session.playbackMode() == mode);
        }
        m.menu.addSubMenu ("Playback quality", playback.menu);
        MenuMaker quality { *this, {} };
        for (int n : { 1, 2, 4, 8 })
        {
            const juce::String label = n == 1 ? "Legacy" : n == 2 ? "2x  Low CPU" : n == 4 ? "4x  Balanced" : "8x  High quality";
            quality.add (label, [this, n]
            {
                if (! busy) session.setOversampling (n);
                refreshButtons();
            }, ! busy && ! session.isPlaying() && ! session.isRecording(), session.oversampling() == n);
        }
        if (here)
        {
            const auto& t = session.at (selected);
            const auto trackID = t.json["id"].toString();
            bool first = true;
            for (const auto& insert : t.inserts)
            {
                const auto id = insert.id;
                if (! InsertUnit::usesDrive (id)) continue;
                if (first) { quality.line(); quality.menu.addSectionHeader ("Pin on " + t.json["name"].toString()); first = false; }
                const int current = Session::pinnedQuality (t.json, id);
                MenuMaker pins { *this, {} };
                for (int n : { 0, 1, 2, 4, 8 })
                {
                    const juce::String label = n == 0 ? "Follow song and playback mode" : n == 1 ? "Legacy" : juce::String (n) + "x";
                    pins.add (label, [this, id, trackID, n]
                    {
                        if (! busy) session.setInsertQuality (session.trackWith (trackID), id, n);
                    }, stopped, current == n);
                }
                quality.menu.addSubMenu (InsertUnit::nameOf (id), pins.menu);
            }
        }
        m.menu.addSubMenu ("Insert oversampling", quality.menu);
        m.line();
        const bool ready = ! busy && ! session.isRecording();
        for (int bars : { 0, 1, 2 })
            m.add (bars == 0 ? "No Count-in" : bars == 1 ? "Count In One Bar" : "Count In Two Bars",
                   [this, bars] { const auto& c=session.monitorOut->click; session.configureClick(c.mask,c.sound,c.volume,c.accent,bars,c.recordingOnly); menusOld = true; }, ready, session.countBars == bars);
        m.add ("Punch In and Out at Loop", [this]
        {
            session.punchLoop = ! session.punchLoop;
            menusOld = true;
            say (session.punchLoop ? "Drag across the section, turn on Loop, then press R for one pass." : "Punch recording off.");
        }, ready, session.punchLoop);
        m.press (hearButton, "Hear Armed Audio Inputs...", key ('u',cmd|shift), true);
        m.add ("Monitor While Recording (Headphones Only)", [this]
        {
            session.monitorTake = ! session.monitorTake;
            menusOld = true;
            say (session.monitorTake ? "Use headphones. Turn off interface direct monitoring to avoid hearing yourself twice." : "Input monitoring off.");
        }, ready, session.monitorTake);
    }
    else if (name == "Window")
    {
        m.add ("Minimize", [this] { if (auto* w = dynamic_cast<juce::ResizableWindow*> (getTopLevelComponent())) w->setMinimised (true); }, true, false, key ('m'));
    }
    else if (name == "Help")
    {
        m.add (studioTitle(), [] {}, false);
        m.add (studioInfo (2), [] {}, false);
        m.add ("Update and Restart", [] { studioInstallUpdate(); }, ! busy && ! session.isRecording());
        m.line();
        m.add ("Version History...", [this] { VersionHistory::show (this); });
        m.add ("Keyboard Shortcuts", [this] { showShortcuts(); });
        m.add ("Music Lab on the Web", [] { juce::URL ("https://mrscandrett.github.io/music-lab.html").launchInDefaultBrowser(); });
    }
    return m.menu;
}

/** For the menu with the app's own name, above Hide and Quit. */
juce::PopupMenu MainView::appMenu()
{
    MenuMaker m { *this, {} };
    m.add ("About " + studioTitle(), [this]
    {
        juce::AlertWindow::showOkCancelBox (juce::MessageBoxIconType::InfoIcon, "Music Lab Studio " + juce::JUCEApplication::getInstance()->getApplicationVersion(),
            "Build " + studioInfo (1) + "\n" + studioInfo (2) + "\n\nThe desktop companion to Music Lab. Songs open in both.\n\nFree software under the AGPL. Built with JUCE and Tracktion Engine.", "Version History", "Close", this,
            juce::ModalCallbackFunction::create ([safe = juce::Component::SafePointer<MainView> (this)] (int answer)
            {
                if (answer == 1 && safe) VersionHistory::show (safe.getComponent());
            }));
    });
    m.add ("Check for Updates...", [] { classroomUpdaterCheck(); });
    m.add ("Update and Restart", [this]
    {
        if (busy || session.isRecording()) { say ("Finish recording or exporting before updating."); return; }
        studioInstallUpdate();
    });
    m.line();
    m.add ("Audio Settings...", [this] { if (audioButton.isEnabled()) audioButton.triggerClick(); }, true, false, juce::KeyPress (',', cmd, 0));
    m.add ("MIDI Keyboards...", [this] { midiButton.triggerClick(); });
    return m.menu;
}

void MainView::showShortcuts()
{
    juce::AlertWindow::showMessageBoxAsync (juce::MessageBoxIconType::InfoIcon, "Keyboard shortcuts",
        "Space: play or stop\nReturn: back to the start, with Option to the end\nR: record\nM: add a marker\nOption-Left and Right: previous and next marker\nLeft and Right: move the playhead, by a bar with Shift\nCommand-L: loop\n\n"
        "Command-E: split a clip\nCommand-J: join the chosen clips\nCommand-[ and ]: trim the start or end to the playhead\nShift-Command-[ and ]: fade in to the playhead, or out from it\nCommand-F: fades on every chosen clip, with Shift to crossfade\nCommand-A: choose every clip on the track\nShift-Command-D: duplicate the track\nOption-Command-Up and Down: move the track\nOption-Command-A and S: new audio or instrument track\nShift-Command-I: import\nCommand-D: duplicate\nCommand-X, C, V: cut, copy, paste\nDelete: delete\nCommand-Z: undo, with Shift to redo\n\n"
        "Command-plus and minus: zoom\nShift-Command-C: console\nShift-Command-N: sheet music\nCommand-N, O, S: new, open, save\n\n"
        "On an instrument track, A to L play notes like a piano, and Z and X change octave.\n"
        "In the piano roll, arrows move the chosen notes, and Command-A chooses all.", "OK", this);
}
