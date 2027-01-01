// clang++ -std=c++17 tests/engineer.cpp -o /tmp/engineer && /tmp/engineer
#include "../src/EngineerRegistry.h"
#include <cassert>
#include <iostream>
using namespace studioEngineer;

int main()
{
    int writes=0;
    double applied=0;
    Parameter p{"track/a","mix","volume","Vocal","gain",.7,0,1.2};
    Registry live{{p,[&](double v){ ++writes; applied=v; }}};
    assert(apply(live,p,.7)==Result::unchanged);
    for (double v : {-1.,1.3,double(NAN),double(INFINITY)})
        assert(apply(live,p,v)==Result::invalid);
    auto other=p;
    other.track="track/b";
    assert(apply(live,other,1)==Result::missing);
    live[0].info.value=.8;
    assert(apply(live,p,1)==Result::stale);
    live[0].info=p;
    live[0].info.locked=true;
    assert(apply(live,p,1)==Result::locked);
    live[0].info=p;
    live.push_back(live.front());
    assert(apply(live,p,1)==Result::ambiguous);
    live[1].info=other;
    assert(writes==0);
    assert(apply(live,p,1.2)==Result::applied && applied==1.2 && writes==1);
    p.unit="index";
    live[0].info=p;
    assert(apply(live,p,.5)==Result::invalid && writes==1);
    std::cout<<"Engineer registry passed\n";
}
