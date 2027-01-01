#pragma once
#include "Common.h"
// Single writer. The UI only reads the latest complete window.
struct SpectrumFeed {
    static constexpr int N=16384, capacity=2*N;
    std::atomic<float> data[2][capacity]{};
    std::atomic<bool> active{false};
    std::atomic<unsigned long long> end{0};
    std::atomic<int> hz{48000};
    void write(const juce::AudioBuffer<float>& b,int start,int n,double rate){
        if(!active.load(std::memory_order_relaxed) || !b.getNumChannels())return;
        auto k=end.load(std::memory_order_relaxed);
        for(int c=0;c<2;++c){
            auto* p=b.getReadPointer(std::min(c,b.getNumChannels()-1));
            for(int i=0;i<n;++i)data[c][(k+i)%capacity].store(p?p[start+i]:0.f,std::memory_order_relaxed);
        }
        hz=juce::roundToInt(rate);
        end.store(k+n);
    }
};
