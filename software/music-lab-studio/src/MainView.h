#pragma once
#include "Session.h"
#include "JogWheel.h"
#include "PianoRoll.h"
#include "DeviceView.h"
#include "Icons.h"
#include "ScoreView.h"
#include "ChoirView.h"
#include "VuView.h"
#include "RackView.h"

extern "C" { void classroomUpdaterStart(); void classroomUpdaterCheck(); }      // ../shared/AppUpdater.swift

/** The whole window: file buttons, transport, input picker, and one row per track. */
class MainView : public juce::Component, public juce::FileDragAndDropTarget, public juce::MenuBarModel, private juce::Timer, private juce::ChangeListener, private juce::ScrollBar::Listener
{
public:
    int interfaceScale=100;
    bool reducedMotion=false;
    std::function<void()> onScale;
    void restoreAccess();
    void setAccess(int scale,bool reduced,bool persist=true);
    void paintOverChildren(juce::Graphics&) override;
    explicit MainView (Session&);
    bool isInterestedInFileDrag (const juce::StringArray&) override;
    void filesDropped (const juce::StringArray&, int, int) override;
    void importFiles (const juce::StringArray&, double);
    void editAudio();
    void editMarker (double, juce::String);
    ~MainView() override;

    void paint (juce::Graphics&) override;
    void resized() override;
    bool keyPressed (const juce::KeyPress&) override;
    bool keyStateChanged (bool) override;
    void mouseDown (const juce::MouseEvent&) override;
    void mouseDrag (const juce::MouseEvent&) override;
    void mouseUp (const juce::MouseEvent&) override;
    void mouseMove (const juce::MouseEvent&) override;

    void openFile (const juce::File&);
    /** Asks about unsaved work first, then runs the action. */
    void whenSafe (std::function<void()>);
    void select (int row);
    void applyTheme();
    /** Offers the newest song that was never saved because the app stopped. Quiet when there is none, unless asked for. */
    void offerRecovery (bool askedFor = false);

    // The menus at the top of the screen (MenuBar.cpp)
    juce::StringArray getMenuBarNames() override;
    juce::PopupMenu getMenuForIndex (int, const juce::String& name) override;
    void menuItemSelected (int, int) override {}        // each item carries its own action
    juce::PopupMenu appMenu();

private:
    friend struct LiveStage;
    std::unique_ptr<struct LiveStage> liveStage;
    juce::TextButton stageButton{"Live stage"};
    void toggleStage();
    struct Scale;
    struct Controls;
    struct Switches;
    struct Row;
    struct Strip;
    struct MenuMaker;
    Session& session;
    struct Surface;
    std::unique_ptr<Surface> surface;
    void tickSurface();
    juce::ApplicationCommandManager commands;       // only so macOS can show the menus' shortcuts
    juce::TextButton newButton { "New song" }, openButton { "Open song" }, saveButton { "Save song" }, exportButton { "Export WAV" }, audioButton { "Audio settings" };
    juce::TextButton midiButton { "MIDI" }, undoButton { "Undo" }, redoButton { "Redo" };
    juce::TextButton mixerButton { "Mixer" }, consoleButton { "Console" }, rackButton { "Rack" }, notesButton { "Notes" }, scoreButton { "Sheet music" }, settingsButton, splitButton { "Split" }, copyButton { "Duplicate" }, deleteButton { "Delete" };
    juce::TextButton zoomOut { "-" }, zoomIn { "+" }, zoomFit { "Fit" };
    juce::TextButton startButton { "To start" }, playButton { "Play" }, recordButton { "Record" }, clickButton { "Click" }, loopButton { "Loop" };
    juce::TextButton addInstrument { "+ Instrument" }, addAudio { "+ Audio" }, addBusButton { "+ Bus" }, addChannel { "+ Channel" };
    juce::Label time, message, inputLabel { {}, "Record from" };
    juce::ComboBox inputBox, themeBox, snapBox;
    juce::Viewport view;
    juce::Component rowsHolder;
    juce::OwnedArray<Row> rows;
    struct ConsoleDeck;
    std::unique_ptr<ConsoleDeck> deck;
    juce::Viewport mixerView;
    juce::Component stripsHolder;
    juce::OwnedArray<Strip> strips;
    std::unique_ptr<Strip> master;
    DeviceView devices { session };     // between the channels and the master
    juce::ScrollBar across { false };
    std::map<juce::String, std::unique_ptr<te::SmartThumbnail>> waveforms;
    double zoom = 1, viewStart = 0;     // 1 shows the whole song; seconds at the left edge
    int laneWidth = 1;
    JogWheel jog;
    PlayClock clock;
    Playhead head { session };
    bool following = true;              // false after the reader scrolls away from the playhead
    double drawnAt = -1, drawnScale = 0;
    std::unique_ptr<juce::VBlankAttachment> frames;
    juce::TextButton hearButton { "Hear armed" };
    juce::TextButton layouts[5], foldPanel { "Hide panel" }, resetPanel { "Reset" };
    juce::Slider panelSize;
    int workspace = 0;
    int sizes[5] { 360, 380, 356, 400, 440 };
    void applyLayout (int);
    void saveSizes();
    bool mixerOpen = true, onRuler = false;
    bool consoleOpen = false;           // the channels take the whole window, and the timeline waits
    std::unique_ptr<ScoreWindow> score;
    std::unique_ptr<ChoirWindow> choir;
    std::unique_ptr<VuWindow> vu;
    std::unique_ptr<RackWindow> rack;
    std::unique_ptr<juce::DocumentWindow> flowWindow;
    std::unique_ptr<juce::DocumentWindow> environmentWindow;
    std::unique_ptr<juce::DocumentWindow> correctionWindow;
    std::unique_ptr<juce::DocumentWindow> referenceWindow;
    std::unique_ptr<juce::DocumentWindow> spectrumWindow;
    std::unique_ptr<juce::DocumentWindow> mixMeters;
    std::unique_ptr<juce::DocumentWindow> performance;
    PianoRoll roll { session };
    std::unique_ptr<juce::DocumentWindow> rollWindow;
    void dockRoll();
    void floatRoll (bool fullScreen);
    bool rollOpen = false;              // in the mixer's place

