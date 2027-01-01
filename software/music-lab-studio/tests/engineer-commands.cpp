#include "../src/EngineerCommands.h"
#include <cassert>
#include <iostream>
using namespace studioEngineer;
int main(){
    std::vector<Target> tracks{{"a","Lead"},{"b","Lead Vocal"},{"master","Master"}};
    std::vector<Parameter> params{
        {"b","mix","volume","Lead Vocal / Volume","gain",.5,0,1.2},
        {"a","mix","pan","Lead / Pan","pan",0,-1,1},
        {"a","strip","lo","Lead / Bass","dB",0,-15,15},
        {"a","mix","sendA","Lead / A","gain",0,0,1}
    };
    Conversation c;
    int writes=0;
    auto run=[&](std::string text){
        auto r=parse(text,tracks,"a");
        if(text=="undo"||text=="half")r={"b","follow",text,{}};
        auto snapshot=params;
        return c.run(r,snapshot,[&](const Parameter& p,double v){
            for(auto& live:params)if(live.sameTarget(p)){
                live.value=v;++writes;return Result::applied;
            }
            return Result::missing;
        });
    };
    run(" LEAD  Vocal up  2 dB ");
    assert(std::abs(params[0].value-.5*std::pow(10.,.1))<1e-9);
    run("half");
    assert(std::abs(params[0].value-.5*std::pow(10.,.05))<1e-9);
    run("undo");assert(params[0].value==.5);
    run("pan left 20%");assert(params[1].value==-.2);
    run("warmer");assert(params[2].value==1);
    run("send A to -20 dB");assert(std::abs(params[3].value-.1)<1e-9);
    params[3].value=.2;
    run("undo");run("lock");run("pan right 20");run("unlock");
    run("pan right 200");run("lead vocal up 80 db");run("up -3");run("bass down 2 and pan left");
    tracks.push_back({"c","Lead Vocal"});
    run("Lead Vocal up 1");
    params[1].locked=true;run("pan center");
    assert(writes==6);
    std::cout<<"Engineer command checks passed\n";
}
