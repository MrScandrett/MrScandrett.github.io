#pragma once
#include "Common.h"

struct MonitorProfile {
    struct Band { double hz,db,q; };
    Band bands[5]{{65,0,1},{180,0,1},{900,0,1},{3200,0,1},{8500,0,1}};
    double trim=0,cross=0;
    bool enabled=false;
    double attenuation()const{
        double db=trim;
        for(auto& b:bands)db-=std::max(0.,b.db);
        return db;
    }
};

struct MonitorCorrection {
    struct Bell {
        double b0=1,b1=0,b2=0,a1=0,a2=0,z1[2]{},z2[2]{};
        void set(MonitorProfile::Band b,double rate){
            if(!b.db||b.hz>=rate*.49)return;
            double w=juce::MathConstants<double>::twoPi*b.hz/rate;
            double a=std::pow(10.,b.db/40),alpha=std::sin(w)/(2*b.q),d=1+alpha/a;
            b0=(1+alpha*a)/d;b1=a1=-2*std::cos(w)/d;b2=(1-alpha*a)/d;a2=(1-alpha/a)/d;
        }
        float run(float x,int c){
            double y=b0*x+z1[c];z1[c]=b1*x-a1*y+z2[c];z2[c]=b2*x-a2*y;
            return float(y);
        }
    };
    struct Path {
        Bell eq[5];
        float amount=0,alpha=0,side=0,gain=1;
        bool bypass=true;
        void configure(const MonitorProfile& p,double rate){
            *this=Path{};
            if(!p.enabled)return;
            bypass=false;
            gain=float(std::pow(10.,p.attenuation()/20));
            for(int i=0;i<5;i++)eq[i].set(p.bands[i],rate);
            amount=float(p.cross*.01);
            alpha=float(1-std::exp(-juce::MathConstants<double>::twoPi*700/rate));
        }
        void run(float& l,float& r){
            if(bypass)return;
            l*=gain;r*=gain;
            for(auto& b:eq){l=b.run(l,0);r=b.run(r,1);}
            side+=alpha*((l-r)-side);
            l-=amount*side;r+=amount*side;
        }
    };
    // Profile writes use the device callback lock. Audio paths have no heap state.
    MonitorProfile slots[3];
    unsigned revisions[3]{};
    std::atomic<int> selected{0};
    Path paths[2];
    double rate=48000;
    int current=0,remaining=0,length=720,seen=-1;
    unsigned revision=0;
    void set(int index,const MonitorProfile& p){slots[index]=p;++revisions[index];}
    void prepare(double sr){
        rate=sr;length=std::max(1,int(sr*.015));remaining=0;
        seen=selected.load();revision=revisions[seen];paths[current].configure(slots[seen],rate);
    }
    bool begin(){
        int slot=selected.load();
        if(!remaining&&(seen!=slot||revision!=revisions[slot])){
            seen=slot;revision=revisions[slot];
            paths[1-current].configure(slots[slot],rate);
            if(!paths[current].bypass||!paths[1-current].bypass)remaining=length;
        }
        return remaining||!paths[current].bypass;
    }
    void process(float& l,float& r){
        float u=l,v=r;
        paths[current].run(l,r);
        if(remaining){
            paths[1-current].run(u,v);
            float f=1-float(--remaining)/length;
            l+=f*(u-l);r+=f*(v-r);
            if(!remaining)current=1-current;
        }
    }
};
