#include "SongFile.h"

static constexpr int newestVersion = 3;      // music-daw-project.js VERSION

SongFile::SongFile()     { makeNew(); }
SongFile::~SongFile()    { folder.deleteRecursively(); }

double SongFile::number (const juce::var& object, const char* key, double fallback)
{
    auto& v = object[key];
    const double d = v.isVoid() || v.isUndefined() ? fallback : (double) v;
    return std::isfinite (d) ? d : fallback;
}

juce::String SongFile::newId()
{
    return juce::Uuid().toString().substring (0, 8);
}

void SongFile::clear()
{
    if (folder != juce::File())
        folder.deleteRecursively();

    folder = juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory)
                 .getChildFile ("Application Support/Music Lab Studio/Open songs").getChildFile (juce::Uuid().toString());
    folder.createDirectory();
    recordingsFolder().createDirectory();
    files.clear();
}

static juce::var makeTrack (bool instrument, const juce::String& name, const juce::String& sound, int colour, double volume = 0.8, double pan = 0)
{
    static const char* colours[] = { "#f2994a", "#56ccf2", "#6fcf97", "#bb6bd9", "#f2c94c", "#ff7a8a", "#2dd4bf", "#a3e635" };     // COLORS in music-daw-project.js
    auto t = juce::JSON::parse (R"({"mute":false,"solo":false,"armed":false,"clips":[],"effects":[],"pluginChain":[]})");
    auto* o = t.getDynamicObject();
    o->setProperty ("id", SongFile::newId());
    o->setProperty ("kind", instrument ? "instrument" : "audio");
    o->setProperty ("instrument", instrument ? juce::var (sound) : juce::var());
    o->setProperty ("name", name);
    o->setProperty ("color", colours[colour % 8]);
    o->setProperty ("volume", volume);
    o->setProperty ("pan", pan);
    return t;
}

/** The same starters as TEMPLATES in src/music-daw/index.mjs. */
void SongFile::makeNew (const juce::String& starter)
{
    clear();
    project = juce::JSON::parse (R"({"version":3,"name":"My Song","bpm":100,"sig":[4,4],"masterVolume":0.85,"tracks":[]})");
    auto& list = *tracks();
    double bpm = 100;

    if (starter == "Band")                      { bpm = 110; list = { makeTrack (true, "Drums", "drums", 0), makeTrack (true, "Bass", "bass", 1), makeTrack (true, "Keys", "piano", 2, 0.8, -0.3),
                                                                      makeTrack (true, "Guitar", "pluck", 3, 0.8, 0.3), makeTrack (false, "Vocals", {}, 4) }; }
    else if (starter == "Beat")                 { bpm = 90; list = { makeTrack (true, "Drums", "drums", 0), makeTrack (true, "808 Bass", "bass", 1), makeTrack (true, "Lead", "synth", 2), makeTrack (true, "Pad", "pad", 3, 0.6) }; }
    else if (starter == "Singer-songwriter")    { bpm = 84; list = { makeTrack (true, "Guitar", "pluck", 0), makeTrack (true, "Piano", "piano", 1), makeTrack (false, "Lead vocal", {}, 2), makeTrack (false, "Harmony", {}, 3, 0.8, 0.25) }; }
    else if (starter == "Podcast")              list = { makeTrack (false, "Host", {}, 0), makeTrack (false, "Guest", {}, 1), makeTrack (false, "Music bed", {}, 2, 0.4) };
    else                                        list = { makeTrack (true, "Keys", "piano", 0), makeTrack (true, "Drums", "drums", 1), makeTrack (false, "Vocals", {}, 2) };

    project.getDynamicObject()->setProperty ("bpm", bpm);
    if (starter.isNotEmpty()) project.getDynamicObject()->setProperty ("name", "My " + starter + " song");
}

