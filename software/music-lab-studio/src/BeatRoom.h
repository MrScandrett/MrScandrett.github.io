#pragma once
#include "Session.h"
#include "BeatPattern.h"

// A four-quarter pattern is committed as normal MIDI. Preview uses the selected track's sound.
class BeatRoom final : public juce::Component, private juce::Timer
{
    using Pattern=studioBeat::Pattern;
    using String=juce::String;
    Session& session;
    const int row;
    Pattern pattern=Pattern::preset(1);
    juce::TextButton pads[8], steps[8][16], play{"Preview"}, save{"Save loop"}, insert{"Insert MIDI"}, back{"Shift left"}, forward{"Shift right"}, clear{"Clear row"}, undo{"Undo edit"};
    juce::ComboBox loops;
    juce::TextEditor title;
    juce::Label status, focus, labels[4];
    juce::Slider controls[4];
    juce::StringArray files;
    std::vector<Pattern> history;
    int lane=0, column=0, cursor=-1;
    double epoch=0, beatMs=500, last=-0.00001;
    double off[8] {};
    bool running=false;

    static juce::File directory()
    {
        return juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory)
            .getChildFile("Application Support/Music Lab Studio/Beat Loops");
    }
    void message(const String& s){status.setText(s,juce::dontSendNotification);}
    void remember()
    {
        if(history.size()==100) history.erase(history.begin());
        history.push_back(pattern);
    }
    void release(int r)
    {
        if(off[r]>0) session.playKey(studioBeat::pitches[r],0,false);
        off[r]=0;
    }
    void strike(int r,int v,double length)
    {
        release(r);
        if(r==2) release(3);
        session.playKey(studioBeat::pitches[r],v/127.f,true);
        off[r]=juce::Time::getMillisecondCounterHiRes()+length;
    }
    void stop()
    {
        running=false;cursor=-1;
        for(int r=0;r<8;r++) release(r);
        play.setButtonText("Preview");
        repaint();
    }
    void timerCallback() override
    {
        const double now=juce::Time::getMillisecondCounterHiRes();
        for(int r=0;r<8;r++) if(off[r]>0 && now>=off[r]) release(r);
        if(!running) return;
        const double pos=(now-epoch)/beatMs;
        const auto tick=(int)std::floor(pos*4)%16;
        if(cursor!=tick){cursor=tick;repaint();}
        for(int r=0;r<8;r++) for(int i=0;i<16;i++)
        {
            auto h=pattern.cells[r][i];
            if(h.velocity==0) continue;
            double at=Pattern::position(i,pattern.swing,h.shift);
            at+=4*std::floor((pos-at)/4);
            if(at>last && pos-at<0.2) strike(r,h.velocity,h.gate*beatMs/400);
        }
        last=pos;
    }
    void refresh()
    {
        undo.setEnabled(!history.empty());
        for(int r=0;r<8;r++) for(int i=0;i<16;i++)
        {
            const int v=pattern.cells[r][i].velocity;
            auto& b=steps[r][i];
            b.setButtonText(v>0?String(v):String());
            b.setColour(juce::TextButton::buttonColourId,juce::Colour(i/4%2?0xff303843:0xff242b34)
                .interpolatedWith(juce::Colour(0xffffb74e),v/127.f));
            b.setColour(juce::TextButton::textColourOffId,v>60?juce::Colours::black:juce::Colours::white);
            b.setTitle(String(studioBeat::names[r])+" step "+String(i+1)+(v?" velocity "+String(v):String(" off")));
        }
        auto h=pattern.cells[lane][column];
        const int values[]{pattern.swing,h.velocity,h.gate,h.shift};
        for(int i=0;i<4;i++) controls[i].setValue(values[i],juce::dontSendNotification);
        focus.setText(String(studioBeat::names[lane])+"  /  Step "+String(column+1),juce::dontSendNotification);
        repaint();
    }
    void browse()
    {
        loops.clear(juce::dontSendNotification);
        loops.addItemList({"Empty","Backbeat","Four on the floor","Swung sixteenths"},1);
        files.clear();
        auto list=directory().findChildFiles(juce::File::findFiles,false,"*.json");
        list.sort();
        for(auto f:list){files.add(f.getFullPathName());loops.addItem("Saved / "+f.getFileNameWithoutExtension(),4+files.size());}
    }
    void saveLoop()
    {
        const auto name=juce::File::createLegalFileName(title.getText().trim()).substring(0,64);
        if(name.isEmpty())return message("Name the loop first.");
        if(directory().createDirectory().failed())return message("Could not create the loop folder.");
        juce::Array<juce::var> data;
        data.add(pattern.swing);
        for(auto& a:pattern.cells)for(auto h:a){data.add(h.velocity);data.add(h.gate);data.add(h.shift);}
        const auto file=directory().getNonexistentChildFile(name,".json");
        if(!file.replaceWithText(juce::JSON::toString(juce::var(data))))return message("Loop could not be saved.");
        browse();
        loops.setSelectedId(5+files.indexOf(file.getFullPathName()),juce::dontSendNotification);
        message("Saved "+file.getFileNameWithoutExtension()+" on this Mac.");
    }
    void loadLoop()
    {
        const int id=loops.getSelectedId();
        if(!id)return;
        Pattern next;
        if(id<=4) next=Pattern::preset(id-1);
        else
        {
            auto data=juce::JSON::parse(juce::File(files[id-5]));
            if(!data.isArray() || data.size()!=385)return message("Unreadable loop. Current beat kept.");
            next.swing=std::clamp((int)data[0],0,100);
            int n=1;
            for(auto& a:next.cells)for(auto& h:a)
                h={std::clamp((int)data[n++],0,127),std::clamp((int)data[n++],5,100),std::clamp((int)data[n++],-25,25)};
        }
        remember();pattern=next;refresh();
        title.setText(id<=4?loops.getText():juce::File(files[id-5]).getFileNameWithoutExtension(),false);
        message("Preview the loop or insert a copy at the playhead.");
    }
    void commit()
    {
        stop();
        juce::Array<juce::var> notes;
        for(auto e:pattern.events())
        {
            auto* n=new juce::DynamicObject();
            n->setProperty("pitch",e.pitch);n->setProperty("start",e.start);
            n->setProperty("duration",e.duration);n->setProperty("velocity",e.velocity);
            notes.add(juce::var(n));
        }
        if(notes.isEmpty())return message("Add a hit before inserting.");
        juce::var clip(new juce::DynamicObject());
        auto* obj=clip.getDynamicObject();
        obj->setProperty("type","midi");obj->setProperty("notes",notes);obj->setProperty("length",4.0);
        obj->setProperty("name",title.getText().trim().isEmpty()?String("Beat"):title.getText().substring(0,48));
        const double at=session.position()/session.song.secondsPerBeat();
        if(session.pasteClip(row,clip,at).isEmpty())return message("Select an instrument track and stop recording.");
        session.setPosition((at+4)*session.song.secondsPerBeat());
        message("Inserted four beats. The playhead is ready for the next loop.");
    }
