#include "PresetBrowser.h"
#include "MechanicalSlider.h"
#pragma once
#include "VuView.h"
#include "Session.h"
#include "Theme.h"

/** The top of a console channel: trim, polarity and low cut, then the EQ, from the highest band to the lowest. */
struct ChannelPanel : juce::Component
{
    struct BoardPanel : juce::Component
    {
        juce::Component::SafePointer<ChannelPanel> owner;
        Pedalboard::State state;
        std::array<MechanicalSlider,8> knobs;
        struct Footswitch : juce::TextButton
        {
            void paintButton(juce::Graphics& g, bool over, bool down) override
            {
                using namespace juce;
                auto r=getLocalBounds().toFloat().reduced(1);
                g.setColour(over || hasKeyboardFocus(true) ? Colours::wheat : Colour(0xff575557));
                g.drawRoundedRectangle(r,6,1.5f);
                auto rim=Rectangle<float>(28,28).withCentre({17,19});
                g.setGradientFill(ColourGradient(Colour(0xffeee6d6),17,5,Colour(0xff56565b),17,33,false));
                g.fillEllipse(rim);
                g.setColour(Colour(0xff1d1d1f));g.fillEllipse(rim.reduced(3));
                g.setGradientFill(ColourGradient(Colour(0xfffcf9ed),14,11,Colour(0xff85888b),20,27,false));
                g.fillEllipse(rim.reduced(down?6.f:4.f).translated(0,down?1.f:-1.f));
                g.setColour(getButtonText()=="ON" ? Colours::wheat : Colour(0xffdbdbda));
                g.setFont(FontOptions(12.f,Font::bold));
                g.drawText(getButtonText(),31,0,32,38,Justification::centred);
            }
        };
        std::array<Footswitch,4> stomps;
        std::array<juce::TextButton,4> left, right;
        juce::TextButton position, remove {"Remove"}, bypass, anti {"Drive / Fuzz ADAA"};
        bool off = false;
        float wet = 1;
        explicit BoardPanel (ChannelPanel& p) : owner (&p), state (p.session.tracks[p.track]->json)
        {
            const auto& track = p.session.tracks[p.track]->json;
            auto fx = Pedalboard::find (track);
            if (! fx.isObject()) state.on.fill (false);
            off = (bool)fx["bypass"];
            wet = (float)(double)fx.getProperty ("wet",1.);
            addAndMakeVisible (position); addAndMakeVisible (remove); addAndMakeVisible (bypass);
            if (! fx.isObject()) state.adaa = true;
            addAndMakeVisible (anti);
            anti.setBounds (181,8,168,28);
            anti.setTooltip ("Antiderivative antialiasing smooths the clipping of Honey Drive and Velvet Fuzz.");
            anti.onClick = [this] { state.adaa = ! state.adaa; save(); };
            position.setBounds (10,8,165,28);
            position.setEnabled (GuitarAmp::find (track).isObject());
            position.onClick = [this] { state.after=!state.after; save(); };
            bypass.setBounds (355,8,105,28);
            bypass.onClick = [this] { off=!off; save(); };
            remove.setBounds (465,8,98,28);
            remove.onClick = [this] {
                if (!owner) return;
                owner->session.checkpoint();
                owner->session.setBoard (owner->track,{},false);
                if (owner->onChange) owner->onChange();
                if (auto* box=findParentComponentOfClass<juce::CallOutBox>()) box->dismiss();
            };
            for (size_t i=0;i<8;++i)
            {
                auto& k=knobs[i];
                addAndMakeVisible (k);
                k.setTitle (Pedalboard::keys[i]);
                k.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
                k.setTextBoxStyle (juce::Slider::TextBoxBelow,false,48,18);
                k.setRange (0,10,.1);
                k.setValue (state.values[i],juce::dontSendNotification);
                k.onDragStart = [this] { if (owner) owner->session.checkpoint(); };
                k.onValueChange = [this,i] { state.values[i]=(float)knobs[i].getValue(); save(false); };
            }
            for (size_t i=0;i<4;++i)
            {
                for (auto* b : {static_cast<juce::TextButton*>(&stomps[i]),&left[i],&right[i]}) addAndMakeVisible (b);
                stomps[i].setTitle (Pedalboard::names[i]);
                stomps[i].onClick = [this,i] { state.on[i]=!state.on[i]; save(); };
                left[i].setButtonText ("<"); right[i].setButtonText (">");
                left[i].onClick = [this,i] { if (i>0) { std::swap (state.order[i],state.order[i-1]); save(); } };
                right[i].onClick = [this,i] { if (i<3) { std::swap (state.order[i],state.order[i+1]); save(); } };
            }
            setSize (574,278);
            sync();
        }
        void sync()
        {
            anti.setToggleState (state.adaa, juce::dontSendNotification);
            position.setButtonText (state.after ? "After amp" : "Before amp");
            bypass.setButtonText (off ? "Enable board" : "Bypass board");
            for (size_t i=0;i<4;++i)
            {
                int x=10+140*(int)i;
                auto id=(size_t)state.order[i];
                for (size_t j=0;j<2;++j) knobs[id*2+j].setBounds (x+5+(int)j*61,80,60,79);
                stomps[id].setBounds (x+34,194,64,38);
                stomps[id].setButtonText (state.on[id] ? "ON" : "OFF");
                stomps[id].setColour (juce::TextButton::buttonColourId,juce::Colour (0xff434449));
                left[i].setBounds (x+10,239,50,26); right[i].setBounds (x+72,239,50,26);
                left[i].setEnabled (i>0); right[i].setEnabled (i<3);
            }
            repaint();
        }
        void save (bool checkpoint=true)
        {
            if (!owner) return;
            if (checkpoint) owner->session.checkpoint();
            juce::var fx (new juce::DynamicObject()), params (new juce::DynamicObject());
            auto& p=*params.getDynamicObject();
            int route=0;
            for (size_t i=0;i<4;++i)
            {
                route=route*10+state.order[i]+1;
                p.setProperty (Pedalboard::switches[i],(int)state.on[i]);
            }
            for (size_t i=0;i<8;++i) p.setProperty (Pedalboard::keys[i],state.values[i]);
            p.setProperty ("route",route);
            p.setProperty ("studioADAA", (int)state.adaa);
            auto& obj=*fx.getDynamicObject();
            obj.setProperty ("type",Pedalboard::type); obj.setProperty ("params",params);
            obj.setProperty ("wet",wet); obj.setProperty ("bypass",off);
            owner->session.setBoard (owner->track,fx,state.after);
            sync();
            if (owner->onChange) owner->onChange();
        }
        void paint (juce::Graphics& g) override
        {
            g.fillAll (juce::Colour (0xff1b1b1c));
            g.setColour (juce::Colours::wheat);

            for (int i=0;i<4;++i)
            {
                int x=10+140*i;
                auto id=(size_t)state.order[(size_t)i];
                auto colour=juce::Colour (Pedalboard::colours[id]);
                g.setGradientFill (juce::ColourGradient (colour,(float)x,45,colour.darker(.55f),(float)x,235,false));
                g.fillRoundedRectangle ((float)x,45,132,191,9);
                g.setColour (juce::Colours::black);
                g.drawText (Pedalboard::names[id],x,49,132,25,juce::Justification::centred);
                g.fillRoundedRectangle ((float)x+3,76,126,89,5);
                for (size_t j=0;j<2;++j) g.drawText (knobs[id*2+j].getTitle().toUpperCase(),x+4+(int)j*61,166,61,20,juce::Justification::centred);
                g.setColour(juce::Colours::white.withAlpha(.38f));
                g.drawRoundedRectangle(float(x)+1,46,130,189,8,1);
                g.setColour(juce::Colours::black.withAlpha(.45f));
                g.fillRoundedRectangle(float(x)+31,192,70,43,8);
                if(state.on[id] && !off)
                {
                    g.setGradientFill(juce::ColourGradient(juce::Colour(0xcaffdf61),x+17.f,212,juce::Colour(0x00ff9f00),x+32.f,212,true));
                    g.fillEllipse(float(x)+3,198,29,29);
                }
                g.setColour (state.on[id] && !off ? juce::Colours::yellow : juce::Colours::black);
                g.fillEllipse ((float)x+12,207,11,11);
            }
        }
    };
    VuButton choirButton {"Choir"};
    VuButton boardButton {"Pedals"};
    LevelLight choirLight, boardLight, ampLight;
    std::function<void (const juce::String& stage)> onVu;

