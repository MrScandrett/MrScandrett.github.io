#pragma once
#include "Common.h"

// Live monitor signal only. All changes from the UI use the device callback lock.
struct SessionClick
{
    te::Edit* source=nullptr;
    double rate=44100, step=.6, start=0;
    int beats=4, mask=4095, sound=0, volume=55;
    bool enabled=false, accent=true, counting=false, recordingOnly=false, taking=false;
    void render(juce::AudioBuffer<float>& audio, double time) const
    {
        if (!volume || step<=0 || rate<=0 || !std::isfinite(time)) return;
        const double tau=juce::MathConstants<double>::twoPi;
        for(int i=0;i<audio.getNumSamples();++i)
        {
            const double at=time+i/rate;
            const bool lead=counting && at<start;
            if(!lead && (!enabled || (recordingOnly && !taking)))continue;
            const auto tick=(long long)std::floor(at/step+1.e-9);
            const double age=at-tick*step;
            if(age>=.042)continue;
            const int beat=int((tick%beats+beats)%beats);
            if(!lead && !(unsigned(mask)&(1u<<beat)))continue;
            const bool strong=accent && beat==0;
            const double phase=tau*age*(strong?1.36:1.);
            double tone=0;
            switch(sound){
                case 1: tone=std::sin(phase*760)*.7+std::sin(phase*1535)*.3;break;
                case 2: tone=std::sin(phase*640);break;
                case 3: tone=(std::sin(phase*2320)+std::sin(phase*3281))*.5;break;
                default:tone=std::sin(phase*1350);
            }
            const auto sample=float(tone*std::exp(-age*(sound==2?110:210))*volume*(strong?.0035:.0024));
            for(int c=0;c<juce::jmin(2,audio.getNumChannels());++c)audio.addSample(c,i,sample);
        }
    }
    void process(juce::AudioBuffer<float>& audio) const
    {
        if(!source || (!enabled && !counting))return;
        if(auto* ctx=source->getCurrentPlaybackContext(); ctx && ctx->isPlaying() && !ctx->isDragging())
            render(audio,ctx->getPosition().inSeconds()-audio.getNumSamples()/rate);
    }
};
