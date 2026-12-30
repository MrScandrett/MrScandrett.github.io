#pragma once
#include "KaleidoTables.h"
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <vector>

/** Kaleido 8, the two-engine effects unit: the same sums in the same order as assets/js/kaleido-dsp.js, so a song sounds alike in
    both. Change them together, then run tests/kaleido.mjs. No JUCE, so tests/kaleido.cpp can run it alone.
    Everything is allocated in prepare(); render() never allocates. */
class Kaleido
{
public:
    static constexpr int tickLength = 32;

    /** What the song keeps: a1 to b6 mean what the engine's algorithm says. */
    struct Settings
    {
        std::array<double, kaleido::numKeys> v = kaleido::programs[0].values;
        bool on = false;
        double wet = 1;
        bool operator== (const Settings&) const = default;

        int type (int engine) const                 { return (int) v[(size_t) (engine == 0 ? kaleido::kAType : kaleido::kBType)]; }
        static int keyOf (int engine, int control)  { return (engine == 0 ? (int) kaleido::kA1 : (int) kaleido::kB1) + control; }
        static const kaleido::Control& limits (int key, const std::array<double, kaleido::numKeys>& all)
        {
            static constexpr kaleido::Control types { "", 0, 8, 0, "", 1, false, nullptr }, none {};
            if (key == kaleido::kAType || key == kaleido::kBType) return types;
            for (int e = 0; e < 2; ++e)
                if (const int i = key - keyOf (e, 0); i >= 0 && i < 6)
                {
                    const auto& a = kaleido::algorithms[(int) all[(size_t) (e == 0 ? kaleido::kAType : kaleido::kBType)]];
                    return i < a.count ? a.controls[(size_t) i] : none;
                }
            return kaleido::globals[key];
        }
        const kaleido::Control& limits (int key) const    { return limits (key, v); }
        /** Puts everything inside its limits, as normalize() does. */
        void tidy()
        {
            const auto fit = [this] (int key)
            {
                auto& x = v[(size_t) key];
                const auto& c = limits (key);
                x = std::clamp (std::isfinite (x) ? x : c.normal, c.low, c.high);
                if (c.names != nullptr || key == kaleido::kLfoTo || key == kaleido::kEnvTo) x = std::floor (x + .5);
            };
            for (const int key : { (int) kaleido::kAType, (int) kaleido::kBType }) { fit (key); v[(size_t) key] = std::floor (v[(size_t) key] + .5); }
            for (int key = 0; key < kaleido::numKeys; ++key) if (key != kaleido::kAType && key != kaleido::kBType) fit (key);
        }
        /** Another algorithm in one engine, at its usual settings. */
        void load (int engine, int algorithm)
        {
            v[(size_t) (engine == 0 ? kaleido::kAType : kaleido::kBType)] = algorithm;
            const auto& a = kaleido::algorithms[algorithm];
            for (int i = 0; i < 6; ++i) v[(size_t) keyOf (engine, i)] = i < a.count ? a.controls[(size_t) i].normal : 0;
            tidy();
        }
        /** The program these settings are, or -1. */
        int program() const
        {
            for (int p = 0; p < (int) std::size (kaleido::programs); ++p)
            {
                bool same = true;
                for (size_t i = 0; i < v.size(); ++i) same = same && std::abs (v[i] - kaleido::programs[p].values[i]) < 1e-6;
                if (same) return p;
            }
            return -1;
        }
    };

    void prepare (double newRate)
    {
        rate = newRate;
        for (auto& e : engines) e.prepare (rate);
        quick = 1 - std::exp (-1 / (rate * .005)); fade = 1 / (rate * .01);
        rise = 1 - std::exp (-1 / (rate * .005)); fall = 1 - std::exp (-1 / (rate * .15));
        reset();
    }
    void reset()
    {
        frame = 0; lfo = 0; lfoWave = 0; dice = 1; random = 0; follow = 0; amount = 0;
        gate[0] = gate[1] = 1; first = true;
    }

    /** Peaks since the last look and what the movers are doing. Any thread. */
    struct Meter { float in = 0, a = 0, b = 0, lfo = 0, loud = 0, note = 0; };
    Meter meter()    { return { peaks[0].exchange (0), peaks[1].exchange (0), peaks[2].exchange (0), shownLfo, shownLoud, shownNote }; }

