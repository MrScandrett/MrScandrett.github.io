#pragma once
#include <algorithm>
#include <cmath>
#include <array>
#include <cstdint>

namespace modular {
struct Param { const char *id,*label; float lo,hi,step,initial; };
inline constexpr Param params[]={
 {"cut","Cutoff Hz",35,16000,1,1250},{"q","Resonance",0,1,0,.31f},{"mix","VCO B mix",0,1,0,.39f},{"fine","B cents",-50,50,1,7},
 {"atk","Attack ms",1,2000,1,6},{"dec","Decay ms",5,3000,1,280},{"sus","Sustain",0,1,0,.55f},{"rel","Release ms",5,3000,1,350},
 {"source","CV source",0,5,1,1},{"dest","CV target",0,3,1,0},{"depth","CV amount",-1,1,0,.45f},{"rate","LFO Hz",.1f,30,0,4},
 {"bOct","B octave",-2,2,1,-1},{"fb","Feedback",0,.85f,0,0},{"gain","Output",0,1,0,.6f},{"scale","V/oct",.5f,2,0,1},
 {"bpm","Clock bpm",30,240,1,120},{"learn","Cutoff CC",-1,127,1,-1},{"shape","VCO A",0,2,1,0},{"drive","Drive",1,5,0,1.5f},
 {"src2","Source 2",0,5,1,0},{"dst2","Target 2",0,3,1,1},{"amt2","Amount 2",-1,1,0,.01f},
 {"src3","Source 3",0,5,1,0},{"dst3","Target 3",0,3,1,2},{"amt3","Amount 3",-1,1,0,.25f},
 {"cv1on","CV 1 on",0,1,1,1},{"cv2on","CV 2 on",0,1,1,1},{"cv3on","CV 3 on",0,1,1,1},
 {"engine","Voice engine",0,3,1,0}
};
using Patch=std::array<float,sizeof(params)/sizeof(Param)>;
inline Patch defaults(){Patch p{};for(size_t i=0;i<p.size();++i)p[i]=params[i].initial;return p;}
inline double blep(double x,double d){
 if(x<d){x/=d;return 2*x-x*x-1;}
 if(x>1-d){x=(x-1)/d;return x*x+2*x+1;}
 return 0;
}
inline double osc(double& x,double d,int wave){
 x+=d;if(x>=1)x-=1;
 if(wave==2)return std::sin(6.283185307*x);
 if(wave==1)return (x<.5?1.:-1.)+blep(x,d)-blep(x<.5?x+.5:x-.5,d);
 return 2*x-1-blep(x,d);
}
// A periodic table with quadrature-free partials. Fade each harmonic
// before Nyquist and interpolate between adjacent phase samples.
struct WaveBank {
 std::array<std::array<double,513>,4> waves{};
 WaveBank(){
  for(int h=0;h<4;++h)for(int i=0;i<=512;++i)
   waves[h][i]=std::sin(6.283185307179586*(1<<h)*i/512.);
 }
 double read(double phase,double step,double morph)const{
  double pos=phase*512; int i=std::clamp(int(pos),0,511);
  double weights[]{.63,.25*morph,.15*(1-morph),.1*morph};
  double out=0;
  for(int h=0;h<4;++h){
   const auto& w=waves[h];
   out+=weights[h]*std::clamp((.49-step*(1<<h))*12.,0.,1.)*(w[i]+(pos-i)*(w[i+1]-w[i]));
  }
  return out;
 }
};
inline const WaveBank tables;
inline constexpr const char* engines[]{"Analog","FM","Wavetable","Hybrid"};
struct Voice{
 int key=-1; uint64_t age=0; bool gate=false,attack=true;
 double vel=0,a=0,b=0,env=0,z[4]{};
};
struct Engine {
 Voice voices[12]{}; uint64_t age=0;
 double phase=0,clock=0,bend=0,wheel=0,volume=1,expression=1,cc=-1;
 double oscillator=0, cutoffHz=0;
 bool pedal=false,held[128]{};
 void off(int n){held[n]=false;if(!pedal)for(auto& v:voices)if(v.key==n)v.gate=false;}
 void sustain(bool on){pedal=on;if(!on)for(auto& v:voices)if(v.key>=0&&!held[v.key])v.gate=false;}
 void on(int n,double velocity){
  held[n]=true;auto* pick=voices;
  for(auto& v:voices){
   if(v.key==n){pick=&v;break;}
   if(v.key<0 || (pick->key>=0 && (v.gate<pick->gate || (v.gate==pick->gate&&v.age<pick->age))))pick=&v;
  }
  if(pick->key!=n)*pick={};
  pick->key=n;pick->age=++age;pick->vel=velocity;pick->gate=pick->attack=true;
 }
 double tick(const Patch& p,double sr){
  phase+=p[11]/sr;phase-=std::floor(phase);
  clock+=p[16]/(60*sr);bool trigger=clock>=1;if(trigger)clock-=1;
  double lfo=std::sin(6.283185307*phase),sum=0;
  oscillator=0;cutoffHz=0;
  for(auto& v:voices){
   if(v.key<0)continue;
   if(!v.gate){v.env*=std::exp(-6908/(sr*p[7]));if(v.env<.00001){v={};continue;}}
   else if(v.attack){v.env+=1000/(sr*p[4]);if(v.env>=1){v.env=1;v.attack=false;}}
   else v.env+=(p[6]-v.env)*(1-std::exp(-4605/(sr*p[5])));
   double bus[]={0,v.env,lfo,clock<.5?1.:0.,trigger?1.:0.,v.z[3]};
   double cv[4]{};
   for(int i:{8,20,23})if(p[i==8?26:i==20?27:28]>.5f)cv[int(p[i+1])]+=bus[int(p[i])]*p[i+2];
   for(auto& x:cv)x=std::clamp(x,-1.,1.);
   double pitchCV=(v.key-69+bend)/12.+wheel*lfo/24+cv[1];
   double f=440*std::exp2(pitchCV/p[15]);
   double a=osc(v.a,std::min(.45,f/sr),int(p[18]));
   double b=osc(v.b,std::min(.45,f/sr*std::exp2(p[12]+p[3]/1200.)),0);
   if(p[29]>=.5f){
    const double d=std::min(.45,f/sr);
    const double morph=.5+.5*lfo;
    const int mode=int(p[29]);
    double colour=0;
    if(mode!=2){
     const double amount=(.25+1.65*v.env)*std::clamp((.14-d)*10.,0.,1.);
     colour=std::sin(6.283185307*v.a+amount*std::sin(12.566370614*v.a));
    }
    if(mode>=2){
     const double table=tables.read(v.a,d,morph);
     colour=mode==2?table:.5*(table+colour);
    }
    a=.22*a+.78*colour;
   }
   double mix=std::clamp(p[2]+cv[3],0.,1.);
   double cutoff=(p[17]>=0&&cc>=0?35*std::exp2(cc*8.8):p[0])*std::exp2(cv[0]*5);
   oscillator+=(a+(b-a)*mix)*v.env*v.vel;
   cutoffHz=std::clamp(cutoff,15.,sr*.38);
   double k=1-std::exp(-6.283185307*std::clamp(cutoff,15.,sr*.38)/sr);
   double y=std::tanh((a+(b-a)*mix)*p[19]+(p[13]-3.75*p[1])*v.z[3]);
   for(auto& z:v.z){z+=k*(y-z);y=z;}
   sum+=y*v.env*v.vel*std::clamp(1+cv[2],0.,2.);
  }
  return .89*std::tanh(sum*p[14]*volume*expression*.55);
 }
};
}
