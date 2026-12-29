#pragma once
#include <array>
#include <algorithm>
#include <cmath>

// Channel insert for monophonic material. No allocations in the render callback.
struct LiveChoir
{
    std::array<float,16384> ring {};
    std::array<double,4> phase {}, step {};
    unsigned pos=0;
    int timer=0, voices=0, last=0;
    double period=0;
    float blend=0;

    double detect (double rate) const
    {
        const unsigned stride=(unsigned) std::max (1.0,std::round (rate/8000));
        double a=0,b=0;
        for (unsigned lag=6;lag<=rate/(70*stride)+1;++lag)
        {
            double power=0,dot=0;
            for (unsigned i=0;i<144;++i)
            {
                const double x=ring[(pos-i*stride)&16383], y=ring[(pos-(i+lag)*stride)&16383];
                power+=x*x+y*y;
                dot+=x*y;
            }
            const double c=power>0.00028 ? 2*dot/power : 0;
            if (lag>=10 && b>0.76 && b>a && b>=c)
                return stride*(lag-1+0.5*(a-c)/(a-2*b+c));
            a=b; b=c;
        }
        return 0;
    }

    float read (double delay) const
    {
        const auto n=(unsigned) delay;
        const float x=ring[(pos-n)&16383];
        return x+(ring[(pos-n-1)&16383]-x)*(float)(delay-n);
    }

    void render (float* left,float* right,int size,double rate,int mode)
    {
        if (!mode && !last) return;
        if (mode!=last) { timer=0; last=mode; }
        for (int i=0;i<size;++i)
        {
            const float dry=right ? (left[i]+right[i])*0.5f : left[i];
            ring[pos&16383]=dry;
            if (--timer<=0)
            {
                timer=(int)(rate/80);
                const double found=mode ? detect(rate) : 0;
                if (found>0)
                {
                    period=found;
                    voices=mode==1 ? 1 : mode==4 ? 4 : 3;
                    const int notes[]={60,mode==3 ? 63 : 64,67,71};
                    for (int v=0;v<voices;++v)
                    {
                        const double note=mode==1 ? std::round(69+12*std::log2(rate/period/440)) : notes[v];
                        step[v]=1/period-440*std::exp2((note-69)/12)/rate;
                    }
                }
                else voices=0;
            }
            blend+=0.005f*((voices ? 1.0f : 0.0f)-blend);
            float l=0,r=0;
            for (int v=0;v<voices;++v)
            {
                auto& f=phase[v];
                f+=step[v]; f-=std::floor(f);
                const double d=2+f*period;
                const float y=(float)(read(d)*f+read(d+period)*(1-f))/voices;
                const float pan=right && voices>1 ? (float)v/(voices-1)-0.5f : 0;
                l+=y*(1-pan); r+=y*(1+pan);
            }
            if (voices)
            {
                left[i]+=blend*(l-left[i]);
                if (right) right[i]+=blend*(r-right[i]);
            }
            ++pos;
        }
    }
};
