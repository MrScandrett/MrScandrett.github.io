#pragma once
#include "DialIndex.h"
#include "MonumentPrograms.h"
#include "PresetBrowser.h"
#include <complex>
#include "Session.h"
#include "Monument.h"
namespace monumentUI {
using namespace juce;
struct Rack : Component, Timer {
 Session& session; Component::SafePointer<Component> owner; int row;String id;
 int slot=0,drag=-1,hover=-1; bool hidden=false;Point<float> tip;
 Slider knobs[20]; int order[20]={18,2,3,12,0,1,19,13,4,5,6,7,11,16,15,17,10,22,25,14};
 int routes[3]={8,20,23};
 Colour colors[3]={Colour(0xffff994c),Colour(0xff59dccc),Colour(0xffbe9bff)};
 struct Metal:LookAndFeel_V4{
 void drawRotarySlider(Graphics& g,int x,int y,int w,int h,float v,float a,float b,Slider& s)override{
  float cx=x+w*.5f,cy=y+h*.5f,r=std::min(w,h)*.39f;
  g.setColour(Colours::black.withAlpha(.6f));g.fillEllipse(cx-r,cy-r+4,2*r,2*r);
  for(int i=0;i<=20;i++){float t=a+(b-a)*i/20;
   g.setColour(i<=v*20?s.findColour(Slider::rotarySliderFillColourId):Colour(0xff61676b));
   g.drawLine(cx+sin(t)*r*1.11f,cy-cos(t)*r*1.11f,cx+sin(t)*r*1.24f,cy-cos(t)*r*1.24f,1.5f);}
  g.setGradientFill(ColourGradient(Colour(0xffa4a9aa),cx,cy-r,Colour(0xff15171a),cx,cy+r,false));g.fillEllipse(cx-r,cy-r,2*r,2*r);
  g.setColour(Colour(0xff25272a));g.fillEllipse(cx-r+3,cy-r+3,2*r-6,2*r-6);
  for(int i=0;i<40;i++){float t=i*.15708f;g.setColour(Colours::black.withAlpha(.6f));g.drawLine(cx+sin(t)*r*.84f,cy-cos(t)*r*.84f,cx+sin(t)*r,cy-cos(t)*r);}
  studioFinish::resetIndex(g,s,{cx,cy},r*1.16f,a,b);
  float t=a+v*(b-a);g.setColour(Colour(0xfffff2d4));g.drawLine(cx+sin(t)*r*.28f,cy-cos(t)*r*.28f,cx+sin(t)*r*.94f,cy-cos(t)*r*.94f,3);
 }
 } metal;
 Monument* instrument()const{return owner&&session.has(row)&&session.at(row).soundId==id?dynamic_cast<Monument*>(session.at(row).plugin.get()):nullptr;}
 int index(int k)const{if(auto* m=instrument())for(int i=0;i<m->getNumAutomatableParameters();i++)if(m->getAutomatableParameter(i)->paramID==modular::params[k].id)return i;return -1;}
 float value(int k)const{int i=index(k);return i<0?modular::params[k].initial:instrument()->getAutomatableParameter(i)->getCurrentValue();}
 void set(int k,float x,bool discrete=true){
  int i=index(k);if(i<0)return;
  if(discrete)session.holdControl(row,id,i);
  session.turnControl(row,id,i,instrument()->getAutomatableParameter(i)->valueRange.convertTo0to1(x));
  if(discrete)session.controlDone();
 }
 ComboBox engine;
 studioPresets::Picker program;
 int handle=-1;
 void bindLibrary(){
  using namespace studioPresets;
  program.family="Monument 55";
  program.read=[this](int i){
   auto p=i>0?modular::programs[i-1].patch():modular::defaults();
   if(i<0)for(int k=0;k<int(p.size());++k)p[k]=value(k);
   p[17]=value(17);
   return Values(p.begin(),p.end());
  };
  program.valid=[](const Values& v){
   if(v.size()!=std::size(modular::params))return false;
   for(size_t k=0;k<v.size();++k){
    auto p=modular::params[k];
    if(!std::isfinite(v[k]) || v[k]<p.lo || v[k]>p.hi || (p.step && v[k]!=std::round(v[k])))return false;
   }
   return true;
  };
  program.audition=[this](const Values& v)->Stop{
   if(auto* m=instrument();m && m->isEnabled() && !session.isRecording()){
    modular::Patch p{};
    std::copy(v.begin(),v.end(),p.begin());p[17]=value(17);
    return m->comparison->begin(p);
   }
   return {};
  };
  program.commit=[this](const Values& patch){loadProgram(patch);};
  program.onChange=[this]{if(program.getSelectedId())program.commit(program.read(program.getSelectedItemIndex()));};
 }
 void loadProgram(const studioPresets::Values& patch){
  if(!instrument()||session.isRecording())return;
  Array<int> changes;
  for(int k=0;k<int(patch.size());++k)if(k!=17)changes.add(index(k));
  session.holdPatch(row,id,changes);
  for(int k=0;k<int(patch.size());++k)if(k!=17)set(k,patch[k],false);
  session.controlDone();
 }
 // Each segment has its own time scale. Log spacing keeps short attacks editable.
 static float span(int k,float v){
  const auto p=modular::params[k];
  return std::log(v/p.lo)/std::log(p.hi/p.lo);
 }
 std::array<Point<float>,4> nodes()const{
  const float y=688-63*value(6);
  return {{{340+69*span(4,value(4)),625},{427+69*span(5,value(5)),y},
           {541,y},{565+69*span(7,value(7)),688}}};
 }
 void adjust(Point<float> pt){
  if(handle==6)set(6,jlimit(0.f,1.f,(688-pt.y)/63),false);
  else{
   const auto p=modular::params[handle];
   const float x=handle==4?340:handle==5?427:565;
   set(handle,float(roundToInt(p.lo*std::pow(p.hi/p.lo,jlimit(0.f,1.f,(pt.x-x)/69)))),false);
  }
 }
 void displays(Graphics& g,Monument& m){
  const auto mint=colors[1],gold=colors[0];
  auto screen=[&](int x,int w,String title){
   g.setColour(Colour(0xff091515));g.fillRoundedRectangle(float(x),590,float(w),122,5);
   g.setColour(Colour(0xff193330));
   for(int j=x+16;j<x+w-8;j+=24)g.drawVerticalLine(j,618,697);
   for(int y=623;y<=695;y+=18)g.drawHorizontalLine(y,x+7,x+w-7);
   g.setColour(Colour(0xffdae4dc));g.setFont(FontOptions(13.f,Font::bold));
   g.drawText(title,x+10,594,w-20,21,Justification::centredLeft);
  };
  screen(28,274,"OSCILLATORS   /   PRE-FILTER");
  screen(310,346,"ENVELOPE   /   DRAG A, D, S, R");
  screen(664,222,"LADDER   /   RESPONSE");
  screen(894,116,"MIDI");
  Path wave;
  const unsigned n=m.cursor.load();
  for(unsigned i=0;i<256;i++){
   float y=658-34*jlimit(-1.f,1.f,m.raw[(n+256+i)%512].load(std::memory_order_relaxed));
   if(i)wave.lineTo(37+i,y);else wave.startNewSubPath(37,y);
  }
  g.setColour(mint.withAlpha(.17f));g.strokePath(wave,PathStrokeType(4));
  g.setColour(mint);g.strokePath(wave,PathStrokeType(1.5f));
  auto points=nodes();Path env;env.startNewSubPath(324,688);
  for(auto pt:points)env.lineTo(pt);
  g.setColour(gold);g.strokePath(env,PathStrokeType(2));
  for(int i=0;i<4;++i){
   auto pt=points[i];
   g.setColour(handle==4+i?Colours::white:gold);
   g.fillEllipse(pt.x-5,pt.y-5,10,10);
   g.drawText(String::charToString("ADSR"[i]),int(pt.x)-9,694,18,16,Justification::centred);
  }
  g.setColour(mint);
  const float level=63*m.volts[1].load()/5;
  g.fillRect(646.f,688-level,3.f,level);
  // Small-signal response of the four cascaded one-poles with feedback.
  double sr=m.sampleHz.load(),cut=m.cutoff.load();
  if(cut<=0)cut=value(0);
  double k=1-std::exp(-6.283185307*std::min(cut,sr*.38)/sr);
  Path response;
  const double feedback=value(13)-3.75f*value(1);
  for(int i=0;i<=200;++i){
   double hz=20*std::pow(1000.,i/200.);
   auto z=std::polar(1.,-6.283185307*hz/sr);
   auto h=k/(1.-(1.-k)*z);h=h*h*h*h;
   auto full=h/(1.-feedback*z*h);
   float y=635-1.6f*jlimit(-36.f,8.f,float(20*std::log10(std::max(1.e-6,std::abs(full)))));
   if(i)response.lineTo(675+i,y);else response.startNewSubPath(675,y);
  }
  g.setColour(colors[2]);g.strokePath(response,PathStrokeType(2));
  g.drawText(String(roundToInt(cut))+" Hz",681,691,185,20,Justification::centred);
  const float v[]{.5f+.25f*m.bend.load(),m.modulation.load(),m.pressure.load()};
  for(int i=0;i<3;i++){
   int y=621+28*i;
   g.setColour(colors[i]);g.drawText(i==0?"Bend":i==1?"Mod":"Press",901,y,47,18,Justification::centredLeft);
   g.fillRect(947.f,float(y+6),54*v[i],5.f);
  }
 }
 Rack(Session& s,int n,Component& parent):session(s),owner(&parent),row(n),id(s.at(n).soundId){
  setSize(1040,730);
  addAndMakeVisible(program);program.setBounds(225,26,205,32);program.setTitle("Monument patches");
  program.addItem("Initial patch",1);
  for(int i=0;i<int(std::size(modular::programs));++i)program.addItem(modular::programs[i].name,2+i);
  program.setTextWhenNothingSelected("Custom patch");
  bindLibrary();
  addAndMakeVisible(engine);engine.setBounds(435,26,123,32);engine.setTitle("Voice engine");
  for(int i=0;i<4;i++)engine.addItem(modular::engines[i],i+1);
  engine.onChange=[this]{if(engine.getSelectedId())set(29,float(engine.getSelectedItemIndex()));};
  engine.setTooltip("Analog uses VCO A directly. FM adds a second harmonic modulator. Wavetable scans with the LFO. Hybrid blends both.");
  const char* help[]{"Choose the base waveform.","Blend in the second saw oscillator.","Detune B for beating.","Transpose oscillator B.",
   "Set the filter brightness.","Emphasise harmonics near cutoff.","Feed output back into the filter.","Push the ladder into saturation.",
   "Time to reach peak level.","Time to fall toward sustain.","Level held while a key is down.","Fade time after key release.",
   "Speed of the modulation oscillator.","Tempo of the clock and trigger.","Pitch scaling in volts per octave.","MIDI controller assigned to cutoff.",
   "Amount and polarity of route 1.","Amount and polarity of route 2.","Amount and polarity of route 3.","Set the final synth level."};
  for(int i=0;i<20;i++){
   auto& knob=knobs[i];int k=order[i];auto p=modular::params[k];
   knob.setLookAndFeel(&metal);knob.setSliderStyle(Slider::RotaryHorizontalVerticalDrag);knob.setTextBoxStyle(Slider::NoTextBox,false,0,0);
   knob.setTooltip(String(help[i])+" Double-click to return to the white dot.");
   knob.setRange(p.lo,p.hi,p.step);if(p.hi>=2000)knob.setSkewFactor(.35);
   knob.setDoubleClickReturnValue(true,p.initial);knob.setTitle(p.label);knob.setScrollWheelEnabled(false);
   knob.setColour(Slider::rotarySliderFillColourId,i>=16&&i<19?colors[i-16]:colors[0]);
   knob.setBounds(40+(i/4)*198+(i%2)*92,118+(i%4/2)*117,74,74);
   knob.onDragStart=[this,k]{if(instrument())session.holdControl(row,id,index(k));};
   knob.onValueChange=[this,k,i]{set(k,float(knobs[i].getValue()),!knobs[i].isMouseButtonDown());};
   knob.onDragEnd=[this]{if(instrument())session.controlDone();};
   addAndMakeVisible(knob);
  }
  timerCallback();startTimerHz(30);
 }
 ~Rack()override{stopTimer();for(auto& k:knobs)k.setLookAndFeel(nullptr);}
 void timerCallback()override{
  if(!instrument()){if(auto* w=findParentComponentOfClass<DocumentWindow>())w->closeButtonPressed();return;}
  engine.setSelectedId(1+roundToInt(value(29)),dontSendNotification);
  modular::Patch current{};
  for(int k=0;k<int(current.size());++k)current[k]=value(k);
  int match=0;
  for(int i=0;i<=int(std::size(modular::programs));++i){
   auto p=i==0?modular::defaults():modular::programs[i-1].patch();
   bool same=true;
   for(int k=0;k<int(p.size());++k)if(k!=17&&std::abs(current[k]-p[k])>.0001f)same=false;
   if(same){match=i+1;break;}
  }
  program.setSelectedId(match,dontSendNotification);
  for(int i=0;i<20;i++)if(!knobs[i].isMouseButtonDown())knobs[i].setValue(value(order[i]),dontSendNotification);
  repaint();
 }
 Point<float> port(int i)const{return {float(i<5?80+88*i:641+93*(i-5)),430};}
 int hit(Point<float> p){for(int i=0;i<9;i++)if(port(i).getDistanceFrom(p)<22)return i;return -1;}
 void connect(int a,int b){if(a>b)std::swap(a,b);if(a<0||a>=5||b<5||b>8)return;
  int k=routes[slot];set(k+1,float(b-5));set(k,float(a+1));if(value(26+slot)<.5f)set(26+slot,1);hidden=false;drag=-1;}
 void mouseMove(const MouseEvent& e)override{hover=hit(e.position);tip=e.position;}
 void mouseExit(const MouseEvent&)override{hover=-1;}
 void mouseDown(const MouseEvent& e)override{
  auto points=nodes();
  for(int i=0;i<4;++i)if(e.position.getDistanceFrom(points[i])<11){
   drag=-1;handle=4+i;session.holdControl(row,id,index(handle));return;
  }
  tip=e.position;int h=hit(tip);
  if(h>=0){if(drag>=0&&((drag<5)!=(h<5)))connect(drag,h);else drag=h;return;}
  drag=-1;
  if(e.x>=465&&e.x<=585&&e.y>=407&&e.y<454)set(26+slot,value(26+slot)>.5f?0:1);
  if(e.y>=515&&e.y<563&&e.x>=46&&e.x<286)slot=(e.x-46)/80;
  if(e.y>=515&&e.y<563&&e.x>=293&&e.x<398)set(routes[slot],0);
  if(e.y>=515&&e.y<563&&e.x>=408&&e.x<540)hidden=!hidden;
 }
 void mouseDrag(const MouseEvent& e)override{if(handle>=0){adjust(e.position);return;}tip=e.position;hover=hit(tip);}
 void mouseUp(const MouseEvent& e)override{if(handle>=0){handle=-1;session.controlDone();return;}if(drag>=0&&e.mouseWasDraggedSinceMouseDown()){connect(drag,hit(e.position));drag=-1;}}
 void paint(Graphics& g)override{
  auto ink=Colour(0xffeee6d7),grey=Colour(0xffaab3b9);
  auto label=[&](String t,int x,int y,int w,int sz,Colour c){g.setColour(c);g.setFont(FontOptions(float(sz),Font::bold));g.drawText(t,x,y,w,23,Justification::centred);};
  g.fillAll(Colour(0xff704127));
  for(int i=0;i<1040;i++){g.setColour(Colours::black.withAlpha(float(.12+.09*sin(i*.63)+.025*sin(i*4.3))));g.drawVerticalLine(i,0,730);}
  g.setColour(Colour(0xff14181c));g.fillRect(20,9,1000,712);
  label("MONUMENT   /   55",24,29,196,19,ink);
  if(auto* m=instrument())displays(g,*m);
  const Colour panels[]{Colour(0xff594737),Colour(0xff374667),Colour(0xff245953),Colour(0xff554364)};
  const auto finish=panels[jlimit(0,3,roundToInt(value(29)))];
  StringArray titles{"01   OSCILLATORS","02   LADDER","03   ENVELOPE","04   CONTROL","05   DEPTH  /  OUT"};
  for(int i=0;i<5;i++){
   int x=26+i*198;
   g.setGradientFill(ColourGradient(finish,x,77,Colour(0xff24282c),x+120,360,false));g.fillRect(x,76,196,286);
   label(titles[i],x,82,196,14,ink);
   for(int dx:{8,181}){g.setColour(grey);g.fillEllipse(float(x+dx),85,7,7);g.setColour(Colours::black);g.drawLine(x+dx+1,90,x+dx+6,87);}
  }
  for(int i=0;i<20;i++){
   int k=order[i];auto p=modular::params[k];auto r=knobs[i].getBounds();int x=r.getCentreX()-45;
   float v=value(k);String t(v,p.step?0:2);
   if(k==18)t=StringArray{"Saw","Pulse","Sine"}[roundToInt(v)];
   if(k==17&&v<0)t="Off";
   label(i>=16&&i<=18?"Depth "+String(i-15):String(p.label),x,r.getY()-18,90,13,ink);
   label(t,x,r.getBottom()-1,90,13,i>=16&&i<19?colors[i-16]:grey);
  }
  g.setColour(Colour(0xff081512));g.fillRect(564,16,432,53);
  g.setColour(Colour(0xff1b3834));for(int i=570;i<990;i+=24)g.drawVerticalLine(i,16,69);g.drawHorizontalLine(42,564,996);
  if(auto* m=instrument()){
   unsigned n=m->cursor.load();Path scope;
   for(unsigned i=0;i<432;i++){float y=42-27*m->trace[(n+80+i)%512].load();if(i)scope.lineTo(564+i,y);else scope.startNewSubPath(564,y);}
   Graphics::ScopedSaveState clip(g);
   g.reduceClipRegion(564,16,432,53);
   g.setColour(colors[1].withAlpha(.15f));g.strokePath(scope,PathStrokeType(5.f));
   g.setColour(colors[1]);g.strokePath(scope,PathStrokeType(1.6f));
  }
  StringArray names{"ENV","LFO","CLOCK","TRIG","FILTER","CUTOFF","PITCH","LEVEL","MIX"};
  auto* synth=instrument();
  for(int i=0;i<9;i++){
   auto pt=port(i);label(names[i],int(pt.x)-40,381,80,13,i<5?colors[1]:ink);
   const bool target=drag>=0 && ((drag<5)!=(i<5));
   if(target || i==drag){
    g.setColour(colors[slot].withAlpha(i==hover||i==drag?1.f:.58f));
    g.drawEllipse(pt.x-20,pt.y-20,40,40,i==hover?3.f:1.5f);
   }
   if(i<5 && synth){
    const float volts=synth->volts[i+1].load();
    const auto lamp=volts<0?colors[2]:colors[1];
    const float strength=jlimit(0.f,1.f,std::abs(volts)*.2f);
    const Rectangle<float> lens(pt.x-4,371,8,8);
    g.setColour(lamp.withAlpha(.18f*strength));g.fillEllipse(lens.expanded(3));
    g.setColour(Colour(0xff293437).interpolatedWith(lamp,strength));g.fillEllipse(lens);
   }
   for(int r:{17,14,10}){g.setColour(r==14?(hover==i?colors[0]:grey):Colours::black);g.fillEllipse(pt.x-r,pt.y-r,r*2,r*2);}
  }
  bool enabled=value(26+slot)>.5f;
  label("CV "+String(slot+1)+(enabled?"  ON":"  OFF"),465,381,120,13,enabled?colors[slot]:grey);
  g.setColour(Colours::black);g.fillRoundedRectangle(490,419,64,22,11);
  g.setColour(enabled?colors[slot]:grey);g.fillEllipse(enabled?533.f:493.f,421,18,18);
  auto wire=[&](Point<float> a,Point<float> b,Colour c,float signal=0.f){
   Path line;line.startNewSubPath(a);float sag=60.f+std::abs(b.x-a.x)*.035f;
   line.cubicTo(a.x+24,a.y+sag,b.x-24,b.y+sag,b.x,b.y);
   if(signal>.01f){
    g.setColour(c.withAlpha(.23f*signal));g.strokePath(line,PathStrokeType(15.f));
    c=c.interpolatedWith(Colours::white,.38f*signal);
   }
   for(int w:{10,6,2}){g.setColour(w==10?Colours::black.withAlpha(.6f):w==2?c.brighter(.4f):c);g.strokePath(line,PathStrokeType(float(w)));}
   for(auto p:{a,b}){g.setColour(c);g.fillEllipse(p.x-10,p.y-10,20,20);g.setColour(c.darker());g.fillEllipse(p.x-6,p.y-6,12,12);}
  };
  // Keep the selected lead visible at shared sockets.
  for(int pass=1;pass<=3;++pass){
   const int i=(slot+pass)%3;
   int k=routes[i],a=roundToInt(value(k)),b=roundToInt(value(k+1));
   if(!hidden&&a){
    auto cable=value(26+i)>.5f?colors[i]:grey;
    const float signal=synth&&value(26+i)>.5f?jlimit(0.f,1.f,std::abs(synth->volts[a].load()*.2f)):0.f;
    wire(port(a-1),port(b+5),i==slot?cable:cable.darker(.5f),signal);
   }
   g.setColour(slot==i?colors[i]:Colour(0xff353c42));g.fillRoundedRectangle(46+80*i,521,72,33,5);
   label("CV "+String(i+1),46+80*i,526,72,14,slot==i?Colours::black:colors[i]);
  }
  if(drag>=0)wire(port(drag),tip,colors[slot]);
  g.setColour(Colour(0xff30383f));
  g.fillRoundedRectangle(293,521,105,33,5);
  g.fillRoundedRectangle(408,521,132,33,5);
  g.setColour(Colour(0xff071011));g.fillRoundedRectangle(555,519,425,37,5);
  label("Unplug",293,526,105,15,ink);label(hidden?"Show cables":"Hide cables",408,526,132,15,ink);
  int a=roundToInt(value(routes[slot])),b=roundToInt(value(routes[slot]+1));
  String status=a?names[a-1]+"   >   "+names[b+5]:"Unpatched";
  if(auto* m=instrument();m&&hover>=0&&hover<5)status=names[hover]+"   "+String(m->volts[hover+1].load(),2)+" V";
  if(drag>=0){
   const bool ready=hover>=0 && ((drag<5)!=(hover<5));
   status=ready ? names[jmin(drag,hover)]+"   >   "+names[jmax(drag,hover)]
                : names[drag]+(drag<5?"   /   Choose a destination":"   /   Choose a source");
  }else if(a && hover<0){
   const float depth=value(routes[slot]+2);
   status+=enabled?"    /    Depth "+String(depth>0?"+":"")+String(depth,2):String("    /    Bypassed");
  }
  label(status,555,526,425,16,colors[slot]);
  label("Choose CV 1-3, then click two jacks or drag.    /    Green +V, violet -V    /    Double-click a knob to reset.",30,560,980,13,grey);
 }
};
struct Frame:Component{
 Viewport view;Rack rack;TextButton minus{"-"},plus{"+"},fit{"Fit"};
 Frame(Session& s,int n,Component& c):rack(s,n,c){
  view.setViewedComponent(&rack,false);addAndMakeVisible(view);
  for(auto* b:{&minus,&plus,&fit})addAndMakeVisible(b);
  minus.onClick=[this]{zoom(rack.getTransform().mat00*.85f);};
  plus.onClick=[this]{zoom(rack.getTransform().mat00*1.18f);};
  fit.onClick=[this]{zoom(std::min(getWidth()/1040.f,(getHeight()-34)/730.f));};
  setSize(1040,764);
 }
 ~Frame()override{view.setViewedComponent(nullptr,false);}
 void zoom(float x){rack.setTransform(AffineTransform::scale(jlimit(.35f,2.f,x)));}
 void resized()override{view.setBounds(0,34,getWidth(),getHeight()-34);minus.setBounds(10,3,40,27);plus.setBounds(54,3,40,27);fit.setBounds(98,3,60,27);fit.onClick();}
};
struct Window:DocumentWindow{
 Window(Session& s,int n,Component& c):DocumentWindow("Music Lab Modular - Monument 55",Colour(0xff191c20),DocumentWindow::allButtons){
  setUsingNativeTitleBar(true);setResizable(true,false);setContentOwned(new Frame(s,n,c),true);
  setResizeLimits(430,310,2100,1300);
  auto area=Desktop::getInstance().getDisplays().getPrimaryDisplay()->userArea;
  centreWithSize(std::min(1040,area.getWidth()-40),std::min(764,area.getHeight()-80));
  setVisible(true);
 }
 bool closing=false;
 void closeButtonPressed()override{
  if(closing)return;
  closing=true;setVisible(false);
  MessageManager::callAsync([safe=Component::SafePointer<Window>(this)]{delete safe.getComponent();});
 }
};
inline void open(Session& s,int n,Component& c){
 for(int i=0;i<TopLevelWindow::getNumTopLevelWindows();i++)
  if(auto* win=dynamic_cast<Window*>(TopLevelWindow::getTopLevelWindow(i));win&&!win->closing){
   auto& rack=static_cast<Frame*>(win->getContentComponent())->rack;
   if(rack.row==n&&rack.instrument()){win->setMinimised(false);win->toFront(true);return;}
  }
 new Window(s,n,c);
}
}
