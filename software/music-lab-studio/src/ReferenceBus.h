#pragma once
#include "SpectrumFeed.h"
#include "MixMeter.h"

// Owned by the reference window. Installation and removal use the device callback lock.
struct ReferenceBus {
    juce::AudioBuffer<float> file, scratch{2,1024};
    double native=0,rate=0,offset=0;
    float kernel[256][32]{};
    MixMeter meterA{48000,false},meterB{48000,false};
    double sumA=0,sumB=0;
    int count=0;
    std::atomic<bool> listen{false},match{true},locked{false},inside{false};
    std::atomic<float> levelA{-120},levelB{-120},trimA{0},trimB{0};
    std::shared_ptr<SpectrumFeed> mix=std::make_shared<SpectrumFeed>(),ref=std::make_shared<SpectrumFeed>();
    juce::SmoothedValue<float> cross,gainA,gainB;
    void prepare(double sr){
        rate=sr;
        const double cutoff=std::min(1.,rate/native),pi=juce::MathConstants<double>::pi;
        for(int p=0;p<256;++p){
            double sum=0;
            for(int i=0;i<32;++i){
                double x=i-15-p/256.;
                sum+=kernel[p][i]=(x==0?cutoff:std::sin(pi*x*cutoff)/(pi*x))*(.42+.5*std::cos(pi*x/16)+.08*std::cos(pi*x/8));
            }
            for(auto& k:kernel[p])k/=sum;
        }
        cross.reset(rate,.025);gainA.reset(rate,.04);gainB.reset(rate,.04);
        gainA.setCurrentAndTargetValue(1);gainB.setCurrentAndTargetValue(1);
        reset();
    }
    void reset(){
        listen=false;locked=false;inside=false;trimA=trimB=0;levelA=levelB=-120;
        count=0;sumA=sumB=0;
        meterA=MixMeter(rate,false);meterB=MixMeter(rate,false);
    }
    float sample(int c,double pos)const{
        int k=int(pos);
        auto* ptr=file.getReadPointer(c);
        if(native==rate && pos-k<.000001)return ptr[k];
        const auto* weights=kernel[int((pos-k)*256)];
        float y=0;
        for(int j=0;j<32;++j)if(juce::isPositiveAndBelow(k+j-15,file.getNumSamples()))y+=ptr[k+j-15]*weights[j];
        return y;
    }
    void measure(float l,float r,float u,float v){
        sumA+=meterA.push(l,r);sumB+=meterB.push(u,v);
        if(++count<3*rate)return;
        float a=-.691+10*std::log10(std::max(1.e-12,sumA/count));
        float b=-.691+10*std::log10(std::max(1.e-12,sumB/count));
        count=0;sumA=sumB=0;
        if(a<-65||b<-65||!std::isfinite(a+b))return;
        levelA=a;levelB=b;trimA=std::min(0.f,b-a);trimB=std::min(0.f,a-b);locked=true;
    }
    void stopped(){
        inside=false;cross.setCurrentAndTargetValue(0);
        gainA.setCurrentAndTargetValue(1);gainB.setCurrentAndTargetValue(1);
        count=0;sumA=sumB=0;
    }
    void render(juce::AudioBuffer<float>& audio,double time){
        const int n=audio.getNumSamples();
        if(!audio.getNumChannels()||!std::isfinite(time))return;
        mix->write(audio,0,n,rate);
        bool matched=match&&locked;
        gainA.setTargetValue(matched?juce::Decibels::decibelsToGain(trimA.load()):1.f);
        gainB.setTargetValue(matched?juce::Decibels::decibelsToGain(trimB.load()):1.f);
        bool select=listen&&(!match||locked);
        auto* l=audio.getWritePointer(0);
        auto* r=audio.getNumChannels()>1?audio.getWritePointer(1):nullptr;
        bool valid=false;
        double base=(time+offset)*native;
        if(native==rate)base=std::round(base);
        for(int at=0;at<n;at+=1024){
            int size=std::min(1024,n-at);
            for(int j=0;j<size;++j){
                int i=at+j;
                double pos=base+i*native/rate;
                valid=pos>=0&&pos<file.getNumSamples();
                float x=l?l[i]:0,y=r?r[i]:x;
                float u=valid?sample(0,pos):0,v=valid?sample(1,pos):0;
                scratch.setSample(0,j,u);scratch.setSample(1,j,v);
                if(!locked){
                    if(valid)measure(x,y,u,v);
                    else{count=0;sumA=sumB=0;}
                }
                cross.setTargetValue(select&&valid?1.f:0.f);
                float t=cross.getNextValue();
                if(valid)t=std::min(t,float((file.getNumSamples()-pos)/(.025*native)));
                else t=0;
                float a=gainA.getNextValue()*(1-t),b=gainB.getNextValue()*t;
                if(l)l[i]=x*a+(r?u:(u+v)*.5f)*b;
                if(r)r[i]=y*a+v*b;
            }
            ref->write(scratch,0,size,rate);
        }
        inside=valid;
    }
};
