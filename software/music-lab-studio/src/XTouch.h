#pragma once
#include "XTouchName.h"
#include "SurfaceAutomation.h"
struct MainView::Surface : juce::MidiInputCallback
{
    using M = juce::MidiMessage;
    std::unique_ptr<juce::MidiInput> in;
    std::unique_ptr<juce::MidiOutput> out;
    juce::CriticalSection lock;
    std::vector<M> queue;
    int scan=0, bank=-1, last[128], motor[9], ring[8], gesture=-1;
    SurfaceAutomation automation;
    double touch[9]{}, edited=0;
    juce::String names[8];
    ~Surface() override { if(in) in->stop(); in.reset(); }
    void handleIncomingMidiMessage(juce::MidiInput*,const M& m) override
    {
        if (!(m.isNoteOnOrOff() || m.isPitchWheel() || m.isController())) return;
        juce::ScopedLock guard(lock);
        if(queue.size()<1024) queue.push_back(m);
    }
    static juce::String port(const juce::Array<juce::MidiDeviceInfo>& devices)
    {
        for(auto& d:devices) if(isXTouchOne(d.name)) return d.identifier;
        return {};
    }
    void connect(MainView& v)
    {
        auto a=port(juce::MidiInput::getAvailableDevices()), b=port(juce::MidiOutput::getAvailableDevices());
        if(in && out && in->getIdentifier()==a && out->getIdentifier()==b) return;
        if(in) { automation.release(v.session); in->stop(); v.say("X-Touch One disconnected"); }
        in.reset(); out.reset(); queue.clear();
        if(a.isEmpty() || b.isEmpty()) return;
        out=juce::MidiOutput::openDevice(b);
        if(out) in=juce::MidiInput::openDevice(a,this);
        if(!in){ out.reset(); v.say("Check X-Touch One MIDI ports"); return; }
        bank=-1; gesture=-1;
        for(auto& t:touch)t=0;
        for(auto& x:last)x=-1;
        in->start(); v.say("X-Touch One connected • Mackie Control");
    }
    void led(int n,bool on)
    {
        if(last[n]!=int(on)){ last[n]=int(on); out->sendMessageNow(M(0x90,n,on?127:0)); }
    }
    void page(int base)
    {
        if(bank==base)return;
        bank=base;
        for(auto& x:motor)x=-1;
        for(auto& x:ring)x=-1;
        for(auto& x:names)x.clear();
    }
    void run(MainView& v)
    {
        if(scan++%60==0) connect(v);
        if(!in)return;
        std::vector<M> events;
        {juce::ScopedLock guard(lock);events.swap(queue);}
        if(v.busy)return;
        auto& s=v.session;
        const int count=s.tracks.size();
        const double now=juce::Time::getMillisecondCounterHiRes();
        bool changed=false;
        automation.expire(s,now);
        auto selectBank=[&](int base) {
            if (base!=bank) {
                automation.release(s);
                for (auto& t:touch) t=0;
                gesture=-1;
                page(base);
            }
        };
        selectBank(std::max(0,v.selected)/8*8);
        for(auto& m:events)
        {
            int n=m.isNoteOnOrOff()?m.getNoteNumber():-1;
            int cc=m.isController()?m.getControllerNumber():-1;
            int val=cc>=0?m.getControllerValue():0;
            int delta=(val&63)*(val&64?-1:1);
            if(n>=104 && n<=112){
                touch[n-104]=m.isNoteOn()?now+15000:0;
                const int k=n-104;
                if(k<8 && bank+k<count)
                    automation.handle(s,bank+k,m,s.isPlaying(),m.isNoteOn(),s.position()/s.song.secondsPerBeat(),now);
                motor[n-104]=-1; gesture=-1; continue;
            }
            if(m.isNoteOff())continue;
            if(n==94 && !s.isPlaying())s.play();
            if(n==93)s.stop();
            if(n==95)v.toggleRecord();
            if(n==89)v.toggleLoop();
            if(n==90)s.setClick(!bool(s.song.project["metronome"]));
            if(!s.isRecording() && (cc==60 || n==91 || n==92))
                s.setPosition(std::max(0.,s.position()+s.song.secondsPerBeat()*(cc==60?delta/16.:(n==91?-4.:4.))));
            if(n>=46 && n<=49 && count && !s.isRecording()){
                v.select(juce::jlimit(0,count-1,std::max(0,v.selected)+(n%2?1:-1)*(n<48?8:1)));
                selectBank(v.selected/8*8);
            }
            if(n>=0 && n<32 && bank+n%8<count){
                int i=bank+n%8;
                auto j=s.at(i).json;
                if(n<8){if(!s.isRecording())s.setArmed(i,!bool(j["armed"]));}
                else if(n<16)s.setSolo(i,!bool(j["solo"]));
                else if(n<24)s.setMute(i,!bool(j["mute"]));
                else if(!s.isRecording() && i!=v.selected)v.select(i);
            }
            bool f=m.isPitchWheel();
            if(!f && !(cc>=16 && cc<24) && !(n>=32 && n<40))continue;
            int k=f?m.getChannel()-1:(cc>=0?cc-16:n-32);
            int i=bank+k;
            if(k>8 || (k!=8 && i>=count))continue;
            if(k<8 && automation.handle(s,i,m,s.isPlaying(),touch[k]>now,s.position()/s.song.secondsPerBeat(),now)){
                // A returned motor message must not request another motor update.
                // Touch release already invalidates the cache for a physical move.
                if(f && touch[k]>now)touch[k]=now+15000;
                gesture=-1;
                continue;
            }
            int key=2*(k==8?-2:i)+int(f);
            if(key!=gesture || now-edited>450)s.checkpoint();
            gesture=key; edited=now;
            if(f){
                double gain=m.getPitchWheelValue()*1.2/16383.;
                if(k==8)s.setMasterVolume(gain);else s.setVolume(i,gain);
                if(touch[k]>now)touch[k]=now+15000;
                motor[k]=m.getPitchWheelValue();
            }else s.setPan(i,n>=0?0.:SongFile::number(s.at(i).json,"pan",0)+delta*.02);
            changed=true;
        }
        if(changed)v.refreshControls();
        led(93,!s.isPlaying());led(94,s.isPlaying());led(95,s.isRecording());
        led(89,s.loop().on);led(90,bool(s.song.project["metronome"]));
        const double beat=s.heard()/s.song.secondsPerBeat();
        for(int k=0;k<=8;k++){
            int i=bank+k;
            bool valid=i<count;
            auto j=valid?s.at(i).json:juce::var();
            int p=k==8 ? juce::roundToInt(16383*juce::jlimit(0.,1.2,s.masterVolume())/1.2) : valid ? SurfaceAutomation::feedback(s,i,true,beat) : 0;
            if(touch[k]<=now && motor[k]!=p){out->sendMessageNow(M::pitchWheel(k+1,p));motor[k]=p;}
            if(k==8)break;
            led(k,bool(j["armed"]));led(8+k,bool(j["solo"]));led(16+k,bool(j["mute"]));led(24+k,valid && i==v.selected);
            int r=valid ? SurfaceAutomation::feedback(s,i,false,beat) : 0;
            if(r!=ring[k]){out->sendMessageNow(M::controllerEvent(1,48+k,r));ring[k]=r;}
            auto name=j["name"].toString().substring(0,6).paddedRight(' ',7);
            if(name!=names[k]){
                unsigned char bytes[13]={0,0,102,20,18,(unsigned char)(7*k)};
                for(int l=0;l<7;l++)bytes[6+l]=name[l]>=32 && name[l]<127?(unsigned char)name[l]:32;
                out->sendMessageNow(M::createSysExMessage(bytes,13)); names[k]=name;
            }
        }
    }
};
void MainView::tickSurface()
{
    if(!surface) surface=std::make_unique<Surface>();
    surface->run(*this);
}
