#pragma once
#include "SpectrumAnalysis.h"
struct ReferencePanel final : juce::Component, private juce::Timer {
    using S=juce::String;
    Session& session;
    MonitorOut& out;
    std::shared_ptr<ReferenceBus> bus;
    std::unique_ptr<juce::FileChooser> chooser;
    juce::TextButton load{"Load audio..."},mix{"A    My mix"},ref{"B    Reference"},again{"Rematch"},remove{"Unload"};
    juce::ToggleButton match{"Match LUFS"};
    juce::Slider offset;
    juce::dsp::FFT fft{14};
    SpectrumTrace a,b;
    std::array<float,16384> window{};
    std::array<float,32768> work{};
    S filename="Choose a local WAV, AIFF, FLAC or MP3",message;
    int epoch=0;
    juce::Colour mint{0xff64e4c4},gold{0xffffbb63},white{0xfff2f7ff},grey{0xffabbed2};
    const juce::CriticalSection& lock(){return session.getEngine().getDeviceManager().deviceManager.getAudioCallbackLock();}
    explicit ReferencePanel(Session& s):session(s),out(*s.monitorOut){
        setSize(770,464);
        for(int i=0;i<16384;++i)window[i]=.5-.5*std::cos(juce::MathConstants<double>::twoPi*i/16384);
        for(auto* t:{&load,&mix,&ref,&again,&remove})addAndMakeVisible(t);
        addAndMakeVisible(offset);addAndMakeVisible(match);
        load.setBounds(20,16,114,32);remove.setBounds(666,16,84,32);
        mix.setBounds(20,64,154,40);ref.setBounds(182,64,154,40);
        match.setBounds(354,68,129,32);again.setBounds(481,67,97,34);
        match.setToggleState(true,juce::dontSendNotification);
        for(auto* t:{&mix,&ref}){
            t->setColour(juce::TextButton::buttonOnColourId,t==&mix?mint:gold);
            t->setColour(juce::TextButton::textColourOnId,juce::Colour(0xff10161e));
        }
        offset.setSliderStyle(juce::Slider::LinearHorizontal);
        offset.setRange(-600,600,.01);offset.setTextValueSuffix(" s");
        offset.setName("Reference time offset");offset.setTextBoxStyle(juce::Slider::TextBoxLeft,false,102,26);
        offset.setBounds(161,373,589,32);offset.setDoubleClickReturnValue(true,0);
        offset.onValueChange=[this]{if(bus){juce::ScopedLock guard(lock());bus->offset=offset.getValue();bus->reset();}};
        mix.onClick=[this]{if(bus)bus->listen=false;update();};
        ref.onClick=[this]{if(bus)bus->listen=true;update();};
        match.onClick=[this]{if(bus){bus->match=match.getToggleState();if(bus->match&&!bus->locked)bus->listen=false;}update();};
        again.onClick=[this]{if(bus){juce::ScopedLock guard(lock());bus->reset();}update();};
        remove.onClick=[this]{detach();update();};
        load.onClick=[this]{
            chooser=std::make_unique<juce::FileChooser>("Choose reference audio",juce::File(),"*.wav;*.aif;*.aiff;*.flac;*.mp3");
            chooser->launchAsync(juce::FileBrowserComponent::openMode|juce::FileBrowserComponent::canSelectFiles,
                [safe=juce::Component::SafePointer<ReferencePanel>(this)](const juce::FileChooser& c){
                    if(safe && c.getResult().existsAsFile())safe->read(c.getResult());
                });
        };
        update();startTimerHz(24);
    }
    ~ReferencePanel()override{stopTimer();detach();}
    void detach(){
        {juce::ScopedLock guard(lock());out.reference=nullptr;}
        a.bind({});b.bind({});bus.reset();filename="Choose a local WAV, AIFF, FLAC or MP3";message={};
    }
    static S decode(juce::File f,ReferenceBus& data){
        juce::AudioFormatManager formats;formats.registerBasicFormats();
        std::unique_ptr<juce::AudioFormatReader> reader(formats.createReaderFor(f));
        if(!reader||reader->sampleRate<8000||reader->sampleRate>384000||reader->numChannels<1||reader->numChannels>2||reader->lengthInSamples<=0)
            return "Choose a supported mono or stereo audio file.";
        if(reader->lengthInSamples>33554432)return "File exceeds 256 MiB decoded. Load a shorter excerpt.";
        data.native=reader->sampleRate;
        int n=int(reader->lengthInSamples);
        data.file.setSize(2,n);
        if(!reader->read(&data.file,0,n,0,true,true))return "Could not decode audio.";
        if(reader->numChannels==1)data.file.copyFrom(1,0,data.file,0,0,n);
        for(int c=0;c<2;++c)for(int i=0;i<n;++i)if(!std::isfinite(data.file.getSample(c,i)))return "Invalid audio samples.";
        return {};
    }
    void read(juce::File file){
        detach();epoch=out.feed->generation.load();message="Decoding local audio...";load.setEnabled(false);update();
        juce::Thread::launch([safe=juce::Component::SafePointer<ReferencePanel>(this),file]{
            auto data=std::make_shared<ReferenceBus>();
            auto error=decode(file,*data);
            juce::MessageManager::callAsync([safe,file,data,error]{
                if(!safe)return;
                safe->load.setEnabled(true);
                if(error.isNotEmpty()){safe->message=error;return;}
                if(safe->epoch!=safe->out.feed->generation.load()){safe->message="Session changed. Reload the reference.";return;}
                safe->install(data,file.getFileName());
            });
        });
    }
    void install(std::shared_ptr<ReferenceBus> data,S name){
        detach();bus=data;filename=name;epoch=out.feed->generation.load();
        offset.setValue(0,juce::dontSendNotification);
        bus->prepare(out.feed->rate.load());bus->match=match.getToggleState();
        a.bind(bus->mix);b.bind(bus->ref);
        {juce::ScopedLock guard(lock());out.reference=bus.get();}
        update();
    }
    void update(){
        bool ready=bus&&(!bus->match||bus->locked);
        mix.setEnabled(bool(bus));ref.setEnabled(ready);remove.setEnabled(bool(bus));again.setEnabled(bool(bus));offset.setEnabled(bool(bus));
        bool useB=bus&&bus->listen;
        mix.setToggleState(!useB,juce::dontSendNotification);ref.setToggleState(useB,juce::dontSendNotification);
        repaint();
    }
    void timerCallback()override{
        if(bus && epoch!=out.feed->generation.load()){detach();message="Session or device changed. Reload your reference.";}
        if(bus)for(auto* t:{&a,&b})t->read(fft,window.data(),work.data(),.35f);
        update();
    }
    void paint(juce::Graphics& g)override{
        g.fillAll(juce::Colour(0xff10161e));
        auto label=[&](S word,int x,int y,int w,juce::Colour colour,float size=14){
            g.setColour(colour);g.setFont(size);g.drawText(word,x,y,w,24,juce::Justification::centredLeft);
        };
        label(filename,147,20,510,white,16);
        bool done=bus&&bus->locked,applied=done&&bus->match;
        label(applied?"MATCH LOCKED":bus&&bus->match?"MEASURING":"RAW LEVELS",602,72,150,applied?mint:grey);
        auto readout=[&](bool right){
            S result=right?"B    Reference":"A    My mix";
            if(done){
                float level=right?bus->levelB.load():bus->levelA.load();
                float trim=right?bus->trimB.load():bus->trimA.load();
                result+="     "+S(level,1)+" LUFS     "+S(applied?trim:0.f,1)+" dB trim";
            }
            label(result,right?396:20,116,354,right?gold:mint,15);
        };
        readout(false);readout(true);
        float top=std::min(20000.f,a.rate*.5f);
        auto X=[&](float f){return 58+680*std::log(f/20)/std::log(top/20);};
        auto F=[&](int x){return 20*std::pow(top/20,(x-58)/680.f);};
        g.setColour(juce::Colour(0xff17232f));g.fillRect(58,151,680,180);
        for(int i=0;i<=6;++i){
            label(S(-15*i),20,139+30*i,35,grey,12);
            g.setColour(juce::Colour(0xff334556));g.drawHorizontalLine(151+30*i,58,738);
        }
        for(int f:{20,50,100,200,500,1000,2000,5000,10000,20000})if(f<=top){
            int x=juce::roundToInt(X(f));label(f>=1000?S(f/1000)+"k":S(f),x-9,333,38,grey,12);
            g.setColour(juce::Colour(0xff334556));g.drawVerticalLine(x,151,331);
        }
        for(auto* t:{&a,&b})if(t->ready&&bus){
            float trim=applied?(t==&a?bus->trimA.load():bus->trimB.load()):0;
            juce::Path path;
            for(int x=58;x<=738;++x){
                float y=151-2*std::clamp(t->db[t->peak(F(x),F(x+1))]+trim,-90.f,0.f);
                if(x==58)path.startNewSubPath(float(x),y);else path.lineTo(float(x),y);
            }
            g.setColour(t==&a?mint:gold);g.strokePath(path,juce::PathStrokeType(1.6f));
        }
        label("Reference offset",20,377,140,white);
        S hint=message;
        if(bus){
            if(!bus->inside)hint="Play inside both sources. Outside the reference or while recording, you hear your mix.";
            else if(bus->match&&!done)hint="Play three seconds with signal on both sides to match. A stays active until then.";
            else hint="Positive offset skips ahead in B. Close this window to restore the original monitor level.";
        }else if(hint.isEmpty())hint="Load a reference, then press Play in the main transport. Your song and exports stay unchanged.";
        label(hint,20,421,730,grey);
    }
};
struct ReferenceWindow final : juce::DocumentWindow {
    Session& s;
    explicit ReferenceWindow(Session& session):DocumentWindow("Reference Studio",juce::Colour(0xff10161e),closeButton|minimiseButton),s(session){setUsingNativeTitleBar(true);}
    void open(){
        if(!getContentComponent()){setContentOwned(new ReferencePanel(s),true);centreWithSize(getWidth(),getHeight());}
        setVisible(true);toFront(true);
    }
    void closeButtonPressed()override{setVisible(false);clearContentComponent();}
};