    juce::StringArray selection;
    juce::String chosenClip;            // on the selected track
    juce::Array<juce::var> copied;      // clips, all of one kind
    juce::String selectedId;            // the chosen track, wherever it moves to
    int dropSlot = -1;                  // where a dragged track would land: before this row
    struct Drag { juce::String id; int track = -1, toTrack = -1, edge = 0; double start = 0, length = 0, wasStart = 0, wasLength = 0; juce::Range<double> limits; bool moved = false; };
    Drag drag;
    /** Time chosen by dragging across an empty part of a track, in beats. */
    struct Range { int track = -1; double from = 0, to = 0; double start() const { return juce::jmin (from, to); } double end() const { return juce::jmax (from, to); } bool on() const { return track >= 0 && end() - start() > 0.01; } };
    Range range;
    int loopEdge = 0;                   // -1 or 1 while an end of the loop is dragged along the ruler
    juce::Array<Session::Input> inputs;
    std::unique_ptr<juce::FileChooser> chooser;
    Tips tooltips { this };
    juce::Rectangle<int> meterArea;
    float level = -100.0f;
    int selected = -1;
    bool busy = false, abletonReady = false;
    int octave = 0;
    std::map<int, int> keysDown;        // computer key -> note it started
    juce::Rectangle<int> rulerArea, displayArea, midiLight;
    juce::Component::SafePointer<juce::DialogWindow> midiWindow;

    void rebuild();
    void refreshInputs();
    void refreshButtons();
    void say (const juce::String&);
    void save (std::function<void()> then = {});
    void exportSong (int ceiling = 0);
    void showAudioSettings();
    void showKeyboards();
    void toggleRecord();
    void choosePlugin (int row, bool asEffect, juce::Component& near, juce::String filter = {});
    void presetMenu (juce::PopupMenu&, int row, juce::String filter = {});
    void showInserts (int row, juce::Component& near);
    juce::PopupMenu slotMenu (int row, const juce::String& id);
    void showClipMenu();
    /** For any empty part of the timeline. -1 for the ruler. */
    void showTimelineMenu (int row, double beat);
    void newNotesClip (int row, double start, double length);
    void toggleLoop();
    void showNotes (bool);
    void showConsole (bool);
    void showScore();
    void showChoir (int row);
    /** How hard each step of a channel is hit. An empty id chooses its first plugin. */
    void showVu (int row, const juce::String& id = {});
    void showFlow();
    void showRack (int row, const juce::String& id = {});
    void showSettings();
    /** Where a channel goes, and printing it. */
    juce::PopupMenu outputMenu (int row);
    void showInputMenu (int row, juce::Component& near);
    void printChannel (int row);
    void addTrackOf (int kind);         // 0 instrument, 1 audio, 2 bus
    void working (std::function<juce::Result()>, const juce::String& doing, const juce::String& done);
    bool choseNotes() const;
    void showTrackMenu (int row);
    void renameTrack (int row);
    void showShortcuts();
    bool menusOld = true, wasTyping = false;    // macOS keeps a copy of the menus, so timerCallback() tells it when they change
    void splitChosen();
    void joinChosen();
    juce::StringArray chosenClips() const;
    double playheadBeat() const;
    void trimChosen (bool start);
    void fadeChosen (bool in);
    void editFades();
    void crossfadeChosen();
    void dropMarker();
    void goToMarker (int way);
    void goTo (double seconds);
    void chooseImport();
    void chooseClips (const juce::StringArray&);
    void chooseAllClips();
    void copyChosen();
    void pasteCopied (int row, double start);
    void duplicateTrack (int row);
    void moveTrack (int from, int to);
    void duplicateChosen();
    void travel (bool forward);
    void refreshControls();
    double snap (double beats, const juce::ModifierKeys&) const;
    void scrollTo (double seconds);
    void drawFrame();
    void scrub (float fromLaneLeft, const juce::ModifierKeys&);
    bool sees (double seconds) const;
    juce::String placeName (double seconds) const;
    void zoomBy (double factor, int fromLaneLeft);
    void scrollBarMoved (juce::ScrollBar*, double) override;
    te::SmartThumbnail* waveform (const juce::File&);
    void chooseNew();
    bool keysAreChosen() const;
    void reveal (int row);
    void showInput();
    void timerCallback() override;
    void changeListenerCallback (juce::ChangeBroadcaster*) override;
};
