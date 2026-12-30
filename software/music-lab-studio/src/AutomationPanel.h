#pragma once
#include "Session.h"

class AutomationPanel final : public juce::Component
{
    using String=juce::String;
    using var=juce::var;
    Session& s;
    int row;
    juce::Array<Session::Lane> lanes;
    juce::ComboBox picker;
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
        dragging=-1;points.clear();
        auto saved=s.lanePoints(row,lane()).clone();
        if(auto* list=saved.getArray())points=*list;
        low=lane().device.isEmpty()&&lane().key=="pan"?-1:0;
        high=lane().device.isEmpty()&&lane().key=="volume"?1.2:1;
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
        setSize(732,388);
        addAndMakeVisible(picker);picker.setBounds(20,16,396,32);picker.setTitle("Automation target");
        for(int i=0;i<lanes.size();i++)picker.addItem(lanes[i].label,i+1);
        picker.setSelectedId(1,juce::dontSendNotification);
        picker.onChange=[this]{read();};
        addAndMakeVisible(snap);snap.setBounds(426,16,76,32);snap.setToggleState(true,juce::dontSendNotification);
        addAndMakeVisible(clear);clear.setBounds(505,16,108,32);
        clear.onClick=[this]{points.clear();commit();};
        addAndMakeVisible(close);close.setBounds(623,16,88,32);
        close.onClick=[this]{if(auto* w=findParentComponentOfClass<juce::DialogWindow>())w->exitModalState(0);};
        addAndMakeVisible(hint);hint.setBounds(16,340,702,38);
        read();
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
        if(points.isEmpty()){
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
        if(!plot.expanded(6).contains(e.position))return;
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