    struct AmpPanel : juce::Component
    {
        juce::Component::SafePointer<ChannelPanel> owner;
        juce::ComboBox model, mic;
        studioPresets::Picker programs;
        std::array<juce::Slider,3> placement;
        bool moving=false, below=false;
        const juce::Rectangle<int> field {16,198,237,140};
        CabinetMic::Placement position() const
        {
            return {mic.getSelectedItemIndex(),int(placement[0].getValue()),
                    int(placement[1].getValue()),int(placement[2].getValue())};
        }
        void place (CabinetMic::Placement v)
        {
            mic.setSelectedId (v.mic+1,juce::dontSendNotification);
            const int values[]{v.edge,v.distance,v.angle};
            for (int i=0;i<3;++i) placement[i].setValue(values[i],juce::dontSendNotification);
        }
        void moveMic (juce::Point<int> p)
        {
            auto v=position();
            v.distance=juce::jlimit(1,100,1+juce::roundToInt((p.x-64)*99./142));
            below=p.y>268;
            v.edge=juce::jlimit(0,100,juce::roundToInt(std::abs(p.y-268)*100./54));
            place(v);
            save();
        }
        void mouseDown (const juce::MouseEvent& e) override
        {
            moving=owner && field.contains(e.getPosition()) && mic.getSelectedItemIndex()>0;
            if (moving) { owner->session.checkpoint(); moveMic(e.getPosition()); }
        }
        void mouseDrag (const juce::MouseEvent& e) override { if (moving) moveMic(e.getPosition()); }
        void mouseUp (const juce::MouseEvent&) override { moving=false; }
        juce::TextButton power {"Bypass"}, remove {"Remove"};
        std::array<MechanicalSlider,6> knobs;
        bool active = false;
        explicit AmpPanel (ChannelPanel& p) : owner (&p)
        {
            auto fx = GuitarAmp::find (p.session.tracks[p.track]->json);
            GuitarAmp::State state (fx);
            active = fx.isObject() && ! (bool) fx["bypass"];
            for (int i=0;i<4;++i) model.addItem (GuitarAmp::voices[i].name,i+1);
            model.setSelectedId (state.model+1,juce::dontSendNotification);
            addAndMakeVisible (model);
            addAndMakeVisible (power);
            addAndMakeVisible (remove);
            model.setBounds (12,12,144,30);
            model.setTitle ("Amp voice");
            addAndMakeVisible(programs);
            programs.setBounds(162,12,218,30);
            programs.setTitle("Amp and mic presets by decade");
            programs.setTextWhenNothingSelected("Decade presets");
            for (int i=0;i<int(std::size(CabinetMic::presets));++i)
                programs.addItem(CabinetMic::presets[i].name,i+1);
            using namespace studioPresets;
            programs.family="Guitar Amp";
            programs.read=[this](int i){
                auto v=position();
                Values result{double(model.getSelectedItemIndex())};
                if(i>=0){
                    const auto& patch=CabinetMic::presets[i];
                    result[0]=patch.model;
                    result.insert(result.end(),patch.knobs.begin(),patch.knobs.end());
                    v=patch.placement;
                }else for(int k=0;k<5;++k)result.push_back(knobs[k].getValue());
                for(int x:{v.mic,v.edge,v.distance,v.angle})result.push_back(x);
                result.push_back(knobs[5].getValue());
                return result;
            };
            programs.valid=[](const Values& v){
                constexpr int limits[]{3,10,10,10,10,10,5,100,100,75,10};
                if(v.size()!=std::size(limits))return false;
                for(size_t i=0;i<v.size();++i)
                    if(!std::isfinite(v[i]) || v[i]<0 || v[i]>limits[i] || ((i==0 || (i>=6 && i<=9)) && std::floor(v[i])!=v[i]))return false;
                return v[8]>=1;
            };
            auto placementOf=[](const Values& v){return CabinetMic::Placement{int(v[6]),int(v[7]),int(v[8]),int(v[9])};};
            programs.audition=[this,placementOf](const Values& v)->Stop{
                if(!owner || owner->session.isRecording())return {};
                for(auto& d:owner->session.devices(owner->track))
                    if(d.unit==InsertUnit::ampType && d.on)
                        if(auto* u=dynamic_cast<InsertUnit*>(d.plugin)){
                            auto settings=u->currentSettings();
                            settings.amp.model=int(v[0]);
                            std::copy_n(v.begin()+1,5,settings.amp.values.begin());
                            settings.amp.placement=placementOf(v);
                            settings.amp.wet=v[10]/10;
                            return u->comparison->begin(settings);
                        }
                return {};
            };
            programs.commit=[this,placementOf](const Values& v){
                if(!owner || owner->session.isRecording())return;
                owner->session.checkpoint();
                model.setSelectedId(int(v[0])+1,juce::dontSendNotification);
                for(size_t i=0;i<5;++i)knobs[i].setValue(v[i+1],juce::dontSendNotification);
                knobs[5].setValue(v[10],juce::dontSendNotification);
                place(placementOf(v));
                active=true;
                save();
            };
            programs.onChange=[this]{if(programs.getSelectedId())programs.commit(programs.read(programs.getSelectedItemIndex()));};
            addAndMakeVisible(mic);
            mic.setTitle("Cabinet microphone");
            mic.setTooltip("Direct cabinet preserves the original tone. Drag toward the rim for a softer top end.");
            mic.setBounds(268,170,292,29);
            for (int i=0;i<int(std::size(CabinetMic::profiles));++i)
                mic.addItem(CabinetMic::profiles[i].name,i+1);
            mic.onChange=[this] { if(owner){ owner->session.checkpoint(); save(); } };
            const char* titles[]{"Cone position","Distance","Off axis"};
            const char* units[]{" %"," cm"," deg"};
            for(int i=0;i<3;++i)
            {
                auto& slider=placement[i];
                addAndMakeVisible(slider);
                slider.setTitle(titles[i]);
                const char* tips[]{"Move from the bright centre to the darker rim.",
                                   "Move closer for more bass with directional mics.",
                                   "Turn away from the cone to soften high frequencies."};
                slider.setTooltip(tips[i]);
                slider.setSliderStyle(juce::Slider::LinearHorizontal);
                slider.setTextBoxStyle(juce::Slider::TextBoxRight,false,62,23);
                slider.setBounds(268,218+46*i,292,27);
                slider.setRange(i==1?1:0,i==2?75:100,1);
                slider.setTextValueSuffix(units[i]);
                slider.setScrollWheelEnabled(false);
                slider.setColour(juce::Slider::trackColourId,juce::Colour(0xffe2af66));
                slider.onDragStart=[this]{ if(owner) owner->session.checkpoint(); };
                slider.onValueChange=[this]{save();};
            }
            place(state.placement);
            power.setBounds (386,12,85,30);
            remove.setBounds (477,12,85,30);
            for (size_t i=0;i<6;++i)
            {
                auto& k = knobs[i];
                addAndMakeVisible (k);
                k.setBounds (17+(int)i*95,52,66,82);
                k.setTitle (i==5 ? "Mix" : GuitarAmp::keys[i]);
                k.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
                k.setTextBoxStyle (juce::Slider::TextBoxBelow,false,52,19);
                k.setRange (0,10,.1);
                k.setColour (juce::Slider::rotarySliderFillColourId,juce::Colour (0xffedbf72));
                k.setValue (i==5 ? 10*(double)fx.getProperty ("wet",1.) : state.values[i],juce::dontSendNotification);
                k.onDragStart = [this] { if (owner) owner->session.checkpoint(); };
                k.onValueChange = [this] { save(); };
            }
            model.onChange = [this] {
                if (! owner) return;
                owner->session.checkpoint();
                for (size_t i=0;i<5;++i) knobs[i].setValue (GuitarAmp::voices[model.getSelectedId()-1].defaults[i],juce::dontSendNotification);
                active = true;
                save();
            };
            power.onClick = [this] { if (owner) { owner->session.checkpoint(); active = !active; save(); } };
            remove.onClick = [this] {
                if (! owner) return;
                owner->session.checkpoint();
                owner->session.setAmp (owner->track,{});
                if (owner->onChange) owner->onChange();
                if (auto* box = findParentComponentOfClass<juce::CallOutBox>()) box->dismiss();
            };
            sync();
            setSize (574,368);
        }
        void sync()
        {
            int selected=0;
            for(int i=0;i<int(std::size(CabinetMic::presets));++i)
            {
                const auto& patch=CabinetMic::presets[i];
                if (patch.model!=model.getSelectedItemIndex() || patch.placement!=position()) continue;
                bool match=true;
                for(size_t k=0;k<5;++k) match &= std::abs(knobs[k].getValue()-patch.knobs[k])<.001;
                if(match) selected=i+1;
            }
            programs.setSelectedId(selected,juce::dontSendNotification);
            for(auto& slider:placement) slider.setEnabled(mic.getSelectedItemIndex()>0);
            power.setButtonText (active ? "Bypass" : "Enable");
            remove.setEnabled (owner && GuitarAmp::find (owner->session.tracks[owner->track]->json).isObject());
            repaint();
        }
        void save()
        {
            if (! owner) return;
            juce::var fx (new juce::DynamicObject()), params (new juce::DynamicObject());
            const auto v=position();
            params.getDynamicObject()->setProperty("studioMic",v.mic);
            params.getDynamicObject()->setProperty("studioEdge",v.edge);
            params.getDynamicObject()->setProperty("studioDistance",v.distance);
            params.getDynamicObject()->setProperty("studioAngle",v.angle);
            params.getDynamicObject()->setProperty ("model",model.getSelectedId()-1);
            for (size_t i=0;i<5;++i) params.getDynamicObject()->setProperty (GuitarAmp::keys[i],knobs[i].getValue());
            auto& obj = *fx.getDynamicObject();
            obj.setProperty ("type","browser-guitar-amp");
            obj.setProperty ("bypass",!active);
            obj.setProperty ("wet",knobs[5].getValue()/10);
            obj.setProperty ("params",params);
            owner->session.setAmp (owner->track,fx);
            sync();
            if (owner->onChange) owner->onChange();
        }
        void paint (juce::Graphics& g) override
        {
            using namespace juce;
            const Colour brass(0xffedbf72), cream(0xfff5e5c8);
            const Colour finishes[]{Colour(0xff415359),Colour(0xff71412c),Colour(0xff66502b),Colour(0xff31313a)};
            g.fillAll(Colour(0xff191816));
            g.setGradientFill(ColourGradient(finishes[model.getSelectedItemIndex()],0,0,Colour(0xff1e1c1a),0,155,false));
            g.fillRect(0,0,574,156);
            g.setColour(brass);
            g.fillRect(0,155,574,2);
            g.setFont(FontOptions(12.f,Font::bold));
            for (auto& k : knobs) g.drawText(k.getTitle().toUpperCase(),k.getX(),135,66,18,Justification::centred);
            g.setColour(active?Colour(0xffff923c):Colours::darkgrey);
            g.fillEllipse(19.f,177.f,9.f,9.f);
            g.setColour(cream);
            g.drawText("CABINET   /   MIC POSITION",35,170,215,24,Justification::centredLeft);
            for (auto& slider:placement)
                g.drawText(slider.getTitle().toUpperCase(),270,slider.getY()-17,175,17,Justification::centredLeft);
            const auto v=position();
            g.setColour(Colour(0xff0e1112));g.fillRoundedRectangle(field.toFloat(),5);
            g.setColour(Colour(0xff273031));
            for(int x=64;x<250;x+=18) g.drawVerticalLine(x,201,335);
            for(int y=214;y<=322;y+=18) g.drawHorizontalLine(y,62,250);
            // Side view. The cone is radially symmetric about the dotted centre line.
            g.setColour(Colour(0xff96744d));g.fillRect(21,206,40,124);
            g.setColour(Colour(0xff322a22));
            for(int y=207;y<329;y+=4) g.drawHorizontalLine(y,21,60);
            for(int x=23;x<60;x+=5) g.drawVerticalLine(x,206,330);
            g.setColour(cream);
            g.drawLine(55,214,30,265,3);g.drawLine(30,271,55,322,3);
            g.fillEllipse(26.f,258.f,16.f,20.f);
            g.setColour(brass);
            g.drawText(v.mic?"Drag mic or adjust sliders":"Select a microphone to place it",13,340,245,22,Justification::centred);
            g.drawText("0% centre    /    100% rim",267,340,290,22,Justification::centred);
            if(!v.mic) return;
            const float x=64+(v.distance-1)*142.f/99, y=268+(below?1.f:-1.f)*v.edge*.54f;
            g.setColour(brass.withAlpha(.62f));g.drawLine(60,y,x,y,1.5f);
            g.fillEllipse(56,y-3,6,6);
            Graphics::ScopedSaveState state(g);
            g.addTransform(AffineTransform::rotation((below?-1.f:1.f)*v.angle*MathConstants<float>::pi/180).translated(x,y));
            g.setGradientFill(ColourGradient(Colour(0xffccc9c4),0,-5,Colour(0xff3d4247),0,5,false));
            g.fillRoundedRectangle(9,-5,29,10,2);
            g.setColour(Colour(0xff24282a));g.fillRoundedRectangle(0,-8,14,16,4);
            g.setColour(cream);
            for(int i=2;i<13;i+=3)g.drawVerticalLine(i,-6,6);
            g.setColour(brass);g.fillRect(14,-6,3,12);
        }
    };
    VuButton ampButton {"Amp"};

