// c++ -std=c++20 -O2 tests/analog.cpp -o /tmp/test-analog && /tmp/test-analog
#include "../src/TubePre.h"
#include <cassert>
#include <cstdio>
#include <vector>

int main()
{
    for (bool clip : { false, true })
    {
        for (double x : { -30., -1., -.5, 0., .4, 1., 30. })
        {
            AnalogCurve curve;
            const double expected = clip ? std::clamp (x,-1.,1.) : std::tanh (x);
            assert (curve.process (x,0,1,clip) == expected);
            assert (std::abs (curve.process (x+1.e-11,0,1,clip)-expected) < 1.e-9);
            // A symmetric interval crossing both knees integrates to zero.
            curve.process (-x,0,1,clip);
            assert (std::abs (curve.process (x,0,1,clip)) < 1.e-9);
        }
    }
    AnalogCurve up, down;
    assert (std::abs (TubePre::triode (up,.7,.35,1,0) + TubePre::triode (down,-.7,.35,1,0)) > .1);
    for (int rate : {44100, 48000, 96000})
    {
        TubePre::Settings s;
        s.on = true;
        s.value[0] = 24;
        s.value[TubePre::model] = 2;
        s.value[TubePre::sag] = 100;
        s.value[TubePre::recovery] = 100;
        const int frames = rate/5;
        std::vector<float> input (frames), silent (frames);
        for (int i=0;i<frames;++i) input[i] = float (.6*std::sin (i*.13));
        const auto render = [&] (int block, auto settings)
        {
            auto signal = input, right = silent;
            TubePre p;
            for (int i=0;i<frames;i+=block)
                p.render (signal.data()+i, right.data()+i, std::min (block,frames-i), rate, settings, true);
            assert (right == silent);
            for (float v : signal) assert (std::isfinite (v));
            return signal;
        };
        const auto a = render (frames,s);
        assert (a == render (37,s));
        TubePre p;
        auto signal = input;
        p.render (signal.data(),nullptr,frames,rate,s,true);
        assert (p.supply > .5 && p.ch[0].cathode > .4);
        const double load = p.supply;
        auto rest = silent;
        p.render (rest.data(),nullptr,rate/10,rate,s,true);
        assert (std::abs (p.supply/load-std::exp (-1.)) < 1.e-7);
        s.value[TubePre::sag] = 0;
        assert (a != render (frames,s));
        s.value[TubePre::model] = 0;
        auto classic = render (frames,s);
        s.value[TubePre::bias] = -100;
        s.value[TubePre::shift] = 100;
        s.value[TubePre::sag] = 100;
        assert (classic == render (frames,s));
        s.on = false;
        auto dry = input;
        p.render (dry.data(),nullptr,frames,rate,s,true);
        assert (dry == input && p.supply == 0);
        std::printf ("%d Hz: transfer, block continuity, stereo isolation, recovery, Classic and bypass passed\n", rate);
    }
}