    void render (float* left, float* right, int size, const Settings& s)
    {
        if (rate <= 0) return;
        if (! s.on && amount < 1.0e-4) { if (! first) reset(); return; }
        p = s;
        float loudest[3] {};
        for (int i = 0; i < size; ++i)
        {
            if (frame == 0) tick();
            frame = (frame + 1) % tickLength;
            const double l = left[i], r = right != nullptr ? right[i] : l, loud = std::max (std::abs (l), std::abs (r));
            loudest[0] = std::max (loudest[0], (float) loud);
            follow += (loud - follow) * (loud > follow ? rise : fall);
            double x, y;
            auto &a = engines[0], &b = engines[1];
            const int route = (int) p.v[kaleido::kRoute];
            if (route == 0)      { pass (0, l, r); pass (1, a.wl, a.wr); x = b.wl; y = b.wr; }
            else if (route == 1) { pass (0, l, r); pass (1, l, r); x = (a.wl + b.wl) * .5; y = (a.wr + b.wr) * .5; }
            else                 { pass (0, l, l); pass (1, r, r); x = (a.wl + a.wr) * .5; y = (b.wl + b.wr) * .5; }
            loudest[1] = std::max (loudest[1], (float) std::max (std::abs (a.wl), std::abs (a.wr)));
            loudest[2] = std::max (loudest[2], (float) std::max (std::abs (b.wl), std::abs (b.wr)));
            gain += (gainTo - gain) * quick;
            amount += ((p.on ? p.wet : 0.0) - amount) * quick;
            if (right != nullptr) { left[i] = (float) (l + amount * (x * gain - l)); right[i] = (float) (r + amount * (y * gain - r)); }
            else left[i] = (float) (l + amount * ((x + y) * .5 * gain - l));
        }
        for (int i = 0; i < 3; ++i) if (loudest[i] > peaks[i].load()) peaks[i] = loudest[i];
        shownLfo = (float) lfoWave; shownLoud = (float) std::min (1.0, follow * 2);
        shownNote = (float) (engines[0].type == 3 ? engines[0].heard : engines[1].type == 3 ? engines[1].heard : 0);
    }

private:
    static constexpr double tau = 6.283185307179586476925;

    static double soft (double x)
    {
        const double a = std::abs (x);
        return a <= .8 ? x : (x < 0 ? -1 : 1) * (.8 + .4 * std::tanh ((a - .8) / .4));
    }

    struct Line
    {
        std::vector<float> data;
        int mask = 0, pos = 0;
        void prepare (int size)    { data.assign ((size_t) size, 0.0f); mask = size - 1; pos = 0; }
        void clear()               { std::fill (data.begin(), data.end(), 0.0f); pos = 0; }
        void write (double x)      { pos = (pos + 1) & mask; data[(size_t) pos] = (float) x; }
        double at (int i) const    { return data[(size_t) (i & mask)]; }
        double read (double delay) const
        {
            const double whole = std::floor (delay), t = 1 - (delay - whole);
            const int i = pos - (int) whole - 1;
            const double a = at (i - 1), b = at (i), c = at (i + 1), e = at (i + 2);
            const double c1 = .5 * (c - a), c2 = a - 2.5 * b + 2 * c - .5 * e, c3 = .5 * (e - a) + 1.5 * (b - c);
            return ((c3 * t + c2) * t + c1) * t + b;
        }
        double straight (double delay) const
        {
            const double whole = std::floor (delay), part = delay - whole;
            const int i = pos - (int) whole;
            return at (i) * (1 - part) + at (i - 1) * part;
        }
    };

