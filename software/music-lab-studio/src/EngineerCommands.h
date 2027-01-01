#pragma once
#include "EngineerRegistry.h"
#include <algorithm>
#include <cctype>
#include <regex>
#include <set>

namespace studioEngineer {
inline std::string words(std::string s){
    std::string out;
    for(unsigned char c:s){
        if(std::isspace(c)){if(!out.empty()&&out.back()!=' ')out+=' ';}
        else out+=char(std::tolower(c));
    }
    if(!out.empty()&&out.back()==' ')out.pop_back();
    return out;
}
struct Target { std::string id,name; };
struct Request {
    std::string track,device,key,error;
    double amount=0;
    bool relative=false,db=false;
};
inline Request parse(std::string text,const std::vector<Target>& tracks,std::string selected){
    Request r;
    r.track=selected;
    text=words(text);
    size_t longest=0;
    bool ambiguous=false;
    for(auto& t:tracks){
        auto name=words(t.name);
        if(name.empty()||name.size()<longest||text.find(name+" ")!=0)continue;
        ambiguous=name.size()==longest;
        longest=name.size();
        r.track=t.id;
    }
    if(ambiguous){r.error="Duplicate name. Select A and omit the name.";return r;}
    if(longest)text.erase(0,longest+1);
    r.device="mix";r.key="volume";
    static const std::regex level(R"(^(?:(volume|trim|bass|mids|treble|send a|send b) )?(up|down|to|raise|lower|boost|cut|set to) (?:by )?([+-]?[0-9]{1,3}(?:\.[0-9]{1,3})?)(?: ?db)?$)");
    static const std::regex pan(R"(^pan (left|right) ([0-9]{1,3})%?$)");
    std::smatch m;
    if(text=="louder"||text=="quieter")text=text=="louder"?"up 1":"down 1";
    if(text=="bring forward"||text=="bring it forward")text="up 1.5";
    if(text=="less muddy"||text=="less mud")text="mids down 1.5";
    if(text=="warmer")text="bass up 1";
    if(text=="more air")text="treble up 1";
    if(text=="lock"||text=="unlock"||text=="leave it alone"||text=="leave alone"){
        r.device="policy";r.key=text=="unlock"?"unlock":"lock";
    }else if(text=="pan center"||text=="center")r.key="pan";
    else if(std::regex_match(text,m,pan)){
        r.key="pan";r.amount=std::stoi(m[2].str())*(m[1]=="left"?-.01:.01);
    }else if(std::regex_match(text,m,level)){
        const auto control=m[1].str(),op=m[2].str();
        if(control=="send a"||control=="send b")r.key=control=="send a"?"sendA":"sendB";
        else if(!control.empty()&&control!="volume"){
            r.device="strip";
            r.key=control=="bass"?"lo":control=="treble"?"hi":control=="mids"?"mid":"trim";
        }
        r.db=r.device=="mix";
        r.relative=op!="to"&&op!="set to";
        r.amount=std::stod(m[3].str());
        if(r.relative&&r.amount<0)r.error="Use a positive amount with up or down.";
        if(op=="down"||op=="lower"||op=="cut")r.amount=-r.amount;
    }else r.error="Try up 1 dB, pan left 20, bass down 1, or help.";
    return r;
}

struct Conversation {
    std::set<std::string> locks;
    struct Change { Parameter after; double prior; };
    std::vector<Change> changes;
    Parameter last{};
    std::string reject(size_t i,const std::vector<Parameter>& params,
                       const std::function<Result(const Parameter&,double)>& write){
        if(i>=changes.size())return "Choose an adjustment.";
        auto change=changes[i];
        if(locks.count(change.after.track))return "Channel locked.";
        for(size_t j=i+1;j<changes.size();++j)
            if(changes[j].after.sameTarget(change.after))return "Undo the newer move on that control first.";
        for(auto& p:params)if(p.sameTarget(change.after)&&!p.locked&&p.value==change.after.value&&p.label==change.after.label){
            if(write(change.after,change.prior)!=Result::applied)return "Control busy or changed. Nothing undone.";
            changes.erase(changes.begin()+i);
            if(last.sameTarget(p))have=false;
            return "Restored "+p.label;
        }
        return "Control changed, missing or automated. Nothing undone.";
    }
    double before=0;
    bool have=false;
    std::string run(const Request& r,const std::vector<Parameter>& params,
                    const std::function<Result(const Parameter&,double)>& write){
        if(!r.error.empty())return r.error;
        if(r.device=="policy"){
            if(r.key=="lock")locks.insert(r.track);else locks.erase(r.track);
            return r.key=="lock"?"Channel locked for Studio Engineer.":"Channel unlocked.";
        }
        const bool follow=r.device=="follow";
        if(follow&&!have)return "No previous adjustment.";
        const Parameter* p=nullptr;
        for(auto& item:params){
            if(follow?!item.sameTarget(last):item.track!=r.track||item.device!=r.device||item.key!=r.key)continue;
            if(p)return "Ambiguous control.";
            p=&item;
        }
        if(!p)return "Control unavailable on this channel.";
        if(locks.count(p->track)||p->locked)return "Locked or automated. No change.";
        if(follow&&(p->value!=last.value||p->label!=last.label))return "Control moved since the last command.";
        double v=r.amount;
        if(follow){
            v=r.key=="undo"?before:(p->unit=="gain"?std::sqrt(before*p->value):(before+p->value)*.5);
        }else{
            if(r.db)v=std::pow(10.,v/20.);
            if(r.relative)v=r.db?p->value*v:p->value+v;
        }
        if(!std::isfinite(v)||v<p->low||v>p->high)return "Outside the control range. No change.";
        if(v==p->value)return "No change. For a silent send, use send A to -18 dB.";
        auto result=write(*p,v);
        if(result==Result::busy)return "Wait until recording, automation or export ends.";
        if(result!=Result::applied)return "Control unavailable or changed. Try again.";
        if(!follow)before=p->value;
        last=*p;last.value=v;have=!follow||r.key!="undo";
        if(!follow){
            if(changes.size()>=32)changes.erase(changes.begin());
            changes.push_back({last,before});
        }else if(!changes.empty()){
            if(have)changes.back().after=last;
            else changes.pop_back();
        }
        const bool gain=p->unit=="gain";
        const double shown=gain&&v>0?20*std::log10(v):v;
        const auto number=std::to_string(std::round(shown*100)/100);
        return p->label+"   "+(gain&&v==0?"off":number.substr(0,number.find('.')+3)+" "+(gain?"dB":p->unit));
    }
};
}
