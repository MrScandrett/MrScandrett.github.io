#include "MusicXML.h"
#include "ScorePerformance.h"
#include "PatchPanel.h"
#include "SelfTest.h"
#include "AutomationPanel.h"
#include "SurfaceAutomation.h"
#include "MainView.h"
#include "TestTools.h"

/** Eight bars as someone played them, a little off the grid throughout. */
static const std::vector<notation::In>& playedTake()
{
    static const std::vector<notation::In> take { { 43, .085, 2.475 }, { 55, .971, 1.082 }, { 66, 1.932, 1.604 }, { 59, 1.958, 1.591 }, { 62, 1.972, 1.496 }, { 55, 2.487, 1.178 }, { 43, 3.358, .732 }, { 45, 3.982, 4.087 },
        { 57, 4.959, 1.108 }, { 64, 5.932, 2.091 }, { 60, 5.948, 2.167 }, { 67, 5.986, 1.939 }, { 57, 7.521, .61 }, { 47, 8.008, 2.679 }, { 59, 9.016, 1.036 }, { 66, 9.946, 1.508 }, { 62, 9.952, 1.547 }, { 69, 9.963, 1.273 },
        { 59, 10.473, 1.014 }, { 47, 10.936, .628 }, { 48, 11.462, 4.16 }, { 60, 12.431, 1.576 }, { 64, 13.872, 2.131 }, { 67, 13.88, 2.051 }, { 71, 13.889, 1.994 }, { 60, 14.935, 1.117 },
        { 43, 15.952, 2.62 }, { 55, 16.982, 1.186 }, { 66, 18.04, 1.396 }, { 59, 18.053, 1.45 }, { 62, 18.057, 1.27 }, { 55, 18.542, 1.035 }, { 43, 18.956, .692 }, { 45, 19.515, 4.528 }, { 57, 20.99, 1.161 },
        { 64, 22.012, 1.969 }, { 60, 22.018, 2.045 }, { 67, 22.062, 1.96 }, { 57, 23.024, 1.078 }, { 47, 23.987, 2.749 }, { 59, 24.99, 1.11 }, { 66, 25.993, 1.471 }, { 62, 26.006, 1.531 }, { 69, 26.02, .883 },
        { 59, 26.509, 1.033 }, { 47, 26.933, .635 }, { 48, 27.491, 4.333 }, { 60, 28.915, 1.075 }, { 67, 29.878, 2.132 }, { 64, 29.882, 2.16 }, { 71, 29.889, 2.044 }, { 60, 30.871, 1.197 } };
    return take;
}

/** Sheet music and theory on their own, then what the console does to the sound, then live takes and the new windows. */
static void testNotation()
{
    using namespace notation;
    const auto key = [] (int root, const char* scale) { Key k; k.root = root; k.scale = scale; return k; };
    const auto sharp = juce::String::charToString (0x266f), flat = juce::String::charToString (0x266d);
    const auto words = [&] (juce::String s) { return s.replace (sharp, "#").replace (flat, "b"); };

    juce::StringArray sigs;
    for (auto& [r, s] : { std::pair { 0, "major" }, std::pair { 7, "major" }, std::pair { 5, "major" }, std::pair { 3, "major" }, std::pair { 9, "minor" }, std::pair { 2, "dorian" }, std::pair { 7, "mixolydian" }, std::pair { 1, "minor" }, std::pair { 6, "major" }, std::pair { 0, "harmonic minor" } })
        sigs.add (juce::String (key (r, s).fifths()));
    report ("theory: key signatures", sigs.joinIntoString (" ") == "0 1 -1 -3 0 0 0 4 6 -3", sigs.joinIntoString (" "));

    juce::StringArray names;
    for (auto& [p, r, s] : { std::tuple { 61, 0, "major" }, std::tuple { 66, 2, "major" }, std::tuple { 63, 3, "major" }, std::tuple { 70, 5, "major" }, std::tuple { 68, 9, "harmonic minor" }, std::tuple { 71, 6, "major" }, std::tuple { 60, 1, "major" }, std::tuple { 59, 6, "minor" } })
        names.add (words (spell (p, key (r, s)).sign()) + "/" + juce::String (spell (p, key (r, s)).step));
    report ("theory: spelling", names.joinIntoString (" ") == "C#/35 F#/38 Eb/37 Bb/41 G#/39 B/41 C/35 B/34", names.joinIntoString (" "));
    bool all = true;
    for (int r = 0; r < 12; ++r) for (auto& s : Key::scales()) for (int p = 21; p < 109; ++p)
    {
        const auto k = key (r, s.toRawUTF8());
        const auto n = spell (p, k);
        all = all && naturalPitch (n.step) + n.alter == p && std::abs (n.alter) <= 2 && (! k.contains (p) || std::abs (n.alter) < 2 || s == "blues" || s == "harmonic minor") && k.contains (k.nearest (p));
    }
    report ("theory: every spelling is the note it stands for", all);
    report ("theory: moving by step stays in the key", stepwise (64, 1, key (0, "major")) == 65 && stepwise (71, 1, key (7, "major")) == 72 && stepwise (60, -2, key (9, "minor pentatonic")) == 55);

    const auto written = [] (std::vector<In> in, Options o)
    {
        const auto page = notation::write (in, o);
        juce::StringArray list;
        bool full = true;
        for (auto& b : page.bars)
        {
            int sum = 0;
            for (auto& p : b.pieces) if (p.voice == 0 && p.staff == 0) { sum += p.whole ? b.length : p.value.ticks(); list.add ((p.rest() ? "r" : "") + (p.whole ? juce::String ("bar") : juce::String (96 / p.value.base)) + juce::String::repeatedString (".", p.value.dots) + (p.value.triplet ? "t" : "") + (p.tied ? "~" : "") + (p.beam >= 0 ? "b" : "")); }
            full = full && sum == b.length;
            list.add ("|");
        }
        return (full ? juce::String() : "NOT FULL ") + list.joinIntoString (" ");
    };
    Options four;
    const auto expect = [] (const juce::String& what, const juce::String& got, const juce::String& want) { report ("notation: " + what, got == want, got + (got == want ? "" : "   wanted " + want)); };
    expect ("quarters", written ({ { 60, 0, 1 }, { 62, 1, 1 }, { 64, 2, 1 }, { 65, 3, 1 } }, four), "4 4 4 4 |");
    expect ("eighths beam in fours", written ({ { 60, 0, 0.5 }, { 62, 0.5, 0.5 }, { 64, 1, 0.5 }, { 65, 1.5, 0.5 }, { 60, 2, 2 } }, four), "8b 8b 8b 8b 2 |");
    expect ("syncopation", written ({ { 60, 0, 0.5 }, { 62, 0.5, 1 }, { 64, 1.5, 0.5 }, { 65, 2.5, 1.5 } }, four), "8 4 8 r8 4. |");
    expect ("a note over the bar line is tied", written ({ { 60, 3, 2 } }, [&] { auto o = four; o.length = 8; return o; }()), "r2 r4 4~ | 4 r4 r2 |");
    expect ("triplets", written ({ { 60, 0, 1.0 / 3 }, { 62, 1.0 / 3, 1.0 / 3 }, { 64, 2.0 / 3, 1.0 / 3 }, { 65, 1, 3 } }, four), "8tb 8tb 8tb 2. |");
    expect ("played a little loosely", written ({ { 60, 0.02, 0.9 }, { 62, 1.03, 0.85 }, { 64, 1.98, 0.95 }, { 65, 3.01, 0.9 } }, four), "4 4 4 4 |");
    expect ("3/4", written ({ { 60, 0, 3 }, { 62, 3, 1.5 }, { 64, 4.5, 0.5 }, { 65, 5, 1 } }, [&] { auto o = four; o.beats = 3; o.length = 6; return o; }()), "2. | 4. 8 4 |");
    expect ("6/8", written ({ { 60, 0, 0.5 }, { 62, 0.5, 0.5 }, { 64, 1, 0.5 }, { 65, 1.5, 1 }, { 67, 2.5, 0.5 } }, [&] { auto o = four; o.beats = 6; o.unit = 8; o.length = 3; return o; }()), "8b 8b 8b 4 8 |");
    expect ("empty", written ({}, four), "rbar |");
    expect ("a clip that starts inside a bar", written ({ { 60, 0, 1 }, { 62, 1, 1 } }, [&] { auto o = four; o.offset = 2; o.length = 2; return o; }()), "r2 4 4 |");

    expect ("one loose note is no triplet", written ({ { 60, 0.01, 1.02 }, { 62, 0.98, 1.05 }, { 64, 2.02, 1.3 }, { 65, 3.36, 0.6 } }, four), "4 4 4. 8 |");
    expect ("loosely played triplets", written ({ { 60, 0.01, 0.3 }, { 62, 0.35, 0.3 }, { 64, 0.68, 0.3 }, { 65, 1.02, 2.9 } }, four), "8tb 8tb 8tb 2. |");
    expect ("a rolled chord is one chord", written ({ { 60, 1.87, 2.1 }, { 64, 1.9, 1.9 }, { 67, 1.93, 2.0 } }, four), "r2 2 |");

    // Eight bars as someone played them: a bass, an echo, a chord, and the next bass early.
    {
        const auto& take = playedTake();
        Options o; o.length = 32;
        const auto page = notation::write (take, o);
        juce::StringArray lines;
        int threes = 0, small = 0;
        for (int staff = 0; staff < 2; ++staff)
            for (int v = 0; v < 2; ++v)
            {
                juce::String l;
                for (auto& b : page.bars)
                {
                    for (auto& p : b.pieces) if (p.staff == staff && p.voice == v)
                    {
                        l << (p.rest() ? "r" : "") << (p.whole ? juce::String ("bar") : juce::String (96 / p.value.base)) << juce::String::repeatedString (".", p.value.dots) << (p.tied ? "~" : "") << " ";
                        threes += p.value.triplet; small += p.value.base < 12;
                    }
                    l << "| ";
                }
                lines.add (l.trim());
            }
        report ("notation: a played take has no stray triplets or sixteenths", threes == 0 && small == 0, juce::String (threes) + " triplets, " + juce::String (small) + " sixteenths");
        expect ("a played take reads plainly", lines.joinIntoString (" / "),
                "r2 2 | r2 2 | r2 2 | r8 4. 2 | r2 2 | r2 2 | r2 2 | r4 4 2 | / | | | r2 r4 4 | | | | r2 r4 4 | "
                "/ r4 4 r8 4. | r4 4 r4 r8 8 | r4 4 r8 4. | | r4 4 r8 4. | r4 4 r4 4 | r4 4 r8 4. | | / 2. r8 8 | 1 | 2. 8 8~ | 1 | 2. 8 8~ | 1 | 2. 8 8~ | 1 |");
    }

    // Anything at all: every bar adds up, and every note is drawn from its start to its end.
    juce::Random random (42);
    int broken = 0;
    for (int run = 0; run < 400; ++run)
    {
        Options o;
        const std::pair<int, int> meters[] { { 4, 4 }, { 3, 4 }, { 6, 8 }, { 5, 4 }, { 7, 8 }, { 2, 4 }, { 12, 8 } };
        std::tie (o.beats, o.unit) = meters[random.nextInt (7)];
        o.length = 4 + random.nextInt (12);
        o.offset = random.nextInt (4) * 0.5;
        std::vector<In> in;
        for (int i = random.nextInt (24); --i >= 0;) { const double at = random.nextDouble() * (o.length - 0.3); in.push_back ({ 40 + random.nextInt (45), at, juce::jmin (o.length - at, 0.1 + random.nextDouble() * 2.5) }); }
        const auto page = notation::write (in, o);
        for (auto& b : page.bars)
            for (int staff = 0; staff < (int) page.staves.size(); ++staff)
                for (int v = 0; v < 2; ++v)
                {
                    int at = b.start; bool any = false;
                    for (auto& p : b.pieces) if (p.staff == staff && p.voice == v) { any = true; if (p.whole) at = b.start + b.length; else { broken += p.start != at; at = p.end(); } }
                    broken += any && at != b.start + b.length;
                }
        std::vector<int> times (in.size(), 0);
        for (auto& b : page.bars) for (auto& p : b.pieces) for (const int n : p.notes) times[(size_t) n] += p.start == page.start[(size_t) n];
        for (const int t : times) broken += t != 1;
    }
    report ("notation: 400 random clips fill every bar and lose no note", broken == 0, juce::String (broken) + " faults");

    // Chords and the grammar check
    const auto chordName = [&] (std::vector<int> pitches, const Key& k) { std::vector<std::pair<int, double>> l; for (int p : pitches) l.push_back ({ p, 1.0 }); const auto c = chordOf (l); return words (name (c, k)) + " " + words (roman (c, k)); };
    const auto C = key (0, "major"), Am = key (9, "minor");
    const auto got = juce::StringArray { chordName ({ 48, 64, 67 }, C), chordName ({ 57, 60, 64 }, C), chordName ({ 55, 59, 62, 65 }, C), chordName ({ 52, 60, 67 }, C), chordName ({ 58, 62, 65 }, C), chordName ({ 52, 56, 59 }, Am), chordName ({ 60, 62 }, C) }.joinIntoString (", ");
    report ("theory: chord names", got == "C I, Am vi, G7 V7, C/E I, Bb bVII, E V,  ", got);
    juce::StringArray next;
    for (auto& n : after (chordOf ({ { 55, 1 }, { 59, 1 }, { 62, 1 } }), C)) next.add (words (n.name) + " " + n.roman);
    report ("theory: what can follow G in C", next.joinIntoString (", ") == "C I, Am vi, F IV", next.joinIntoString (", "));

    const auto kinds = [&] (std::vector<In> in, const Key& k, double length) { Options o; o.length = length; o.key = k; const auto page = notation::write (in, o); juce::StringArray l; for (auto& f : check (in, page, k, false)) l.add (f.kind + (f.to >= 0 ? ">" + juce::String (f.to) : juce::String())); return l.joinIntoString (" "); };
    report ("check: a tune in the key passes", kinds ({ { 60, 0, 1 }, { 64, 1, 1 }, { 62, 2, 1 }, { 60, 3, 1 } }, C, 4).isEmpty());
    report ("check: a note outside the key", kinds ({ { 60, 0, 1 }, { 66, 1, 1 }, { 60, 2, 2 } }, C, 4) == "Key>65", kinds ({ { 60, 0, 1 }, { 66, 1, 1 }, { 60, 2, 2 } }, C, 4));
    report ("check: sliding through a half step is fine", kinds ({ { 64, 0, 1 }, { 63, 1, 1 }, { 62, 2, 1 }, { 60, 3, 1 } }, C, 4).isEmpty());
    report ("check: parallel fifths", kinds ({ { 60, 0, 2 }, { 67, 0, 2 }, { 62, 2, 2 }, { 69, 2, 2 }, { 60, 4, 4 }, { 64, 4, 4 } }, C, 8).contains ("Harmony"));
    report ("check: big leap and open ending", kinds ({ { 60, 0, 2 }, { 77, 2, 2 } }, C, 4) == "Melody>65 Melody", kinds ({ { 60, 0, 2 }, { 77, 2, 2 } }, C, 4));

    // Marks change the sound and can be taken back
    auto* o = new juce::DynamicObject();
    for (auto& [k, v] : { std::pair { "pitch", 60.0 }, std::pair { "start", 0.0 }, std::pair { "duration", 1.0 }, std::pair { "velocity", 0.6 } }) o->setProperty (k, v);
    const juce::var note (o);
    mark (note, "staccato", true); mark (note, "accent", true);
    const bool on = (double) note["duration"] == 0.5 && std::abs ((double) note["velocity"] - 0.72) < 1.0e-6 && lengthOf (note) == 1.0;
    mark (note, "staccato", false); mark (note, "accent", false);
    report ("marks: staccato and accent change the sound, and come off", on && (double) note["duration"] == 1.0 && std::abs ((double) note["velocity"] - 0.6) < 1.0e-6 && ! note.hasProperty ("marks") && ! note.hasProperty ("written"));
    const auto score = juce::JSON::parse (R"({"dynamics":[{"at":0,"mark":"p"},{"at":4,"mark":"f"}],"hairpins":[{"from":2,"to":4,"kind":"cresc"},{"from":6,"to":8,"kind":"dim"}]})");
    const double levels[] { levelAt (score, 1), levelAt (score, 3), levelAt (score, 4), levelAt (score, 9), levelAt ({}, 3) };
    report ("marks: a crescendo leads from p to f", levels[0] == 0.45 && std::abs (levels[1] - 0.635) < 1.0e-6 && levels[2] == 0.82 && std::abs (levels[3] - 0.69) < 1.0e-6 && levels[4] == 0.8);
}

