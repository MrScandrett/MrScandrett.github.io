#pragma once
#include <juce_gui_basics/juce_gui_basics.h>

namespace studioPresets
{
using Values = std::vector<double>;
using Stop = std::function<void()>;

// A ComboBox keeps the current patch visible in the device. Opening it
// presents the same keyboard-accessible library on each instrument.
struct Picker : juce::ComboBox
{
    juce::String family;
    std::function<Values(int)> read; // -1 = settings in the session
    std::function<bool(const Values&)> valid;
    std::function<Stop(const Values&)> audition;
    std::function<void(const Values&)> commit;
    void showPopup() override;
};
}
