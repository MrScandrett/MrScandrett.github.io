#pragma once
#include <juce_core/juce_core.h>

// Temporary audio-only settings. The release callback owns no session or UI
// pointers. A late dismissal cannot cancel a newer comparison.
template<class State>
struct LivePreset : std::enable_shared_from_this<LivePreset<State>>
{
    juce::SpinLock lock;
    State candidate{};
    unsigned generation=0;
    std::atomic<bool> active{false};
    std::function<void()> begin(const State& state)
    {
        juce::SpinLock::ScopedLockType guard(lock);
        candidate=state;
        active=true;
        return [self=this->shared_from_this(),id=++generation]{
            juce::SpinLock::ScopedLockType hold(self->lock);
            if(self->generation==id)self->active=false;
        };
    }
    void read(State& state)
    {
        if(!active.load())return;
        juce::SpinLock::ScopedTryLockType guard(lock);
        if(guard.isLocked() && active.load())state=candidate;
    }
};