/** Loudness of a stretch of a file, in dB. */
static double loudness (const juce::File& f, double from, double to, int channel = 0)
{
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> r (formats.createReaderFor (f));
    if (r == nullptr) return -200;
    juce::AudioBuffer<float> b ((int) r->numChannels, juce::jmax (1, (int) ((to - from) * r->sampleRate)));
    r->read (&b, 0, b.getNumSamples(), (juce::int64) (from * r->sampleRate), true, true);
    return juce::Decibels::gainToDecibels ((double) b.getRMSLevel (juce::jmin (channel, b.getNumChannels() - 1), 0, b.getNumSamples()), -200.0);
}

/** What is left when one file is taken from another, in dB. Silence on either side is a failure, not a match. */
static double difference (const juce::File& a, const juce::File& b)
{
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> x (formats.createReaderFor (a)), y (formats.createReaderFor (b));
    if (x == nullptr || y == nullptr || x->sampleRate != y->sampleRate || x->numChannels != y->numChannels) return 200;
    const int count = (int) juce::jmin (x->lengthInSamples, y->lengthInSamples);
    juce::AudioBuffer<float> p ((int) x->numChannels, count), q ((int) x->numChannels, count);
    x->read (&p, 0, count, 0, true, true);
    y->read (&q, 0, count, 0, true, true);
    if (p.getMagnitude (0, count) < 0.01f || q.getMagnitude (0, count) < 0.01f) return 200;
    for (int ch = 0; ch < p.getNumChannels(); ++ch) p.addFrom (ch, 0, q, ch, 0, count, -1.f);
    double worst = 0;           // the loudest 10 ms, so a click can't hide in the average
    const int window = (int) (x->sampleRate / 100);
    for (int at = 0; at + window < count; at += window) for (int ch = 0; ch < p.getNumChannels(); ++ch) worst = juce::jmax (worst, (double) p.getRMSLevel (ch, at, window));
    return juce::Decibels::gainToDecibels (worst, -200.0);
}

static void testJoin (Session& s, const juce::File& out)
{
    // Files at the export's own rate show the join by itself, without the engine's converter in the way.
    double own = 48000;
    {
        const auto f = out.getChildFile ("join-rate.wav");
        juce::AudioFormatManager formats;
        formats.registerBasicFormats();
        if (s.exportWav (f).wasOk()) if (std::unique_ptr<juce::AudioFormatReader> reader (formats.createReaderFor (f)); reader != nullptr) own = reader->sampleRate;
    }
    const double foreign = own == 48000 ? 44100 : 48000;
    const auto tone = [&] (const juce::String& name, double rate, int channels)
    {
        const auto file = out.getChildFile (name);
        juce::AudioBuffer<float> b (channels, (int) (3 * rate));
        for (int ch = 0; ch < channels; ++ch) for (int i = 0; i < b.getNumSamples(); ++i)
        {
            const double t = i / rate * juce::MathConstants<double>::twoPi;
            b.setSample (ch, i, (float) (0.15 * std::sin (t * (220 + 110 * ch)) + 0.1 * std::sin (t * 3100) + 0.05 * std::sin (t * 9000)));
        }
        file.deleteFile();
        auto stream = file.createOutputStream();
        juce::WavAudioFormat wav;
        std::unique_ptr<juce::AudioFormatWriter> w (wav.createWriterFor (stream.release(), rate, (unsigned) channels, 24, {}, 0));
        w->writeFromAudioSampleBuffer (b, 0, b.getNumSamples());
        return file;
    };
    const int row = s.tracks.size();
    if (s.importMedia (tone ("join-own.wav", own, 2), 1).failed() || s.importMedia (tone ("join-mono.wav", own, 1), 0).failed() || s.importMedia (tone ("join-foreign.wav", foreign, 1), 9).failed()) return report ("join: import", false);
    s.setSolo (row, true);
    const auto clips = [&]() -> juce::Array<juce::var>& { return *s.tracks[row]->json["clips"].getArray(); };
    const auto ids = [&] { juce::StringArray l; for (auto& c : clips()) l.add (c["id"].toString()); return l; };
    int number = 0;
    const auto render = [&] { const auto f = out.getChildFile ("join-" + juce::String (++number) + ".wav"); const auto r = s.exportWav (f); if (r.failed()) report ("join: export", false, r.getErrorMessage()); return f; };
    const auto db = [] (double v) { return juce::String (v, 1) + " dB apart"; };

    // Cut in three and put back: the cuts themselves must disappear.
    const auto uncut = render();
    const auto first = ids()[0];
    s.splitClip (row, first, 2);
    s.splitClip (row, first, 1.5);
    juce::String made;
    auto r = s.joinClips (row, ids(), &made);
    double apart = difference (uncut, render());
    report ("join: a split clip goes back to one, without a mark", r.wasOk() && clips().size() == 1 && clips()[0]["id"].toString() == made && apart < -90, r.wasOk() ? db (apart) : r.getErrorMessage());

    // Four clips: one of them mono, a level, fades, a gap and an overlap.
    const auto other = s.tracks[row + 1]->json["clips"][0]["id"].toString();
    s.splitClip (row, made, 2);
    s.splitClip (row, made, 1.5);
    s.moveClip (row + 1, other, row, 3.2);
    auto four = ids();
    s.clipLevel (row, four[1], 0.5, 0.05, 0.1);
    s.clipLevel (row, four[3], 2.0, 0.02, 0.3);
    s.moveClip (row, four[2], row, 2.4);
    const auto before = render();
    const int depth = clips().size();
    r = s.joinClips (row, four, &made);
    apart = difference (before, render());
    report ("join: four clips sound the same as one", depth == 4 && r.wasOk() && clips().size() == 1 && apart < -60, r.wasOk() ? db (apart) : r.getErrorMessage());       // only the last 6 ms of the last fade differ
    report ("join: one undo brings the four back", s.undo() && clips().size() == 4 && difference (before, render()) < -90);
    report ("join: redo", s.redo() && clips().size() == 1);
    const auto saved = out.getChildFile ("join.mlab.zip");
    report ("join: save", s.save (saved).wasOk());
    s.undo();

    s.muteClip (row, four[1], true);
    report ("join: a muted clip isn't lost", s.joinClips (row, four).failed() && clips().size() == 4);
    s.muteClip (row, four[1], false);
    report ("join: one clip is nothing to join", s.joinClips (row, { four[0] }).failed());

    // Another sample rate, after the rest. Conversion can move it by a fraction of a sample, and no more.
    s.moveClip (row + 2, s.tracks[row + 2]->json["clips"][0]["id"].toString(), row, 9);
    const auto mixed = render();
    r = s.joinClips (row, ids());
    apart = difference (mixed, render());
    report ("join: clips recorded at different rates", r.wasOk() && clips().size() == 1 && apart < -35, r.wasOk() ? db (apart) : r.getErrorMessage());
    s.undo();

    // Notes, with sheet music marks
    const auto a = s.addNotesClip (0, 40, 4), b = s.addNotesClip (0, 46, 4);
    s.setScore (0, a, *juce::JSON::parse (R"([{"pitch":60,"start":0,"duration":1,"velocity":0.5,"marks":["accent"]},{"pitch":62,"start":3,"duration":3,"velocity":0.5}])").getArray(), juce::JSON::parse (R"({"dynamics":[{"at":0,"mark":"p"}]})"), 4);
    s.setScore (0, b, *juce::JSON::parse (R"([{"pitch":64,"start":1,"duration":1,"velocity":0.7},{"pitch":65,"start":2,"duration":1,"velocity":0.7}])").getArray(), juce::JSON::parse (R"({"dynamics":[{"at":1,"mark":"f"}],"slurs":[{"from":1,"to":2}]})"), 4);
    r = s.joinClips (0, { b, a }, &made);
    const auto c = s.clip (0, made);
    const auto num = [] (const juce::var& v) { return (double) v; };
    report ("join: notes keep their beats", r.wasOk() && num (c["start"]) == 40 && num (c["length"]) == 10 && c["notes"].size() == 4 && num (c["notes"][1]["duration"]) == 1
            && num (c["notes"][2]["start"]) == 7 && num (c["notes"][3]["start"]) == 8 && c["notes"][0]["marks"].size() == 1, r.wasOk() ? juce::JSON::toString (c["notes"], true) : r.getErrorMessage());
    report ("join: sheet music marks move with them", c["score"]["dynamics"].size() == 2 && num (c["score"]["dynamics"][1]["at"]) == 7 && num (c["score"]["slurs"][0]["from"]) == 7 && num (c["score"]["slurs"][0]["to"]) == 8);
    s.undo();
    report ("join: undo brings the note clips and their marks back", s.clip (0, a).isObject() && num (s.clip (0, b)["score"]["dynamics"][0]["at"]) == 1);
}

/** The way a person does it: Shift-click each clip, then Command-J. */
static void testJoinWindow (Session& s, const juce::File& out)
{
    const int row = 2;
    auto& clips = *s.tracks[row]->json["clips"].getArray();
    while (clips.size() > 1) s.deleteClip (row, clips.getLast()["id"].toString());
    const auto id = clips[0]["id"].toString();
    const double start = SongFile::number (clips[0], "start", 0), length = s.clipLength (clips[0]);
    for (int i = 3; i > 0; --i) s.splitClip (row, id, start + length * i / 4);
    MainView view (s);
    view.setSize (1400, 800);
    wait (300);
    auto* lane = findChild<juce::Component> (view, [] (auto& c) { return c.getTitle().startsWith ("Track 3,"); });
    if (lane == nullptr || clips.size() != 4) return report ("join window: four clips to choose", false, juce::String (clips.size()));

    const auto item = [&]
    {
        const int edit = view.getMenuBarNames().indexOf ("Edit");
        const auto menu = view.getMenuForIndex (edit, "Edit");
        for (juce::PopupMenu::MenuItemIterator i (menu); i.next();) if (i.getItem().text == "Join Clips") return i.getItem().isEnabled ? 1 : 0;
        return -1;
    };
    const double total = juce::jmax (8.0, std::ceil (s.song.lengthSeconds() / (4 * s.song.secondsPerBeat()) + 1.5)) * 4;
    const auto source = juce::Desktop::getInstance().getMainMouseSource();
    const auto now = juce::Time::getCurrentTime();
    const int before = item();
    for (int i = 0; i < 4; ++i)
    {
        const juce::Point<float> p { 330 + (float) ((start + length * (i + 0.5) / 4) / total * (lane->getWidth() - 330)), 45.0f };
        const juce::MouseEvent e (source, p, juce::ModifierKeys::leftButtonModifier | (i > 0 ? juce::ModifierKeys::shiftModifier : 0), 1.0f, 0, 0, 0, 0, lane, lane, now, p, now, 1, false);
        lane->mouseDown (e);
        lane->mouseUp (e);
    }
    const auto picture = [&] (const char* name)
    {
        juce::FileOutputStream f (out.getChildFile (name));
        f.setPosition (0); f.truncate();
        juce::PNGImageFormat().writeImageToStream (view.createComponentSnapshot (view.getLocalBounds(), true, 1.0f), f);
    };
    picture ("join-chosen.png");
    report ("join window: the menu wakes up when clips are chosen", before == 0 && item() == 1, juce::String (before) + ", " + juce::String (item()));
    view.keyPressed (juce::KeyPress ('j', juce::ModifierKeys::commandModifier, 0));
    wait (200);
    picture ("join-done.png");
    report ("join window: Command-J makes one clip of four", clips.size() == 1 && std::abs (s.clipLength (clips[0]) - length) < 0.001, juce::String (clips.size()));
    view.keyPressed (juce::KeyPress ('z', juce::ModifierKeys::commandModifier, 0));
    wait (200);
    report ("join window: Command-Z brings them back", s.tracks[row]->json["clips"].size() == 4);
}

