#include "AbletonLibrary.h"

using juce::File;
using juce::String;
using juce::XmlElement;

static String unzip (const File& f)
{
    juce::FileInputStream in (f);
    if (in.failedToOpen()) return {};
    juce::GZIPDecompressorInputStream gz (&in, false, juce::GZIPDecompressorInputStream::gzipFormat);
    juce::MemoryBlock data;
    gz.readIntoMemoryBlock (data, 64 * 1024 * 1024);
    return data.toString();
}

/** Follows "Pitch/TransposeKey" down the tree; settings keep their value in a <Manual> child. */
static const XmlElement* at (const XmlElement* e, const String& path)
{
    for (auto& name : juce::StringArray::fromTokens (path, "/", {}))
        if (e != nullptr) e = e->getChildByName (name);
    return e;
}
static String value (const XmlElement* e, const String& path)
{
    e = at (e, path);
    if (auto* m = e != nullptr ? e->getChildByName ("Manual") : nullptr) e = m;
    return e != nullptr ? e->getStringAttribute ("Value") : String();
}
static double number (const XmlElement* e, const String& path, double fallback)
{
    const auto v = value (e, path);
    const double d = v.isEmpty() ? fallback : v.getDoubleValue();
    return std::isfinite (d) ? d : fallback;
}
static bool isOn (const XmlElement* e, const String& path, bool fallback)
{
    const auto v = value (e, path);
    return v.isEmpty() ? fallback : v == "true";
}

//==============================================================================
juce::Array<AbletonLibrary::Library> AbletonLibrary::libraries()
{
    juce::Array<Library> list;
    const auto add = [&] (const String& name, const File& folder)
    {
        if (! folder.isDirectory()) return;
        for (auto& l : list) if (l.folder == folder || l.name == name) return;
        list.add ({ name, folder });
    };

    juce::Array<File> apps = File ("/Applications").findChildFiles (File::findDirectories, false, "Ableton Live*.app");
    std::sort (apps.begin(), apps.end(), [] (auto& a, auto& b) { return a.getFileName().compareNatural (b.getFileName()) > 0; });
    for (auto& a : apps) add ("Core Library", a.getChildFile ("Contents/App-Resources/Core Library"));

    juce::Array<File> packs { File ("~/Music/Ableton/Factory Packs") };
    juce::Array<File> user { File ("~/Music/Ableton/User Library") };

    for (auto& version : File ("~/Library/Preferences/Ableton").findChildFiles (File::findDirectories, false, "Live *"))
    {
        const auto cfg = version.getChildFile ("Library.cfg");
        if (! cfg.existsAsFile()) continue;
        auto xml = juce::parseXML (cfg);
        if (xml == nullptr) xml = juce::parseXML (unzip (cfg));
        if (xml == nullptr) continue;

        std::function<void (const XmlElement&)> visit = [&] (const XmlElement& e)
        {
            const auto folder = value (&e, "ProjectPath"), name = value (&e, "ProjectName");
            if (File::isAbsolutePath (folder) && name.isNotEmpty()) user.addIfNotAlreadyThere (File (folder).getChildFile (name));
            if (const auto path = e.getStringAttribute ("Value"); File::isAbsolutePath (path) && path.endsWith ("Factory Packs")) packs.addIfNotAlreadyThere (File (path));
            for (auto* c : e.getChildIterator()) visit (*c);
        };
        visit (*xml);
    }

    for (auto& u : user) add ("User Library", u);
    for (auto& p : packs)
        for (auto& pack : p.findChildFiles (File::findDirectories, false))
            add (pack.getFileName(), pack);
    return list;
}

//==============================================================================
namespace
{
    struct Reader
    {
        const File& library;
        std::function<File (const String&)> libraryNamed;
        AbletonLibrary::Sound& out;
        String problem;

        struct Place { int lowKey = 0, highKey = 127, lowVelocity = 1, highVelocity = 127, pad = -1, sends = 60, choke = 0; double gain = 1, pan = 0; };

        File sample (const XmlElement* ref) const
        {
            auto* f = at (ref, "FileRef");
            const auto relative = value (f, "RelativePath"), pack = value (f, "LivePackName");

            if (relative.isNotEmpty())
            {
                if (const auto l = libraryNamed (pack); l != File())
                    if (const auto s = l.getChildFile (relative); s.isAChildOf (l) && s.existsAsFile()) return s;
                if (const auto s = library.getChildFile (relative); s.existsAsFile()) return s;
            }
            const auto path = value (f, "Path");
            return File::isAbsolutePath (path) ? File (path) : File();
        }

