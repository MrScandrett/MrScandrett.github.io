#pragma once
#include "MixMeter.h"
#include <array>

// Four phases including the original samples. Blackman-windowed sinc.
struct LiveAnalysis {
    MixMeter k;
    double taps[3][32]{}, delay[2][64]{};
    int cursor=0, hop, used=0, slot=0, windows=0;
    struct Energy { double l=0,r=0,c=0,w=0; };
    Energy part, history[30]{};
    double moment=-INFINITY,shortTerm=-INFINITY,integral=-INFINITY;
    double rms[2]{-INFINITY,-INFINITY},rho=2,peak=0;
    double powers[1001]{}, total=0;
    unsigned counts[1001]{}, accepted=0;
    explicit LiveAnalysis(double rate):k(rate,false),hop(std::max(1,int(std::round(rate*.1)))){
        const double pi=std::acos(-1.);
        for(int p=0;p<3;++p){
            double norm=0;
            for(int i=0;i<32;++i){
                double x=i-15-(p+1)*.25;
                norm+=taps[p][i]=std::sin(pi*x)/(pi*x)*(.42+.5*std::cos(pi*x/16)+.08*std::cos(pi*x/8));
            }
            for(double& t:taps[p])t/=norm;
        }
    }
    static double db(double e){return e>1e-16?10*std::log10(e):-INFINITY;}
    void push(double l,double r){
        if(!std::isfinite(l)||!std::isfinite(r))l=r=0;
        cursor=(cursor+31)%32;
        for(int ch=0;ch<2;++ch){
            auto* line=delay[ch]+cursor;
            line[0]=line[32]=ch?r:l;
            peak=std::max(peak,std::abs(line[0]));
            for(auto& phase:taps){
                double v=0;
                for(int j=0;j<32;++j)v+=phase[j]*line[j];
                peak=std::max(peak,std::abs(v));
            }
        }
        part.l+=l*l;part.r+=r*r;part.c+=l*r;part.w+=k.push(l,r);
        if(++used<hop)return;
        history[slot]=part;slot=(slot+1)%30;used=0;part={};
        windows=std::min(30,windows+1);
        Energy sum;
        for(int i=1;i<=windows;++i){
            auto& v=history[(slot+30-i)%30];
            sum.w+=v.w;
            if(i<=4){sum.l+=v.l;sum.r+=v.r;sum.c+=v.c;}
            if(i==4){
                double e=sum.w/(4*hop);
                moment=db(e)-.691;
                // Bounded 0.1 LU histogram for the relative integrated gate.
                if(moment>=-70){
                    int b=std::clamp(int((moment+70)*10),0,1000);
                    powers[b]+=e;counts[b]++;total+=e;accepted++;
                    double gate=total/(10*accepted),power=0;unsigned n=0;
                    for(int j=0;j<=1000;++j)if(counts[j] && powers[j]>=gate*counts[j]){
                        power+=powers[j];n+=counts[j];
                    }
                    integral=n?db(power/n)-.691:-INFINITY;
                }
            }
        }
        if(windows==30)shortTerm=db(sum.w/(30*hop))-.691;
        double size=hop*std::min(4,windows);
        rms[0]=db(sum.l/size);rms[1]=db(sum.r/size);
        rho=sum.l*sum.r>1e-18?std::clamp(sum.c/std::sqrt(sum.l*sum.r),-1.,1.):2.;
    }
};