    struct Shifter
    {
        int fadeLength = 1, window = 1, stride = 1, coarse = 1, fade = 0, length = 1;
        double here = 4, old = 4;
        void prepare (double rate)
        {
            fadeLength = (int) std::floor (rate * .01 + .5); window = (int) std::floor (rate * .036 + .5);
            stride = std::max (1, (int) std::floor (rate / 8000 + .5)); coarse = std::max (1, (int) std::floor (rate / 12000 + .5));
            reset();
        }
        void reset()    { here = old = 4; fade = 0; length = fadeLength; }
        double step (const Line& line, double ratio, double offset)
        {
            const double move = 1 - ratio, low = 4 + (ratio > 1 ? fadeLength * std::min (1.0, ratio - 1) : 0);
            here += move;
            if (fade > 0) { old += move; --fade; }
            else if (here < low) jump (line, offset, 1, move);
            else if (here > low + window) jump (line, offset, -1, move);
            const double now = line.read (here + offset);
            if (fade <= 0) return now;
            const double w = (double) fade / length, s = w * w * (3 - 2 * w);
            return now + (line.read (std::max (2.0, old + offset)) - now) * s;
        }
        void jump (const Line& line, double offset, int way, double move)
        {
            const int from = line.pos - (int) std::floor (here + offset), half = window >> 1;
            int best = window;
            double top = -1e300;
            const auto score = [&] (int by)
            {
                const int to = from - way * by;
                double dot = 0, power = 1e-9;
                for (int k = 0; k < 80; ++k) { const double y = line.at (to - k * stride); dot += line.at (from - k * stride) * y; power += y * y; }
                return dot / std::sqrt (power);
            };
            for (int by = half; by <= window; by += coarse) if (const double s = score (by); s > top) { top = s; best = by; }
            const int middle = best;
            for (int by = std::max (half, middle - coarse + 1); by < std::min (window, middle + coarse); ++by) if (const double s = score (by); s > top) { top = s; best = by; }
            old = here; here += way * best;
            length = (int) std::floor (fadeLength / std::max (1.0, std::abs (move)) + .5); fade = length;
        }
    };

    struct Ear
    {
        int stride = 1, every = 1, pos = 0, skip = 0, wait = 0;
        double rate = 12000, pole = 0, a = 0, b = 0, midi = 0;
        std::array<float, 1024> data {};
        void prepare (double r)
        {
            stride = std::max (1, (int) std::floor (r / 12000 + .5)); rate = r / stride;
            pole = 1 - std::exp (-tau * 1200 / r); every = (int) std::floor (r * .01 + .5); reset();
        }
        void reset()    { data.fill (0); pos = skip = 0; a = b = midi = 0; wait = every; }
        bool hear (double x)
        {
            a += (x - a) * pole; b += (a - b) * pole;
            if (++skip >= stride) { skip = 0; pos = (pos + 1) & 1023; data[(size_t) pos] = (float) b; }
            if (--wait > 0) return false;
            wait = every; midi = find(); return true;
        }
        double find() const
        {
            const auto at = [this] (int i) { return (double) data[(size_t) (i & 1023)]; };
            double energy = 0, before = 0, last = 0;
            for (int i = 0; i < 240; ++i) { const double x = at (pos - i); energy += x * x; }
            if (energy < 240e-6) return 0;
            const int longest = (int) std::floor (rate / 70);
            for (int lag = 8; lag <= longest + 1; ++lag)
            {
                double dot = 0, power = 0;
                for (int i = 0; i < 240; ++i) { const double y = at (pos - i - lag); dot += at (pos - i) * y; power += y * y; }
                const double c = 2 * dot / (energy + power);
                if (lag >= 10 && last > .82 && last > before && last >= c) return 69 + 12 * std::log2 (rate / (lag - 1 + .5 * (before - c) / (before - 2 * last + c)) / 440);
                before = last; last = c;
            }
            return 0;
        }
    };

    static double nearest (double midi, int key, int scale)
    {
        double best = 0, far = 99;
        const double octave = std::floor ((midi - key) / 12);
        for (int o = -1; o <= 1; ++o) for (const int n : kaleido::scales[scale]) { const double at = key + (octave + o) * 12 + n, off = std::abs (midi - at); if (off < far) { far = off; best = at; } }
        return best;
    }
    static int interval (double note, int steps, int key, int scale)
    {
        const auto& notes = kaleido::scales[scale];
        const int from = (((int) note - key) % 12 + 12) % 12;
        int degree = 0;
        for (int i = 0; i < 7; ++i) if (notes[i] == from) degree = i;
        degree += steps;
        const int octave = (int) std::floor (degree / 7.0);
        return notes[degree - octave * 7] + octave * 12 - from;
    }
    static double quarter (std::array<double, 16>& z, const double* k, double x)
    {
        for (size_t i = 0; i < 4; ++i)
        {
            const size_t at = i * 4;
            const double y = k[i] * (x + z[at + 3]) - z[at + 1];
            z[at + 1] = z[at]; z[at] = x; z[at + 3] = z[at + 2]; z[at + 2] = y; x = y;
        }
        return x;
    }

