#include "SelfTest.h"
#include "MainView.h"
#include "TestTools.h"
#include <unistd.h>

/** Records until it is killed: the app that crashes. */
static int recordForever (const juce::StringArray& args)
{
    Session s ("Music Lab Studio Self Test", 256);
    useDevice (s, option (args, "--device"));
    s.open (juce::File (option (args, "--song")));
    if (const auto effect = option (args, "--effect"); effect.isNotEmpty()) load (s, 1, juce::File (effect));      // not the track that is measured
    if (auto* p = instanceOn (s, 1))
        for (auto* q : p->getParameters()) if (! q->isDiscrete()) { q->setValueNotifyingHost (0.37f); break; }
    const int row = s.addTrack (false);
    s.renameTrack (row, "Crash take");
    wait (500);
    s.autosave();                       // the plugin's settings are taken while nothing sounds
    s.setArmed (0, true);
    s.setArmed (row, true);
    for (auto& i : s.inputs()) if (i.channel == 0 && ! i.stereo) s.setInput (row, i);
    s.rewind();
    const auto r = s.recordArmed();
    report ("recording", r.wasOk(), r.getErrorMessage());
    for (int i = 0; i < 400; ++i)
    {
        s.playKey (60 + i % 12, 0.8f, true); wait (200);
        s.playKey (60 + i % 12, 0, false); wait (50);
    }
    return 0;
}

