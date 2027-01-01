#include "Notation.h"

using juce::String;
using juce::var;

namespace notation
{
static int wrap (int v, int by)    { return ((v % by) + by) % by; }
static constexpr int naturals[] { 0, 2, 4, 5, 7, 9, 11 };

//==============================================================================
struct Scale { const char* name; juce::Array<int> tones; int fifths; };
static const std::vector<Scale>& allScales()        // SCALES in src/music-daw/index.mjs, and how far each signature is from the major one
{
    static const std::vector<Scale> list {
        { "chromatic", { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 }, 0 }, { "major", { 0, 2, 4, 5, 7, 9, 11 }, 0 }, { "minor", { 0, 2, 3, 5, 7, 8, 10 }, -3 },
        { "dorian", { 0, 2, 3, 5, 7, 9, 10 }, -2 }, { "mixolydian", { 0, 2, 4, 5, 7, 9, 10 }, -1 }, { "major pentatonic", { 0, 2, 4, 7, 9 }, 0 },
        { "minor pentatonic", { 0, 3, 5, 7, 10 }, -3 }, { "blues", { 0, 3, 5, 6, 7, 10 }, -3 }, { "harmonic minor", { 0, 2, 3, 5, 7, 8, 11 }, -3 } };
    return list;
}
static const Scale& scaleOf (const String& name)
{
    for (auto& s : allScales()) if (name == s.name) return s;
    return allScales().front();
}

Key Key::of (const var& project)
{
    const auto k = project["key"];
    Key key;
    key.root = juce::jlimit (0, 11, (int) k["root"]);
    if (const auto s = k["scale"].toString(); s.isNotEmpty()) key.scale = scaleOf (s).name;
    key.snap = k["snap"];
    return key;
}
juce::StringArray Key::scales()              { juce::StringArray n; for (auto& s : allScales()) n.add (s.name); return n; }
juce::Array<int> Key::tones() const          { return scaleOf (scale).tones; }
bool Key::contains (int pitch) const         { return tones().contains (wrap (pitch - root, 12)); }
int Key::nearest (int pitch) const
{
    for (int d = 0; d < 12; ++d) { if (pitch >= d && contains (pitch - d)) return pitch - d; if (pitch + d <= 127 && contains (pitch + d)) return pitch + d; }
    return pitch;
}
int Key::fifths() const
{
    if (! known()) return 0;
    int f = wrap (root * 7, 12);
    if (f > 6) f -= 12;
    f += scaleOf (scale).fifths;
    return f < -6 ? f + 12 : f;
}
String Key::rootName (int root, const String& scale)    { Key k; k.root = root; k.scale = scale == "chromatic" ? "major" : scale; return spell (60 + root, k).sign(); }
String Key::name() const                                { return known() ? rootName (root, scale) + " " + scale : String ("No key"); }

String Spelled::name() const    { static const char* signs[] { "-double-flat", "-flat", "", "-sharp", "-double-sharp" }; return String::charToString ((juce::juce_wchar) "CDEFGAB"[wrap (step, 7)]) + signs[juce::jlimit (0, 4, alter + 2)]; }
String Spelled::sign() const
{
    static const juce::juce_wchar flat = 0x266d, sharp = 0x266f;
    return String::charToString ((juce::juce_wchar) "CDEFGAB"[wrap (step, 7)]) + String::repeatedString (String::charToString (alter < 0 ? flat : sharp), std::abs (alter));
}

int naturalPitch (int step)    { return (int) std::floor (step / 7.0) * 12 + naturals[wrap (step, 7)]; }

/** Along the circle of fifths: a note takes the name nearest to the key's own notes, so F sharp in D and G flat in D flat. */
Spelled spell (int pitch, const Key& key)
{
    static constexpr int letters[] { 3, 0, 4, 1, 5, 2, 6 };       // F C G D A E B
    const int first = key.fifths() - 3;
    for (int t = first; t < first + 12; ++t)
        if (wrap (t * 7, 12) == wrap (pitch, 12))
        {
            const int letter = letters[wrap (t + 1, 7)], alter = (int) std::floor ((t + 1) / 7.0);
            return { (pitch - alter - naturals[letter]) / 12 * 7 + letter, alter };
        }
    return {};
}

int signatureAlter (int step, int fifths)
{
    static constexpr int place[] { 1, 3, 5, 0, 2, 4, 6 };         // where C D E F G A B come in F C G D A E B
    const int p = place[wrap (step, 7)];
    return fifths > p ? 1 : -fifths > 6 - p ? -1 : 0;
}
int pitchAt (int step, const Key& key)    { return naturalPitch (step) + signatureAlter (step, key.fifths()); }

int stepwise (int pitch, int by, const Key& key)
{
    if (! key.known()) return juce::jlimit (0, 127, pitchAt (spell (pitch, key).step + by, key));
    for (int left = std::abs (by), way = by < 0 ? -1 : 1; left > 0; --left)
        do pitch += way; while (! key.contains (pitch));
    return juce::jlimit (0, 127, pitch);
}

struct DrumPlace { int pitch, step; bool cross; };
static constexpr DrumPlace drumPlaces[] {       // the first pitch at a place is the one a click there writes
    { 36, 38, false }, { 35, 38, false }, { 38, 42, false }, { 40, 42, false }, { 37, 42, true }, { 39, 42, true }, { 42, 46, true }, { 46, 46, true }, { 44, 36, true },
    { 49, 47, true }, { 57, 47, true }, { 51, 45, true }, { 59, 45, true }, { 48, 44, false }, { 50, 44, false }, { 45, 43, false }, { 47, 43, false }, { 41, 40, false }, { 43, 40, false } };
int drumStep (int pitch)      { for (auto& d : drumPlaces) if (d.pitch == pitch) return d.step; return 41; }
bool drumCross (int pitch)    { for (auto& d : drumPlaces) if (d.pitch == pitch) return d.cross; return true; }
int drumAt (int step)
{
    int best = 38, far = 99;
    for (auto& d : drumPlaces) if (std::abs (d.step - step) < far) { far = std::abs (d.step - step); best = d.pitch; }
    return best;
}

//==============================================================================
int Value::ticks() const
{
    int t = base;
    for (int d = 0, half = base / 2; d < dots; ++d, half /= 2) t += half;
    return triplet ? t * 2 / 3 : t;
}

std::vector<int> beatsOf (int beats, int unit)
{
    const int one = juce::jmax (3, 96 / juce::jmax (1, unit));
    if (unit >= 8 && beats % 3 == 0)    return std::vector<int> ((size_t) beats / 3, one * 3);
    if (unit >= 8 && beats == 5)        return { one * 3, one * 2 };
    if (unit >= 8 && beats == 7)        return { one * 2, one * 2, one * 3 };
    return std::vector<int> ((size_t) beats, one);
}

std::vector<Value> fill (int from, int to, const std::vector<int>& groups, const std::vector<bool>& triplets, bool rest)
{
    struct Try { int ticks, base, dots; };
    static constexpr Try tries[] { { 144, 96, 1 }, { 96, 96, 0 }, { 72, 48, 1 }, { 48, 48, 0 }, { 36, 24, 1 }, { 24, 24, 0 }, { 18, 12, 1 }, { 12, 12, 0 }, { 9, 6, 1 }, { 6, 6, 0 }, { 3, 3, 0 } };
    const bool simple = std::all_of (groups.begin(), groups.end(), [] (int g) { return g == quarter; });
    const int middle = ! simple ? 0 : groups.size() == 4 ? 48 : groups.size() > 4 ? 72 : 0;

    const auto beatOf = [&] (int p)
    {
        int start = 0, i = 0;
        while (i + 1 < (int) groups.size() && p >= start + groups[(size_t) i]) start += groups[(size_t) i++];
        return std::pair { i, start };
    };
    const auto isBoundary = [&] (int p)    { int at = 0; for (const int g : groups) { if (at == p) return true; at += g; } return at == p; };
    const auto may = [&] (int p, int v)
    {
        const auto [beat, start] = beatOf (p);
        const int off = p - start, end = start + groups[(size_t) beat];
        if (off == 0 && isBoundary (p + v))
        {
            if (rest && v > groups[(size_t) beat]) return simple && v == 48 && p % 48 == 0;
            if (middle == 0 || p >= middle || p + v <= middle || p == 0) return true;
            return middle == 48 && p == 24;                                 // the half note in quarter-half-quarter
        }
        if (p + v <= end)
        {
            if (rest && off != 0) return v <= 12 && off % v == 0 && (v == 12 || v == 6 || v == 3);
            if (v == 9) return off % 12 == 0;
            if (v == 18) return off % 12 == 0 || (off == 6 && ! rest);
            return v >= 12 ? off % 12 == 0 || (off == 6 && v == 12 && ! rest) : off % v == 0;
        }
        if (rest || ! simple) return false;
        if (off == 0 && v == 36) return middle == 0 || p >= middle || p + v <= middle;       // a dotted quarter
        return off == 12 && (v == 24 || v == 36) && (middle == 0 || p >= middle || p + v <= middle);
    };

    std::vector<Value> list;
    for (int p = from; p < to;)
    {
        const auto [beat, start] = beatOf (p);
        if (simple && triplets[(size_t) beat] && ! (p == start && to >= start + quarter))
        {
            const int left = juce::jmin (to, start + quarter) - p, v = left >= 16 && (p - start) % 8 == 0 ? 16 : left >= 8 && (p - start) % 8 == 0 ? 8 : juce::jmin (left, 4);
            list.push_back (v >= 16 ? Value { 24, 0, true } : v >= 8 ? Value { 12, 0, true } : Value { 6, 0, true });
            p += v;
            continue;
        }
        int until = to;
        if (const auto [last, lastStart] = beatOf (to); simple && last < (int) triplets.size() && triplets[(size_t) last] && to > lastStart && to < lastStart + quarter && p < lastStart) until = lastStart;
        const Try* best = nullptr;
        for (auto& t : tries) if (best == nullptr && p + t.ticks <= until && may (p, t.ticks)) best = &t;
        if (best == nullptr) best = &tries[std::size (tries) - 1];
        list.push_back ({ best->base, best->dots, false });
        p += best->ticks;
    }
    return list;
}

Page write (const std::vector<In>& in, const Options& o)
{
    return write (in, o, {});
}

Page write (const std::vector<In>& in, const Options& o, const std::vector<int>& pins)
{
    const auto pin = [&] (int i) { return (size_t) i < pins.size() && (pins[(size_t) i] == 1 || pins[(size_t) i] == 2) ? pins[(size_t) i] : 0; };
    Page page;
    page.groups = beatsOf (o.beats, o.unit);
    const int bar = std::accumulate (page.groups.begin(), page.groups.end(), 0);
    const bool simple = o.unit == 4, drums = o.staff == Staff::drums;
    const int count = (int) in.size(), offset = juce::roundToInt (o.offset * quarter);
    const int bars = juce::jmax (1, (int) std::ceil ((offset + o.length * quarter) / bar - 1.0e-6)), last = bars * bar;

    // Written by hand, a note sits exactly on the grid and is shown as it is. Played, it is only near it, and is read the way a
    // musician would take it down: chords together, the plainer rhythm when two are about as close, ends that need few ties and rests.
    const auto exact = [&] (double beats) { const double t = beats * 24, r = std::round (t); return std::abs (t - r) < 0.05 && ((int) r % o.finest == 0 || (int) r % 4 == 0); };
    std::vector<bool> played (in.size());
    for (size_t i = 0; i < in.size(); ++i) played[i] = ! exact (o.offset + in[i].start) || ! exact (o.offset + in[i].start + in[i].length);

    struct Onset { double at = 0; bool loose = false; std::vector<int> notes; };        // notes struck together
    std::vector<Onset> onsets;
    {
        std::vector<int> order (in.size());
        std::iota (order.begin(), order.end(), 0);
        std::stable_sort (order.begin(), order.end(), [&] (int a, int b) { return in[(size_t) a].start < in[(size_t) b].start; });
        double first = 0;
        for (const int i : order)
        {
            const double at = o.offset + in[(size_t) i].start;
            const bool loose = ! exact (at);
            if (! onsets.empty() && at - first < 0.07 && (loose || onsets.back().loose || at - first < 0.002)) { onsets.back().notes.push_back (i); onsets.back().loose |= loose; }
            else { onsets.push_back ({ 0, loose, { i } }); first = at; }
        }
        for (auto& s : onsets) { for (const int i : s.notes) s.at += o.offset + in[(size_t) i].start; s.at /= (double) s.notes.size(); }
    }

    // Which beats are triplets: written exactly so, or two notes near both thirds, or one near the last third (a swung eighth).
    // One loose note near the first third says nothing: it is as likely an early or late eighth.
    std::vector<bool> triplets ((size_t) (last / quarter + 2), false);
    if (simple)
    {
        std::vector<double> straight (triplets.size(), 0), thirds (triplets.size(), 0), sixths (triplets.size(), 0);
        std::vector<std::vector<double>> inside (triplets.size());
        for (auto& s : onsets)
        {
            const auto b = (size_t) juce::jlimit (0, (int) triplets.size() - 1, (int) std::floor (s.at + 0.04));
            const auto miss = [&] (double grid) { return std::abs (s.at - std::round (s.at / grid) * grid); };
            straight[b] += miss (o.finest / 24.0); thirds[b] += miss (1.0 / 3); sixths[b] += miss (1.0 / 6);
            if (const double in24 = s.at - (double) b; in24 > 0.1 && in24 < 0.93) inside[b].push_back (in24);
        }
        for (size_t b = 0; b < triplets.size(); ++b)
        {
            const auto& at = inside[b];
            const bool both = at.size() == 2 && std::abs (at[0] - 1.0 / 3) < 0.07 && std::abs (at[1] - 2.0 / 3) < 0.07 && thirds[b] < straight[b] * 0.5;
            const bool swung = at.size() == 1 && std::abs (at[0] - 2.0 / 3) < 0.035;
            triplets[b] = both || swung || (! at.empty() && sixths[b] < 0.012 && straight[b] > 0.04);
        }
    }
    const auto toGrid = [&] (double beats, bool plainer)
    {
        const auto b = (size_t) juce::jlimit (0, (int) triplets.size() - 1, (int) std::floor (beats + 1.0e-6));
        double best = std::round (beats * 24 / o.finest) * o.finest;
        if (triplets[b])
        {
            best = b * 24.0 + std::round ((beats - (double) b) * 3) * 8;
            if (const double sixth = b * 24.0 + std::round ((beats - (double) b) * 6) * 4; std::abs (sixth / 24 - beats) < 0.012) best = sixth;
        }
        else if (plainer && best / 12 != std::round (best / 12))         // off the eighths: only if it is clearly closer there
            if (const double eighth = std::round (beats * 2) * 12; std::abs (eighth / 24 - beats) < std::abs (best / 24 - beats) + 0.05) best = eighth;
        return juce::jlimit (0, last, (int) best);
    };

    page.start.resize (in.size()); page.end.resize (in.size()); page.staffOf.resize (in.size(), 0);
    int previous = -1;
    for (auto& s : onsets)
    {
        int at = toGrid (s.at, s.loose);
        if (at <= previous) at = juce::jmax (previous, toGrid (s.at, false));       // two quick notes stay apart where they can
        previous = at;
        for (const int i : s.notes) page.start[(size_t) i] = juce::jmin (at, last - o.finest);
    }

    int low = 127, high = 0;
    for (auto& n : in) { low = juce::jmin (low, n.pitch); high = juce::jmax (high, n.pitch); }
    auto staff = o.staff;
    if (staff == Staff::automatic) staff = in.empty() ? Staff::treble : low < 55 && high >= 64 ? Staff::grand : high < 60 || (low < 50 && high < 65) ? Staff::bass : Staff::treble;
    page.staves = staff == Staff::grand ? std::vector<Staff> { Staff::treble, Staff::bass } : std::vector<Staff> { staff };
    if (staff == Staff::grand) for (size_t i = 0; i < in.size(); ++i) page.staffOf[i] = in[i].pitch < 60;
    // A played chord that one hand can reach stays on one staff.
    if (staff == Staff::grand)
        for (auto& s : onsets)
        {
            int bottom = 127, top = 0, sum = 0;
            bool loose = true;
            for (const int i : s.notes) { bottom = juce::jmin (bottom, in[(size_t) i].pitch); top = juce::jmax (top, in[(size_t) i].pitch); sum += in[(size_t) i].pitch; loose = loose && played[(size_t) i]; }
            if (! loose || bottom >= 60 || top < 60 || top - bottom > 12) continue;
            const bool high = sum >= 60 * (int) s.notes.size();
            if (high ? bottom >= 55 : top <= 64) for (const int i : s.notes) page.staffOf[(size_t) i] = ! high;
        }

    for (size_t i = 0; i < in.size(); ++i)
    {
        const double end = o.offset + in[i].start + in[i].length;
        int until = toGrid (end, played[i]);
        if (std::abs (end * 24 - until) > 0.7)
        {
            // Fingers overlap a little: a note held just past the next one ends there.
            for (size_t j = 0; j < in.size(); ++j)
                if (const double over = end * 24 - page.start[j]; page.staffOf[j] == page.staffOf[i] && page.start[j] > page.start[i] && over > 0 && over <= juce::jmin (6.0, in[i].length * 6)) until = page.start[j];
        }
        const auto b = (size_t) juce::jlimit (0, (int) triplets.size() - 1, page.start[i] / quarter);
        page.end[i] = juce::jlimit (page.start[i] + (triplets[b] ? 4 : drums ? juce::jmax (6, o.finest) : o.finest), juce::jmax (last, page.start[i] + 1), until);
        if (triplets[b] && page.end[i] / quarter == (int) b && (page.end[i] - (int) b * quarter) % 4 != 0) page.end[i] = (int) b * quarter + ((page.end[i] - (int) b * quarter + 3) / 4) * 4;
        page.end[i] = juce::jmin (page.end[i], last);
    }
    // Drum hits ring for as long as they like; what is written is the time to the next one, at most a beat.
    if (drums)
        for (size_t i = 0; i < in.size(); ++i)
        {
            int next = (page.start[i] / quarter + 1) * quarter;
            for (size_t j = 0; j < in.size(); ++j) if (page.start[j] > page.start[i]) next = juce::jmin (next, page.start[j]);
            page.end[i] = juce::jmax (page.start[i] + 3, next);
        }

    // Notes of a chord let go at about the same time are written the same length: the middle one's.
    if (! drums)
        for (auto& s : onsets)
            for (int st = 0; st < (int) page.staves.size(); ++st)
            {
                std::vector<int> list;
                for (const int i : s.notes) if (page.staffOf[(size_t) i] == st && played[(size_t) i]) list.push_back (i);
                if (list.size() < 2) continue;
                const auto endOf = [&] (int i) { return in[(size_t) i].start + in[(size_t) i].length; };
                std::sort (list.begin(), list.end(), [&] (int a, int b) { return endOf (a) < endOf (b); });
                if (endOf (list.back()) - endOf (list.front()) > juce::jmax (0.7, in[(size_t) list.back()].length * 0.35)) continue;
                const int until = page.end[(size_t) list[list.size() / 2]];
                for (const int i : list) page.end[(size_t) i] = until;
            }

    struct Group { int start, end; std::vector<int> notes; };
    page.bars.resize ((size_t) bars);
    for (int b = 0; b < bars; ++b) { page.bars[(size_t) b].start = b * bar; page.bars[(size_t) b].length = bar; }

    for (int s = 0; s < (int) page.staves.size(); ++s)
    {
        std::map<std::tuple<int, int, int>, Group> found;           // notes that start and end together are one chord
        for (int i = 0; i < count; ++i)
            if (page.staffOf[(size_t) i] == s)
            {
                auto& g = found[{ page.start[(size_t) i], -page.end[(size_t) i], pin (i) }];
                g.start = page.start[(size_t) i]; g.end = page.end[(size_t) i]; g.notes.push_back (i);
            }
        const auto top = [&] (const Group& g) { int p = 0; for (const int i : g.notes) p = juce::jmax (p, in[(size_t) i].pitch); return p; };
        std::vector<Group> voices[2];
        std::vector<Group> all;
        for (auto& [_, g] : found) all.push_back (g);
        const auto fixed = [&] (const Group& g) { return pin (g.notes.front()); };
        const bool manual = std::any_of (all.begin(), all.end(), fixed);
        if (manual)
        {
            // Reserve explicit intervals before fitting unassigned groups around them.
            const auto add = [&] (int v, const Group& g)
            {
                auto& line = voices[v];
                auto pos = std::lower_bound (line.begin(), line.end(), g.start, [] (const Group& x, int tick) { return x.start < tick; });
                if (pos != line.end() && pos->start == g.start)
                {
                    pos->notes.insert (pos->notes.end(), g.notes.begin(), g.notes.end());
                    if (pos->end != g.end) ++page.tight;
                    pos->end = std::max (pos->end, g.end);
                }
                else line.insert (pos, g);
            };
            for (auto& g : all) if (fixed (g)) add (fixed (g) - 1, g);
            for (auto& g : all) if (! fixed (g))
            {
                const auto cost = [&] (int v)
                {
                    int total = 0;
                    for (auto& other : voices[v])
                    {
                        if (other.start >= g.end) break;
                        if (other.end <= g.start) continue;
                        total += other.start == g.start && other.end == g.end ? 1 : (fixed (other) ? 100 : 10);
                    }
                    return total;
                };
                add (cost (0) <= cost (1) ? 0 : 1, g);
            }
            for (auto& line : voices)
                for (size_t i = 1; i < line.size(); ++i)
                    if (line[i-1].end > line[i].start) { line[i-1].end = line[i].start; ++page.tight; }
        }
        else for (size_t i = 0; i < all.size();)
        {
            size_t to = i;
            while (to < all.size() && all[to].start == all[i].start) ++to;
            std::vector<Group> here (all.begin() + (long) i, all.begin() + (long) to);
            std::sort (here.begin(), here.end(), [&] (auto& a, auto& b) { return top (a) > top (b); });
            while (here.size() > 2)                             // a hand writes two parts on a staff, not three
            {
                auto g = here.back(); here.pop_back();
                here.back().notes.insert (here.back().notes.end(), g.notes.begin(), g.notes.end());
                here.back().end = juce::jmax (here.back().end, g.end);
                ++page.tight;
            }
            const auto free = [&] (int v) { return voices[v].empty() || voices[v].back().end <= here[0].start; };
            if (here.size() == 2)
            {
                for (int v : { 0, 1 }) if (! free (v)) { voices[v].back().end = here[0].start; ++page.tight; }
                voices[0].push_back (here[0]); voices[1].push_back (here[1]);
            }
            else if (free (0) && free (1) && ! voices[0].empty() && ! voices[1].empty() && voices[1].back().end > here[0].start / bar * bar
                     && top (here[0]) < top (voices[0].back()) && std::abs (top (here[0]) - top (voices[1].back())) < std::abs (top (here[0]) - top (voices[0].back())))
                voices[1].push_back (here[0]);                  // the lower part goes on
            else if (free (0) && (free (1) || top (here[0]) >= top (voices[1].back()))) voices[0].push_back (here[0]);
            else if (! free (0) && free (1) && top (here[0]) < top (voices[0].back())) voices[1].push_back (here[0]);
            else if (free (1) && ! free (0))
            {
                // The new note is above the one still held, so the held one becomes the lower part.
                auto held = voices[0].back();
                if (voices[1].empty() || voices[1].back().end <= held.start) { voices[0].pop_back(); voices[1].push_back (held); voices[0].push_back (here[0]); }
                else voices[1].push_back (here[0]);
            }
            else { const int v = free (0) ? 0 : 1; if (! free (v)) { voices[v].back().end = here[0].start; ++page.tight; } voices[v].push_back (here[0]); }
            i = to;
        }

        // How long a played note was held is a matter of touch, so it gets the length near it that reads best: fewest ties and rests.
        const auto symbols = [&] (int a, int z, bool rest)
        {
            int n = 0;
            while (a < z)
            {
                const int from = a / bar * bar, until = juce::jmin (z, from + bar);
                std::vector<bool> trips (page.groups.size(), false);
                if (simple) for (size_t i = 0; i < trips.size(); ++i) trips[i] = triplets[(size_t) (from / quarter) + i];
                n += rest && a == from && until == from + bar ? 1 : (int) fill (a - from, until - from, page.groups, trips, rest).size();
                a = until;
            }
            return n;
        };
        if (! drums)
            for (auto& voice : voices)
                for (size_t i = 0; i < voice.size(); ++i)
                {
                    auto& g = voice[i];
                    if (! std::all_of (g.notes.begin(), g.notes.end(), [&] (int n) { return played[(size_t) n]; })) continue;
                    const int next = i + 1 < voice.size() ? voice[i + 1].start : last, barEnd = (g.end - 1) / bar * bar + bar, limit = juce::jmin (next, barEnd);
                    const int length = g.end - g.start, was = g.end;
                    double least = 1.0e9;
                    for (int end = g.start + 1; end <= limit; ++end)
                    {
                        const auto b = (size_t) (end / quarter);
                        if (end != was && end != limit && (end % quarter == 0 ? false : triplets[b] ? end % 8 != 0 : end % o.finest != 0)) continue;
                        const int by = end - was;
                        if (by > juce::jmin (24, juce::jmax (10, length / 2)) || -by > length / 4) continue;
                        const double cost = symbols (g.start, end, false) + symbols (end, limit, true) + std::abs (by) / 24.0 * 1.5;
                        if (cost < least - 1.0e-6) { least = cost; g.end = end; }
                    }
                    for (const int n : g.notes) page.end[(size_t) n] = g.end;
                }

        for (int v = 0; v < 2; ++v)
            for (auto& b : page.bars)
            {
                const int from = b.start, until = b.start + b.length;
                const size_t firstBeat = (size_t) (from / quarter);
                std::vector<bool> trips (page.groups.size(), false);
                if (simple) for (size_t i = 0; i < trips.size(); ++i) trips[i] = triplets[firstBeat + i];

                std::vector<const Group*> here;
                for (auto& g : voices[v]) if (g.start < until && g.end > from) here.push_back (&g);
                if (here.empty())
                {
                    // The other part may have the bar to itself.
                    if (v == 0 && std::none_of (voices[1].begin(), voices[1].end(), [&] (auto& g) { return g.start < until && g.end > from; })) { Piece p; p.staff = s; p.start = from; p.whole = true; p.value = { 96, 0, false }; b.pieces.push_back (p); }
                    continue;
                }
                int at = from;
                const auto put = [&] (int a, int z, const Group* g)
                {
                    int place = a;
                    for (auto& value : fill (a - from, z - from, page.groups, trips, g == nullptr))
                    {
                        Piece p;
                        p.staff = s; p.voice = v; p.start = place; p.value = value;
                        if (g != nullptr) { p.notes = g->notes; p.tied = place + value.ticks() < g->end; }
                        if (value.triplet) p.tuplet = (place - from) / quarter;
                        place += value.ticks();
                        b.pieces.push_back (p);
                    }
                    at = z;
                };
                for (auto* g : here)
                {
                    if (g->start > at) put (at, g->start, nullptr);
                    put (juce::jmax (from, g->start), juce::jmin (until, g->end), g);
                }
                if (at < until) put (at, until, nullptr);
            }
    }

    // Beams: notes shorter than a quarter inside one beat; in 4/4 four plain eighths go together.
    for (auto& b : page.bars)
    {
        const auto beatAt = [&] (int tick) { int at = b.start, i = 0; for (const int g : page.groups) { if (tick < at + g) break; at += g; ++i; } return i; };
        int number = 0;
        for (int s = 0; s < (int) page.staves.size(); ++s)
            for (int v = 0; v < 2; ++v)
            {
                std::vector<Piece*> list;
                for (auto& p : b.pieces) if (p.staff == s && p.voice == v) list.push_back (&p);
                std::vector<bool> plain (page.groups.size() + 1, true);         // beats of nothing but eighths
                for (auto* p : list) if (p->rest() || p->value.base != 12 || p->value.dots > 0 || p->value.triplet) plain[(size_t) beatAt (p->start)] = false;
                Piece* before = nullptr;
                for (auto* p : list)
                {
                    const bool can = ! p->rest() && p->value.flags() > 0;
                    if (can && before != nullptr)
                    {
                        const int x = beatAt (before->start), y = beatAt (p->start);
                        if (before->end() == p->start && (x == y || (page.groups.size() == 4 && o.unit == 4 && x / 2 == y / 2 && plain[(size_t) x] && plain[(size_t) y])))
                        {
                            if (before->beam < 0) before->beam = number++;
                            p->beam = before->beam;
                        }
                    }
                    before = can ? p : nullptr;
                }
            }
    }
    return page;
}

//==============================================================================
const std::vector<Mark>& marks()
{
    static const std::vector<Mark> list { { "staccato", "Staccato: short, about half", 0.5, 1 }, { "staccatissimo", "Staccatissimo: very short", 0.25, 1 }, { "tenuto", "Tenuto: held for its full length", 1, 1 },
                                          { "accent", "Accent: louder than its neighbors", 1, 1.2 }, { "marcato", "Marcato: loud and a little short", 0.75, 1.35 } };
    return list;
}
static double shorter (const var& n)    { double by = 1; for (auto& m : marks()) if (isMarked (n, m.id)) by = juce::jmin (by, m.length); return by; }
static double number (const var& o, const char* key, double fallback)    { const auto v = o[key]; return v.isVoid() ? fallback : (double) v; }

bool isMarked (const var& note, const String& id)
{
    if (auto* list = note["marks"].getArray()) for (auto& m : *list) if (m.toString() == id) return true;
    return false;
}
double lengthOf (const var& note)
{
    const double sounds = number (note, "duration", 0.25), written = number (note, "written", 0);
    return written > 0 && std::abs (written * shorter (note) - sounds) < 0.02 ? written : sounds;       // changed in the piano roll since
}
void setWritten (const var& note, double length)
{
    auto* o = note.getDynamicObject();
    const double by = shorter (note);
    o->setProperty ("duration", length * by);
    if (by < 1) o->setProperty ("written", length); else o->removeProperty ("written");
}
void mark (const var& note, const String& id, bool on)
{
    if (isMarked (note, id) == on) return;
    const double length = lengthOf (note);
    juce::Array<var> list;
    if (auto* now = note["marks"].getArray()) list = *now;
    if (on) list.add (id); else list.removeFirstMatchingValue (id);
    auto* o = note.getDynamicObject();
    if (list.isEmpty()) o->removeProperty ("marks"); else o->setProperty ("marks", list);
    for (auto& m : marks()) if (id == m.id) o->setProperty ("velocity", juce::jlimit (0.02, 1.0, number (note, "velocity", 0.8) * (on ? m.loud : 1 / m.loud)));
    setWritten (note, length);
}

const std::vector<Dynamic>& dynamics()
{
    static const std::vector<Dynamic> list { { "ppp", 0.2 }, { "pp", 0.32 }, { "p", 0.45 }, { "mp", 0.58 }, { "mf", 0.7 }, { "f", 0.82 }, { "ff", 0.92 }, { "fff", 1.0 } };
    return list;
}
static double levelOf (const String& id)    { for (auto& d : dynamics()) if (id == d.id) return d.level; return 0.8; }

double levelAt (const var& score, double beat)
{
    double level = 0.8, since = -1;
    const auto* written = score["dynamics"].getArray();
    const auto* swells = score["hairpins"].getArray();
    if (written != nullptr)
        for (auto& d : *written) if (const double at = number (d, "at", 0); at <= beat + 1.0e-6 && at >= since) { since = at; level = levelOf (d["mark"].toString()); }
    if (swells == nullptr) return level;

    std::vector<var> inOrder (swells->begin(), swells->end());
    std::sort (inOrder.begin(), inOrder.end(), [] (auto& a, auto& b) { return number (a, "from", 0) < number (b, "from", 0); });
    for (auto& h : inOrder)
    {
        const double from = number (h, "from", 0), to = number (h, "to", 0);
        if (from > beat || to <= from || to < since - 1.0e-6) continue;
        // It leads to the next dynamic, or else one step up or down.
        double goal = -1, soonest = 1.0e9;
        if (written != nullptr) for (auto& d : *written) if (const double at = number (d, "at", 0); at > from + 1.0e-6 && at <= to + 1.0 && at < soonest) { soonest = at; goal = levelOf (d["mark"].toString()); }
        if (goal < 0) goal = juce::jlimit (0.15, 1.0, level + (h["kind"] == "dim" ? -0.13 : 0.13));
        if (since > from + 1.0e-6) continue;                                                              // a mark inside it already took over
        level += (goal - level) * juce::jlimit (0.0, 1.0, (beat - from) / (to - from));
    }
    return level;
}

//==============================================================================
struct Quality { const char* id; juce::Array<int> tones; };
static const std::vector<Quality>& qualities()
{
    static const std::vector<Quality> list { { "", { 0, 4, 7 } }, { "m", { 0, 3, 7 } }, { "7", { 0, 4, 7, 10 } }, { "maj7", { 0, 4, 7, 11 } }, { "m7", { 0, 3, 7, 10 } }, { "dim", { 0, 3, 6 } },
                                             { "m7b5", { 0, 3, 6, 10 } }, { "dim7", { 0, 3, 6, 9 } }, { "aug", { 0, 4, 8 } }, { "sus4", { 0, 5, 7 } }, { "sus2", { 0, 2, 7 } }, { "6", { 0, 4, 7, 9 } } };
    return list;
}
static const juce::Array<int>& tonesOf (const String& q)    { for (auto& i : qualities()) if (q == i.id) return i.tones; return qualities().front().tones; }

Chord chordOf (const std::vector<std::pair<int, double>>& list)
{
    double weight[12] {}, all = 0;
    int bass = 999;
    for (auto& [pitch, w] : list) { weight[wrap (pitch, 12)] += w; all += w; bass = juce::jmin (bass, pitch); }
    if (all <= 0) return {};

    Chord best;
    double top = 0;
    for (int root = 0; root < 12; ++root)
        for (auto& q : qualities())
        {
            double inside = 0;
            int heard = 0;
            for (const int t : q.tones) { inside += weight[(root + t) % 12]; heard += weight[(root + t) % 12] > all * 0.04; }
            if (weight[root] <= 0 || heard < 3 || heard < q.tones.size() - (q.tones.size() > 3 ? 0 : 0)) continue;      // every note of it must be there
            const double score = inside / all - 0.03 * q.tones.size() + (wrap (bass, 12) == root ? 0.08 : 0) - (String (q.id).startsWith ("sus") || String (q.id) == "6" ? 0.05 : 0);
            if (inside / all > 0.74 && score > top) { top = score; best = { root, wrap (bass, 12), q.id }; }
        }
    return best;
}
static String shown (const String& quality)    { return quality.replace ("m7b5", String ("m7") + String::charToString (0x266d) + "5").replace ("dim", String::charToString (0xb0)).replace ("aug", "+"); }
String name (const Chord& c, const Key& key)
{
    if (! c.found()) return {};
    return spell (60 + c.root, key).sign() + shown (c.quality) + (c.bass >= 0 && c.bass != c.root ? "/" + spell (60 + c.bass, key).sign() : String());
}
String roman (const Chord& c, const Key& key)
{
    if (! c.found() || ! key.known()) return {};
    static const char* numerals[] { "I", "II", "III", "IV", "V", "VI", "VII" };
    const auto home = spell (60 + key.root, key), here = spell (60 + c.root, key);
    const int degree = wrap (here.step - home.step, 7);
    static constexpr int major[] { 0, 2, 4, 5, 7, 9, 11 }, minor[] { 0, 2, 3, 5, 7, 8, 10 };
    int off = wrap (c.root - key.root, 12) - (key.minorish() ? minor : major)[degree];
    if (off > 6) off -= 12;
    if (off < -6) off += 12;
    String n (numerals[degree]);
    if (c.quality.startsWith ("m") && ! c.quality.startsWith ("maj")) n = n.toLowerCase();
    if (c.quality.startsWith ("dim")) n = n.toLowerCase();
    String rest = c.quality.startsWith ("maj") ? c.quality : c.quality == "m7b5" ? String::charToString (0xf8) + "7" : c.quality.startsWith ("m") ? c.quality.substring (1) : shown (c.quality);
    return (off < 0 ? String::charToString (0x266d) : off > 0 ? String::charToString (0x266f) : String()) + n + rest;
}

std::vector<Named> chords (const std::vector<In>& in, const Page& page)
{
    std::vector<Named> list;
    const auto within = [&] (int from, int to)
    {
        std::vector<std::pair<int, double>> notes;
        for (size_t i = 0; i < in.size(); ++i)
            if (const int held = juce::jmin (to, page.end[i]) - juce::jmax (from, page.start[i]); held > 0)
                notes.push_back ({ in[i].pitch, held * (page.start[i] == from ? 1.5 : 1.0) });        // the note on the beat counts for more
        return chordOf (notes);
    };
    for (auto& b : page.bars)
    {
        const int half = b.start + (page.groups.size() == 4 ? b.length / 2 : b.length);
        const auto first = half < b.start + b.length ? within (b.start, half) : Chord(), second = half < b.start + b.length ? within (half, b.start + b.length) : Chord();
        if (first.found() && second.found() && (first.root != second.root || first.quality != second.quality))
        {
            list.push_back ({ b.start / 24.0, first });
            list.push_back ({ half / 24.0, second });
        }
        else if (const auto whole = within (b.start, b.start + b.length); whole.found()) list.push_back ({ b.start / 24.0, whole });
        else { if (first.found()) list.push_back ({ b.start / 24.0, first }); if (second.found()) list.push_back ({ half / 24.0, second }); }
    }
    return list;
}

std::vector<Next> after (const Chord& c, const Key& key)
{
    if (! key.known()) return {};
    // Degrees counted from 0. The usual moves of tonal harmony; every one of them is only a suggestion.
    static const std::map<int, std::vector<int>> moves { { 0, { 3, 4, 5, 1 } }, { 1, { 4, 6 } }, { 2, { 5, 3 } }, { 3, { 4, 0, 1 } }, { 4, { 0, 5, 3 } }, { 5, { 3, 1, 4 } }, { 6, { 0, 2 } } };
    const bool minor = key.minorish();
    static constexpr int majorTones[] { 0, 2, 4, 5, 7, 9, 11 }, minorTones[] { 0, 2, 3, 5, 7, 8, 10 };
    static const char* majorQ[] { "", "m", "m", "", "", "m", "dim" };
    static const char* minorQ[] { "m", "dim", "", "m", "", "", "" };             // V is major in minor keys, for its leading note
    const auto* tones = minor ? minorTones : majorTones;
    int degree = -1;
    if (c.found()) for (int d = 0; d < 7; ++d) if (wrap (key.root + tones[d], 12) == c.root) degree = d;

    std::vector<Next> list;
    const auto found = moves.find (degree);
    for (const int d : found != moves.end() ? found->second : std::vector<int> { 0, 3, 4 })
    {
        Next n;
        n.chord = { wrap (key.root + tones[d], 12), -1, minor ? minorQ[d] : majorQ[d] };
        n.chord.bass = n.chord.root;
        n.roman = roman (n.chord, key);
        n.name = notation::name (n.chord, key);
        n.why = d == 0 ? "Home: sounds finished" : d == 4 ? "Pulls strongly back home" : d == 3 ? "Opens up, a step away from home" : d == 5 ? (minor ? "A brighter turn" : "Home's darker relative")
              : d == 1 ? "Leads to the V chord" : d == 6 ? (minor ? "Rises back to home" : "Leans on home") : "A softer step along the way";
        int root = 48 + n.chord.root;
        if (root > 55) root -= 12;
        for (const int t : tonesOf (n.chord.quality)) n.pitches.push_back (root + 12 + t);
        list.push_back (n);
    }
    return list;
}

//==============================================================================
std::vector<Finding> check (const std::vector<In>& in, const Page& page, const Key& key, bool drums)
{
    std::vector<Finding> list;
    int loose = 0, firstLoose = -1;
    const double offset = page.start.empty() ? 0 : 0;
    juce::ignoreUnused (offset);

    // The top line of each staff, in order.
    std::vector<std::vector<int>> lines (page.staves.size());
    std::vector<int> order (in.size());
    std::iota (order.begin(), order.end(), 0);
    std::sort (order.begin(), order.end(), [&] (int a, int b) { return std::pair (page.start[(size_t) a], -in[(size_t) a].pitch) < std::pair (page.start[(size_t) b], -in[(size_t) b].pitch); });
    for (const int i : order)
    {
        auto& line = lines[(size_t) page.staffOf[(size_t) i]];
        if (line.empty() || page.start[(size_t) line.back()] != page.start[(size_t) i]) line.push_back (i);
    }
    const auto say = [&] (int i) { return spell (in[(size_t) i].pitch, key).sign(); };
    const auto beatOf = [&] (int i) { return page.start[(size_t) i] / 24.0; };
    // The clip may start inside a bar; the first note says by how much the page's ticks are ahead.
    double ahead = 0;
    if (! in.empty()) { double sum = 0; for (size_t i = 0; i < in.size(); ++i) sum += page.start[i] / 24.0 - in[i].start; ahead = std::round (sum / (double) in.size() * 24) / 24; }
    for (const int i : order)
        if (std::abs (in[(size_t) i].start + ahead - beatOf (i)) > 0.03) { ++loose; if (firstLoose < 0) firstLoose = i; }

    if (loose > 0)
        list.push_back ({ "Rhythm", String (loose) + (loose == 1 ? " note is" : " notes are") + " played a little off the beat. The page shows the nearest rhythm.", firstLoose, beatOf (firstLoose), "Line up", -1 });
    if (page.tight > 0) list.push_back ({ "Rhythm", "More than two parts overlap on one staff, so some held notes are drawn shorter than they sound.", -1, 0, {}, -1 });
    if (drums || in.empty()) return list;
    if (! key.known())
    {
        list.push_back ({ "Key", "Choose a key above to check notes against it and get chord ideas.", -1, 0, {}, -1 });
        return list;
    }

    for (auto& line : lines)
        for (size_t n = 0; n < line.size(); ++n)
        {
            const int i = line[n], pitch = in[(size_t) i].pitch;
            const int before = n > 0 ? in[(size_t) line[n - 1]].pitch : -99, next = n + 1 < line.size() ? in[(size_t) line[n + 1]].pitch : -99;
            if (before > 0 && std::abs (pitch - before) > 12)
                list.push_back ({ "Melody", "A leap of more than an octave, from " + say (line[n - 1]) + " to " + say (i) + ". Hard to sing; an octave closer flows better.", i, beatOf (i), "Move closer", pitch > before ? pitch - 12 : pitch + 12 });
            const int above = wrap (pitch - key.root, 12);
            if (above == 11 && key.contains (pitch) && next > 0 && std::abs (next - pitch) > 4 && page.end[(size_t) i] - page.start[(size_t) i] >= quarter)
                list.push_back ({ "Melody", say (i) + " is the leading note. It wants to rise to " + spell (pitch + 1, key).sign() + ", but leaps away.", i, beatOf (i), {}, -1 });
        }

    for (const int i : order)
    {
        const int pitch = in[(size_t) i].pitch;
        if (key.contains (pitch)) continue;
        // Fine as they are: a note sliding between neighbors a half step away, and the raised 6th and 7th of a minor key.
        const auto& line = lines[(size_t) page.staffOf[(size_t) i]];
        const auto at = std::find (line.begin(), line.end(), i);
        const int before = at != line.end() && at != line.begin() ? in[(size_t) *(at - 1)].pitch : -99, next = at != line.end() && at + 1 != line.end() ? in[(size_t) *(at + 1)].pitch : -99;
        if (std::abs (pitch - before) <= 1 && std::abs (next - pitch) <= 1) continue;
        if (key.scale == "minor" && wrap (pitch - key.root, 12) == 11) continue;
        const int fix = key.nearest (pitch);
        list.push_back ({ "Key", say (i) + " isn't in " + key.name() + ". Keep it if you like the color, or use " + spell (fix, key).sign() + ".", i, beatOf (i), "Change to " + spell (fix, key).sign(), fix });
    }

    // The outer parts moving in the same direction at the same fifth or octave.
    std::vector<std::pair<int, int>> pairs;
    for (size_t a = 0; a < order.size();)
    {
        size_t z = a;
        while (z < order.size() && page.start[(size_t) order[z]] == page.start[(size_t) order[a]]) ++z;
        if (z - a >= 2) pairs.push_back ({ order[a], order[z - 1] });
        a = z;
    }
    for (size_t p = 1; p < pairs.size(); ++p)
    {
        const auto [t0, b0] = pairs[p - 1]; const auto [t1, b1] = pairs[p];
        const int wide = in[(size_t) t1].pitch - in[(size_t) b1].pitch, was = in[(size_t) t0].pitch - in[(size_t) b0].pitch, moved = in[(size_t) t1].pitch - in[(size_t) t0].pitch;
        if (moved != 0 && wide == was && wide > 0 && (wide % 12 == 7 || wide % 12 == 0) && page.start[(size_t) t1] <= juce::jmax (page.end[(size_t) t0], page.end[(size_t) b0]))
            list.push_back ({ "Harmony", String (wide % 12 == 7 ? "Parallel fifths" : "Parallel octaves") + ": the outer parts move together, so they sound like one. Usual in rock; avoided in choral writing.", t1, beatOf (t1), {}, -1 });
    }

    if (! lines.empty() && ! lines[0].empty())
    {
        const int i = lines[0].back(), above = wrap (in[(size_t) i].pitch - key.root, 12);
        if (above != 0 && above != 7 && above != (key.minorish() ? 3 : 4))
            list.push_back ({ "Melody", "It ends on " + say (i) + ", which sounds unfinished. For an ending, land on " + spell (60 + key.root, key).sign() + ", the home note.", i, beatOf (i), {}, -1 });
    }
    std::stable_sort (list.begin(), list.end(), [] (auto& a, auto& b) { return a.beat < b.beat; });
    return list;
}
}
