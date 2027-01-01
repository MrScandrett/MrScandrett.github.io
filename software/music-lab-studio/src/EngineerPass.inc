// Message-thread observation of the mixer's own readings. No second meter client.
std::vector<studioEngineer::Measurement> observations;
std::vector<studioEngineer::Move> previousMix;
studioEngineer::Mode mode=studioEngineer::Mode::balance;
double began=0,lastMeter=0;
juce::TextButton startMix{"Starting mix"},undoMix{"Undo mix"};

void mixMessage(juce::String text){reply.setText(text,juce::dontSendNotification);}
void cancelMix(juce::String text){
    observations.clear();
    startMix.setButtonText("Starting mix");
    mixMessage(text);
}
bool mixBusy()const{
    if(session.isRecording()||session.isExporting()||session.pass.active())return true;
    for(auto* t:session.tracks)if((bool)t->json["solo"])return true;
    return false;
}
std::vector<studioEngineer::Measurement> mixInputs(){
    std::vector<studioEngineer::Measurement> result;
    std::set<int> buses;
    for(int i=0;i<session.tracks.size();++i)buses.insert(session.output(i));
    std::set<std::string> seen;
    for(int i=0;i<=session.tracks.size();++i){
        const bool master=i==session.tracks.size();
        const auto& t=session.at(master?Session::masterIndex:i);
        const auto id=master?std::string("master"):"track/"+t.json["id"].toString().toStdString();
        if(id=="track/"||!seen.insert(id).second)return {};
        const Session::Lane lane{{},"volume",{}};
        bool locked=conversation.locks.count(id)||(!master && (buses.count(i)||t.isArmed()||
            (bool)t.json["mute"]||session.armed(i,lane)||session.lanePoints(i,lane).size()>0));
        const auto label=t.json["name"].toString().toStdString()+" / Volume";
        double gain=master?session.masterVolume():SongFile::number(t.json,"volume",.8);
        result.push_back({{id,"mix","volume",label,"gain",gain,0,1.2,locked},-120,{}});
    }
    return result;
}
void beginMix(studioEngineer::Mode requested){
    sync();
    if(!observations.empty()){cancelMix("Cancelled. No faders changed.");return;}
    if(!session.isPlaying()||mixBusy()){mixMessage("Play a representative section with solo, recording and automation writing off.");return;}
    observations=mixInputs();
    if(observations.empty()){mixMessage("Missing or duplicate track IDs. No changes.");return;}
    mode=requested;began=juce::Time::getMillisecondCounterHiRes();
    lastMeter=session.masterLevels.lastRead;
    startMix.setButtonText("Cancel mix");
    mixMessage("Listening for 3 seconds. Keep playing. Click Cancel mix to stop.");
}
// Preflight the entire group before taking one history checkpoint.
bool commitMoves(const std::vector<studioEngineer::Move>& moves){
    if(moves.empty()||mixBusy())return false;
    auto current=mixInputs();
    std::vector<int> rows;
    for(auto& m:moves){
        int index=-1;
        for(int i=0;i<int(current.size());++i){
            auto& p=current[i].fader;
            if(!p.sameTarget(m.from))continue;
            if(p.locked||p.value!=m.from.value||p.label!=m.from.label||
               !std::isfinite(m.to)||m.to<0||m.to>p.high)return false;
            index=i;
        }
        if(index<0)return false;
        rows.push_back(index);
    }
    session.checkpoint();
    for(size_t i=0;i<moves.size();++i){
        if(rows[i]==session.tracks.size())session.setMasterVolume(moves[i].to);
        else session.setVolume(rows[i],moves[i].to);
    }
    session.controlDone();
    return true;
}
void restoreMix(){
    if(!observations.empty()){cancelMix("Cancelled measurement.");return;}
    if(previousMix.empty()){mixMessage("No Engineer mix to restore.");return;}
    if(!commitMoves(previousMix)){mixMessage("Mix changed or locked. Use Undo selected for individual moves.");return;}
    for(auto& m:previousMix){
        auto& list=conversation.changes;
        auto it=std::find_if(list.rbegin(),list.rend(),[&](const auto& c){
            return c.after.sameTarget(m.from)&&c.after.value==m.from.value&&c.prior==m.to;
        });
        if(it!=list.rend())list.erase(std::next(it).base());
    }
    previousMix.clear();conversation.have=false;refreshHistory();
    mixMessage("Restored the previous fader balance.");
}
void mixTick(){
    if(observations.empty())return;
    if(!session.isPlaying()||mixBusy()||int(observations.size())!=session.tracks.size()+1){
        cancelMix("Playback or session changed. No mix applied.");return;
    }
    const double elapsed=juce::Time::getMillisecondCounterHiRes()-began;
    if(lastMeter!=session.masterLevels.lastRead){
        lastMeter=session.masterLevels.lastRead;
        for(int i=0;i<session.tracks.size();++i)observations[i].read(session.at(i).levels.instantDb);
        observations.back().read(session.masterLevels.instantDb);
    }
    if(elapsed<3000)return;
    auto now=mixInputs();
    if(now.size()!=observations.size()){cancelMix("Tracks changed. Try again.");return;}
    for(size_t i=0;i<now.size();++i){
        auto& a=observations[i].fader;
        auto& b=now[i].fader;
        if(!a.sameTarget(b)||a.value!=b.value||a.locked!=b.locked||a.label!=b.label){
            cancelMix("Balance changed while listening. Your edits take priority.");return;
        }
    }
    auto moves=studioEngineer::plan(observations,mode);
    if(moves.empty()){cancelMix("No eligible changes. Check playback, locks and vocal track names.");return;}
    if(!commitMoves(moves)){cancelMix("Controls changed. No mix applied.");return;}
    previousMix.clear();conversation.have=false;
    for(auto& m:moves){
        auto after=m.from;after.value=m.to;
        previousMix.push_back({after,m.from.value});
        if(conversation.changes.size()>=32)conversation.changes.erase(conversation.changes.begin());
        conversation.changes.push_back({after,m.from.value});
    }
    refreshHistory();
    cancelMix(juce::String(int(moves.size()))+" faders adjusted. Review below or choose Undo mix.");
}
