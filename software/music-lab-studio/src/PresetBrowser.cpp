#include "PresetBrowser.h"

namespace studioPresets
{
using namespace juce;
namespace
{
const Colour paper(0xffedf3f7), muted(0xffb1c0cb), mint(0xff79e7ce), dark(0xff10161c);
struct Entry { String name, key; Values data; bool user; };

struct Browser final : Component, ListBoxModel, private Timer
{
    Component::SafePointer<Picker> source;
    File folder, stars;
    StringArray favourites;
    std::vector<Entry> entries;
    Array<int> shown;
    TextEditor query, name;
    TextButton tabs[3], star{"Favorite"}, save{"Save"}, a{"A  Current"}, b{"B  Preview"}, apply{"Apply"}, close{"Close"};
    ListBox list;
    int tab=0;
    String status;
    Label empty;
    Stop stop;
    explicit Browser(Picker& picker, File root) : source(&picker), folder(root.getChildFile(picker.family)), stars(folder.getChildFile("favorites.txt"))
    {
        favourites.addLines(stars.loadFileAsString());
        for(int i=0;i<picker.getNumItems();++i)
            entries.push_back({picker.getItemText(i),"factory/"+picker.getItemText(i),picker.read(i),false});
        auto files=folder.findChildFiles(File::findFiles,false,"*.json");
        files.sort();
        for(const auto& file:files)
        {
            if(file.getSize()>16384)continue;
            const auto data=JSON::parse(file);
            Values v;
            if(auto* values=data.getArray())
                for(const auto& x:*values)
                {
                    if(!(x.isDouble()||x.isInt()||x.isInt64()) || !std::isfinite(double(x))) {v.clear();break;}
                    v.push_back(double(x));
                }
            if(picker.valid(v)) entries.push_back({file.getFileNameWithoutExtension(),"user/"+file.getFileName(),v,true});
        }
        auto button=[this](TextButton& key){
            addAndMakeVisible(key);
            key.setColour(TextButton::buttonColourId,Colour(0xff293540));
            key.setColour(TextButton::buttonOnColourId,mint);
            key.setColour(TextButton::textColourOffId,paper);
            key.setColour(TextButton::textColourOnId,dark);
        };
        for(auto* key:{&star,&save,&a,&b,&apply,&close})button(*key);
        const char* titles[]{"All presets","Favorites","My bank"};
        for(int i=0;i<3;++i)
        {
            button(tabs[i]);tabs[i].setButtonText(titles[i]);
            tabs[i].onClick=[this,i]{tab=i;filter();};
        }
        for(auto* edit:{&query,&name})
        {
            addAndMakeVisible(edit);
            edit->setColour(TextEditor::backgroundColourId,dark);
            edit->setColour(TextEditor::textColourId,paper);
            edit->setColour(TextEditor::outlineColourId,Colour(0xff465562));
            edit->setColour(TextEditor::focusedOutlineColourId,mint);
            edit->setFont(FontOptions(15.f));
            edit->onEscapeKey=[this]{dismiss();};
        }
        query.setTitle("Search presets");query.setTextToShowWhenEmpty("Search by name or sound",muted);
        query.onTextChange=[this]{filter();};
        query.onReturnKey=[this]{if(shown.size()){list.selectRow(0);list.grabKeyboardFocus();}};
        name.setTitle("Save current settings");name.setTextToShowWhenEmpty("Name the current settings",muted);
        name.setInputRestrictions(64);name.onReturnKey=[this]{saveCurrent();};
        list.setModel(this);list.setTitle("Matching presets");list.setRowHeight(36);
        list.setColour(ListBox::backgroundColourId,dark);
        addAndMakeVisible(list);
        addChildComponent(empty);
        empty.setJustificationType(Justification::centred);
        empty.setColour(Label::textColourId,muted);
        empty.setInterceptsMouseClicks(false,false);
        star.onClick=[this]{
            if(auto* item=selected())
            {
                const auto key=item->key;
                const auto previous=favourites;
                if(favourites.contains(key)) favourites.removeString(key);else favourites.add(key);
                if(folder.createDirectory().failed() || !stars.replaceWithText(favourites.joinIntoString("\n")))
                { favourites=previous;message("Could not save favorites.");return; }
                if(tab==1)filter();else {sync();list.repaint();}
            }
        };
        save.onClick=[this]{saveCurrent();};
        close.onClick=[this]{dismiss();};
        a.onClick=[this]{restore();sync();};
        b.onClick=[this]{preview();};
        apply.setColour(TextButton::buttonColourId,Colour(0xfff6bd6a));
        apply.setColour(TextButton::textColourOffId,dark);
        apply.onClick=[this]{
            if(!source || !source->isEnabled() || !selected())return;
            const auto data=selected()->data;
            auto commit=source->commit;
            dismiss();
            commit(data);
        };
        setSize(460,490);
        filter();
        if(picker.getSelectedItemIndex()>=0)list.selectRow(picker.getSelectedItemIndex());
        startTimerHz(5);
    }
    ~Browser() override {list.setModel(nullptr);restore();}
    void timerCallback() override {if(!source || !source->isShowing() || !source->isEnabled())dismiss();}
    void restore(){if(stop){auto end=std::move(stop);stop={};end();}}
    void dismiss(){restore();if(auto* call=findParentComponentOfClass<CallOutBox>())call->dismiss();}
    bool keyPressed(const KeyPress& k) override
    {
        if(k==KeyPress::escapeKey){dismiss();return true;}
        if(k==KeyPress::downKey && query.hasKeyboardFocus(true) && shown.size())
        {list.grabKeyboardFocus();list.selectRow(0);return true;}
        return false;
    }
    void message(String text){status=text;repaint();}
    Entry* selected()
    {
        const int i=list.getSelectedRow();
        return isPositiveAndBelow(i,shown.size())?&entries[size_t(shown[i])]:nullptr;
    }
    void sync()
    {
        auto* item=selected();
        star.setEnabled(item!=nullptr);b.setEnabled(item!=nullptr);apply.setEnabled(item!=nullptr);
        star.setButtonText(item && favourites.contains(item->key)?"Unfavorite":"Favorite");
        a.setToggleState(!stop,dontSendNotification);b.setToggleState(bool(stop),dontSendNotification);
        name.setTextToShowWhenEmpty(stop?"Name the preview":"Name the current settings",muted);
        empty.setVisible(shown.isEmpty());
        empty.setText(query.getText().isNotEmpty()?"No matches. Try a shorter search.":tab==1?"Mark a preset as a favorite to see it here.":"Save your first preset below.",dontSendNotification);
        message(stop?"B is live. Apply to keep it, or close to restore A.":"Play audio or notes, then select B to preview.");
    }
    void preview()
    {
        restore();
        if(source && source->isEnabled() && selected())stop=source->audition(selected()->data);
        sync();
        if(!stop)message("Enable the device and stop recording to preview.");
    }
    void filter()
    {
        restore();
        list.deselectAllRows();shown.clear();
        const auto words=StringArray::fromTokens(query.getText().trim()," ", "");
        for(size_t i=0;i<entries.size();++i)
        {
            const auto& item=entries[i];
            if(tab==1 && !favourites.contains(item.key))continue;
            if(tab==2 && !item.user)continue;
            bool found=true;
            for(auto& word:words)if(!item.name.containsIgnoreCase(word))found=false;
            if(found)shown.add(int(i));
        }
        for(int i=0;i<3;++i)tabs[i].setToggleState(tab==i,dontSendNotification);
        list.updateContent();
        if(shown.size())list.selectRow(0);
        list.repaint();sync();
    }
    void saveCurrent()
    {
        if(!source || !source->isEnabled())return;
        const auto title=File::createLegalFileName(name.getText().trim()).trim();
        if(title.isEmpty()){message("Enter a name for your preset.");return;}
        auto values=stop && selected()?selected()->data:source->read(-1);
        if(!source->valid(values)){message("These settings are unavailable.");return;}
        Array<var> data;
        for(double v:values)data.add(v);
        const auto file=folder.getNonexistentChildFile(title,".json");
        if(folder.createDirectory().failed() || !file.replaceWithText(JSON::toString(var(data))))
        {message("Could not save this preset.");return;}
        entries.push_back({file.getFileNameWithoutExtension(),"user/"+file.getFileName(),values,true});
        tab=2;query.clear();name.clear();filter();list.selectRow(shown.size()-1);
        message("Saved to My bank. Original settings active.");
    }
    int getNumRows() override {return shown.size();}
    void selectedRowsChanged(int) override {if(stop)preview();else sync();}
    void returnKeyPressed(int) override {preview();}
    void listBoxItemDoubleClicked(int,const MouseEvent&) override {preview();}
    String getNameForRow(int i) override {return isPositiveAndBelow(i,shown.size())?entries[size_t(shown[i])].name:String();}
    void paintListBoxItem(int i,Graphics& g,int w,int h,bool active) override
    {
        if(!isPositiveAndBelow(i,shown.size()))return;
        auto& e=entries[size_t(shown[i])];
        g.fillAll(Colour(active?0xff21433f:i%2?0xff161f28:0xff111920));
        if(active){g.setColour(mint);g.fillRect(0,0,3,h);}
        const bool fav=favourites.contains(e.key);
        const Colour gold(0xffffc163);
        g.setColour(fav?gold:muted);
        g.setFont(FontOptions(12.f,Font::bold));
        if(fav)
        {
            Path mark;
            mark.addStar({22.f,h*.5f},5,4.f,8.f);
            g.fillPath(mark);
        }
        else g.drawText(String(i+1).paddedLeft('0',2),7,0,31,h,Justification::centred);
        const int badge= w>340 ? 78 : 0;
        if(badge)
        {
            g.setColour(e.user?mint.withAlpha(.12f):muted.withAlpha(.08f));
            g.fillRoundedRectangle(float(w-76),float(h/2-10),66,20,4);
            g.setColour(e.user?mint:muted);
            g.setFont(FontOptions(10.5f,Font::bold));
            g.drawText(e.user?"MY BANK":"FACTORY",w-76,0,66,h,Justification::centred);
        }
        g.setColour(active?mint:paper);
        g.setFont(FontOptions(15.f,active?Font::bold:Font::plain));
        g.drawText(e.name,46,0,w-54-badge,h,Justification::centredLeft,true);
    }
    void paint(Graphics& g) override
    {
        g.setGradientFill(ColourGradient(Colour(0xff243440),0,0,Colour(0xff141c23),0,float(getHeight()),false));
        g.fillAll();
        g.setColour(Colour(0xff41505d));
        g.drawRect(getLocalBounds());
        g.setColour(mint);g.fillRect(0,0,getWidth(),2);
        g.setColour(mint);g.setFont(FontOptions(17.f,Font::bold));
        if(source)g.drawText(source->family+"   /   "+String(shown.size()),14,9,getWidth()-118,30,Justification::centredLeft);
        g.setColour(muted);g.setFont(FontOptions(13.f));
        g.drawFittedText(status,15,getHeight()-116,getWidth()-30,29,Justification::centredLeft,1);
    }
    void resized() override
    {
        auto r=getLocalBounds().reduced(14,10);
        close.setBounds(r.removeFromTop(30).removeFromRight(72));
        r.removeFromTop(8);query.setBounds(r.removeFromTop(33));r.removeFromTop(7);
        auto bar=r.removeFromTop(31);
        for(auto& t:tabs)t.setBounds(bar.removeFromLeft(r.getWidth()/3).reduced(1,0));
        r.removeFromTop(6);
        auto store=r.removeFromBottom(32);save.setBounds(store.removeFromRight(68));name.setBounds(store.withTrimmedRight(6));
        r.removeFromBottom(8);auto actions=r.removeFromBottom(34);
        for(auto* key:{&a,&b,&star,&apply})key->setBounds(actions.removeFromLeft(r.getWidth()/4).reduced(1,0));
        list.setBounds(r.withTrimmedBottom(33));empty.setBounds(list.getBounds());
    }
};
}
void Picker::showPopup()
{
    hidePopup();
    if(!isEnabled() || !read || !commit || !valid || !audition)return;
    auto root=File::getSpecialLocation(File::userApplicationDataDirectory).getChildFile("Application Support/Music Lab Studio/Device Presets");
    auto content=std::make_unique<Browser>(*this,root);
    auto* display=Desktop::getInstance().getDisplays().getDisplayForRect(getScreenBounds());
    if(display)content->setSize(jlimit(320,460,display->userArea.getWidth()-72),jlimit(310,490,display->userArea.getHeight()-100));
    auto* search=&content->query;
    auto& call=CallOutBox::launchAsynchronously(std::move(content),getScreenBounds(),nullptr);
    call.setDismissalMouseClicksAreAlwaysConsumed(true);
    search->grabKeyboardFocus();
}
}
