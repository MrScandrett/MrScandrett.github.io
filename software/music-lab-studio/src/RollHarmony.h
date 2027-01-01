#pragma once
#include "Notation.h"
#include <bitset>

// Use the score editor's spelling and chord vocabulary. The roll adds register
// information so suggestions can minimise movement between actual voices.
namespace rollHarmony
{
inline juce::String pitchName (int p, const notation::Key& key)
{
    if (! key.known()) return juce::MidiMessage::getMidiNoteName (p, true, true, 4);
    const auto spelled = notation::spell (p, key);
    return spelled.sign() + juce::String ((int) std::floor (spelled.step / 7.) - 1);
}

inline juce::String interval (int semitones)
{
    static const char* names[] { "Unison", "Minor 2nd", "Major 2nd", "Minor 3rd", "Major 3rd", "Perfect 4th",
        "Tritone", "Perfect 5th", "Minor 6th", "Major 6th", "Minor 7th", "Major 7th" };
    if (semitones < 12) return names[semitones];
    const int octaves = semitones / 12;
    return juce::String (octaves) + (octaves == 1 ? " octave" : " octaves")
        + (semitones % 12 ? " + " + juce::String (names[semitones % 12]).toLowerCase() : juce::String());
}

inline juce::String degreeLabel (int semitones, int index, const juce::String& scale)
{
    // Pentatonic scales skip degrees. Keep the parent scale numbering.
    if (scale == "major pentatonic") return juce::String (index + (index >= 3 ? 2 : 1));
    if (scale == "minor pentatonic") return juce::String (index + (index >= 4 ? 3 : index >= 1 ? 2 : 1));
    if (scale == "blues")
    {
        if (semitones == 6) return juce::String::charToString (0x266d) + "5";
        return juce::String (index + (index == 0 || index == 4 ? 1 : 2));
    }
    return juce::String (index + 1);
}

struct Reading
{
    juce::String title, detail, suggestion;
    std::bitset<12> tones;
    std::vector<int> next;
};

inline Reading analyse (std::vector<int> pitches, const notation::Key& key)
{
    Reading result;
    if (pitches.empty())
    {
        result.title = "Select notes or play the clip";
        result.detail = "Two notes show an interval. A stack shows a chord.";
        return result;
    }
    std::sort (pitches.begin(), pitches.end());
    std::vector<std::pair<int,double>> weighted;
    juce::StringArray labels;
    for (int p : pitches)
    {
        if (! result.tones.test (p % 12)) weighted.emplace_back (p, 1.);
        result.tones.set (p % 12);
        labels.add (pitchName (p, key));
    }
    result.detail = labels.joinIntoString ("  ");
    if (pitches.size() == 1)
    {
        result.title = result.detail;
        result.detail = key.known() ? key.name() : "Choose a scale to see degrees";
        return result;
    }
    if (pitches.size() == 2)
    {
        const int distance = pitches.back() - pitches.front();
        result.title = interval (distance);
        result.detail += "    " + juce::String (distance) + (distance == 1 ? " semitone" : " semitones");
        return result;
    }
    const auto chord = notation::chordOf (weighted);
    if (! chord.found() || weighted.size() > 4)
    {
        result.title = "Note group";
        return result;
    }
    result.title = notation::name (chord, key);
    if (chord.bass == chord.root)
    {
        if (chord.quality.isEmpty()) result.title += " major";
        else if (chord.quality == "m") result.title = result.title.dropLastCharacters (1) + " minor";
    }
    if (! key.known()) return result;
    result.title += "  (" + notation::roman (chord, key) + ")";
    if (key.tones().size() != 7) return result;
    const auto options = notation::after (chord, key);
    for (auto& option : options)
    {
        if (option.chord.root == chord.root || option.pitches.size() != 3) continue;
        if (! std::all_of (option.pitches.begin(), option.pitches.end(), [&] (int p) { return key.contains (p); })) continue;
        int best = 1000;
        for (int inversion = 0; inversion < 3; ++inversion)
            for (int octave = -6; octave <= 6; ++octave)
            {
                std::vector<int> trial;
                int motion = 0;
                for (int v = 0; v < 3; ++v)
                {
                    const int index = v + inversion;
                    int p = option.pitches[index % 3] + 12 * (octave + index / 3);
                    trial.push_back (p);
                    motion += std::abs (p - pitches[v * (pitches.size() - 1) / 2]);
                }
                if (trial.front() < 0 || trial.back() > 127 || motion >= best) continue;
                best = motion;
                result.next = trial;
            }
        juce::StringArray voices;
        for (size_t i = 0; i < result.next.size(); ++i)
        {
            const int p = result.next[i];
            const int by = p - pitches[i * (pitches.size() - 1) / 2];
            voices.add (pitchName (p, key) + (by == 0 ? " (=)" : (by > 0 ? " (+" : " (") + juce::String (by) + ")"));
        }
        auto named = option.chord;
        named.bass = result.next.front() % 12;
        result.suggestion = "Try " + notation::name (named, key) + "  (" + option.roman + ")    " + voices.joinIntoString ("  ");
        break;
    }
    return result;
}
}
