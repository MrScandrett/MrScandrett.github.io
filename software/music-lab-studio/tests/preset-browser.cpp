// Standalone JUCE test using a temporary library, never the user's presets.
#include "../src/PresetBrowser.cpp"
#include "../src/LivePreset.h"
#include <cassert>
#include <cstdio>

int main(int argc,char** argv)
{
    using namespace studioPresets;
    using namespace juce;
    ScopedJuceInitialiser_GUI gui;
    TemporaryFile tmp;
    const auto root=argc>1 ? File(argv[1]).getChildFile(Uuid().toString()) : tmp.getFile();
    Picker picker;
    picker.family="FET Compressor";
    for(auto* title:{"Snare / Crack","Snare / Body","Vocal / Intimate","Vocal / Belt","Drum bus / Glue","Vocal / Airy","Peak catch"})
        picker.addItem(title,picker.getNumItems()+1);
    double session=4;
    auto preview=std::make_shared<LivePreset<double>>();
    auto audible=[&]{auto v=session;preview->read(v);return v;};
    picker.read=[&](int i){return Values{i<0?session:double(i+10)};};
    picker.valid=[](const Values& v){return v.size()==1 && v[0]>=0 && v[0]<100;};
    picker.audition=[&](const Values& v){return preview->begin(v[0]);};
    picker.commit=[&](const Values& v){session=v[0];};
    {
        Browser panel(picker,root);
        for(auto size:{Point<int>(460,490),Point<int>(320,310)})
        {
            panel.setSize(size.x,size.y);
            for(auto* c:panel.getChildren())assert(panel.getLocalBounds().contains(c->getBounds()));
            assert(panel.list.getHeight()>=36);
            if(argc>1)
            {
                FileOutputStream file(File(argv[1]).getChildFile("Bank"+String(size.x)+".png"));
                PNGImageFormat().writeImageToStream(panel.createComponentSnapshot(panel.getLocalBounds()),file);
            }
        }
        panel.query.setText("VOCAL belt",false);panel.filter();
        assert(panel.getNumRows()==1);
        panel.star.onClick();
        panel.preview();
        assert(audible()==13 && session==4);
        panel.a.onClick();assert(audible()==4);
        panel.b.onClick();
        panel.name.setText("My vocal",false);panel.saveCurrent();
        assert(session==4 && audible()==4);
    }
    {
        Browser panel(picker,root);
        panel.tabs[1].onClick();assert(panel.getNumRows()==1);
        panel.tabs[2].onClick();assert(panel.getNumRows()==1);
        panel.preview();assert(audible()==13);
        panel.apply.onClick();assert(!preview->active && session==13);
        panel.tabs[0].onClick();panel.preview();assert(audible()==10);
        panel.list.selectRow(1);assert(audible()==11);
    }
    assert(audible()==13);
    auto first=preview->begin(5),second=preview->begin(7);
    first();assert(audible()==7);second();assert(audible()==13);
    root.deleteRecursively();
    std::puts("Preset browser checks passed");
}
