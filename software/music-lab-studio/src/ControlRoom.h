#pragma once
struct ControlRoom : juce::Component
{
    Session& s;
    juce::Slider knob;
    juce::Label title,readout;
    juce::TextButton keys[12];
    double db[3]{0,-12,-24};
    int selected=0;
    explicit ControlRoom(Session& session):s(session)
    {
        title.setText("CONTROL ROOM",juce::dontSendNotification);
        for(auto* label:{&title,&readout}){
            addAndMakeVisible(label);
            label->setJustificationType(juce::Justification::centred);
            label->setColour(juce::Label::textColourId,juce::Colours::white);
        }
        const char* labels[]={"A","B","Phones","Mono","Dim","Mute","Solo L","Solo R","Inv L","Inv R","Swap","Reset"};
        const char* tips[]={"Speakers A on outputs 1-2","Speakers B on outputs 3-4. Requires an enabled pair.","Headphone level on outputs 1-2. Connect headphones to your device.","Sum left and right at half gain","Lower monitoring by 20 dB","Silence monitor playback only","Left input in both ears","Right input in both ears","Invert left polarity before mono","Invert right polarity before mono","Exchange speakers","Clear listening checks, retaining Dim, Mute and level"};
        for(int i=0;i<12;++i){
            auto& k=keys[i];addAndMakeVisible(k);k.setButtonText(labels[i]);k.setTooltip(tips[i]);
            k.setClickingTogglesState(i>=3 && i!=11);
            k.onClick=[this,i]{
                if(i<3){selected=i;knob.setValue(db[i],juce::dontSendNotification);}
                auto off=[this](int n){keys[n].setToggleState(false,juce::dontSendNotification);};
                if(i==11)for(int n:{3,6,7,8,9,10})off(n);
                if(i==6 || i==7){off(13-i);off(3);off(10);}
                if(i==3 || i==10){off(6);off(7);}
                apply();
            };
        }
        addAndMakeVisible(knob);
        knob.setName("Monitor level in dB");
        knob.setTooltip("Monitor level only. Shift-drag for fine control.");
        knob.setSliderStyle(juce::Slider::RotaryVerticalDrag);
        knob.setTextBoxStyle(juce::Slider::NoTextBox,false,0,0);
        knob.getProperties().set("fromLeft",true);
        knob.setRange(-60,0,.5);
        knob.setValue(0,juce::dontSendNotification);
        knob.onValueChange=[this]{db[selected]=knob.getValue();apply();};
        refresh();apply();
    }
    void refresh(){
        auto* d=s.getEngine().getDeviceManager().deviceManager.getCurrentAudioDevice();
        auto bits=d?d->getActiveOutputChannels():juce::BigInteger();
        keys[1].setEnabled(bits[0] && bits[1] && bits[2] && bits[3]);
    }
    void apply(){
        for(int i=0;i<3;++i)keys[i].setToggleState(i==selected,juce::dontSendNotification);
        const double value=db[selected]-(keys[4].getToggleState()?20.:0.);
        const bool muted=keys[5].getToggleState();
        int flags=0;
        for(int n=6;n<=10;++n)if(keys[n].getToggleState())flags|=1<<(n-6);
        s.monitorOut->checks=flags;
        s.monitorOut->mono=keys[3].getToggleState();
        s.monitorOut->gain=muted?0.f:(float)juce::Decibels::decibelsToGain(value);
        s.monitorOut->correction.selected=selected;
        s.monitorOut->destination=selected==1?2:0;
        readout.setText(juce::String(selected==1?"3-4   ":"1-2   ")+(muted?juce::String("MUTED"):juce::String(value,1)+" dB"),juce::dontSendNotification);
        if(changed)changed();
    }
    std::function<void()> changed;
    void paint(juce::Graphics& g) override{
        g.setColour(juce::Colour(0xff171d24));g.fillRoundedRectangle(getLocalBounds().toFloat(),6);
        studioFinish::metal(g,getLocalBounds().toFloat());
        for(int y:{9,getHeight()-9})studioFinish::fastener(g,float(getHeight()+1),float(y),4);
    }
    void resized() override{
        auto r=getLocalBounds().reduced(5);
        knob.setBounds(r.removeFromLeft(getHeight()-10));
        auto grid=r.removeFromRight(juce::jmin(260,r.getWidth()-92));
        constexpr int order[]={0,1,2,11,6,7,3,10,8,9,4,5};
        for(int row=0;row<3;++row){
            auto line=grid.removeFromTop(grid.getHeight()/(3-row));
            for(int col=0;col<4;++col)
                keys[order[4*row+col]].setBounds(line.removeFromLeft(line.getWidth()/(4-col)).reduced(1));
        }
        title.setBounds(r.removeFromTop(r.getHeight()/2));readout.setBounds(r);
    }
};
