#pragma once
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
 Rack(Session& s,int n,Component& parent):session(s),owner(&parent),row(n),id(s.at(n).soundId){
  setSize(1040,600);
  for(int i=0;i<20;i++){
   auto& knob=knobs[i];int k=order[i];auto p=modular::params[k];
   knob.setLookAndFeel(&metal);knob.setSliderStyle(Slider::RotaryHorizontalVerticalDrag);knob.setTextBoxStyle(Slider::NoTextBox,false,0,0);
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
  tip=e.position;int h=hit(tip);
  if(h>=0){if(drag>=0&&((drag<5)!=(h<5)))connect(drag,h);else drag=h;return;}
  drag=-1;
  if(e.x>=465&&e.x<=585&&e.y>=407&&e.y<454)set(26+slot,value(26+slot)>.5f?0:1);
  if(e.y>=515&&e.y<563&&e.x>=46&&e.x<286)slot=(e.x-46)/80;
  if(e.y>=515&&e.y<563&&e.x>=293&&e.x<398)set(routes[slot],0);
  if(e.y>=515&&e.y<563&&e.x>=408&&e.x<540)hidden=!hidden;
 }
 void mouseDrag(const MouseEvent& e)override{tip=e.position;hover=hit(tip);}
 void mouseUp(const MouseEvent& e)override{if(drag>=0&&e.mouseWasDraggedSinceMouseDown()){connect(drag,hit(e.position));drag=-1;}}
 void paint(Graphics& g)override{
  auto ink=Colour(0xffeee6d7),grey=Colour(0xffaab3b9);
  auto label=[&](String t,int x,int y,int w,int sz,Colour c){g.setColour(c);g.setFont(FontOptions(float(sz),Font::bold));g.drawText(t,x,y,w,23,Justification::centred);};
  g.fillAll(Colour(0xff704127));
  for(int i=0;i<1040;i++){g.setColour(Colours::black.withAlpha(float(.12+.09*sin(i*.63)+.025*sin(i*4.3))));g.drawVerticalLine(i,0,600);}
  g.setColour(Colour(0xff14181c));g.fillRect(20,9,1000,582);
  label("MONUMENT   /   55",32,29,238,22,ink);
  label("MUSIC LAB     /     MODULAR",280,30,225,14,colors[0]);
  StringArray titles{"01   OSCILLATORS","02   LADDER","03   ENVELOPE","04   CONTROL","05   DEPTH  /  OUT"};
  for(int i=0;i<5;i++){
   int x=26+i*198;
   g.setGradientFill(ColourGradient(Colour(0xff41454a),x,77,Colour(0xff24282c),x+120,360,false));g.fillRect(x,76,196,286);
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
   g.setColour(colors[1]);g.strokePath(scope,PathStrokeType(1.6f));
  }
  StringArray names{"ENV","LFO","CLOCK","TRIG","FILTER","CUTOFF","PITCH","LEVEL","MIX"};
  for(int i=0;i<9;i++){
   auto pt=port(i);label(names[i],int(pt.x)-40,381,80,13,i<5?colors[1]:ink);
   for(int r:{17,14,10}){g.setColour(r==14?(hover==i?colors[0]:grey):Colours::black);g.fillEllipse(pt.x-r,pt.y-r,r*2,r*2);}
  }
  bool enabled=value(26+slot)>.5f;
  label("CV "+String(slot+1)+(enabled?"  ON":"  OFF"),465,381,120,13,enabled?colors[slot]:grey);
  g.setColour(Colours::black);g.fillRoundedRectangle(490,419,64,22,11);
  g.setColour(enabled?colors[slot]:grey);g.fillEllipse(enabled?533.f:493.f,421,18,18);
  auto wire=[&](Point<float> a,Point<float> b,Colour c){
   Path line;line.startNewSubPath(a);float sag=77+3*std::sin(Time::getMillisecondCounterHiRes()*.001);
   line.cubicTo(a.x+24,a.y+sag,b.x-24,b.y+sag,b.x,b.y);
   for(int w:{10,6,2}){g.setColour(w==10?Colours::black.withAlpha(.6f):w==2?c.brighter(.4f):c);g.strokePath(line,PathStrokeType(float(w)));}
   for(auto p:{a,b}){g.setColour(c);g.fillEllipse(p.x-10,p.y-10,20,20);g.setColour(c.darker());g.fillEllipse(p.x-6,p.y-6,12,12);}
  };
  for(int i=0;i<3;i++){
   int k=routes[i],a=roundToInt(value(k)),b=roundToInt(value(k+1));
   if(!hidden&&a)wire(port(a-1),port(b+5),value(26+i)>.5f?colors[i]:grey);
   g.setColour(slot==i?colors[i]:Colour(0xff353c42));g.fillRoundedRectangle(46+80*i,521,72,33,5);
   label("CV "+String(i+1),46+80*i,526,72,14,slot==i?Colours::black:colors[i]);
  }
  if(drag>=0)wire(port(drag),tip,colors[slot]);
  label("Unplug",293,526,105,15,ink);label(hidden?"Show cables":"Hide cables",408,526,132,15,ink);
  int a=roundToInt(value(routes[slot])),b=roundToInt(value(routes[slot]+1));
  String status=a?names[a-1]+"   >   "+names[b+5]:"Unpatched";
  if(auto* m=instrument();m&&hover>=0&&hover<5)status=names[hover]+"   "+String(m->volts[hover+1].load(),2)+" V";
  label(status,555,526,425,16,colors[slot]);
  label("Choose CV 1-3, then drag a source to a destination.    /    Double-click a knob to reset.",30,560,980,13,grey);
 }
};
struct Frame:Component{
 Viewport view;Rack rack;TextButton minus{"-"},plus{"+"},fit{"Fit"};
 Frame(Session& s,int n,Component& c):rack(s,n,c){
  view.setViewedComponent(&rack,false);addAndMakeVisible(view);
  for(auto* b:{&minus,&plus,&fit})addAndMakeVisible(b);
  minus.onClick=[this]{zoom(rack.getTransform().mat00*.85f);};
  plus.onClick=[this]{zoom(rack.getTransform().mat00*1.18f);};
  fit.onClick=[this]{zoom(std::min(getWidth()/1040.f,(getHeight()-34)/600.f));};
  setSize(1040,634);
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
  centreWithSize(std::min(1040,area.getWidth()-40),std::min(634,area.getHeight()-80));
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
