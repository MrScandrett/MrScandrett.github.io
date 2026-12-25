#include "MainView.h"
#include "SelfTest.h"

class StudioApp : public juce::JUCEApplication
{
public:
    const juce::String getApplicationName() override       { return "Music Lab Studio"; }
    const juce::String getApplicationVersion() override    { return JUCE_APPLICATION_VERSION_STRING; }
    bool moreThanOneInstanceAllowed() override             { return true; }      // the plugin checker is a second copy of this app

    void initialise (const juce::String& commandLine) override
    {
        if (te::PluginManager::startChildProcessPluginScan (commandLine))
            return;

        if (getCommandLineParameterArray().contains ("--selftest"))
        {
            juce::MessageManager::callAsync ([this] { setApplicationReturnValue (runSelfTest (getCommandLineParameterArray())); quit(); });
            return;
        }

        if (getCommandLineParameterArray().contains ("--chaintest"))
        {
            juce::MessageManager::callAsync ([this] { setApplicationReturnValue (runChainTest (getCommandLineParameterArray())); quit(); });
            return;
        }

        if (getCommandLineParameterArray().contains ("--uitest"))
        {
            juce::MessageManager::callAsync ([this] { setApplicationReturnValue (runWindowTest (getCommandLineParameterArray())); quit(); });
            return;
        }

        if (getCommandLineParameterArray().contains ("--miditest"))
        {
            juce::MessageManager::callAsync ([this] { setApplicationReturnValue (runMidiTest (getCommandLineParameterArray())); quit(); });
            return;
        }

        theme::use (theme::saved());
        look.apply();
        juce::LookAndFeel::setDefaultLookAndFeel (&look);
        // No inputs until one is chosen in Audio settings, so macOS asks for the microphone at a moment that makes sense.
        session = std::make_unique<Session> ("Music Lab Studio", 0);
        window = std::make_unique<Window> (*session);
        anotherInstanceStarted (commandLine);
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
        explicit Window (Session& s) : DocumentWindow ("Music Lab Studio", juce::Colour (theme::now().back), allButtons)
        {
            setUsingNativeTitleBar (true);
            setContentOwned (new MainView (s), true);
            setResizable (true, false);
            setResizeLimits (960, 460, 4000, 3000);
            centreWithSize (getWidth(), getHeight());
            setVisible (true);
            main().grabKeyboardFocus();
            const auto extra = main().appMenu();
            juce::MenuBarModel::setMacMainMenu (&main(), &extra);
        }
        ~Window() override                   { juce::MenuBarModel::setMacMainMenu (nullptr); }

        MainView& main()                     { return *dynamic_cast<MainView*> (getContentComponent()); }
        void closeButtonPressed() override   { getInstance()->systemRequestedQuit(); }
    };

    StudioLook look;
    std::unique_ptr<Session> session;
    std::unique_ptr<Window> window;
};

START_JUCE_APPLICATION (StudioApp)