/** Choosing, copying and pasting several clips, and moving and copying whole tracks, by mouse and keyboard. */
static void testArranging (Session& s, const juce::File& out)
{
    const int row = 2;
    const auto clips = [&] (int t) -> juce::Array<juce::var>& { return *s.tracks[t]->json["clips"].getArray(); };
    const auto names = [&] { juce::StringArray l; for (auto* t : s.tracks) l.add (t->json["name"].toString()); return l.joinIntoString (", "); };
    const auto num = [] (const juce::var& c, const char* key) { return SongFile::number (c, key, -1); };
    while (clips (row).size() > 1) s.deleteClip (row, clips (row).getLast()["id"].toString());
    const auto id = clips (row)[0]["id"].toString();
    const double start = num (clips (row)[0], "start"), length = s.clipLength (clips (row)[0]);
    for (int i = 3; i > 0; --i) s.splitClip (row, id, start + length * i / 4);

    MainView view (s);
    view.setSize (1400, 800);
    wait (300);
    const auto picture = [&] (const char* name)
    {
        juce::FileOutputStream f (out.getChildFile (name));
        f.setPosition (0); f.truncate();
        juce::PNGImageFormat().writeImageToStream (view.createComponentSnapshot (view.getLocalBounds(), true, 1.0f), f);
    };
    const auto lane = [&] (int t) { return findChild<juce::Component> (view, [&] (auto& c) { return c.getTitle().startsWith ("Track " + juce::String (t + 1) + ","); }); };
    const auto source = juce::Desktop::getInstance().getMainMouseSource();
    const auto now = juce::Time::getCurrentTime();
    const auto drag = [&] (juce::Component& c, juce::Point<float> from, juce::Point<float> to, const char* halfway = nullptr)
    {
        const auto event = [&] (juce::Point<float> p, bool moved) { return juce::MouseEvent (source, p, juce::ModifierKeys::leftButtonModifier, 1.0f, 0, 0, 0, 0, &c, &c, now, from, now, 1, moved); };
        c.mouseDown (event (from, false));
        c.mouseDrag (event ((from + to) / 2.0f, true));
        c.mouseDrag (event (to, true));
        if (halfway != nullptr) picture (halfway);
        c.mouseUp (event (to, true));
        wait (100);
    };
    const auto key = [&] (int code, int mods) { view.keyPressed (juce::KeyPress (code, mods, 0)); wait (150); };
    constexpr int cmd = juce::ModifierKeys::commandModifier, shift = juce::ModifierKeys::shiftModifier, alt = juce::ModifierKeys::altModifier;
    const auto x = [&] (double beat)
    {
        const double total = juce::jmax (8.0, std::ceil (s.song.lengthSeconds() / (4 * s.song.secondsPerBeat()) + 1.5)) * 4;
        return 330 + (float) (beat / total * (lane (row)->getWidth() - 330));
    };

    // Everything on the track, copied to a new place with the same spacing
    view.select (row);
    key ('a', cmd);
    key ('c', cmd);
    s.setPosition (16 * s.song.secondsPerBeat());
    key ('v', cmd);
    bool spaced = clips (row).size() == 8;
    for (int i = 0; spaced && i < 4; ++i) spaced = std::abs (num (clips (row)[4 + i], "start") - num (clips (row)[i], "start") - 16 + start) < 0.001 && num (clips (row)[4 + i], "offset") == num (clips (row)[i], "offset");
    report ("arrange: choose all, copy and paste keep the spacing", spaced, juce::String (clips (row).size()));
    key (juce::KeyPress::deleteKey, 0);
    report ("arrange: the pasted clips are the chosen ones", clips (row).size() == 4 && num (clips (row)[0], "start") == start, juce::String (clips (row).size()));

    // A box from the empty part after the last clip, back over the last two
    drag (*lane (row), { x (start + length + 2), 45 }, { x (start + length * 0.6), 45 }, "arrange-box.png");
    key ('x', cmd);
    report ("arrange: a box chooses what it touches, and cut takes it", clips (row).size() == 2, juce::String (clips (row).size()));
    key ('z', cmd);
    report ("arrange: undo brings the cut clips back", clips (row).size() == 4);
    view.select (0);
    key ('v', cmd);
    report ("arrange: audio doesn't go on an instrument track", clips (0).size() == 1);

    // A track dragged by its name, without anything being opened again
    const auto before = names();
    auto* engineTrack = s.tracks[row]->track.get();
    view.select (row);
    drag (*lane (row), { 60, 10 }, { 60, 10 - 184 }, "arrange-drag.png");
    report ("arrange: drag a track to the top", names() == "Vocals, Keys, Drums" && s.tracks[0]->track.get() == engineTrack, names());
    key (juce::KeyPress::downKey, cmd | alt);
    report ("arrange: Option-Command-Down follows the moved track", names() == "Keys, Vocals, Drums", names());
    key ('z', cmd); key ('z', cmd);
    report ("arrange: undo puts the tracks back and keeps them running", names() == before && s.tracks[row]->track.get() == engineTrack, names());
    key ('z', cmd | shift);
    report ("arrange: redo", names() == "Vocals, Keys, Drums" && s.song.project["tracks"][0]["name"].toString() == "Vocals", names());
    key ('z', cmd);
    drag (*lane (0), { 60, 10 }, { 60, 14 });
    report ("arrange: a click on a name moves nothing", names() == before, names());

    // A copy of a track, with a plugin that has been changed since it was loaded
    juce::String loaded = "not yet";
    s.loadInstalled (row, { "AudioUnit:Effects/aufx,dely,appl", "AUDelay", true, false }, true, [&] (juce::Result r) { loaded = r.failed() ? r.getErrorMessage() : juce::String(); });
    for (int i = 0; i < 400 && loaded == "not yet"; ++i) wait (50);
    report ("arrange: load a plugin", loaded.isEmpty() && s.slots (row).size() == 1, loaded);
    const bool hosted = loaded.isEmpty() && s.slots (row).size() == 1;
    const auto knob = [&] (int t) -> tracktion::engine::AutomatableParameter::Ptr
    {
        for (auto& d : s.devices (t)) if (d.plugin != nullptr && d.unit.isEmpty() && ! d.standIn) return d.plugin->getAutomatableParameter (0);
        return {};
    };
    juce::String plugin;
    if (hosted)
    {
        if (auto parameter = knob (row))
        {
            parameter->setNormalisedParameter (0.37f, juce::sendNotificationSync);
            plugin = s.slots (row)[0].id;
            s.writeLane (row, { plugin, parameter->paramID, {} }, juce::JSON::parse (R"([{"b":30,"v":0.37},{"b":31,"v":0.37}])"));
        }
        else report ("arrange: plugin exposes a parameter", false);
    }
    const int bus = s.addBus();
    s.setOutput (row, bus);
    view.select (row);
    key ('d', cmd | shift);
    if (s.tracks.size() != 5) { report ("arrange: duplicate track count", false, names()); return; }
    for (int i = 0; hosted && i < 400 && s.slots (row + 1).size() != 1; ++i) wait (50);
    const auto a = s.tracks[row]->json, c = s.tracks[row + 1]->json;
    report ("arrange: duplicate a track", s.tracks.size() == 5 && c["name"].toString() == "Vocals copy" && c["clips"].size() == a["clips"].size() && c["id"] != a["id"] && c["clips"][0]["id"] != a["clips"][0]["id"]
            && c["clips"][0]["bufferId"] == a["clips"][0]["bufferId"], names());
    // Release parameter references before undo destroys the owning plugins.
    if (plugin.isNotEmpty())
    {
        const auto copy = knob (row + 1), original = knob (row);
        report ("arrange: the copy has its own plugin, set the same", copy != nullptr && copy != original && std::abs (copy->getCurrentNormalisedValue() - 0.37f) < 0.01f, copy != nullptr ? juce::String (copy->getCurrentNormalisedValue(), 3) : "missing");
        const auto theirs = s.slots (row + 1);
        report ("arrange: its automation drives its own plugin", theirs.size() == 1 && theirs[0].id != plugin && c["studioLanes"][0]["device"].toString() == theirs[0].id && a["studioLanes"][0]["device"].toString() == plugin);
    }
    report ("arrange: it goes to the same bus", s.output (row) == s.output (row + 1) && s.output (row) == s.tracks.size() - 1);
    picture ("arrange-copy.png");

    // Heard: two of the same are 6 dB louder than one
    const auto level = [&] (const char* name) { const auto f = out.getChildFile (name); return s.exportWav (f).wasOk() ? loudness (f, 1.52, 1.58) : -200.0; };
    const double two = level ("arrange-two.wav");
    s.setMute (row + 1, true);
    const double one = level ("arrange-one.wav");
    report ("arrange: the copy sounds like the original", one > -60 && std::abs (two - one - 6.02) < 0.3, juce::String (one, 2) + " dB, then " + juce::String (two, 2) + " dB");
    s.setMute (row + 1, false);
    const auto saved = out.getChildFile ("arrange.mlab.zip");
    report ("arrange: save", s.save (saved).wasOk());
    s.undo(); s.undo(); s.undo();
    // The song is built again, and its plugins open one by one.
    report ("arrange: undo takes the copy away", s.tracks.size() == 4, names());
    if (plugin.isNotEmpty() && s.tracks.size() == 4)
    {
        for (int i = 0; i < 400 && s.slots (row).isEmpty(); ++i) wait (50);
        for (int i = 0; i < 100 && knob (row) == nullptr; ++i) wait (50);
        auto restored = knob (row);
        // A plugin shows up a moment before its saved settings reach it.
        for (int i = 0; i < 100 && restored != nullptr && std::abs (restored->getCurrentNormalisedValue() - 0.37f) >= 0.01f; ++i) { wait (50); restored = knob (row); }
        report ("arrange: undo restores plugin value", restored != nullptr && std::abs (restored->getCurrentNormalisedValue() - 0.37f) < 0.01f);
    }
    if (plugin.isNotEmpty() && s.tracks.size() == 4)
    {
        // Automation just written, and another song opened before the engine's 10 ms curve timer has run
        bool again = true;
        for (int n = 0; again && n < 5; ++n)
        {
            for (int i = 0; i < 400 && (s.slots (row).isEmpty() || knob (row) == nullptr); ++i) wait (50);
            again = s.slots (row).size() == 1 && knob (row) != nullptr;
            if (! again) break;
            s.writeLane (row, { s.slots (row)[0].id, knob (row)->paramID, {} }, juce::JSON::parse (R"([{"b":2,"v":0.2},{"b":9,"v":0.8}])"));
            again = s.open (saved).wasOk();
            wait (60);
        }
        report ("arrange: opening a song right after automating a plugin", again);
    }
}

/** Trim, fade, marker and track keys, as pressed. */
static void testShortcuts (Session& s, const juce::File& out)
{
    const int row = 2;
    const auto clips = [&]() -> juce::Array<juce::var>& { return *s.tracks[row]->json["clips"].getArray(); };
    const auto num = [] (const juce::var& c, const char* key) { return SongFile::number (c, key, 0); };
    const auto near = [] (double a, double b) { return std::abs (a - b) < 0.001; };
    while (clips().size() > 1) s.deleteClip (row, clips().getLast()["id"].toString());
    const double spb = s.song.secondsPerBeat(), start = num (clips()[0], "start"), length = s.clipLength (clips()[0]), offset = num (clips()[0], "offset");

    MainView view (s);
    view.setSize (1400, 800);
    wait (300);
    const auto key = [&] (int code, int mods = 0) { view.keyPressed (juce::KeyPress (code, mods, 0)); wait (120); };
    constexpr int cmd = juce::ModifierKeys::commandModifier, shift = juce::ModifierKeys::shiftModifier, alt = juce::ModifierKeys::altModifier;
    const auto at = [&] (double beat) { s.setPosition (beat * spb); wait (30); };
    const auto beat = [&] { return s.position() / spb; };
    const auto markers = [&] { juce::StringArray l; if (auto* list = s.song.project["markers"].getArray()) for (auto& m : *list) l.add (m["name"].toString() + "@" + juce::String (num (m, "b"), 2)); return l.joinIntoString (", "); };

    view.select (row);
    key ('a', cmd);
    at (start + 1);
    key ('[', cmd);
    report ("keys: trim the start, and the sound stays put", near (num (clips()[0], "start"), start + 1) && near (num (clips()[0], "offset"), offset + spb) && near (s.clipLength (clips()[0]), length - 1));
    at (start + length - 1);
    key (']', cmd);
    report ("keys: trim the end", near (num (clips()[0], "start"), start + 1) && near (s.clipLength (clips()[0]), length - 2));
    at (start);
    key (']', cmd);
    report ("keys: a playhead outside the clip trims nothing", near (s.clipLength (clips()[0]), length - 2));
    key ('z', cmd); key ('z', cmd);
    report ("keys: one undo for each trim", near (num (clips()[0], "start"), start) && near (s.clipLength (clips()[0]), length));

    at (start + 1);
    key ('{', cmd | shift);
    at (start + length - 0.5);
    key ('}', cmd | shift);
    report ("keys: fade in to the playhead and out from it", near (num (clips()[0], "fadeIn"), spb) && near (num (clips()[0], "fadeOut"), 0.5 * spb), juce::String (num (clips()[0], "fadeIn"), 3) + ", " + juce::String (num (clips()[0], "fadeOut"), 3));
    key ('z', cmd); key ('z', cmd);

    // Fades on several, through the box itself
    const auto id = clips()[0]["id"].toString();
    s.splitClip (row, id, start + 2); s.splitClip (row, id, start + 1);
    key ('a', cmd);
    const bool screen = juce::Desktop::getInstance().getDisplays().getPrimaryDisplay() != nullptr;
    bool applied = false;
    if (screen)
    {
        key ('f', cmd);
        auto* box = dynamic_cast<juce::AlertWindow*> (juce::Component::getCurrentlyModalComponent());
        report ("keys: Command-F asks about every chosen clip", box != nullptr && box->getName().contains ("3 clips"), box != nullptr ? box->getName() : "no box");
        if (box != nullptr)
        {
            box->getTextEditor ("fadeIn")->setText ("20"); box->getTextEditor ("fadeOut")->setText ("9999");
            box->exitModalState (1);
            wait (200);
            applied = true;
        }
    }
    else
    {
        // JUCE cannot position an AlertWindow without a monitor. Exercise the
        // same edit, duration bounds and undo, keeping UI coverage separate.
        juce::StringArray ids;
        for (auto& c : clips()) ids.add (c["id"].toString());
        applied = s.fadeClips (row, ids, .020, 9.999) == 3;
        report ("keys: headless batch fade", applied, "No display. Command-F dialog not exercised.");
    }
    if (applied)
    {
        bool all = clips().size() == 3;
        for (auto& c : clips()) all = all && near (num (c, "fadeIn"), 0.02) && near (num (c, "fadeOut"), num (c, "duration") / 2);
        report ("keys: the fades are on all of them, no longer than half", all);
        key ('z', cmd);
        bool none = clips().size() == 3;
        for (auto& c : clips()) none = none && num (c, "fadeIn") == 0 && num (c, "fadeOut") == 0;
        report ("keys: one undo takes them all off", none);
    }

    // Markers, stopped and playing
    s.setLoop ({});
    at (4); key ('m');
    at (8); key ('m'); key ('m');
    report ("keys: M adds markers, and only one in a place", markers() == "Marker 1@4.00, Marker 2@8.00", markers());
    at (0); key (juce::KeyPress::rightKey, alt);
    const double one = beat(); key (juce::KeyPress::rightKey, alt);
    const double two = beat(); key (juce::KeyPress::rightKey, alt);
    const double three = beat(); key (juce::KeyPress::leftKey, alt);
    report ("keys: Option and the arrows go between them", near (one, 4) && near (two, 8) && near (three, 8) && near (beat(), 4), juce::String (one) + ", " + juce::String (two) + ", " + juce::String (beat()));
    key (juce::KeyPress::returnKey, alt);
    report ("keys: Option-Return goes to the end", near (s.position(), s.song.lengthSeconds()) && s.position() > 0, juce::String (s.position(), 2));
    key (juce::KeyPress::returnKey);
    report ("keys: Return still goes to the start", s.position() == 0);
    key ('l', cmd | alt);           // nothing: only to show that Option isn't ignored
    report ("keys: Option-Command-L isn't Command-L", ! s.loop().on);

    at (12);
    s.play();
    wait (100);
    key ('m');
    const bool still = s.isPlaying();
    s.stop();
    report ("keys: M while the song plays, without stopping it", still && s.song.project["markers"].size() == 3 && num (s.song.project["markers"][2], "b") >= 12 && num (s.song.project["markers"][2], "b") < 14, markers());

    // Every shortcut in the menus belongs to one command
    juce::StringArray doubles;
    std::map<int, juce::String> seen;
    for (auto& n : view.getMenuBarNames())
    {
        const auto menu = view.getMenuForIndex (view.getMenuBarNames().indexOf (n), n);
        for (juce::PopupMenu::MenuItemIterator i (menu, true); i.next();)
            if (auto& item = i.getItem(); item.commandManager != nullptr)
                if (const auto [was, fresh] = seen.insert ({ item.itemID, item.text }); ! fresh && was->second != item.text) doubles.add (was->second + " and " + item.text);
    }
    report ("keys: no two menu commands share a shortcut", seen.size() > 25 && doubles.isEmpty(), doubles.isEmpty() ? juce::String ((int) seen.size()) : doubles.joinIntoString ("; "));

    const int count = s.tracks.size();
    key ('a', cmd | alt); wait (200);
    const bool sound = s.tracks.size() == count + 1 && ! s.tracks.getLast()->isInstrument();
    key ('s', cmd | alt); wait (200);
    report ("keys: Option-Command-A and S add tracks", sound && s.tracks.size() == count + 2 && s.tracks.getLast()->isInstrument());
    const auto file = out.getChildFile ("keys.png");
    juce::FileOutputStream f (file);
    f.setPosition (0); f.truncate();
    juce::PNGImageFormat().writeImageToStream (view.createComponentSnapshot (view.getLocalBounds(), true, 1.0f), f);
}

