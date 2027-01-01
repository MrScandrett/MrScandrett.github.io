#pragma once
#include "EngineerCommands.h"

namespace studioEngineer {
enum class Mode { balance, stage, vocal, headroom };
struct Measurement {
    Parameter fader;
    double peak=-120;
    std::vector<double> active;
    void read(double db){
        if(!std::isfinite(db)||db < -55)return;
        peak=std::max(peak,db);
        active.push_back(db);
    }
    double typical()const{
        auto sorted=active;
        std::sort(sorted.begin(),sorted.end());
        return sorted.empty()?-120:sorted[sorted.size()*3/4];
    }
};
struct Move {Parameter from; double to;};
inline bool lead(const std::string& label){
    const auto name=words(label.substr(0,label.rfind(" / ")));
    return (name.find("vocal")!=std::string::npos||name=="vox"||name=="lead vox")
        && name.find("back")==std::string::npos && name.find("harmony")==std::string::npos
        && name.find("bgv")==std::string::npos;
}
// Compare active peak envelopes, not integrated loudness. Avoid chasing rests and isolated hits.
inline std::vector<Move> plan(const std::vector<Measurement>& inputs,Mode mode){
    std::vector<double> levels;
    double master=-120;
    for(auto& t:inputs){
        if(t.fader.track=="master")master=t.peak;
        else if(!t.fader.locked && t.active.size()>=5)levels.push_back(t.typical());
    }
    if(master < -55)return {};
    std::sort(levels.begin(),levels.end());
    auto n=levels.size();
    const double centre=n?(levels[n/2]+levels[(n-1)/2])*.5:0;
    std::vector<Move> result;
    for(auto& t:inputs){
        const auto& f=t.fader;
        if(f.locked||f.value<=0||!std::isfinite(f.value)||t.active.empty())continue;
        double delta=0;
        if(f.track=="master"){
            if(mode==Mode::vocal)continue;
            delta=std::clamp(-6.-master,-6.,0.);
        }else{
            if(mode==Mode::headroom||t.active.size()<5)continue;
            if(mode==Mode::stage)delta=std::clamp(-12.-t.peak,-4.,2.);
            else{
                if(n<2)continue;
                const bool voice=lead(f.label);
                if(mode==Mode::vocal&&!voice)continue;
                const double target=centre+(voice?2.:0.);
                delta=std::clamp((target-t.typical())*.45,-3.,2.);
                // Preserve transient space, especially on drums.
                if(t.peak-t.typical()>8)delta=std::min(delta,0.);
            }
            delta=std::min(delta,std::max(-4.,-4.-t.peak));
            if(master>-6)delta=std::min(delta,0.);
        }
        const double to=std::min(f.high,f.value*std::pow(10.,delta/20.));
        if(to>0&&std::abs(20*std::log10(to/f.value))>=.35)result.push_back({f,to});
    }
    return result;
}
}
