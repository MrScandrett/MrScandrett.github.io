#pragma once
#include "SpectrumFeed.h"
#include "EngineerAudition.h"
#include "SessionClick.h"
#include "ReferenceBus.h"
#include "MonitorProfile.h"
#include "ListeningEnvironment.h"

// Installed only on the live device callback. No project or render graph state.
struct MonitorOut final : juce::AudioProcessor
{
    std::shared_ptr<SpectrumFeed> spectrum=std::make_shared<SpectrumFeed>();
    std::atomic<float> gain {1};
    std::atomic<bool> mono {false};
    std::atomic<int> destination {0};
    juce::SmoothedValue<float> level,fold;
    // Bits 0/1 isolate L/R, 2/3 invert L/R, 4 swaps the output pair.
    std::atomic<int> checks {0};
    juce::SmoothedValue<float> matrix[4];
    void routeChecks(bool init){
        const int c=checks.load();
        const float l=(c&4)?-1.f:1.f,r=(c&8)?-1.f:1.f;
        float t[]={l,0.f,0.f,r};
        if(c&1){t[2]=l;t[3]=0;}
        else if(c&2){t[0]=0;t[1]=r;}
        if(c&16){std::swap(t[0],t[2]);std::swap(t[1],t[3]);}
        for(int i=0;i<4;++i){
            if(init)matrix[i].setCurrentAndTargetValue(t[i]);
            else matrix[i].setTargetValue(t[i]);
        }
    }
    struct Feed {
        static constexpr int capacity=131072;
        juce::AbstractFifo fifo{capacity};
        float samples[2][capacity]{};
        std::atomic<bool> enabled{false};
        std::atomic<int> generation{0}, rate{48000};
        void write(const juce::AudioBuffer<float>& b){
            if(!enabled.load())return;
            const int n=b.getNumSamples();
            if(fifo.getFreeSpace()<n){++generation;return;}
            auto w=fifo.write(n);
            for(int ch=0;ch<2;++ch){
                auto* src=b.getReadPointer(std::min(ch,b.getNumChannels()-1));
                auto* dst=samples[ch];
                if(src){
                    std::copy_n(src,w.blockSize1,dst+w.startIndex1);
                    std::copy_n(src+w.blockSize1,w.blockSize2,dst+w.startIndex2);
                }else{
                    std::fill_n(dst+w.startIndex1,w.blockSize1,0.f);
                    std::fill_n(dst+w.startIndex2,w.blockSize2,0.f);
                }
            }
        }
    };
    std::unique_ptr<Feed> feed=std::make_unique<Feed>();
    EngineerAudition* audition=nullptr;
    ReferenceBus* reference=nullptr;
    ListeningEnvironment environment;
    MonitorCorrection correction;
    SessionClick click;
    int active=0;
    void prepareToPlay(double rate,int) override
    {
        click.rate=juce::jmax(8000.,rate);
        environment.prepare(click.rate);
        correction.prepare(click.rate);
        feed->rate=juce::roundToInt(click.rate);++feed->generation;
        level.reset(juce::jmax(8000.,rate),.012);
        fold.reset(juce::jmax(8000.,rate),.012);
        level.setCurrentAndTargetValue(gain.load());
        fold.setCurrentAndTargetValue(mono?1.f:0.f);
        for(auto& x:matrix)x.reset(click.rate,.012);
        routeChecks(true);
        active=destination.load();
    }
    void processBlock(juce::AudioBuffer<float>& b,juce::MidiBuffer&) override
    {
        const int channels=b.getNumChannels(),target=destination.load();
        if(!channels)return;
        spectrum->write(b,0,channels?b.getNumSamples():0,click.rate);
        feed->write(b);
        if(reference){
            auto* ctx=click.source?click.source->getCurrentPlaybackContext():nullptr;
            if(ctx && ctx->isPlaying() && !ctx->isDragging() && !click.taking && !click.counting && reference->rate==click.rate)
                reference->render(b,ctx->getPosition().inSeconds()-b.getNumSamples()/click.rate);
            else reference->stopped();
        }
        if(audition){
            auto* ctx=click.source?click.source->getCurrentPlaybackContext():nullptr;
            if(!reference && ctx && ctx->isPlaying() && !ctx->isDragging() && !click.taking && !click.counting && audition->rate==click.rate)
                audition->process(b.getWritePointer(0),channels>1?b.getWritePointer(1):nullptr,b.getNumSamples());
            else audition->stop();
        }
        click.process(b);
        auto data=b.getArrayOfWritePointers();
        const float volume=gain.load();
        fold.setTargetValue(mono?1.f:0.f);
        level.setTargetValue(active==target?volume:0.f);
        routeChecks(false);
        const bool correct=correction.begin();
        const bool simulate=environment.begin();
        if(!simulate && !correct && matrix[0].getTargetValue()==1 && matrix[3].getTargetValue()==1 && !matrix[0].isSmoothing() && !matrix[3].isSmoothing() && !matrix[1].isSmoothing() && !matrix[2].isSmoothing() && active==0 && target==0 && volume==1 && !level.isSmoothing() && !fold.isSmoothing() && fold.getCurrentValue()==0)return;
        for(int i=0;i<b.getNumSamples();++i)
        {
            if(active!=target && !level.isSmoothing()){active=target;level.setTargetValue(volume);}
            const float a=level.getNextValue(),m=fold.getNextValue()*.5f;
            const float x=data[0]?data[0][i]:0.f,y=channels>1 && data[1]?data[1][i]:x;
            const float l=matrix[0].getNextValue()*x+matrix[1].getNextValue()*y;
            const float r=matrix[2].getNextValue()*x+matrix[3].getNextValue()*y;
            float left=l+m*(r-l),right=r+m*(l-r);
            if(simulate)environment.process(left,right);
            if(correct)correction.process(left,right);
            if(data[0])data[0][i]=0;
            if(channels>1 && data[1])data[1][i]=0;
            if(active && (active+1>=channels || !data[active] || !data[active+1]))continue;
            if(data[active])data[active][i]=a*left;
            if(active+1<channels && data[active+1])data[active+1][i]=a*right;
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
