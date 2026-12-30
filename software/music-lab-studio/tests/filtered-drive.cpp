#include "../src/FilteredDrive.h"
#include "../src/TubePre.h"
#include <cassert>
#include <vector>
#include <cstdio>

int main()
{
    for (int factor : { 2, 4, 8 })
    {
        const int n = 2113, latency = FilteredDrive::latency (factor);
        std::vector<float> x (n), y (n);
        x[0] = 1;
        y[127] = -.5f;
        auto a = x, b = y;
        FilteredDrive dry;
        dry.run (a.data(), b.data(), n, factor, [] (float*, float*, int) {});
        for (int i = 0; i < n; ++i)
        {
            assert (a[i] == (i == latency ? 1 : 0));
            assert (b[i] == (i == latency+127 ? -.5f : 0));
        }

        // Exercise the filters themselves by subtracting the dry impulse.
        FilteredDrive wet;
        wet.run (x.data(), nullptr, n, factor, [] (float* p, float*, int size) {
            for (int i = 0; i < size; ++i) p[i] *= 2;
        });
        double sum = 0;
        for (int i = 0; i < n; ++i) { x[i] -= a[i]; sum += x[i]; }
        assert (std::max_element (x.begin(), x.end()) - x.begin() == latency);
        assert (std::abs (sum - 1) < 1.e-5);
        for (int i = 1; i <= latency; ++i) assert (std::abs (x[latency-i] - x[latency+i]) < 1.e-6f);

        for (int i = 0; i < n; ++i) a[i] = float (.4 * std::sin (.17*i));
        b = a;
        auto render = [&] (float* data, int chunk)
        {
            FilteredDrive stage;
            TubePre pre;
            TubePre::Settings s;
            s.on = true;
            std::vector<float> silence (n);
            for (int i = 0; i < n; i += chunk)
                stage.run (data+i, silence.data()+i, std::min (chunk, n-i), factor, [&] (float* l, float* r, int frames)
                {
                    pre.render (l, r, frames, factor*48000, s, true);
                });
            for (float f : silence) assert (f == 0);
        };
        render (a.data(), n);
        render (b.data(), 37);
        assert (a == b);
        std::printf ("%dx: %d frames. Dry null, impulse symmetry, DC gain, channel isolation and block continuity passed.\n", factor, latency);
    }
}
