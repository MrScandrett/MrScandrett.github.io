#pragma once
#include "Session.h"

// All MIDI processing here runs on the message thread after the input queue drains.
// Keep only a track ID across messages. The user can reorder a track mid-gesture.
struct SurfaceAutomation
{
    using M = juce::MidiMessage;
    juce::String owner;
    bool volume = false;
    double deadline = 0;

    static Session::Lane lane (bool gain) { return {{},gain ? "volume" : "pan",{}}; }

    static int feedback (Session& s,int row,bool gain,double beat)
    {
        const double value = s.laneValue(row,lane(gain),beat);
        return gain ? juce::roundToInt(16383*juce::jlimit(0.,1.2,value)/1.2)
                    : juce::jlimit(1,11,6+juce::roundToInt(5*value));
    }

    void release (Session& s)
    {
        if (owner.isNotEmpty() && s.armedTrack==owner && s.pass.mode==AutomationPass::touch)
            s.releaseLane(s.armedRow(),lane(volume));
        owner.clear();
    }

    void expire (Session& s,double now)
    {
        if (owner.isEmpty()) return;
        if (!s.pass.active() || owner!=s.armedTrack) owner.clear();
        else if (now>=deadline) release(s);
    }

    // True consumes the message, so a ride never changes the underlying static mix.
    bool handle (Session& s,int row,const M& m,bool playing,bool held,double beat,double now)
    {
        const bool gain=m.isPitchWheel() || (m.isNoteOnOrOff() && m.getNoteNumber()>=104);
        const auto target=lane(gain);
        const bool touch=gain && m.isNoteOnOrOff();
        if (touch && m.isNoteOff())
        {
            if (volume && owner==s.armedTrack && s.armed(row,target))
            {
                if (playing && s.pass.active()) s.followPass(beat);
                release(s);
            }
            return true;
        }
        if (!playing || s.isRecording() || !s.armed(row,target))
            return touch || s.lanePoints(row,target).size()>0;

        // Do not record pitch-wheel echoes from the motor as hand movements.
        if (gain && !held) return true;
        double value=s.laneValue(row,target,beat);
        if (m.isPitchWheel()) value=m.getPitchWheelValue()*1.2/16383.;
        else if (!gain)
        {
            if (m.isNoteOn()) value=0;
            else
            {
                const int v=m.getControllerValue();
                if (!(v&63)) return true;
                value+=(v&63)*(v&64 ? -.02 : .02);
            }
        }
        s.ride(beat,value);
        if (s.pass.active())
        {
            owner=s.armedTrack;
            volume=gain;
            // Encoders have no touch switch. Treat a pause as releasing the knob.
            deadline=now+(gain ? 15000 : 300);
        }
        return true;
    }
};