    static constexpr double fdn[8] { 29.7, 37.1, 41.1, 43.7, 53.3, 61.9, 71.3, 83.9 }, smearTimes[4] { 4.7, 3.6, 12.7, 9.3 };
    static constexpr double hilbertA[4] { .6923878 * .6923878, .9360654322959 * .9360654322959, .9882295226860 * .9882295226860, .9987488452737 * .9987488452737 };
    static constexpr double hilbertB[4] { .4021921162426 * .4021921162426, .8561710882420 * .8561710882420, .9722909545651 * .9722909545651, .9952884791278 * .9952884791278 };

    struct Engine
    {
        double rate = 48000, wl = 0, wr = 0, heard = 0, note = 0, maybe = 0;
        int type = 0;
        bool fresh = true;
        Line lines[2], tank[8], smear[4];
        Shifter shifters[2];
        Ear ear;
        std::array<double, 6> p {};
        double goal[2] {}, ratio[2] { 1, 1 }, late[2] {}, last[2] {}, low[2] {}, grain[4] { 1, 1, 1, 1 }, damp[8] {}, gain[8] {}, t[8] {}, band[8][2] {}, bandG[8] {}, all[2][8] {}, out[8] {}, sweep[2] {}, sweepBy[2] {};
        struct Turner { std::array<double, 16> a {}, b {}; double held = 0; } hilbert[2];
        double quick = 0, smooth = 0, phase = 0, clock = 0, cut = 0, grainSize = 0, back = 0, wide = 0, pole = 0, enter = 0, shimmer = 0, rumble = 0, focus = 1, turn = 0;
        int kind = 0;

        void prepare (double r)
        {
            rate = r;
            int size = 1; while (size < rate * 2.6) size *= 2;
            for (auto& l : lines) l.prepare (size);
            for (auto& l : tank) l.prepare (size >> 4);
            for (auto& l : smear) l.prepare (size >> 6);
            for (auto& s : shifters) s.prepare (rate);
            ear.prepare (rate);
            quick = 1 - std::exp (-1 / (rate * .05)); smooth = 1 - std::exp (-tickLength / (rate * .01));
            clear();
        }
        void clear()
        {
            for (auto& l : lines) l.clear();
            for (auto& l : tank) l.clear();
            for (auto& l : smear) l.clear();
            for (auto& s : shifters) s.reset();
            ear.reset();
            note = heard = maybe = 0;
            const auto zero = [] (auto& list) { std::fill (std::begin (list), std::end (list), 0.0); };
            zero (last); zero (low); zero (damp); zero (all[0]); zero (all[1]); zero (sweep); zero (sweepBy);
            for (auto& b : band) zero (b);
            for (auto& h : hilbert) h = {};
            phase = clock = cut = grainSize = wl = wr = 0; fresh = true;
        }
        void use (int newType)    { type = newType; clear(); }
        double poleAt (double hz) const    { return 1 - std::exp (-tau * std::min (hz, rate * .49) / rate); }
        void goLate (double a, double b)
        {
            goal[0] = a * rate / 1000; goal[1] = b * rate / 1000;
            if (fresh) { late[0] = goal[0]; late[1] = goal[1]; }
        }