int runTakeTest (const juce::StringArray& args)
{
    if (args.contains ("--crash")) return recordForever (args);

    const juce::File song (option (args, "--song")), out (option (args, "--out"));
    const auto effect = option (args, "--effect"), device = option (args, "--device");
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);

    if (args.contains ("--recover"))
    {
        Session s ("Music Lab Studio Self Test", 256);
        useDevice (s, device);
        const auto list = SongFile::unsaved();
        report ("recovery: the crashed song is found", list.size() == 1 && list[0].name == "Self test", juce::String (list.size()) + " found");
        if (list.isEmpty()) return 1;
        list[0].folder.getChildFile ("autosave.json").copyFileTo (out.getChildFile ("crash-autosave.json"));
        const auto r = s.recover (list[0].folder);
        if (effect.isNotEmpty()) for (int i = 0; i < 600 && s.tracks[1]->inserts.empty(); ++i) wait (50);
        wait (500);
        const int row = s.tracks.size() - 1;
        report ("recovery: the song is back, tracks, clips and names", r.wasOk() && s.tracks.size() == 4 && s.tracks[row]->json["name"] == "Crash take" && s.tracks[2]->json["clips"].size() == 2, r.getErrorMessage());
        if (effect.isNotEmpty())
        {
            auto* p = instanceOn (s, 1);
            float value = -1;
            if (p != nullptr) for (auto* q : p->getParameters()) if (! q->isDiscrete()) { value = q->getValue(); break; }
            report ("recovery: the plugin is back as it was set", std::abs (value - 0.37f) < 0.02f, juce::String (value, 3));
        }
        const auto takes = s.tracks[row]->json["clips"];
        const double length = takes.size() == 1 ? SongFile::number (takes[0], "duration", 0) : 0;
        report ("recovery: the take that was running is a clip", takes.size() == 1, juce::String (length, 2) + " s");
        if (takes.size() == 1) s.song.audioFile (takes[0]["bufferId"].toString()).copyFileTo (out.getChildFile ("crash-take.wav"));
        out.getChildFile ("crash-take.json").replaceWithText (juce::JSON::toString (takes[0]));
        const auto all = *s.tracks[0]->json["clips"].getArray();
        const auto keys = all.getLast();
        report ("recovery: the notes being played are a clip", all.size() == 2 && keys["notes"].size() >= 8, juce::String (keys["notes"].size()) + " notes");
        report ("recovery: it still counts as unsaved", s.dirty);
        report ("recovery: no other copy can take it now", SongFile::unsaved().isEmpty());
        const auto e = s.exportWav (out.getChildFile ("recovered.wav"));
        report ("recovery: it plays", e.wasOk(), e.getErrorMessage());
        s.save (out.getChildFile ("recovered.mlab.zip"));
        const auto folder = list[0].folder;
        report ("recovery: saving it means there is nothing to bring back", ! folder.getChildFile ("autosave.json").exists() && ! s.dirty);
        juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
        return 0;
    }

    //======================================================================
    // Autosave by itself
    juce::File kept;
    {
        Session s ("Music Lab Studio Self Test", device.isEmpty() ? 0 : 256);
        if (device.isNotEmpty()) useDevice (s, device);
        s.open (song);
        const auto folder = s.song.recordingsFolder().getParentDirectory();
        kept = folder.getChildFile ("autosave.json");
        wait (4600);
        report ("autosave: nothing to keep in a song that hasn't changed", ! kept.exists());
        s.renameTrack (0, "Renamed");
        for (int i = 0; i < 200 && ! kept.exists(); ++i) wait (50);         // every 4 seconds, and a little later on a busy Mac
        const auto first = juce::JSON::parse (kept);
        report ("autosave: a change is kept within seconds", kept.exists() && first["song"]["tracks"][0]["name"] == "Renamed" && first["files"].getDynamicObject()->getProperties().size() == 1);
        const auto written = kept.getLastModificationTime();
        wait (4600);
        report ("autosave: not written again while nothing changes", kept.getLastModificationTime() == written);
        report ("autosave: an open song isn't offered for recovery", SongFile::unsaved().isEmpty());
        s.undo();
        report ("autosave: Undo still works in one press", s.tracks[0]->json["name"] == "Keys", s.tracks[0]->json["name"].toString());

        if (effect.isNotEmpty())
        {
            load (s, 2, juce::File (effect));
            s.checkpoint(); s.setVolume (0, 0.5);
            s.autosave();
            const auto data = juce::JSON::parse (kept)["song"]["tracks"][2]["pluginChain"][1]["state"]["data"].toString();
            report ("autosave: plugins are kept with their settings", data.isNotEmpty() || juce::JSON::toString (juce::JSON::parse (kept)["song"]["tracks"][2]["pluginChain"]).contains ("\"data\""));
            s.undo();
            report ("autosave: a plugin doesn't get in Undo's way", std::abs ((double) s.tracks[0]->json["volume"] - 0.8) < 1.0e-9);
        }
        kept.getParentDirectory().setReadOnly (true);
        s.renameTrack (0, "Again");
        juce::String heard;
        s.onProblem = [&] (const juce::String& w) { heard = w; };
        wait (9000);
        report ("autosave: says so when it can't write", heard.contains ("Autosave"), heard);
        kept.getParentDirectory().setReadOnly (false);
        s.onProblem = nullptr;
    }
    report ("autosave: closing the song leaves nothing behind", ! kept.getParentDirectory().exists());

    // Mending a recording that was cut off
    {
        juce::WavAudioFormat format;
        const auto make = [&] (const juce::File& f, int length)
        {
            f.deleteFile();
            std::unique_ptr<juce::AudioFormatWriter> w (format.createWriterFor (new juce::FileOutputStream (f), 48000, 1, 24, {}, 0));
            juce::AudioBuffer<float> b (1, length);
            for (int i = 0; i < length; ++i) b.setSample (0, i, 0.5f);
            w->writeFromAudioSampleBuffer (b, 0, length);
        };
        const auto lengthOf = [&] (const juce::File& f) { std::unique_ptr<juce::AudioFormatReader> r (format.createReaderFor (new juce::FileInputStream (f), true)); return r != nullptr ? r->lengthInSamples : (juce::int64) -1; };
        const auto f = out.getChildFile ("cut.wav");
        make (f, 1000);
        const auto whole = f.getSize();
        report ("mend: a whole file is left alone", SongFile::repairWav (f) && lengthOf (f) == 1000 && f.getSize() == whole);
        { juce::FileOutputStream more (f); more.writeRepeatedByte (0x11, 3 * 500 + 2); }
        const bool before = lengthOf (f) < 1500, ok = SongFile::repairWav (f);
        report ("mend: finds the sound the header doesn't know about", before && ok && lengthOf (f) == 1500, juce::String (lengthOf (f)));
        ::truncate (f.getFullPathName().toRawUTF8(), (off_t) 4500000000LL);           // takes no room: macOS leaves the empty part out
        const auto big = SongFile::repairWav (f) ? lengthOf (f) : -1;
        report ("mend: works past 4 GB", big > 1499900000 && big < 1500000000, juce::String (big));
        f.deleteFile();
        out.getChildFile ("not.wav").replaceWithText ("hello, this is not a sound file at all, only some words that go on");
        report ("mend: refuses what isn't a recording", ! SongFile::repairWav (out.getChildFile ("not.wav")));
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}
