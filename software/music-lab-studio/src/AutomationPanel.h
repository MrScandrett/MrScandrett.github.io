#pragma once
#include "Session.h"

class AutomationPanel final : public juce::Component, private juce::Timer
{
    using String=juce::String;
    using var=juce::var;
    Session& s;
    int row;
    juce::Array<Session::Lane> lanes;
    juce::ComboBox picker,mode;
    juce::TextButton play{"Play"},smooth{"Smooth"};
    juce::Slider control;
    int revision=-1;
    double now=0;
    void timerCallback() override
    {
        if (revision!=s.laneRevision && dragging<0) read();
        now=s.position()/s.song.secondsPerBeat();
        const bool running=s.isPlaying(), armed=s.armed(row,lane());
        play.setButtonText(running?"Stop":"Play");
        if(!armed && mode.getSelectedId()!=1 && !mode.isPopupActive())
            mode.setSelectedId(1,juce::dontSendNotification);
        control.setEnabled(armed && running && !s.isRecording());
        if (!control.isMouseButtonDown()) control.setValue(s.laneValue(row,lane(),now),juce::dontSendNotification);
        clear.setEnabled(!running && !points.isEmpty());
        smooth.setEnabled(!running && points.size()>1 && points.size()<=250);
        picker.setEnabled(!running);
        repaint();
    }
    void ease()
    {
        if (points.size()<2 || points.size()>250 || s.isPlaying()) return;
        juce::Array<var> result;
        for(int i=1;i<points.size();++i)
        {
            const double a=points[i-1]["b"], b=points[i]["b"], u=points[i-1]["v"], v=points[i]["v"];
            result.add(points[i-1]);
            if (u==v) continue;
            for(int k=1;k<8;++k)
            {
                const double t=k/8.;
                result.add(AutomationPass::point(a+(b-a)*t,u+(v-u)*t*t*(3-2*t)));
            }
        }
        result.add(points.getLast());
        points.swapWith(result);
        commit();
    }
    juce::TextButton clear{"Clear lane"},close{"Done"};
    juce::Label hint;
    juce::ToggleButton snap{"Snap"};
    juce::Rectangle<float> plot{66,74,640,228};
    juce::Array<var> points;
    double end=16,low=0,high=1;
    int dragging=-1;
    const Session::Lane& lane() const {return lanes.getReference(picker.getSelectedItemIndex());}
    float x(double beat) const {return plot.getX()+(float)(beat/end)*plot.getWidth();}
    float y(double value) const {return plot.getBottom()-(float)((value-low)/(high-low))*plot.getHeight();}
    String label(double value) const
    {
        if(low<0)return std::abs(value)<0.005?String("Centre"):String(value<0?"L ":"R ")+String(std::abs(value)*100,0);
        return String(value*100,0)+"%";
    }
    void read()
    {
        revision=s.laneRevision;
        dragging=-1;points.clear();
        auto saved=s.lanePoints(row,lane()).clone();
        if(auto* list=saved.getArray())points=*list;
        low=lane().device.isEmpty()&&lane().key=="pan"?-1:0;
        high=lane().device.isEmpty()&&lane().key=="volume"?1.2:1;
        control.setRange(low,high,.001);
        mode.setSelectedId(s.armed(row,lane()) ? int(s.pass.mode) : 1,juce::dontSendNotification);
        const double bar=s.barLength();
        end=std::max(4*bar,std::ceil(s.song.lengthSeconds()/s.song.secondsPerBeat()/bar)*bar);
        for(auto p:points)end=std::max(end,(double)p["b"]);
        hint.setText("Click to add • Drag to move • Right-click to remove • Each edit supports Undo",juce::dontSendNotification);
        clear.setEnabled(!points.isEmpty());
        repaint();
    }
    void commit()
    {
        dragging=-1;
        s.writeLane(row,lane(),var(points));
        clear.setEnabled(!points.isEmpty());
        repaint();
    }
    void movePoint(juce::Point<float> pos)
    {
        double beat=end*(pos.x-plot.getX())/plot.getWidth();
        if(snap.getToggleState())beat=std::round(beat*4)/4;
        const double a=dragging>0?(double)points[dragging-1]["b"]+0.00001:0;
        const double b=dragging+1<points.size()?(double)points[dragging+1]["b"]-0.00001:end;
        if(a>b)return;
        beat=juce::jlimit(a,b,beat);
        const auto value=juce::jlimit(low,high,low+(plot.getBottom()-pos.y)/plot.getHeight()*(high-low));
        auto* p=points.getReference(dragging).getDynamicObject();
        p->setProperty("b",beat);p->setProperty("v",value);
        hint.setText("Beat "+String(beat+1,2)+"    "+label(value),juce::dontSendNotification);
        repaint();
    }
public:
    AutomationPanel(Session& session,int track):s(session),row(track),lanes(s.lanes(row))
    {
        setSize(732,478);
        addAndMakeVisible(mode);mode.setBounds(18,382,115,32);
        mode.setTitle("Automation mode");
        mode.addItemList({"Read","Touch","Latch","Write"},1);
        mode.onChange=[this]{
            if (mode.getSelectedId()>0) s.armLane(row,lane(),AutomationPass::Mode(mode.getSelectedId()));
        };
        addAndMakeVisible(play);play.setBounds(140,382,78,32);
        play.onClick=[this]{ if(s.isPlaying())s.stop();else s.play(); timerCallback(); };
        addAndMakeVisible(control);control.setBounds(230,382,373,32);
        control.setSliderStyle(juce::Slider::LinearHorizontal);
        control.setTextBoxStyle(juce::Slider::TextBoxRight,true,74,28);
        control.setTitle("Record selected parameter");
        control.textFromValueFunction=[this](double v){return label(v);};
        control.onDragStart=[this]{if(s.isPlaying() && s.armed(row,lane()))s.ride(s.position()/s.song.secondsPerBeat(),control.getValue());};
        control.onValueChange=[this]{
            if(!s.isPlaying() || !s.armed(row,lane()))return;
            s.ride(s.position()/s.song.secondsPerBeat(),control.getValue());
            if(!control.isMouseButtonDown())s.releaseLane(row,lane());
        };
        control.onDragEnd=[this]{s.releaseLane(row,lane());};
        control.setScrollWheelEnabled(false);
        addAndMakeVisible(smooth);smooth.setBounds(612,382,99,32);
        smooth.setTooltip("Ease between each pair of points. Available for lanes with 2 to 250 points.");
        smooth.onClick=[this]{ease();};
        addAndMakeVisible(picker);picker.setBounds(20,16,396,32);picker.setTitle("Automation target");
        for(int i=0;i<lanes.size();i++)picker.addItem(lanes[i].label,i+1);
        picker.setSelectedId(1,juce::dontSendNotification);
        picker.onChange=[this]{s.finishPass();read();};
        addAndMakeVisible(snap);snap.setBounds(426,16,76,32);snap.setToggleState(true,juce::dontSendNotification);
        addAndMakeVisible(clear);clear.setBounds(505,16,108,32);
        clear.onClick=[this]{points.clear();commit();};
        addAndMakeVisible(close);close.setBounds(623,16,88,32);
        close.onClick=[this]{if(auto* w=findParentComponentOfClass<juce::DialogWindow>())w->exitModalState(0);};
        addAndMakeVisible(hint);hint.setBounds(16,340,702,38);
        if(s.armedRow()==row)
            for(int i=0;i<lanes.size();++i) if(s.armed(row,lanes[i])) picker.setSelectedId(i+1,juce::dontSendNotification);
        read();
        timerCallback();
        startTimerHz(25);
    }
    static void open(Session& session,int track,juce::Component& parent)
    {
        juce::DialogWindow::LaunchOptions o;
        o.content.setOwned(new AutomationPanel(session,track));
        o.dialogTitle="Automation  /  "+session.at(track).json["name"].toString();
        o.componentToCentreAround=&parent;
        o.useNativeTitleBar=true;
        o.resizable=false;
        o.launchAsync();
    }
    void paint(juce::Graphics& g) override
    {
        g.setColour(juce::Colour(0xff1b2028));g.fillRect(plot);
        for(int i=0;i<=4;i++){
            double value=low+i*(high-low)/4;
            g.setColour(juce::Colours::white.withAlpha(0.18f));g.drawHorizontalLine(juce::roundToInt(y(value)),plot.getX(),plot.getRight());
            g.setColour(findColour(juce::Label::textColourId));
            g.drawText(label(value),0,(int)y(value)-10,60,20,juce::Justification::centredRight);
        }
        const double bar=s.barLength(), step=bar*std::max(1.,std::ceil(end/bar/12));
        for(double b=0;b<end;b+=step){
            g.setColour(juce::Colours::white.withAlpha(0.2f));g.drawVerticalLine((int)x(b),plot.getY(),plot.getBottom());
            g.setColour(findColour(juce::Label::textColourId));g.drawText(String(1+(int)std::round(b/bar)),(int)x(b),306,48,20,juce::Justification::centredLeft);
        }
        const bool live=s.armed(row,lane()) && s.pass.active();
        const bool armed=s.armed(row,lane());
        const auto stateColour=live ? juce::Colour(0xffff736a) : armed ? juce::Colour(0xffffbf63) : juce::Colour(0xff70e9cf);
        g.setColour(juce::Colour(0xff172129));
        g.fillRoundedRectangle(66,51,640,21,4);
        g.setColour(stateColour);
        g.setFont(juce::FontOptions(12.f,juce::Font::bold));
        g.drawText(live ? "WRITING" : armed ? "ARMED" : "READ",74,51,79,21,juce::Justification::centredLeft);
        const auto level=s.laneValue(row,lane(),now);
        String amount=label(level);
        if(lane().device.isEmpty() && lane().key=="volume")
            amount+=level>0 ? "    "+String(juce::Decibels::gainToDecibels(level),1)+" dB" : "    muted";
        g.setColour(juce::Colours::white);
        g.drawText("Beat "+String(now+1,2)+"    /    "+amount,166,51,348,21,juce::Justification::centredLeft);
        g.drawText(String(live?s.pass.take.size():points.size())+" points",516,51,180,21,juce::Justification::centredRight);
        const char* tips[]={"","Read follows the saved curve. Choose a recording mode and press Play. Move the slider or use X-Touch One for volume and pan.",
            "Touch writes while held and returns to the curve over 80 ms. Stop returns to Read.",
            "Latch starts on touch and holds the last value until Stop. Stop returns to Read.",
            "Write replaces this lane from Play until Stop, even without a gesture. Stop returns to Read."};
        g.setColour(findColour(juce::Label::textColourId));
        g.drawFittedText(tips[juce::jlimit(1,4,mode.getSelectedId())],18,420,696,46,juce::Justification::centredLeft,2);
        g.setColour(live ? juce::Colour(0xffff665f) : juce::Colour(0xff60e6cf));
        if(now>=0 && now<=end) g.drawLine(x(now),plot.getY(),x(now),plot.getBottom(),1.8f);
        if(live)
        {
            juce::Path trace;
            const auto& take=s.pass.take;
            trace.startNewSubPath(x(take[0]["b"]),y(take[0]["v"]));
            for(const auto& p:take) trace.lineTo(x(p["b"]),y(p["v"]));
            g.strokePath(trace,juce::PathStrokeType(3));
        }
        if(points.isEmpty()){
            if(live)return;
            g.setColour(juce::Colours::white);
            g.drawText("Click to place the first automation point",plot,juce::Justification::centred);return;
        }
        g.setColour(juce::Colour(0xffffbd58));
        float px=plot.getX(),py=y(points[0]["v"]);
        for(auto p:points){
            float a=x(p["b"]),b=y(p["v"]);
            g.drawLine(px,py,a,b,2);g.fillEllipse(a-5,b-5,10,10);px=a;py=b;
        }
        g.drawLine(px,py,plot.getRight(),py,2);
    }
    void mouseDown(const juce::MouseEvent& e) override
    {
        if(s.isPlaying() || !plot.expanded(6).contains(e.position))return;
        for(int i=0;i<points.size();i++){
            if(e.position.getDistanceFrom({x(points[i]["b"]),y(points[i]["v"])})>9)continue;
            if(e.mods.isPopupMenu()){points.remove(i);commit();return;}
            dragging=i;return;
        }
        if(e.mods.isPopupMenu() || points.size()>=2000)return;
        double at=juce::jlimit(0.,end,end*(e.position.x-plot.getX())/plot.getWidth());
        if(snap.getToggleState())at=std::round(at*4)/4;
        dragging=0;
        while(dragging<points.size() && (double)points[dragging]["b"]<at-1.e-6)++dragging;
        if(dragging==points.size() || std::abs((double)points[dragging]["b"]-at)>1.e-6)
            points.insert(dragging,var(new juce::DynamicObject()));
        movePoint(e.position);
    }
    void mouseDrag(const juce::MouseEvent& e) override {if(dragging>=0)movePoint(e.position);}
    void mouseUp(const juce::MouseEvent&) override {if(dragging>=0)commit();}
};
