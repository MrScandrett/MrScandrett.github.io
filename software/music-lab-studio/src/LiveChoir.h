#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <vector>

/** Harmonizer for one voice: the same sums in the same order as assets/js/choir-processor.js, so a song sounds alike in both.
    A change there belongs here too. No JUCE, so tests/choir.cpp can run it alone, and no allocations while rendering. */
class LiveChoir
{
public:
    static constexpr int maxVoices = 6;

    /** In the units the song keeps (assets/js/music-lab-choir.js): percent, milliseconds, cents and MIDI notes. */
    struct Settings
    {
        bool on = false, hard = false, preserve = false;
        int mode = 2;                                   // 0 its own notes, 1 hard tune, 2 C major, 3 C minor, 4 Cmaj7
        double mix = 100, glide = 20, width = 50, throat = 100, human = 0, breath = 100, wet = 1;
        std::array<int, maxVoices> note { -1, -1, -1, -1, -1, -1 };
        std::array<double, maxVoices> level { 100, 100, 100, 100, 100, 100 }, pan {}, cents {};
        bool operator== (const Settings&) const = default;

        std::vector<int> chord() const
        {
            switch (mode)
            {
                case 1: return {};
                case 2: return { 60, 64, 67 };
                case 3: return { 60, 63, 67 };
                case 4: return { 60, 64, 67, 71 };
                default: break;
            }
            std::vector<int> list;
            for (const int n : note) if (n >= 0) list.push_back (n);
            return list;
        }
        bool tunesLead() const    { return hard || mode == 1; }
        /** Where voice i of n stands, -1 to 1: spread by the width, then moved by its own pan. */
        double place (int i, int n) const
        {
            return std::clamp ((pan[(size_t) i] + (n > 1 ? width * (2.0 * i / (n - 1) - 1) : 0.0)) / 100, -1.0, 1.0);
        }
    };

    void reset()
    {
        ring.fill (0);
        pos = 0; timer = 0; frame = 0; held = count = 0;
        wet = gate = amount = mark = 0;
        period = 200;
        voiced = known = false;
        lead = {};
        lead.hz = 220;
        hz = 0;
    }

    /** The pitch heard last, or 0. Any thread. */
    double heard() const    { return hz.load (std::memory_order_relaxed); }

    void render (float* left, float* right, int size, double rate, const Settings& s)
    {
        if (! s.on && amount < 1.0e-4f) { amount = 0; hz = 0; return; }
        if (! known || rate != sampleRate || ! (s == now)) use (s, rate);

        for (int i = 0; i < size; ++i)
        {
            if (frame == 0) tidy();
            frame = (frame + 1) % 128;

            const float dry = right != nullptr ? (left[i] + right[i]) * 0.5f : left[i];
            ring[at (pos)] = dry;
            if (--timer <= 0) listen();

            wet += ((held > 0 ? now.mix / 100 : 0.0) - wet) * 0.005;
            gate += ((voiced ? 1.0 : 0.0) - gate) * 0.005;
            const double front = tuned ? dry + (shift (lead, 1) - dry) * gate : dry;
            double l = 0, r = 0;
            for (int n = 0; n < count; ++n)
            {
                auto& v = voices[(size_t) n];
                if (v.wait > 0) { v.wait -= 1; continue; }
                v.hz += (v.target - v.hz) * glide;
                v.l += (v.left - v.l) * 0.005;
                v.r += (v.right - v.r) * 0.005;
                const double x = shift (v, formant);
                l += x * v.l;
                r += x * v.r;
            }
            // Subtracting the previous cycle cancels the steady tone and leaves the air.
            const double air = (dry - read (period)) * 0.5 * breath;
            const double rest = front * (1 - wet) + dry * breath * wet * (1 - gate) + air * wet * gate;
            amount += ((now.on ? (float) now.wet : 0.0f) - amount) * 0.005f;
            if (right != nullptr)
            {
                left[i] += amount * ((float) (rest + l * wet * gate) - left[i]);
                right[i] += amount * ((float) (rest + r * wet * gate) - right[i]);
            }
            else left[i] += amount * ((float) (rest + (l + r) * 0.5 * wet * gate) - left[i]);
            ++pos;
        }
    }

private:
    struct Voice
    {
        double phase = 0, cycle = 0, anchor = 2, previous = 2, hz = 220, drift = 1, late = 0, wait = 0, target = 220, left = 0, right = 0, l = 0, r = 0;
        int i = 0;
    };

