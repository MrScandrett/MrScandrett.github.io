#pragma once
#include <algorithm>
#include <cmath>
#include <vector>

// Streaming stereo 4x Blackman-windowed sinc. Fractional peaks lag by 15–16 frames.
struct TruePeak {
    double taps[3][32]{}, delay[2][64]{};
    int cursor=0;
    TruePeak(){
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
    double push(double l,double r){
        double peak=0;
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
        return peak;
    }
    double tail() const {
        auto copy=*this;
        double peak=0;
        for(int i=0;i<31;++i) peak=std::max(peak,copy.push(0,0));
        return peak;
    }
};

// Offline envelope at ~1 ms resolution. Keep both endpoints of each
// interval below its required gain, including the FIR delay across bins.
class PeakEnvelope {
    TruePeak detector;
    std::vector<double> gain{1,1};
    size_t frames=0, step;
    double ceiling;
    void constrain(double peak,size_t frame){
        if(peak<=ceiling)return;
        for(size_t i=(frame>16?frame-16:0)/step;i<=frame/step+1;++i)
            gain[i]=std::min(gain[i],ceiling/peak);
    }
public:
    PeakEnvelope(double rate,double db):step(std::max(1,int(std::round(rate*.001)))),ceiling(std::pow(10.,(db-.02)/20)){}
    void push(double l,double r){
        if(frames/step+1>=gain.size())gain.push_back(1);
        constrain(detector.push(l,r),frames++);
    }
    void prepare(){
        if(!frames)return;
        constrain(detector.tail(),frames-1);
        // Five millisecond lookahead and 80 ms exponential recovery.
        const auto required=gain;
        for(size_t i=gain.size();i-->0;)
            for(size_t j=1;j<5 && j<=i;++j)
                gain[i-j]=std::min(gain[i-j],required[i]+(1-required[i])*j/5.);
        const double release=std::exp(-1./80);
        for(size_t i=1;i<gain.size();++i)
            gain[i]=std::min(gain[i],1-(1-gain[i-1])*release);
    }
    double at(size_t frame)const{
        const auto i=frame/step;
        return gain[i]+(gain[i+1]-gain[i])*double(frame%step)/step;
    }
};