        void tick (const std::array<double, 6>& values)
        {
            const auto& a = kaleido::algorithms[type];
            for (size_t i = 0; i < (size_t) a.count; ++i) p[i] = fresh || a.controls[i].names != nullptr ? values[i] : p[i] + (values[i] - p[i]) * smooth;
            switch (type)
            {
                case 1:
                    ratio[0] = std::pow (2, p[0] / 12); ratio[1] = std::pow (2, p[1] / 12);
                    goLate (p[2], p[3]); back = p[4] / 100; wide = p[5] / 100; break;
                case 2:
                    ratio[0] = std::pow (2, p[0] / 1200); ratio[1] = std::pow (2, -p[1] / 1200);
                    goLate (p[2], p[3]); wide = p[4] / 100; pole = poleAt (p[5]); break;
                case 3:
                {
                    const int key = (int) p[0], scale = (int) p[1];
                    const double near = nearest (note != 0 ? note : 60 + p[0], key, scale), k = fresh ? 1 : 1 - std::exp (-tickLength / (rate * p[4] / 1000));
                    for (int v = 0; v < 2; ++v) ratio[v] += (std::pow (2, interval (near, (int) p[(size_t) v + 2], key, scale) / 12.0) - ratio[v]) * k;
                    wide = p[5] / 100; break;
                }
                case 4:
                    back = p[3] / 100; pole = poleAt (p[4]); wide = p[5] / 100;
                    if (fresh) { grainSize = p[2] * rate / 1000; grain[0] = grain[1] = std::pow (2, p[0] / 12); grain[2] = grain[3] = std::pow (2, p[1] / 12); }
                    break;
                case 5:
                {
                    const double scale = .4 + p[0] / 100;
                    double sum = 0;
                    clock += tickLength / rate;
                    for (int i = 0; i < 8; ++i)
                    {
                        t[i] = fdn[i] * scale * rate / 1000 + .00012 * rate * std::sin (clock * (1.7 + i * .43) + i * 2.1) + 8;
                        gain[i] = std::pow (10, -3 * t[i] / (rate * p[1])); sum += gain[i] * gain[i];
                    }
                    enter = std::sqrt (1 - sum / 8);
                    shimmer = p[2] / 100 * .7 * std::min (1.0, .08 + std::abs (p[3]) / 2);
                    ratio[0] = std::pow (2, p[3] / 12); pole = poleAt (p[4]); goLate (p[5], 0); rumble = poleAt (60); break;
                }
                case 6:
                    goLate (p[0], 0); back = p[4] / 100; wide = p[5] / 100; focus = 1 / p[3];
                    for (int i = 0; i < 8; ++i) bandG[i] = std::tan (tau / 2 * std::min (p[1] * std::pow (p[2] / p[1], i / 7.0), rate * .45) / rate);
                    break;
                case 7:
                    back = p[4] / 100; phase += p[1] * tickLength / rate; phase -= std::floor (phase);
                    for (int ch = 0; ch < 2; ++ch)
                    {
                        const double wave = std::sin (tau * (phase + ch * p[5] / 200)), depth = p[2] / 100, centre = p[3] / 100;
                        double to;
                        if (p[0] == 0) { const double w = std::tan (tau / 2 * std::clamp (100 * std::pow (2, centre * 6 + wave * depth * 2), 40.0, rate * .4) / rate); to = (w - 1) / (w + 1); }
                        else if (p[0] == 1) to = std::max (2.0, (.3 + centre * 6) * (1 + wave * depth * .9) * rate / 1000);
                        else to = (9 + centre * 18 + wave * depth * 6) * rate / 1000;
                        if (fresh || kind != (int) p[0]) sweep[ch] = to;
                        sweepBy[ch] = (to - sweep[ch]) / tickLength;
                    }
                    kind = (int) p[0]; break;
                case 8:
                    turn = p[0] / rate; kind = (int) p[1]; goLate (p[2], p[2]); back = p[3] / 100; pole = poleAt (p[4]); wide = 1 - p[5] / 50; break;
                default: break;
            }
            fresh = false;
        }

        void pair (double a, double b)    { const double near = .5 + .5 * wide, far = .5 - .5 * wide; wl = a * near + b * far; wr = a * far + b * near; }
        void drift()                      { late[0] += (goal[0] - late[0]) * quick; late[1] += (goal[1] - late[1]) * quick; }

