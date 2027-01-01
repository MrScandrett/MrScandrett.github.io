#pragma once
#include "MonitorProfile.h"
struct CorrectionPanel final : juce::Component,private juce::Timer{
    using S=juce::String;
    struct Entry {S name,note;MonitorProfile p;};
    std::vector<Entry> profiles;
    Session& session;
    MonitorCorrection& dsp;
    juce::File folder;
    juce::ComboBox slot,preset;
    juce::Slider knobs[17];
    juce::TextEditor name;
    juce::TextButton save{"Save as new"},flat{"Reset flat"};
    juce::ToggleButton enable{"Enable correction"};
    S info;
    int chosen[3]{1,1,1},active=-1;
    bool edited[3]{};
    juce::Colour mint{0xff69e9c4},grey{0xffadc0d3},white{0xfff2f7fc},gold{0xffffbb63};
    static juce::File directory(){
        auto base=SongFile::home==juce::File()?juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory).getChildFile("Application Support/Music Lab Studio"):SongFile::home;
        return base.getChildFile("Monitor Profiles");
    }
    static double value(const MonitorProfile& p,int i){
        if(i>=15)return i==15?p.trim:p.cross;
        auto& b=p.bands[i/3];return i%3==0?b.hz:i%3==1?b.db:b.q;
    }
    static void assign(MonitorProfile& p,int i,double x){
        if(i==15)p.trim=x;
        else if(i==16)p.cross=x;
        else {auto& b=p.bands[i/3];if(i%3==0)b.hz=x;else if(i%3==1)b.db=x;else b.q=x;}
    }
    void defaults(){
        MonitorProfile p;
        profiles.push_back({"Flat / custom","Start with a neutral curve for any device. Save a copy under your own name.",p});
        profiles.push_back({"EVE SC203 / hardware EQ","Flat software EQ. Check the speaker's Flat, Desk or Console setting before adding filters.",p});
        p.bands[4]={8500,-2,1.6};
        profiles.push_back({"DT 770 Pro / gentle treble","Optional treble cut. A starting point across variants, not a measured calibration.",p});
        p={};p.cross=16;
        profiles.push_back({"Headphones / crossfeed","Blend low frequencies between ears. Adjust to taste for any stereo headphones.",p});
        p={};p.bands[1]={180,-1.5,1.1};
        profiles.push_back({"Desktop / low-mid trim","Try this gentle cut only if a desk reflection is making the low mids sound heavy.",p});
    }
    bool exists(S title)const{
        for(auto& e:profiles)if(title.equalsIgnoreCase(e.name))return true;
        return false;
    }
    void restore(){
        auto files=folder.findChildFiles(juce::File::findFiles,false,"*.json");
        files.sort();
        for(auto& f:files){
            if(f.getSize()>16384)continue;
            auto v=juce::JSON::parse(f);
            auto title=v["name"].toString().trim();
            auto* values=v["values"].getArray();
            if((int)v["schema"]!=1||title.isEmpty()||title.length()>48||exists(title)||!values||values->size()!=17)continue;
            MonitorProfile p;bool ok=true;
            for(int i=0;i<17;++i){
                auto n=values->getReference(i);double x=n;
                if(!(n.isDouble()||n.isInt()||n.isInt64())||!std::isfinite(x)||x<knobs[i].getMinimum()||x>knobs[i].getMaximum()){ok=false;break;}
                assign(p,i,x);
            }
            if(ok)profiles.push_back({title,"Saved locally. Edits affect this output until you save another copy.",p});
        }
    }
    void saveCopy(){
        auto title=name.getText().trim();
        if(title.isEmpty()||exists(title)){info="Enter a new, unique profile name.";repaint();return;}
        auto p=dsp.slots[index()];p.enabled=false;
        juce::Array<juce::var> values;
        for(int i=0;i<17;++i)values.add(value(p,i));
        juce::var v(new juce::DynamicObject());auto* obj=v.getDynamicObject();
        obj->setProperty("schema",1);obj->setProperty("name",title);obj->setProperty("values",juce::var(values));
        auto file=folder.getChildFile(juce::Uuid().toString()+".json");
        if(folder.createDirectory().failed()||!file.replaceWithText(juce::JSON::toString(v))){
            info="Could not save this profile. Check the folder permissions.";repaint();return;
        }
        profiles.push_back({title,"Saved locally. Edits affect this output until you save another copy.",p});
        preset.addItem(title,int(profiles.size()));chosen[index()]=int(profiles.size());
        edited[index()]=false;name.clear();showSlot();info="Saved "+title+" locally.";repaint();
    }
    int index()const{return std::clamp(slot.getSelectedId()-1,0,2);}
    void commit(MonitorProfile p){
        const juce::ScopedLock guard(session.getEngine().getDeviceManager().deviceManager.getAudioCallbackLock());
        dsp.set(index(),p);
    }
    void select(int id){
        if(id<1||id>int(profiles.size()))return;
        auto p=profiles[id-1].p;p.enabled=dsp.slots[index()].enabled;
        commit(p);chosen[index()]=id;edited[index()]=false;showSlot();
    }
    void showSlot(){
        auto p=dsp.slots[index()];
        preset.setSelectedId(chosen[index()],juce::dontSendNotification);
        enable.setToggleState(p.enabled,juce::dontSendNotification);
        for(int i=0;i<17;++i)knobs[i].setValue(value(p,i),juce::dontSendNotification);
        info=profiles[chosen[index()]-1].note;repaint();
    }
    explicit CorrectionPanel(Session& s):session(s),dsp(s.monitorOut->correction),folder(directory()){
        setSize(756,525);defaults();
        for(auto* c:{&slot,&preset})addAndMakeVisible(c);
        for(auto* c:{&save,&flat})addAndMakeVisible(c);
        addAndMakeVisible(name);addAndMakeVisible(enable);
        slot.setName("Output to edit");preset.setName("Equipment profile");
        slot.addItemList({"Speakers A","Speakers B","Phones"},1);
        slot.setBounds(20,38,147,32);preset.setBounds(178,38,290,32);
        enable.setBounds(480,38,165,32);flat.setBounds(646,38,90,32);
        name.setBounds(20,473,285,32);save.setBounds(315,473,112,32);
        name.setInputRestrictions(48);name.setTextToShowWhenEmpty("New equipment profile name",grey);
        for(int i=0;i<17;++i){
            auto& k=knobs[i];addAndMakeVisible(k);
            k.setSliderStyle(juce::Slider::LinearHorizontal);
            k.setTextBoxStyle(juce::Slider::TextBoxRight,false,73,24);
            k.setColour(juce::Slider::thumbColourId,mint);
            if(i<15){
                int col=i%3;k.setBounds(55+col*230,224+32*(i/3),218,28);
                k.setName("Band "+S(1+i/3)+(col==0?" frequency":col==1?" gain":" Q"));
                if(col==0){k.setRange(20,20000,1);k.setSkewFactorFromMidPoint(1000);}
                if(col==1){k.setRange(-12,6,.1);k.setDoubleClickReturnValue(true,0);}
                if(col==2){k.setRange(.2,10,.05);k.setSkewFactorFromMidPoint(1.5);}
            }else{
                k.setBounds(i==15?20:380,410,344,30);k.setName(i==15?"Monitor trim in dB":"Crossfeed percent");
                k.setRange(i==15?-24:0,i==15?0:35,i==15?.1:1);
                k.setDoubleClickReturnValue(true,0);
            }
            k.onValueChange=[this,i]{
                auto p=dsp.slots[index()];assign(p,i,knobs[i].getValue());commit(p);
                edited[index()]=true;info="Edited for this output. Save a new profile to keep these settings.";repaint();
            };
        }
        restore();int id=0;for(auto& e:profiles)preset.addItem(e.name,++id);
        slot.setSelectedId(dsp.selected.load()+1,juce::dontSendNotification);
        slot.onChange=[this]{showSlot();};preset.onChange=[this]{select(preset.getSelectedId());};
        enable.onClick=[this]{auto p=dsp.slots[index()];p.enabled=enable.getToggleState();commit(p);repaint();};
        flat.onClick=[this]{select(1);};save.onClick=[this]{saveCopy();};
        timerCallback();showSlot();startTimerHz(5);
    }
    void timerCallback()override{int next=dsp.selected.load();if(active!=next){active=next;repaint();}}
    void paint(juce::Graphics& g)override{
        g.fillAll(juce::Colour(0xff10161e));
        auto label=[&](S t,int x,int y,int w,juce::Colour c,float size=14){
            g.setColour(c);g.setFont(size);g.drawText(t,x,y,w,21,juce::Justification::centredLeft);
        };
        auto& p=dsp.slots[index()];
        label("EDIT OUTPUT",21,11,145,grey,12);label(edited[index()]?"PROFILE   /   EDITED":"PROFILE",179,11,255,grey,12);
        label(S("Listening on ")+(active==0?"A":active==1?"B":"Phones")+(dsp.slots[active].enabled?"   /   Enabled":"   /   Bypassed"),478,11,260,active==index()?mint:gold);
        label(info,20,75,716,grey);
        g.setColour(juce::Colour(0xff172633));g.fillRoundedRectangle(20,102,716,90,5);
        auto sr=session.monitorOut->feed->rate.load();
        double maxHz=std::min(20000.,sr*.49);
        for(int f:{20,100,500,1000,5000,10000,20000})if(f<=maxHz){
            int x=43+int(665*std::log(f/20.)/std::log(maxHz/20.));
            g.setColour(juce::Colour(0xff324657));g.drawVerticalLine(x,105,167);
            label(f>=1000?S(f/1000)+"k":S(f),x-7,168,35,grey,11);
        }
        g.setColour(juce::Colour(0xff496274));g.drawHorizontalLine(136,24,732);
        MonitorCorrection::Path eq;auto on=p;on.enabled=true;eq.configure(on,sr);
        juce::Path path;
        for(int i=0;i<=665;++i){
            double f=20*std::pow(maxHz/20,i/665.);
            auto z=std::polar(1.,-juce::MathConstants<double>::twoPi*f/sr);
            double gain=1;
            for(auto& b:eq.eq)gain*=std::abs((b.b0+b.b1*z+b.b2*z*z)/(1.+b.a1*z+b.a2*z*z));
            float y=float(136-2.5*std::clamp(20*std::log10(gain),-12.,12.));
            if(!i)path.startNewSubPath(43,y);else path.lineTo(43+i,y);
        }
        g.setColour(p.enabled?mint:grey);g.strokePath(path,juce::PathStrokeType(2));
        label("Frequency (Hz)",55,199,205,grey);label("Gain (dB)",285,199,205,grey);label("Q   /   Bandwidth",515,199,210,grey);
        for(int i=0;i<5;++i)label(S(i+1),25,227+i*32,24,mint);
        label("Trim (dB)",21,386,200,white);label("Crossfeed (%)   /   700 Hz low-pass",381,386,350,white);
        label("Total trim   "+S(p.attenuation(),1)+" dB   /   Includes headroom for EQ boosts",20,443,710,grey);
        label("Switch outputs in Mix > Monitor",465,478,280,mint);
    }
};
struct CorrectionWindow final:juce::DocumentWindow{
    explicit CorrectionWindow(Session& s):DocumentWindow("Monitoring Correction",juce::Colour(0xff10161e),closeButton|minimiseButton){
        setUsingNativeTitleBar(true);setContentOwned(new CorrectionPanel(s),true);centreWithSize(getWidth(),getHeight());
    }
    void closeButtonPressed()override{setVisible(false);}
};
