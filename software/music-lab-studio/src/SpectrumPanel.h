#pragma once
#include "SpectrumAnalysis.h"
struct SpectrumPanel final : juce::Component,private juce::Timer {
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
        setSize(780,442);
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
        sync();if(freeze.getToggleState())return;
        float tau=average.getSelectedId()==1?0.f:average.getSelectedId()==2?.5f:2.f;
        for(auto* t:{&a,&b})t->read(fft,window.data(),work.data(),tau);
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
    }
};
struct SpectrumWindow final:juce::DocumentWindow{
    Session& s;
    explicit SpectrumWindow(Session& session):DocumentWindow("Spectrum Analyzer",juce::Colour(0xff10161e),closeButton|minimiseButton),s(session){setUsingNativeTitleBar(true);}
    void open(){
        if(!getContentComponent()){setContentOwned(new SpectrumPanel(s),true);centreWithSize(getWidth(),getHeight());}
        setVisible(true);toFront(true);
    }
    void closeButtonPressed()override{setVisible(false);clearContentComponent();}
};
