#pragma once
#include "SongFile.h"
#include <map>

// Time is in clip beats. Raw values follow MIDI (pitch wheel is 14-bit).
namespace midiCurves
{
struct Kind { const char* name; int cc, neutral; };
inline constexpr Kind kinds[] {
    {"Mod CC1",1,0}, {"Vol CC7",7,100}, {"Pan CC10",10,64}, {"Expr CC11",11,127},
    {"Pedal 64",64,0}, {"Tone 74",74,64}, {"Bend",-1,8192}, {"Pressure",-2,0}
};
inline constexpr int count = (int) std::size (kinds);
inline int limit (int k) { return kinds[k].cc == -1 ? 16383 : 127; }
inline juce::Identifier key (int k) { return juce::Identifier ("lane" + juce::String (kinds[k].cc)); }
enum Shape { line = 1, smooth, hold };
struct Lane
{
    int shape = line;
    std::map<double, int> points;
    int value (double t, int k) const
    {
        auto b = points.upper_bound (t);
        if (b == points.begin()) return kinds[k].neutral;
        auto a = std::prev (b);
        if (b == points.end() || shape == hold || kinds[k].cc == 64) return a->second;
        double f = (t - a->first) / (b->first - a->first);
        if (shape == smooth) f = f * f * (3 - 2 * f);
        return juce::roundToInt (a->second + f * (b->second - a->second));
    }
};
using Bank = std::array<Lane, count>;
inline Bank read (const juce::var& clip)
{
    Bank result;
    for (int k = 0; k < count; ++k)
    {
        auto& lane = result[k];
        const auto data = clip["studioControllers"][key (k)];
        lane.shape = kinds[k].cc == 64 ? (int) hold : juce::jlimit (1, 3, (int) data["shape"]);
        if (auto* list = data["points"].getArray())
            for (auto& point : *list)
                if (auto* pair = point.getArray(); pair && pair->size() == 2)
                {
                    const double t = (*pair)[0];
                    if (std::isfinite (t) && t >= 0)
                        lane.points[t] = juce::jlimit (0, limit (k), (int) (*pair)[1]);
                }
    }
    return result;
}
inline juce::var write (const Bank& bank)
{
    juce::var data (new juce::DynamicObject());
    for (int k = 0; k < count; ++k)
    {
        if (bank[k].points.empty()) continue;
        juce::var lane (new juce::DynamicObject());
        juce::Array<juce::var> list;
        for (auto [at, v] : bank[k].points) list.add (juce::var (juce::Array<juce::var> { at, v }));
        lane.getDynamicObject()->setProperty ("shape", bank[k].shape);
        lane.getDynamicObject()->setProperty ("points", list);
        data.getDynamicObject()->setProperty (key (k), lane);
    }
    return data;
}
inline void trim (const juce::var& clip, double delta)
{
    if (! clip["studioControllers"].isObject() || delta == 0) return;
    auto bank = read (clip);
    for (int k = 0; k < count; ++k)
    {
        auto& lane = bank[k];
        if (lane.points.empty()) continue;
        std::map<double,int> kept;
        if (lane.points.begin()->first < delta) kept[0] = lane.value (delta, k);
        for (auto [at, v] : lane.points) if (at >= delta) kept[at - delta] = v;
        lane.points.swap (kept);
    }
    clip.getDynamicObject()->setProperty ("studioControllers", write (bank));
}

// Both playback and file export use the same interpolation and release events.
template<class Send>
void render (const juce::var& clip, double length, Send send)
{
    if (length <= 0 || ! clip["studioControllers"].isObject()) return;
    const auto bank = read (clip);
    const double end = std::max (0., length - 1. / 960);
    for (int k = 0; k < count; ++k)
    {
        const auto& lane = bank[k];
        if (lane.points.empty() || lane.points.begin()->first >= length) continue;
        int last = -1;
        const auto emit = [&] (double t, int v)
        {
            if (last != v) send (t, kinds[k].cc, v);
            last = v;
        };
        emit (0, lane.value (0, k));
        for (auto it = lane.points.begin(); it != lane.points.end() && it->first < end; ++it)
        {
            emit (it->first, it->second);
            auto next = std::next (it);
            if (next == lane.points.end() || lane.shape == hold) continue;
            const auto stop = std::min (end, next->first);
            const int steps = (int) std::min (4096., std::ceil ((stop - it->first) * 48));
            for (int i = 1; i < steps; ++i)
            {
                const auto t = it->first + (stop - it->first) * i / steps;
                emit (t, lane.value (t, k));
            }
        }
        emit (end, kinds[k].neutral);
    }
}
}