int runJoinTest (const juce::StringArray& args)
{
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        Session s ("Music Lab Studio Self Test", 0);
        const bool open = s.open (juce::File (option (args, "--song"))).wasOk();
        report ("join: open", open);
        if (open) testJoin (s, juce::File (option (args, "--out")));
        if (open) testJoinWindow (s, juce::File (option (args, "--out")));
        if (open && s.open (juce::File (option (args, "--song"))).wasOk()) testArranging (s, juce::File (option (args, "--out")));
        if (open && s.open (juce::File (option (args, "--song"))).wasOk()) testShortcuts (s, juce::File (option (args, "--out")));
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}

#include "MechanicalTest.h"
int runDeskTest (const juce::StringArray& args)
{
    testMechanicalControls();
    testNotation();
    testSound (args);
    runVuTest (args);

    const juce::File song (option (args, "--song")), out (option (args, "--out"));
    const auto effect = option (args, "--effect"), device = option (args, "--device");
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        Session s ("Music Lab Studio Self Test", device.isEmpty() ? 0 : 256);
        if (device.isNotEmpty()) { const auto e = useDevice (s, device); report ("desk: device", e.isEmpty(), e); }
        report ("desk: open", s.open (song).wasOk());

        // The song plays noise bursts on track 3 at 1.5 s and 2.75 s. Everything is judged from the exported file.
        int number = 0;
        const auto burst = [&] { const auto f = out.getChildFile ("desk-" + juce::String (++number) + ".wav"); const auto r = s.exportWav (f); if (r.failed()) report ("desk: export", false, r.getErrorMessage()); return loudness (f, 1.52, 1.58); };
        const auto near = [] (double a, double b, double by = 0.15) { return std::abs (a - b) < by; };
        const auto show = [] (double a, double b) { return juce::String (a, 2) + " dB, then " + juce::String (b, 2) + " dB"; };
        const double plain = burst();
        {
            const auto lanes = s.lanes (2);
            s.writeLane (2, lanes[0], juce::JSON::parse (R"([{"b":0,"v":1},{"b":2,"v":0.5},{"b":5,"v":0.5}])"));
            const double automated = burst();
            report ("automation: gain reaches the render", near (plain - automated, 6.02), show (plain, automated));
            report ("automation: undo restores the static fader", s.undo() && near (burst(), plain));
            const auto& vol=lanes.getReference(0);
            const auto& pan=lanes.getReference(1);
            {
                SurfaceAutomation surface;
                using M=juce::MidiMessage;
                const auto down=M::noteOn(1,106,juce::uint8(127)), up=M::noteOff(1,106);
                const auto half=M::pitchWheel(3,6826);
                const auto baseline=juce::JSON::toString(s.at(2).json);
                report("surface: manual control falls through without automation",
                       !surface.handle(s,2,half,true,true,1,10));
                s.armLane(2,vol,AutomationPass::touch);
                surface.handle(s,2,half,true,false,1,20);
                report("surface: motor echo does not start a pass",!s.pass.active());
                surface.handle(s,2,down,true,true,1,30);
                surface.handle(s,2,half,true,true,2,40);
                surface.handle(s,2,up,true,false,3.5,60);
                report("surface: fader returns to original gain",!s.pass.active()
                       && near(s.laneValue(2,vol,3),.5,.001) && near(s.laneValue(2,vol,4),1,.001));
                s.finishPass();
                const auto snapshot=juce::JSON::toString(s.at(2).json);
                report("surface: Read protects the lane and motor follows it",
                    surface.handle(s,2,half,true,true,3,100) && snapshot==juce::JSON::toString(s.at(2).json)
                    && near(surface.feedback(s,2,true,3),6826,1) && near(surface.feedback(s,2,true,4),13652.5,1)); // unity gain falls between two motor steps
                const double sung=burst();
                report("surface: hardware pass reaches export",near(plain-sung,6.02),show(plain,sung));
                report("surface: undo restores mix",s.undo() && !s.lanePoints(2,vol).size()
                    && s.at(2).json["volume"]==juce::JSON::parse(baseline)["volume"]);
                s.armLane(2,pan,AutomationPass::touch);
                surface.handle(s,2,M::controllerEvent(1,18,30),true,false,1,100);
                surface.expire(s,350);
                report("surface: encoder moves pan ring",s.pass.active() && surface.feedback(s,2,false,1)==9);
                s.followPass(1.5);
                surface.expire(s,410);
                report("surface: encoder releases after inactivity",!s.pass.active() && near(s.laneValue(2,pan,1.3),.6,.001)
                    && near(s.laneValue(2,pan,2),0,.001));
                s.finishPass();
                s.undo();
                s.armLane(2,vol,AutomationPass::latch);
                surface.handle(s,2,down,true,true,1,500);
                surface.handle(s,2,half,true,true,2,520);
                surface.handle(s,2,up,true,false,2,550);
                s.followPass(4);
                report("surface: latch holds after release",s.pass.active() && near(s.pass.value,.5,.001));
                s.stop();
                s.undo();
            }
            s.armLane(2,vol,AutomationPass::touch);
            s.followPass(1);
            report ("automation: touch waits for motion",!s.pass.active());
            s.ride(2,.5);
            s.followPass(3.5);
            s.releaseLane(2,vol);
            report ("automation: touch return", !s.pass.active() && near(s.laneValue(2,vol,3),.5,.001)
                    && near(s.laneValue(2,vol,4),1,.001) && near(s.laneValue(2,vol,1),1,.001));
            s.finishPass();
            const double touched=burst();
            report ("automation: captured touch renders", near(plain-touched,6.02),show(plain,touched));
            const auto touchFile=out.getChildFile("touch.mlab.zip");
            report ("automation: save touch",s.save(touchFile).wasOk());
            report ("automation: undo touch",s.undo() && !s.lanePoints(2,vol).size());
            s.armLane(2,pan,AutomationPass::latch);
            s.ride(1,-.75);
            s.ride(2,.65);
            s.releaseLane(2,pan);
            s.followPass(4);
            report ("automation: latch holds",s.pass.active() && near(s.pass.value,.65,.001));
            s.stop();
            report ("automation: stop disarms",s.pass.mode==AutomationPass::read && near(s.laneValue(2,pan,3),.65,.001));
            report ("automation: undo latch",s.undo() && !s.lanePoints(2,pan).size());
            s.armLane(2,vol,AutomationPass::write);
            s.followPass(0);
            report ("automation: write starts without gesture",s.pass.active());
            s.ride(2,.25);
            s.followPass(4);
            s.followPass(.1);
            report ("automation: loop disarms",s.pass.mode==AutomationPass::read && near(s.laneValue(2,vol,3),.25,.001));
            report ("automation: undo write",s.undo() && !s.lanePoints(2,vol).size());
            report ("automation: reopen touch",s.open(touchFile).wasOk() && near(s.laneValue(2,vol,3),.5,.001));
            report ("automation: restore baseline",s.open(song).wasOk());
            const auto previous = s.loop();
            const auto file = out.getChildFile ("loop-export.wav");
            s.setLoop ({ true, 2, 4 });
            const auto result = s.exportLoop (file);
            s.setLoop (previous);
            juce::AudioFormatManager formats;
            formats.registerBasicFormats();
            std::unique_ptr<juce::AudioFormatReader> reader (formats.createReaderFor (file));
            report ("loop export: two beats, no tail", result.wasOk() && reader && near (reader->lengthInSamples / reader->sampleRate, 1, 0.001)
                    && near (loudness (file, 0.52, 0.58), plain));
            const auto folder = out.getNonexistentChildFile ("stems", "");
            const auto stems = s.exportStems (folder);
            report ("stems: one file per output", stems.wasOk() && folder.findChildFiles (juce::File::findFiles, false, "*.wav").size() == 3, stems.getErrorMessage());
            const auto midi = out.getChildFile ("notes.mid");
            const auto written = s.exportMidi (midi);
            juce::MidiFile sequence;
            juce::FileInputStream stream (midi);
            report ("MIDI: tempo map plus two instruments", written.wasOk() && sequence.readFrom (stream)
                    && sequence.getNumTracks() == 3 && sequence.getTimeFormat() == 960);
        }
        auto amp = juce::JSON::parse (R"({"type":"browser-guitar-amp","params":{"model":0},"wet":1})");
        juce::StringArray levels;
        for (int i=0;i<4;++i)
        {
            auto preset = amp.clone();
            auto* params = preset["params"].getDynamicObject();
            params->setProperty ("model",i);
            for (size_t k=0;k<5;++k) params->setProperty (GuitarAmp::keys[k],GuitarAmp::voices[i].defaults[k]);
            s.setAmp (2,preset);
            levels.addIfNotAlreadyThere (juce::String (burst(),2));
        }
        report ("amp: four different exports",levels.size()==4,levels.joinIntoString (", "));
        amp.getDynamicObject()->setProperty ("bypass",true);
        s.setAmp (2,amp);
        report ("amp: bypass",near (burst(),plain,.01));
        s.setAmp (2,{});
        report ("amp: remove",near (burst(),plain,.01) && GuitarAmp::find (s.tracks[2]->json).isVoid());

        s.checkpoint(); s.setStrip (2, "trim", -6.0);
        const double trimmed = burst();
        report ("strip: trim", near (plain - trimmed, 6), show (plain, trimmed));
        s.setStrip (2, "trim", 0.0); s.setStrip (2, "lowpass", true); s.setStrip (2, "cutoff", 200.0);
        const double dull = burst();
        report ("strip: low-pass takes the top off noise", plain - dull > 15, show (plain, dull));
        s.setStrip (2, "eqOn", false);
        report ("strip: EQ off is the sound untouched", near (burst(), plain, 0.01));
        s.undo();
        report ("strip: undo", near (burst(), plain, 0.01) && ! (bool) s.tracks[2]->json["strip"]["lowpass"]);
        {
            // For selftest.mjs, which works the same curve out from the Web Audio standard.
            const auto strip = juce::JSON::parse (R"({"hpf":true,"lo":5,"loF":120,"mid":-6,"midF":700,"midQ":1.4,"upper":4,"upperF":3200,"upperQ":0.8,"hi":-3,"hiF":9000,"lowpass":true,"cutoff":7000,"resonance":1.3})");
            juce::StringArray v;
            for (const double hz : { 40.0, 100.0, 300.0, 700.0, 2000.0, 5000.0, 12000.0 }) v.add (juce::String (ChannelStrip::response (ChannelStrip::Settings (strip), hz, 48000), 3));
            report ("strip: curve", true, v.joinIntoString (" "));
        }

        // Live Choir. Noise has no pitch, so the choir sends it on as breath.
        {
            LiveChoir::Settings c;
            c.on = true; c.breath = 0;
            s.checkpoint();
            s.setChoir (2, c);
            const double held = burst();
            report ("choir: its settings reach the export", plain - held > 25, show (plain, held));
            c.mode = 0;                                             // no notes of its own: only the dry voice
            s.setChoir (2, c);
            s.playChoir (s.tracks[2]->json["id"].toString(), { 60, 64 });
            report ("choir: a chord under someone's fingers is not exported", near (burst(), plain, 0.05));
            c.note = { 55, 62, 70, -1, -1, -1 }; c.level[1] = 40; c.pan[2] = -30; c.cents[0] = 7; c.throat = 120; c.human = 35; c.preserve = true;
            s.setChoir (2, c);
            report ("choir: every setting is read back", Session::choirSettings (s.tracks[2]->json) == c);
            s.undo();
            report ("choir: undo takes it off", ! Session::hasChoir (s.tracks[2]->json) && near (burst(), plain, 0.01));
        }

        {
            auto mix = s.mixRoute (2);
            mix.send[1] = 0.5;
            s.setMixRoute (2, mix);
            const auto echo = out.getChildFile ("return-b.wav");
            const auto rendered = s.exportWav (echo);
            report ("returns: echo keeps dry level and adds a delayed burst", rendered.wasOk()
                    && near (loudness (echo, 1.52, 1.58), plain, 0.1) && loudness (echo, 1.82, 1.88) > -65);
            s.undo();
            report ("returns: undo removes the send", s.mixRoute (2).send[1] == 0 && ! s.tracks[2]->sends[1]);
            mix = s.mixRoute (2);
            mix.source = 1;
            s.setMixRoute (2, mix);
            report ("sidechain: compressor and feedback guard", s.tracks[2]->ducker != nullptr && ! s.canTrigger (2, 1)
                    && ! s.canTrigger (2, 2) && s.canTrigger (0, 2));
            s.undo();
            report ("sidechain: undo disconnects key", ! s.tracks[2]->ducker && s.trigger (2) == -1);
            s.groupChannels ({ 0, 2 });
            report ("group: two tracks share one bus", s.output (0) == 3 && s.output (2) == 3);
            report ("group: undo restores both routes", s.undo() && s.tracks.size() == 3 && s.output (2) == Session::masterIndex);
        }
        const int bus = s.addBus();
        report ("routing: a bus starts empty and feeds the master", bus == 3 && s.output (bus) == Session::masterIndex && ! s.tracks[bus]->isInstrument());
        s.setOutput (2, bus);
        const double through = burst();
        report ("routing: a channel through a bus sounds the same", s.output (2) == bus && near (through, plain, 0.05), show (plain, through));
        s.checkpoint(); s.setVolume (bus, 0.5);
        const double half = burst();
        report ("routing: the bus fader turns it down", near (plain - half, 6.02), show (plain, half));
        report ("routing: no circles", ! s.canFeed (bus, 2) && ! s.canFeed (bus, bus) && ! s.canFeed (2, 0) && s.canFeed (0, bus));
        const int second = s.addBus();
        s.setOutput (bus, second);
        report ("routing: a bus into a bus", near (burst(), half, 0.05) && ! s.canFeed (second, 2));
        s.setMute (second, true);
        report ("routing: muting the last bus silences all of it", burst() < -90);
        s.setMute (second, false);
        s.setSolo (2, true);
        report ("routing: solo is heard through its buses", near (burst(), half, 0.05));
        s.setSolo (2, false);
        s.removeTrack (second);
        report ("routing: what fed a deleted bus goes to the master", s.output (bus) == Session::masterIndex && near (burst(), half, 0.05));
        s.undo();
        report ("routing: undo plugs it back in", s.tracks.size() == 5 && s.output (bus) == second && near (burst(), half, 0.05));
        s.undo(); s.undo();
        while (s.tracks.size() > 4) s.undo();
        report ("routing: undo back to one bus", s.tracks.size() == 4 && s.output (2) == 3);

        // Printing
        const auto printed = [&] { const auto c = (*s.tracks.getLast()->json["clips"].getArray())[0]; return s.song.audioFile (c["bufferId"].toString()); };
        const double before = burst();
        // The master fader sits at 0.85 (-1.41 dB) and isn't part of a channel's print.
        s.setSolo (0, true);                                        // must not matter to the print
        auto r = s.print (bus);
        report ("print: a bus with what feeds it", r.wasOk() && near (loudness (printed(), 1.52, 1.58), before + 1.41, 0.05), r.wasOk() ? show (before, loudness (printed(), 1.52, 1.58)) : r.getErrorMessage());
        s.setSolo (0, false);
        report ("print: the song sounds the same with the print in place", (bool) s.tracks[bus]->json["mute"] && near (burst(), before, 0.05), show (before, burst()));
        s.undo(); s.undo(); s.undo();
        report ("print: undo", s.tracks.size() == 4 && near (burst(), before, 0.05));
        r = s.print (2);
        report ("print: a channel that feeds a bus goes back into it", r.wasOk() && s.output (s.tracks.size() - 1) == bus && near (burst(), before, 0.05), r.wasOk() ? show (before, burst()) : r.getErrorMessage());
        s.undo();
        report ("print: one undo takes it back", s.tracks.size() == 4 && ! (bool) s.tracks[2]->json["mute"] && near (burst(), before, 0.05));

        // The master's own effects
        if (effect.isNotEmpty())
        {
            const auto tail = [&] { const auto f = out.getChildFile ("desk-" + juce::String (++number) + ".wav"); s.exportWav (f); return loudness (f, 1.75, 2.4); };
            const double dry = tail();
            const auto loaded = load (s, Session::masterIndex, juce::File (effect));
            const double wet = tail();
            report ("master: an effect on the whole mix", loaded.wasOk() && s.slots (Session::masterIndex).size() == 1 && wet > dry + 12, loaded.wasOk() ? show (dry, wet) : loaded.getErrorMessage());
            const auto id = s.slots (Session::masterIndex)[0].id;
            s.setSlotOn (Session::masterIndex, id, false);
            report ("master: effect off", near (tail(), dry, 1));
            s.undo();
            report ("master: undo turns it on", s.slots (Session::masterIndex)[0].on && near (tail(), wet, 2));
            r = s.print (Session::masterIndex);
            report ("master: printing the mix keeps its effect", r.wasOk() && near (loudness (printed(), 1.75, 2.4), wet, 2) && (bool) s.tracks.getLast()->json["mute"]);
            s.undo();
            s.removeSlot (Session::masterIndex, id);
            s.undo();
            for (int i = 0; i < 600 && s.masterInserts() < 1; ++i) wait (50);
            report ("master: undo brings a removed effect back", s.slots (Session::masterIndex).size() == 1 && s.masterInserts() == 1);
        }

        s.setKey (7, "major", true);
        s.setSig (3, 4);
        s.setTempo (90);
        report ("session: tempo, time and key", s.barLength() == 3 && std::abs (s.song.secondsPerBeat() - 60.0 / 90) < 1.0e-9 && notation::Key::of (s.song.project).name() == "G major");
        s.undo(); s.undo();
        report ("session: undo", std::abs (s.song.secondsPerBeat() - 0.5) < 1.0e-9 && s.barLength() == 4 && notation::Key::of (s.song.project).root == 7);
        s.save (out.getChildFile ("desk.mlab.zip"));
        r = s.open (out.getChildFile ("desk.mlab.zip"));
        if (effect.isNotEmpty()) for (int i = 0; i < 600 && s.masterInserts() < 1; ++i) wait (50);
        report ("desk: saved and opened again", r.wasOk() && s.output (2) == bus && (effect.isEmpty() || s.masterInserts() == 1));

        //======================================================================
        MainView view (s);
        wait (400);
        const auto picture = [&] (juce::Component& c, const juce::String& name)
        {
            juce::FileOutputStream f (out.getChildFile (name + ".png"));
            f.setPosition (0); f.truncate();
            juce::PNGImageFormat().writeImageToStream (c.createComponentSnapshot (c.getLocalBounds(), true, 2.0f), f);
        };
        const auto press = [&] (const juce::String& text) { auto* b = findChild<juce::TextButton> (view, [&] (auto& c) { return c.getButtonText() == text && c.isEnabled(); }); if (b != nullptr) b->triggerClick(); wait (300); return b != nullptr; };

        if (device.isNotEmpty())
        {
            // A take is on screen while it is being played, not after.
            const auto in = s.inputs();
            const int row = s.addTrack (false);
            view.select (row);
            s.setPosition (0.5);
            r = in.isEmpty() ? juce::Result::fail ("no input") : s.record (row, in[0]);
            wait (1600);                                             // past the burst at 1.5 s
            s.followTakes();
            const auto live = s.tracks[row]->live;
            const float peak = live.wave != nullptr ? live.wave->thumb->getApproximatePeak() : 0;
            report ("live: the wave is there while recording", r.wasOk() && s.isRecording() && live.on && live.length() > 0.8 && peak > 0.1f, r.wasOk() ? juce::String (live.length(), 2) + " s so far, peak " + juce::String (peak, 2) : r.getErrorMessage());
            float early = 0, late = 0, low = 0;
            if (live.wave != nullptr) { live.wave->thumb->getApproximateMinMax (0.1, 0.7, 0, low, early); live.wave->thumb->getApproximateMinMax (1.5 - live.start - 0.05, 1.5 - live.start + 0.15, 0, low, late); }
            report ("live: the burst is drawn where it was played", late > 0.1f && late > early * 5, juce::String (early, 3) + " before, " + juce::String (late, 3) + " at the burst");
            picture (view, "desk-1-live-audio");
            s.stop(); wait (500);
            report ("live: gone when the take is a clip", ! s.tracks[row]->live.on && s.tracks[row]->json["clips"].size() == 1);

            s.setPosition (8);
            r = s.recordKeys (0);
            wait (500);
            s.playKey (60, 0.9f, true); wait (250); s.playKey (60, 0, false); s.playKey (64, 0.5f, true); wait (400);
            s.followTakes();
            const auto notes = s.tracks[0]->live.notes;
            report ("live: notes appear as they are played, the held one still open", r.wasOk() && notes.size() == 2 && notes[0].pitch == 60 && ! notes[0].held && notes[0].end - notes[0].start > 0.15 && notes[1].held && notes[1].start > notes[0].start, juce::String ((int) notes.size()) + " notes");
            picture (view, "desk-2-live-midi");
            s.playKey (64, 0, false); wait (100);
            s.stop(); wait (400);
            const auto clip = (*s.tracks[0]->json["clips"].getArray()).getLast();
            const double start = SongFile::number (clip, "start", 0) * s.song.secondsPerBeat() + (double) clip["notes"][0]["start"] * s.song.secondsPerBeat();
            report ("live: the take keeps them where they were drawn", clip["notes"].size() == 2 && notes.size() == 2 && std::abs (start - notes[0].start) < 0.03, juce::String (start, 3) + " s and " + juce::String (notes.empty() ? 0.0 : notes[0].start, 3) + " s");

            // One channel recorded into another as it plays
            const int to = s.addTrack (false);
            juce::Array<Session::Input> from = s.channelInputs (to);
            Session::Input chosen;
            for (auto& i : from) if (i.from == s.tracks[bus]->json["id"].toString()) chosen = i;
            s.setPosition (1);
            r = s.record (to, chosen);
            wait (1500);
            s.stop(); wait (600);
            const auto take = (*s.tracks[to]->json["clips"].getArray())[0];
            const auto file = s.song.audioFile (take["bufferId"].toString());
            const double at = 1.5 - (SongFile::number (take, "start", 0) * s.song.secondsPerBeat() - SongFile::number (take, "offset", 0));
            const double level = loudness (file, at + 0.03, at + 0.07), dry = loudness (file, juce::jmax (0.0, at - 0.3), at - 0.05);
            report ("live: a channel records another channel", r.wasOk() && level > -40 && level > dry + 25, r.wasOk() ? juce::String (dry, 1) + " dB before, " + juce::String (level, 1) + " dB at the burst" : r.getErrorMessage());
            report ("live: the channel it records can't be fed by it", ! s.canFeed (bus, to) || ! s.channelInputs (bus).isEmpty());
        }

        // The Live Choir screen, with the sound card closed so nothing is heard
        {
            auto& card = s.getEngine().getDeviceManager().deviceManager;
            card.closeAudioDevice();
            ChoirView page (s, 2);
            const auto saved = [&] { return Session::choirSettings (s.tracks[2]->json); };
            const auto push = [&] (const juce::String& words) { auto* b = findChild<juce::Button> (page, [&] (auto& c) { return c.getButtonText() == words && c.isEnabled(); }); if (b != nullptr) b->triggerClick(); wait (150); return b != nullptr; };
            report ("choir screen: opening it changes nothing", ! Session::hasChoir (s.tracks[2]->json) && ! page.settings().on);
            report ("choir screen: a chord turns it on", push ("Cmaj7") && saved().on && saved().chord() == std::vector<int> { 60, 64, 67, 71 });
            report ("choir screen: a character keeps the chord", push ("Giants") && saved().throat == 135 && saved().preserve && saved().chord().size() == 4);
            for (const int n : { 48, 50, 52 }) page.toggleNote (n);
            report ("choir screen: six voices, the oldest makes room", saved().chord() == std::vector<int> { 48, 50, 52, 64, 67, 71 });
            page.setMidi (true);
            page.midi (juce::MidiMessage::noteOn (1, 57, 0.8f)); page.midi (juce::MidiMessage::noteOn (1, 64, 0.8f)); page.midi (juce::MidiMessage::noteOff (1, 57));
            const bool sings = page.singing() == std::vector<int> { 64 } && saved().chord().size() == 6;
            page.setMidi (false);
            report ("choir screen: MIDI keys sing and leave the song's chord alone", sings && page.singing().size() == 6);
            report ("choir screen: off keeps the settings", push ("On") && ! saved().on && saved().throat == 135);
            s.undo(); s.undo(); page.follow();
            report ("choir screen: undo shows on the screen", page.singing() == std::vector<int> { 48, 50, 60, 64, 67, 71 } && page.settings().on, juce::String ((int) page.singing().size()) + " voices");
            push ("Natural choir"); push ("C major");

            auto& trial = page.audition();
            trial.prepare (48000, 512, {});
            page.start (ChoirAudition::vowel);
            page.record();
            std::vector<float> l (512), r (512);
            float* outs[] { l.data(), r.data() };
            for (int i = 0; i < 188; ++i) trial.render (nullptr, 0, outs, 2, 512);
            const double hz = trial.heard();
            wait (200);
            picture (page, "desk-choir-1");
            page.record();
            report ("choir screen: the demo vowel is heard as A3", std::abs (hz - 220) < 1, juce::String (hz, 1) + " Hz");
            const int count = s.tracks.size();
            report ("choir screen: a take goes on a new track", push ("Add to song") && s.tracks.size() == count + 1 && loudness (s.song.audioFile ((*s.tracks[count]->json["clips"].getArray())[0]["bufferId"].toString()), 1, 1.9) > -40);
            page.stop();
            s.undo();
            page.follow();
            page.setSize (900, 680);
            picture (page, "desk-choir-2-small");
            push ("Off"); push ("Clear");
            s.setChoir (2, LiveChoir::Settings());
            card.restartLastAudioDevice();
        }

        // The windows
        picture (view, "desk-3-mixer");
        view.select (Session::masterIndex);
        wait (200);
        wait (1500);
        picture (view, "desk-4-master");
        report ("window: the master can be chosen", findChild<juce::Label> (view, [] (auto& l) { return l.getText().startsWith ("The master"); }) != nullptr);
        report ("console: opens", press ("Console") && ! findChild<juce::TextButton> (view, [] (auto& b) { return b.getButtonText() == "+ Channel"; })->getBounds().isEmpty());
        view.select (2);
        wait (200);
        {
            float a[]{1,-1,1,-1}, b[]{-1,1,-1,1}, zero[4]{};
            Probe mono,reverse;
            mono.monitorStereo=true;reverse.monitorStereo=true;
            mono.measure(a,a,4,48000);reverse.measure(a,b,4,48000);
            report("bridge: mono",mono.correlation()>.999 && mono.correlation()<=1);
            report("bridge: inverted",reverse.correlation()<-.999);
            mono.measure(a,zero,4,48000);
            report("bridge: silent side unavailable",mono.correlation()>1);
            auto* toggle=findChild<juce::TextButton>(view,[](auto& b){return b.getButtonText()=="Bridge";});
            if(toggle && !toggle->getToggleState())press("Bridge");
            wait(300);
            report("bridge: master probe",!s.stages(Session::masterIndex).isEmpty() && s.stages(Session::masterIndex).getLast().in!=nullptr);
        }
        picture (view, "desk-5-console");
        {
            auto* a=findChild<juce::TextButton>(view,[](auto& b){return b.getTitle()=="Mix A";});
            const double base=SongFile::number(s.at(2).json,"volume",.8);
            const double alt=base>.4?.2:.8;
            if(a){a->triggerClick();wait(130);}
            s.setVolume(2,alt);
            if(a){a->triggerClick();wait(170);}
            const double mid=SongFile::number(s.at(2).json,"volume",.8);
            report("scene: glide moves between endpoints",a && (mid-base)*(mid-alt)<0);
            wait(350);
            report("scene: exact recall",near(SongFile::number(s.at(2).json,"volume",.8),base,.0001));
            report("scene: one step undo",a && s.undo() && near(SongFile::number(s.at(2).json,"volume",.8),alt,.0001));
            s.setVolume(2,base);wait(150);
        }
        {
            auto snapshot=juce::JSON::toString(s.song.project);
            MonitorOut m;juce::MidiBuffer midi;juce::AudioBuffer<float> buf(4,2048);
            auto run=[&]{
                buf.clear();
                for(int i=0;i<2048;++i){buf.setSample(0,i,.8f);buf.setSample(1,i,-.4f);}
                m.processBlock(buf,midi);
            };
            m.prepareToPlay(48000,2048);run();
            report("monitor: unity",near(buf.getSample(0,2047),.8,.0001));
            m.mono=true;run();
            report("monitor: mono",near(buf.getSample(0,2047),.2,.0001)&&near(buf.getSample(1,2047),.2,.0001));
            m.gain=.1f;m.destination=2;run();
            report("monitor: B and dim",buf.getSample(0,2047)==0 && near(buf.getSample(2,2047),.02,.0001));
            m.gain=0;run();
            report("monitor: mute",buf.getSample(2,2047)==0);
            press("Monitor");wait(200);
            auto* dial=findChild<juce::Slider>(view,[](auto& c){return c.getName()=="Monitor level in dB";});
            report("monitor: control visible",dial && dial->isVisible() && dial->getParentComponent()->isVisible() && dial->getWidth()>=50 &&
                   view.getLocalBounds().contains(view.getLocalArea(dial,dial->getLocalBounds())));
            if(dial) dial->setValue(-9,juce::sendNotificationSync);
            report("monitor: knob changes playback gain",near(s.monitorOut->gain.load(),std::pow(10.,-.45),.0001));
            wait(200);picture(view,"control-room");
            if(dial) dial->setValue(0,juce::sendNotificationSync);
            press("Monitor");
            report("monitor: project unchanged",snapshot==juce::JSON::toString(s.song.project));
        }
        {
            auto* volume = findChild<juce::Slider> (view, [](auto& c) { return c.getSliderStyle()==juce::Slider::LinearVertical && c.getTitle().endsWith (" volume"); });
            const int oldHeight = volume ? volume->getHeight() : 0;
            const auto before = juce::JSON::toString(s.song.project);
            const bool focused = press ("Faders");
            report ("console: long fader travel", focused && volume && volume->getHeight()>oldHeight+100);
            picture (view,"desk-faders");
            report ("console: rack access",findChild<juce::TextButton> (view,[&](auto& c) {return c.getTitle()==s.at(2).json["name"].toString()+" rack" && c.isVisible();})!=nullptr);
            report ("console: focus restores layout", press ("Faders") && volume && volume->getHeight()==oldHeight && before==juce::JSON::toString(s.song.project));
        }
        {
            const auto volume=s.lanes(2)[0];
            s.writeLane(2,volume,juce::JSON::parse(R"([{"b":0,"v":0.15},{"b":3,"v":1},{"b":6,"v":0.6},{"b":9,"v":0.6},{"b":12,"v":1.1},{"b":16,"v":0}])"));
            s.setPosition(1.5*s.song.secondsPerBeat());
            wait(180);
            auto* fader=findChild<juce::Slider>(view,[&](auto& slider){
                return slider.getSliderStyle()==juce::Slider::LinearVertical && slider.getTitle()==s.at(2).json["name"].toString()+" volume";
            });
            report("automation: fader follows playhead",fader && near(fader->getValue(),.575,.005));
            AutomationPanel lanes(s,2);
            auto* ease=findChild<juce::TextButton>(lanes,[](auto& b){return b.getButtonText()=="Smooth";});
            if(ease) { ease->triggerClick();wait(200); }
            report("automation: smooth preserves anchors",s.lanePoints(2,volume).size()==34 && near(s.laneValue(2,volume,3),1,.001));
            picture(lanes,"desk-automation");
            auto* modes=findChild<juce::ComboBox>(lanes,[](auto& b){return b.getTitle()=="Automation mode";});
            if(modes) modes->setSelectedId(AutomationPass::touch,juce::sendNotificationSync);
            report("automation: panel arms touch",s.armed(2,volume) && s.pass.mode==AutomationPass::touch);
            wait(150);picture(view,"motor-touch");
            s.finishPass();
            s.undo();s.undo();s.rewind();
        }
        const bool screen = juce::Desktop::getInstance().getDisplays().getPrimaryDisplay() != nullptr;
        if (! screen) juce::Logger::writeToLog ("No display: skipping Choir window and Insert popup checks. Testing score offscreen.");
        if (screen)
        {
            const auto window = [] { ChoirWindow* w = nullptr; for (int i = 0; i < juce::TopLevelWindow::getNumTopLevelWindows(); ++i) if (auto* c = dynamic_cast<ChoirWindow*> (juce::TopLevelWindow::getTopLevelWindow (i))) w = c; return w; };
            const bool pressed = press ("Choir");
            const int on = window() != nullptr ? window()->view.trackIndex() : -1;
            report ("choir screen: the Choir button opens it for its channel", pressed && on >= 0, "track " + juce::String (on + 1));
            if (window() != nullptr) window()->closeButtonPressed();
            wait (200);
            report ("choir screen: closes", window() == nullptr);
            press ("Choir");
            if (window() != nullptr) s.removeTrack (window()->view.trackIndex());
            wait (300);
            report ("choir screen: goes away with its track", window() == nullptr);
            s.undo();
            wait (300);
            view.select (2);
        }
        auto* knob = findChild<juce::Slider> (view, [&] (auto& c) { return c.getTitle() == s.tracks[2]->json["name"].toString() + " high gain" && c.isShowing() == view.isShowing(); });
        if (knob != nullptr) { s.checkpoint(); knob->setValue (6, juce::sendNotificationSync); }
        report ("console: an EQ knob turns the channel's EQ", knob != nullptr && (double) s.tracks[2]->json["strip"]["hi"] == 6);
        // Choosing a channel refreshes its buttons while the click is still being handled, so each menu has to open on the right one.
        for (int row = -1; screen && row < s.tracks.size(); ++row)
        {
            const int channel = row < 0 ? Session::masterIndex : row;
            const auto title = s.at (channel).json["name"].toString() + " channel";
            auto* strip = findChild<juce::Component> (view, [&] (auto& c) { return c.getTitle() == title; });
            auto* insert = strip == nullptr ? nullptr : findChild<juce::TextButton> (*strip, [] (auto& b) { return b.getButtonText() == "+ Insert"; });
            if (insert != nullptr) insert->onClick();
            auto& desktop = juce::Desktop::getInstance();
            auto* menu = desktop.getNumComponents() > 0 ? desktop.getComponent (desktop.getNumComponents() - 1) : nullptr;
            if (menu != nullptr && menu != view.getTopLevelComponent()) picture (*menu, "desk-insert-" + juce::String (row + 1));
            const bool open = juce::PopupMenu::dismissAllActiveMenus();         // at once: a menu closes by itself while another app is in front
            wait (200);
            report ("console: + Insert opens its menu on " + title, insert != nullptr && open);
        }
        view.select (2);
        const auto size = view.getBounds();
        view.setSize (960, 560); wait (100);
        picture (view, "desk-6-console-small");
        {
            const auto before = juce::JSON::toString (s.song.project);
            const bool patch = press ("Patch");
            auto slider = [&] (const juce::String& name) { return findChild<juce::Slider> (view, [&] (auto& f) { return f.getTitle() == name; }); };
            picture (view, "desk-6-patch");
            {
                auto button = [&] (const juce::String& title) { return findChild<juce::TextButton> (view,[&](auto& c){return c.getTitle()==title;}); };
                auto* prev=button("Previous channel bank");
                auto* next=button("Next channel bank");
                auto* master=slider("Master volume");
                const auto fixed=master ? master->getScreenBounds() : juce::Rectangle<int>();
                if (prev && prev->isEnabled()) { prev->triggerClick(); wait(250); }
                auto* a=slider(s.at(0).json["name"].toString()+" send A");
                auto* b=slider(s.at(0).json["name"].toString()+" send B");
                const int x=a ? a->getScreenX() : 0;
                report("console: inline sends fit compact strips",a && b && a->isVisible() && b->isVisible() && a->getWidth()>=32 && !a->getBounds().intersects(b->getBounds()));
                if (next && next->isEnabled()) { next->triggerClick(); wait(250); }
                report("console: page through channels",a && a->getScreenX()<x);
                report("console: master stays fixed",master && fixed==master->getScreenBounds() && !fixed.isEmpty());
                if (prev && prev->isEnabled()) { prev->triggerClick(); wait(250); }
                report("console: bank navigation leaves mix intact",a && a->getScreenX()==x && before==juce::JSON::toString(s.song.project),juce::String(x)+" to "+juce::String(a ? a->getScreenX() : -1));
                const auto old=s.mixRoute(0);
                const double amount=old.send[1]>.5 ? 19 : 76;
                if (b) b->setValue(amount,juce::sendNotificationSync);
                const auto routed=s.mixRoute(0);
                report("console: inline send B preserves A and shared return",b && near(routed.send[1]*100,amount,.001) && routed.send[0]==old.send[0] && routed.level[1]==old.level[1]);
                if (b) {s.undo(); wait(250);}
                report("console: inline send undo",s.mixRoute(0).send[1]==old.send[1]);
                view.select(2);
            }
            auto* wheel=findChild<JogWheel>(view,[](auto&){return true;});
            report("jog: wheel present",wheel && wheel->getWidth()==40);
            if(wheel){
                auto saved=s.position();
                s.setPosition(0);
                wheel->keyPressed(juce::KeyPress(juce::KeyPress::leftKey));
                report("jog: start clamp",near(s.position(),0,.001));
                wheel->step(4,false);
                report("jog: quarter beat",near(s.position(),s.song.secondsPerBeat()/4,.001));
                wheel->step(-1,true);
                report("jog: fine reverse",near(s.position(),s.song.secondsPerBeat()/4-.01,.001));
                s.setPosition(saved);
            }
            auto* bay=findChild<PatchPanel>(view,[](auto&){return true;});
            report("patch: panel available",bay && bay->isVisible() && bay->getHeight()>=110);
            if(bay)
            {
                const auto drop=[&](int port,bool cancel=false)
                {
                    const auto now=juce::Time::getCurrentTime();
                    const auto src=juce::Desktop::getInstance().getMainMouseSource();
                    auto event=[&](juce::Point<float> p,bool moved){
                        return juce::MouseEvent(src,p,juce::ModifierKeys::leftButtonModifier,1,0,0,0,0,bay,bay,now,bay->origin(),now,1,moved);
                    };
                    const auto p=port<0?juce::Point<float>(-5,-5):bay->socket(port);
                    bay->mouseDown(event(bay->origin(),false));
                    bay->mouseDrag(event(p,true));
                    if(cancel)bay->keyPressed(juce::KeyPress(juce::KeyPress::escapeKey));
                    bay->mouseUp(event(p,true));
                    wait(100);
                };
                const int original=s.output(2);
                drop(-1);drop(0,true);
                report("patch: invalid drop and Escape preserve routing",s.output(2)==original && !bay->pulling);
                drop(0);
                report("patch: output drag reaches master",original>=0 && s.output(2)==Session::masterIndex);
                if(s.output(2)!=original){s.undo();wait(180);}
                view.select(2);
                bay->modes[1].triggerClick();wait(180);
                const auto old=s.mixRoute(2);
                const int bus=old.send[0]==0?0:1;
                drop(bus);
                const auto now=s.mixRoute(2);
                report("patch: drag connects FX without changing the other bus",now.send[bus]==(old.send[bus]>0?old.send[bus]:.25) && now.send[1-bus]==old.send[1-bus]);
                if(now.send[bus]!=old.send[bus])
                {
                    picture(view,"patch-aux");
                    bay->targets[bus].triggerClick();wait(180);
                    report("patch: click disconnects FX",s.mixRoute(2).send[bus]==0);
                    s.undo();wait(150);s.undo();wait(150);
                }
                view.select(2);
                bay->modes[2].triggerClick();wait(180);
                const int key=s.mixRoute(2).source;
                const int candidate=bay->ports.size()>1?bay->ports[1].id:-1;
                drop(1);
                report("patch: key source direction",candidate>=0 && s.mixRoute(2).source==candidate);
                if(s.mixRoute(2).source!=key){s.undo();wait(180);}
                view.select(2);
                bay->modes[0].triggerClick();wait(180);
                report("patch: undo restores original project",before==juce::JSON::toString(s.song.project));
                view.setSize(1280,840);wait(100);
                picture(view,"patch-wide");
                view.setSize(960,560);wait(100);
            }
            auto* jack = findChild<juce::TextButton> (view, [](auto& c) { return c.getTitle()=="Patch to Master"; });
            const int target = s.output(2);
            if (jack) { jack->triggerClick(); wait(250); }
            report ("console: patch output jack",jack && target>=0 && s.output(2)==Session::masterIndex);
            if (s.output(2)!=target) { s.undo(); wait(200); }
            report ("console: patch undo",s.output(2)==target);
            view.select(2);
            const bool dock = press ("Dock rack");
            picture (view, "desk-6-dock");
            const bool back = press ("Dock rack") && press ("Patch");
            report ("console: layout leaves the song intact", patch && dock && back && before == juce::JSON::toString (s.song.project));
            view.select (2);
            auto* send = slider ("Send A");
            auto* level = slider ("Return B");
            const auto original = s.mixRoute (2);
            const int amount = original.send[0] < 0.5 ? 63 : 27;
            if (send) send->setValue (amount, juce::sendNotificationSync);
            report ("console: patch changes selected send", send && std::abs (s.mixRoute (2).send[0] * 100 - amount) < 0.01);
            if (send) { s.undo(); wait (200); }
            if (level) level->setValue (37, juce::sendNotificationSync);
            report ("console: shared return reaches other tracks", level && std::abs (s.mixRoute (1).level[1] - 0.37) < 0.001);
            if (level) { s.undo(); wait (200); }
            report ("console: undo restores routing", s.mixRoute (2).send[0] == original.send[0] && s.mixRoute (2).level[1] == original.level[1]);
            press ("Patch");
            view.select (2);
        }
        view.setBounds (size);
        report ("console: back to the timeline", press ("Mixer"));
        picture (view, "desk-7-back");

        // Sheet music, by hand
        const int keysRow = 0;
        const auto id = s.addNotesClip (keysRow, 16, 8);
        auto window = screen ? std::make_unique<ScoreWindow> (s, view) : nullptr;
        auto offscreen = screen ? nullptr : std::make_unique<ScoreView> (s);
        auto& page = window ? window->view : *offscreen;
        if (window) window->setSize (1120, 640);
        else page.setVisible (true);  // JUCE hit-testing ignores hidden components.
        page.setSize (1120, 640);
        report ("score: opens an empty clip", page.open (keysRow, id) && page.page().bars.size() == 2);
        const auto type = [&] (const juce::String& keys) { for (auto c : keys) page.press (juce::KeyPress (c)); };
        const auto tune = [&] { juce::StringArray l; if (auto* n = s.clip (keysRow, id)["notes"].getArray()) for (auto& i : *n) l.add (juce::String ((int) i["pitch"]) + "@" + juce::String ((double) i["start"], 2) + "+" + juce::String ((double) i["duration"], 2)); return l.joinIntoString (" "); };
        page.setWriting (true);
        type ("4gab8cd2g");                                         // the key is G major, so nothing needs a sharp
        report ("score: typing letters writes a tune", tune() == "67@0.00+1.00 69@1.00+1.00 71@2.00+1.00 72@3.00+0.50 74@3.50+0.50 79@4.00+2.00" || tune() == "55@0.00+1.00 57@1.00+1.00 59@2.00+1.00 60@3.00+0.50 62@3.50+0.50 67@4.00+2.00", tune());
        type ("4f");
        report ("score: F is F sharp in G major", (int) (*s.clip (keysRow, id)["notes"].getArray()).getLast()["pitch"] % 12 == 6, tune());
        page.setWriting (false);
        {
            const auto before = tune();
            auto cmd = [&] (char c) { page.press (juce::KeyPress (c, juce::ModifierKeys::commandModifier, 0)); };
            page.choose ({ 6 });
            cmd ('D');
            report ("score: duplicate follows phrase", tune().startsWith (before + " ") && tune().endsWith ("@7.00+1.00"), tune());
            s.undo(); page.follow();
            report ("score: duplicate undoes in one edit", tune() == before);
            page.choose ({ 0, 2 });
            cmd ('X');
            report ("score: cut only selected notes", s.clip (keysRow, id)["notes"].size() == 5);
            cmd ('V');
            report ("score: paste restores spacing", tune() == before, tune());
            cmd ('C');
            page.choose ({ 0 });
            cmd ('V');
            report ("score: paste rejects doubled unison", tune() == before);
        }
        page.choose ({ 0 });
        page.press (juce::KeyPress (juce::KeyPress::upKey));
        const bool up = tune().startsWith ("69@") || tune().startsWith ("57@");
        s.undo(); page.follow();
        report ("score: an arrow moves one step, and undo takes it back", up && (tune().startsWith ("67@") || tune().startsWith ("55@")), tune());
        page.choose ({ 1 });
        page.toggleMark ("staccato");
        report ("score: staccato is heard as well as drawn", (double) s.clip (keysRow, id)["notes"][1]["duration"] == 0.5 && (double) s.clip (keysRow, id)["notes"][1]["written"] == 1.0);
        page.choose ({ 0 }); page.setDynamic ("p");
        page.choose ({ 5 }); page.setDynamic ("f");
        page.choose ({ 2, 3, 4, 5 }); page.addHairpin (true);
        page.choose ({ 0, 1, 2 }); page.addSlur();
        page.choose ({ 6 }); page.toggleMark ("accent");
        juce::StringArray v;
        for (auto& n : *s.clip (keysRow, id)["notes"].getArray()) v.add (juce::String ((double) n["velocity"], 2));
        report ("score: dynamics and a crescendo change how it plays", v.joinIntoString (" ") == "0.45 0.45 0.45 0.64 0.73 0.82 0.98", v.joinIntoString (" "));
        page.setWriting (true);
        const auto spot = page.placeOf (7.0, notation::spell (71, notation::Key()).step);
        const auto source = juce::Desktop::getInstance().getMainMouseSource();
        const auto now = juce::Time::getCurrentTime();
        if (auto* target = page.getComponentAt (spot.toInt()))
        {
            const auto p = target->getLocalPoint (&page, spot);
            target->mouseDown ({ source, p, juce::ModifierKeys::leftButtonModifier, 1.0f, 0, 0, 0, 0, target, target, now, p, now, 1, false });
            target->mouseUp ({ source, p, juce::ModifierKeys(), 1.0f, 0, 0, 0, 0, target, target, now, p, now, 1, false });
        }
        report ("score: a click writes a note where it points", tune().contains ("71@7.00+1.00"), tune());
        page.setWriting (false);
        wait (100);
        picture (page, "desk-8-score");

        // Every kind of thing at once, for the eye: a piano part with two hands, two voices, ties, triplets and sharps
        s.setKey (3, "major", false);
        const auto rich = s.addNotesClip (keysRow, 32, 16);
        juce::Array<juce::var> many;
        for (auto& [p, at, len] : std::vector<std::tuple<int, double, double>> { { 75, 0, 1 }, { 72, 0, 1 }, { 67, 0, 1 }, { 77, 1, 0.5 }, { 79, 1.5, 0.5 }, { 80, 2, 1.0 / 3 }, { 79, 2 + 1.0 / 3, 1.0 / 3 }, { 77, 2 + 2.0 / 3, 1.0 / 3 }, { 75, 3, 0.25 }, { 77, 3.25, 0.25 }, { 79, 3.5, 0.5 },
                { 78, 4, 1.5 }, { 79, 5.5, 0.5 }, { 82, 6, 3 }, { 70, 6, 1 }, { 71, 7, 1 }, { 72, 8, 1 }, { 84, 9, 0.75 }, { 82, 9.75, 0.25 }, { 80, 10, 2 }, { 74, 10, 2 }, { 75, 12, 4 }, { 67, 12, 4 },
                { 39, 0, 2 }, { 51, 0, 2 }, { 46, 2, 2 }, { 58, 2, 2 }, { 44, 4, 4 }, { 51, 4, 4 }, { 56, 4, 4 }, { 46, 8, 4 }, { 53, 8, 4 }, { 56, 8, 4 }, { 39, 12, 4 }, { 46, 12, 4 }, { 55, 12, 4 } })
        {
            auto* n = new juce::DynamicObject();
            n->setProperty ("pitch", p); n->setProperty ("start", at); n->setProperty ("duration", len); n->setProperty ("velocity", 0.7);
            many.add (juce::var (n));
        }
        s.setNotes (keysRow, rich, many);
        page.open (keysRow, rich);
        report ("score: two hands get a piano staff", page.page().staves.size() == 2);
        juce::StringArray chordNames;
        picture (page, "desk-9-score-piano");
        const auto original = juce::JSON::toString (s.clip (keysRow, rich));
        page.setSize (900, 460);
        report ("score: grand staff keeps simultaneous attacks aligned", std::abs (page.placeOf (0).x - page.placeOf (1).x) < 0.01f && page.placeOf (0).x > 0);
        report ("score: responsive engraving keeps source notes intact", original == juce::JSON::toString (s.clip (keysRow, rich)));
        page.setSize (1120, 640);
        {
            const auto loose = s.addNotesClip (keysRow, 64, 32);
            juce::Array<juce::var> list;
            for (auto& n : playedTake()) { auto* o = new juce::DynamicObject(); o->setProperty ("pitch", n.pitch); o->setProperty ("start", n.start); o->setProperty ("duration", n.length); o->setProperty ("velocity", 0.7); list.add (juce::var (o)); }
            s.setNotes (keysRow, loose, list);
            page.open (keysRow, loose);
            picture (page, "desk-9-score-played");
            page.open (keysRow, rich);
        }
        const int findingsBefore = (int) page.findings().size();
        for (int i = 0; i < findingsBefore; ++i) if (page.findings()[(size_t) i].to >= 0 && page.findings()[(size_t) i].kind == "Key") { page.fix (i); break; }
        report ("score: Fix brings a note into the key", (int) page.findings().size() < findingsBefore, juce::String (findingsBefore) + " hints, then " + juce::String ((int) page.findings().size()));

        const auto next = notation::after ({}, notation::Key::of (s.song.project));
        const auto third = s.addNotesClip (keysRow, 48, 4);
        page.open (keysRow, third);
        page.addChord (next[0]); page.addChord (next[1]);
        report ("score: a suggested chord is written, and the page grows", s.clip (keysRow, third)["notes"].size() == 6 && s.clipLength (s.clip (keysRow, third)) == 8, tune());

        const int drumRow = 1;
        page.open (drumRow, (*s.tracks[drumRow]->json["clips"].getArray())[0]["id"].toString());
        page.setWriting (true);
        picture (page, "desk-10-score-drums");
        report ("score: drums are written on a drum staff", page.page().staves[0] == notation::Staff::drums);
        page.setSize (900, 420);
        picture (page, "desk-11-score-small");
        page.setWriting (false);
        type ("f");
        auto& full = page.page();
        report ("score: full score combines pitched and drum staves", full.staves.size() >= 2 && std::find (full.staves.begin(), full.staves.end(), notation::Staff::drums) != full.staves.end());
        report ("score: preserves absolute clip starts", std::find (full.start.begin(), full.start.end(), 16 * 24) != full.start.end());
        page.setSize (1140, 800);
        page.showPlayhead (s.song.secondsPerBeat() * 2);
        picture (page, "desk-12-full");
        const auto prior = juce::JSON::toString (s.tracks[drumRow]->json);
        type ("n4g");
        report ("score: conductor view read only", prior == juce::JSON::toString (s.tracks[drumRow]->json));
        type ("f");
        report ("score: returns to original drum clip", page.page().staves.size() == 1 && page.page().staves.front() == notation::Staff::drums);
        const auto savedDrum = page.clipId();
        const auto dense = s.addNotesClip (keysRow, 112, 4);
        juce::Array<juce::var> cluster;
        for (int i = 0; i < 16; ++i)
            for (int pitch : { 61, 64, 66, 69, 71 })
            {
                auto event = many[0].clone();
                event.getDynamicObject()->setProperty ("start", i * 0.25);
                event.getDynamicObject()->setProperty ("duration", 0.25);
                event.getDynamicObject()->setProperty ("pitch", pitch - (i % 2));
                cluster.add (event);
            }
        s.setNotes (keysRow, dense, cluster);
        page.open (keysRow, dense);
        page.setSize (900, 460);
        picture (page, "desk-13-chromatic");
        report ("score: dense attacks retain horizontal space", page.placeOf (5).x - page.placeOf (0).x > 30);
        s.deleteClip (keysRow, dense);
        const auto duet = s.addNotesClip (keysRow, 120, 4);
        page.open (keysRow, duet);
        page.setSize (1120, 640);
        page.setWriting (true);
        type ("v2cc");
        type ("v4");
        for (int i = 0; i < 4; ++i) page.press (juce::KeyPress (juce::KeyPress::leftKey));
        type ("g0ab");
        page.setWriting (false);
        auto countVoice = [&] (int v, bool rest)
        {
            int n = 0;
            for (auto& bar : page.page().bars) for (auto& piece : bar.pieces)
                if (piece.voice == v && piece.rest() == rest) ++n;
            return n;
        };
        report ("score: writing voice two preserves voice one", s.clip (keysRow, duet)["notes"].size() == 5 && countVoice (0, false) == 2 && countVoice (1, false) == 3);
        report ("score: independent lower voice rest", countVoice (1, true) == 1 && countVoice (0, true) == 0);
        picture (page, "desk-14-voices");
        page.open (keysRow, duet);
        report ("score: reopening preserves manual voices", countVoice (1, false) == 3);
        page.choose ({ 1 }); type ("v");
        report ("score: selected note changes voice", (int) s.clip (keysRow, duet)["notes"][1]["scoreVoice"] == 1);
        s.undo(); page.follow();
        report ("score: voice assignment undoes", (int) s.clip (keysRow, duet)["notes"][1]["scoreVoice"] == 2);
        notation::Options opts; opts.staff = notation::Staff::treble;
        auto crossed = notation::write ({{60,0,1},{72,0,1}}, opts, {1,2});
        bool high = false, low = false;
        for (auto& piece : crossed.bars.front().pieces)
            if (piece.notes.size() == 1) { high |= piece.voice == 1 && piece.notes.front() == 1; low |= piece.voice == 0 && piece.notes.front() == 0; }
        report ("score: crossed equal rhythms remain separate", high && low);
        const auto pulse = s.addNotesClip (keysRow, 128, 12);
        page.open (keysRow, pulse); page.setWriting (true); type ("4cdefgabcdef"); page.setWriting (false);
        page.choose ({0}); page.divideQuarter (5);
        page.choose ({5}); page.divideQuarter (7);
        const auto verifyRun = [&] (int from, int count, int beat)
        {
            auto list = s.clip (keysRow, pulse)["notes"];
            if (list.size() < from+count) return false;
            for (int i=0; i<count; ++i)
                if (std::abs ((double) list[from+i]["start"] - beat - (double)i/count) > 1.e-7
                    || std::abs ((double) list[from+i]["duration"] - 1.0/count) > 1.e-7) return false;
            return true;
        };
        report ("score: exact five and seven subdivisions",verifyRun (0,5,0) && verifyRun (5,7,1));
        page.choose ({14}); page.meterHere (6,8);
        page.choose ({17}); page.meterHere (7,8);
        page.choose ({});
        auto& bars = page.page().bars;
        report ("score: meter changes preserve onsets",bars.size() >= 3 && bars[0].length == 96 && bars[1].length == 72 && bars[2].length == 84 && verifyRun (5,7,1));
        report ("score: compound and asymmetric grouping", notation::beatsOf (6,8) == std::vector<int> {36,36} && notation::beatsOf (7,8) == std::vector<int> {24,24,36});
        int runs = 0;
        for (auto& piece : bars.front().pieces) if (piece.tuplet >= 500000) ++runs;
        report ("score: two tuplet beams in mixed meter",runs == 12);
        page.setSize (1240,900); picture (page,"desk-15-rhythm");
        type ("f");
        report ("score: full score follows meter changes", page.page().bars.size() > 34 && page.page().bars[33].length == 72 && page.page().bars[34].length == 84);
        type ("f");
        s.undo(); page.follow();
        report ("score: undo meter change",page.page().bars.size() > 2 && page.page().bars[2].length == 72);
        s.redo(); page.follow();
        report ("score: redo meter change", page.page().bars.size() > 2 && page.page().bars[2].length == 84 && verifyRun (5,7,1));
        page.choose ({17}); page.meterHere (0,0);
        report ("score: remove local meter", page.page().bars.size() > 2 && page.page().bars[2].length == 72);
        s.undo(); page.follow();
        const auto oldLoop = s.loop();
        s.setLoop ({ false,128,132 });
        const auto transportPress = [&] (const juce::String& name)
        {
            auto* b = findChild<juce::TextButton> (page,[&] (auto& c) { return c.isVisible() && c.getButtonText() == name; });
            if (! b || ! b->isEnabled() || ! b->onClick) return false;
            b->onClick(); return true;
        };
        const auto atBeat = [&] (double beat) { return std::abs (s.position()/s.song.secondsPerBeat() - beat) < .02; };
        report ("score: shared transport starts at clip", transportPress ("Start") && atBeat (128));
        report ("score: next follows changing meter", transportPress ("Next bar") && atBeat (132) && transportPress ("Next bar") && atBeat (135));
        report ("score: previous follows changing meter",transportPress ("Prev bar") && atBeat (132));
        report ("score: loop mirrors studio", transportPress ("Loop") && s.loop().on && transportPress ("Loop") && ! s.loop().on);
        page.choose ({5});
        const bool launched = transportPress ("From note");
        wait (100);
        report ("score: note starts studio playback",launched && s.isPlaying() && s.position()/s.song.secondsPerBeat() >= 128.99 && s.position()/s.song.secondsPerBeat() < 130);
        page.press (juce::KeyPress (juce::KeyPress::spaceKey));
        wait (60);
        report ("score: Space pauses studio",!s.isPlaying());
        report ("score: Stop returns to cue",transportPress ("Stop") && atBeat (129));
        page.showPlayhead (s.position()); wait (70);
        picture (page,"desk-16-transport");
        type ("f");
        report ("score: full score has shared controls", transportPress ("Start") && atBeat (0) && transportPress ("Next bar") && atBeat (4));
        page.press (juce::KeyPress (juce::KeyPress::spaceKey)); wait (100);
        report ("score: full score plays",s.isPlaying());
        transportPress ("Stop"); wait (60);
        report ("score: full score stops", !s.isPlaying() && atBeat (4));
        type ("f");
        s.setLoop (oldLoop);
        const auto lead = s.addNotesClip (keysRow, 144, 7);
        juce::Array<juce::var> line;
        int onset = 0;
        for (int pitch : {64,66,67,69,71,72,74})
        {
            auto note = many[0].clone();
            note.getDynamicObject()->setProperty ("pitch",pitch);
            note.getDynamicObject()->setProperty ("start",onset++);
            note.getDynamicObject()->setProperty ("duration",1.);
            line.add (note);
        }
        s.setNotes (keysRow,lead,line);
        page.open (keysRow,lead); page.setSize (1140,780);
        page.choose ({0});
        const bool opened = transportPress ("Lead Sheet");
        auto* lyric = findChild<juce::TextEditor> (page, [] (auto& c) { return c.getTitle() == "Lyric"; });
        auto* symbol = findChild<juce::TextEditor> (page, [] (auto& c) { return c.getTitle() == "Chord symbol"; });
        report ("score: lead sheet fields",opened && lyric && symbol);
        if (lyric && symbol && opened)
        {
            int k = 0;
            for (auto text : {"One","small","step","and","then","we","fly"})
            {
                lyric->setText (text,false);
                symbol->setText (k == 0 ? "Em" : k == 3 ? "Am7" : k == 5 ? "Cmaj9" : "",false);
                transportPress ("Apply + Next"); ++k;
            }
            auto events = s.clip (keysRow,lead)["notes"];
            report ("score: syllables advance and preserve pitches", events[0]["lyric"] == "One" && events[6]["lyric"] == "fly" && (int) events[6]["pitch"] == 74);
            report ("score: custom chord symbols", events[3]["chordSymbol"] == "Am7" && events[5]["chordSymbol"] == "Cmaj9");
            page.choose ({3});
            lyric->setText ("",false); transportPress ("Apply");
            report ("score: clearing a lyric preserves harmony",s.clip(keysRow,lead)["notes"][3]["lyric"].isVoid() && s.clip(keysRow,lead)["notes"][3]["chordSymbol"] == "Am7");
            s.undo(); page.follow();
            report ("score: undo restores lyric",s.clip(keysRow,lead)["notes"][3]["lyric"] == "and");
            report ("score: guitar tab switch", transportPress ("TAB") && (bool) s.clip(keysRow,lead)["score"]["guitarTab"]);
            s.setPosition (147*s.song.secondsPerBeat()); wait (80); page.showPlayhead (s.position());
            picture (page,"desk-17-lead");
            page.open (keysRow,lead); page.choose ({5}); transportPress ("Lead Sheet");
            report ("score: lead sheet reopens",lyric->getText() == "we" && symbol->getText() == "Cmaj9" && (bool) s.clip(keysRow,lead)["score"]["guitarTab"]);
        }
        auto* style = findChild<juce::ComboBox> (page, [] (auto& c) { return c.getTitle() == "Performance style"; });
        auto* feel = findChild<juce::ComboBox> (page, [] (auto& c) { return c.getTitle() == "Performance strength"; });
        report ("score: performance controls default to bypass",style && feel && style->getSelectedId()==1);
        if (style && feel)
        {
            page.choose ({0,1,2,3}); page.addSlur();
            page.choose ({4}); page.toggleMark ("staccato");
            page.choose ({0}); page.setDynamic ("p");
            page.choose ({6}); page.setDynamic ("f");
            page.choose ({0,1,2,3,4,5,6}); page.addHairpin (true);
            page.choose ({3});
            const auto originalNotes = juce::JSON::toString (s.clip(keysRow,lead)["notes"]);
            auto read = [&] (const juce::String& inst) { return performance38::play (s.clip(keysRow,lead),inst,.5,7.); };
            auto plain = read ("violin");
            style->setSelectedId (3,juce::sendNotificationSync);
            feel->setSelectedId (100,juce::sendNotificationSync);
            auto bowed = read ("violin");
            report ("score: strings connect slurred attacks",bowed.size()==7 && bowed[0].at+bowed[0].length > bowed[1].at);
            report ("score: performance keeps short marks and dynamics",bowed[4].length == plain[4].length && bowed[0].velocity < bowed[6].velocity);
            auto again = read ("violin");
            report ("score: stable humanization",bowed[2].at == again[2].at && bowed[2].at != plain[2].at && bowed[2].velocity == again[2].velocity);
            style->setSelectedId (2,juce::sendNotificationSync);
            auto winds = read ("flute");
            report ("score: automatic winds breathe at phrase end",winds[3].length < bowed[3].length && read ("cello")[3].length == bowed[3].length);
            auto drum = read ("drums");
            report ("score: percussion keeps note lengths",drum[3].length==plain[3].length);
            style->setSelectedId (1,juce::sendNotificationSync);
            auto reset = read ("flute");
            report ("score: bypass restores original performance",reset[3].at==plain[3].at && reset[3].velocity==plain[3].velocity && reset[3].length==plain[3].length);
            s.undo(); page.follow();
            report ("score: undo restores performance",style->getSelectedId()==2);
            style->setSelectedId (3,juce::sendNotificationSync);
            feel->setSelectedId (65,juce::sendNotificationSync);
            page.open (keysRow,lead); page.choose ({3}); transportPress ("Lead Sheet");
            report ("score: expression reopens without changing events",style->getSelectedId()==3 && feel->getSelectedId()==65 && juce::JSON::toString(s.clip(keysRow,lead)["notes"])==originalNotes);
            s.setPosition (147*s.song.secondsPerBeat()); wait(80); page.showPlayhead(s.position());
            picture (page,"desk-18-expression");
        }
        page.open (drumRow, savedDrum);
        s.deleteClip (drumRow, page.clipId());
        report ("score: knows when its clip is gone", ! page.follow());
        {
            const auto xmlFile=out.getChildFile("studio.musicxml");
            const auto sent=s.exportMusicXML(xmlFile);
            report ("score: MusicXML export",sent.wasOk(),sent.getErrorMessage());
            studioXML::Song readBack;
            auto parsed=studioXML::read(xmlFile,readBack);
            report ("score: MusicXML parse",parsed.wasOk(),parsed.getErrorMessage());
            bool lyric=false,chord=false,tuplet=false,slur=false,marks=false;
            for (auto& part:readBack.parts)
            {
                slur |= part.score["slurs"].size()>0;
                for (auto& n:part.notes)
                {
                    lyric |= n["lyric"]=="fly"; chord |= n["chordSymbol"]=="Cmaj9";
                    tuplet |= (int)n["division"]==7;
                    marks |= notation::isMarked(n,"staccato");
                }
            }
            report ("score: MusicXML lyrics and chord symbols",lyric && chord);
            report ("score: MusicXML slurs and staccato",slur && marks);
            report ("score: MusicXML tuplets and meter changes",tuplet && readBack.meters.size()>=2);
            const int before=s.tracks.size();
            auto simple=out.getChildFile("fixture.musicxml");
            simple.replaceWithText(R"xml(<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Violin</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration><tie type="start"/><voice>1</voice></note><note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>16</duration></note><backup><duration>16</duration></backup><note><rest/><duration>4</duration></note><note><pitch><step>F</step><alter>1</alter><octave>3</octave></pitch><duration>12</duration><voice>2</voice></note></measure><measure number="2"><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><tie type="stop"/></note></measure></part></score-partwise>)xml");
            auto descriptor=out.getChildFile("container.xml");
            descriptor.replaceWithText(R"xml(<?xml version="1.0" encoding="UTF-8"?><container><rootfiles><rootfile full-path="score.xml" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>)xml");
            auto zipped=out.getChildFile("fixture.mxl");
            {
                juce::ZipFile::Builder builder;
                builder.addFile(descriptor,6,"META-INF/container.xml");
                builder.addFile(simple,6,"score.xml");
                juce::FileOutputStream stream(zipped);
                builder.writeToStream(stream,nullptr);
            }
            studioXML::Song compressed;
            report ("score: compressed MXL",studioXML::read(zipped,compressed).wasOk() && compressed.parts.size()==1 && compressed.parts.front().notes.size()==3);
            auto added=s.importMusicXML(simple);
            report ("score: MusicXML appends track",added.wasOk() && s.tracks.size()==before+1);
            if (s.tracks.size()>before)
            {
                auto events=s.tracks[before]->json["clips"][0]["notes"];
                report ("score: MusicXML ties chords and voices",events.size()==3 && (double)events[0]["duration"]==5 && (double)events[1]["start"]==0 && (int)events[2]["pitch"]==54 && (double)events[2]["start"]==1 && (int)events[2]["scoreVoice"]==2);
                auto multi=out.getChildFile("ensemble.musicxml");
                studioXML::Song ensemble;
                report ("score: multipart MusicXML round trip", s.exportMusicXML(multi).wasOk() && studioXML::read(multi,ensemble).wasOk() && ensemble.parts.size()>=2 && ensemble.parts.back().notes.size()==3);
                s.undo();
                report ("score: undo MusicXML import",s.tracks.size()==before);
            }
            auto bad=out.getChildFile("bad.musicxml");bad.replaceWithText("<score-timewise/>");
            report ("score: unsupported MusicXML leaves song unchanged",s.importMusicXML(bad).failed() && s.tracks.size()==before);
        }
        s.save (out.getChildFile ("desk.mlab.zip"));
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}

