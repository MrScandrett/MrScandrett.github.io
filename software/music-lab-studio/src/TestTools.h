#pragma once
#include "Session.h"

/** What the tests share. */
inline juce::String option (const juce::StringArray& args, const juce::String& name)
{
    const int i = args.indexOf (name);
    return i >= 0 ? args[i + 1] : juce::String();
}

inline void wait (int ms)    { juce::MessageManager::getInstance()->runDispatchLoopUntil (ms); }

inline void report (const juce::String& step, bool ok, const juce::String& detail = {})
{
    auto* o = new juce::DynamicObject();
    o->setProperty ("step", step);
    o->setProperty ("ok", ok);
    o->setProperty ("detail", detail);
    std::cout << juce::JSON::toString (juce::var (o), true) << std::endl;
}

inline juce::Result load (Session& s, int track, const juce::File& f)
{
    auto result = juce::Result::fail ("no answer");
    bool answered = false;
    s.loadPlugin (track, f, [&] (juce::Result r) { result = r; answered = true; });
    for (int i = 0; i < 1300 && ! answered; ++i) wait (50);
    return result;
}

inline juce::AudioPluginInstance* instanceOn (Session& s, int track)
{
    auto* e = dynamic_cast<te::ExternalPlugin*> (s.tracks[track]->firstPlugin().get());
    return e != nullptr ? e->getAudioPluginInstance() : nullptr;
}

inline juce::String useDevice (Session& s, const juce::String& device)
{
    auto& devices = s.getEngine().getDeviceManager().deviceManager;
    auto setup = devices.getAudioDeviceSetup();
    setup.inputDeviceName = setup.outputDeviceName = device;
    setup.useDefaultInputChannels = setup.useDefaultOutputChannels = false;
    setup.inputChannels.setRange (0, 256, true);
    setup.outputChannels.clear();
    setup.outputChannels.setRange (0, 2, true);
    const auto error = devices.setAudioDeviceSetup (setup, true);
    wait (1000);
    return error;
}



//==============================================================================
template <typename Type>
inline Type* findChild (juce::Component& parent, std::function<bool (Type&)> matches)
{
    for (auto* c : parent.getChildren())
    {
        if (auto* t = dynamic_cast<Type*> (c); t != nullptr && t->isVisible() && matches (*t)) return t;
        if (auto* deeper = findChild<Type> (*c, matches)) return deeper;
    }
    return nullptr;
}
