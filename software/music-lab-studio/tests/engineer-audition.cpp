#include "../src/EngineerAudition.h"
#include "../src/EngineerCommands.h"
#include <cassert>
#include <iostream>
int main(){
    for(int rate:{44100,48000,96000}){
        EngineerAudition bus(rate);
        std::vector<float> x(rate*3);
        assert(!bus.select(0));
        for(int side:{0,1}){
            assert(bus.capture(side));
            for(int i=0;i<rate*3;++i)x[i]=(side?.1f:.4f)*std::sin(2*std::acos(-1.)*440*i/rate);
            bus.process(x.data(),nullptr,rate*3);
        }
        assert(bus.ready()&&std::abs(bus.loudness[0]-bus.loudness[1]-12.0412)<.01);
        for(int side:{0,1}){
            assert(bus.select(side));
            std::fill(x.begin(),x.end(),0);
            bus.process(x.data(),nullptr,rate);
            assert(std::abs(*std::max_element(x.begin()+rate/10,x.begin()+rate)-.1)<.0001);
        }
        assert(bus.select(-1));
        std::fill(x.begin(),x.end(),.25f);
        bus.process(x.data(),nullptr,rate);
        assert(x[rate-1]==.25f);
        assert(bus.capture(1));
        std::fill(x.begin(),x.end(),0);
        bus.process(x.data(),nullptr,rate*3);
        assert(!bus.ready());
    }
    using namespace studioEngineer;
    std::vector<Parameter> p{{"a","mix","volume","lead","gain",.5,0,1.2},{"b","mix","pan","keys","pan",0,-1,1}};
    auto write=[&](const Parameter& target,double v){p[target.track=="a"?0:1].value=v;return Result::applied;};
    Conversation c;
    auto run=[&](std::string line,std::string track){auto copy=p;c.run(parse(line,{},track),copy,write);};
    run("up 1","a");run("pan left 20","b");
    c.reject(0,p,write);
    assert(p[0].value==.5&&p[1].value==-.2&&c.changes.size()==1);
    p[1].value=.4;c.reject(0,p,write);assert(p[1].value==.4);
    std::cout<<"A/B and selective undo passed\n";
}