int runRoomTest(const juce::StringArray& args)
{
    Session s("Studio monitor test",0);
    auto& m=*s.monitorOut;
    juce::MidiBuffer midi;
    juce::AudioBuffer<float> b(4,2048);
    m.prepareToPlay(48000,2048);
    m.feed->enabled=true;
    auto check=[&](int flags,bool mono,float l,float r){
        m.checks=flags;m.mono=mono;b.clear();
        for(int i=0;i<2048;++i){b.setSample(0,i,.8f);b.setSample(1,i,-.4f);}
        m.processBlock(b,midi);
        int d=m.destination.load();
        return std::abs(b.getSample(d,2047)-l)<.0001f && std::abs(b.getSample(d+1,2047)-r)<.0001f;
    };
    if(!check(0,false,.8f,-.4f)||!check(1,false,.8f,.8f)||!check(2,false,-.4f,-.4f)
       ||!check(4,false,-.8f,-.4f)||!check(8,true,.6f,.6f)||!check(16,false,-.4f,.8f)
       ||!check(0,true,.2f,.2f)||!check(0,false,.8f,-.4f))return 2;
    m.destination=2;m.gain=.1f;
    if(!check(16,false,-.04f,.08f))return 3;
    m.gain=0;
    if(!check(1,false,0,0))return 4;
    auto& feed=*m.feed;
    int last=feed.fifo.getNumReady()-1;
    if(last<0 || feed.samples[0][last]!=.8f || feed.samples[1][last]!=-.4f)return 8;
    feed.enabled=false;
    puts("Pre-monitor feed and monitor DSP passed");
    if(args.contains("--song")){
        if(s.open(juce::File(option(args,"--song"))).failed())return 5;
        auto dir=juce::File(option(args,"--out"));
        if(s.exportWav(dir.getChildFile("muted.wav")).failed())return 6;
        m.destination=0;m.gain=1;m.checks=0;
        if(s.exportWav(dir.getChildFile("normal.wav")).failed())return 7;
    }
    return 0;
}