    struct Knob : MechanicalSlider
    {
        Knob (ChannelPanel& p, int which) : value (which)
        {
            const auto& r = ChannelStrip::ranges[which];
            const juce::String key (r.key);
            setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
            setTextBoxStyle (juce::Slider::NoTextBox, false, 0, 0);
            setRange (r.low, r.high, 0);
            if (r.low > 0) setSkewFactorFromMidPoint (std::sqrt ((double) r.low * r.high));        // frequencies and widths by ear, not by number
            setDoubleClickReturnValue (true, r.normal);
            setPopupDisplayEnabled (true, false, &p);
            setScrollWheelEnabled (false);
            setWantsKeyboardFocus (false);
            textFromValueFunction = [which] (double v) { return words (which, v); };
            onDragStart = [&p] { p.session.checkpoint(); };
            onValueChange = [&p, this] { p.session.setStrip (p.track, ChannelStrip::ranges[value].key, getValue()); p.repaint(); };
            onDragEnd = [&p] { if (p.onChange) p.onChange(); };
        }
        const int value;
    };

    static juce::String words (int which, double v)
    {
        switch (which)
        {
            case ChannelStrip::loF: case ChannelStrip::midF: case ChannelStrip::upperF: case ChannelStrip::hiF: case ChannelStrip::cutoff:
                return v < 1000 ? juce::String (juce::roundToInt (v)) + " Hz" : juce::String (v / 1000, 1) + " kHz";
            case ChannelStrip::midQ: case ChannelStrip::upperQ: case ChannelStrip::resonance:
                return juce::String (v, 2);
            default: return (v > 0.05 ? "+" : "") + juce::String (v, 1) + " dB";
        }
    }

