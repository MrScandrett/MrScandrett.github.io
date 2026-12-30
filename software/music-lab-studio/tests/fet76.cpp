#include "../src/Fet76.h"
#include <cassert>
#include <cstdio>

int main()
{
    for (int rate : {44100,48000,96000})
    {
        Fet76::Settings s;
        s.on=true;
        s.value[0]=s.value[1]=0;
        constexpr double ratios[]{4,8,12,20};
        for (int k=0;k<5;++k)
        {
            s.value[5]=k;
            Fet76 f;
            float a,b;
            for (int i=0;i<rate/10;++i)
            {
                a=1; b=-.25f;
                f.render (&a,&b,1,rate,s);
                assert (std::isfinite (a));
                if (k<4) assert (a==-4*b);
                if (i==int(rate*.0004)-1 && k==0)
                    assert (std::abs (f.reduction/13.5-.632)<.035);
            }
            if (k<4) assert (std::abs (f.reduction-18*(1-1/ratios[k]))<.001);
            else assert (f.reduction>18);
            const auto before=f.reduction;
            for (int i=0;i<int(rate*.182);++i) { a=0; f.render (&a,nullptr,1,rate,s); }
            assert (std::abs (f.reduction/before-.368)<.002);
            a=.3f;
            f.render (&a,nullptr,1,rate,{});
            assert (a==.3f && f.reduction==0);
        }
        Fet76 dry,wet;
        float a=1,b=1;
        s.value[4]=0;
        dry.render (&a,nullptr,1,rate,s);
        s.value[4]=1; s.value[1]=-12;
        wet.render (&b,nullptr,1,rate,s);
        assert (a==1 && b<.3 && dry.reduction==wet.reduction);
        std::printf ("%d Hz passed\n",rate);
    }
}
