#pragma once
#include "Notation.h"
#include "SongFile.h"

// Generated only when rebuilding a MIDI clip. Never writes back into the score.
namespace performance38
{
using juce::String;
struct Style
{
    const char* id;
    const char* name;
    double jitterMs, release, breathMs, connectionMs, accent;
};
inline constexpr Style styles[] {
    {"off","As written",0,1,0,0,0},
    {"auto","Auto",0,1,0,0,0},
    {"strings","Strings",9,.95,18,18,.09},
    {"wind","Woodwinds",7,.90,72,6,.10},
    {"brass","Brass",8,.86,90,3,.15},
    {"keys","Piano",6,.94,12,0,.11},
    {"pluck","Plucked",5,.82,8,0,.12},
    {"drums","Percussion",4,1,0,0,.13}
};
inline int styleIndex (const String& id)
{
    for (int i=0; i<(int) std::size(styles); ++i) if (id == styles[i].id) return i;
    return 0;
}
inline int automatic (const String& instrument)
{
    if (instrument=="strings" || instrument=="violin" || instrument=="viola" || instrument=="cello" || instrument=="contrabass" || instrument=="pad") return 2;
    if (instrument=="sax" || instrument=="flute" || instrument=="oboe" || instrument=="clarinet" || instrument=="bassoon") return 3;
    if (instrument=="trumpet" || instrument=="horn" || instrument=="trombone" || instrument=="tuba") return 4;
    if (instrument=="pluck" || instrument=="harp" || instrument=="bass" || instrument=="guitar") return 6;
    if (instrument=="drums" || instrument=="xylophone") return 7;
    return 5;
}
struct Event
{
    double at, length, velocity;
    int pitch;
};
inline std::vector<Event> play (const juce::var& clip, const String& instrument, double secondsPerBeat, double beats)
{
    const auto* notes = clip["notes"].getArray();
    std::vector<Event> result;
    if (! notes || beats <= 0) return result;
    const auto score = clip["score"];
    int mode = styleIndex (score["performance"].toString());
    if (mode == 1) mode = automatic (instrument);
    const auto style = styles[mode];
    const double amount = mode ? juce::jlimit (0.,1.,SongFile::number(score,"feel",.65)) : 0.;
    const double ms = .001 / std::max (.001,secondsPerBeat);
    const auto seed = (unsigned) clip["id"].toString().hashCode();
    std::map<int,std::set<double>> onsets;
    std::map<int,std::set<double>> repeats;
    result.reserve ((size_t) notes->size());
    for (auto& n : *notes)
    {
        Event e { SongFile::number(n,"start",0), SongFile::number(n,"duration",.25), SongFile::number(n,"velocity",.8),
                  juce::jlimit (0,127,juce::roundToInt (SongFile::number(n,"pitch",60))) };
        result.push_back (e);
        if (amount > 0)
        {
            onsets[(int)n["scoreVoice"]].insert(e.at);
            repeats[e.pitch].insert(e.at);
        }
    }
    if (amount == 0) return result;
    // Chord tones share the same timing displacement. Bound by neighbouring
    // attacks so even rapid tuplets keep their original order.
    std::map<double,double> shifted;
    for (auto& e : result) shifted[e.at] = e.at;
    for (auto it = shifted.begin(); it != shifted.end(); ++it)
    {
        double t = it->first;
        if (t <= 0 || t >= beats) continue;
        double before = it == shifted.begin() ? 0. : std::prev(it)->first;
        double after = std::next(it) == shifted.end() ? beats : std::min(beats,std::next(it)->first);
        const double limit = std::min ({style.jitterMs*ms, .2*(t-before), .2*(after-t)});
        it->second += amount * limit * std::sin (t*19.71 + (seed%1009)*.109);
    }
    for (size_t i = 0; i < result.size(); ++i)
    {
        auto& e = result[i];
        const auto n = (*notes)[(int)i];
        const double t = e.at;
        if (t < 0 || t >= beats) continue;
        const auto& line = onsets.at ((int)n["scoreVoice"]);
        const auto next = line.upper_bound(t);
        const bool hasNext = next != line.end() && *next < beats;
        bool joined = false, finish = false;
        double shape = 0;
        if (auto* slurs = score["slurs"].getArray())
            for (auto& span : *slurs)
            {
                const double a = span["from"], b = span["to"];
                if (b <= a || t < a-1.e-5 || t > b+1.e-5) continue;
                joined = hasNext && *next <= b+1.e-5;
                finish = std::abs(t-b)<1.e-5;
                shape = .09*std::sin (juce::MathConstants<double>::pi*(t-a)/(b-a)) - (finish ? .065 : 0.);
                break;
            }
        const double pulse = std::abs(t-std::round(t)) < .001 ? .32 : -.32;
        const double variance = .029*std::sin (t*13.17 + e.pitch*.57 + (seed%997)*.11);
        // Score dynamics, hairpins, accents and short marks already affect
        // the source events. Only contour the performed result here.
        e.velocity = juce::jlimit (1./127.,1.,e.velocity*(1.+amount*(shape+style.accent*pulse+variance)));
        e.at = shifted.at(t);
        const bool shortMark = notation::isMarked(n,"staccato") || notation::isMarked(n,"staccatissimo") || notation::isMarked(n,"marcato");
        const bool held = notation::isMarked(n,"tenuto");
        double target = e.length;
        if (! shortMark && ! held && mode != 7)
        {
            target *= style.release;
            if (joined && std::abs (*next-t-e.length) <= std::min (.08, .2*e.length))
                target = shifted.at(*next)-e.at + style.connectionMs*ms;
            else if (finish || (hasNext && *next-t > e.length+.25))
                target = std::max (.55*e.length, target-style.breathMs*ms);
        }
        double end = beats;
        const auto& same = repeats.at(e.pitch);
        const auto again = same.upper_bound (t);
        if (again != same.end()) end = std::min (end,shifted.at(*again)-.001);
        e.length = std::min (std::max (.001,e.length+amount*(target-e.length)),std::max (.001,end-e.at));
    }
    return result;
}
}
