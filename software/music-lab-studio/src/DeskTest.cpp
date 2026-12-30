#include "SelfTest.h"
#include "MainView.h"
#include "TestTools.h"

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

int runDeskTest (const juce::StringArray& args)
{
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
        picture (view, "desk-5-console");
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
        s.deleteClip (drumRow, page.clipId());
        report ("score: knows when its clip is gone", ! page.follow());
        s.save (out.getChildFile ("desk.mlab.zip"));
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}
