#pragma once
#include "SpectrumFeed.h"
#include <juce_dsp/juce_dsp.h>
struct SpectrumTrace {
    static constexpr int N=SpectrumFeed::N;
    std::shared_ptr<SpectrumFeed> source;
    unsigned long long start=0,last=0;
    int rate=48000,idle=0;
    bool ready=false;
    std::array<float,N/2+1> power{},db{};
    ~SpectrumTrace(){bind({});}
    void bind(std::shared_ptr<SpectrumFeed> next){
        if(source)source->active=false;
        source=next;
        if(source){start=last=source->end.load();source->active=true;rate=source->hz.load();}
        ready=false;idle=0;power.fill(0);db.fill(-120);
    }
    void read(juce::dsp::FFT& fft,const float* window,float* work,float seconds){
        if(!source)return;
        auto end=source->end.load();
        if(rate!=source->hz.load()){bind(source);return;}
        if(end==last){if(++idle>5)ready=false;return;}
        idle=0;
        if(end-start<N)return;
        float keep=ready && seconds>0?std::exp(-double(end-last)/(rate*seconds)):0;
        last=end;
        for(int c=0;c<2;++c){
            for(int i=0;i<N;++i){
                float v=source->data[c][(end-N+i)%SpectrumFeed::capacity].load(std::memory_order_relaxed);
                work[i]=std::isfinite(v)?v*window[i]:0;
            }
            fft.performFrequencyOnlyForwardTransform(work,true);
            for(int k=0;k<=N/2;++k){
                float v=work[k]*((k==0||k==N/2)?2.f:4.f)/N;
                power[k]=(c?power[k]:power[k]*keep)+(1-keep)*.5f*v*v;
            }
        }
        if(source->end.load()-end>=N){ready=false;return;}
        for(int k=0;k<=N/2;++k)db[k]=10*std::log10(std::max(1.e-12f,power[k]));
        ready=true;
    }
    float hz(int k)const{return float(k)*rate/N;}
    int bin(float f)const{return std::clamp(juce::roundToInt(f*N/rate),1,N/2);}
    int peak(float lo,float hi)const{
        int a=bin(lo),b=bin(hi);
        return int(std::max_element(db.begin()+a,db.begin()+b+1)-db.begin());
    }
    float overlap(const SpectrumTrace& b,float upper)const{
        if(!ready||!b.ready||rate!=b.rate)return 0;
        float floorA=std::max(-65.f,db[peak(20,upper)]-24);
        float floorB=std::max(-65.f,b.db[b.peak(20,upper)]-24);
        float score=-120,result=0;
        for(int k=bin(20);k<=bin(upper);++k){
            float a=db[k],other=b.db[k];
            if(a<floorA||other<floorB||std::abs(a-other)>10)continue;
            float value=std::min(a,other);
            if(value>score){score=value;result=hz(k);}
        }
        return result;
    }
};
