#include "../src/MonumentPrograms.h"
#include <cassert>
#include <cstdio>

int main(){
 for(double rate:{44100.,48000.,96000.}){
  for(auto& program:modular::programs){
   auto p=program.patch();
   for(size_t k=0;k<p.size();++k){
    assert(p[k]>=modular::params[k].lo && p[k]<=modular::params[k].hi);
    if(modular::params[k].step==1)assert(std::round(p[k])==p[k]);
   }
   modular::Engine engine;
   engine.on(60,.8);
   double peak=0;
   for(int i=0;i<int(rate);++i){
    const double x=engine.tick(p,rate);
    assert(std::isfinite(x)&&std::abs(x)<=.89);
    peak=std::max(peak,std::abs(x));
   }
   assert(peak>.001);
   engine.off(60);
   for(int i=0;i<int(rate*5);++i)engine.tick(p,rate);
   assert(engine.tick(p,rate)==0.);
  }
  std::printf("10 patches passed at %.0f Hz\n",rate);
 }
}
