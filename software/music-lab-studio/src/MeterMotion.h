#pragma once
#include <algorithm>
#include <cmath>

namespace deskMeter
{
// Times are seconds. Keep instantaneous peaks separate from the visible release
// so that resetting a clip latch never re-triggers it from the falling bar.
struct Peak
{
    float bar=-100, marker=-100, high=-100;
    double remaining=0;
    void read(float db,double dt)
    {
        if (!std::isfinite(db)) db=-100;
        db=std::max(-100.f,db);
        high=std::max(db,high);
        bar=std::max(db,bar-float(30*dt));
        if (db>=marker) { marker=db; remaining=.95; }
        else
        {
            const double fall=std::max(0.,dt-remaining);
            remaining=std::max(0.,remaining-dt);
            marker=std::max(bar,marker-float(18*fall));
        }
    }
    void clear() { high=marker=bar=-100; remaining=0; }
    bool clipped() const { return high>=0; }
};

// Critically damped movement in linear amplitude. The probe already rectifies
// and averages the samples. The movement adds inertia only to the drawing.
struct Needle
{
    double value=0, velocity=0;
    float step(float db,double seconds)
    {
        const double goal=std::isfinite(db) && db>-99 ? std::pow(10.,std::min(6.f,db)/20.) : 0;
        const double t=std::clamp(seconds,0.,.25), w=58., decay=std::exp(-w*t);
        const double delta=value-goal, rate=velocity+w*delta;
        value=goal+(delta+rate*t)*decay;
        velocity=(velocity-rate*w*t)*decay;
        return value>1.e-5 ? float(20.*std::log10(value)) : -100.f;
    }
};
}
