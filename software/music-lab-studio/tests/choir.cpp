// Standalone DSP test, independent of the Mac sound bank. choir.mjs builds and runs it, and compares it with the website's processor.
// With a path it renders the comparison take there as raw floats instead.
#include "../src/LiveChoir.h"
#include <cstdio>
#include <memory>

static int failures = 0;
static void check (bool ok, const char* what, int rate) { if (! ok) { ++failures; std::printf ("FAIL %s at %d\n", what, rate); } }

int main (int argc, char** argv)
{
    const double tau = 6.283185307179586;
    if (argc > 1)
    {
        // The same gliding, buzzing voice and changing settings as choir.mjs.
        constexpr int rate = 48000, size = rate * 3;
        std::vector<float> l (size), r (size);
        double phase = 0;
        for (int i = 0; i < size; ++i)
        {
            phase += (180 + 20.0 * i / rate) / rate;
            double x = 0;
            for (int n = 1; n < 9; ++n) x += std::sin (tau * n * phase) / n;
            l[(size_t) i] = r[(size_t) i] = (float) (x * .2);
        }
        auto choir = std::make_unique<LiveChoir>();
        choir->reset();
        LiveChoir::Settings s;
        s.on = true; s.mode = 0; s.mix = 85; s.width = 65;
        s.note = { 60, 64, 67, -1, -1, -1 };
        for (int i = 0; i < size; i += 128)
        {
            if (i == 48000) { s.note = { 55, 60, 64, 71, -1, -1 }; s.preserve = true; s.throat = 120; s.human = 50; s.breath = 60; s.cents[1] = 12; s.level[2] = 40; }
            if (i == 96000) { s.note = { 62, -1, -1, -1, -1, -1 }; s.hard = true; s.throat = 80; s.pan[0] = -40; }
            choir->render (l.data() + i, r.data() + i, 128, rate, s);
        }
        auto* f = std::fopen (argv[1], "wb");
        std::fwrite (l.data(), 4, l.size(), f);
        std::fwrite (r.data(), 4, r.size(), f);
        std::fclose (f);
        return 0;
    }

    for (int rate : { 44100, 48000, 96000 })
    {
        auto choir = std::make_unique<LiveChoir>();
        choir->reset();
        std::vector<float> left ((size_t) rate), right ((size_t) rate);
        const auto amplitude = [&] (const auto& channel, double hz)
        {
            double x = 0, y = 0;
            for (int i = rate / 2; i < rate; ++i) { x += channel[(size_t) i] * std::cos (tau * i * hz / rate); y += channel[(size_t) i] * std::sin (tau * i * hz / rate); }
            return 4 * std::hypot (x, y) / rate;
        };
        const auto sing = [&] (const LiveChoir::Settings& s, int block = 128)
        {
            for (int i = 0; i < rate; ++i) left[(size_t) i] = right[(size_t) i] = (float) std::sin (tau * i * 215 / rate);
            for (int i = 0; i < rate; i += block) choir->render (left.data() + i, right.data() + i, std::min (block, rate - i), rate, s);
        };
        LiveChoir::Settings s;
        s.on = true;
        for (int mode : { 2, 3, 4 })
        {
            s.mode = mode;
            sing (s);
            check (amplitude (left, 261.63) > .2, "low voice", rate);
            check (amplitude (left, mode == 3 ? 311.13 : 329.63) > .2, "third", rate);
            check (amplitude (right, mode == 4 ? 493.88 : 392) > .2, "top voice", rate);
            check (amplitude (left, 215) < .05, "own voice is replaced", rate);
        }
        check (std::abs (choir->heard() - 215) < 1, "hears the pitch", rate);
        s.mode = 1;
        sing (s);
        check (amplitude (left, 220) > .9 && amplitude (left, 215) < .2, "hard tune", rate);
        s.mode = 0;
        s.width = 0;
        s.note = { 57, 69, -1, -1, -1, -1 };
        s.pan[0] = -100; s.pan[1] = 100;
        sing (s, 77);
        check (amplitude (left, 220) > .35 && amplitude (right, 220) < .03, "a voice panned left", rate);
        check (amplitude (right, 440) > .35 && amplitude (left, 440) < .03, "a voice panned right", rate);
        s.on = false;
        sing (s);
        sing (s);
        check (amplitude (left, 215) > .999, "off is the voice untouched", rate);
        check (choir->heard() == 0, "off hears nothing", rate);

        // Chords changing faster than voices fade must stay in bounds.
        s.on = true;
        for (int i = 0; i < 400; ++i)
        {
            s.note.fill (-1);
            for (int n = 0; n < i * 7 % 7; ++n) s.note[(size_t) n] = 40 + (i * 5 + n * 4) % 50;
            for (int n = 0; n < (i * 3) % 7; ++n) s.note[(size_t) n] = 40 + (i * 5 + n * 4) % 50;
            choir->render (left.data(), right.data(), 64, rate, s);
        }
        bool sane = true;
        for (int i = 0; i < 64; ++i) sane = sane && std::isfinite (left[(size_t) i]) && std::abs (left[(size_t) i]) < 4;
        check (sane, "fast chord changes", rate);
    }
    if (failures == 0) std::puts ("ok");
    return failures != 0;
}
