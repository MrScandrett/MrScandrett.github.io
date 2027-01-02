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

// Display only. A short warning hold catches transients without making
// the VU needle chase peaks. The heater follows slower programme energy.
struct Lamp
{
    double red=0, amber=0;
    float warmth=0;
    int warning() const { return red>0 ? 2 : amber>0 ? 1 : 0; }
    void update(float peak, float vu, bool powered, double dt)
    {
        if (!powered) { *this={}; return; }
        dt=std::max(0.,dt);
        red=peak>=0 ? .85 : std::max(0.,red-dt);
        amber=peak>=-6 ? .38 : std::max(0.,amber-dt);
        const float target=std::isfinite(vu) ? std::clamp((vu+42.f)/36.f,0.f,1.f) : 0.f;
        warmth+=float(-std::expm1(-dt/(target>warmth?.095:.55)))*(target-warmth);
    }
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
