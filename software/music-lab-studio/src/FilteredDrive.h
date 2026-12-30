#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>

// Cascaded 2:1 linear-phase halfbands. Only the odd phase needs a dot product.
// A 2*M+1 tap pair adds M input frames of delay at that stage's input rate.
class FilteredDrive
{
    template<int M> struct Stage
    {
        struct History
        {
            float data[2*M] {};
            int pos = 0;
            void push (float x)
            {
                pos = (pos + M - 1) % M;
                data[pos] = data[pos+M] = x;
            }
            float at (int i) const { return data[pos+i]; }
        };
        History up, even, odd;
        float weights[M/2] {};

        Stage()
        {
            constexpr double pi = 3.141592653589793;
            double total = 0;
            for (int j = 0; j < M/2; ++j)
            {
                const int k = 2*j + 1 - M;
                const double a = pi*k/M;
                const double window = .42 + .5*std::cos (a) + .08*std::cos (2*a);
                weights[j] = float (window*std::sin (pi*k/2)/(pi*k));
                total += weights[j];
            }
            for (float& w : weights) w *= float (.25/total);
        }
        float dot (const History& h) const
        {
            float result = 0;
            for (int j = 0; j < M/2; ++j)
                result += weights[j]*(h.at (j) + h.at (M-1-j));
            return result;
        }
        void interpolate (float* x, float* out, int n)
        {
            for (int i = 0; i < n; ++i)
            {
                up.push (x[i]);
                out[2*i] = up.at (M/2);
                out[2*i+1] = 2*dot (up);
            }
        }
        void decimate (float* x, float* out, int n)
        {
            for (int i = 0; i < n; ++i)
            {
                even.push (x[2*i]);
                out[i] = .5f*even.at (M/2) + dot (odd);
                odd.push (x[2*i+1]);
            }
        }
    };
    static constexpr int block = 128;
    struct Channel
    {
        Stage<64> a;
        Stage<24> b, c;
        float x[block*8] {}, temp[block*4] {}, original[block*8] {}, dry[82] {};
        int cursor = 0;
        float* samples (int factor) { return factor == 4 ? temp : x; }
        void up (float* input, int n, int factor)
        {
            a.interpolate (input, x, n);
            if (factor >= 4) b.interpolate (x, temp, 2*n);
            if (factor == 8) c.interpolate (temp, x, 4*n);
            std::copy_n (samples (factor), n*factor, original);
        }
        void down (float* input, int n, int factor)
        {
            // Filter only the change. A dry insert is an exact integer delay,
            // including near Nyquist, and stays aligned with parallel branches.
            auto* processed = samples (factor);
            for (int i = 0; i < n*factor; ++i) processed[i] -= original[i];
            if (factor == 8) c.decimate (x, temp, 4*n);
            if (factor >= 4) b.decimate (temp, x, 2*n);
            a.decimate (x, temp, n);
            for (int i = 0; i < n; ++i)
            {
                const float delayed = dry[cursor];
                dry[cursor] = input[i];
                input[i] = delayed + temp[i];
                if (++cursor == latency (factor)) cursor = 0;
            }
        }
    } ch[2];
public:
    static int valid (int f) { return f == 2 || f == 4 || f == 8 ? f : 1; }
    static int latency (int f) { return f == 8 ? 82 : f == 4 ? 76 : f == 2 ? 64 : 0; }
    // The caller constructs a fresh bank on each stream reset.
    template<class Process> void run (float* l, float* r, int frames, int factor, Process process)
    {
        if (valid (factor) == 1) { process (l, r, frames); return; }
        for (int start = 0; start < frames; start += block)
        {
            int n = std::min (block, frames-start);
            ch[0].up (l+start, n, factor);
            if (r) ch[1].up (r+start, n, factor);
            process (ch[0].samples (factor), r ? ch[1].samples (factor) : nullptr, n*factor);
            ch[0].down (l+start, n, factor);
            if (r) ch[1].down (r+start, n, factor);
        }
    }
};