        void add (const Place& p, SampleZone z, const XmlElement* ref)
        {
            z.file = sample (ref);
            if (! z.file.existsAsFile()) { problem = "One of its recordings isn't on this Mac."; return; }

            if (p.pad >= 0)
            {
                if (z.lowKey > p.sends || z.highKey < p.sends) return;
                z.lowKey = z.highKey = p.pad;
                z.playedKey = p.sends;
                z.chokeGroup = p.choke;
            }
            z.lowKey = juce::jmax (z.lowKey, p.lowKey);             z.highKey = juce::jmin (z.highKey, p.highKey);
            z.lowVelocity = juce::jmax (z.lowVelocity, p.lowVelocity); z.highVelocity = juce::jmin (z.highVelocity, p.highVelocity);
            z.gain *= p.gain;
            z.pan = juce::jlimit (-1.0, 1.0, z.pan + p.pan);
            if (z.lowKey <= z.highKey && z.lowVelocity <= z.highVelocity) out.zones.add (z);
        }

        void sampler (const XmlElement& d, const Place& p)
        {
            const int mode = (int) number (&d, "Globals/PlaybackMode", 0);
            const bool simpler = d.hasTagName ("OriginalSimpler");
            if (simpler && mode == 2) { problem = "It plays slices of a loop, which this app can't do yet."; return; }

            auto* parts = at (&d, "Player/MultiSampleMap/SampleParts");
            if (parts == nullptr) return;
            const int selector = (int) number (&d, "Player/SampleSelector", 0);

            for (auto* part : parts->getChildWithTagNameIterator ("MultiSamplePart"))
            {
                if (! isOn (part, "IsActive", true) || selector < number (part, "SelectorRange/Min", 0) || selector > number (part, "SelectorRange/Max", 127)) continue;

                SampleZone z;
                z.lowKey = (int) number (part, "KeyRange/Min", 0);              z.highKey = (int) number (part, "KeyRange/Max", 127);
                z.lowVelocity = (int) number (part, "VelocityRange/Min", 1);    z.highVelocity = (int) number (part, "VelocityRange/Max", 127);
                z.rootKey = number (part, "RootKey", 60);
                z.semitones = number (&d, "Pitch/TransposeKey", 0) + number (&d, "Pitch/TransposeFine", 0) / 100 + number (part, "Detune", 0) / 100;
                z.gain = number (part, "Volume", 1) * juce::Decibels::decibelsToGain (number (&d, "VolumeAndPan/Volume", 0));
                z.pan = number (part, "Panorama", 0) + number (&d, "VolumeAndPan/Panorama", 0);
                z.velocityAmount = juce::jlimit (0.0, 1.0, number (&d, "VolumeAndPan/VolumeVelScale", 0.35));

                const double from = number (part, "SampleStart", 0), length = number (part, "SampleEnd", 0) - from;
                const double skip = juce::jlimit (0.0, 1.0, number (&d, "Player/LoopModulators/SampleStart", 0));
                const double used = juce::jlimit (0.0, 1.0, number (&d, "Player/LoopModulators/SampleLength", 1));
                z.start = (juce::int64) (from + skip * length);
                z.end = (juce::int64) (from + skip * length + used * (1 - skip) * length);

                if (simpler && mode == 0 && isOn (&d, "Player/LoopModulators/LoopOn", false))
                {
                    z.loops = true;
                    z.loopEnd = z.end;
                    z.loopStart = (juce::int64) ((double) z.end - juce::jlimit (0.0, 1.0, number (&d, "Player/LoopModulators/LoopLength", 1)) * (double) (z.end - z.start));
                }
                else if (! simpler && number (part, "SustainLoop/Mode", 0) > 0)
                {
                    z.loops = true;
                    z.loopStart = (juce::int64) number (part, "SustainLoop/Start", 0);
                    z.loopEnd = (juce::int64) number (part, "SustainLoop/End", 0);
                }

                z.oneShot = simpler && mode == 1;
                if (! z.oneShot)
                {
                    z.attack = number (&d, "VolumeAndPan/Envelope/AttackTime", 0.1) / 1000;
                    z.decay = number (&d, "VolumeAndPan/Envelope/DecayTime", 600) / 1000;
                    z.sustain = juce::jlimit (0.0, 1.0, number (&d, "VolumeAndPan/Envelope/SustainLevel", 1));
                    z.release = number (&d, "VolumeAndPan/Envelope/ReleaseTime", 50) / 1000;
                }
                else
                {
                    z.attack = number (&d, "VolumeAndPan/OneShotEnvelope/FadeInTime", 0) / 1000;
                }

                if (auto* f = at (&d, "Filter/Slot/Value/SimplerFilter"); f != nullptr && isOn (&d, "Filter/IsOn", false))
                {
                    const int type = (int) number (f, "Type", 0);
                    if (type >= 0 && type <= 3)
                    {
                        z.filter = type;
                        z.cutoff = number (f, "Freq", 20000);
                        z.resonance = number (f, "Res", 0);
                        z.cutoffFollowsKey = juce::jlimit (0.0, 1.0, number (f, "ModByPitch", 0));
                    }
                }
                add (p, z, part->getChildByName ("SampleRef"));
            }
        }

