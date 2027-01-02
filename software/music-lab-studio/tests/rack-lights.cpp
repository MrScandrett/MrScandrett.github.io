#include "../src/MeterMotion.h"
#include <cassert>

int main()
{
    for (int fps : {15,30,60,120})
    {
        const double dt=1./fps;
        deskMeter::Lamp lamp;
        deskMeter::Peak meter;
        deskMeter::Needle needle;
        lamp.update(-6,-18,true,dt);
        assert(lamp.warning()==1);
        lamp.update(0,-18,true,dt);
        assert(lamp.warning()==2);
        meter.read(0,dt);
        for (int i=0;i<fps;++i)
        {
            lamp.update(-20,-18,true,dt);
            meter.read(-100,dt);
            needle.step(-18,dt);
            if (i<fps/2) assert(lamp.warning()==2 && meter.marker==0);
        }
        assert(lamp.warning()==0 && std::abs(lamp.warmth-2.f/3)<.001);
        assert(std::abs(meter.bar+30)<.001 && std::abs(meter.marker+.9)<.001);
        assert(std::abs(needle.step(-18,dt)+18)<.001);
        lamp.update(-100,-100,true,.1);
        assert(lamp.warmth>.5 && lamp.warmth<.6);
        lamp.update(0,0,false,dt);
        assert(lamp.warning()==0 && lamp.warmth==0);
    }
}