    // Humanize gives each voice its own fixed lateness, so exports repeat exactly.
    static constexpr double lateness[maxVoices] { 0, .62, .27, .9, .45, .75 };
    static constexpr size_t mask = 32767;
    static constexpr double pi = 3.14159265358979323846;
    static size_t at (std::int64_t i)    { return (size_t) i & mask; }

    void use (const Settings& s, double rate)
    {
        if (! known || rate != sampleRate) period = rate / 220;
        now = s;
        sampleRate = rate;
        known = true;
        stride = std::max (1, (int) std::round (rate / 8000));
        tuned = s.tunesLead();
        human = s.human / 100;
        breath = s.breath / 100;
        formant = 100 / s.throat;            // a longer throat resonates lower, so its grains play back slower
        glide = 1 - std::exp (-1 / (rate * s.glide / 1000));

        std::array<int, maxVoices> notes {};
        int next = 0;
        const int three[] { 60, s.mode == 3 ? 63 : 64, 67, 71 };
        if (s.mode == 0) { for (const int n : s.note) if (n >= 0) notes[(size_t) next++] = n; }
        else if (s.mode > 1) for (int i = 0; i < (s.mode == 4 ? 4 : 3); ++i) notes[(size_t) next++] = three[i];

        // The voices being sung come first; the ones fading out follow them.
        for (int i = next; i < held; ++i) voices[(size_t) i].left = voices[(size_t) i].right = voices[(size_t) i].wait = 0;
        for (int i = 0; i < next; ++i)
        {
            const auto n = (size_t) i;
            const double target = 440 * std::exp2 ((notes[n] - 69) / 12.0 + s.cents[n] / 1200);
            if (i >= held)
            {
                if (count == (int) voices.size()) --count;
                for (int k = count++; k > i; --k) voices[(size_t) k] = voices[(size_t) k - 1];
                Voice v;
                v.hz = target;
                v.late = lateness[i] * human * rate * .025;
                v.wait = std::floor (lateness[i] * human * rate * .06);
                voices[n] = v;
            }
            auto& v = voices[n];
            const double gain = s.level[n] / 100 / next, side = s.place (i, next);
            v.i = i;
            v.target = target;
            v.left = gain * std::min (1.0, 1 - side);
            v.right = gain * std::min (1.0, 1 + side);
        }
        held = next;
    }

    /** Every 128 samples: drops the voices that have faded out, and lets each wander up to 12 cents on two slow, unrelated waves. */
    void tidy()
    {
        int kept = held;
        for (int i = held; i < count; ++i)
            if (voices[(size_t) i].l + voices[(size_t) i].r > 1.0e-4) voices[(size_t) kept++] = voices[(size_t) i];
        count = kept;
        const double t = (double) pos / sampleRate;
        for (int n = 0; n < count; ++n)
        {
            auto& v = voices[(size_t) n];
            const double cents = human * (7 * std::sin (t * (3.1 + v.i * .37) + v.i * 2) + 5 * std::sin (t * (1.3 + v.i * .23) + v.i));
            v.drift = std::exp2 (cents / 1200);
            v.late += (lateness[v.i] * human * sampleRate * .025 - v.late) * .02;
        }
    }

    void listen()
    {
        timer = (int) std::round (sampleRate / 80);
        const double found = detect();
        voiced = found > 0;
        if (voiced)
        {
            period = found;
            findMark();
            if (tuned) lead.hz = 440 * std::exp2 (std::round (12 * std::log2 (sampleRate / found / 440)) / 12);
        }
        hz.store (voiced ? sampleRate / found : 0, std::memory_order_relaxed);
    }

