#pragma once
#include "Session.h"
struct EQPanel final:juce::Component,private juce::Timer {
    using S=juce::String;
    Session& session;
    int track,band=0;
    std::function<void()> changed;
    juce::TextButton tabs[4],listen{"Hold to listen"};
    juce::ToggleButton phase{"Linear phase"};
    juce::ComboBox route;
    juce::Slider knob[7];
    te::Plugin::Ptr listening;
    bool dragging=false;
    float gr=0;
    const char* words[7]={"Frequency (Hz)","Gain (dB)","Q","Threshold (dB)","Max cut (dB)","Attack (ms)","Release (ms)"};
    juce::Colour colours[4]{juce::Colour(0xff66e3c4),juce::Colour(0xffffc47a),juce::Colour(0xff80bbff),juce::Colour(0xffe7a0ef)};
    InsertUnit* unit(){
        if(session.has(track))for(auto& i:session.at(track).inserts)
            if(i.id==InsertUnit::eqType)return dynamic_cast<InsertUnit*>(i.plugin.get());
        return nullptr;
    }
    void stopListen(){
        if(auto* u=dynamic_cast<InsertUnit*>(listening.get()))if(u->advanced)u->advanced->audition=-1;
        listening=nullptr;
    }
    ~EQPanel()override{stopListen();}
    void visibilityChanged()override{if(!isShowing())stopListen();}
    void timerCallback()override{
        auto* u=unit();float v=u&&u->advanced?u->advanced->reduction[band].load():0;
        if(listening&&(!listen.isDown()||u!=listening.get()))stopListen();
        if(std::abs(gr-v)>.04f){gr=v;repaint();}
    }
    void write(int k,double x){
        if(!session.has(track))return;
        if(!dragging)session.checkpoint();
        session.setAdvanced(track,band,k,x);repaint();if(changed)changed();
    }
    explicit EQPanel(Session& s,int row,std::function<void()> notify):session(s),track(row),changed(notify){
        setSize(690,382);
        for(int i=0;i<4;i++){
            auto& t=tabs[i];addAndMakeVisible(t);t.setButtonText("Band "+S(i+1));
            t.setBounds(14+81*i,12,75,30);
            t.setColour(juce::TextButton::buttonOnColourId,colours[i]);
            t.setColour(juce::TextButton::textColourOnId,juce::Colour(0xff121923));
            t.onClick=[this,i]{stopListen();band=i;follow();};
        }
        addAndMakeVisible(route);route.addItemList({"Stereo","Mid","Side"},1);route.setName("Band target");route.setBounds(348,12,112,30);
        route.onChange=[this]{write(7,route.getSelectedId()-1);};
        addAndMakeVisible(phase);phase.setBounds(475,12,165,30);
        phase.onClick=[this]{write(8,phase.getToggleState());};
        addAndMakeVisible(listen);listen.setBounds(510,291,158,32);
        listen.onStateChange=[this]{
            stopListen();
            if(listen.isDown())if(auto* u=unit())if(u->advanced){listening=u;u->advanced->audition=band;}
        };
        for(int i=0;i<7;i++){
            auto& k=knob[i];addAndMakeVisible(k);k.setName(words[i]);k.setSliderStyle(juce::Slider::LinearHorizontal);
            k.setTextBoxStyle(juce::Slider::TextBoxRight,false,58,24);
            k.setBounds(14+166*(i%4),218+74*(i/4),158,30);
            k.setRange(AdvancedEQ::lo[i],AdvancedEQ::hi[i],i==0||i==6?1:i==2?.05:.1);
            if(i==0||i==2||i==5||i==6)k.setSkewFactorFromMidPoint(i==0?1000:i==2?1:i==5?15:150);
            if(i==1||i==4)k.setDoubleClickReturnValue(true,0);
            k.onDragStart=[this]{session.checkpoint();dragging=true;};
            k.onDragEnd=[this]{dragging=false;};
            k.onValueChange=[this,i]{write(i,knob[i].getValue());};
        }
        follow();startTimerHz(15);
    }
    void follow(){
        if(!session.has(track)||dragging)return;
        auto s=Session::advancedSettings(session.at(track).json);
        for(int i=0;i<4;i++)tabs[i].setToggleState(i==band,juce::dontSendNotification);
        for(int i=0;i<7;i++){
            knob[i].setColour(juce::Slider::thumbColourId,colours[band]);
            knob[i].setValue(s.band[band][i],juce::dontSendNotification);
        }
        phase.setToggleState(s.linear,juce::dontSendNotification);
        route.setSelectedId(int(s.band[band][7])+1,juce::dontSendNotification);
        listen.setEnabled(s.on);repaint();
    }
    void paint(juce::Graphics& g)override{
        g.fillAll(juce::Colour(0xff101720));
        if(!session.has(track))return;
        auto s=Session::advancedSettings(session.at(track).json);
        auto light=juce::Colour(0xffcad9e7);
        auto label=[&](S str,int x,int y,int w,juce::Colour c){g.setColour(c);g.setFont(13.f);g.drawText(str,x,y,w,20,juce::Justification::centredLeft);};
        g.setColour(juce::Colour(0xff182633));g.fillRoundedRectangle(14,54,662,129,5);
        for(int i:{-12,0,12}){
            g.setColour(juce::Colour(0xff425466));g.drawHorizontalLine(106-i*3,51,654);
            label(S(i),21,96-i*3,30,light);
        }
        for(int f:{20,50,100,200,500,1000,2000,5000,10000,20000}){
            int x=51+int(603*std::log(f/20.)/std::log(1000.));
            g.setColour(juce::Colour(0xff354352));g.drawVerticalLine(x,60,155);
            label(f>=1000?S(f/1000)+"k":S(f),x-9,158,36,light);
        }
        for(int j=0;j<4;j++){
            auto* v=s.band[j];juce::Path path;
            for(int i=0;i<=603;++i){
                double ratio=20*std::pow(1000.,i/603.)/v[0],x=(ratio-1/ratio)*v[2];
                double db=(v[1]-(j==band?gr:0))/(1+x*x);
                float y=106-3*float(std::clamp(db,-16.,15.));
                if(i)path.lineTo(float(i+51),y);else path.startNewSubPath(51,y);
            }
            g.setColour(colours[j].withAlpha(j==band?1.f:.55f));g.strokePath(path,juce::PathStrokeType(j==band?2.4f:1.4f));
            float x=51+603*std::log(v[0]/20.)/std::log(1000.);
            g.fillEllipse(x-4,float(102-3*v[1]),8,8);
        }
        for(int i=0;i<7;i++)label(words[i],18+166*(i%4),194+74*(i/4),158,light);
        label("Reduction   "+S(gr,1)+" dB",511,268,160,colours[band]);
        label("Band guides    /    Max cut 0 = static    /    512 samples delay    /    Listen is live only",17,345,660,light);
    }
};
