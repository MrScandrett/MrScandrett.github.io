#pragma once
#include "Common.h"
struct AdvancedDynamics {
    static constexpr int count=25;
    // Threshold, ratio, attack, release, makeup for each of three bands.
    // Then crossovers, sidechain, transient controls, de-esser and wet mix.
    struct Settings {
        bool on=false;
        double v[count]{-22,1,25,180,0, -20,1,12,130,0, -22,1,5,90,0,
                         180,3400,0,20000,0,0,6500,-28,0,100};
    };
    static double low(int i){
        static constexpr double b[]{-60,1,.1,10,-12},g[]{50,1200,0,2000,-12,-12,2500,-65,0,0};
        return i<15?b[i%5]:g[i-15];
    }
    static double high(int i){
        static constexpr double b[]{0,20,200,1500,12},g[]{800,12000,1000,20000,12,12,12000,0,18,100};
        return i<15?b[i%5]:g[i-15];
    }
    struct Pole {
        double z=0;
        double lowpass(double x,double a){double v=(x-z)*a;double y=z+v;z=y+v;return y;}
    };
    struct Channel{
        Pole low,high,hp,lp;
        double s1=0,s2=0;
        double ess(double x,double b,double a1,double a2){
            double y=b*x+s1;s1=-a1*y+s2;s2=-b*x-a2*y;return y;
        }
    } ch[2];
    double rate=48000,env[3]{},fast=0,slow=0,sibilance=0;
    std::atomic<float> reduction[4]{};
    juce::SmoothedValue<double> mix,trim[3],punch,body;
    bool fresh=true;
    void prepare(double sr){
        rate=sr;fresh=true;fast=slow=sibilance=0;
        for(auto& c:ch)c={};
        for(auto& f:keyLow)f={};for(auto& f:keyHigh)f={};
        for(auto& e:env)e=0;
        for(auto& v:reduction)v=0;
        for(auto& v:trim)v.reset(rate,.012);
        mix.reset(rate,.012);punch.reset(rate,.012);body.reset(rate,.012);
    }
    void render(float* l,float* r,int n,const Settings& p){
        juce::ScopedNoDenormals guard;
        auto v=p.v;
        auto pole=[&](double hz){double t=std::tan(juce::MathConstants<double>::pi*std::min(hz,.47*rate)/rate);return t/(1+t);};
        auto ms=[&](double t){return 1-std::exp(-1000/(t*rate));};
        auto amp=[](double db){return std::pow(10.,db*.05);};
        auto smooth=[&](auto& sm,double x){if(fresh)sm.setCurrentAndTargetValue(x);else sm.setTargetValue(x);};
        const double low=pole(v[15]),high=pole(v[16]),hp=pole(v[17]),lp=pole(v[18]);
        const double w=juce::MathConstants<double>::twoPi*std::min(v[21],.46*rate)/rate;
        const double alpha=std::sin(w)/3.6,b=alpha/(1+alpha),a1=-2*std::cos(w)/(1+alpha),a2=(1-alpha)/(1+alpha);
        const double ea=ms(.6),er=ms(75),fa=ms(.45),fr=ms(14),sa=ms(24),sr=ms(145);
        double attack[3],release[3],threshold[3],slope[3];
        for(int i=0;i<3;i++){
            int k=i*5;attack[i]=ms(v[k+2]);release[i]=ms(v[k+3]);
            threshold[i]=amp(v[k]);slope[i]=1/v[k+1]-1;smooth(trim[i],amp(v[k+4]));
        }
        smooth(mix,p.on?v[24]*.01:0);smooth(punch,v[19]);smooth(body,v[20]);fresh=false;
        double essThreshold=amp(v[22]),floor=amp(-v[23]);
        auto follow=[](double& state,double x,double up,double down){state+=(x>state?up:down)*(x-state);};
        for(int j=0;j<n;j++){
            double input[2]{l[j],r?r[j]:l[j]},part[2][3],key[2],processed[2],ess[2];
            // Complementary differences sum to the undelayed input at unity.
            for(int c=0;c<2;c++){
                auto& h=ch[c];auto x=input[c];
                double bass=h.low.lowpass(x,low),below=h.high.lowpass(x,high);
                part[c][0]=bass;part[c][1]=below-bass;part[c][2]=x-below;
                double k=x-h.hp.lowpass(x,hp);
                if(v[17]==0){h.hp.z=0;k=x;}
                double cut=h.lp.lowpass(k,lp);
                key[c]=v[18]>=20000?k:cut;
                processed[c]=x;
            }
            // Apply the same crossover network to the filtered detector only.
            double detect[2][3];
            for(int c=0;c<2;c++){
                double bass=keyLow[c].lowpass(key[c],low),below=keyHigh[c].lowpass(key[c],high);
                detect[c][0]=bass;detect[c][1]=below-bass;detect[c][2]=key[c]-below;
            }
            for(int i=0;i<3;i++){
                double peak=std::max(std::abs(detect[0][i]),std::abs(detect[1][i]));
                follow(env[i],peak,attack[i],release[i]);
                double gain=slope[i]!=0&&env[i]>threshold[i]?std::pow(env[i]/threshold[i],slope[i]):1.;
                if(j==n-1)reduction[i]=float(-20*std::log10(gain));
                double delta=gain*trim[i].getNextValue()-1;
                for(int c=0;c<2;c++)processed[c]+=part[c][i]*delta;
            }
            double peak=std::max(std::abs(processed[0]),std::abs(processed[1]));
            follow(fast,peak,fa,fr);follow(slow,peak,sa,sr);
            double edge=std::clamp((fast-slow)/(fast+1.e-6),0.,1.);
            double shape=punch.getNextValue()*edge+body.getNextValue()*(1-edge);
            double scale=shape==0?1:amp(shape);
            for(int c=0;c<2;c++){
                processed[c]*=scale;ess[c]=ch[c].ess(processed[c],b,a1,a2);
            }
            follow(sibilance,std::max(std::abs(ess[0]),std::abs(ess[1])),ea,er);
            double de=v[23]>0&&sibilance>essThreshold?std::max(floor,essThreshold/sibilance):1;
            if(j==n-1)reduction[3]=float(-20*std::log10(de));
            double wet=mix.getNextValue();
            for(int c=0;c<(r?2:1);c++){
                double y=processed[c]+ess[c]*(de-1);
                (c?r:l)[j]=float(input[c]+wet*(y-input[c]));
            }
        }
    }
    Pole keyLow[2],keyHigh[2];
};
