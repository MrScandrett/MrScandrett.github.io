#include "Export.h"
#include "Session.h"
#include "StudioUpdates.h"
#include <iostream>
#include <cstdlib>


using juce::File;
using juce::Result;
using juce::String;
using juce::var;

namespace
{
enum Exit { exitOk = 0, exitFailed = 1, exitUsage = 2, exitMissing = 3 };

constexpr auto* usage =
    "Usage: \"Music Lab Studio\" --export SONG.mlab.zip [what to write] [options]\n"
    "  --wav FILE        the whole mix, 24-bit\n"
    "  --ceiling DBTP    limit --wav to -1 or -2 dBTP\n"
    "  --loop FILE       only the song's loop\n"
    "  --stems FOLDER    one file per channel that feeds the master; the folder must be new\n"
    "  --midi FILE       the notes\n"
    "  --report FILE     how it went, as JSON\n"
    "  --rate HZ         sample rate, 48000 unless given (8000 to 192000)\n"
    "  --settle SECONDS  extra time for plugins to load their sounds, 2 unless given (0 to 120)\n"
    "  --timeout SECONDS how long plugins may take to open, 300 unless given\n"
    "  --allow-missing   export even if a sound or plugin is missing\n"
    "  --force           replace files that are already there\n";

struct Request
{
    File song, report;
    std::map<String, File> files;       // by option, without the dashes
    double rate = 48000, settle = 2, timeout = 300;
    int ceiling = 0;
    bool allowMissing = false, force = false;
};

Result read (const juce::StringArray& args, Request& q)
{
    const auto here = File::getCurrentWorkingDirectory();
    juce::StringArray seen;
    for (int i = 0; i < args.size(); ++i)
    {
        const auto name = args[i];
        if (! seen.addIfNotAlreadyThere (name)) return Result::fail (name + " is there twice.");
        if (name == "--allow-missing") { q.allowMissing = true; continue; }
        if (name == "--force")         { q.force = true; continue; }

        if (name == "--ceiling")
        {
            const auto value = args[++i];
            if (value != "-1" && value != "-2") return Result::fail ("Choose -1 or -2 dBTP.");
            q.ceiling = value.getIntValue();
            continue;
        }
        const bool number = name == "--rate" || name == "--settle" || name == "--timeout";
        if (! number && ! juce::StringArray { "--export", "--wav", "--loop", "--stems", "--midi", "--report" }.contains (name))
            return Result::fail ("Unknown option: " + name);

        const auto value = args[++i];
        if (value.isEmpty() || value.startsWith ("--")) return Result::fail (name + " needs a value.");
        if (number)
        {
            const double v = value.containsOnly ("0123456789.") ? value.getDoubleValue() : -1;
            const double low = name == "--rate" ? 8000 : name == "--timeout" ? 1 : 0, high = name == "--rate" ? 192000 : name == "--timeout" ? 3600 : 120;
            if (v < low || v > high) return Result::fail (name + " takes a number from " + String (low) + " to " + String (high) + ".");
            (name == "--rate" ? q.rate : name == "--settle" ? q.settle : q.timeout) = v;
        }
        else if (name == "--export") q.song = here.getChildFile (value);
        else if (name == "--report") q.report = here.getChildFile (value);
        else q.files[name.substring (2)] = here.getChildFile (value);
    }
    if (q.ceiling && ! q.files.count ("wav")) return Result::fail ("--ceiling requires --wav.");
    if (q.song == File()) return Result::fail ("Choose a song.");
    if (q.files.empty())  return Result::fail ("Say what to write: --wav, --loop, --stems or --midi.");
    return Result::ok();
}

/** Everything that can be known before the song is opened, so a long export doesn't fail at the end. */
Result check (const Request& q)
{
    if (! q.song.existsAsFile()) return Result::fail ("There is no song at " + q.song.getFullPathName());

    juce::Array<File> all;
    for (auto& [kind, file] : q.files) all.add (file);
    if (q.report != File()) all.add (q.report);
    for (int i = 0; i < all.size(); ++i)
    {
        const auto& f = all.getReference (i);
        if (f == q.song) return Result::fail ("That would replace the song itself: " + f.getFullPathName());
        if (all.indexOf (f) != i) return Result::fail ("Two results have the same name: " + f.getFullPathName());
        if (! f.getParentDirectory().isDirectory()) return Result::fail ("There is no folder " + f.getParentDirectory().getFullPathName());
        if (f.isDirectory()) return Result::fail ("There is already a folder at " + f.getFullPathName());
        if (f.existsAsFile() && (! q.force || (q.files.count ("stems") && f == q.files.at ("stems"))))
            return Result::fail ("There is already a file at " + f.getFullPathName() + (q.force ? "" : ". Add --force to replace it."));
    }
    return Result::ok();
}

String text (const juce::DynamicObject::Ptr& o, bool oneLine)
{
    return juce::JSON::toString (var (o.get()), juce::JSON::FormatOptions().withMaxDecimalPlaces (3).withSpacing (oneLine ? juce::JSON::Spacing::singleLine : juce::JSON::Spacing::multiLine));
}

/** Lets plugins and timers run until `done` or the time is up. */
bool runUntil (double seconds, const std::function<bool()>& done)
{
    const auto end = juce::Time::getMillisecondCounterHiRes() + seconds * 1000;
    while (! done())
    {
        if (juce::Time::getMillisecondCounterHiRes() >= end) return false;
        juce::MessageManager::getInstance()->runDispatchLoopUntil (20);
    }
    return true;
}

var list (const juce::StringArray& lines)
{
    juce::Array<var> a;
    for (auto& l : lines) a.add (l);
    return a;
}

var described (const String& kind, const File& file)
{
    auto* o = new juce::DynamicObject();
    o->setProperty ("kind", kind);
    o->setProperty ("file", file.getFullPathName());
    if (const auto m = Session::loudness (file); kind != "midi" && m.read)
    {
        o->setProperty ("seconds", juce::roundToInt (m.seconds * 1000) / 1000.0);
        o->setProperty ("rate", juce::roundToInt (m.rate));
        o->setProperty ("silent", ! std::isfinite (m.peak));
        if (std::isfinite (m.lufs)) o->setProperty ("lufs", juce::roundToInt (m.lufs * 100) / 100.0);
        if (std::isfinite (m.truePeak)) o->setProperty ("truePeakDbTP", m.truePeak);
        if (std::isfinite (m.peak)) o->setProperty ("peakDb", juce::roundToInt (m.peak * 100) / 100.0);
    }
    return o;
}

/** Fills in `report` and gives back the exit code. The song's engine is gone when it returns. */
int write (const Request& q, juce::DynamicObject& report)
{
    const auto fail = [&report] (const String& why, int code = exitFailed) { report.setProperty ("error", why); return code; };

    Session s ("Music Lab Studio Export", 0);           // settings of its own, so the window's are never touched
    s.setExportRate (q.rate);
    if (auto r = s.open (q.song); r.failed()) return fail (r.getErrorMessage());
    report.setProperty ("name", s.song.name());

    // Plugins come back one at a time after the song is open. An export before that would play the stand-in sounds.
    if (! runUntil (q.timeout, [&s] { return s.isReady(); }))
        return fail ("The song's plugins didn't finish opening in " + String (q.timeout) + " seconds.");
    if (s.hostsPlugins()) runUntil (q.settle, [] { return false; });        // some load their sounds after they say they are open

    report.setProperty ("notes", list (s.notes));
    report.setProperty ("missing", list (s.missing));
    if (! s.missing.isEmpty() && ! q.allowMissing)
        return fail ("Some of the song's sounds are missing. Nothing was written. Add --allow-missing to export without them.", exitMissing);

    juce::Array<var> done;
    for (auto& [kind, file] : q.files)
    {
        std::cout << "Writing " << kind << ": " << file.getFullPathName() << std::endl;
        const auto r = kind == "wav" ? s.exportWav (file, q.ceiling) : kind == "loop" ? s.exportLoop (file) : kind == "stems" ? s.exportStems (file) : s.exportMidi (file);
        if (r.failed()) { report.setProperty ("files", done); return fail (kind + ": " + r.getErrorMessage()); }

        if (kind != "stems") { done.add (described (kind, file)); continue; }
        auto stems = file.findChildFiles (File::findFiles, false, "*.wav");
        stems.sort();
        for (auto& f : stems) done.add (described ("stem", f));
    }
    report.setProperty ("files", done);
    return exitOk;
}
}