    ChannelPanel (Session& s, int index) : session (s), track (index)
    {
        static const char* names[] { "trim", "low gain", "low frequency", "low mid gain", "low mid frequency", "low mid width", "high mid gain", "high mid frequency", "high mid width", "high gain", "high frequency", "low-pass frequency", "low-pass emphasis" };
        for (int i = 0; i < ChannelStrip::numValues; ++i) { addAndMakeVisible (knobs.add (new Knob (*this, i))); knobs.getLast()->getProperties().set ("what", names[i]); }
        const std::tuple<juce::TextButton*, const char*, const char*> switches[] {
            { &phase, "phase", "Polarity: turns the wave upside down. Try it when two microphones on one sound make it thin." },
            { &lowCut, "hpf", "Low cut at 80 Hz: takes out rumble and bumps" },
            { &eq, "eqOn", "EQ on or off, to compare" },
            { &lowpass, "lowpass", "Low-pass: takes away everything above its frequency" } };
        for (auto& [b, key, tip] : switches)
        {
            addAndMakeVisible (b);
            b->setTooltip (tip);
            b->setWantsKeyboardFocus (false);
            b->onClick = [this, b, key]
            {
                session.checkpoint();
                session.setStrip (track, key, ! b->getToggleState());
                if (onChange) onChange();
            };
        }
        addAndMakeVisible (choirButton);
        choirButton.setTooltip ("Live Choir: sings harmonies from one voice, before pedals and amp. Lit when it is on.");
        choirButton.onClick = [this] { if (onChoir) onChoir(); };
        addAndMakeVisible (boardButton);
        boardButton.onClick = [this] {
            juce::CallOutBox::launchAsynchronously (std::make_unique<BoardPanel> (*this),boardButton.getScreenBounds(),nullptr);
        };
        addAndMakeVisible (ampButton);
        ampButton.onClick = [this] {
            juce::CallOutBox::launchAsynchronously (std::make_unique<AmpPanel> (*this),ampButton.getScreenBounds(),nullptr);
        };
        for (auto& [button, light, id] : builtIn())
        {
            addChildComponent (light);
            button->onVu = light->onOpen = [this, id = juce::String (id)] { if (onVu) onVu (id); };
        }
        refresh (true);
    }