        void drumCell (const XmlElement& d, const Place& p)
        {
            auto* ref = at (&d, "UserSample/Value/SampleRef");
            if (ref == nullptr) return;
            SampleZone z;
            z.semitones = number (&d, "Voice_Transpose", 0) + number (&d, "Voice_Detune", 0) / 100;
            z.gain = number (&d, "Voice_Gain", 1) * juce::Decibels::decibelsToGain (number (&d, "Volume", 0));
            z.pan = number (&d, "Pan", 0);
            z.velocityAmount = juce::jlimit (0.0, 1.0, number (&d, "Voice_VelocityToVolume", 0.35));
            z.oneShot = true;
            z.attack = number (&d, "Voice_Envelope_Attack", 0.0001);
            const double length = number (ref, "DefaultDuration", 0), from = juce::jlimit (0.0, 1.0, number (&d, "Voice_PlaybackStart", 0));
            z.start = (juce::int64) (from * length);
            z.end = (juce::int64) (length * juce::jlimit (0.0, 1.0, from + number (&d, "Voice_PlaybackLength", 1)));
            if (isOn (&d, "Voice_Filter_On", false) && number (&d, "Voice_Filter_Type", 0) == 0)
            {
                z.filter = 0;
                z.cutoff = number (&d, "Voice_Filter_Frequency", 22000);
                z.resonance = number (&d, "Voice_Filter_Resonance", 0);
            }
            add (p, z, ref);
        }

        void device (const XmlElement& d, const Place& p)
        {
            static const juce::StringArray synths { "Operator", "UltraAnalog", "InstrumentVector", "InstrumentMeld", "Collision", "StringStudio", "LoungeLizard", "InstrumentImpulse",
                                                    "Drift", "PluginDevice", "AuPluginDevice", "MxDeviceInstrument", "ProxyInstrumentDevice" };
            if (! isOn (&d, "On", true) || problem.isNotEmpty()) return;
            const auto tag = d.getTagName();
            if (tag == "OriginalSimpler" || tag == "MultiSampler")  sampler (d, p);
            else if (tag == "DrumCell")                             drumCell (d, p);
            else if (synths.contains (tag))                         problem = "It uses one of Live's own synths, which only play inside Live.";
            else if (tag.startsWith ("Midi") || tag.startsWith ("MxDeviceMidi")) problem = "It uses a Live MIDI effect to build its notes.";
            else                                                    ++out.effectsLeftOut;
        }

        void preset (const XmlElement& e, const Place& p)
        {
            if (problem.isNotEmpty()) return;
            auto* holder = e.getChildByName ("Device");
            auto* d = holder != nullptr ? holder->getFirstChildElement() : nullptr;
            if (d == nullptr) return;
            if (! e.hasTagName ("GroupDevicePreset")) return device (*d, p);
            if (! isOn (d, "On", true)) return;

            const bool drums = d->hasTagName ("DrumGroupDevice");
            if (drums) out.drums = true;
            if (d->getTagName().startsWith ("AudioEffect")) { ++out.effectsLeftOut; return; }
            if (d->getTagName().startsWith ("MidiEffect"))  { problem = "It uses Live MIDI effects to build its notes."; return; }

            const int selector = (int) number (d, "ChainSelector", 0);
            auto* branches = e.getChildByName ("BranchPresets");
            if (branches == nullptr) return;

            for (auto* b : branches->getChildIterator())
            {
                auto* mixer = at (b, "MixerPreset/AbletonDevicePreset/Device");
                mixer = mixer != nullptr ? mixer->getFirstChildElement() : nullptr;
                if (! isOn (mixer, "Speaker", true)) continue;

                Place q = p;
                q.gain *= number (mixer, "Volume", 1);
                q.pan += number (mixer, "Panorama", 0);

                if (b->hasTagName ("DrumBranchPreset"))
                {
                    q.pad = 128 - (int) number (b, "ZoneSettings/ReceivingNote", 92);       // Live counts pads from the top
                    q.sends = (int) number (b, "ZoneSettings/SendingNote", 60);
                    q.choke = (int) number (b, "ZoneSettings/ChokeGroup", 0);
                    if (q.pad < 0 || q.pad > 127) continue;
                }
                else
                {
                    if (selector < number (b, "BranchSelectorRange/Min", 0) || selector > number (b, "BranchSelectorRange/Max", 127)) continue;
                    if (p.pad < 0)
                    {
                        q.lowKey = juce::jmax (q.lowKey, (int) number (b, "ZoneSettings/KeyRange/Min", 0));
                        q.highKey = juce::jmin (q.highKey, (int) number (b, "ZoneSettings/KeyRange/Max", 127));
                    }
                    q.lowVelocity = juce::jmax (q.lowVelocity, (int) number (b, "ZoneSettings/VelocityRange/Min", 1));
                    q.highVelocity = juce::jmin (q.highVelocity, (int) number (b, "ZoneSettings/VelocityRange/Max", 127));
                }

                if (auto* devices = b->getChildByName ("DevicePresets"))
                    for (auto* c : devices->getChildIterator()) preset (*c, q);
            }
        }
    };
}

