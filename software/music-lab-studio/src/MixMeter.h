#pragma once
#include <algorithm>
#include <cmath>
#include <vector>
#include "TruePeak.h"

// Streaming stereo K weighting, 400 ms windows with a 100 ms hop.
class MixMeter
{
    struct Filter
    {
        double b0,b1,b2,a1,a2,z1=0,z2=0;
        double run(double x)
        {
            const double y=x*b0+z1;
            z1=x*b1-y*a1+z2; z2=x*b2-y*a2;
            return y;
        }
    };
    Filter shelf[2]{}, high[2]{};
    TruePeak detector;
    double reconstructed=0;
    double peak=0, sum=0;
    std::vector<double> ring, blocks;
    size_t n=0;
public:
    explicit MixMeter(double rate,bool offline=true): ring(offline?4*std::max(1,(int)std::round(rate*0.1)):0)
    {
        double k=std::tan(3.141592653589793*1681.974450955533/rate), q=0.7071752369554196;
        const double h=std::pow(10.,3.999843853973347/20), b=std::pow(h,0.4996667741545416);
        double d=1+k/q+k*k;
        shelf[0]=shelf[1]={(h+b*k/q+k*k)/d,2*(k*k-h)/d,(h-b*k/q+k*k)/d,2*(k*k-1)/d,(1-k/q+k*k)/d};
        k=std::tan(3.141592653589793*38.13547087602444/rate); q=0.5003270373238773; d=1+k/q+k*k;
        high[0]=high[1]={1,-2,1,2*(k*k-1)/d,(1-k/q+k*k)/d};
    }
    double push(double left,double right)
    {
        peak=std::max({peak,std::abs(left),std::abs(right)});
        double l=high[0].run(shelf[0].run(left)),r=high[1].run(shelf[1].run(right));
        if(ring.empty())return l*l+r*r;
        reconstructed=std::max(reconstructed,detector.push(left,right));
        auto& old=ring[n%ring.size()];
        sum-=old; old=l*l+r*r; sum+=old;
        if(++n>=ring.size() && n%(ring.size()/4)==0) blocks.push_back(sum/ring.size());
        return old;
    }
    double peakDb() const {return peak>0?20*std::log10(peak):-INFINITY;}
    double truePeakDb() const {
        const double v=std::max(reconstructed,detector.tail());
        return v>0?20*std::log10(v):-INFINITY;
    }
    double integrated() const
    {
        auto mean=[&](double gate){
            double total=0;size_t count=0;
            for(double e:blocks)if(e>=gate){total+=e;++count;}
            return count?total/count:0.;
        };
        const double absolute=std::pow(10.,(-70+0.691)/10);
        const double power=mean(std::max(absolute,mean(absolute)/10));
        return power>0?-0.691+10*std::log10(power):-INFINITY;
    }
};
