#pragma once
// Desk memories live only for the current project. Each move owns one parameter
// until another edit, an automation lane or a recording takes precedence.
struct SceneMotors
{
    struct Value {juce::String id; bool pan; double target,start=0,last=0;};
    std::vector<Value> slots[2],moves;
    juce::var project;
    double started=0;
    static double read(Session& s,int row,bool pan){
        return SongFile::number(s.at(row).json,pan?"pan":"volume",pan?0.:.8);
    }
    static bool free(Session& s,int row,bool pan){
        Session::Lane lane{{},pan?"pan":"volume",{}};
        return !bool(s.at(row).json["mixSafe"]) && !s.armed(row,lane) && !s.lanePoints(row,lane).size();
    }
    void sync(Session& s){
        if(project.getDynamicObject()!=s.song.project.getDynamicObject()){
            project=s.song.project; slots[0].clear();slots[1].clear();moves.clear();
        }
    }
    void choose(Session& s,int slot,bool store,double now){
        sync(s);
        if(s.isRecording() || s.pass.active())return;
        moves.clear();
        auto& memory=slots[slot];
        if(store || memory.empty()){
            memory.clear();
            for(int i=0;i<s.tracks.size();++i)
                for(bool pan:{false,true})
                    memory.push_back({s.at(i).json["id"].toString(),pan,read(s,i,pan)});
            return;
        }
        for(auto v:memory){
            const int i=s.trackWith(v.id);
            if(i<0 || !free(s,i,v.pan))continue;
            v.start=v.last=read(s,i,v.pan);
            if(v.start!=v.target)moves.push_back(v);
        }
        if(!moves.empty()){s.checkpoint();started=now;}
    }
    bool advance(Session& s,double now){
        sync(s);
        if(s.isRecording() || s.pass.active())moves.clear();
        if(moves.empty())return false;
        const double t=juce::jlimit(0.,1.,(now-started)/350.);
        const double ease=t*t*(3-2*t);
        for(auto it=moves.begin();it!=moves.end();){
            auto& v=*it;
            const int i=s.trackWith(v.id);
            if(i<0 || !free(s,i,v.pan) || read(s,i,v.pan)!=v.last){
                it=moves.erase(it);continue;
            }
            v.last=t>=1?v.target:v.start+ease*(v.target-v.start);
            s.sceneLevel(i,v.pan,v.last);
            ++it;
        }
        if(t>=1)moves.clear();
        return true;
    }
};