    std::array<std::tuple<VuButton*, LevelLight*, const char*>, 3> builtIn()    { return { { { &choirButton, &choirLight, InsertUnit::choirType }, { &boardButton, &boardLight, InsertUnit::boardType }, { &ampButton, &ampLight, InsertUnit::ampType } } }; }

    /** The lights show only on what is switched on. */
    void showLevels (const juce::Array<Session::Stage>& stages)
    {
        for (auto& [button, light, id] : builtIn())
            for (auto& s : stages)
                if (s.id == id) { light->setVisible (s.on); light->show (s.in); }
    }

    void refresh (bool may)
    {
        const auto& json = session.tracks[track]->json;
        auto fx = GuitarAmp::find (json);
        const bool full = ! fx.isObject() && json["effects"].isArray() && json["effects"].getArray()->size() >= 8;
        auto board = Pedalboard::find (json);
        boardButton.setEnabled (may && (board.isObject() || !json["effects"].isArray() || json["effects"].getArray()->size()<8));
        boardButton.setToggleState (board.isObject() && !(bool)board["bypass"],juce::dontSendNotification);
        ampButton.setEnabled (may && ! full);
        ampButton.setToggleState (fx.isObject() && ! (bool) fx["bypass"],juce::dontSendNotification);
        ampButton.setTooltip (full ? "All eight inserts are in use" : "Guitar amp after EQ, before VST3");
        const auto name = session.tracks[track]->json["name"].toString();
        settings = ChannelStrip::Settings (session.tracks[track]->json["strip"]);
        for (auto* k : knobs)
        {
            k->setValue (settings.value[(size_t) k->value], juce::dontSendNotification);
            k->setTitle (name + " " + k->getProperties()["what"].toString());
            k->setEnabled (may);
        }
        const bool room = Session::hasChoir (json) || ! json["effects"].isArray() || json["effects"].getArray()->size() < 8;
        choirButton.setEnabled (may && room);
        choirButton.setToggleState (Session::choirSettings (json).on, juce::dontSendNotification);
        phase.setToggleState (settings.phase, juce::dontSendNotification);
        lowCut.setToggleState (settings.lowCut, juce::dontSendNotification);
        eq.setToggleState (settings.eqOn, juce::dontSendNotification);
        lowpass.setToggleState (settings.lowpass, juce::dontSendNotification);
        for (auto* b : { &phase, &lowCut, &eq, &lowpass }) b->setEnabled (may);
        repaint();
    }

