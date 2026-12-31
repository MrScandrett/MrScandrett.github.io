#pragma once
#include "SessionClick.h"

// Installed only on the live device callback. No project or render graph state.
struct MonitorOut final : juce::AudioProcessor
{
    std::atomic<float> gain {1};
    std::atomic<bool> mono {false};
    std::atomic<int> destination {0};
    juce::SmoothedValue<float> level,fold;
    SessionClick click;
    int active=0;
    void prepareToPlay(double rate,int) override
    {
        click.rate=juce::jmax(8000.,rate);
        level.reset(juce::jmax(8000.,rate),.012);
        fold.reset(juce::jmax(8000.,rate),.012);
        level.setCurrentAndTargetValue(gain.load());
        fold.setCurrentAndTargetValue(mono?1.f:0.f);
        active=destination.load();
    }
    void processBlock(juce::AudioBuffer<float>& b,juce::MidiBuffer&) override
    {
        const int channels=b.getNumChannels(),target=destination.load();
        if(!channels)return;
        click.process(b);
        auto data=b.getArrayOfWritePointers();
        const float volume=gain.load();
        fold.setTargetValue(mono?1.f:0.f);
        level.setTargetValue(active==target?volume:0.f);
        if(active==0 && target==0 && volume==1 && !level.isSmoothing() && !fold.isSmoothing() && fold.getCurrentValue()==0)return;
        for(int i=0;i<b.getNumSamples();++i)
        {
            if(active!=target && !level.isSmoothing()){active=target;level.setTargetValue(volume);}
            const float a=level.getNextValue(),m=fold.getNextValue()*.5f;
            const float l=data[0]?data[0][i]:0.f,r=channels>1 && data[1]?data[1][i]:l;
            if(data[0])data[0][i]=0;
            if(channels>1 && data[1])data[1][i]=0;
            if(active && (active+1>=channels || !data[active] || !data[active+1]))continue;
            if(data[active])data[active][i]=a*(l+m*(r-l));
            if(active+1<channels && data[active+1])data[active+1][i]=a*(r+m*(l-r));
        }
    }
    const juce::String getName() const override{return "Monitor";}
    void releaseResources() override{}
    bool acceptsMidi() const override{return false;}
    bool producesMidi() const override{return false;}
    double getTailLengthSeconds() const override{return 0;}
    bool hasEditor() const override{return false;}
    juce::AudioProcessorEditor* createEditor() override{return nullptr;}
    int getNumPrograms() override{return 1;}
    int getCurrentProgram() override{return 0;}
    void setCurrentProgram(int) override{}
    const juce::String getProgramName(int) override{return {};}
    void changeProgramName(int,const juce::String&) override{}
    void getStateInformation(juce::MemoryBlock&) override{}
    void setStateInformation(const void*,int) override{}
};