public:
    BeatRoom(Session& s,int index):session(s),row(index)
    {
        setSize(818,540);
        auto place=[this](juce::Component& c,int x,int y,int w,int h){addAndMakeVisible(c);c.setBounds(x,y,w,h);};
        place(loops,16,14,232,32);browse();loops.setSelectedId(2,juce::dontSendNotification);
        loops.onChange=[this]{loadLoop();};
        place(title,258,14,176,32);title.setText("Backbeat");title.setTitle("Loop name");
        place(save,442,14,104,32);save.onClick=[this]{saveLoop();};
        place(play,562,14,102,32);
        play.onClick=[this]{
            if(running)return stop();
            beatMs=session.song.secondsPerBeat()*1000;
            epoch=juce::Time::getMillisecondCounterHiRes();last=-0.00001;running=true;play.setButtonText("Stop");
        };
        place(insert,674,14,128,32);insert.onClick=[this]{commit();};
        for(int r=0;r<8;r++)
        {
            auto& pad=pads[r];place(pad,16,80+r*36,120,31);
            pad.setButtonText(studioBeat::names[r]);
            pad.setTriggeredOnMouseDown(true);
            pad.onClick=[this,r]{lane=r;strike(r,108,150);refresh();};
            for(int i=0;i<16;i++)
            {
                auto& b=steps[r][i];place(b,146+i*41+i/4*2,80+r*36,38,31);
                b.onClick=[this,r,i]{
                    lane=r;column=i;
                    if(!juce::ModifierKeys::getCurrentModifiers().isShiftDown())
                    {
                        remember();auto& v=pattern.cells[r][i].velocity;
                        v=v?0:100;
                        if(v && !running)strike(r,v,120);
                    }
                    refresh();
                };
            }
        }
        place(focus,16,374,220,30);
        place(back,308,374,112,30);place(forward,430,374,112,30);place(clear,552,374,116,30);place(undo,678,374,124,30);
        back.onClick=[this]{remember();pattern.rotate(lane,false);refresh();};
        forward.onClick=[this]{remember();pattern.rotate(lane,true);refresh();};
        clear.onClick=[this]{remember();pattern.cells[lane]={};refresh();};
        undo.onClick=[this]{if(!history.empty()){pattern=history.back();history.pop_back();refresh();}};
        const char* text[]{"Swing %","Velocity","Gate %","Shift %"};
        for(int i=0;i<4;i++)
        {
            const int x=16+(i%2)*398,y=414+(i/2)*36;
            place(labels[i],x,y,82,30);labels[i].setText(text[i],juce::dontSendNotification);
            auto& f=controls[i];place(f,x+84,y,300,30);f.setTitle(text[i]);
            f.setTextBoxStyle(juce::Slider::TextBoxRight,false,54,26);
            f.setRange(i==3?-25:i==2?5:0,i==1?127:i==3?25:100,1);
            f.onDragStart=[this]{remember();};
            f.onValueChange=[this,i]{
                if(!controls[i].isMouseButtonDown())remember();
                auto& h=pattern.cells[lane][column];int v=(int)controls[i].getValue();
                if(i==0)pattern.swing=v;
                if(i==1)h.velocity=v;
                if(i==2)h.gate=v;
                if(i==3)h.shift=v;
                refresh();
            };
        }
        place(status,16,492,786,36);
        message("Click a step to toggle it. Shift-click to select without changing it. Swing affects the entire loop.");
        refresh();startTimer(5);
    }
    ~BeatRoom() override {stopTimer();stop();}
    void paint(juce::Graphics& g) override
    {
        g.fillAll(findColour(juce::ResizableWindow::backgroundColourId));
        g.setColour(findColour(juce::Label::textColourId));
        g.drawText("4 beats",16,50,120,26,juce::Justification::centred);
        for(int i=0;i<16;i++)
        {
            auto box=steps[0][i].getBounds().withY(50).withHeight(26);
            if(cursor==i)g.fillRect(box.withHeight(3));
            g.drawText(i%4==0?String(i/4+1):String(i%4==1?"e":i%4==2?"&":"a"),box,juce::Justification::centred);
        }
        g.setColour(juce::Colour(0xffffba54));
        g.drawRect(steps[lane][column].getBounds().expanded(1),2);
    }
};