    static constexpr int height = 336, line = 44;

    void resized() override
    {
        auto r = getLocalBounds();
        auto inserts=r.removeFromBottom (30);
        choirButton.setBounds (inserts.removeFromRight (inserts.getWidth()/2).reduced (1,2));
        boardButton.setBounds (inserts.reduced (1,2));
        auto top = r.removeFromTop (line);
        knobs[ChannelStrip::trim]->setBounds (top.removeFromLeft (top.getWidth() / 3).withTrimmedBottom (13));
        top.removeFromLeft (4);
        phase.setBounds (top.removeFromLeft (28).withSizeKeepingCentre (28, 24)); top.removeFromLeft (4);
        lowCut.setBounds (top.withSizeKeepingCentre (top.getWidth(), 24));
        curve = r.removeFromTop (38).reduced (1, 2);
        const auto band = [&] (std::initializer_list<int> which)
        {
            auto l = r.removeFromTop (line).withTrimmedBottom (13);
            const int w = l.getWidth() / 3;
            for (const int i : which) knobs[i]->setBounds (l.removeFromLeft (w));
            return l;
        };
        band ({ ChannelStrip::hi, ChannelStrip::hiF });
        eq.setBounds (knobs[ChannelStrip::hiF]->getBounds().translated (getWidth() / 3, 0).withSizeKeepingCentre (juce::jmin (34, getWidth() / 3), 22));
        band ({ ChannelStrip::upper, ChannelStrip::upperF, ChannelStrip::upperQ });
        band ({ ChannelStrip::mid, ChannelStrip::midF, ChannelStrip::midQ });
        ampButton.setBounds (band ({ ChannelStrip::lo, ChannelStrip::loF }).reduced (0,3));
        band ({ ChannelStrip::cutoff, ChannelStrip::resonance });
        lowpass.setBounds (knobs[ChannelStrip::resonance]->getBounds().translated (getWidth() / 3, 0).withSizeKeepingCentre (juce::jmin (34, getWidth() / 3), 22));
        for (auto& [button, light, id] : builtIn()) light->setBounds (button->getRight() - 13, button->getY() + 1, 12, 12);
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        const juce::Colour text (t.text), quiet (t.quiet);
        g.setFont (juce::FontOptions (11.0f));
        settings = ChannelStrip::Settings (session.tracks[track]->json["strip"]);
        static const char* labels[] { "Trim", "Low", "", "Lo mid", "", "", "Hi mid", "", "", "High", "", "LP", "Emph" };
        for (auto* k : knobs)
        {
            const float v = settings.value[(size_t) k->value];
            const bool gain = ChannelStrip::ranges[k->value].low < 0;
            // A band's name until it is used, then how much; a frequency always says itself.
            const juce::String name (labels[k->value]);
            const auto shown = name.isEmpty() ? words (k->value, v).replace (" Hz", "").replace (" kHz", "k") : gain && std::abs (v) > 0.05 ? words (k->value, v).replace (" dB", "") : name;
            g.setColour (gain && std::abs (v) > 0.05 ? theme::on : name.isEmpty() ? quiet : text);
            g.drawText (shown, k->getBounds().withY (k->getBottom() - 1).withHeight (13).expanded (3, 0), juce::Justification::centred, false);
        }

        g.setColour (juce::Colour (t.rowB));
        g.fillRect (curve);
        g.setColour (juce::Colour (t.line));
        g.drawRect (curve);
        g.fillRect (curve.getX(), curve.getCentreY(), curve.getWidth(), 1);
        juce::Path p;
        for (int x = 0; x <= curve.getWidth(); x += 2)
        {
            const double hz = 20 * std::pow (1000.0, x / (double) curve.getWidth());
            const float y = (float) curve.getCentreY() - (float) juce::jlimit (-18.0, 18.0, ChannelStrip::response (settings, hz, 48000)) / 18 * (float) curve.getHeight() / 2;
            if (x == 0) p.startNewSubPath ((float) curve.getX(), y); else p.lineTo ((float) (curve.getX() + x), y);
        }
        g.setColour (settings.eqOn || settings.lowCut ? theme::on : quiet);
        juce::Graphics::ScopedSaveState s (g);
        g.reduceClipRegion (curve);
        g.strokePath (p, juce::PathStrokeType (1.6f));
    }

    std::function<void()> onChange, onChoir;
    Session& session;
    const int track;
    ChannelStrip::Settings settings;
    juce::OwnedArray<Knob> knobs;
    juce::TextButton phase { juce::String::charToString (0xd8) }, lowCut { "80 Hz" }, eq { "EQ" }, lowpass { "LP" };
    juce::Rectangle<int> curve;
};
