#pragma once
#include <algorithm>

// Message-thread policy, sampled every 100 ms. Only commit between transports.
// An explicit per-insert setting wins over the live ceiling.
struct PlaybackQuality
{
    enum Mode { fixed, adaptive, tracking };
    Mode mode = fixed;
    int ceiling = 8, pending = 8, hot = 0, cool = 0, lastGaps = -1;
    bool queued = false;

    static int limit (int frames, double rate)
    {
        if (frames <= 0 || rate <= 0) return 8;
        const double ms = 1000.0 * frames / rate;
        return ms < 2 ? 2 : ms < 4 ? 4 : 8;
    }
    void reset (Mode choice, int frames, double rate)
    {
        mode = choice;
        ceiling = pending = mode == fixed ? 8 : mode == tracking ? 2 : limit (frames, rate);
        queued = false;
        hot = cool = 0;
        lastGaps = -1;
    }
    bool sample (bool running, int frames, double rate, double load, int gaps)
    {
        if (mode != adaptive || frames <= 0) return false;
        const bool missed = lastGaps >= 0 && gaps > lastGaps;
        lastGaps = gaps;
        const int maxLive = limit (frames, rate);
        if (running)
        {
            hot = load >= .78 ? hot+1 : 0;
            cool = load < .30 && ! missed ? cool+1 : 0;
            if (missed || hot >= 5)
            {
                pending = std::max (2, ceiling/2);
                queued = true;
                cool = 0;
            }
            if (! queued && cool >= 150) pending = std::min (8, ceiling*2);
            return false;
        }
        hot = cool = 0;
        queued = false;
        pending = std::min (pending, maxLive);
        if (pending == ceiling) return false;
        ceiling = pending;
        return true;
    }
    int live (int song, int pin) const { return pin ? pin : std::min (song, ceiling); }
};