        void run (double l, double r)
        {
            const double m = (l + r) * .5;
            switch (type)
            {
                case 1:
                    drift();
                    for (int v = 0; v < 2; ++v) { lines[v].write (soft (m + back * last[v])); last[v] = shifters[v].step (lines[v], ratio[v], late[v]); }
                    return pair (last[0], last[1]);
                case 2:
                    drift(); lines[0].write (m);
                    for (int v = 0; v < 2; ++v) low[v] += (shifters[v].step (lines[0], ratio[v], late[v]) - low[v]) * pole;
                    return pair (low[0], low[1]);
                case 3:
                {
                    lines[0].write (m);
                    if (ear.hear (m))
                    {
                        heard = ear.midi;
                        if (heard > 0) { const double n = nearest (heard, (int) p[0], (int) p[1]); if (n == maybe) note = n; maybe = n; }
                    }
                    const double a = shifters[0].step (lines[0], ratio[0], 0), b = shifters[1].step (lines[0], ratio[1], 0);
                    return pair (a, b);
                }
                case 4:
                {
                    const double before = phase;
                    phase += 1 / grainSize;
                    if (before < .5 && phase >= .5) { grain[1] = std::pow (2, p[0] / 12); grain[3] = std::pow (2, p[1] / 12); }
                    if (phase >= 1) { phase -= 1; grainSize = p[2] * rate / 1000; grain[0] = std::pow (2, p[0] / 12); grain[2] = std::pow (2, p[1] / 12); }
                    const double w = std::sin (tau / 2 * phase), one = w * w, half = phase < .5 ? phase + .5 : phase - .5;
                    for (int v = 0; v < 2; ++v)
                    {
                        lines[v].write (soft (m + back * last[v]));
                        const double x = lines[v].read (2 + phase * grainSize * (1 + grain[v * 2])) * one + lines[v].read (2 + half * grainSize * (1 + grain[v * 2 + 1])) * (1 - one);
                        low[v] += (x - low[v]) * pole; last[v] = low[v];
                    }
                    return pair (last[0], last[1]);
                }
                case 5:
                {
                    drift(); lines[0].write (m);
                    double x = lines[0].straight (late[0]);
                    if (shimmer > 0) x += soft (shifters[0].step (lines[1], ratio[0], 0) * shimmer);
                    cut += (x - cut) * rumble; x -= cut;
                    for (int i = 0; i < 4; ++i) { const double y = smear[i].straight (std::floor (smearTimes[i] * rate / 1000)), into = x - .6 * y; smear[i].write (into); x = y + .6 * into; }
                    x *= enter;
                    for (int i = 0; i < 8; ++i) { damp[i] += (tank[i].straight (t[i]) - damp[i]) * pole; out[i] = damp[i]; }
                    wl = .5 * (out[0] - out[2] + out[4] - out[6]); wr = .5 * (out[1] - out[3] + out[5] - out[7]);
                    for (int i = 0; i < 8; ++i) out[i] *= gain[i];
                    for (int step = 1; step < 8; step *= 2) for (int i = 0; i < 8; ++i) if ((i & step) == 0) { const double a = out[i], b = out[i + step]; out[i] = a + b; out[i + step] = a - b; }
                    for (int i = 0; i < 8; ++i) tank[i].write (out[i] * .70710678118654752 * .5 + ((i & 2) != 0 ? -x : x));
                    lines[1].write ((wl + wr) * .5);
                    return;
                }
                case 6:
                {
                    drift(); lines[0].write (soft (m + back * last[0]));
                    double a = 0, b = 0;
                    for (int i = 0; i < 8; ++i)
                    {
                        const double x = lines[0].straight (late[0] * (i + 1) / 8);
                        if (i == 7) last[0] = x;
                        auto& s = band[i];
                        const double g = bandG[i], h = (x - (g + focus) * s[0] - s[1]) / (1 + g * (g + focus)), v = g * h + s[0], lowpass = g * v + s[1];
                        s[0] = g * h + v; s[1] = g * v + lowpass;
                        ((i & 1) != 0 ? b : a) += v * focus;
                    }
                    return pair (a * 1.5, b * 1.5);
                }
                case 7:
                    for (int ch = 0; ch < 2; ++ch)
                    {
                        const double dry = ch != 0 ? r : l;
                        double y = soft (dry + back * last[ch]);
                        sweep[ch] += sweepBy[ch];
                        if (kind == 0) for (auto& z : all[ch]) { const double x = sweep[ch] * y + z; z = y - sweep[ch] * x; y = x; }
                        else { lines[ch].write (y); y = lines[ch].read (std::max (2.0, sweep[ch])); }
                        last[ch] = y;
                        (ch != 0 ? wr : wl) = kind == 2 ? y : (dry + y) * .5;
                    }
                    return;
                case 8:
                    drift();
                    for (int ch = 0; ch < 2; ++ch)
                    {
                        lines[ch].write (soft ((ch != 0 ? r : l) + back * last[ch]));
                        const double x = lines[ch].straight (late[ch]);
                        auto& h = hilbert[ch];
                        sweep[ch] += turn * (ch != 0 ? wide : 1); sweep[ch] -= std::floor (sweep[ch]);
                        const double cos = std::cos (tau * sweep[ch]), sin = std::sin (tau * sweep[ch]), re = h.held;
                        h.held = quarter (h.a, hilbertA, x);
                        const double im = quarter (h.b, hilbertB, x), y = kind == 1 ? x * cos : re * cos + im * sin;
                        low[ch] += (y - low[ch]) * pole; last[ch] = low[ch];
                    }
                    wl = last[0]; wr = last[1];
                    return;
                default: wl = l; wr = r;
            }
        }
    };

