// Standalone DSP test, independent of the Mac sound bank.
#include "../src/LiveChoir.h"
#include <cassert>
#include <vector>

int main()
{
    for (int rate : {44100,48000})
    {
        LiveChoir choir;
        std::vector<float> left(rate), right(rate);
        const auto amplitude=[&](const auto& channel,double hz) {
            double x=0,y=0;
            for (int i=rate/2;i<rate;++i)
            {
                const double a=6.283185307179586*i*hz/rate;
                x+=channel[i]*std::cos(a);
                y+=channel[i]*std::sin(a);
            }
            return 4*std::hypot(x,y)/rate;
        };
        for (int mode : {2,3,4,1,0})
        {
            for (int i=0;i<rate;++i) left[i]=right[i]=(float)std::sin(6.283185307179586*i*215/rate);
            for (int i=0;i<rate;i+=128)
                choir.render(left.data()+i,right.data()+i,std::min(128,rate-i),rate,mode);
            if (mode<2) assert(amplitude(left, mode==1 ? 220 : 215)>.93);
            else
            {
                assert(amplitude(left,261.63)>.33);
                assert(amplitude(left,mode==3 ? 311.13 : 329.63)>.23);
                assert(amplitude(right,392)>.28);
                if (mode==4) assert(amplitude(right,493.88)>.33);
            }
        }
    }
}
