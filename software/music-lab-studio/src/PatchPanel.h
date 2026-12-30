#pragma once
#include <juce_gui_basics/juce_gui_basics.h>
#include "StudioMaterials.h"

// Three visible targets per page. The fixed jack is the selected channel.
// A key cable runs back into the channel, in the opposite direction to audio.
struct PatchPanel : juce::Component
{
    struct Port { int id; juce::String label; bool active; };
    struct Target : juce::TextButton
    {
        juce::Colour accent;
        bool near=false;
        void paintButton(juce::Graphics& g,bool hover,bool down) override
        {
            auto box=getLocalBounds().toFloat().reduced(1);
            g.setColour(juce::Colour(hover||down||near ? 0xff384450 : 0xff161b21));
            g.fillRoundedRectangle(box,4);
            if (near || hasKeyboardFocus(true))
            {
                g.setColour(accent); g.drawRoundedRectangle(box,4,1.5f);
            }
            g.setColour(getToggleState()?accent:juce::Colours::white);
            g.setFont(juce::FontOptions(12.f,juce::Font::bold));
            g.drawFittedText(getButtonText(),getLocalBounds().withTrimmedLeft(28).withTrimmedRight(3),juce::Justification::centredLeft,1,.78f);
        }
    };
    juce::TextButton modes[3], back{"<"},more{">"};
    Target targets[3];
    std::vector<Port> ports;
    juce::String source;
    int mode=0, page=0, hot=-1;
    bool pulling=false;
    juce::Point<float> end;
    std::function<void()> refresh;
    std::function<void(int,int,bool)> connect;
    PatchPanel()
    {
        setTitle("Patch cable");
        setWantsKeyboardFocus(true);
        const char* labels[]={"Output","FX sends","Key in"};
        for(int i:{0,1,2})
        {
            auto& b=modes[i];
            addAndMakeVisible(b);
            b.setButtonText(labels[i]); b.setTitle("Patch "+b.getButtonText());
            b.onClick=[this,i]{cancel(); mode=i; page=0; if(refresh)refresh();};
            addAndMakeVisible(targets[i]);
            targets[i].onClick=[this,i]{choose(i,false);};
        }
        addAndMakeVisible(back); addAndMakeVisible(more);
        back.setTitle("Previous patch sockets"); more.setTitle("Next patch sockets");
        back.onClick=[this]{cancel();page=juce::jmax(0,page-1);layoutPorts();};
        more.onClick=[this]{cancel();++page;layoutPorts();};
    }
    juce::Colour tint(int n) const
    {
        return juce::Colour(mode==2?0xffd3a0ff:mode==1?(n==1?0xffff9e64:0xff69e1bc):0xff64cafa);
    }
    void setPorts(const juce::String& id,std::vector<Port> list)
    {
        if(id!=source || list.size()!=ports.size()) {cancel();page=0;}
        else for(size_t i=0;i<list.size();++i)
            if(ports[i].id!=list[i].id || ports[i].label!=list[i].label) {cancel();break;}
        source=id; ports=std::move(list); layoutPorts();
    }
    void layoutPorts()
    {
        page=juce::jlimit(0,juce::jmax(0,(int(ports.size())-1)/3),page);
        back.setVisible(ports.size()>3); more.setVisible(ports.size()>3);
        back.setEnabled(page>0); more.setEnabled((page+1)*3<int(ports.size()));
        for(int i:{0,1,2})
        {
            modes[i].setToggleState(mode==i,juce::dontSendNotification);
            auto& b=targets[i];
            const int j=page*3+i;
            b.setVisible(j<int(ports.size()));
            if(!b.isVisible()) {b.setTitle({});continue;}
            const auto& port=ports[size_t(j)];
            b.accent=tint(port.id);
            b.setButtonText(port.label);
            b.setTitle((mode==0?"Patch to ":mode==1?"Toggle send ":"Sidechain from ")+port.label);
            b.setTooltip(mode==1?"Click to switch the send on at 25% or off. Use the slider for level.":b.getTitle());
            b.setToggleState(port.active,juce::dontSendNotification);
        }
        repaint();
    }
    void resized() override
    {
        const int third=getWidth()/3;
        for(int i:{0,1,2}) modes[i].setBounds(i*third,0,third-1,26);
        const int row=juce::jlimit(24,40,(getHeight()-44)/3);
        for(int i:{0,1,2}) targets[i].setBounds(92,30+i*row,getWidth()-97,row-1);
        back.setBounds(5,getHeight()-31,31,26);more.setBounds(40,getHeight()-31,31,26);
    }
    juce::Point<float> origin() const {return {34.f,59.f};}
    juce::Point<float> socket(int i) const {return {106.f,float(targets[i].getBounds().getCentreY())};}
    void choose(int i,bool drop)
    {
        const int j=page*3+i;
        if(!isEnabled() || i<0 || i>=3 || j>=int(ports.size()) || !connect)return;
        const auto port=ports[size_t(j)];
        if(drop && port.active)return;
        connect(mode,port.id,port.active);
    }
    void cancel()
    {
        pulling=false;hot=-1;
        for(auto& b:targets) { b.near=false;b.repaint(); }
        repaint();
    }
    int at(juce::Point<int> p) const
    {
        for(int i:{0,1,2}) if(targets[i].isVisible() && targets[i].getBounds().contains(p))return i;
        return -1;
    }
    void mouseDown(const juce::MouseEvent& e) override
    {
        if(!isEnabled() || e.mods.isPopupMenu() || e.position.getDistanceFrom(origin())>23)return;
        grabKeyboardFocus(); pulling=true;end=e.position;repaint();
    }
    void mouseDrag(const juce::MouseEvent& e) override
    {
        if(!pulling)return;
        end=e.position; hot=at(e.getPosition());
        for(int i:{0,1,2}) {targets[i].near=i==hot;targets[i].repaint();}
        repaint();
    }
    void mouseUp(const juce::MouseEvent& e) override
    {
        if(!pulling)return;
        const int i=at(e.getPosition());cancel();choose(i,true);
    }
    void focusLost(FocusChangeType) override {cancel();}
    bool keyPressed(const juce::KeyPress& key) override
    {
        if(key!=juce::KeyPress::escapeKey || !pulling)return false;
        cancel();return true;
    }
    void paint(juce::Graphics& g) override
    {
        g.setColour(juce::Colour(0xff232930));g.fillRoundedRectangle(getLocalBounds().toFloat(),5);
        studioFinish::panel(g,getLocalBounds().toFloat(),true);
        g.setColour(juce::Colours::white);
        g.setFont(juce::FontOptions(10.f,juce::Font::bold));
        g.drawText(mode==2?"KEY IN":"OUT",4,29,60,16,juce::Justification::centred);
        if(!back.isVisible() || getHeight()>122)
            g.drawText("DRAG",0,75,37,15,juce::Justification::centred);
    }
    void paintOverChildren(juce::Graphics& g) override
    {
        using namespace juce;
        auto rim=[&](Point<float> p,bool lit,Colour c){
            const auto r=Rectangle<float>(20,20).withCentre(p);
            g.setGradientFill(ColourGradient(Colour(0xffe3ded3),r.getTopLeft(),Colour(0xff45474d),r.getBottomRight(),false));
            g.fillEllipse(r);g.setColour(Colours::black);g.fillEllipse(r.reduced(3));
            if(lit){g.setColour(c);g.drawEllipse(r.expanded(1),2);}
        };
        auto cord=[&](Point<float> b,Colour c){
            const auto a=origin();
            const float sag=jlimit(12.f,42.f,a.getDistanceFrom(b)*.35f);
            Path p;p.startNewSubPath(a);
            p.cubicTo(a.translated(1,sag),b.translated(-18,sag),b);
            g.setColour(Colours::black.withAlpha(.64f));g.strokePath(p,PathStrokeType(8),AffineTransform::translation(0,2));
            g.setColour(c.darker(.38f));g.strokePath(p,PathStrokeType(6));
            g.setColour(c);g.strokePath(p,PathStrokeType(3.4f));
            g.setColour(c.brighter(.4f));g.strokePath(p,PathStrokeType(1),AffineTransform::translation(0,-1));
            for(auto point:{a,b}) {g.setColour(c);g.fillEllipse(Rectangle<float>(11,11).withCentre(point));}
        };
        bool active=false;
        for(int i:{0,1,2}) if(targets[i].isVisible())
        {
            const auto& b=targets[i];
            active|=b.getToggleState();
            rim(socket(i),b.getToggleState()||hot==i,b.accent);
        }
        rim(origin(),active||pulling||hasKeyboardFocus(false),tint(0));
        for(int i:{0,1,2}) if(targets[i].isVisible() && targets[i].getToggleState())cord(socket(i),targets[i].accent);
        if(pulling)cord(hot<0?end:socket(hot),hot<0?Colours::ivory:targets[hot].accent);
    }
};