juce::Result SongFile::load (const juce::File& zip)
{
    juce::ZipFile archive (zip);
    auto* entry = archive.getEntry ("project.json");

    if (entry == nullptr)
        return juce::Result::fail ("This isn't a Music Lab song: there is no project.json inside.");

    std::unique_ptr<juce::InputStream> in (archive.createStreamForEntry (*entry));
    juce::var parsed;

    if (in == nullptr || juce::JSON::parse (in->readEntireStreamAsString(), parsed).failed()
         || ! parsed["tracks"].isArray())
        return juce::Result::fail ("The song inside this file can't be read.");

    if ((int) number (parsed, "version", 1) > newestVersion)
        return juce::Result::fail ("This song was made with a newer Music Lab. Update this app to open it.");

    clear();
    project = parsed;

    // File names come from the song, so they are never used as paths: each entry is written under a name we make.
    if (auto* list = project["audio"].getArray())
    {
        for (auto& meta : *list)
        {
            auto* audio = archive.getEntry (meta["file"].toString());
            std::unique_ptr<juce::InputStream> data (audio != nullptr ? archive.createStreamForEntry (*audio) : nullptr);

            if (data == nullptr)
                continue;

            auto target = folder.getChildFile ("audio-" + juce::String ((int) files.size()) + ".wav");
            juce::FileOutputStream out (target);

            if (out.failedToOpen() || out.writeFromInputStream (*data, -1) != audio->uncompressedSize || (out.flush(), out.getStatus().failed()))
                return juce::Result::fail ("There isn't enough room on this Mac to open the song.");

            files[meta["id"].toString()] = target;
        }
    }

    return juce::Result::ok();
}

juce::Result SongFile::save (const juce::File& zip) const
{
    juce::ZipFile::Builder builder;
    auto copy = juce::JSON::parse (juce::JSON::toString (project));
    juce::Array<juce::var> audio;

    if (auto* list = copy["audio"].getArray())
    {
        for (auto& meta : *list)
        {
            const auto id = meta["id"].toString();
            const auto file = audioFile (id);

            if (! file.existsAsFile())
                continue;

            const auto entry = "audio/" + juce::File::createLegalFileName (id) + ".wav";
            meta.getDynamicObject()->setProperty ("file", entry);
            builder.addFile (file, 1, entry);
            audio.add (meta);
        }
    }

    copy.getDynamicObject()->setProperty ("audio", audio);
    copy.getDynamicObject()->setProperty ("app", "ClassroomOS Music Lab Studio");
    const auto json = juce::JSON::toString (copy);
    builder.addEntry (new juce::MemoryInputStream (json.toRawUTF8(), json.getNumBytesAsUTF8(), true), 6, "project.json", juce::Time::getCurrentTime());

    // Written beside the target and swapped in, so a failed save never damages the old file.
    juce::TemporaryFile temp (zip);
    {
        juce::FileOutputStream out (temp.getFile());

        if (out.failedToOpen() || ! builder.writeToStream (out, nullptr) || (out.flush(), out.getStatus().failed()))
            return juce::Result::fail ("The song couldn't be written there.");
    }

    return temp.overwriteTargetFileWithTemporary() ? juce::Result::ok()
                                                   : juce::Result::fail ("The song couldn't replace the old file.");
}

juce::String SongFile::name() const               { return project["name"].toString(); }
double SongFile::secondsPerBeat() const           { return 60.0 / juce::jlimit (40.0, 240.0, number (project, "bpm", 100)); }
juce::Array<juce::var>* SongFile::tracks() const  { return project["tracks"].getArray(); }

double SongFile::lengthSeconds() const
{
    double end = 0;

    for (auto& t : *tracks())
        if (auto* clips = t["clips"].getArray())
            for (auto& c : *clips)
                end = juce::jmax (end, number (c, "start", 0) * secondsPerBeat()
                                        + (c["type"] == "audio" ? number (c, "duration", 0) : number (c, "length", 0) * secondsPerBeat()));
    return end;
}

juce::var SongFile::addTrack (bool instrument, const juce::String& trackName)
{
    auto t = makeTrack (instrument, trackName, "piano", tracks()->size());
    tracks()->add (t);
    return t;
}

juce::File SongFile::audioFile (const juce::String& id) const
{
    auto found = files.find (id);
    return found == files.end() ? juce::File() : found->second;
}

juce::String SongFile::addRecording (const juce::File& file, const juce::String& takeName, double sampleRate)
{
    const auto id = newId();
    files[id] = file;

    if (! project["audio"].isArray())
        project.getDynamicObject()->setProperty ("audio", juce::Array<juce::var>());

    auto* meta = new juce::DynamicObject();
    meta->setProperty ("id", id);
    meta->setProperty ("name", takeName);
    meta->setProperty ("sourceSampleRate", sampleRate);
    meta->setProperty ("sourceKind", "recording");
    project["audio"].getArray()->add (juce::var (meta));
    return id;
}
