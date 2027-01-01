#pragma once
#include "SpectrumAnalysis.h"
#include "EngineerAnalysis.h"
#include "EngineerMix.h"

// Each cursor follows one existing spectrum feed. Drop history on gaps or rate changes.
struct EngineerCursor {
    std::unique_ptr<studioEngineer::Listening> reading;
    unsigned long long end=0;
    int rate=0;
    void update(const SpectrumTrace& trace){
        if(!trace.ready){reading.reset();return;}
        auto& feed=*trace.source;
        const auto next=trace.last;
        if(!reading || rate!=trace.rate || next-end>SpectrumFeed::N){
            rate=trace.rate;
            reading=std::make_unique<studioEngineer::Listening>(rate);
            end=next-SpectrumFeed::N;
        }
        for(;end<next;++end){
            const auto i=end%SpectrumFeed::capacity;
            reading->push(feed.data[0][i].load(std::memory_order_relaxed),
                          feed.data[1][i].load(std::memory_order_relaxed));
        }
        if(feed.end.load()-next>=SpectrumFeed::N){reading.reset();return;}
        reading->spectrum(trace.power.data(),int(trace.power.size()),trace.hz(1));
    }
};

struct SpectrumPanel final : juce::Component,private juce::Timer {
    EngineerCursor primary,comparison;
    studioEngineer::Conversation conversation;
    juce::TextEditor commandLine;
    juce::TextButton applyButton{"Run"};
    juce::Label reply;
    #include "EngineerPass.inc"
    #include "EngineerComparison.inc"
    void submit(){
        using namespace studioEngineer;
        const auto text=words(commandLine.getText().toStdString());
        if(text.empty())return;
        sync();
        auto respond=[&](juce::String message){
            reply.setText(message,juce::dontSendNotification);
            commandLine.grabKeyboardFocus();
            commandLine.selectAll();
        };
        if(text=="give me a starting mix"||text=="starting mix"||text=="balance the mix"||text=="mix it"){
            beginMix(Mode::balance);return;
        }
        if(text=="gain stage"){beginMix(Mode::stage);return;}
        if(text=="balance vocals"){beginMix(Mode::vocal);return;}
        if(text=="make headroom"){beginMix(Mode::headroom);return;}
        if(text=="undo mix"){restoreMix();return;}
        if(text=="cancel mix"){cancelMix("Measurement cancelled.");return;}
        if(text=="help"){
            respond("Starting mix  •  gain stage  •  balance vocals  •  make headroom  •  undo mix  •  pan left 20  •  lock");
            return;
        }
        if(text=="check"||text=="check mix"){
            if(!primary.reading){respond("Waiting for audio on A.");return;}
            respond(first.getText()+"   /   "+juce::String(primary.reading->cue(vocal.getToggleState()))+
                    (freeze.getToggleState()?"  (frozen)":""));
            return;
        }
        std::vector<Target> targets{{"master","master"}};
        for(auto* t:session.tracks)
            targets.push_back({"track/"+t->json["id"].toString().toStdString(),t->json["name"].toString().toStdString()});
        int index=first.getSelectedId()-1;
        if(index<0||index>=int(targets.size())){respond("Select A first.");return;}
        Request r;
        if(text=="half"||text=="half as much"||text=="undo"||text=="undo that"){
            r.device="follow";r.track=conversation.last.track;
            r.key=text.find("undo")==0?"undo":"half";
        }else r=parse(text,targets,targets[index].id);
        if(!r.error.empty()){respond(juce::String(r.error));return;}
        const auto params=session.engineerParameters(&r.track);
        if(r.device=="strip"&&r.key!="trim"){
            for(const auto& p:params)if(p.device=="strip"&&p.key=="eqOn"&&!p.value){
                respond("Channel EQ is bypassed. Enable it before adjusting tone.");return;
            }
        }
        auto result=conversation.run(r,params,[this](const Parameter& p,double v){return session.engineerSet(p,v);});
        refreshHistory();
        respond(juce::String(result));
    }
    juce::ToggleButton vocal{"Vocal check A"};
    Session& session;
    juce::dsp::FFT fft{14};
    SpectrumTrace a,b;
    std::array<float,SpectrumFeed::N> window{};
    std::array<float,2*SpectrumFeed::N> work{};
    juce::ComboBox first,second,average;
    juce::TextButton bass{"Bass"},freeze{"Freeze"},reset{"Reset"};
    juce::StringArray ids,names;
    int epoch=-1,cursor=-1;
    juce::Rectangle<int> graph{60,94,696,232};
    juce::Colour teal{0xff64e4c4},gold{0xffffbb63},text{0xffedf4fc},dim{0xffaabdd0};
    explicit SpectrumPanel(Session& s):session(s){
        setSize(780,708);
        setupComparison();
        addAndMakeVisible(startMix);addAndMakeVisible(undoMix);
        startMix.setBounds(527,609,115,27);undoMix.setBounds(649,609,107,27);
        startMix.onClick=[this]{beginMix(studioEngineer::Mode::balance);};
        undoMix.onClick=[this]{restoreMix();};
        addAndMakeVisible(commandLine);addAndMakeVisible(applyButton);addAndMakeVisible(reply);
        commandLine.setBounds(22,538,650,31);applyButton.setBounds(682,538,74,31);
        reply.setBounds(18,573,744,28);
        commandLine.setName("Studio Engineer command");
        commandLine.setInputRestrictions(140);
        commandLine.setTextToShowWhenEmpty("Command for A or name a track first. Type help for examples.",dim);
        commandLine.onReturnKey=applyButton.onClick=[this]{submit();};
        reply.setColour(juce::Label::textColourId,teal);
        reply.setText("Target A by default. Commands change the mix. Type undo to reverse the last command.",juce::dontSendNotification);
        addAndMakeVisible(vocal);
        vocal.setBounds(602,425,154,26);
        vocal.onClick=[this]{repaint();};
        for(int i=0;i<SpectrumFeed::N;++i)window[i]=.5f-.5f*std::cos(juce::MathConstants<double>::twoPi*i/SpectrumFeed::N);
        for(auto* c:{&first,&second,&average})addAndMakeVisible(c);
        for(auto* t:{&bass,&freeze,&reset})addAndMakeVisible(t);
        first.setName("Primary source");second.setName("Compare track");average.setName("Spectral averaging");
        first.setBounds(22,17,180,30);second.setBounds(212,17,180,30);average.setBounds(402,17,118,30);
        bass.setBounds(530,17,66,30);freeze.setBounds(604,17,75,30);reset.setBounds(687,17,70,30);
        average.addItemList({"Instant","Avg 0.5 s","Avg 2 s"},1);average.setSelectedId(2,juce::dontSendNotification);
        bass.setClickingTogglesState(true);freeze.setClickingTogglesState(true);
        bass.onClick=[this]{repaint();};freeze.onClick=[this]{repaint();};
        first.onChange=second.onChange=average.onChange=reset.onClick=[this]{restart();};
        sync();startTimerHz(24);
    }
    void restart(){
        freeze.setToggleState(false,juce::dontSendNotification);
        primary.reading.reset();comparison.reading.reset();
        a.bind({});b.bind({});
        auto get=[this](int id)->std::shared_ptr<SpectrumFeed>{
            if(id==1)return session.monitorOut->spectrum;
            for(auto* t:session.tracks)if(t->json["id"].toString()==ids[id-2])
                if(auto* strip=dynamic_cast<ChannelStrip*>(t->strip.get()))return strip->spectrum;
            return {};
        };
        int i=first.getSelectedId(),j=second.getSelectedId();
        if(i==1||i==j){j=1;second.setSelectedId(1,juce::dontSendNotification);}
        second.setEnabled(i!=1);
        for(int n=2;n<=ids.size()+1;++n)second.setItemEnabled(n,n!=i);
        if(i>0)a.bind(get(i));
        if(j>1)b.bind(get(j));
        repaint();
    }
    void sync(){
        juce::StringArray next,labels;
        for(auto* t:session.tracks){
            next.add(t->json["id"].toString());
            labels.add(juce::String(next.size())+"   "+t->json["name"].toString());
        }
        int generation=session.monitorOut->feed->generation.load();
        if(next==ids && labels==names && epoch==generation && (!a.source||a.source.use_count()>1) && (!b.source||b.source.use_count()>1))return;
        if(epoch!=generation){
            detachPreview();
            observations.clear();previousMix.clear();
            startMix.setButtonText("Starting mix");
            conversation={};
            refreshHistory();
            commandLine.clear();
        }
        epoch=generation;
        for(auto* c:{&first,&second}){
            int old=c->getSelectedId();
            int pos=old>1?next.indexOf(ids[old-2]):-1;
            c->clear(juce::dontSendNotification);
            c->addItem(c==&first?"Master":"Compare off",1);
            c->addItemList(labels,2);
            c->setSelectedId(pos<0?1:pos+2,juce::dontSendNotification);
        }
        ids=next;names=labels;restart();
    }
    void timerCallback()override{
        sync();mixTick();comparisonTick();if(freeze.getToggleState())return;
        float tau=average.getSelectedId()==1?0.f:average.getSelectedId()==2?.5f:2.f;
        for(auto* t:{&a,&b})t->read(fft,window.data(),work.data(),tau);
        primary.update(a);comparison.update(b);
        repaint();
    }
    void mouseMove(const juce::MouseEvent& e)override{cursor=graph.contains(e.getPosition())?e.x:-1;repaint();}
    void mouseExit(const juce::MouseEvent&)override{cursor=-1;repaint();}
    void paint(juce::Graphics& g)override{
        using S=juce::String;
        g.fillAll(juce::Colour(0xff10161e));
        auto label=[&](S word,int x,int y,int w,juce::Colour col,float size=14){
            g.setColour(col);g.setFont(size);g.drawText(word,x,y,w,22,juce::Justification::centredLeft);
        };
        bool zoom=bass.getToggleState();
        float top=std::min(zoom?200.f:20000.f,a.rate*.5f);
        auto X=[&](float f){return 60+696*std::log(f/20.f)/std::log(top/20.f);};
        auto F=[&](int x){return 20*std::pow(top/20.f,(x-60)/696.f);};
        auto Y=[](float v){return 94+232*std::clamp(-v/96.f,0.f,1.f);};
        auto hz=[](float f){return S(f,f<100?1:0)+" Hz";};
        label(first.getSelectedId()==1?"MASTER    /    Before monitor controls":"TRACKS    /    After EQ, before inserts and faders",22,57,382,dim);
        label("16,384 FFT    /    "+S(a.hz(1),2)+" Hz per bin",411,57,250,dim);
        label(freeze.getToggleState()?"FROZEN":"LIVE",694,57,70,freeze.getToggleState()?gold:teal);
        g.setColour(juce::Colour(0xff151f2a));g.fillRect(graph);
        g.setColour(juce::Colour(0xff20343a));g.fillRect(60,94,int(X(60))-60,232);
        for(int d=0;d>=-96;d-=12){
            int y=juce::roundToInt(Y(d));g.setColour(juce::Colour(0xff354452));g.drawHorizontalLine(y,60,756);
            label(S(d),21,y-11,37,dim,12);
        }
        for(int f:{20,30,40,50,60,80,100,150,200,500,1000,2000,5000,10000,20000}){
            if(f>top||(!zoom&&(f==30||f==50||f==80||f==150)))continue;
            int x=juce::roundToInt(X(f));g.setColour(juce::Colour(0xff354452));g.drawVerticalLine(x,94,326);
            label(f>=1000?S(f/1000)+"k":S(f),x-9,328,38,dim,12);
        }
        float shared=a.overlap(b,top);
        if(shared>=20 && shared<=top){
            g.setColour(gold.withAlpha(.19f));g.fillRect(X(shared)-5,94.f,10.f,232.f);
        }
        auto trace=[&](SpectrumTrace& t,juce::Colour colour){
            if(!t.ready)return;
            juce::Path line;
            for(int x=60;x<=756;++x){
                int k=t.peak(F(x),F(x+1));
                float y=Y(t.db[k]);if(x==60)line.startNewSubPath(float(x),y);else line.lineTo(float(x),y);
            }
            auto area=line;area.lineTo(756,326);area.lineTo(60,326);area.closeSubPath();
            g.setColour(colour.withAlpha(.09f));g.fillPath(area);
            g.setColour(colour);g.strokePath(line,juce::PathStrokeType(1.6f));
        };
        trace(a,teal);trace(b,gold);
        if(cursor>=60){g.setColour(text);g.drawVerticalLine(cursor,94,326);}
        auto reading=[&](SpectrumTrace& t,S name,int x,juce::Colour col){
            int k=cursor>=60?t.bin(F(cursor)):t.peak(20,top);
            S val=!t.ready?"Waiting for audio":t.db[k]<-110?"Below floor":hz(t.hz(k))+"    "+S(t.db[k],1)+" dBFS";
            label(name+"    "+val,x,358,360,col,16);
        };
        reading(a,cursor>=60?"A":"A peak",22,teal);
        if(b.source)reading(b,cursor>=60?"B":"B peak",411,gold);
        else{
            int k=a.peak(20,60);
            label("Sub  20–60 Hz     "+(a.ready&&a.db[k]>-110?S(a.db[k],1)+" dBFS peak":S("--")),411,358,350,text,16);
        }
        label(b.source?(shared>0?"Possible masking near "+hz(shared)+"   /   Compare by ear before adjusting EQ.":"No strong shared peak detected in this range."):"Choose a track in the first menu to compare two tracks. Hover over the graph to inspect a bin.",22,400,738,dim);
        label("STUDIO ENGINEER    /    400 ms    /    Listening only",22,428,566,dim,13);
        auto row=[&](EngineerCursor& source,S tag,int y,bool voice,juce::Colour colour){
            auto* r=source.reading.get();
            if(!r){label(tag+"   Waiting for audio",22,y,730,dim);return;}
            auto num=[](double v){return std::isfinite(v)?S(v,1):S("--");};
            auto& m=r->meter;
            label(tag+"   "+num(m.moment)+" LUFS    "+num(LiveAnalysis::db(r->truePeak*r->truePeak))
                  +" dBTP    Crest "+num(r->crest)+" dB    Corr "+(m.rho>1?S("--"):S(m.rho,2)),22,y,456,colour,13);
            S cue(r->cue(voice));
            if(cue=="Strong narrow peak")cue+="  "+hz(float(r->focusHz));
            label(cue,480,y,276,colour,13);
        };
        row(primary,"A",458,vocal.getToggleState(),teal);
        if(b.source)row(comparison,"B",485,false,gold);
        else label("Select two tracks above to check for masking.",22,485,730,dim,13);
        label("Track readings precede inserts and faders. Confirm tonal flags by ear.",22,515,730,dim,13);
    }
};
struct SpectrumWindow final:juce::DocumentWindow{
    Session& s;
    explicit SpectrumWindow(Session& session):DocumentWindow("Spectrum Analyzer",juce::Colour(0xff10161e),closeButton|minimiseButton),s(session){setUsingNativeTitleBar(true);}
    void open(){
        if(!getContentComponent()){setContentOwned(new SpectrumPanel(s),true);centreWithSize(getWidth(),getHeight());}
        setVisible(true);toFront(true);
    }
    void command(int selected){
        open();
        if(auto* panel=dynamic_cast<SpectrumPanel*>(getContentComponent())){
            panel->sync();
            panel->first.setSelectedId(juce::isPositiveAndBelow(selected,s.tracks.size())?selected+2:1,juce::dontSendNotification);
            panel->restart();
            panel->commandLine.grabKeyboardFocus();
            panel->commandLine.selectAll();
        }
    }
    void closeButtonPressed()override{setVisible(false);clearContentComponent();}
};
