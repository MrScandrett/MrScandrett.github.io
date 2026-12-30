#include "Session.h"

/** Floating window holding a plugin's own controls (or a plain slider list if it has none). */
class PluginWindow : public juce::DocumentWindow
{
public:
    explicit PluginWindow (te::ExternalPlugin& p)
        : DocumentWindow (p.getName(), juce::Colour (0xff1d2026), closeButton), plugin (p)
    {
        auto* instance = p.getAudioPluginInstance();
        auto* editor = instance->createEditorIfNeeded();
        if (editor == nullptr)
            editor = new juce::GenericAudioProcessorEditor (*instance);

        setUsingNativeTitleBar (true);
        setResizable (editor->isResizable(), false);
        setContentOwned (editor, true);
        centreWithSize (getWidth(), getHeight());
        setVisible (true);
        toFront (true);
    }

    ~PluginWindow() override              { clearContentComponent(); }
    void closeButtonPressed() override    { plugin.windowState->closeWindowExplicitly(); }

private:
    te::ExternalPlugin& plugin;
};

std::unique_ptr<juce::Component> StudioUI::createPluginWindow (te::PluginWindowState& state)
{
    if (auto* ws = dynamic_cast<te::Plugin::WindowState*> (&state))
        if (auto* external = dynamic_cast<te::ExternalPlugin*> (&ws->plugin))
            if (external->getAudioPluginInstance() != nullptr)
            {
                release (external);         // the rack may be showing its screen
                return std::make_unique<PluginWindow> (*external);
            }

    return {};
}
