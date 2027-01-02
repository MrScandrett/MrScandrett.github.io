#pragma once
#include "FlowCanvas.h"
#include "Session.h"

namespace signalFlow
{
struct Panel final : Component, private Timer
{
    Session& s;
    Canvas canvas;
    Viewport view;
    ComboBox channel;
    TextButton routes{"Routing"},rack{"Rack"},focus{"Trace"},arrange{"Arrange"},minus{"-"},plus{"+"},undo{"Undo"};
    Label status;
    std::function<bool()> busy;
    std::function<void(int)> showRack;
    std::function<PopupMenu(int)> routing;
    std::function<void()> undoEdit;
    StringArray ids,labels;
    int ticks=0;
    float scale=1;
    explicit Panel(Session& session):s(session)
    {
        addAndMakeVisible(view);view.setViewedComponent(&canvas,false);
        view.setScrollBarsShown(true,true);
        addAndMakeVisible(channel);channel.setTitle("Follow a channel");
        channel.onChange=[this]{
            int i=channel.getSelectedItemIndex();
            if(!isPositiveAndBelow(i,ids.size()))return;
            canvas.cancel();choose(ids[i]);centre();
        };
        for(auto* b:{&routes,&rack,&focus,&arrange,&minus,&plus,&undo})addAndMakeVisible(b);
        addAndMakeVisible(status);
        status.setColour(Label::textColourId,Colour(0xffcad9e5));
        status.setFont(FontOptions(13.f));
        canvas.hint=[this](String msg){status.setText(msg,dontSendNotification);};
        canvas.hint("Drag OUT to a channel, FX return or KEY. Drag cards to move them. Double-click for the rack.");
        canvas.select=[this](String id){choose(id);};
        canvas.open=[this](String id){int i=index(id);if(s.has(i) && !locked() && showRack)showRack(i);};
        canvas.allowed=[this](String from,String to,Port p){return allowed(from,to,p);};
        canvas.patch=[this](String from,String to,Port p){connect(from,to,p);};
        focus.setClickingTogglesState(true);
        focus.setTooltip("Show only cables touching the selected card");
        focus.onClick=[this]{canvas.focus=focus.getToggleState();canvas.repaint();};
        undo.setTooltip("Undo the latest session edit");
        undo.onClick=[this]{if(!locked() && undoEdit){canvas.cancel();undoEdit();refresh();}};
        routes.onClick=[this]{
            int i=index(canvas.selected);
            if(!locked() && i>=0 && routing)routing(i).showMenuAsync(PopupMenu::Options().withTargetComponent(routes));
        };
        rack.onClick=[this]{canvas.open(canvas.selected);};
        arrange.onClick=[this]{canvas.arrange(true);fit();};
        plus.setTitle("Zoom in");minus.setTitle("Zoom out");
        plus.onClick=[this]{zoom(scale*1.2f);};minus.onClick=[this]{zoom(scale/1.2f);};
        setSize(1100,670);
        refresh();fit();startTimerHz(20);
    }
    ~Panel()override{stopTimer();view.setViewedComponent(nullptr,false);}
    bool locked()const{return s.isRecording() || (busy && busy());}
    String trackID(int i)const
    {
        if(i==Session::masterIndex)return "master";
        return s.has(i)?"ch/"+s.at(i).json["id"].toString():String();
    }
    int index(const String& id)const
    {
        if(id=="master")return Session::masterIndex;
        for(int i=0;i<s.tracks.size();++i)if(trackID(i)==id)return i;
        return -1;
    }
    bool allowed(const String& from,const String& to,Port p)const
    {
        if(locked())return false;
        const int a=index(from), b=index(to);
        if(a<0)return false;
        if(p==Port::key)return b>=0 && s.canTrigger(a,b);
        return to=="fxA" || to=="fxB" || (s.has(b) && s.canFeed(a,b));
    }
    void connect(const String& from,const String& to,Port port)
    {
        if(!allowed(from,to,port))return;
        const int a=index(from),b=index(to);
        if(port==Port::key)
        {
            auto route=s.mixRoute(b);
            route.source=route.source==a?-1:a;
            s.setMixRoute(b,route);
            canvas.hint(route.source<0?"Sidechain removed.":"Sidechain connected. Patch the same key again to disconnect.");
        }
        else if(to=="fxA" || to=="fxB")
        {
            auto route=s.mixRoute(a);auto& amount=route.send[to=="fxB"?1:0];
            amount=amount>0?0:.25;
            s.setMixRoute(a,route);
            canvas.hint(amount>0?"Send enabled at 25%. Use Routing for level and pre/post options.":"Send removed.");
        }
        else
        {
            s.setOutput(a,b);
            canvas.hint("Output connected to "+String(b<0?"Master":s.at(b).json["name"].toString())+".");
        }
        refresh();
    }
    void choose(String id)
    {
        canvas.selected=id;
        channel.setSelectedItemIndex(ids.indexOf(id),dontSendNotification);
        const int i=index(id);
        routes.setEnabled(!locked() && i>=0);rack.setEnabled(!locked() && s.has(i));
        undo.setEnabled(!locked());canvas.repaint();
    }
    void centre()
    {
        if(auto* n=canvas.find(canvas.selected))
        {
            auto pt=n->box().getCentre()*scale;
            view.setViewPosition(roundToInt(pt.x)-view.getWidth()/2,roundToInt(pt.y)-view.getHeight()/2);
        }
    }
    void zoom(float value)
    {
        scale=jlimit(.45f,1.6f,value);
        canvas.setTransform(AffineTransform::scale(scale));centre();
    }
    // Fit the horizontal route first. Scroll long sessions instead of
    // shrinking track labels and connection targets into a thumbnail.
    void fit(){zoom(jlimit(.8f,1.f,float(view.getWidth()-18)/canvas.getWidth()));}
    void refresh()
    {
        StringArray names,next;
        std::vector<Node> nodes;
        auto channelNode=[&](int i){
            Node n;
            n.id=trackID(i);
            const auto& t=s.at(i);
            n.kind=i<0?Kind::master:t.isInstrument()?Kind::instrument:Kind::channel;
            n.name=i<0?"Master":t.json["name"].toString();
            n.caption=i<0?"MASTER   /   OUTPUT":String(i+1)+(t.isInstrument()?"   INSTRUMENT":"   AUDIO / BUS");
            StringArray chain;
            for(auto& d:s.devices(i))
            {
                if(!d.sound && i>=0 && !chain.contains("EQ"))chain.add("EQ");
                chain.add(d.on?d.name:"("+d.name+")");
            }
            n.detail=chain.isEmpty()?(i<0?"Master fader":"Trim and EQ"):chain.joinIntoString("  >  ");
            if(i>=0)
            {
                auto r=s.mixRoute(i);
                n.destination=trackID(s.output(i));n.key=trackID(r.source);
                for(int j:{0,1})if(r.send[j]>0){
                    n.sends[j]=float(r.send[j]);
                    n.caption+=(j?"   B ":"   A ")+String(roundToInt(100*r.send[j]))+"%";
                }
            }
            else n.accent=Colour(0xffffc371);
            nodes.push_back(n);
        };
        for(int i=0;i<s.tracks.size();++i)channelNode(i);
        if(!s.tracks.isEmpty()){
            auto r=s.mixRoute(0);
            for(int i:{0,1}){
                Node n;n.kind=Kind::fx;n.id=i?"fxB":"fxA";n.destination="master";
                n.caption=i?"FX RETURN   /   B":"FX RETURN   /   A";
                n.name=r.type[i]=="delay"?"Echo":r.type[i]=="studio-reverb"?"Studio reverb":r.type[i]=="chorus"?"Chorus":"Hall reverb";
                n.detail="Return level   "+String(roundToInt(100*r.level[i]))+"%";
                n.accent=canvas.send;nodes.push_back(n);
            }
        }
        channelNode(Session::masterIndex);
        for(auto& n:nodes){
            next.add(n.id);names.add(n.channel()?n.caption.upToFirstOccurrenceOf(" ",false,false)+"   "+n.name:n.kind==Kind::fx?n.caption:n.name);
            if(auto* old=canvas.find(n.id)){n.pos=old->pos;n.peak=old->peak;}
        }
        const bool structure=ids!=next;
        if(structure || labels!=names){
            labels=names;ids=next;channel.clear(dontSendNotification);channel.addItemList(names,1);
        }
        canvas.nodes=std::move(nodes);
        if(structure){canvas.cancel();canvas.arrange(true);}
        choose(ids.contains(canvas.selected)?canvas.selected:ids[0]);
    }
    void timerCallback()override
    {
        if(!isShowing())return;
        if(busy && busy()){canvas.cancel();return;}
        if(++ticks%5==0)refresh();
        if(locked() && canvas.source.isNotEmpty())canvas.cancel();
        for(int i=0;i<s.tracks.size() && i<int(canvas.nodes.size());++i)
        {
            const auto& l=s.at(i).levels;
            if(canvas.nodes[size_t(i)].id==trackID(i))canvas.nodes[size_t(i)].peak=jmax(l.left,l.right);
        }
        if(auto* m=canvas.find("master"))m->peak=jmax(s.masterLevels.left,s.masterLevels.right);
        canvas.repaint();
    }
    void resized() override
    {
        auto r=getLocalBounds();auto bar=r.removeFromTop(50).reduced(10,9);
        for(auto* b:{&plus,&minus,&arrange,&focus,&undo,&rack,&routes})
            b->setBounds(bar.removeFromRight(b==&plus||b==&minus?38:78).reduced(2,0));
        channel.setBounds(bar.withTrimmedRight(5));
        status.setBounds(r.removeFromBottom(36).reduced(9,0));view.setBounds(r);
    }
    void paint(Graphics& g)override
    {
        g.fillAll(Colour(0xff19242e));
        g.setColour(Colour(0xff10161d));g.fillRect(view.getBounds());
    }
};

struct Window final : DocumentWindow
{
    Panel panel;
    Window(Session& s,Component& parent):DocumentWindow("Signal Flow",Colour(0xff10161d),allButtons),panel(s)
    {
        setUsingNativeTitleBar(true);setContentNonOwned(&panel,true);setResizable(true,false);
        setResizeLimits(680,370,3500,2400);
        const auto* screen=Desktop::getInstance().getDisplays().getDisplayForRect(parent.getScreenBounds());
        auto area=screen?screen->userArea:Rectangle<int>(1200,800);
        centreAroundComponent(&parent,jmin(1100,area.getWidth()-32),jmin(700,area.getHeight()-60));
        panel.fit();
    }
    ~Window()override{clearContentComponent();}
    void closeButtonPressed()override{panel.canvas.cancel();setVisible(false);}
};
}