    void tick()
    {
        const auto& v = p.v;
        const double before = lfo;
        lfo += v[kaleido::kLfoRate] * tickLength / rate; lfo -= std::floor (lfo);
        if (lfo < before) { dice = (dice * 16807) % 2147483647; random = (double) dice / 1073741823.5 - 1; }
        const int shape = (int) v[kaleido::kLfoShape];
        lfoWave = shape == 0 ? std::sin (tau * lfo) : shape == 1 ? 1 - 4 * std::abs (lfo - .5) : shape == 2 ? (lfo < .5 ? 1 : -1) : random;
        const double wave = lfoWave * v[kaleido::kLfoDepth] / 100, loud = std::min (1.0, follow * 2) * v[kaleido::kEnvDepth] / 100;
        for (int e = 0; e < 2; ++e)
        {
            const int type = p.type (e);
            auto& engine = engines[e];
            if (first || (engine.type != type && gate[e] <= 0)) engine.use (type);
            const auto push = [&] (int i) { return ((int) v[kaleido::kLfoTo] == e * 7 + i ? wave : 0) + ((int) v[kaleido::kEnvTo] == e * 7 + i ? loud * 2 : 0); };
            mixTo[e] = std::clamp (v[(size_t) (e == 0 ? kaleido::kAMix : kaleido::kBMix)] / 100 + push (7) * .5, 0.0, 1.0);
            if (first) mix[e] = mixTo[e];
            if (engine.type != type) continue;
            const auto& a = kaleido::algorithms[type];
            for (int i = 0; i < a.count; ++i)
            {
                const auto& c = a.controls[(size_t) i];
                const double by = push (i + 1);
                double x = v[(size_t) Settings::keyOf (e, i)];
                if (by != 0)
                {
                    x = std::clamp (c.log ? x * std::exp (by * .5 * std::log (c.high / c.low)) : x + by * .5 * (c.high - c.low), c.low, c.high);
                    if (c.names != nullptr) x = std::floor (x + .5);
                }
                goals[(size_t) i] = x;
            }
            engine.tick (goals);
        }
        gainTo = std::pow (10, v[kaleido::kLevel] / 20);
        if (first) { gain = gainTo; first = false; }
    }

    void pass (int e, double l, double r)
    {
        auto& engine = engines[e];
        gate[e] = std::clamp (gate[e] + (engine.type == p.type (e) ? fade : -fade), 0.0, 1.0);
        mix[e] += (mixTo[e] - mix[e]) * quick;
        engine.run (l, r);
        const double m = mix[e] * gate[e];
        engine.wl = l + (engine.wl - l) * m; engine.wr = r + (engine.wr - r) * m;
    }

    Settings p;
    Engine engines[2];
    std::array<double, 6> goals {};
    double rate = 0, quick = 0, fade = 0, rise = 0, fall = 0, mix[2] {}, mixTo[2] {}, gate[2] { 1, 1 }, gain = 1, gainTo = 1, lfo = 0, lfoWave = 0, random = 0, follow = 0, amount = 0;
    std::int64_t dice = 1;
    int frame = 0;
    bool first = true;
    std::atomic<float> peaks[3] {}, shownLfo { 0 }, shownLoud { 0 }, shownNote { 0 };
};