juce::Result AbletonLibrary::parse (const File& file, const File& library, const juce::Array<Library>& all, Sound& out)
{
    auto xml = juce::parseXML (unzip (file));
    if (xml == nullptr) return juce::Result::fail ("This Ableton preset can't be read.");

    Reader r { library, [&] (const String& name) { for (auto& l : all) if (l.name == name) return l.folder; return File(); }, out, {} };
    if (auto* top = xml->getFirstChildElement())
    {
        if (top->hasTagName ("GroupDevicePreset")) r.preset (*top, {});
        else r.device (*top, {});
    }

    if (r.problem.isNotEmpty()) return juce::Result::fail (r.problem);
    return out.zones.isEmpty() ? juce::Result::fail ("There are no recordings in this preset.") : juce::Result::ok();
}

juce::Array<AbletonLibrary::Preset> AbletonLibrary::scan (const juce::Array<Library>& all, const std::atomic<bool>& stop)
{
    juce::Array<Preset> list;
    for (auto& l : all)
    {
        auto files = l.folder.findChildFiles (File::findFiles, true, "*.adg;*.adv");
        files.sort();
        for (auto& f : files)
        {
            if (stop) return {};
            const auto path = f.getRelativePathFrom (l.folder);
            if (path.startsWith ("Defaults") || path.contains ("Audio Effect") || path.contains ("MIDI Effect")) continue;

            Sound s;
            if (parse (f, l.folder, all, s).failed()) continue;

            auto group = f.getParentDirectory().getFileName();
            if (s.drums) group = "Drum kits";
            else if (l.name != "Core Library") group = l.name;
            list.add ({ l.name, path, f.getFileNameWithoutExtension(), group, s.drums });
        }
    }
    return list;
}

//==============================================================================
void AbletonLibrary::findNow()
{
    const auto all = libraries();
    String key ("2");      // raise when the reader learns to play more presets
    for (auto& l : all) key << "|" << l.folder.getFullPathName() << "@" << l.folder.getLastModificationTime().toMilliseconds();

    const auto store = File::getSpecialLocation (File::userApplicationDataDirectory).getChildFile ("Application Support/Music Lab Studio/ableton-sounds.json");
    if (const auto saved = juce::JSON::parse (store); saved["key"] == key && saved["presets"].isArray())
    {
        juce::Array<Preset> list;
        for (auto& p : *saved["presets"].getArray()) list.add ({ p[0].toString(), p[1].toString(), p[2].toString(), p[3].toString(), (bool) p[4] });
        found = list;
        return;
    }

    found = scan (all, stopping);
    if (stopping) return;

    juce::Array<juce::var> rows;
    for (auto& p : found) rows.add (juce::Array<juce::var> { p.library, p.path, p.name, p.group, p.drums });
    auto* o = new juce::DynamicObject();
    o->setProperty ("key", key);
    o->setProperty ("presets", rows);
    store.getParentDirectory().createDirectory();
    store.replaceWithText (juce::JSON::toString (juce::var (o), true));
}

void AbletonLibrary::find (std::function<void()> whenDone)
{
    if (worker.joinable()) return;
    worker = std::thread ([this, whenDone, here = alive]
    {
        findNow();
        juce::MessageManager::callAsync ([whenDone, here] { if (*here && whenDone) whenDone(); });
    });
}

AbletonLibrary::~AbletonLibrary()
{
    *alive = false;
    stopping = true;
    if (worker.joinable()) worker.join();
}

juce::Result AbletonLibrary::read (const String& id, Sound& out) const
{
    const auto all = libraries();
    const auto name = id.upToFirstOccurrenceOf ("/", false, false), path = id.fromFirstOccurrenceOf ("/", false, false);
    for (auto& l : all)
        if (l.name == name)
        {
            const auto f = l.folder.getChildFile (path);
            if (path.isEmpty() || ! f.isAChildOf (l.folder) || ! f.existsAsFile() || ! f.hasFileExtension ("adg;adv")) break;
            return parse (f, l.folder, all, out);
        }
    return juce::Result::fail ("It isn't in the Ableton library on this Mac.");
}
