#pragma once
#include "MixMeter.h"
#include <atomic>

// The message thread calls capture/select under the device callback lock.
// Only process touches samples during playback. No disk access or allocation there.
struct EngineerAudition {
    const int rate, length;
    std::vector<float> audio[2];
    MixMeter meter;
    double sum=0;
    int position=0,head=0,target=-1;
    float weight[2]{};
    std::atomic<int> recording{-1};
    std::atomic<float> loudness[2]{{-120.f},{-120.f}};
    explicit EngineerAudition(int hz):rate(hz),length(3*hz),meter(hz,false){
        for(auto& data:audio)data.resize(2*length);
    }
    bool ready()const{return loudness[0]>-65 && loudness[1]>-65;}
    bool capture(int side){
        if(side<0||side>1||recording>=0||target>=0||weight[0]>0||weight[1]>0)return false;
        sum=0;position=0;meter=MixMeter(rate,false);
        loudness[side]=-120;recording=side;
        return true;
    }
    bool select(int side){
        if(side < -1 || side>1 || (side>=0 && (!ready()||recording>=0)))return false;
        if(side<0)recording=-1;
        if(target<0)head=0;
        target=side;
        return true;
    }
    void stop(){
        recording=-1;target=-1;weight[0]=weight[1]=0;
    }
    void process(float* left,float* right,int count){
        int slot=recording.load();
        if(slot>=0){
            for(int i=0;i<count && position<length;++i){
                float l=left[i],r=right?right[i]:l;
                if(!std::isfinite(l)||!std::isfinite(r)){stop();return;}
                audio[slot][2*position]=l;audio[slot][2*position+1]=r;
                sum+=meter.push(l,r);++position;
            }
            if(position==length){
                loudness[slot]=float(-.691+10*std::log10(std::max(1.e-12,sum/length)));
                recording=-1;
            }
            return;
        }
        if(target<0 && weight[0]==0 && weight[1]==0)return;
        float a=loudness[0],b=loudness[1];
        const float trim[]{std::pow(10.f,std::min(0.f,b-a)/20),std::pow(10.f,std::min(0.f,a-b)/20)};
        const float step=1.f/(.02f*rate);
        for(int i=0;i<count;++i){
            float x=0,y=0;
            const float edge=std::min(1.f,std::min(head,length-1-head)/(.005f*rate));
            for(int j=0;j<2;++j){
                weight[j]+=std::clamp(float(target==j)-weight[j],-step,step);
                const float g=weight[j]*trim[j]*edge;
                x+=g*audio[j][2*head];y+=g*audio[j][2*head+1];
            }
            float live=std::max(0.f,1-weight[0]-weight[1]);
            left[i]=left[i]*live+(right?x:.5f*(x+y));
            if(right)right[i]=right[i]*live+y;
            if(++head==length)head=0;
        }
    }
};
