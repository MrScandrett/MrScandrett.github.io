#pragma once
#include <algorithm>
#include <cmath>

// Average a memoryless transfer over the interval between adjacent samples.
// The quotient is ill-conditioned for nearly equal inputs. Its limit is the
// transfer itself. Keep envelope detectors, filters and feedback outside it.
struct AnalogCurve
{
    double previous = 0;
    bool ready = false;
    static double logCosh (double x)
    {
        const double a = std::abs (x);
        return a + std::log1p (std::exp (-2*a)); // additive constant cancels
    }
    static double clipIntegral (double x)
    {
        const double a = std::abs (x);
        return a < 1 ? .5*x*x : a-.5;
    }
    double process (double x, double bias, double amount, bool hard = false)
    {
        const double last = ready ? previous : x;
        previous = x;
        ready = true;
        const auto curve = [hard] (double u) { return hard ? std::clamp (u,-1.,1.) : std::tanh (u); };
        if (amount == 0) return curve (x+bias);
        const auto integral = hard ? clipIntegral : logCosh;
        const double delta = x-last;
        const double average = std::abs (delta) < 1.e-6 ? curve (.5*(x+last)+bias)
            : (integral (x+bias)-integral (last+bias))/delta;
        if (amount == 1) return average;
        const double y = curve (x+bias);
        return y + amount*(average-y);
    }
};
