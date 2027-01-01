#pragma once
#include "Common.h"
struct AdvancedEQ {
 static constexpr int delay=512,N=1025;
 struct Settings{
    bool on=false,linear=false;
    // Hz, gain, Q, threshold, depth, attack, release, stereo/mid/side
    double band[4][8]{{100,0,.8,-24,0,15,160,0},{450,0,1,-24,0,12,140,0},{2500,0,1.2,-20,0,8,120,0},{8500,0,1,-24,0,4,90,0}};
 };
 static constexpr double lo[]={30,-12,.25,-72,0,.5,10,0},hi[]={18000,12,8,0,18,200,1500,2};
 struct Branch{
    double f=-1,q=0,b=0,a1=0,a2=0,z1[2]{},z2[2]{},env=0;
    float h[delay+1]{},history[2][N]{};
    double filter(double x,int c){
        double y=b*x+z1[c];z1[c]=-a1*y+z2[c];z2[c]=-b*x-a2*y;return y;
    }
    void design(double hz,double quality,double sr){
        if(f==hz&&q==quality)return;
        f=hz;q=quality;
        double w=juce::MathConstants<double>::twoPi*std::min(hz,.46*sr)/sr;
        double a=std::sin(w)/(2*q);
        b=a/(1+a);a1=-2*std::cos(w)/(1+a);a2=(1-a)/(1+a);
        // Symmetric part of a resonator impulse with a Hann taper.
        double u=0,v=0,norm=0;
        for(int j=0;j<=delay;++j){
            double x=j?0:1,y=b*x+u;u=-a1*y+v;v=-b*x-a2*y;
            y*=.5+.5*std::cos(juce::MathConstants<double>::pi*j/delay);
            h[j]=float(j?.5*y:y);norm+=y*std::cos(w*j);
        }
        for(auto& k:h)k/=float(std::max(norm,.45));
    }
    float fir(const float* x)const{
        float sum=0;
#if defined(__clang__)
#pragma clang loop vectorize(enable)
#endif
        for(int j=1;j<=delay;++j)sum+=h[j]*(x[delay+j]+x[delay-j]);
        return sum+h[0]*x[delay];
    }
 };
 Branch bands[4];
 float ring[2][2*N]{},raw[2][N]{};
 int at=0;
 std::atomic<int> audition{-1};
 std::atomic<float> reduction[4]{};
 double sr=48000;
 juce::SmoothedValue<float> gain[4],phase,wet,solo[4];
 bool fresh=true;
 void prepare(double rate){
    sr=rate;at=0;fresh=true;
    for(auto& line:raw)std::fill_n(line,N,0.f);
    for(auto& line:ring)std::fill_n(line,2*N,0.f);
    for(int i=0;i<4;++i){
        bands[i]=Branch{};gain[i].reset(sr,.015);solo[i].reset(sr,.012);reduction[i]=0;
    }
    phase.reset(sr,.02);wet.reset(sr,.012);
 }
 void render(float* l,float* r,int count,const Settings& p,bool offline){
    juce::ScopedNoDenormals guard;
    int listen=offline||!p.on?-1:audition.load();
    auto smooth=[&](auto& v,float x){if(fresh)v.setCurrentAndTargetValue(x);else v.setTargetValue(x);};
    smooth(phase,p.linear?1:0);smooth(wet,p.on?1:0);
    double attack[4],release[4],threshold[4],limit[4];
    for(int i=0;i<4;i++){
        auto& v=p.band[i];bands[i].design(v[0],v[2],sr);
        smooth(gain[i],float(std::pow(10.,v[1]/20)));
        smooth(solo[i],listen==i?1:0);
        attack[i]=1-std::exp(-1000/(sr*v[5]));release[i]=1-std::exp(-1000/(sr*v[6]));
        threshold[i]=std::pow(10.,v[3]/20);limit[i]=std::pow(10.,-v[4]/20);
    }
    fresh=false;
    for(int j=0;j<count;++j){
        float x=l[j],y=r?r[j]:x;
        raw[0][at]=x;raw[1][at]=y;
        ring[0][at]=ring[0][at+N]=(x+y)*.5f;
        ring[1][at]=ring[1][at+N]=(x-y)*.5f;
        int d=(at+N-delay)%N;
        float delta[2]{},only[2]{},amount=0;
        float blend=phase.getNextValue(),mix=wet.getNextValue();
        for(int i=0;i<4;i++){
            auto& b=bands[i];auto& v=p.band[i];
            float g=gain[i].getNextValue(),s=solo[i].getNextValue(),signal[2]{};
            amount+=s;
            for(int c=0;c<2;++c){
                b.history[c][at]=float(b.filter(ring[c][at],c));
                if((c==0&&v[7]==2)||(c==1&&v[7]==1))continue;
                float out=b.history[c][d];
                if(blend>0&&(g!=1||s>0||v[4]>0))out+=blend*(b.fir(ring[c]+at+1)-out);
                signal[c]=out;
            }
            double peak=std::abs(signal[0])+std::abs(signal[1]);
            b.env+=(peak>b.env?attack[i]:release[i])*(peak-b.env);
            double dyn=v[4]>0&&b.env>threshold[i]?std::max(limit[i],std::sqrt(threshold[i]/b.env)):1.;
            if(j==count-1)reduction[i]=float(-20*std::log10(dyn));
            for(int c=0;c<2;++c){
                delta[c]+=float(g*dyn-1)*signal[c];only[c]+=s*signal[c];
            }
        }
        l[j]=(raw[0][d]+mix*(delta[0]+delta[1]))*(1-amount)+only[0]+only[1];
        if(r)r[j]=(raw[1][d]+mix*(delta[0]-delta[1]))*(1-amount)+only[0]-only[1];
        at=(at+1)%N;
    }
 }
};
