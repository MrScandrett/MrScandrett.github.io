#include <initializer_list>
#include "../src/TubePre.h"
#include <cassert>
#include <cstdio>
int main()
{
    for (int rate : { 44100, 48000, 96000 })
    {
        TubePre pre;
        TubePre::Settings s;
        float x = .25f;
        pre.render (&x,nullptr,1,rate,s);
        assert (x == .25f);
        s.on = true;
        s.value[4] = 0;
        pre.render (&x,nullptr,1,rate,s);
        assert (x == .25f);
        pre = {};
        s.value[4] = 1;
        s.value[0] = 14;
        double mean=0, fundamental=0, third=0;
        for (int i=0;i<rate;++i)
        {
            double phase = 6.28318530718*500*i/rate;
            float l = float (.3*std::sin(phase)), r = 0;
            pre.render (&l,&r,1,rate,s);
            assert (r == 0 && std::isfinite(l));
            if (i>=rate/2)
            {
                mean += l;
                fundamental += l*std::sin(phase);
                third += l*std::sin(phase*3);
            }
        }
        std::printf ("%d Hz: H3/H1 %.4f, DC %.8f\n",rate,third/fundamental,mean*2/rate);
        assert (std::abs(mean*2/rate)<.0001 && fundamental>0 && third/fundamental>.01);
    }
}
