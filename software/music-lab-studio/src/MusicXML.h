#pragma once
#include "ScoreRhythm.h"

namespace studioXML
{
using X = juce::XmlElement;
using juce::String;
using juce::var;
using juce::Result;
using juce::File;
using List = juce::Array<var>;
constexpr int divs = 3360; // 32nds and thirds, fifths and sevenths
inline X* add (X* x, const String& tag, const String& value = {})
{
    auto* e = x->createNewChildElement(tag);
    if (value.isNotEmpty()) e->addTextElement(value);
    return e;
}
inline X* child (X* x, const char* tag) { return x ? x->getChildByName(tag) : nullptr; }
inline String text (X* x,const char* tag) { auto* e=child(x,tag); return e ? e->getAllSubText().trim() : String(); }
inline int num (X* x,const char* tag,int fallback=0) { return child(x,tag) ? text(x,tag).getIntValue() : fallback; }
inline var obj() { return var(new juce::DynamicObject()); }
inline void put (const var& v,const char* key,const var& value) { v.getDynamicObject()->setProperty(key,value); }
inline void append (const var& v,const char* key,const var& value)
{
    if (!v[key].isArray()) put(v,key,List());
    v[key].getArray()->add(value);
}
struct Part { String name, instrument = "piano"; List notes; var score = obj(); double length=0; };
struct Song { std::vector<Part> parts; List meters; int beats=4,unit=4,fifths=0; bool minor=false; double bpm=0; };
inline String suffix (String kind)
{
    static const std::map<String,String> kinds {{"major",""},{"minor","m"},{"dominant","7"},{"minor-seventh","m7"},{"major-seventh","maj7"},{"major-ninth","maj9"},{"minor-ninth","m9"},{"dominant-ninth","9"},{"diminished","dim"},{"augmented","aug"},{"suspended-fourth","sus4"},{"suspended-second","sus2"},{"half-diminished","m7b5"},{"major-sixth","6"}};
    auto it=kinds.find(kind); return it==kinds.end()?kind:it->second;
}
inline String rootText (X* h,bool bass)
{
    auto* r=child(h,bass?"bass":"root");
    int a=num(r,bass?"bass-alter":"root-alter");
    return text(r,bass?"bass-step":"root-step")+(a<0?"b":a>0?"#":"");
}
inline void harmony (X* measure,String label)
{
    auto name=label.upToFirstOccurrenceOf("/",false,false);
    auto bass=label.fromFirstOccurrenceOf("/",false,false);
    if (!String("ABCDEFG").containsChar(name[0])) { add(add(add(measure,"direction"),"direction-type"),"words",label); return; }
    auto* h=add(measure,"harmony");
    auto pitch=[&](String value,bool b)
    {
        auto* r=add(h,b?"bass":"root");
        add(r,b?"bass-step":"root-step",value.substring(0,1));
        if (value[1]=='#' || value[1]=='b') add(r,b?"bass-alter":"root-alter",value[1]=='#'?"1":"-1");
    };
    pitch(name,false);
    auto tail=name.substring(name[1]=='#'||name[1]=='b'?2:1);
    String kind="other";
    for (auto id : {"major","minor","dominant","minor-seventh","major-seventh","major-ninth","minor-ninth","dominant-ninth","diminished","augmented","suspended-fourth","suspended-second","half-diminished","major-sixth"})
        if (suffix(id)==tail) kind=id;
    auto* k=add(h,"kind",kind);
    if (tail.isNotEmpty()) k->setAttribute("text",tail);
    if (bass.isNotEmpty() && String("ABCDEFG").containsChar(bass[0])) pitch(bass,true);
}
inline void noteType (X* note,int duration,int tuplet)
{
    if (tuplet==5 || tuplet==7) { add(note,"type","16th"); return; }
    for (int i=0;i<6;++i)
    {
        int normal=4*divs/(1<<i);
        if (duration==normal || duration*2==normal*3 || duration*3==normal*2)
        {
            static const char* names[]={"whole","half","quarter","eighth","16th","32nd"};
            add(note,"type",names[i]);
            if (duration*2==normal*3) add(note,"dot");
            if (duration*3==normal*2)
            {
                auto* tm=add(note,"time-modification"); add(tm,"actual-notes","3"); add(tm,"normal-notes","2");
            }
            return;
        }
    }
}
inline Result write (Session& s,const File& file)
{
    const auto map=scoreRhythm::Map(s);
    const auto key=notation::Key::of(s.song.project);
    struct Item { var note, score; int start,end,offset,staff,voice; };
    struct Track { String name,clef; std::vector<Item> items; };
    std::vector<Track> parts;
    int last=0;
    for (auto* track : s.tracks)
    {
        auto t=track->json;
        if (t["instrument"]=="drums" || track->ableton.contains("Drum")) continue;
        Track part { t["name"].toString(),{},{} };
        if (auto* clips=t["clips"].getArray()) for (auto& c:*clips)
        {
            auto* notes=c["notes"].getArray(); if (!notes || notes->isEmpty()) continue;
            auto score=c["score"];
            if (score["clef"].toString().isNotEmpty()) part.clef=score["clef"].toString();
            const double a=(double)c["start"], length=s.clipLength(c);
            if (a<0 || a+length>32768) return Result::fail("Score exceeds the MusicXML length limit.");
            const int offset=juce::roundToInt(a*divs);
            for (auto& n:*notes)
            {
                double at=(double)n["start"];
                if (at<0 || at>=length) continue;
                int start=offset+juce::roundToInt(at*divs);
                int end=offset+juce::roundToInt(std::min(length,at+notation::lengthOf(n))*divs);
                if (end<=start) continue;
                part.items.push_back({n,score,start,end,offset,1,(int)n["scoreVoice"]==2?2:1});
                last=std::max(last,end);
            }
        }
        if (part.items.empty()) continue;
        last=std::max(last,part.items.back().end);
        int lo=128,hi=0;
        for (auto& e:part.items) { lo=std::min(lo,(int)e.note["pitch"]); hi=std::max(hi,(int)e.note["pitch"]); }
        if (part.clef.isEmpty()) part.clef=lo<55 && hi>=64?"grand":hi<60?"bass":"treble";
        if (part.clef=="grand") for (auto& e:part.items) if ((int)e.note["pitch"]<60) { e.staff=2; e.voice+=2; }
        std::stable_sort(part.items.begin(),part.items.end(),[](auto& a,auto& b){return std::tie(a.start,a.voice,a.end)<std::tie(b.start,b.voice,b.end);});
        parts.push_back(std::move(part));
    }
    if (!last) return Result::fail("Add a pitched MIDI part to export MusicXML.");
    X root("score-partwise"); root.setAttribute("version","4.0");
    add(add(&root,"work"),"work-title",s.song.name());
    auto* list=add(&root,"part-list");
    int number=0;
    for (auto& part:parts)
    {
        auto id="P"+String(++number);
        auto* info=add(list,"score-part"); info->setAttribute("id",id); add(info,"part-name",part.name);
        auto* out=add(&root,"part"); out->setAttribute("id",id);
        size_t begin=0;
        for (int bar=0;;++bar)
        {
            int left=juce::roundToInt(map.start(bar)*divs), right=juce::roundToInt(map.start(bar+1)*divs);
            if (left>=last) break;
            auto* m=add(out,"measure"); m->setAttribute("number",bar+1);
            auto meter=map.at(bar);
            if (!bar || meter!=map.at(bar-1))
            {
                auto* attrs=add(m,"attributes");
                if (!bar)
                {
                    add(attrs,"divisions",String(divs));
                    auto* k=add(attrs,"key"); add(k,"fifths",String(key.fifths())); add(k,"mode",key.minorish()?"minor":"major");
                }
                auto* time=add(attrs,"time"); add(time,"beats",String(meter.beats)); add(time,"beat-type",String(meter.unit));
                if (!bar)
                {
                    bool grand=part.clef=="grand";
                    if (grand) add(attrs,"staves","2");
                    for (int st=1;st<=(grand?2:1);++st)
                    {
                        auto* clef=add(attrs,"clef"); if (grand) clef->setAttribute("number",st);
                        bool bass=st==2 || part.clef=="bass"; add(clef,"sign",bass?"F":"G"); add(clef,"line",bass?"4":"2");
                    }
                }
            }
            if (!bar && number==1) add(m,"sound")->setAttribute("tempo",60./s.song.secondsPerBeat());
            while (begin<part.items.size() && part.items[begin].end<=left) ++begin;
            int cursor=left,oldStart=-1,oldEnd=-1,oldVoice=-1;
            std::set<String> placed;
            auto move=[&](int target)
            {
                if (target!=cursor) add(add(m,target<cursor?"backup":"forward"),"duration",String(std::abs(target-cursor)));
                cursor=target;
            };
            for (size_t i=begin;i<part.items.size() && part.items[i].start<right;++i)
            {
                auto& e=part.items[i]; if (e.end<=left) continue;
                const int a=std::max(left,e.start), z=std::min(right,e.end);
                const bool chord=a==oldStart && z==oldEnd && oldVoice==e.voice;
                if (!chord) move(a);
                bool first=e.start==a;
                const auto n=e.note;
                if (!chord)
                    for (size_t h=i; h<part.items.size() && part.items[h].start==a; ++h)
                    {
                        auto symbol=part.items[h].note["chordSymbol"].toString();
                        if (symbol.isNotEmpty() && placed.insert("h"+String(a)).second) { harmony(m,symbol); break; }
                    }
                const int local=a-e.offset;
                auto matches=[&](const var& v,const char* k){ return juce::roundToInt((double)v[k]*divs)==local; };
                if (first && !chord)
                {
                    if (auto* ds=e.score["dynamics"].getArray()) for (auto& d:*ds) if (matches(d,"at"))
                        for (auto& dyn:notation::dynamics()) if (d["mark"]==dyn.id && placed.insert(String(a)+dyn.id).second)
                            add(add(add(add(m,"direction"),"direction-type"),"dynamics"),dyn.id);
                    if (auto* hs=e.score["hairpins"].getArray()) for (auto& h:*hs) for (auto k:{"from","to"}) if (matches(h,k) && placed.insert(String(a)+k).second)
                        add(add(add(m,"direction"),"direction-type"),"wedge")->setAttribute("type",String(k)=="to"?"stop":h["kind"]=="dim"?"diminuendo":"crescendo");
                }
                auto* note=add(m,"note");
                note->setAttribute("dynamics",100.*SongFile::number(n,"velocity",.8)*127./90.);
                if (chord) add(note,"chord");
                auto* pitch=add(note,"pitch");
                auto spelled=notation::spell((int)n["pitch"],key);
                add(pitch,"step",String::charToString("CDEFGAB"[(spelled.step%7+7)%7]));
                if (spelled.alter) add(pitch,"alter",String(spelled.alter));
                add(pitch,"octave",String((int)std::floor(spelled.step/7.)-1));
                add(note,"duration",String(z-a));
                if (!first) add(note,"tie")->setAttribute("type","stop");
                if (z<e.end) add(note,"tie")->setAttribute("type","start");
                add(note,"voice",String(e.voice));
                int count=(int)n["division"],slot=(int)n["slot"];
                bool tuple=(count==5||count==7) && (z-a)*count==divs;
                noteType(note,z-a,tuple?count:0);
                if (tuple) { auto* tm=add(note,"time-modification");add(tm,"actual-notes",String(count));add(tm,"normal-notes","4"); }
                if (part.clef=="grand") add(note,"staff",String(e.staff));
                auto* marks=add(note,"notations");
                if (!first) add(marks,"tied")->setAttribute("type","stop");
                if (z<e.end) add(marks,"tied")->setAttribute("type","start");
                if (tuple && (slot==0||slot==count-1)) add(marks,"tuplet")->setAttribute("type",slot==0?"start":"stop");
                if (first)
                {
                    if (!chord) if (auto* slurs=e.score["slurs"].getArray()) for (auto& sl:*slurs)
                        for (auto k:{"from","to"}) if (matches(sl,k)) add(marks,"slur")->setAttribute("type",String(k)=="from"?"start":"stop");
                    X* art=nullptr;
                    for (auto& mark:notation::marks()) if (notation::isMarked(n,mark.id))
                    {
                        if (!art) art=add(marks,"articulations");
                        add(art,String(mark.id)=="marcato"?"strong-accent":mark.id);
                    }
                    if (n["lyric"].toString().isNotEmpty()) add(add(note,"lyric"),"text",n["lyric"].toString());
                }
                if (!marks->getNumChildElements()) note->removeChildElement(marks,true);
                oldStart=a; oldEnd=z; oldVoice=e.voice; cursor=z;
            }
            if (cursor==left)
            {
                auto* rest=add(m,"note"); add(rest,"rest")->setAttribute("measure","yes"); add(rest,"duration",String(right-left));
            }
            else move(right);
        }
    }
    return root.writeTo(file)?Result::ok():Result::fail("Could not save MusicXML.");
}

inline std::unique_ptr<X> parse (String xml)
{
    if (xml.containsIgnoreCase("<!ENTITY")) return {};
    int start=xml.indexOf("<!DOCTYPE");
    if (start>=0)
    {
        int end=xml.indexOf(start,">");
        if (end<0 || xml.substring(start,end).containsChar('[')) return {};
        xml=xml.substring(0,start)+xml.substring(end+1);
    }
    if (xml.containsIgnoreCase("<!DOCTYPE")) return {};
    return juce::parseXML(xml);
}
inline std::unique_ptr<X> document (const File& file)
{
    constexpr int limit=12*1024*1024;
    if (!file.existsAsFile() || file.getSize()>limit) return {};
    if (!file.hasFileExtension("mxl")) return parse(file.loadFileAsString());
    juce::ZipFile zip(file);
    auto read=[&](const String& path)->std::unique_ptr<X>
    {
        auto i=zip.getIndexOfFileName(path);
        if (i<0 || zip.getEntry(i)->uncompressedSize>limit) return {};
        std::unique_ptr<juce::InputStream> stream(zip.createStreamForEntry(i));
        juce::MemoryBlock data;
        if (!stream || stream->readIntoMemoryBlock(data,limit+1)>limit) return {};
        return parse(String::fromUTF8((const char*)data.getData(),(int)data.getSize()));
    };
    auto container=read("META-INF/container.xml");
    auto* root=child(child(container.get(),"rootfiles"),"rootfile");
    if (!root) return {};
    return read(root->getStringAttribute("full-path"));
}
inline Result read (const File& file,Song& song)
{
    auto xml=document(file);
    if (!xml || !xml->hasTagName("score-partwise")) return Result::fail("Choose a valid partwise MusicXML or MXL file under 12 MB.");
    std::map<String,String> names;
    if (auto* list=child(xml.get(),"part-list"))
        for (auto* p:list->getChildWithTagNameIterator("score-part")) names[p->getStringAttribute("id")]=text(p,"part-name");
    int total=0,partNumber=0;
    for (auto* p:xml->getChildWithTagNameIterator("part"))
    {
        if (++partNumber>64) return Result::fail("This score has more than 64 parts.");
        Part part;
        part.name=names[p->getStringAttribute("id")];
        if (part.name.isEmpty()) part.name="Part "+String(partNumber);
        for (auto id:{"violin","viola","cello","contrabass","harp","flute","clarinet","oboe","bassoon","trumpet","horn","sax","strings","guitar"})
            if (part.name.containsIgnoreCase(id)) { part.instrument=String(id)=="guitar"?"pluck":id; break; }
        int bar=0,beats=4,unit=4,transpose=0;
        double base=0,division=1;
        std::map<String,int> ties;
        std::map<String,double> spans;
        std::map<String,int> slots;
        std::map<int,String> harmonies;
        for (auto* m:p->getChildWithTagNameIterator("measure"))
        {
            if (bar>=4096 || base>32768) return Result::fail("MusicXML score is too long.");
            double pos=0,extent=0,previous=0;
            for (auto* x:m->getChildIterator())
            {
                if (x->hasTagName("attributes"))
                {
                    if (child(x,"divisions")) division=text(x,"divisions").getDoubleValue();
                    if (!std::isfinite(division) || division<.01 || division>1.e8) return Result::fail("Invalid MusicXML divisions.");
                    if (auto* time=child(x,"time"))
                    {
                        int n=num(time,"beats"),d=num(time,"beat-type");
                        if (n<1 || n>32 || (d!=4 && d!=8) || text(time,"beats").contains("+")) return Result::fail("Use simple meter numbers with a quarter or eighth denominator.");
                        if (partNumber==1)
                        {
                            if (!bar) {song.beats=n;song.unit=d;}
                            else if (n!=beats || d!=unit)
                            {
                                auto change=obj(); put(change,"bar",bar);put(change,"beats",n);put(change,"unit",d);song.meters.add(change);
                            }
                        }
                        beats=n;unit=d;
                    }
                    if (auto* tr=child(x,"transpose")) transpose=juce::jlimit(-96,96,num(tr,"chromatic"))+12*juce::jlimit(-8,8,num(tr,"octave-change"));
                    if (auto* k=child(x,"key"); k && !bar && partNumber==1)
                    { song.fifths=juce::jlimit(-7,7,num(k,"fifths")); song.minor=text(k,"mode")=="minor"; }
                    if (num(x,"staves")>1) put(part.score,"clef","grand");
                    else if (auto* clef=child(x,"clef"); clef && !bar) put(part.score,"clef",text(clef,"sign")=="F"?"bass":"treble");
                    continue;
                }
                auto* sound=x->hasTagName("sound")?x:child(x,"sound");
                if (sound && !song.bpm && sound->hasAttribute("tempo")) song.bpm=sound->getDoubleAttribute("tempo");
                if (x->hasTagName("harmony"))
                {
                    auto* kind=child(x,"kind");
                    auto label=rootText(x,false);
                    if (kind) label+=kind->getStringAttribute("text",suffix(kind->getAllSubText()));
                    if (child(x,"bass")) label+="/"+rootText(x,true);
                    harmonies[juce::roundToInt((base+pos)*divs)]=label;
                    continue;
                }
                auto span=[&](X* mark,double tick,bool wedge)
                {
                    auto id=String(wedge?"w":"s")+mark->getStringAttribute("number","1");
                    auto type=mark->getStringAttribute("type");
                    if (type=="stop")
                    {
                        if (!spans.count(id)) return;
                        auto pair=obj();put(pair,"from",std::abs(spans[id]));put(pair,"to",tick);
                        if (wedge) put(pair,"kind",std::signbit(spans[id])?"dim":"cresc");
                        append(part.score,wedge?"hairpins":"slurs",pair); spans.erase(id);
                    }
                    else if (type=="start" || type=="diminuendo" || type=="crescendo") spans[id]=type=="diminuendo"?-tick:tick;
                };
                if (x->hasTagName("direction"))
                {
                    double at=base+pos+num(x,"offset")/division;
                    for (auto* type:x->getChildWithTagNameIterator("direction-type"))
                    {
                        if (auto* w=child(type,"wedge")) span(w,at,true);
                        if (auto* ds=child(type,"dynamics")) for (auto& dyn:notation::dynamics()) if (child(ds,dyn.id))
                        { auto mark=obj();put(mark,"at",at);put(mark,"mark",dyn.id);append(part.score,"dynamics",mark); }
                    }
                    continue;
                }
                const double dur=text(x,"duration").getDoubleValue()/division;
                if (!std::isfinite(dur) || dur<0 || dur>32768) return Result::fail("Invalid note duration.");
                if (x->hasTagName("backup") || x->hasTagName("forward"))
                {
                    pos+=x->hasTagName("backup")?-dur:dur;
                    if (pos<-.0001 || pos+base>32768) return Result::fail("Invalid measure position.");
                    pos=std::max(0.,pos);extent=std::max(extent,pos);continue;
                }
                if (!x->hasTagName("note") || child(x,"grace") || dur==0) continue;
                double onset=child(x,"chord")?previous:pos;
                previous=onset;
                if (!child(x,"chord")) pos+=dur;
                extent=std::max(extent,onset+dur);
                if (base+extent>32768 || ++total>100000) return Result::fail("MusicXML exceeds the score limit.");
                auto* pitch=child(x,"pitch");
                if (!pitch) continue;
                String step=text(pitch,"step");
                int offset=String("C D EF G A B").indexOf(step);
                int oct=num(pitch,"octave",-99);
                if (step.length()!=1 || step==" " || offset<0 || oct< -1 || oct>9) return Result::fail("Invalid pitch in MusicXML.");
                int midi=(oct+1)*12+offset+juce::jlimit(-2,2,num(pitch,"alter"))+transpose;
                if (midi<0 || midi>127) return Result::fail("Pitch is outside the MIDI range.");
                const double at=base+onset;
                int voice=juce::jlimit(1,128,num(x,"voice",1));
                String line=String(num(x,"staff",1))+"."+String(voice);
                String id=line+"."+String(midi);
                bool start=false,stop=false;
                for (auto* tie:x->getChildWithTagNameIterator("tie"))
                { start|=tie->getStringAttribute("type")=="start";stop|=tie->getStringAttribute("type")=="stop"; }
                if (stop && ties.count(id))
                {
                    auto n=part.notes[ties[id]];
                    notation::setWritten(n,at+dur-(double)n["start"]);
                    if (!start) ties.erase(id);
                    continue;
                }
                auto n=obj();put(n,"start",at);put(n,"duration",dur);put(n,"pitch",midi);
                put(n,"scoreVoice",1+(voice-1)%2);
                const double velocity=x->getDoubleAttribute("dynamics",-1);
                put(n,"velocity",notation::levelAt(part.score,at));
                if (auto* marks=child(x,"notations"))
                {
                    if (auto* art=child(marks,"articulations")) for (auto& a:notation::marks())
                        if (child(art,String(a.id)=="marcato"?"strong-accent":a.id)) notation::mark(n,a.id,true);
                    for (auto* sl:marks->getChildWithTagNameIterator("slur")) span(sl,at,false);
                }
                if (velocity>=0) put(n,"velocity",juce::jlimit(.01,1.,velocity*90./12700.));
                if (auto* tm=child(x,"time-modification"))
                {
                    int count=num(tm,"actual-notes");
                    if ((count==5 || count==7) && std::abs(dur*count-1)<1.e-5)
                    { put(n,"division",count);put(n,"slot",slots[line]++%count); }
                }
                auto lyric=text(child(x,"lyric"),"text");if (lyric.isNotEmpty()) put(n,"lyric",lyric);
                if (start) ties[id]=part.notes.size();
                part.notes.add(n);
            }
            base+=m->getStringAttribute("implicit")=="yes" && extent>0 ? extent : std::max(extent,beats*4./unit);
            ++bar;
        }
        for (auto& n:part.notes)
        {
            auto it=harmonies.find(juce::roundToInt((double)n["start"]*divs));
            if (it!=harmonies.end()) { put(n,"chordSymbol",it->second); harmonies.erase(it); }
        }
        part.length=base;
        if (!part.notes.isEmpty()) song.parts.push_back(std::move(part));
    }
    return song.parts.empty()?Result::fail("No pitched notes in this score."):Result::ok();
}
}