int runExport (const juce::StringArray& args)
{
    juce::Process::setDockIconVisible (false);

    Request q;
    auto r = read (args, q);
    if (r.wasOk()) r = check (q);
    if (r.failed())
    {
        std::cerr << r.getErrorMessage() << "\n\n" << usage;
        return exitUsage;
    }

    const auto began = juce::Time::getMillisecondCounterHiRes();
    juce::DynamicObject::Ptr report = new juce::DynamicObject();
    const auto keep = [&] { return q.report == File() || q.report.replaceWithText (text (report, false) + "\n"); };
    report->setProperty ("ok", false);
    report->setProperty ("app", studioVersion());
    report->setProperty ("song", q.song.getFullPathName());
    report->setProperty ("error", "Music Lab Studio stopped before the export was finished.");      // stays if a plugin takes the app down
    if (! keep()) { std::cerr << "The report couldn't be written.\n"; return exitFailed; }
    report->removeProperty ("error");

    // The song is unpacked here, away from the window's own open and unsaved songs.
    // macOS may give an app-specific Caches directory that is unavailable to
    // a command-line process. Use a private, atomically created work directory.
    int code = exitFailed;
    const auto tmp = juce::SystemStats::getEnvironmentVariable ("TMPDIR", {});
    const File roots[] { File::isAbsolutePath (tmp) ? File (tmp) : File(),
                         File::getSpecialLocation (File::tempDirectory), File ("/tmp") };
    for (const auto& root : roots)
    {
        if (root == File() || ! root.isDirectory()) continue;
        auto name = root.getChildFile ("music-lab-export-XXXXXX").getFullPathName().toStdString();
        if (::mkdtemp (name.data()) == nullptr) continue;
        const File folder (String::fromUTF8 (name.c_str()));
        SongFile::home = folder;
        code = write (q, *report);
        folder.deleteRecursively();
        break;
    }
    if (code == exitFailed && ! report->hasProperty ("error"))
        report->setProperty ("error", "Could not prepare the export. Check the temporary folder and available disk space.");

    report->setProperty ("ok", code == exitOk);
    report->setProperty ("took", juce::roundToInt ((juce::Time::getMillisecondCounterHiRes() - began) / 10) / 100.0);
    if (! keep()) { std::cerr << "The report couldn't be written.\n"; code = exitFailed; }
    if (const auto error = report->getProperty ("error").toString(); error.isNotEmpty()) std::cerr << error << "\n";
    std::cout << text (report, true) << std::endl;
    return code;
}
