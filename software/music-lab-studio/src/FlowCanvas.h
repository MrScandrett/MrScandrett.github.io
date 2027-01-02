#pragma once
#include <juce_gui_basics/juce_gui_basics.h>
#include <map>

namespace signalFlow
{
using namespace juce;
enum class Kind { channel, instrument, fx, master };
enum class Port { input, key, output };
struct Node
{
    String id,name,detail,caption,destination,key;
    Kind kind=Kind::channel;
    float sends[2]{}, peak=-100;
    Colour accent{0xff75d8ff};
    Point<float> pos;
    bool channel() const {return kind==Kind::channel || kind==Kind::instrument;}
    bool accepts(Port p) const
    {
        if(p==Port::key)return channel();
        if(p==Port::output)return channel();
        return kind!=Kind::instrument;
    }
    Rectangle<float> box() const {return {pos.x,pos.y,232,116};}
    Point<float> jack(Port p) const {return pos.translated(p==Port::output?232.f:0.f,p==Port::key?90.f:43.f);}
};

struct Canvas final : Component
{
    std::vector<Node> nodes;
    std::map<String,Point<float>> positions;
    String selected,source,moving,hot;
    std::map<String,int> candidates;
    Port target=Port::input;
    Point<float> tip,offset;
    bool focus=false;
    std::function<void(String)> select,open,hint;
    std::function<bool(String,String,Port)> allowed;
    std::function<void(String,String,Port)> patch;
    const Colour audio{0xff70cbff},send{0xff66e5b2},key{0xffdb9cff},text{0xffeff4fa};
    Canvas(){setWantsKeyboardFocus(true);setTitle("Signal flow canvas");}
    Node* find(const String& id)
    {
        for(auto& n:nodes)if(n.id==id)return &n;
        return nullptr;
    }
    void cancel(){source.clear();moving.clear();hot.clear();candidates.clear();repaint();}
    void arrange(bool reset=false)
    {
        if(reset){positions.clear();cancel();}
        std::map<String,int> depth;
        for(auto& n:nodes)depth[n.id]=0;
        // Order bus columns by upstream depth, with a bound for malformed projects.
        int last=1;
        for(size_t pass=0;pass<nodes.size();++pass)
        {
            bool changed=false;
            for(auto& n:nodes)if(n.channel() && n.destination!="master" && depth.count(n.destination))
            {
                auto& d=depth[n.destination];
                if(d<=depth[n.id]){d=depth[n.id]+1;last=jmax(last,d);changed=true;}
            }
            if(!changed)break;
        }
        std::map<int,int> rows;
        int w=940,h=480;
        for(auto& n:nodes)
        {
            int col=n.kind==Kind::master?last+1:n.kind==Kind::fx?last:depth[n.id];
            int row=rows[col]++;
            n.pos={float(44+col*336),float(45+row*156)};
            if(n.kind==Kind::master)n.pos.y+=78;
            if(positions.count(n.id))n.pos=positions[n.id];
            w=jmax(w,int(n.pos.x)+288);h=jmax(h,int(n.pos.y)+175);
        }
        setSize(w,h);repaint();
    }
    void cable(Graphics& g,Point<float> a,Point<float> b,Colour colour,float strength,bool dim)
    {
        Path path;
        path.startNewSubPath(a);
        float reach=jlimit(42.f,155.f,std::abs(b.x-a.x)*.45f);
        // Long runs take the nearest horizontal gutter between automatic rows.
        if(b.x-a.x>380)
        {
            const float lane=181.f+156.f*std::round(((a.y+b.y)*.5f-181.f)/156.f);
            const float y=jmax(22.f,lane)+(colour==send?6.f:colour==key?-6.f:0.f);
            path.cubicTo(a.x+55,a.y,a.x+35,y,a.x+90,y);
            path.lineTo(b.x-90,y);
            path.cubicTo(b.x-35,y,b.x-55,b.y,b.x,b.y);
        }
        else if(b.x>a.x+24)
            path.cubicTo(a.x+reach,a.y,b.x-reach,b.y,b.x,b.y);
        else
        {
            const float y=a.y+(b.y>a.y?92.f:-68.f);
            path.cubicTo(a.x+45,a.y,a.x+45,y,a.x+15,y);
            path.lineTo(b.x-15,y);
            path.cubicTo(b.x-49,y,b.x-49,b.y,b.x,b.y);
        }
        g.setColour(Colours::black.withAlpha(dim?.1f:.6f));g.strokePath(path,PathStrokeType(5));
        if(strength>0 && !dim){
            g.setColour(colour.withAlpha(.2f*strength));g.strokePath(path,PathStrokeType(9));
        }
        g.setColour(colour.withAlpha(dim?.16f:.65f+.35f*strength));
        g.strokePath(path,PathStrokeType(2+strength));
        Path arrow;arrow.addTriangle(b.x-19,b.y-4,b.x-10,b.y,b.x-19,b.y+4);g.fillPath(arrow);
    }
    void paint(Graphics& g)override
    {
        g.fillAll(Colour(0xff10161d));
        const auto clip=g.getClipBounds();
        g.setColour(Colour(0xff27323d));
        for(int x=clip.getX()/20*20;x<clip.getRight();x+=20)
            for(int y=clip.getY()/20*20;y<clip.getBottom();y+=20)g.fillRect(x,y,2,2);
        std::map<String,Node*> lookup;
        for(auto& n:nodes)lookup[n.id]=&n;
        auto wire=[&](Node& from,const String& to,Port p,Colour c){
            if(!lookup.count(to))return;
            bool linked=from.id==selected || to==selected;
            if(focus && !linked)return;
            cable(g,from.jack(Port::output),lookup[to]->jack(p),c,jlimit(0.f,1.f,(from.peak+54)/48),!linked && selected.isNotEmpty());
        };
        for(auto& n:nodes)
        {
            if(n.kind!=Kind::master)wire(n,n.destination,Port::input,n.kind==Kind::fx?send:audio);
            for(int i:{0,1})if(n.sends[i]>0)wire(n,i?"fxB":"fxA",Port::input,send);
            if(lookup.count(n.key))wire(*lookup[n.key],n.id,Port::key,key);
        }
        if(auto* src=find(source))
            cable(g,src->jack(Port::output),find(hot)?find(hot)->jack(target):tip,
                  target==Port::key?key:hot.startsWith("fx")?send:audio,1,false);
        for(auto& n:nodes)
        {
            auto box=n.box();
            if(!clip.intersects(box.expanded(18).toNearestInt()))continue;
            const bool chosen=selected==n.id;
            g.setColour(Colour(0x77000000));g.fillRoundedRectangle(box.translated(0,4),9);
            g.setGradientFill(ColourGradient(Colour(chosen?0xff304453:0xff263542),box.getTopLeft(),Colour(0xff18212b),box.getBottomLeft(),false));
            g.fillRoundedRectangle(box,8);
            g.setColour(chosen?n.accent:Colour(0xff41515f));g.drawRoundedRectangle(box,8,chosen?2.f:1.f);
            const int x=int(n.pos.x),y=int(n.pos.y);
            auto label=[&](String s,int dx,int dy,int w,float size,Colour c){
                g.setFont(FontOptions(size,Font::bold));g.setColour(c);g.drawText(s,x+dx,y+dy,w,20,Justification::centredLeft,true);
            };
            label(n.caption,15,6,202,11,n.accent);
            label(n.name,15,31,162,16,text);
            label(n.detail,15,55,204,12,Colour(0xffbfcedd));
            if(n.channel())label("OUT",191,33,36,11,audio);
            if(n.channel())label("KEY",14,80,34,11,key);
            if(n.kind!=Kind::fx)
            {
                const auto meter=Rectangle<float>(n.pos.x+56,n.pos.y+87,158,6);
                g.setColour(Colour(0xff080e13));g.fillRoundedRectangle(meter,2);
                const float level=jlimit(0.f,1.f,(n.peak+60)/60);
                g.setColour(n.peak>=0?Colour(0xffff6363):n.peak>=-6?Colour(0xffffbd58):send);
                g.fillRoundedRectangle(meter.withWidth(158*level),2);
            }
            else label("RETURN TO MASTER",15,80,190,11,send);
            for(auto p:{Port::input,Port::key,Port::output})
            {
                if(!n.accepts(p) && !(n.kind==Kind::fx && p==Port::output))continue;
                const bool near=hot==n.id && target==p;
                auto pt=n.jack(p);
                const auto tint=p==Port::key?key:n.kind==Kind::fx?send:audio;
                auto socket=Rectangle<float>(16,16).withCentre(pt);
                if(source.isNotEmpty() && p!=Port::output && (candidates[n.id] & (p==Port::key?2:1)))
                {
                    g.setColour(tint.withAlpha(.28f));g.fillEllipse(socket.expanded(7));
                    g.setColour(tint);g.drawEllipse(socket.expanded(6),1);
                }
                g.setColour(Colour(0xff080d12));g.fillEllipse(socket.expanded(2));
                g.setColour(tint);g.drawEllipse(socket,2);
                if(near || (p==Port::output && source==n.id))g.fillEllipse(socket.reduced(3));
                if(near){g.setColour(Colours::white);g.drawEllipse(socket.expanded(4),2);}
            }
        }
    }
    void hover(Point<float> pt)
    {
        hot.clear();tip=pt;target=Port::input;
        for(auto& n:nodes)for(auto p:{Port::input,Port::key})
            if(n.accepts(p) && pt.getDistanceFrom(n.jack(p))<19 && allowed(source,n.id,p))
            {hot=n.id;target=p;break;}
        repaint();
    }
    void drop(Point<float> pt)
    {
        hover(pt);
        auto from=source,to=hot;auto p=target;cancel();
        if(to.isNotEmpty())patch(from,to,p);
        else hint("No change. Choose an audio input, return or compatible key.");
    }
    void mouseDown(const MouseEvent& e)override
    {
        grabKeyboardFocus();
        if(e.mods.isPopupMenu()){cancel();return;}
        if(source.isNotEmpty()){drop(e.position);return;}
        for(auto it=nodes.rbegin();it!=nodes.rend();++it)
        {
            auto& n=*it;
            const bool plug=n.channel() && e.position.getDistanceFrom(n.jack(Port::output))<18;
            if(!plug && !n.box().contains(e.position))continue;
            selected=n.id;
            if(plug)
            {
                source=n.id;tip=e.position;
                for(auto& dest:nodes)
                {
                    int mask=0;
                    if(dest.accepts(Port::input) && allowed(source,dest.id,Port::input))mask|=1;
                    if(dest.accepts(Port::key) && allowed(source,dest.id,Port::key))mask|=2;
                    candidates[dest.id]=mask;
                }
                if(candidates["master"]==0){cancel();hint("Routing is locked during recording or processing.");return;}
                hint("Blue output   /   Green send   /   Purple sidechain. Escape cancels.");
            }
            else{moving=n.id;offset=e.position-n.pos;}
            select(selected);repaint();return;
        }
    }
    void mouseDoubleClick(const MouseEvent& e)override
    {
        if(auto* n=find(selected);n && n->box().contains(e.position) && n->kind!=Kind::fx){cancel();open(n->id);}
    }
    void mouseMove(const MouseEvent& e)override{if(source.isNotEmpty())hover(e.position);}
    void mouseDrag(const MouseEvent& e)override
    {
        if(source.isNotEmpty()){
            if(auto* view=findParentComponentOfClass<Viewport>()){
                auto cursor=e.getEventRelativeTo(view).getPosition();
                view->autoScroll(cursor.x,cursor.y,30,12);
            }
            hover(e.position);return;
        }
        if(auto* n=find(moving))
        {
            if(auto* view=findParentComponentOfClass<Viewport>())
            {
                auto cursor=e.getEventRelativeTo(view).getPosition();
                view->autoScroll(cursor.x,cursor.y,30,12);
            }
            auto pt=e.position-offset;
            n->pos={jlimit(24.f,float(getWidth()-256),pt.x),jlimit(16.f,float(getHeight()-132),pt.y)};
            positions[n->id]=n->pos;repaint();
        }
    }
    void mouseUp(const MouseEvent& e)override
    {
        moving.clear();
        if(source.isNotEmpty() && e.mouseWasDraggedSinceMouseDown())drop(e.position);
    }
    bool keyPressed(const KeyPress& k)override
    {
        if(k!=KeyPress::escapeKey)return false;
        cancel();hint("Patch canceled.");return true;
    }
};
}
