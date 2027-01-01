#pragma once
#include "MonitorProfile.h"

// Monitor-only translation models. Each path has independent filter and room history.
struct ListeningEnvironment {
    struct Model {
        double low=50,high=18000,width=100,focus=1000,gain=0,room=0,delay=12;
        bool enabled=false;
    };
    struct Path {
        MonitorCorrection::Bell hp,lp,bell;
        std::array<std::array<float,32768>,2> history{};
        int pos=0,valid=0,taps[3]{};
        float width=1,wet=0,trim=1;
        bool bypass=true;
        static void cutoff(MonitorCorrection::Bell& b,double rate,double hz,bool highPass){
            double w=juce::MathConstants<double>::twoPi*std::min(hz,.47*rate)/rate;
            double c=std::cos(w),a=std::sin(w)/std::sqrt(2.),d=1+a;
            b={};b.b0=b.b2=(1+(highPass?c:-c))/(2*d);b.b1=(highPass?-2:2)*b.b0;
            b.a1=-2*c/d;b.a2=(1-a)/d;
        }
        void prepare(const Model& p,double rate){
            valid=pos=0;bypass=!p.enabled;if(bypass)return;
            cutoff(hp,rate,p.low,true);cutoff(lp,rate,p.high,false);
            bell={};bell.set({p.focus,p.gain,.85},rate);
            trim=float(std::pow(10.,-std::max(0.,p.gain)/20));
            width=float(p.width*.01);wet=float(p.room*.01);
            for(int i=0;i<3;++i)taps[i]=std::clamp(int(rate*p.delay*.001*(1+i*.67)),1,32767);
        }
        void run(float& l,float& r){
            if(bypass)return;
            float mid=(l+r)*.5f,side=(l-r)*.5f*width;
            float z[2]{mid+side,mid-side};
            for(int c=0;c<2;++c){
                z[c]=bell.run(lp.run(hp.run(z[c]*trim,c),c),c);
                history[c][pos]=z[c];
            }
            if(wet>0){
                for(int c=0;c<2;++c){
                    float reflected=0;
                    for(int j=0;j<3;++j)if(valid>=taps[j])
                        reflected+=(j==0?.5f:j==1?.3f:.2f)*history[(j==1||width==0)?c:1-c][(pos+32768-taps[j])%32768];
                    z[c]+=wet*(reflected-z[c]);
                }
                pos=(pos+1)%32768;valid=std::min(valid+1,32768);
            }
            l=z[0];r=z[1];
        }
    };
    Model requested;
    std::unique_ptr<Path[]> paths=std::make_unique<Path[]>(2);
    double rate=48000;
    unsigned revision=0,seen=0;
    int current=0,left=0,length=1200;
    void set(Model m){requested=m;++revision;}
    void prepare(double sr){
        rate=sr;left=0;length=std::max(1,int(sr*.025));seen=revision;
        paths[current].prepare(requested,rate);
    }
    bool begin(){
        if(!left&&seen!=revision){
            seen=revision;paths[1-current].prepare(requested,rate);
            if(!paths[current].bypass||requested.enabled)left=length;
        }
        return left||!paths[current].bypass;
    }
    void process(float& l,float& r){
        float u=l,v=r;paths[current].run(l,r);
        if(left){
            paths[1-current].run(u,v);
            float x=1.f-float(--left)/length;
            l+=x*(u-l);r+=x*(v-r);
            if(!left)current=1-current;
        }
    }
};
