#pragma once
#include "MainView.h"
#include "Theme.h"

// A live controller, not a second synth. Notes and expression enter the same
// virtual keyboard as the editor and so follow its insert and record path.
struct LiveStage final : juce::Component, juce::MidiKeyboardState::Listener, private juce::Timer
{
    MainView& host;
    Session& s;
    juce::MidiKeyboardState state;
    juce::MidiKeyboardComponent piano{state,juce::KeyboardComponentBase::horizontalKeyboard};
    juce::TextButton back{"Exit stage"},panic{"Panic"},clear{"Clear mappings"},play{"Play"},record{"Record"},buffer{"Low latency"},audio{"Audio settings"},full{"Full screen"};
    juce::ComboBox tracks;
    juce::Label info,status,title,clock;
    juce::Slider sliders[4];
    juce::TextButton learn[4];
    juce::Label names[4];
    const int cc[4]={11,1,74,64}, defaults[4]={127,0,64,0};
    const char* labels[4]={"Expression","Modulation","Brightness","Sustain"};
    struct Binding {juce::String device; int channel=0,number=-1;};
    Binding bindings[4];
    int learning=-1, lastSelection=-1, priorFrames=0, appliedFrames=0;
    bool updating=false,active=false,wasFull=false;
    juce::String audioName,menuIdentity;
    std::function<void()> onExit;
    juce::File file() const{
        auto base=SongFile::home==juce::File()?juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory).getChildFile("Application Support/Music Lab Studio"):SongFile::home;
        return base.getChildFile("stage-controls.json");
    }
    explicit LiveStage(MainView& h):host(h),s(h.session)
    {
        setOpaque(true);setWantsKeyboardFocus(true);
        setFocusContainerType(juce::Component::FocusContainerType::keyboardFocusContainer);
        for(auto* b:{&back,&panic,&clear,&play,&record,&buffer,&audio,&full}){
            addAndMakeVisible(b);b->setMouseClickGrabsKeyboardFocus(false);
        }
        addAndMakeVisible(tracks);tracks.setTitle("Instrument channel");
        tracks.onChange=[this]{
            int row=tracks.getSelectedId()-1;
            if(!valid(row)||s.isRecording()||row==host.selected)return;
            silence();host.select(row);refresh();piano.grabKeyboardFocus();
        };
        for(auto* l:{&title,&info,&status,&clock}){
            addAndMakeVisible(l);l->setFont(juce::FontOptions(15.f));
        }
        title.setText("LIVE STAGE",juce::dontSendNotification);
        title.setFont(juce::FontOptions(23.f,juce::Font::bold));
        clock.setJustificationType(juce::Justification::centredRight);
        panic.setColour(juce::TextButton::buttonColourId,juce::Colour(0xff922834));
        panic.setColour(juce::TextButton::textColourOffId,juce::Colours::white);
        piano.setOctaveForMiddleC(4);piano.setAvailableRange(24,96); piano.setKeyPressBaseOctave(5);
        piano.setMouseClickGrabsKeyboardFocus(false);
        piano.setTitle("Live keyboard. Press A through L to play.");
        addAndMakeVisible(piano);state.addListener(this);
        for(int i=0;i<4;i++){
            auto& knob=sliders[i];
            addAndMakeVisible(knob);addAndMakeVisible(learn[i]);addAndMakeVisible(names[i]);
            names[i].setText(juce::String(labels[i])+"   /   CC "+juce::String(cc[i]),juce::dontSendNotification);
            names[i].setFont(juce::FontOptions(16.f,juce::Font::bold));
            knob.setRange(0,127,i==3?127:1);knob.setValue(defaults[i],juce::dontSendNotification);
            knob.setTitle(labels[i]);knob.setDoubleClickReturnValue(true,defaults[i]);
            knob.setSliderStyle(juce::Slider::LinearHorizontal);
            knob.setTextBoxStyle(juce::Slider::TextBoxRight,false,42,28);
            knob.setScrollWheelEnabled(false);
            knob.onValueChange=[this,i]{send(i,(int)sliders[i].getValue());};
            learn[i].setTitle("Learn MIDI for "+juce::String(labels[i]));
            learn[i].onClick=[this,i]{
                learning=learning==i?-1:i;
                message(learning<0?"Learn cancelled.":"Move a spare MIDI controller. Press Learn again to cancel.");
                captions();
            };
        }
        back.onClick=[this]{if(onExit)onExit();};
        full.onClick=[this]{if(auto* w=window())w->setFullScreen(!w->isFullScreen());};
        play.onClick=[this]{if(s.isRecording()||s.isPlaying())s.stop();else s.play();refresh();};
        record.onClick=[this]{
            if(!s.isRecording()&&(!valid(host.selected)||!s.tracks[host.selected]->isArmed())&&s.armedCount()){
                message("Another channel is armed. Check arming in the editor first.");return;
            }
            host.toggleRecord();refresh();
        };
        panic.onClick=[this]{silence();message("Notes released and expression reset.");};
        clear.onClick=[this]{for(auto& b:bindings)b={};learning=-1;save();captions();message("Mappings cleared. Standard pedals still work.");};
        buffer.onClick=[this]{toggleBuffer();};
        buffer.setTooltip("Try a supported buffer of 128 samples or smaller. Press again to restore. Stop playback first.");
        audio.onClick=[this]{host.showAudioSettings();};
        load();
    }
    ~LiveStage() override {if(active)leave();state.removeListener(this);}
    juce::ResizableWindow* window() const{return dynamic_cast<juce::ResizableWindow*>(getTopLevelComponent());}
    bool valid(int n) const{return juce::isPositiveAndBelow(n,s.tracks.size())&&s.tracks[n]->isInstrument();}
    void message(juce::String text){status.setText(text,juce::dontSendNotification);}
    void captions(){
        for(int i=0;i<4;i++){
            auto& b=bindings[i];
            learn[i].setToggleState(i==learning,juce::dontSendNotification);
            learn[i].setButtonText(i==learning?"Listening...":b.number<0?juce::String("MIDI Learn"):"Ch "+juce::String(b.channel)+"   /   CC "+juce::String(b.number));
            learn[i].setTooltip(b.number<0?"Bind a spare pedal or knob":b.device);
        }
    }
    void save(){
        juce::Array<juce::var> rows;
        for(auto& b:bindings)rows.add(juce::Array<juce::var>{b.device,b.channel,b.number});
        auto f=file();f.getParentDirectory().createDirectory();f.replaceWithText(juce::JSON::toString(juce::var(rows)));
    }
    void load(){
        auto data=juce::JSON::parse(file().loadFileAsString());
        if(data.isArray()&&data.size()==4)for(int i=0;i<4;i++){
            auto row=data[i];
            if(row.isArray()&&row.size()==3&&int(row[1])>0&&int(row[1])<=16&&int(row[2])>=0&&int(row[2])<120)
                bindings[i]={row[0].toString(),int(row[1]),int(row[2])};
        }
        captions();
    }
    void send(int i,int value){
        if(active && valid(host.selected) && !host.busy)
            s.stageCC(cc[i],i==3?(value>=64?127:0):value);
    }
    void receive(const juce::String& device,const juce::MidiMessage& m){
        if(!active||host.busy||!valid(host.selected))return;
        if(m.isNoteOnOrOff()||m.isAllNotesOff()||m.isAllSoundOff()){
            if(m.isNoteOn() && learning<0)
                message("MIDI   /   "+juce::MidiMessage::getMidiNoteName(m.getNoteNumber(),true,true,4)+"    Velocity "+juce::String(int(m.getVelocity()))+"    Channel "+juce::String(m.getChannel()));
            juce::ScopedValueSetter<bool> guard(updating,true);
            state.processNextMidiEvent(m);return;
        }
        if(!m.isController())return;
        int n=m.getControllerNumber(),v=m.getControllerValue(),ch=m.getChannel();
        if(n>=120)return;
        if(learning>=0){
            if((n==1||n==7||n==10||n==11||n==64||n==74)&&n!=cc[learning]){
                message("That CC already controls the instrument. Try a spare knob such as CC 16.");return;
            }
            for(auto& b:bindings)if(b.device==device&&b.channel==ch&&b.number==n)b={};
            bindings[learning]={device,ch,n};
            message(juce::String(labels[learning])+" mapped to CC "+juce::String(n)+" on channel "+juce::String(ch)+".");
            learning=-1;save();captions();
        }
        for(int i=0;i<4;i++){
            const auto& b=bindings[i];
            bool mapped=b.device==device && b.channel==ch && b.number==n;
            if(n==cc[i]||mapped){
                sliders[i].setValue(i==3?(v>=64?127:0):v,juce::dontSendNotification);
                if(mapped&&n!=cc[i])send(i,v);
            }
        }
    }
    void handleNoteOn(juce::MidiKeyboardState*,int,int n,float v) override {if(active&&!updating&&valid(host.selected))s.playKey(n,v,true);}
    void handleNoteOff(juce::MidiKeyboardState*,int,int n,float) override {if(active&&!updating&&valid(host.selected))s.playKey(n,0,false);}
    void silence(){
        state.allNotesOff(0);
        if(active&&valid(host.selected)){
            s.stageCC(64,0);s.stageCC(123,0);s.stageCC(120,0);
            for(int i=0;i<4;++i)send(i,defaults[i]);
        }
        for(int i=0;i<4;++i)sliders[i].setValue(defaults[i],juce::dontSendNotification);
    }
    static int preferred(const juce::Array<int>& choices,int current){
        int best=0;
        for(auto n:choices)if(n>best && n<=128 && n<current)best=n;
        return best;
    }
    void toggleBuffer(){
        if(s.isRecording()||s.isPlaying()||s.hearingArmed()||host.busy)return;
        auto& manager=s.getEngine().getDeviceManager().deviceManager;
        auto* device=manager.getCurrentAudioDevice();
        if(!device){message("Select an audio output in Audio settings first.");return;}
        auto setup=manager.getAudioDeviceSetup();
        auto current=device->getCurrentBufferSizeSamples();
        if(priorFrames && (device->getName()!=audioName || current!=appliedFrames)){
            priorFrames=0;message("Device settings changed. Previous buffer left untouched.");return;
        }
        auto target=priorFrames?priorFrames:preferred(device->getAvailableBufferSizes(),current);
        if(!target || (!priorFrames && current<=128)){
            message(current<=128?"Already using a low buffer.":"No smaller live buffer available. Check Audio settings.");return;
        }
        auto id=device->getName();
        silence();setup.bufferSize=target;
        auto error=manager.setAudioDeviceSetup(setup,false);
        if(error.isNotEmpty()){message(error);return;}
        device=manager.getCurrentAudioDevice();
        if(!device){message("Reopen Audio settings to select an output.");return;}
        priorFrames=priorFrames?0:current;audioName=id;appliedFrames=device->getCurrentBufferSizeSamples();
        message("Buffer set to "+juce::String(appliedFrames)+" samples. Restore before exiting if needed.");
        refresh();
    }
    void enter(){
        if(active)return;
        for(int i=0;i<4;++i)sliders[i].setValue(defaults[i],juce::dontSendNotification);
        if(!valid(host.selected)&&!s.isRecording())for(int i=0;i<s.tracks.size();++i)if(valid(i)){host.select(i);break;}
        active=true;learning=-1;captions();
        s.onStageMidi=[this](const juce::String& d,const juce::MidiMessage& m){receive(d,m);};
        s.stageListening=true;
        message("Play A through L. CC 11 controls expression and CC 64 sustains. Escape exits.");
        if(auto* w=window()){wasFull=w->isFullScreen();if(!wasFull)w->setFullScreen(true);}
        refresh();startTimerHz(10);piano.grabKeyboardFocus();
    }
    void leave(){
        stopTimer();s.stageListening=false;s.onStageMidi=nullptr;
        silence();active=false;learning=-1;
        if(auto* w=window())if(w->isFullScreen()!=wasFull)w->setFullScreen(wasFull);
    }
    void timerCallback() override {refresh();}
    void refresh(){
        juce::String key;
        for(int i=0;i<s.tracks.size();++i)if(valid(i))key<<i<<":"<<s.tracks[i]->json["name"].toString()<<"|";
        if(key!=menuIdentity){
            menuIdentity=key;tracks.clear(juce::dontSendNotification);
            for(int i=0;i<s.tracks.size();++i)if(valid(i))tracks.addItem(juce::String(i+1)+"   "+s.tracks[i]->json["name"].toString(),i+1);
        }
        tracks.setTextWhenNothingSelected("Choose an instrument track");
        bool ready=valid(host.selected)&&!host.busy;
        tracks.setSelectedId(ready?host.selected+1:0,juce::dontSendNotification);
        tracks.setEnabled(!s.isRecording()&&!host.busy);
        if(!ready)message("Choose an instrument track, or add one in the editor.");
        if(ready && host.selected!=lastSelection){
            juce::ScopedValueSetter<bool> guard(updating,true);
            state.allNotesOff(0);
            for(int i=0;i<4;++i)sliders[i].setValue(defaults[i],juce::dontSendNotification);
            lastSelection=host.selected;
        }
        piano.setEnabled(ready);
        for(int i=0;i<4;i++){sliders[i].setEnabled(ready);learn[i].setEnabled(ready);}
        play.setButtonText(s.isPlaying()||s.isRecording()?"Stop":"Play");
        record.setButtonText(s.isRecording()?"Stop take":"Record");
        record.setToggleState(s.isRecording(),juce::dontSendNotification);
        play.setEnabled(!host.busy);record.setEnabled(!host.busy&&(ready||s.isRecording()));
        buffer.setButtonText(priorFrames?"Restore buffer":"Low latency");
        buffer.setEnabled(!host.busy&&!s.isPlaying()&&!s.isRecording()&&!s.hearingArmed());
        audio.setEnabled(!s.isRecording()&&!host.busy);
        if(auto* w=window())full.setButtonText(w->isFullScreen()?"Windowed":"Full screen");
        auto* d=s.getEngine().getDeviceManager().deviceManager.getCurrentAudioDevice();
        juce::String text="No audio device   /   Open Audio settings";
        if(d && d->getCurrentSampleRate()>0){
            const int frames=d->getCurrentBufferSizeSamples();
            text=juce::String(frames)+" samples   /   "+juce::String(1000.*frames/d->getCurrentSampleRate(),1)+" ms per buffer";
            if(frames>128)text<<"   /   Try 128 samples for live playing";
        }
        info.setText(text,juce::dontSendNotification);
        clock.setText(juce::String(60/s.song.secondsPerBeat(),0)+" BPM    "+juce::String(s.position(),1)+" s",juce::dontSendNotification);
    }
    bool keyPressed(const juce::KeyPress& k) override{
        if(k.isKeyCode(juce::KeyPress::escapeKey)){if(learning>=0){learning=-1;captions();message("Learn cancelled.");}else if(onExit)onExit();return true;}
        if(k.isKeyCode(juce::KeyPress::spaceKey)){play.triggerClick();return true;}
        return false;
    }
    void resized() override{
        auto r=getLocalBounds().reduced(24,16);
        auto top=r.removeFromTop(40);
        title.setBounds(top.removeFromLeft(164));back.setBounds(top.removeFromRight(115));top.removeFromRight(8);
        full.setBounds(top.removeFromRight(116));clock.setBounds(top);
        r.removeFromTop(10);auto bar=r.removeFromTop(42);
        for(auto* b:{&panic,&record,&play}){b->setBounds(bar.removeFromRight(108));bar.removeFromRight(8);}
        tracks.setBounds(bar);r.removeFromTop(10);
        auto bottom=r.removeFromBottom(36);audio.setBounds(bottom.removeFromRight(142));bottom.removeFromRight(8);buffer.setBounds(bottom.removeFromRight(140));info.setBounds(bottom);
        r.removeFromBottom(8);
        piano.setBounds(r.removeFromBottom(juce::jlimit(104,285,r.getHeight()*2/5)));
        piano.setKeyWidth(juce::jmax(18.f,piano.getWidth()/43.f));piano.setLowestVisibleKey(24);
        auto hint=r.removeFromBottom(42);clear.setBounds(hint.removeFromRight(150).reduced(0,4));status.setBounds(hint);
        for(int i=0;i<4;i++){
            auto cell=r.removeFromLeft(r.getWidth()/(4-i)).reduced(10,6);
            names[i].setBounds(cell.removeFromTop(26));
            learn[i].setBounds(cell.removeFromBottom(juce::jmin(40,cell.getHeight()/2)));
            const bool tall=cell.getHeight()>=136;
            auto& control=sliders[i];
            control.setSliderStyle(tall?juce::Slider::RotaryHorizontalVerticalDrag:juce::Slider::LinearHorizontal);
            control.setTextBoxStyle(tall?juce::Slider::TextBoxBelow:juce::Slider::TextBoxRight,false,tall?80:42,28);
            control.setBounds(cell.withSizeKeepingCentre(cell.getWidth(),juce::jmin(200,cell.getHeight())));
        }
    }
    void paint(juce::Graphics& g) override{
        auto& t=theme::now();g.fillAll(juce::Colour(t.back));
        for(int i=0;i<4;i++){
            auto box=names[i].getBounds().getUnion(learn[i].getBounds()).expanded(6,4).toFloat();
            g.setColour(juce::Colour(t.panel));g.fillRoundedRectangle(box,7);
            g.setColour(juce::Colour(learning==i?t.accent:t.line));g.drawRoundedRectangle(box,7,1);
        }
    }
};
