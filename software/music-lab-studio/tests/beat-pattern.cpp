#include "../src/BeatPattern.h"
#include <cassert>
int main(){
 using namespace studioBeat;
 assert(Pattern{}.events().empty());
 for(int n=1;n<=3;n++){
  auto p=Pattern::preset(n);auto events=p.events();
  assert(events.size()==(n==1?12:n==2?14:22));
  double last=-1;
  for(auto e:events){assert(e.start>=last && e.start+e.duration<=4 && e.velocity>0 && e.velocity<=1);last=e.start;}
 }
 Pattern p;p.swing=100;p.cells[0][1]={127,100,0};
 auto e=p.events().front();assert(std::abs(e.start-1.0/3)<1e-8 && e.velocity==1 && e.duration==0.25);
 p.rotate(0,false);assert(p.events().front().start==0);
 p.rotate(0,false);assert(p.cells[0][15].velocity==127);
 p.rotate(0,true);assert(p.cells[0][0].velocity==127);
 for(int i=0;i<16;i++)for(int s:{0,50,100})for(int offset:{-25,0,25}){
  auto t=Pattern::position(i,s,offset);assert(t>=0 && t<4);
 }
}
