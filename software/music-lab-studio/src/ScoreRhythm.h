#pragma once
#include "Notation.h"
#include "Session.h"

namespace scoreRhythm
{
using namespace notation;
struct Meter
{
    int beats, unit;
    int length() const { return beats * 96 / unit; }
    bool operator== (const Meter&) const = default;
};
struct Map
{
    std::map<int, Meter> changes;
    explicit Map (Session& s)
    {
        changes[0] = {s.beatsInBar(), s.beatUnit()};
        if (auto* list = s.song.project["scoreMeters"].getArray())
            for (auto& e : *list)
            {
                int b = e["bar"], n = e["beats"], d = e["unit"];
                if (b >= 0 && n > 0 && n <= 32 && (d == 4 || d == 8)) changes[b] = {n,d};
            }
    }
    Meter at (int b) const { return std::prev (changes.upper_bound (std::max (0,b)))->second; }
    double start (int bar) const
    {
        double tick = 0;
        for (auto i = changes.begin(); i != changes.end() && i->first < bar; ++i)
        {
            auto next = std::next (i);
            tick += (double) ((next == changes.end() ? bar : std::min (bar, next->first)) - i->first) * i->second.length();
        }
        return tick / 24;
    }
    int barAt (double beat) const
    {
        double ticks = std::max (0., beat) * 24 + 1.e-6;
        for (auto i = changes.begin(); i != changes.end(); ++i)
        {
            auto next = std::next (i);
            int bars = (int) (ticks / i->second.length());
            if (next == changes.end() || bars < next->first - i->first) return i->first + bars;
            ticks -= (next->first - i->first) * (double) i->second.length();
        }
        return 0;
    }
};

// One display grid per meter region. MIDI onsets stay in fractional beats.
inline Page render (const std::vector<In>& input, Options options, const std::vector<int>& pins,
                    const juce::Array<juce::var>& notes, int index, const Map& map, int first)
{
    const auto meter = map.at (first);
    options.beats = meter.beats; options.unit = meter.unit;
    const double extent = options.offset + options.length;
    auto next = map.changes.upper_bound (first);
    bool tagged = false;
    for (int i = 0; i < (int) input.size(); ++i) if ((int) notes[index+i]["division"]) { tagged = true; break; }
    if (! tagged && (next == map.changes.end() || map.start (next->first) - map.start (first) >= extent - 1.e-6))
        return notation::write (input, options, pins);

    Page out;
    out.start.resize (input.size()); out.end.resize (input.size()); out.staffOf.resize (input.size());
    if (options.staff == Staff::automatic)
    {
        int low = 127, high = 0;
        for (auto& n : input) { low = std::min (low,n.pitch); high = std::max (high,n.pitch); }
        options.staff = input.empty() ? Staff::treble : low < 55 && high >= 64 ? Staff::grand : high < 60 || (low < 50 && high < 65) ? Staff::bass : Staff::treble;
    }
    const double offset = options.offset;
    for (int bar = first;;)
    {
        auto m = map.at (bar);
        const double left = map.start (bar) - map.start (first);
        auto change = map.changes.upper_bound (bar);
        const double right = change == map.changes.end() ? extent : std::min (extent, map.start (change->first) - map.start (first));
        const int delta = juce::roundToInt (left * 24);
        options.offset = 0; options.length = right - left; options.beats = m.beats; options.unit = m.unit;
        std::vector<In> local;
        std::vector<int> ids, voices;
        std::map<int,std::vector<int>> runs;
        std::vector<bool> skip (input.size());
        for (int i = 0; i < (int) input.size(); ++i)
        {
            auto& n = input[(size_t) i];
            const double a = n.start + offset, z = a + n.length;
            if (skip[(size_t) i] || z <= left + 1.e-7 || a >= right - 1.e-7) continue;
            const int count = notes[index+i]["division"];
            if ((count == 5 || count == 7) && (int) notes[index+i]["slot"] == 0 && a >= left && a+1 <= right + 1.e-6)
            {
                std::vector<int> run ((size_t) count,-1);
                for (int j = i; j < (int) input.size(); ++j)
                {
                    auto event = notes[index+j];
                    int slot = event["slot"];
                    if ((int) event["division"] == count && slot >= 0 && slot < count && pins[j] == pins[i]
                        && std::abs (input[j].start - n.start - slot / (double) count) < 1.e-5
                        && std::abs (input[j].length - 1.0/count) < 1.e-5) run[slot] = j;
                }
                if (std::find (run.begin(),run.end(),-1) == run.end())
                {
                    runs[i] = run;
                    for (int j : run) skip[j] = true;
                }
            }
            local.push_back ({n.pitch, std::max (0.,a-left), runs.count(i) ? 1. : std::min (right,z) - std::max (a,left)});
            ids.push_back (i); voices.push_back (pins[i]);
        }
        auto part = notation::write (local, options, voices);
        out.staves = part.staves;
        if (out.groups.empty()) out.groups = part.groups;
        out.tight += part.tight;
        for (size_t i = 0; i < ids.size(); ++i)
        {
            int id = ids[i];
            if (input[id].start + offset >= left - 1.e-7) out.start[id] = delta + part.start[i];
            out.end[id] = delta + part.end[i]; out.staffOf[id] = part.staffOf[i];
        }
        std::set<int> expanded;
        for (auto& b : part.bars)
        {
            Bar dest {b.start + delta,b.length,{}};
            int beam = 0;
            for (auto& p : b.pieces) beam = std::max (beam,p.beam + 1);
            for (auto p : b.pieces)
            {
                p.start += delta;
                std::vector<int> regular;
                for (int k : p.notes)
                {
                    int id = ids[k];
                    if (! runs.count(id))
                    {
                        regular.push_back (id);
                        if (p.end() == juce::roundToInt (right * 24) && input[id].start + offset + input[id].length > right + 1.e-6) p.tied = true;
                        continue;
                    }
                    if (! expanded.insert (id).second) continue;
                    auto& run = runs[id];
                    int count = (int) run.size();
                    for (int slot = 0; slot < count; ++slot)
                    {
                        int j = run[slot];
                        Piece q = p;
                        q.notes = {j}; q.tied = false; q.value = {6,0,false};
                        q.start = p.start + juce::roundToInt (slot * 24.0 / count);
                        q.beam = beam; q.tuplet = count * 100000 + p.start - dest.start;
                        out.start[j] = q.start; out.end[j] = p.start + juce::roundToInt ((slot+1)*24.0/count);
                        out.staffOf[j] = p.staff;
                        dest.pieces.push_back (q);
                    }
                    ++beam;
                }
                if (p.rest() || ! regular.empty()) { p.notes = regular; dest.pieces.push_back (p); }
            }
            out.bars.push_back (std::move (dest));
        }
        if (right >= extent - 1.e-6 || change == map.changes.end()) break;
        bar = change->first;
    }
    return out;
}
}