    /** The first strong autocorrelation peak on a decimated grid. */
    double detect() const
    {
        const auto p = pos - 1;
        double energy = 0;
        for (int i = 0; i < 144; ++i) { const double x = ring[at (p - i * stride)]; energy += x * x; }
        if (energy < 0.00014) return 0;
        double a = 0, b = 0;
        for (int lag = 6; lag <= sampleRate / (70 * stride) + 1; ++lag)
        {
            double dot = 0, power = 0;
            for (int i = 0; i < 144; ++i)
            {
                const double y = ring[at (p - (i + lag) * stride)];
                dot += ring[at (p - i * stride)] * y;
                power += y * y;
            }
            const double c = 2 * dot / (energy + power);
            if (lag >= 10 && b > 0.76 && b > a && b >= c) return stride * (lag - 1 + 0.5 * (a - c) / (a - 2 * b + c));
            a = b;
            b = c;
        }
        return 0;
    }

    /** Follows the loudest point of each vocal cycle, and stays on the current peak unless another is clearly taller. */
    void findMark()
    {
        double guess = mark + std::round (((double) pos - mark) / period) * period;
        if (guess > (double) pos) guess -= period;
        auto best = pos;
        const auto middle = (std::int64_t) std::floor (guess + 0.5);
        auto near = middle;
        for (int i = 0; i < period; ++i) if (ring[at (pos - i)] > ring[at (best)]) best = pos - i;
        for (int i = -6; i <= 6; ++i)
        {
            const auto here = std::min (pos, middle + i);
            if (ring[at (here)] > ring[at (near)]) near = here;
        }
        mark = (double) (ring[at (near)] > ring[at (best)] * .8f ? near : best);
    }

    double read (double delay) const
    {
        const double where = (double) pos - delay, whole = std::floor (where), part = where - whole;
        const auto j = (std::int64_t) whole;
        return ring[at (j)] * (1 - part) + ring[at (j + 1)] * part;
    }

    double shift (Voice& v, double shape)
    {
        const double step = v.hz * v.drift / sampleRate;
        v.phase += 1 / period - step;
        v.phase -= std::floor (v.phase);
        const double d = 2 + v.late + v.phase * period;
        // A new grain starts at each target cycle. Between starts both grains run at the formant speed, so pitch and vocal tract move separately.
        v.anchor += 1 - shape;
        v.previous += 1 - shape;
        v.cycle += step;
        if (v.cycle >= 1)
        {
            v.cycle -= 1;
            v.previous = v.anchor;
            // Every grain is centered on a vocal pulse. Faster grains catch up with the live input, so they start further back.
            const double least = 2 + v.late + std::max (0.0, shape - 1) * 2 / step;
            const double center = std::min (1 / step, period / shape) * shape;
            const double off = ((double) pos - least + center - mark) / period;
            v.anchor = least + (off - std::floor (off)) * period;
        }
        if (now.preserve)
        {
            // A grain spans two target cycles, or two source cycles if those are shorter.
            const double half = std::min (1.0, period / shape * step);
            const auto window = [half] (double u) { return u < 2 * half ? 0.5 - 0.5 * std::cos (u * pi / half) : 0.0; };
            return read (std::max (1.0, v.anchor)) * window (v.cycle) + read (std::max (1.0, v.previous)) * window (v.cycle + 1);
        }
        return read (d) * v.phase + read (d + period) * (1 - v.phase);
    }

    std::array<float, 32768> ring {};
    std::array<Voice, 16> voices {};
    Voice lead;
    Settings now;
    std::int64_t pos = 0;
    int timer = 0, frame = 0, held = 0, count = 0, stride = 6;
    double sampleRate = 48000, period = 200, mark = 0, wet = 0, gate = 0, human = 0, breath = 1, formant = 1, glide = 1;
    float amount = 0;
    bool voiced = false, tuned = false, known = false;
    std::atomic<double> hz { 0 };
};
