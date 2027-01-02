#pragma once
#include "SampleInstrument.h"
#include "ModularCore.h"
#include "LivePreset.h"
class Monument final: public te::Plugin {
 struct Control{juce::CachedValue<float> value;te::AutomatableParameter::Ptr param;};
 std::array<Control,modular::Patch{}.size()> controls;
 modular::Engine synth;
 int mapped=-1;
public:
 std::shared_ptr<LivePreset<modular::Patch>> comparison=std::make_shared<LivePreset<modular::Patch>>();
 std::atomic<float> raw[512]{}, cutoff{0}, bend{0}, modulation{0}, pressure{0}, sampleHz{44100};
 std::atomic<float> trace[512]{}, volts[6]{};
 std::atomic<unsigned> cursor{0};
 static constexpr const char* xmlTypeName="musicLabMonument";
 static const char* getPluginName(){return "Monument 55";}
 explicit Monument(te::PluginCreationInfo info):Plugin(info){
  for(size_t i=0;i<controls.size();++i){
   auto& c=controls[i];auto s=modular::params[i];
   c.value.referTo(state,s.id,nullptr,s.initial);
   c.param=addParam(s.id,s.label,{s.lo,s.hi,s.step,s.hi>=2000?.35f:1.f},[i,s](float x)->juce::String{
    if(i==8||i==20||i==23)return juce::StringArray{"Off","Envelope","LFO","Clock","Trigger","Filter"}[juce::roundToInt(x)];
    if(i==9||i==21||i==24)return juce::StringArray{"Cutoff","Pitch","Level","Mix"}[juce::roundToInt(x)];
    if(i==29)return modular::engines[juce::jlimit(0,3,juce::roundToInt(x))];
    if(i==18)return juce::StringArray{"Saw","Pulse","Sine"}[juce::roundToInt(x)];
    if(i==17&&x<0)return "Off";
    return juce::String(x,s.step?0:2);
   },[](const juce::String& t){return t.getFloatValue();});
   c.param->attachToCurrentValue(c.value);
  }
 }
 ~Monument()override{notifyListenersOfDeletion();for(auto& c:controls)c.param->detachFromCurrentValue();}
 juce::String getName()const override{return getPluginName();}
 juce::String getPluginType()override{return xmlTypeName;}
 juce::String getSelectableDescription()override{return getPluginName();}
 bool isSynth()override{return true;}
 bool takesMidiInput()override{return true;}
 bool takesAudioInput()override{return true;}
 bool producesAudioWhenNoAudioInput()override{return true;}
 double getTailLength()const override{return 6;}
 int getNumOutputChannelsGivenInputs(int)override{return 2;}
 void initialise(const te::PluginInitialisationInfo&)override{synth={};}
 void deinitialise()override{synth={};}
 void applyToBuffer(const te::PluginRenderContext& fc)override{
  if(!fc.destBuffer)return;
  modular::Patch p{};
  for(size_t i=0;i<p.size();++i){auto s=modular::params[i];auto x=controls[i].param->getCurrentValue();p[i]=std::isfinite(x)?std::clamp(x,s.lo,s.hi):s.initial;}
  if(!fc.isRendering && !edit.isRendering())comparison->read(p);
  if(mapped!=int(p[17])){mapped=int(p[17]);synth.cc=-1;}
  int pos=0;
  auto render=[&](int end){while(pos<end){
   float x=float(synth.tick(p,sampleRate));
   unsigned n=cursor.load(std::memory_order_relaxed);
   raw[n%512].store(float(synth.oscillator),std::memory_order_relaxed);
   trace[n%512].store(x,std::memory_order_relaxed);
   cursor.store(n+1,std::memory_order_release);
   if((n&255)==0){
    cutoff=float(synth.cutoffHz);sampleHz=float(sampleRate);
    bend=float(synth.bend);modulation=float(synth.wheel);
    double env=0,filter=0;
    for(auto& v:synth.voices)if(v.key>=0){env=std::max(env,v.env);filter+=v.z[3];}
    volts[1]=float(5*env);volts[2]=float(5*std::sin(synth.phase*6.283185307));
    volts[3]=synth.clock<.5?5.f:0.f;volts[4]=synth.clock<256*p[16]/(60*sampleRate)?5.f:0.f;
    volts[5]=float(5*std::clamp(filter,-1.,1.));
   }
   for(int ch=0;ch<fc.destBuffer->getNumChannels();++ch)fc.destBuffer->setSample(ch,fc.bufferStartSample+pos,x);
   ++pos;
  }};
  if(auto* midi=fc.bufferForMidiMessages){
   if(midi->isAllNotesOff){synth={};pressure=0;}
   for(auto& m:*midi){
    render(juce::jlimit(pos,fc.bufferNumSamples,juce::roundToInt(m.getTimeStamp()*sampleRate)));
    if(m.isNoteOn())synth.on(m.getNoteNumber(),m.getFloatVelocity());
    else if(m.isNoteOff())synth.off(m.getNoteNumber());
    else if(m.isAllNotesOff()||m.isAllSoundOff()){synth={};pressure=0;}
    else if(m.isChannelPressure())pressure=m.getChannelPressureValue()/127.f;
    else if(m.isPitchWheel())synth.bend=(m.getPitchWheelValue()-8192)/4096.;
    else if(m.isController()){
     int n=m.getControllerNumber();double x=m.getControllerValue()/127.;
     if(n==64)synth.sustain(x>=.5);
     if(n==1)synth.wheel=x;
     if(n==7)synth.volume=x;
     if(n==11)synth.expression=x;
     if(n==mapped)synth.cc=x;
    }
   }
  }
  render(fc.bufferNumSamples);
 }
};
