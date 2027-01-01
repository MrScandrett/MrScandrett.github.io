#pragma once
#include "Common.h"
#include <juce_dsp/juce_dsp.h>

// Three parallel side bands and a stereo, partitioned room response.
// The bands are split by two nested high passes (12 dB an octave) and always add up to the side they came from, so 100% width changes nothing.
struct SpatialMix {
    static constexpr int count=10, block=512;
    struct Settings {
        bool on=false;
        double v[count]{100,100,100,160,3200,0,0,15,0,0};
    };
    static constexpr double lo[]{0,0,0,50,1000,0,0,0,0,-18};
    static constexpr double hi[]{180,180,180,800,12000,2,100,150,100,6};
    using IR=juce::dsp::Convolution;
    juce::dsp::ConvolutionMessageQueue queue;
    std::unique_ptr<IR> rooms[3];
    juce::AudioBuffer<float> delay,send{2,block},temp{2,block},tail{2,block};
    juce::SmoothedValue<float> params[count],weight[3],wet;
    int head=0;
    double sr=48000,loaded=0,lp[2][2]{},air[2]{};
    bool fresh=true,ringing=false;
    std::atomic<float> correlation{2};
    // Deterministic synthetic IRs. Early arrivals are followed by a diffuse decaying tail.
    static juce::AudioBuffer<float> impulse(int room,double rate){
        constexpr double duration[]{.32,.86,1.65},first[]{.004,.011,.021};
        int n=int(rate*duration[room]);
        juce::AudioBuffer<float> ir(2,n);ir.clear();
        for(int c=0;c<2;++c){
            juce::Random noise(2217+room*107+c*41);
            auto* p=ir.getWritePointer(c);
            int offset=int(rate*(first[room]+c*.0009));
            double state=0,sum=0,decay=std::exp(-6.91/n),env=1;
            double alpha=1-std::exp(-juce::MathConstants<double>::twoPi*(7200-1300*room)/rate);
            for(int i=offset;i<n;++i){
                state+=alpha*(noise.nextFloat()*2-1-state);
                p[i]=float(state*env*std::min(1.,(i-offset)/(.015*rate)));
                sum+=p[i]*p[i];env*=decay;
            }
            ir.applyGain(c,0,n,float(.72/std::sqrt(std::max(sum,1.e-9))));
            for(int j=0;j<6;++j)p[offset+int(rate*(.0027*j*(room+1)+.00031*j*c))]+=(j%2?-.25f:.38f)/(1+j*.4f);
        }
        return ir;
    }
    void prepare(double rate){
        sr=rate;fresh=true;head=0;correlation=2;
        for(auto& b:lp)b[0]=b[1]=0;
        air[0]=air[1]=0;ringing=false;
        delay.setSize(2,int(.16*rate)+4);delay.clear();
        for(auto& p:params)p.reset(rate,.022);
        wet.reset(rate,.015);
        for(int j=0;j<3;++j){
            weight[j].reset(rate,.065);
            // Every start of playback comes here, so the rooms are only built again at a new rate.
            if(rooms[j]&&loaded==rate){rooms[j]->reset();continue;}
            if(!rooms[j])rooms[j]=std::make_unique<IR>(IR::NonUniform{2048},queue);      // no latency; the long tail runs in pieces this size
            rooms[j]->loadImpulseResponse(impulse(j,rate),rate,IR::Stereo::yes,IR::Trim::no,IR::Normalise::no);
            rooms[j]->prepare({rate,block,2});rooms[j]->reset();
        }
        loaded=rate;
    }
    void render(float* l,float* r,int n,const Settings& s){
        juce::ScopedNoDenormals guard;
        auto ramp=[&](auto& v,float target){if(fresh)v.setCurrentAndTargetValue(target);else v.setTargetValue(target);};
        for(int i=0;i<count;i++)ramp(params[i],float(i==9?std::pow(10.,s.v[i]/20):i==7?std::round(sr*.001*s.v[i]):s.v[i]));      // a whole number of samples: resting between two dulls the room
        for(int i=0;i<3;++i)ramp(weight[i],i==int(s.v[5])?1.f:0.f);
        ramp(wet,s.on?1.f:0.f);fresh=false;
        double ll=0,rr=0,lr=0;
        int len=delay.getNumSamples();
        float dry[2][block],blend[block],gain[block],enable[block];
        for(int start=0;start<n;start+=block){
            int size=std::min(block,n-start);
            for(int j=0;j<size;++j){
                int k=start+j;float x=l[k],y=r?r[k]:x;
                double side=.5*(x-y),w[3];
                for(int i=0;i<3;i++)w[i]=params[i].getNextValue()*.01-1.;
                double above[2],rest=side;
                for(int i=0;i<2;i++){
                    const double k=1-std::exp(-juce::MathConstants<double>::twoPi*params[3+i].getNextValue()/sr);
                    for(double& z:lp[i]){z+=k*(rest-z);rest-=z;}
                    above[i]=rest;
                }
                float diff=float(w[0]*(side-above[0])+w[1]*(above[0]-above[1])+w[2]*above[1]);
                float depth=params[8].getNextValue()*.01f;
                float alpha=float(1-std::exp(-juce::MathConstants<double>::twoPi*3600/sr));
                float lag=params[7].getNextValue();
                int back=int(lag);float frac=lag-back;
                for(int c=0;c<2;++c){
                    float a=c?y-diff:x+diff;
                    air[c]+=alpha*(a-air[c]);
                    dry[c][j]=(a+depth*.75f*(float(air[c])-a))*(1-.45f*depth);
                    auto* p=delay.getWritePointer(c);p[head]=a;
                    int u=(head+len-back)%len;
                    send.setSample(c,j,p[u]*(1-frac)+p[(u+len-1)%len]*frac);
                }
                head=(head+1)%len;blend[j]=params[6].getNextValue()*.01f;
                gain[j]=params[9].getNextValue();enable[j]=wet.getNextValue();
            }
            tail.clear();
            // At 0% there is no room to work out. It starts again from silence.
            const bool room=*std::max_element(blend,blend+size)>0;
            if(!room&&ringing)for(auto& r:rooms)r->reset();
            ringing=room;
            for(int i=0;i<3;i++){
                if(!room){weight[i].skip(size);continue;}
                if(!weight[i].isSmoothing()&&weight[i].getCurrentValue()==0)continue;
                for(int c=0;c<2;c++)temp.copyFrom(c,0,send,c,0,size);
                auto slice=juce::dsp::AudioBlock<float>(temp).getSubBlock(0,size);
                juce::dsp::ProcessContextReplacing<float> ctx(slice);
                rooms[i]->process(ctx);
                for(int j=0;j<size;++j){
                    float a=weight[i].getNextValue();
                    for(int c=0;c<2;c++)tail.addSample(c,j,a*temp.getSample(c,j));
                }
                if(!weight[i].isSmoothing()&&weight[i].getCurrentValue()==0)rooms[i]->reset();
            }
            for(int j=0;j<size;++j){
                int k=start+j;
                for(int c=0;c<(r?2:1);++c){
                    float& x=(c?r:l)[k];
                    float y=(dry[c][j]*(1-blend[j])+blend[j]*tail.getSample(c,j))*gain[j];
                    x+=enable[j]*(y-x);
                }
                double a=l[k],b=r?r[k]:a;ll+=a*a;rr+=b*b;lr+=a*b;
            }
        }
        correlation=ll*rr>1.e-16?float(std::clamp(lr/std::sqrt(ll*rr),-1.,1.)):2.f;
    }
};
