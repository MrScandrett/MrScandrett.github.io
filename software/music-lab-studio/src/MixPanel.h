#pragma once
#include "LiveAnalysis.h"
struct MixPanel final : juce::Component, private juce::Timer {
    MonitorOut::Feed& feed;
    std::unique_ptr<LiveAnalysis> meter;
    juce::TextButton reset{"Reset"},hold{"Hold"};
    int epoch=0,at=0;
    juce::Point<float> points[2048]{};
    juce::String status;
    explicit MixPanel(MonitorOut::Feed& f):feed(f){
        setSize(620,342);
        addAndMakeVisible(reset);addAndMakeVisible(hold);
        reset.setBounds(518,12,84,28);hold.setBounds(430,12,78,28);
        hold.setClickingTogglesState(true);
        hold.onClick=[this]{feed.enabled=!hold.getToggleState();repaint();};
        reset.onClick=[this]{clear(false);};
        clear(false);feed.enabled=true;startTimerHz(30);
    }
    ~MixPanel() override{stopTimer();feed.enabled=false;}
    void clear(bool changed){
        epoch=feed.generation.load();
        feed.fifo.finishedRead(feed.fifo.getNumReady());
        meter=std::make_unique<LiveAnalysis>(feed.rate.load());
        for(auto& p:points)p={};
        status=changed?"Signal changed or interrupted. Measurement restarted.":"Reset before playing the full mix. Hold pauses measurement.";
        repaint();
    }
    void timerCallback() override{
        if(epoch!=feed.generation.load()){clear(true);return;}
        if(hold.getToggleState())return;
        int n=feed.fifo.getNumReady();
        if(!n)return;
        auto data=feed.fifo.read(n);
        data.forEach([this](int i){
            float l=feed.samples[0][i],r=feed.samples[1][i];
            meter->push(l,r);
            if(std::isfinite(l)&&std::isfinite(r))
                points[at++%2048]={r-l,-(l+r)};
            at%=2048;
        });
        repaint();
    }
    void paint(juce::Graphics& g) override{
        auto& m=*meter;
        juce::Colour mint(0xff6de8c5),white(0xfff3f7fa),grey(0xffacbdcc),warn(0xffff946a);
        g.fillAll(juce::Colour(0xff10161e));
        auto label=[&](juce::String str,int x,int y,int w,int h,float size,juce::Colour colour){
            g.setFont(size);g.setColour(colour);
            g.drawText(str,x,y,w,h,juce::Justification::centredLeft);
        };
        label(hold.getToggleState()?"HOLD   /   Measurement paused":"MASTER   /   Before monitor controls",18,10,400,30,16,mint);
        auto fmt=[](double x){return std::isfinite(x)?juce::String(x,1):juce::String("--");};
        auto tile=[&](int i,juce::String name,double v,bool danger=false){
            int x=16+(i%2)*170,y=54+(i/2)*78;
            g.setColour(juce::Colour(0xff1c2835));g.fillRoundedRectangle(float(x),float(y),162,70,6);
            label(name,x+10,y+5,144,18,13,grey);
            label(fmt(v),x+10,y+23,143,42,31,danger?warn:i==2?mint:white);
        };
        tile(0,"Momentary LUFS",m.moment);tile(1,"Short-term LUFS",m.shortTerm);
        tile(2,"Integrated LUFS",m.integral);tile(3,"True peak   dBTP",LiveAnalysis::db(m.peak*m.peak),m.peak>=1);
        tile(4,"L RMS   dBFS",m.rms[0]);tile(5,"R RMS   dBFS",m.rms[1]);
        label("STEREO FIELD",378,52,180,20,13,grey);
        constexpr float x=485,y=153,r=72;
        g.setColour(juce::Colour(0xff425365));g.drawEllipse(x-r,y-r,2*r,2*r,1);
        for(int i:{-1,1})g.drawLine(x-51,y-i*51,x+51,y+i*51);
        g.drawVerticalLine(485,81,225);g.drawHorizontalLine(153,413,557);
        label("L",411,87,14,18,12,grey);label("R",550,87,14,18,12,grey);
        float scale=.05f;
        for(auto p:points)scale=std::max(scale,p.getDistanceFromOrigin());
        g.setColour(mint.withAlpha(.52f));
        for(auto p:points)g.fillRect(x+p.x*r/scale,y+p.y*r/scale,1.6f,1.6f);
        label("Correlation",378,234,120,22,15,grey);
        label(m.rho>1?"--":juce::String(m.rho,2),546,234,56,22,16,m.rho<0?warn:mint);
        g.setColour(warn);g.fillRect(378,263,107,4);g.setColour(mint);g.fillRect(485,263,107,4);
        if(m.rho<=1){g.setColour(white);g.fillRect(483+juce::roundToInt(107*m.rho),258,4,14);}
        label("-1",378,272,30,16,12,grey);label("0",482,272,20,16,12,grey);label("+1",577,272,28,16,12,grey);
        label(status,18,299,580,28,14,grey);
    }
};
struct MixWindow final : juce::DocumentWindow{
    MonitorOut::Feed& source;
    explicit MixWindow(MonitorOut::Feed& f):DocumentWindow("Mix Meters",juce::Colour(0xff10161e),closeButton| minimiseButton),source(f){
        setUsingNativeTitleBar(true);
    }
    void open(){
        if(!getContentComponent()){
            setContentOwned(new MixPanel(source),true);
            centreWithSize(getWidth(),getHeight());
        }
        setVisible(true);toFront(true);
    }
    void closeButtonPressed() override{setVisible(false);clearContentComponent();}
};
