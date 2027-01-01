#pragma once
#include "Session.h"
struct DynamicsPanel final:juce::Component,private juce::Timer {
    using S=juce::String;
    using DSP=AdvancedDynamics;
    Session& session;int track,band=0;
    std::function<void()> notify;
    juce::TextButton tabs[3];
    juce::ComboBox presets;
    juce::Slider knobs[15];
    bool dragging=false;
    float gr[4]{};
    const char* labels[15]={"Threshold dB","Ratio : 1","Attack ms","Release ms","Makeup dB","Low split Hz","High split Hz","Key HP Hz","Key LP Hz","Mix %","Punch dB","Sustain dB","Ess Hz","Ess onset dB","Max cut dB"};
    juce::Colour mint{0xff64e4c3},gold{0xffffbe70},blue{0xff83c1ff},light{0xffc2d2e3};
    juce::Colour colour(int i)const{return i==0?mint:i==1?gold:i==2?blue:juce::Colour(0xffde9afa);}
    int param(int i)const{return i<5?band*5+i:i==9?24:i>=10?i+9:i+10;}
    void timerCallback()override{
        if(!session.has(track))return;
        for(auto& slot:session.at(track).inserts)if(slot.id==InsertUnit::dynType){
            if(auto* u=dynamic_cast<InsertUnit*>(slot.plugin.get()))if(u->dynamics){
                for(int i=0;i<4;i++)gr[i]=std::max(gr[i]*.87f,u->dynamics->reduction[i].load());
                repaint(0,47,getWidth(),60);
            }
        }
    }
    void preset(int id){
        if(!session.has(track)||id<1)return;
        DSP::Settings s;
        auto* v=s.v;
        if(id==2){
            v[1]=1.6;v[6]=2.5;v[11]=1.4;v[5]=-24;v[17]=90;v[21]=6800;v[22]=-31;v[23]=5;
        }else if(id==3){
            v[1]=3;v[6]=2;v[11]=1.5;v[2]=32;v[7]=18;v[19]=3;v[20]=-1;v[24]=80;
        }else if(id==4){
            v[1]=3.5;v[0]=-26;v[2]=18;v[3]=140;v[15]=230;v[6]=1.5;v[17]=35;
        }else if(id==5){v[21]=7200;v[22]=-32;v[23]=6;}
        session.checkpoint();session.setDynamics(track,s);follow();if(notify)notify();
    }
    DynamicsPanel(Session& s,int row,std::function<void()> f):session(s),track(row),notify(f){
        setSize(714,416);
        for(int i=0;i<3;i++){
            auto& t=tabs[i];addAndMakeVisible(t);
            t.setButtonText(i==0?"Low":i==1?"Mid":"High");t.setBounds(16+106*i,13,98,30);
            t.setColour(juce::TextButton::buttonOnColourId,colour(i));
            t.setColour(juce::TextButton::textColourOnId,juce::Colour(0xff101720));
            t.onClick=[this,i]{band=i;follow();};
        }
        addAndMakeVisible(presets);presets.setBounds(492,13,205,30);presets.setName("Dynamics starting point");
        presets.addItemList({"Neutral","Vocal control","Drum punch","Bass control","De-ess only"},1);
        presets.setTextWhenNothingSelected("Load starting point");
        presets.onChange=[this]{int id=presets.getSelectedId();presets.setSelectedId(0,juce::dontSendNotification);preset(id);};
        for(int i=0;i<15;i++){
            auto& k=knobs[i];addAndMakeVisible(k);int j=param(i);
            k.setName(labels[i]);k.setSliderStyle(juce::Slider::LinearHorizontal);
            k.setTextBoxStyle(juce::Slider::TextBoxRight,false,55,24);
            k.setBounds(14+139*(i%5),151+90*(i/5),132,28);
            k.setRange(DSP::low(j),DSP::high(j),i==3||(i>=5&&i<=9)||i==12?1:.1);
            if(i==1||i==2||i==3||i==7)k.setSkewFactorFromMidPoint(i==1?3:i==2?15:i==3?160:150);
            k.setDoubleClickReturnValue(true,DSP::Settings{}.v[j]);
            k.onDragStart=[this]{session.checkpoint();dragging=true;};
            k.onDragEnd=[this]{dragging=false;};
            k.onValueChange=[this,i]{
                if(!session.has(track))return;
                if(!dragging)session.checkpoint();
                auto settings=Session::dynamicsSettings(session.at(track).json);
                settings.v[param(i)]=knobs[i].getValue();session.setDynamics(track,settings);
                if(notify)notify();repaint();
            };
        }
        follow();startTimerHz(20);
    }
    void follow(){
        if(!session.has(track)||dragging)return;
        auto p=Session::dynamicsSettings(session.at(track).json);
        for(int i=0;i<3;i++)tabs[i].setToggleState(i==band,juce::dontSendNotification);
        for(int i=0;i<15;i++){
            knobs[i].setColour(juce::Slider::thumbColourId,i<5?colour(band):i<10?mint:i<12?gold:colour(3));
            knobs[i].setDoubleClickReturnValue(true,DSP::Settings{}.v[param(i)]);
            knobs[i].setValue(p.v[param(i)],juce::dontSendNotification);
        }
        repaint();
    }
    void paint(juce::Graphics& g)override{
        g.fillAll(juce::Colour(0xff101720));
        auto label=[&](S t,int x,int y,int w,juce::Colour c,float size=13){
            g.setFont(size);g.setColour(c);g.drawText(t,x,y,w,20,juce::Justification::centredLeft);
        };
        label("STEREO LINK",353,18,130,light,12);
        for(int i=0;i<4;i++){
            int x=18+i*174;
            label(i==0?"LOW":i==1?"MID":i==2?"HIGH":"DE-ESS",x,55,76,colour(i));
            label(S(gr[i],1)+" dB",x+90,55,70,light);
            g.setColour(juce::Colour(0xff29384a));g.fillRect(x,80,154,7);
            g.setColour(colour(i));g.fillRect(x,80,juce::roundToInt(154*std::min(1.f,gr[i]/18)),7);
        }
        label(band==0?"LOW BAND":band==1?"MID BAND":"HIGH BAND",18,102,160,colour(band));
        label("COMPRESSOR",154,102,180,light);
        label("CROSSOVERS",18,192,200,mint);label("INTERNAL SIDECHAIN",296,192,250,mint);label("OUTPUT",574,192,108,mint);
        label("TRANSIENT SHAPER",18,282,240,gold);label("SPLIT-BAND DE-ESSER",296,282,300,colour(3));
        for(int i=0;i<15;i++)label(labels[i],18+139*(i%5),129+90*(i/5),134,light);
        label("Key filters affect detection only. Ratio 1 disables compression. Max cut 0 disables de-essing.",18,378,685,light);
    }
};
