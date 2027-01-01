#pragma once
#include "ListeningEnvironment.h"
struct EnvironmentPanel final:juce::Component {
    using S=juce::String;
    using Model=ListeningEnvironment::Model;
    struct Entry{S title,hint; Model model;};
    std::vector<Entry> bank{
        {"Car","Check kick and bass against the vocal in a small reflective cabin.",{43,14500,72,95,4,18,5}},
        {"Phone","Listen for vocal clarity and missing bass harmonics in mono.",{330,8500,0,2600,3,0,4}},
        {"Laptop","Check whether the groove survives on small, closely spaced speakers.",{165,12500,35,1600,2,6,6}},
        {"TV","Check dialogue and music balance with living room reflections.",{90,15000,58,2100,1.5,15,15}},
        {"Club","Check low-end buildup and transient definition with stronger reflections.",{32,14500,78,65,5,30,32}},
        {"Studio","Listen for stereo placement with wide nearfields and mild reflections.",{42,20000,100,1000,0,5,9}}
    };
    static constexpr const char* labels[]={"Low cut (Hz)","High cut (Hz)","Stereo width (%)","Focus (Hz)","Focus gain (dB)","Reflections (%)","First delay (ms)"};
    static constexpr double lo[]={20,2000,0,40,-9,0,1},hi[]={800,20000,100,10000,6,40,50};
    using Member=double Model::*;
    static constexpr Member fields[]={&Model::low,&Model::high,&Model::width,&Model::focus,&Model::gain,&Model::room,&Model::delay};
    Session& session;
    ListeningEnvironment& engine;
    juce::File folder;
    juce::TextButton presets[6],save{"Save as new"},reset{"Revert"};
    juce::ToggleButton enable{"Audition"};
    juce::ComboBox custom;
    juce::TextEditor title;
    juce::Slider sliders[7];
    juce::Colour mint{0xff66e3c4},grey{0xffacc0d1},white{0xffedf5fc},gold{0xffffc579};
    int selected=0;
    bool edited=false;
    S status;
    Model model;
    bool exists(const S& name)const{for(auto& e:bank)if(e.title.equalsIgnoreCase(name))return true;return false;}
    void commit(){
        model.enabled=enable.getToggleState();
        {const juce::ScopedLock guard(session.getEngine().getDeviceManager().deviceManager.getAudioCallbackLock());engine.set(model);}
        repaint();
    }
    void bypass(){enable.setToggleState(false,juce::dontSendNotification);commit();}
    void choose(int index){
        if(index<0||index>=int(bank.size()))return;
        selected=index;model=bank[index].model;edited=false;status=bank[index].hint;
        for(int i=0;i<6;++i)presets[i].setToggleState(index==i,juce::dontSendNotification);
        for(int i=0;i<7;++i)sliders[i].setValue(model.*fields[i],juce::dontSendNotification);
        custom.setSelectedId(index>=6?index+1:0,juce::dontSendNotification);
        commit();
    }
    void add(const S& name,Model m){
        m.enabled=false;bank.push_back({name,"Custom environment. Adjust the controls and save a new version to keep edits.",m});
        custom.addItem(name,int(bank.size()));
    }
    void restore(){
        auto files=folder.findChildFiles(juce::File::findFiles,false,"*.json");files.sort();
        for(auto& f:files){
            if(f.getSize()>16384)continue;
            auto v=juce::JSON::parse(f);auto name=v["name"].toString().trim();auto* data=v["params"].getArray();
            if((int)v["schema"]!=1||name.isEmpty()||name.length()>40||exists(name)||!data||data->size()!=7)continue;
            Model m;bool ok=true;
            for(int i=0;i<7;++i){
                auto n=data->getReference(i);double x=n;
                if(!(n.isDouble()||n.isInt()||n.isInt64())||!std::isfinite(x)||x<lo[i]||x>hi[i]){ok=false;break;}
                m.*fields[i]=x;
            }
            if(ok)add(name,m);
        }
    }
    void saveCopy(){
        auto name=title.getText().trim();
        if(name.isEmpty()||exists(name)){status="Enter a unique name for this environment.";repaint();return;}
        juce::Array<juce::var> data;for(auto field:fields)data.add(model.*field);
        juce::var v(new juce::DynamicObject());auto* obj=v.getDynamicObject();
        obj->setProperty("schema",1);obj->setProperty("name",name);obj->setProperty("params",juce::var(data));
        auto file=folder.getChildFile(juce::Uuid().toString()+".json");
        if(folder.createDirectory().failed()||!file.replaceWithText(juce::JSON::toString(v))){
            status="Could not save this environment. Check folder permissions.";repaint();return;
        }
        add(name,model);title.clear();choose(int(bank.size())-1);
        status="Saved "+name+" locally.";repaint();
    }
    explicit EnvironmentPanel(Session& s):session(s),engine(s.monitorOut->environment){
        auto root=SongFile::home==juce::File()?juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory).getChildFile("Application Support/Music Lab Studio"):SongFile::home;
        folder=root.getChildFile("Listening Environments");
        setSize(760,502);
        addAndMakeVisible(enable);enable.setBounds(633,11,110,32);enable.onClick=[this]{commit();};
        for(int i=0;i<6;++i){
            auto& b=presets[i];addAndMakeVisible(b);b.setButtonText(bank[i].title);
            b.setBounds(20+121*i,53,114,34);b.setColour(juce::TextButton::buttonOnColourId,mint);
            b.setColour(juce::TextButton::textColourOnId,juce::Colour(0xff10161e));b.onClick=[this,i]{choose(i);};
        }
        for(int i=0;i<7;++i){
            auto& k=sliders[i];addAndMakeVisible(k);k.setName(labels[i]);
            k.setRange(lo[i],hi[i],i==4?.5:1);
            if(i==3)k.setSkewFactorFromMidPoint(1000);
            k.setSliderStyle(juce::Slider::LinearHorizontal);
            k.setTextBoxStyle(juce::Slider::TextBoxRight,false,65,23);
            k.setColour(juce::Slider::thumbColourId,mint);
            k.setBounds(141+366*(i%2),254+39*(i/2),229,27);
            k.onValueChange=[this,i]{model.*fields[i]=sliders[i].getValue();edited=true;status="Custom edits are temporary until saved.";commit();};
        }
        addAndMakeVisible(reset);reset.setBounds(631,371,104,27);reset.onClick=[this]{choose(selected);};
        addAndMakeVisible(custom);custom.setBounds(20,418,258,31);custom.setName("Saved environments");
        custom.setTextWhenNothingSelected("Saved environments");custom.onChange=[this]{choose(custom.getSelectedId()-1);};
        addAndMakeVisible(title);title.setBounds(290,418,303,31);title.setInputRestrictions(40);
        title.setTextToShowWhenEmpty("New environment name",grey);
        addAndMakeVisible(save);save.setBounds(605,418,130,31);save.onClick=[this]{saveCopy();};
        restore();choose(0);
    }
    void paint(juce::Graphics& g)override{
        auto label=[&](S word,int x,int y,int w,juce::Colour colour,float size=14){
            g.setFont(size);g.setColour(colour);g.drawText(word,x,y,w,22,juce::Justification::centredLeft);
        };
        g.fillAll(juce::Colour(0xff10161e));
        label(S(model.enabled?"LIVE    /    ":"BYPASSED    /    ")+bank[selected].title+(edited?"   *":""),20,16,410,model.enabled?mint:gold,17);
        label("Monitor only",504,16,120,grey);
        label(status,20,94,717,white);
        g.setColour(juce::Colour(0xff172531));g.fillRoundedRectangle(20,125,719,115,5);
        double rate=session.monitorOut->feed->rate.load(),upper=std::min(20000.,rate*.47);
        auto scale=[&](double f){return int(63+650*std::log(f/20)/std::log(upper/20));};
        for(int f:{20,50,100,200,500,1000,2000,5000,10000,20000})if(f<=upper){
            int x=scale(f);g.setColour(juce::Colour(0xff334657));g.drawVerticalLine(x,134,215);
            label(f>=1000?S(f/1000)+"k":S(f),x-8,215,38,grey,11);
        }
        for(int db:{0,-12,-24,-36}){
            int y=139-2*db;g.setColour(juce::Colour(0xff334657));g.drawHorizontalLine(y,62,714);label(S(db),30,y-11,31,grey,11);
        }
        MonitorCorrection::Bell h,l,b;
        ListeningEnvironment::Path::cutoff(h,rate,model.low,true);
        ListeningEnvironment::Path::cutoff(l,rate,model.high,false);
        b.set({model.focus,model.gain,.85},rate);
        juce::Path line;
        for(int i=0;i<=650;++i){
            double f=20*std::pow(upper/20,i/650.);
            auto z=std::polar(1.,-juce::MathConstants<double>::twoPi*f/rate);
            auto mag=[&](const auto& q){return std::abs((q.b0+q.b1*z+q.b2*z*z)/(1.+q.a1*z+q.a2*z*z));};
            double db=20*std::log10(mag(h)*mag(l)*mag(b))-std::max(0.,model.gain);
            float y=float(139-2*std::clamp(db,-38.,0.));
            if(!i)line.startNewSubPath(63,y);else line.lineTo(63+i,y);
        }
        g.setColour(model.enabled?mint:grey);g.strokePath(line,juce::PathStrokeType(2));
        for(int i=0;i<7;++i)label(labels[i],20+366*(i%2),256+39*(i/2),121,white,13);
        label("Curve shows direct EQ. Closing this window bypasses the environment and keeps equipment correction.",20,464,723,grey,13);
    }
};
struct EnvironmentWindow final:juce::DocumentWindow{
    explicit EnvironmentWindow(Session& s):DocumentWindow("Listening Environments",juce::Colour(0xff10161e),closeButton|minimiseButton){
        setUsingNativeTitleBar(true);setContentOwned(new EnvironmentPanel(s),true);centreWithSize(getWidth(),getHeight());
    }
    void closeButtonPressed()override{static_cast<EnvironmentPanel*>(getContentComponent())->bypass();setVisible(false);}
};
