// SpectrumPanel owns the buffers. The device never retains them across a session change.
std::unique_ptr<EngineerAudition> preview;
juce::TextButton saveA{"Capture A"},saveB{"Capture B"},hearA{"Hear A"},hearB{"Hear B"},live{"Live"},reject{"Undo selected"};
juce::ComboBox adjustments;
juce::Label comparisonStatus;
const juce::CriticalSection& audioLock(){
    return session.getEngine().getDeviceManager().deviceManager.getAudioCallbackLock();
}
void detachPreview(){
    if(!preview)return;
    {
        juce::ScopedLock guard(audioLock());
        if(session.monitorOut->audition==preview.get())session.monitorOut->audition=nullptr;
    }
    preview.reset();
}
~SpectrumPanel() override {stopTimer();detachPreview();}
void refreshHistory(){
    adjustments.clear(juce::dontSendNotification);
    int i=0;
    for(auto& c:conversation.changes){
        juce::String label(c.after.label);
        auto show=[&](double v){
            if(c.after.unit=="gain")return v>0?juce::String(20*std::log10(v),2)+" dB":juce::String("off");
            return juce::String(v,2)+" "+juce::String(c.after.unit);
        };
        adjustments.addItem(label+"   "+show(c.prior)+" → "+show(c.after.value),++i);
    }
    adjustments.setSelectedId(i,juce::dontSendNotification);
    reject.setEnabled(i>0);
}
void audition(int side,bool capture){
    sync();
    auto& out=*session.monitorOut;
    if(side>=0 && (!session.isPlaying()||session.isRecording())){
        reply.setText("Start playback first. Audition is disabled while recording.",juce::dontSendNotification);
        return;
    }
    if(!preview)preview=std::make_unique<EngineerAudition>(out.feed->rate.load());
    bool ok=false;
    {
        juce::ScopedLock guard(audioLock());
        if(!out.reference){
            out.audition=preview.get();
            ok=capture?preview->capture(side):preview->select(side);
        }
    }
    reply.setText(!ok?"Return to Live, close Reference Studio and capture both passages above −65 LUFS.":
                  capture?"Capturing the next 3 seconds of the master. Repeat the same passage for comparison.":
                  side<0?"Listening to the live mix.":"Matched loop. Transport continues. Live returns to the session.",
                  juce::dontSendNotification);
}
void comparisonTick(){
    juce::String status="Capture A before edits, B after. Play the same 3 seconds for both.";
    if(preview){
        int target;
        {juce::ScopedLock guard(audioLock());target=preview->target;}
        auto level=[&](int i)->juce::String{
            if(preview->recording==i)return "capturing…";
            float v=preview->loudness[i];
            return v<=-65?juce::String("empty / quiet"):juce::String(v,1)+" LUFS";
        };
        status="A  "+level(0)+"     B  "+level(1)+(preview->ready()?"     Matched to quieter clip":"");
        hearA.setToggleState(target==0,juce::dontSendNotification);
        hearB.setToggleState(target==1,juce::dontSendNotification);
        live.setToggleState(target<0,juce::dontSendNotification);
    }
    comparisonStatus.setText(status,juce::dontSendNotification);
}
void setupComparison(){
    int x=22;
    for(auto* button:{&saveA,&saveB,&hearA,&hearB,&live}){
        addAndMakeVisible(button);button->setBounds(x,609,94,27);x+=101;
    }
    saveA.onClick=[this]{audition(0,true);};
    saveB.onClick=[this]{audition(1,true);};
    hearA.onClick=[this]{audition(0,false);};
    hearB.onClick=[this]{audition(1,false);};
    live.onClick=[this]{audition(-1,false);};
    addAndMakeVisible(comparisonStatus);comparisonStatus.setBounds(18,638,740,23);
    addAndMakeVisible(adjustments);adjustments.setBounds(22,666,586,28);
    adjustments.setName("Engineer adjustment history");
    adjustments.setTextWhenNothingSelected("Engineer changes appear here");
    addAndMakeVisible(reject);reject.setBounds(618,666,138,28);
    reject.onClick=[this]{
        sync();
        int i=adjustments.getSelectedItemIndex();
        if(i<0||i>=int(conversation.changes.size()))return;
        const auto track=conversation.changes[i].after.track;
        auto change=conversation.changes[i];
        auto count=conversation.changes.size();
        auto result=conversation.reject(size_t(i),session.engineerParameters(&track),
            [this](const auto& p,double v){return session.engineerSet(p,v);});
        if(conversation.changes.size()<count)
            std::erase_if(previousMix,[&](auto& m){return m.from.sameTarget(change.after)&&m.from.value==change.after.value&&m.to==change.prior;});
        reply.setText(juce::String(result),juce::dontSendNotification);
        refreshHistory();
    };
    refreshHistory();comparisonTick();
}
