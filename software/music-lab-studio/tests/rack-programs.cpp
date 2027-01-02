// c++ -std=c++20 tests/rack-programs.cpp -o /tmp/rack-programs && /tmp/rack-programs
#include "../src/RackPrograms.h"
#include <array>
#include <cassert>
#include <cstdio>

template<class Unit, size_t N>
void verify (const rackPrograms::Program<Unit> (&bank)[N])
{
    for (const auto& program : bank)
    {
        typename Unit::Settings settings;
        settings.on = true;
        for (int k=0; k<int(std::size(settings.value)); ++k)
        {
            if (program.includes(k)) settings.value[k] = program.settings.value[k];
            assert (settings.value[k] >= Unit::low[k] && settings.value[k] <= Unit::high[k]);
        }
        for (int rate : {44100, 48000, 96000})
        {
            Unit processor {};
            std::array<float,256> left{}, right{};
            double peak = 0;
            for (int block=0; block<100; ++block)
            {
                for (int i=0; i<256; ++i)
                {
                    const double time = (block*256+i)/double(rate);
                    left[i] = float(.2*std::sin(690*time)+.08*std::sin(18850*time));
                    right[i] = block%20==0 && !i ? .5f : -.5f*left[i];
                }
                processor.render (left.data(),right.data(),256,rate,settings);
                for (int i=0; i<256; ++i)
                    for (float x : {left[i],right[i]})
                    {
                        assert(std::isfinite(x));
                        peak = std::max(peak,std::abs(double(x)));
                    }
            }
            assert(peak > .001 && peak < 1);
        }
        std::puts(program.name);
    }
}
int main()
{
    verify(rackPrograms::valves);
    verify(rackPrograms::fet);
    verify(rackPrograms::tape);
}
