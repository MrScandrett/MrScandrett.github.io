#include "StudioUpdates.h"
#include "StudioViewport.h"
#include "SelfTest.h"
#include "Export.h"

class StudioApp : public juce::JUCEApplication
{
public:
    const juce::String getApplicationName() override       { return "Music Lab Studio"; }
    const juce::String getApplicationVersion() override    { return studioVersion(); }
    bool moreThanOneInstanceAllowed() override             { return true; }      // the plugin checker is a second copy of this app

    void initialise (const juce::String& commandLine) override
    {
        if (te::PluginManager::startChildProcessPluginScan (commandLine))
            return;

        const auto words = getCommandLineParameterArray();
        if (words.contains ("--export"))
        {
            juce::MessageManager::callAsync ([this, words] { setApplicationReturnValue (runExport (words)); quit(); });
            return;
        }
        const std::pair<const char*, int (*) (const juce::StringArray&)> tests[] { { "--roomtest", runRoomTest }, { "--selftest", runSelfTest }, { "--chaintest", runChainTest }, { "--desktest", runDeskTest }, { "--jointest", runJoinTest }, { "--racktest", runRackTest },
                                                                                   { "--uitest", runWindowTest }, { "--miditest", runMidiTest }, { "--taketest", runTakeTest }, { "--vutest", runVuTest } };
        for (auto& [name, run] : tests)
            if (words.contains (name))
            {
                if (const int at = words.indexOf ("--out"); at >= 0) SongFile::home = juce::File (words[at + 1]).getChildFile ("Open songs");      // never the user's own unsaved songs
                juce::MessageManager::callAsync ([this, words, go = run] { setApplicationReturnValue (go (words)); quit(); });
                return;
            }

        if (juce::Desktop::getInstance().getDisplays().getPrimaryDisplay() == nullptr)
        {
            juce::Logger::writeToLog ("Music Lab Studio needs a desktop display.");
            setApplicationReturnValue (1);
            quit();
            return;
        }
        theme::use (theme::saved());
        look.apply();
        juce::LookAndFeel::setDefaultLookAndFeel (&look);
        // No inputs until one is chosen in Audio settings, so macOS asks for the microphone at a moment that makes sense.
        session = std::make_unique<Session> ("Music Lab Studio", 0);
        window = std::make_unique<Window> (*session);
        anotherInstanceStarted (commandLine);
        window->main().offerRecovery();
        studioStartUpdates ([]
        {
            if (auto* app = dynamic_cast<StudioApp*> (getInstance()))
                if (app->session && ! app->session->isRecording())
                    app->systemRequestedQuit();
        });
    }

    void anotherInstanceStarted (const juce::String& commandLine) override
    {
        const juce::File f (commandLine.unquoted());
        if (window != nullptr && commandLine.isNotEmpty() && juce::File::isAbsolutePath (commandLine.unquoted()) && f.existsAsFile())
            window->main().whenSafe ([this, f] { window->main().openFile (f); });
    }

    void systemRequestedQuit() override
    {
        if (window != nullptr) window->main().whenSafe ([] { quit(); });
        else quit();
    }

    void shutdown() override
    {
        window.reset();
        session.reset();
        juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    }

private:
    struct Window : juce::DocumentWindow
    {
        explicit Window (Session& s) : DocumentWindow (studioTitle(), juce::Colour (theme::now().back), allButtons)
        {
            setUsingNativeTitleBar (true);
            setContentOwned (new StudioViewport (s), true);
            setResizable (true, false);
            setResizeLimits (960, 460, 4000, 3000);
            centreWithSize (getWidth(), getHeight());
            setVisible (true);
            main().grabKeyboardFocus();
            const auto extra = main().appMenu();
            juce::MenuBarModel::setMacMainMenu (&main(), &extra);
        }
        ~Window() override                   { juce::MenuBarModel::setMacMainMenu (nullptr); }

        MainView& main()                     { return dynamic_cast<StudioViewport*> (getContentComponent())->editor; }
        void closeButtonPressed() override   { getInstance()->systemRequestedQuit(); }
    };

    StudioLook look;
    std::unique_ptr<Session> session;
    std::unique_ptr<Window> window;
};

START_JUCE_APPLICATION (StudioApp)
