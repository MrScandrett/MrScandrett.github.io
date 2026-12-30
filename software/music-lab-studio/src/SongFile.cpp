#include "SongFile.h"
#include <fcntl.h>
#include <sys/file.h>
#include <unistd.h>

static constexpr int newestVersion = 3;      // music-daw-project.js VERSION

SongFile::SongFile()     { makeNew(); }
SongFile::~SongFile()    { letGo(); }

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

//==============================================================================
static constexpr const char* lockName = "open", * keptName = "autosave.json";

SongFile::Lock::~Lock()    { if (handle >= 0) ::close (handle); }

std::unique_ptr<SongFile::Lock> SongFile::Lock::take (const juce::File& f)
{
    auto l = std::make_unique<Lock>();
    l->handle = ::open (f.getChildFile (lockName).getFullPathName().toRawUTF8(), O_CREAT | O_RDWR | O_CLOEXEC, 0600);
    if (l->handle < 0 || ::flock (l->handle, LOCK_EX | LOCK_NB) != 0) return {};
    return l;
}

void SongFile::letGo()
{
    if (folder != juce::File()) folder.deleteRecursively();
    lock.reset();
}

static juce::File openSongs()
{
    return SongFile::home != juce::File() ? SongFile::home
         : juce::File::getSpecialLocation (juce::File::userApplicationDataDirectory).getChildFile ("Application Support/Music Lab Studio/Open songs");
}

void SongFile::clear()
{
    letGo();
    folder = openSongs().getChildFile (juce::Uuid().toString());
    folder.createDirectory();
    recordingsFolder().createDirectory();
    lock = Lock::take (folder);
    files.clear();
    kept = 0;
}

juce::Result SongFile::keep (const juce::var& running)
{
    auto* o = new juce::DynamicObject();
    const juce::var all (o);
    auto* where = new juce::DynamicObject();
    for (auto& [id, file] : files) where->setProperty (id, file.getRelativePathFrom (folder));
    o->setProperty ("song", project);
    o->setProperty ("files", juce::var (where));
    o->setProperty ("running", running);

    const auto text = juce::JSON::toString (all, true);
    const auto now = text.hashCode64();
    if (now == kept) return juce::Result::ok();

    // Written beside the last one and swapped in, so there is always a whole one.
    juce::TemporaryFile temp (folder.getChildFile (keptName));
    {
        juce::FileOutputStream out (temp.getFile());
        if (out.failedToOpen() || ! out.writeText (text, false, false, nullptr) || (out.flush(), out.getStatus().failed()))
            return juce::Result::fail ("Autosave couldn't write. This Mac may be out of room: save the song somewhere else.");
    }
    if (! temp.overwriteTargetFileWithTemporary()) return juce::Result::fail ("Autosave couldn't write to its folder. Save the song to be safe.");
    kept = now;
    return juce::Result::ok();
}

void SongFile::forget()
{
    folder.getChildFile (keptName).deleteFile();
    kept = 0;
}

juce::Array<SongFile::Unsaved> SongFile::unsaved()
{
    juce::Array<Unsaved> list;
    for (auto& f : openSongs().findChildFiles (juce::File::findDirectories, false))
    {
        // Versions before autosave made no lock, so whether theirs are in use can't be known: leave them alone.
        if (! f.getChildFile (lockName).existsAsFile()) continue;
        const auto mine = Lock::take (f);
        if (mine == nullptr) continue;

        const auto file = f.getChildFile (keptName);
        const auto song = juce::JSON::parse (file)["song"];
        if (song["tracks"].isArray()) list.add ({ f, song["name"].toString(), file.getLastModificationTime() });
        else if (! file.existsAsFile()) f.deleteRecursively();      // saved, or never changed
    }
    std::sort (list.begin(), list.end(), [] (auto& a, auto& b) { return a.when > b.when; });
    return list;
}

void SongFile::discard (const juce::File& f)
{
    if (f.isAChildOf (openSongs()))
        if (const auto mine = Lock::take (f)) f.deleteRecursively();
}

juce::Result SongFile::recover (const juce::File& f, juce::var& running)
{
    const auto all = juce::JSON::parse (f.getChildFile (keptName));
    auto mine = Lock::take (f);
    if (mine == nullptr) return juce::Result::fail ("That song is open in another window of Music Lab Studio.");
    if (! f.isAChildOf (openSongs()) || ! all["song"]["tracks"].isArray()) return juce::Result::fail ("The autosaved song can't be read. Its recordings are still in " + f.getFullPathName() + ".");

    letGo();
    folder = f;
    lock = std::move (mine);
    recordingsFolder().createDirectory();
    files.clear();
    kept = 0;
    project = all["song"];
    if (auto* where = all["files"].getDynamicObject())
        for (auto& p : where->getProperties())
            if (const auto file = folder.getChildFile (p.value.toString()); file.isAChildOf (folder) && file.existsAsFile())
            {
                repairWav (file);
                files[p.name.toString()] = file;
            }
    running = all["running"];
    return juce::Result::ok();
}

bool SongFile::repairWav (const juce::File& file)
{
    juce::int64 riff = 0, data = 0, junk = 0;
    int frame = 0;
    const auto size = file.getSize();
    {
        juce::FileInputStream in (file);
        if (in.failedToOpen() || size < 44) return false;
        const auto word = [&] { char c[4] {}; in.read (c, 4); return juce::String (c, 4); };
        const auto kind = word();
        in.readInt();
        if ((kind != "RIFF" && kind != "RF64") || word() != "WAVE") return false;
        while (in.getPosition() + 8 <= size)
        {
            const auto at = in.getPosition();
            const auto name = word();
            const auto length = (juce::int64) (juce::uint32) in.readInt();
            if ((name == "JUNK" || name == "ds64") && length >= 28) junk = at;      // room kept for the size of a file past 4 GB
            if (name == "fmt ") { in.skipNextBytes (12); frame = in.readShort(); }
            if (name == "data") { data = at; riff = length; break; }
            in.setPosition (at + 8 + length + (length & 1));
        }
    }
    if (data == 0 || frame <= 0) return false;
    const auto sound = (size - data - 8) / frame * frame;
    if (riff == sound) return true;         // `riff` is what the file says it holds

    juce::FileOutputStream out (file);      // opens at the end and leaves what is there
    if (out.failedToOpen()) return false;
    const auto put = [&] (juce::int64 at, const char* name, juce::uint32 length) { out.setPosition (at); if (name != nullptr) out.write (name, 4); else out.setPosition (at + 4); out.writeInt ((int) length); };
    if (size <= 0xffffffffLL)
    {
        put (0, nullptr, (juce::uint32) (data + sound));
        put (data, nullptr, (juce::uint32) sound);
    }
    else
    {
        if (junk == 0) return false;
        put (0, "RF64", 0xffffffffu);
        out.setPosition (junk); out.write ("ds64", 4); out.setPosition (junk + 8);
        out.writeInt64 (data + sound); out.writeInt64 (sound); out.writeInt64 (sound / frame); out.writeInt (0);
        put (data, nullptr, 0xffffffffu);
    }
    out.flush();
    return out.getStatus().wasOk();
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
    project = juce::JSON::parse (R"({"version":3,"name":"My Song","studioOversampling":4,"bpm":100,"sig":[4,4],"masterVolume":0.85,"tracks":[]})");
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
