#pragma once
#include "LiveAnalysis.h"

namespace studioEngineer {
// Return zero for no likely overlap. Inputs are dB bins above DC.
inline int maskingBin(const float* a,const float* b,int first,int last){
    if(first>last)return 0;
    const auto floor=[&](const float* x){
        return std::max(-65.f,*std::max_element(x+first,x+last+1)-24);
    };
    const float fa=floor(a),fb=floor(b);
    float best=-120;
    int result=0;
    for(int k=first;k<=last;++k){
        if(a[k]<fa||b[k]<fb||std::abs(a[k]-b[k])>10)continue;
        float score=std::min(a[k],b[k]);
        if(score>best){best=score;result=k;}
    }
    return result;
}

// One uninterrupted source. Feed each stereo frame exactly once, off the audio thread.
struct Listening {
    LiveAnalysis meter;
    int index=0;
    std::array<double,4> peaks{},samples{};
    double sample=0, truePeak=0, crest=0, previous=0;
    double lowShare=0, presenceShare=0, essShare=0, focusHz=0;
    bool transientLoss=false, invalid=false;
    explicit Listening(double rate):meter(rate){}
    void push(double l,double r){
        if(!std::isfinite(l)||!std::isfinite(r)){ invalid=true; l=r=0; }
        sample=std::max({sample,std::abs(l),std::abs(r)});
        meter.push(l,r);
        if(meter.used==0){
            peaks[index]=meter.peak;
            samples[index]=sample;
            truePeak=*std::max_element(peaks.begin(),peaks.end());
            const double top=*std::max_element(samples.begin(),samples.end());
            meter.peak=0;
            const double rms=std::max(meter.rms[0],meter.rms[1]);
            crest=std::max(0.,LiveAnalysis::db(top*top)-rms);
            transientLoss=rms>-55 && previous>10 && crest<5;
            previous=rms>-55?previous*.9+.1*crest:0;
            index=(index+1)%4;
            sample=0;
        }
    }
    // Linear power bins, including DC. Concentration is evidence, not source identification.
    void spectrum(const float* power,int bins,double spacing){
        double sum=0,low=0,voice=0,ess=0,peak=0;
        focusHz=0;
        for(int k=1;k<bins;++k){
            double hz=k*spacing,v=power[k];
            if(hz<20||hz>20000||!std::isfinite(v)||v<=0)continue;
            sum+=v;
            if(hz<150)low+=v;
            if(hz>=1500&&hz<4500)voice+=v;
            if(hz>=5000&&hz<10000)ess+=v;
            if(v>peak){peak=v;focusHz=hz;}
        }
        lowShare=presenceShare=essShare=0;
        if(sum<1e-8){focusHz=0;return;}
        lowShare=low/sum;presenceShare=voice/sum;essShare=ess/sum;
        if(peak<sum*.16)focusHz=0;
    }
    const char* cue(bool vocal)const{
        if(invalid)return "Invalid audio samples";
        if(truePeak>=1)return "Peak at or above full scale";
        if(meter.windows<4)return "Measuring...";
        if(meter.moment < -65)return "Quiet";
        if(meter.rho<-.2)return "Check cancellation in mono";
        if(truePeak>.89125)return "Less than 1 dB headroom";
        if(vocal && essShare>.28)return "Listen for sharp S sounds";
        if(vocal && presenceShare<.035)return "Check vocal clarity";
        if(lowShare>.65)return "Bass dominates";
        if(transientLoss)return "Check transient contrast";
        if(focusHz>0)return "Strong narrow peak";
        return "No current flag";
    }
};
}
