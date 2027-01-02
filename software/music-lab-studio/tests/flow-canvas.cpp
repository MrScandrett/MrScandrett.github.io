#include "../src/FlowCanvas.h"
#include <cassert>
#include <cstdio>

int main(int argc,char** argv)
{
    using namespace signalFlow;
    ScopedJuceInitialiser_GUI gui;
    Canvas c;
    c.nodes={
        {"ch/1","Drums","Tape Machine  >  1176 FET","1   INSTRUMENT   A 25%","ch/3","",Kind::instrument,{.25f,0},-9},
        {"ch/2","Electric piano","Monument 55","2   INSTRUMENT","master","ch/1",Kind::instrument,{},-18},
        {"ch/3","Band bus","Console Sum","3   AUDIO / BUS","master","",Kind::channel,{},-10},
        {"fxA","Hall reverb","Return level   80%","FX RETURN   /   A","master","",Kind::fx,{},-100,c.send},
        {"fxB","Echo","Return level   80%","FX RETURN   /   B","master","",Kind::fx,{},-100,c.send},
        {"master","Master","Master fader","MASTER   /   OUTPUT","","",Kind::master,{},-7,Colour(0xffffc371)}
    };
    c.arrange();c.selected="ch/1";
    for(auto& n:c.nodes)for(auto& other:c.nodes)if(n.id!=other.id)assert(!n.box().intersects(other.box()));
    assert(!c.nodes[0].accepts(Port::input));
    assert(!c.nodes[5].accepts(Port::output));
    assert(c.nodes[2].pos.x>c.nodes[0].pos.x);
    int edits=0;
    c.hint=[](String){};
    c.allowed=[](String a,String b,Port){return a!=b;};
    c.patch=[&](String a,String b,Port p){assert(a=="ch/1" && b=="ch/2" && p==Port::key);++edits;};
    c.source="ch/1";c.drop(c.nodes[0].jack(Port::key));
    c.source="ch/1";c.drop({0,0});assert(edits==0);
    c.source="ch/1";c.drop(c.nodes[1].jack(Port::key));assert(edits==1 && c.source.isEmpty());
    c.source="ch/1";c.keyPressed(KeyPress(KeyPress::escapeKey));assert(c.source.isEmpty());
    if(argc>1){
        FileOutputStream file(File(argv[1]).getChildFile("Flow.png"));
        file.setPosition(0);file.truncate();
        PNGImageFormat().writeImageToStream(c.createComponentSnapshot(c.getLocalBounds()),file);
    }
    std::puts("Canvas tests passed");
}
