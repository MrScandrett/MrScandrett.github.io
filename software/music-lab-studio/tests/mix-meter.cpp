#include "../src/MixMeter.h"
#include <cassert>
int main(){
 for(int rate:{44100,48000,96000}){
  MixMeter m(rate);
  for(int i=0;i<rate;++i)m.push(0,0);
  assert(!std::isfinite(m.integrated()));
  for(int i=0;i<rate*8;++i){double x=0.1*std::sin(2*3.141592653589793*1000*i/rate);m.push(x,x);}
  assert(std::abs(m.peakDb()+20)<0.01);
  assert(std::abs(m.integrated()+20)<0.25);
 }
}
