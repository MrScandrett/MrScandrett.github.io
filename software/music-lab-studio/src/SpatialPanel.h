#pragma once
#include "Session.h"
struct SpatialPanel final:juce::Component,private juce::Timer {
    using S=juce::String;
    Session& session;int track;
    std::function<void()> notify;
    juce::ComboBox room,presets;
    juce::Slider controls[10];
    const char* labels[10]{"Low width %","Mid width %","High width %","Low split Hz","High split Hz","Room","Reverb %","Pre-delay ms","Distance %","Output dB"};
    juce::Colour mint{0xff62dfc2},gold{0xfff5bd72},blue{0xff80baff},text{0xffd3dfeb};
    bool dragging=false;
    float rho=2;
    void timerCallback()override{
        if(!session.has(track))return;
        for(auto& slot:session.at(track).inserts)if(slot.id==InsertUnit::spaceType)
            if(auto* u=dynamic_cast<InsertUnit*>(slot.plugin.get()))if(u->spatial){
                float v=u->spatial->correlation.load();
                rho=v>1||rho>1?v:rho*.7f+v*.3f;repaint(450,55,246,116);
            }
    }
    void write(SpatialMix::Settings p){
        if(!session.has(track))return;
        if(!dragging)session.checkpoint();
        session.setSpatial(track,p);if(notify)notify();repaint();
    }
    void set(int i,double x){
        if(!session.has(track))return;
        auto p=Session::spatialSettings(session.at(track).json);p.v[i]=x;write(p);
    }
    void preset(int id){
        if(id<1||id>5)return;
        const double data[][10]={{100,100,100,160,3200,0,0,15,0,0},{0,100,115,130,3600,0,0,0,0,-1},
          {85,100,108,180,3600,0,13,22,8,0},{45,110,132,140,2900,1,22,15,25,-2},{65,102,115,180,4000,2,37,5,60,-2}};
        SpatialMix::Settings p;std::copy_n(data[id-1],10,p.v);write(p);follow();
    }
    SpatialPanel(Session& s,int row,std::function<void()> f):session(s),track(row),notify(f){
        setSize(714,367);
        addAndMakeVisible(room);addAndMakeVisible(presets);
        room.setName("Convolution room");room.addItemList({"Booth   0.32 s","Chamber   0.86 s","Hall   1.65 s"},1);
        room.setBounds(14,274,134,29);
        room.onChange=[this]{if(room.getSelectedId())set(5,room.getSelectedId()-1);};
        presets.setName("Spatial starting point");presets.addItemList({"Neutral","Tight low end","Close vocal","Wide ensemble","Distant hall"},1);
        presets.setTextWhenNothingSelected("Load starting point");presets.setBounds(488,12,207,30);
        presets.onChange=[this]{int id=presets.getSelectedId();presets.setSelectedId(0,juce::dontSendNotification);preset(id);};
        for(int i=0;i<10;i++)if(i!=5){
            auto& k=controls[i];addAndMakeVisible(k);k.setName(labels[i]);
            k.setSliderStyle(juce::Slider::LinearHorizontal);k.setTextBoxStyle(juce::Slider::TextBoxRight,false,52,24);
            k.setBounds(14+139*(i%5),200+74*(i/5),134,28);
            k.setRange(SpatialMix::lo[i],SpatialMix::hi[i],i==9?.1:1);
            k.setColour(juce::Slider::thumbColourId,i==1?gold:i==2?blue:mint);
            k.setDoubleClickReturnValue(true,SpatialMix::Settings{}.v[i]);
            k.onDragStart=[this]{session.checkpoint();dragging=true;};k.onDragEnd=[this]{dragging=false;};
            k.onValueChange=[this,i]{set(i,controls[i].getValue());};
        }
        follow();startTimerHz(18);
    }
    void follow(){
        if(!session.has(track)||dragging)return;
        auto p=Session::spatialSettings(session.at(track).json);
        room.setSelectedId(1+int(p.v[5]),juce::dontSendNotification);
        for(int i=0;i<10;i++)if(i!=5)controls[i].setValue(p.v[i],juce::dontSendNotification);
        repaint();
    }
    void paint(juce::Graphics& g)override{
        g.fillAll(juce::Colour(0xff101720));
        auto label=[&](S t,int x,int y,int w,juce::Colour c,float size=13){
            g.setColour(c);g.setFont(size);g.drawText(t,x,y,w,21,juce::Justification::centredLeft);
        };
        label("SPATIAL MIX",18,16,142,mint,16);
        label("Stereo width  /  Convolution  /  Depth",160,16,306,text);
        g.setColour(juce::Colour(0xff192635));g.fillRoundedRectangle(15,53,683,106,6);
        for(int i=0;i<3;i++){
            int x=89+139*i;float w=float(controls[i].getValue())*.32f;
            auto c=i==0?mint:i==1?gold:blue;
            g.setColour(c.withAlpha(.16f));g.fillEllipse(x-w,69,2*w,53);
            g.setColour(c);g.drawEllipse(x-w,69,2*w,53,1.5f);g.drawVerticalLine(x,69,122);
            label(i==0?"LOW":i==1?"MID":"HIGH",x-15,129,72,c);
        }
        label("OUTPUT CORRELATION",458,66,163,text,12);
        label(rho>1?S("--"):S(rho,2),631,66,56,rho<0?gold:mint);
        g.setColour(gold);g.fillRect(459,100,108,5);g.setColour(mint);g.fillRect(567,100,108,5);
        if(rho<=1){g.setColour(juce::Colours::white);g.fillRect(565+int(108*rho),94,4,17);}
        label("-1",458,119,38,text);label("0",563,119,35,text);label("+1",660,119,32,text);
        for(int i=0;i<10;i++)label(labels[i],18+139*(i%5),177+74*(i/5),132,text);
        label("100% width preserves stereo. Check wide settings in mono. Set Reverb above 0% to hear the room.",17,329,685,text);
    }
};
