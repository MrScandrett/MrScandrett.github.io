#include "VersionHistory.h"
#include "RackHardware.h"
#include <iostream>
#include <CoreGraphics/CoreGraphics.h>
#include "SelfTest.h"
#include "MainView.h"
#include "TestTools.h"
#include <dlfcn.h>
#include <objc/message.h>

/** Kaleido 8, the order of units and VST3s, and the rack window. --effect gives the full path of a VST3; selftest.mjs --rack runs it. */
static double loudness (const juce::File& f, double from, double to)
{
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> r (formats.createReaderFor (f));
    if (r == nullptr) return -200;
    juce::AudioBuffer<float> b ((int) r->numChannels, juce::jmax (1, (int) ((to - from) * r->sampleRate)));
    r->read (&b, 0, b.getNumSamples(), (juce::int64) (from * r->sampleRate), true, true);
    return juce::Decibels::gainToDecibels ((double) b.getRMSLevel (0, 0, b.getNumSamples()), -200.0);
}

// Broadcast WAV includes a creation timestamp. Compare every decoded sample
// and the stream format, independent of wall-clock metadata.
static bool sameAudio (const juce::File& first, const juce::File& second)
{
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> a (formats.createReaderFor (first)), b (formats.createReaderFor (second));
    if (!a || !b || a->sampleRate != b->sampleRate || a->bitsPerSample != b->bitsPerSample
        || a->numChannels != 2 || b->numChannels != 2 || a->lengthInSamples <= 0 || a->lengthInSamples != b->lengthInSamples) return false;
    juce::AudioBuffer<float> x (2,4096), y (2,4096);
    for (juce::int64 pos = 0; pos < a->lengthInSamples; pos += 4096)
    {
        const int n = (int) juce::jmin<juce::int64> (4096, a->lengthInSamples - pos);
        if (!a->read (&x,0,n,pos,true,true) || !b->read (&y,0,n,pos,true,true)) return false;
        for (int ch : {0,1})
            if (!std::equal (x.getReadPointer(ch), x.getReadPointer(ch)+n, y.getReadPointer(ch))) return false;
    }
    return true;
}

static void savePng (const juce::Image& image, const juce::File& f)
{
    f.deleteFile();
    juce::FileOutputStream stream (f);
    juce::PNGImageFormat().writeImageToStream (image, stream);
}

/** One of this app's own windows as macOS shows it, plugin screens included, which a snapshot of the components leaves out. */
static juce::Image photograph (juce::Component& window)
{
    using Capture = CGImageRef (*) (CGRect, uint32_t, uint32_t, uint32_t);
    auto* capture = (Capture) dlsym (RTLD_DEFAULT, "CGWindowListCreateImage");
    auto* peer = window.getPeer();
    if (capture == nullptr || peer == nullptr) return {};
    auto view = (id) peer->getNativeHandle();
    auto win = ((id (*) (id, SEL)) objc_msgSend) (view, sel_registerName ("window"));
    const auto number = ((long (*) (id, SEL)) objc_msgSend) (win, sel_registerName ("windowNumber"));
    CGImageRef shot = capture (CGRectNull, 8, (uint32_t) number, 1 | 16);     // only this window, no shadow, 1x
    if (shot == nullptr) return {};
    const int w = (int) CGImageGetWidth (shot), h = (int) CGImageGetHeight (shot);
    juce::Image image (juce::Image::ARGB, w, h, true, juce::SoftwareImageType());
    {
        juce::Image::BitmapData data (image, juce::Image::BitmapData::writeOnly);
        auto space = CGColorSpaceCreateDeviceRGB();
        auto context = CGBitmapContextCreate (data.data, (size_t) w, (size_t) h, 8, (size_t) data.lineStride, space, (uint32_t) kCGImageAlphaPremultipliedFirst | (uint32_t) kCGBitmapByteOrder32Little);
        CGContextDrawImage (context, CGRectMake (0, 0, w, h), shot);
        CGContextRelease (context);
        CGColorSpaceRelease (space);
    }
    CGImageRelease (shot);
    return image;
}

int runRackTest (const juce::StringArray& args)
{
    const juce::File song (option (args, "--song")), out (option (args, "--out")), effect (option (args, "--effect").isNotEmpty() ? juce::File (option (args, "--effect")) : juce::File());
    const juce::String kal (InsertUnit::kaleidoType), choir (InsertUnit::choirType), board (InsertUnit::boardType), amp (InsertUnit::ampType);
    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        const auto device = option (args, "--device");
        Session s ("Music Lab Studio Self Test", device.isEmpty() ? 0 : 256);
        if (device.isNotEmpty()) { const auto e = useDevice (s, device); report ("rack: device", e.isEmpty(), e); }
        report ("rack: open", s.open (song).wasOk());
        int number = 0;
        const auto burst = [&] { const auto f = out.getChildFile ("rack-" + juce::String (++number) + ".wav"); const auto r = s.exportWav (f); if (r.failed()) report ("rack: export", false, r.getErrorMessage()); return loudness (f, 1.52, 1.58); };
        const auto near = [] (double a, double b, double by) { return std::abs (a - b) < by; };
        const auto show = [] (double a, double b) { return juce::String (a, 2) + " dB, then " + juce::String (b, 2) + " dB"; };
        const auto order = [&] (int track = 2) { juce::StringArray ids; for (auto& d : s.devices (track)) if (! d.sound) ids.add (d.unit.isNotEmpty() ? d.unit.fromLastOccurrenceOf ("-", false, false) : "vst"); return ids.joinIntoString (" "); };
        /** The engine's own list has to agree with what the screens show. */
        const auto wired = [&] (int track = 2)
        {
            juce::Array<te::Plugin*> there, here;
            for (auto* p : s.tracks[track]->track->pluginList) if (p != s.tracks[track]->standIn.get() && p != s.tracks[track]->plugin.get()) if (dynamic_cast<InsertUnit*> (p) != nullptr || dynamic_cast<te::ExternalPlugin*> (p) != nullptr) there.add (p);
            for (auto& d : s.devices (track)) if (! d.sound && d.plugin != nullptr) here.add (d.plugin);
            return there == here;
        };
        const double plain = burst();
        {
            VersionHistory history;
            const auto full = history.lines.size();
            report ("history: grouped entries scroll", full >= 30 && history.list.getHeight() > history.scroll.getHeight());
            history.search.setText ("0.2.1", false);
            history.refresh();
            report ("history: version filter", history.lines.size() == 3);
            history.search.setText ("sag", false);
            history.refresh();
            report ("history: feature search", history.lines.size() >= 3 && history.lines.size() < full);
            history.search.setText ("no-such-feature", false);
            history.refresh();
            report ("history: no matches", history.lines.isEmpty());
        }

        const auto portrait=[&](int row,const juce::String& id,rackart::Series kind,const juce::String& name,bool on)
        {
            RackView rack(s,row);
            rack.setSize(1240,800);
            rack.reveal(id);
            rack.sync();
            const auto find=[&] { return findChild<rackart::Face>(rack,[&](auto& f){return f.series==kind;}); };
            auto* f=find();
            report(name+": mounted power state",f && f->power==on);
            if (!f) return;
            const auto bounds=f->getLocalBounds();
            const auto first=f->getChildComponent(0)->getBounds();
            for(int n=0;n<5;++n) rack.sync();
            f=find();
            report(name+": stable repeated sync",f && bounds==f->getLocalBounds() && first==f->getChildComponent(0)->getBounds());
            if (!f) return;
            Probe signal;
            signal.level[0]=-18; signal.level[1]=-21;
            for (int n=0;n<15;++n) f->update(&signal,on,0,1+n/30.);
            savePng(f->createComponentSnapshot(bounds,true,1.5f),out.getChildFile(name+".png"));
            rack.setSize(940,660);
            f=find();
            report(name+": compact rack containment",f && f->getParentComponent()->getLocalBounds().contains(f->getBoundsInParent()) && f->getBoundsInParent().getWidth()>500);
        };
        const auto tube = InsertUnit::tubeType;
        report ("6SN7: add to track", s.addUnit (2,tube));
        const auto settings = [&] { return Session::tubeSettings (s.tracks[2]->json); };
        report ("triode: new units use dynamic ADAA", settings().value[TubePre::model] == 2);
        s.checkpoint();
        s.setTube (2, TubePre::sag, 85);
        s.setTube (2, TubePre::core, 65);
        s.setTube (2, TubePre::bias, -26);
        const auto tubeFile = out.getChildFile ("tube.mlab.zip");
        report ("triode: saves and reopens", s.save (tubeFile).wasOk() && s.open (tubeFile).wasOk()
                && settings().value[TubePre::core] == 65 && settings().value[TubePre::sag] == 85 && settings().value[TubePre::bias] == -26);
        s.checkpoint();
        s.setTube (2, TubePre::model, 0);
        report ("triode: model change and undo", settings().value[TubePre::model] == 0 && s.undo() && settings().value[TubePre::model] == 2);
        const int originalQuality = s.oversampling();
        const int trial = originalQuality == 4 ? 2 : 4;
        s.setOversampling (trial);
        auto qualityOK = [&] (int n)
        {
            for (auto& d : s.devices (2))
                if (auto* u = dynamic_cast<InsertUnit*> (d.plugin); u && d.id == tube)
                    return u->multiplier() == n && s.oversampling() == n;
            return false;
        };
        report ("oversampling: graph rebuilt", qualityOK (trial));
        report ("oversampling: undo", s.undo() && qualityOK (originalQuality));
        report ("oversampling: redo", s.redo() && qualityOK (trial));
        const auto versioned = juce::JSON::toString (s.song.project);
        const auto fixedFile = out.getChildFile ("fixed.wav");
        const auto trackingFile = out.getChildFile ("tracking.wav");
        report ("quality: fixed export", s.exportWav (fixedFile).wasOk());
        const auto againFile = out.getChildFile ("fixed-again.wav");
        report ("export: a second one is the same as the first", s.exportWav (againFile).wasOk() && sameAudio (againFile, fixedFile));
        s.setPlaybackMode (PlaybackQuality::tracking);
        report ("quality: tracking is local", s.performanceSummary (2).contains ("2x live   4x export")
                && versioned == juce::JSON::toString (s.song.project));
        report ("quality: tracking export", s.exportWav (trackingFile).wasOk());
        s.setInsertQuality (2,tube,8);
        report ("quality: pin survives tracking ceiling", s.performanceSummary (2).contains ("8x live   8x export   pinned"));
        report ("quality: undo pin", s.undo() && Session::pinnedQuality (s.at (2).json,tube) == 0);
        report ("quality: redo pin", s.redo() && Session::pinnedQuality (s.at (2).json,tube) == 8);
        const auto pinned = out.getChildFile ("pinned.mlab.zip");
        report ("quality: pin survives reopen", s.save (pinned).wasOk() && s.open (pinned).wasOk()
                && Session::pinnedQuality (s.at (2).json,tube) == 8);
        s.setInsertQuality (2,tube,0);
        s.setPlaybackMode (PlaybackQuality::fixed);
        report ("quality: follow song", qualityOK (trial));
        portrait(2,tube,rackart::Series::valve,"Triode",true);
        s.setTube (2,3,-12);
        const double coloured = burst();
        report ("6SN7: audible on export", coloured < plain-9 && coloured > plain-40, show (plain,coloured));
        s.setSlotOn (2,tube,false);
        report ("6SN7: bypass", near (burst(),plain,.01));
        portrait(2,tube,rackart::Series::valve,"Triode-Bypass",false);
        s.removeSlot (2,tube);

        const auto console = InsertUnit::consoleType;
        const auto original = out.getChildFile ("before-console.mlab.zip");
        report ("console: save dry project", s.save (original).wasOk());
        const int sumBus = s.addBus();
        s.setOutput (2,sumBus);
        report ("console: bus insert", s.addUnit (sumBus,console));
        const double cleanBus = [&] { s.setSlotOn (sumBus,console,false); return burst(); }();
        s.setSlotOn (sumBus,console,true);
        s.setConsole (sumBus,0,18);
        portrait(sumBus,console,rackart::Series::line,"Summing",true);
        s.setConsole (sumBus,3,-9);
        const auto sumFile = out.getChildFile ("console.mlab.zip");
        const double driven = burst();
        report ("console: bus reaches export", driven < cleanBus-8 && driven > cleanBus-50, show (cleanBus,driven));
        report ("console: repeatable after reopen", s.save (sumFile).wasOk() && s.open (sumFile).wasOk()
                && Session::consoleSettings (s.at (sumBus).json).value[0] == 18 && near (burst(),driven,.01));
        s.setSlotOn (sumBus,console,false);
        report ("console: bypass", near (burst(),cleanBus,.01));
        report ("console: restore dry routing", s.open (original).wasOk() && near (burst(),plain,.01));

        const auto tape = InsertUnit::tapeType;
        report ("tape: add", s.addUnit (2,tape));
        s.setTape (2,TapeMachine::trim,-12);
        s.setTape (2,TapeMachine::speed,0);
        s.setTape (2,TapeMachine::wow,20);
        s.setTape (2,TapeMachine::flutter,10);
        s.setTape (2,TapeMachine::hiss,-70);
        const double printed = burst();
        report ("tape: reaches export", printed < plain-7 && printed > plain-45, show (plain,printed));
        const auto tapeFile = out.getChildFile ("tape.mlab.zip");
        report ("tape: repeatable after reopen", s.save (tapeFile).wasOk() && s.open (tapeFile).wasOk()
                && Session::tapeSettings (s.at (2).json).value[TapeMachine::speed] == 0 && near (burst(),printed,.01));
        {
            RackView rack (s,2);
            rack.setSize (1240,800);
            rack.reveal (tape);
            rack.sync();
            auto* panel = findChild<rackart::Face> (rack, [] (auto& face) { return face.tape; });
            report ("rack: tape panel present",panel!=nullptr);
            if (panel)
            {
                Probe probe;
                probe.level[0]=-18;
                probe.level[1]=-24;
                panel->update (&probe,true,15,1);
                panel->update (&probe,true,15,1.04);
                const auto turn = panel->phase;
                report ("rack: independent VU and tape transport", panel->levels[0]==-18 && panel->levels[1]==-24 && near(turn,.6,.001));
                savePng (panel->createComponentSnapshot (panel->getLocalBounds(),true,1.5f),out.getChildFile ("Tape-Rack.png"));
                panel->update (&probe,false,15,1.08);
                report ("rack: bypass parks reels and meters",panel->phase==turn && panel->levels[0]==-100 && panel->levels[1]==-100);
                panel->update (&probe,true,30,1.12);
                report ("rack: double speed",near(panel->phase-turn,1.2,.001));
            }
        }
        s.setSlotOn (2,tape,false);
        report ("tape: bypass", near (burst(),plain,.01));
        s.removeSlot (2,tape);

        const auto fet = InsertUnit::fetType;
        report ("1176: add to track", s.addUnit (2,fet));
        s.setFet (2,0,24);
        s.setFet (2,1,-24);
        s.setFet (2,5,3);
        portrait(2,fet,rackart::Series::limiter,"Limiter",true);
        const double compressed = burst();
        report ("1176: compression reaches export", compressed < plain-2 && compressed > plain-50, show (plain,compressed));
        s.setSlotOn (2,fet,false);
        report ("1176: bypass restores dry level", near (burst(),plain,.01));
        report ("outboard: second FET", s.addUnit (2,fet) && wired());
        const auto second = s.devices (2).getLast().id;
        report ("outboard: independent ID", second != fet && InsertUnit::model (second) == fet);
        s.setFet (2,0,24,second);
        s.setFet (2,1,-24,second);
        s.setFet (2,5,3,second);
        report ("outboard: second instance reaches export", near (burst(),compressed,.05));
        Session::Lane mixLane {second,"wet","Mix"};
        s.writeLane (2, mixLane, juce::JSON::parse (R"([{"b":0,"v":0},{"b":8,"v":0}])"));
        report ("outboard: mix automation renders dry", near (burst(),plain,.1));
        s.writeLane (2, mixLane, juce::Array<juce::var>());
        report ("outboard: removing lane restores knob", near (burst(),compressed,.1));
        s.swapBank (2,second);
        s.setFet (2,1,-12,second);
        report ("outboard: independent output", Session::fetSettings (s.at (2).json).value[1] == -24 && burst() > compressed + 3);
        s.swapBank (2,second);
        s.cycleMode (2,second);
        s.cycleMode (2,second);
        auto route = s.mixRoute (2);
        route.send[0] = .4;
        route.pre[0] = true;
        s.setMixRoute (2,route);
        const auto stacked = out.getChildFile ("outboard.mlab.zip");
        report ("outboard: save and open", s.save (stacked).wasOk() && s.open (stacked).wasOk() && wired());
        report ("outboard: bank and dual recall", Session::fetSettings (s.at (2).json,second).value[1] == -24 && Session::stackMode (s.at (2).json,second)==2);
        auto pre = [&] { auto& tr = s.at (2); auto& list = tr.track->pluginList; return tr.sends[0] && list.indexOf (tr.sends[0].get()) < list.indexOf (tr.track->getVolumePlugin()); };
        report ("outboard: pre recall", s.mixRoute (2).pre[0] && pre());
        route.pre[0] = false;
        s.setMixRoute (2,route);
        report ("outboard: post switch", !pre() && s.at (2).sends[0] != nullptr);
        route.send[0] = 0;
        s.setMixRoute (2,route);
        s.removeSlot (2,second);
        s.removeSlot (2,fet);

        // Spatial Mix: the processor by itself, then in a song.
        {
            const auto level = [] (const SpatialMix::Settings& p, double rate, double hz, bool side)
            {
                SpatialMix mix;
                mix.prepare (rate);
                std::vector<float> l (512), r (512);
                double in = 0, came = 0;
                const int blocks = int (rate * .5 / 512);
                for (int b = 0; b < blocks; ++b)
                {
                    for (int i = 0; i < 512; ++i) { l[size_t (i)] = float (.5 * std::sin (juce::MathConstants<double>::twoPi * hz * (b * 512. + i) / rate)); r[size_t (i)] = side ? -l[size_t (i)] : l[size_t (i)]; }
                    if (b >= blocks / 2) for (auto x : l) in += x * x;
                    mix.render (l.data(), r.data(), 512, p);
                    if (b >= blocks / 2) for (auto x : l) came += x * x;
                }
                return 10 * std::log10 (std::max (came, 1.e-12) / in);
            };
            SpatialMix::Settings narrow;
            narrow.on = true;
            narrow.v[0] = 0;
            for (double rate : { 44100., 48000., 96000. })
            {
                const auto at = juce::String (rate / 1000, 1) + " kHz";
                const double bass = level (narrow, rate, 80, true), high = level (narrow, rate, 5000, true), middle = level (narrow, rate, 80, false);
                report ("spatial: low width 0 narrows the bass alone, " + at, bass < -12 && high > -.3 && near (middle, 0, .001), show (bass, high));
                SpatialMix::Settings room;
                room.on = true;
                room.v[6] = 100;
                room.v[7] = 15;
                const double first = level (room, rate, 10000, false);
                room.v[7] = 20;      // whole samples at every rate
                const double whole = level (room, rate, 10000, false);
                report ("spatial: pre-delay keeps the room's treble, " + at, near (first, whole, .1), show (first, whole));
            }
            const auto space = InsertUnit::spaceType, dyn = InsertUnit::dynType;
            const auto dry = out.getChildFile ("spatial-dry.wav"), flat = out.getChildFile ("spatial-flat.wav"), wet = out.getChildFile ("spatial-wet.wav"), again = out.getChildFile ("spatial-again.wav"), off = out.getChildFile ("spatial-off.wav");
            report ("spatial: dry export", s.exportWav (dry).wasOk());
            report ("spatial: goes in once, with Advanced Dynamics", s.addUnit (2, dyn) && s.addUnit (2, space) && ! s.addUnit (2, space) && wired());
            report ("spatial: neutral units change no sample", s.exportWav (flat).wasOk() && sameAudio (dry, flat));
            SpatialMix::Settings hall;
            hall.v[5] = 2; hall.v[6] = 40; hall.v[7] = 23; hall.v[8] = 50;
            s.setSpatial (2, hall);
            report ("spatial: the hall reaches the export", s.exportWav (wet).wasOk() && ! sameAudio (dry, wet) && loudness (wet, 1.75, 1.9) > loudness (dry, 1.75, 1.9) + 20, show (loudness (dry, 1.75, 1.9), loudness (wet, 1.75, 1.9)));
            const auto kept = out.getChildFile ("spatial.mlab.zip");
            report ("spatial: save and open", s.save (kept).wasOk() && s.open (kept).wasOk() && wired());
            const auto back = Session::spatialSettings (s.at (2).json);
            report ("spatial: settings recall", back.on && back.v[5] == 2 && back.v[6] == 40 && back.v[7] == 23 && back.v[8] == 50);
            report ("spatial: sounds the same after reopening", s.exportWav (again).wasOk() && sameAudio (wet, again));
            s.setSlotOn (2, space, false);
            report ("spatial: bypass changes no sample", s.exportWav (off).wasOk() && sameAudio (dry, off));
            s.removeSlot (2, space);
            s.removeSlot (2, dyn);
        }

        // Everything dry and 24 dB down: a gain, so what comes before the amp and after it can be told apart.
        Kaleido::Settings quiet;
        quiet.on = true;
        quiet.v[kaleido::kAMix] = quiet.v[kaleido::kBMix] = 0;
        quiet.v[kaleido::kLevel] = -24;
        s.checkpoint();
        s.setKaleido (2, quiet);
        const double down = burst();
        report ("kaleido: its settings reach the export", near (plain - down, 24, 0.1), show (plain, down));
        report ("kaleido: every setting is read back", Session::kaleidoSettings (s.tracks[2]->json) == quiet);
        quiet.on = false; s.setKaleido (2, quiet);
        report ("kaleido: bypass is the sound untouched", near (burst(), plain, 0.01));
        s.undo();
        report ("kaleido: undo takes it out", ! Session::hasUnit (s.tracks[2]->json, kal) && s.devices (2).isEmpty() && near (burst(), plain, 0.01));

        report ("rack: an amp and Kaleido 8 go in", s.addUnit (2, amp) && s.addUnit (2, kal) && ! s.addUnit (2, kal) && order() == "amp kaleido" && wired(), order());
        const double ampOnly = [&] { s.setSlotOn (2, kal, false); const double v = burst(); s.setSlotOn (2, kal, true); return v; }();
        quiet.on = true; s.setKaleido (2, quiet);
        const double after = burst();
        s.moveDevice (2, kal, 0);
        const double before = burst();
        report ("rack: after the amp it turns the amp down", near (ampOnly - after, 24, 0.2), show (ampOnly, after));
        report ("rack: before the amp it drives it less", order() == "kaleido amp" && wired() && ampOnly - before < 23, show (ampOnly, before));
        s.undo();
        report ("rack: undo puts it back after the amp", order() == "amp kaleido" && wired() && near (burst(), after, 0.05));

        const auto chain = juce::JSON::parse (juce::JSON::toString (s.captureChain (2)));
        bool chainAdded = false, refused = false;
        s.appendChain (0, chain, [&] (juce::Result r) { chainAdded = r.wasOk(); });
        report ("presets: two built-ins in order", chainAdded && order (0) == "amp kaleido" && wired (0));
        s.appendChain (0, chain, [&] (juce::Result r) { refused = r.failed(); });
        report ("presets: duplicates leave the channel alone", refused && order (0) == "amp kaleido");
        report ("presets: one undo removes the chain", chainAdded && s.undo() && order (0).isEmpty());
        juce::String vst, wanted;
        if (effect != juce::File())
        {
            const auto loaded = load (s, 2, effect);
            report ("rack: a VST3 goes in", loaded.wasOk() && order() == "amp kaleido vst" && wired(), loaded.wasOk() ? order() : loaded.getErrorMessage());
            if (loaded.failed()) return 0;
            vst = s.slots (2)[0].id;
            s.moveDevice (2, vst, 1);
            report ("rack: a VST3 between two units", order() == "amp vst kaleido" && wired(), order());
            s.setKaleido (2, quiet);
            report ("rack: turning a knob leaves the order alone", order() == "amp vst kaleido" && wired());
            s.undo();
            const bool first = order() == "amp kaleido vst" && wired();
            s.redo();
            report ("rack: undo and redo move it", first && order() == "amp vst kaleido" && wired(), order());
            s.addUnit (2, board);
            s.moveDevice (2, board, 0);
            report ("rack: pedals first", order() == "pedalboard amp vst kaleido" && wired(), order());
            s.removeSlot (2, amp);
            report ("rack: taking the amp out keeps the rest in order", order() == "pedalboard vst kaleido" && wired(), order());
            s.undo();
            report ("rack: undo brings it back in its place", order() == "pedalboard amp vst kaleido" && wired(), order());
            wanted = order();
        }
        else { s.addUnit (2, board); s.moveDevice (2, board, 0); wanted = order(); }

        const auto copied = s.copyDevice (2, kal, 0, -1, true);
        report ("rack: a copy on another channel", copied.wasOk() && order (0) == "kaleido" && wired (0) && Session::kaleidoSettings (s.tracks[0]->json) == Session::kaleidoSettings (s.tracks[2]->json) && order() == wanted);
        report ("rack: one of each, and none on the master", s.copyDevice (2, kal, 0, -1, true).failed() && s.copyDevice (2, kal, Session::masterIndex, -1, true).failed() && ! s.addUnit (0, kal));
        s.undo();
        report ("rack: undo takes the copy away", order (0).isEmpty() && wired (0));

        // Saved and opened again
        const auto file = out.getChildFile ("rack.mlab.zip");
        const auto ready = [&] { for (auto& x : s.slots (2)) if (! x.loaded) return false; return true; };
        const bool kept = s.save (file).wasOk() && s.open (file).wasOk();
        for (int i = 0; i < 400 && ! ready(); ++i) wait (50);
        report ("rack: the order survives saving", kept && ready() && order() == wanted && wired(), order());

        // JUCE cannot centre a native rack window without a monitor.
        if (juce::Desktop::getInstance().getDisplays().getPrimaryDisplay() == nullptr)
        {
            std::cerr << "Skipping rack window checks (no display)." << std::endl;
            return 0;
        }
        // The window, with every screen in it
        MainView main (s);
        main.setSize (1280, 800);
        main.select (2);
        const auto find = [&] { RackWindow* w = nullptr; for (int i = 0; i < juce::TopLevelWindow::getNumTopLevelWindows(); ++i) if (auto* c = dynamic_cast<RackWindow*> (juce::TopLevelWindow::getTopLevelWindow (i))) w = c; return w; };
        auto* button = findChild<juce::TextButton> (main, [] (auto& b) { return b.getButtonText() == "Rack"; });
        if (button != nullptr) button->triggerClick();
        wait (200);
        auto* window = find();
        report ("rack window: the Rack button opens it", window != nullptr && window->view.trackIndex() == 2);
        if (window == nullptr) return 0;
        auto& rack = window->view;
        window->setVisible (true);
        window->setTopLeftPosition (40, 60);
        wait (1500);
        const auto snap = [&] (const juce::String& name)
        {
            savePng (rack.createComponentSnapshot (rack.getLocalBounds(), true, 1.0f), out.getChildFile (name + ".png"));
            if (const auto photo = photograph (*window); photo.isValid()) savePng (photo, out.getChildFile (name + "-screen.png"));
        };
        juce::StringArray ids { "strip" };
        for (auto& d : s.devices (2)) ids.add (d.id);
        report ("rack window: a unit for every device, in order", rack.units() == ids, rack.units().joinIntoString (" "));
        snap ("rack-1");
        rack.reveal (kal); wait (300); snap ("rack-2-kaleido");

        // The Kaleido faceplate
        const auto combo = [&] (const juce::String& name) { return findChild<juce::ComboBox> (rack, [&] (auto& c) { return c.getTitle() == name; }); };
        if (auto* c = combo ("Program")) c->setSelectedId (12, juce::sendNotificationSync);
        wait (100);
        report ("rack window: choosing a program", Session::kaleidoSettings (s.tracks[2]->json).program() == 11);
        if (auto* c = combo ("Engine A algorithm")) c->setSelectedId (4, juce::sendNotificationSync);
        wait (100);
        auto* knob = findChild<juce::Slider> (rack, [] (auto& k) { return k.getTitle() == "A Glide"; });
        if (knob != nullptr) { knob->setValue (75, juce::sendNotificationSync); wait (100); }
        report ("rack window: a new algorithm and one of its knobs", knob != nullptr && Session::kaleidoSettings (s.tracks[2]->json).type (0) == 3 && Session::kaleidoSettings (s.tracks[2]->json).v[kaleido::kA5] == 75);
        snap ("rack-3-harmony");
        s.undo(); s.undo(); wait (100);
        report ("rack window: undo shows on the faceplate", combo ("Program") != nullptr && combo ("Program")->getSelectedId() == 12);

        if (vst.isNotEmpty())
        {
            const auto screen = [&] { return rack.screenOf (vst); };
            for (int i = 0; i < 40 && screen() == nullptr; ++i) wait (50);
            if (auto* wider = findChild<juce::TextButton> (rack, [] (auto& b) { return b.getButtonText() == "Make the rack wider"; }))
            {
                wider->triggerClick(); wait (600);
                report ("rack window: makes room for a wide plugin", screen() != nullptr, juce::String (rack.getWidth()) + " points wide");
            }
            report ("rack window: the plugin's own screen is in the rack", screen() != nullptr && screen()->getWidth() > 100, screen() != nullptr ? juce::String (screen()->getWidth()) + " x " + juce::String (screen()->getHeight()) : juce::String());
            rack.reveal (vst); wait (800); snap ("rack-4-vst");
            s.showSlot (2, vst); wait (300);
            const auto floating = [&] { for (auto& i : s.tracks[2]->inserts) if (i.id == vst) return i.plugin->windowState->isWindowShowing(); return false; };
            report ("rack window: opening its own window takes the screen there", floating() && screen() == nullptr);
            auto* back = findChild<juce::TextButton> (rack, [] (auto& b) { return b.getButtonText() == "Bring it back here"; });
            if (back != nullptr) back->triggerClick();
            wait (500);
            report ("rack window: and back again", back != nullptr && ! floating() && screen() != nullptr);

            // Dropped on the first unit's upper half, then on another channel
            s.moveDevice (2, vst, 2); rack.reveal (s.devices (2)[0].id); wait (150);
            rack.drop (vst, rack.boundsOf (s.devices (2)[0].id).getTopLeft() + juce::Point<int> (100, 4), false); wait (150);
            report ("rack window: dragging to the top", s.devices (2)[0].id == vst && wired() && screen() != nullptr, order());
            s.undo(); wait (150);
            auto* other = findChild<juce::Button> (rack, [&] (auto& b) { return b.getButtonText() == s.tracks[0]->json["name"].toString(); });
            if (other != nullptr) rack.drop (vst, other->getScreenBounds().getCentre(), false);
            wait (500);
            report ("rack window: dragging onto a channel moves it there", other != nullptr && order (0) == "vst" && ! order().contains ("vst"), order (0) + " / " + order());
            s.undo();
            for (int i = 0; i < 400 && ! (s.slots (2).size() == 1 && ready()); ++i) wait (50);
            wait (300);
            report ("rack window: undo brings it back, screen and all", order() == wanted && wired() && screen() != nullptr, order());
            s.removeSlot (2, vst); wait (200);
            report ("rack window: a removed plugin leaves the rack", rack.units().size() == s.devices (2).size() + 1 && screen() == nullptr);
            s.undo();
            for (int i = 0; i < 400 && ! ready(); ++i) wait (50);
            wait (300);
        }
        main.select (Session::masterIndex); wait (200);
        report ("rack window: follows the chosen channel", rack.trackIndex() == Session::masterIndex && rack.units().size() == s.devices (Session::masterIndex).size());
        main.select (0); wait (200);
        for (auto& type : InsertUnit::types) s.addUnit (0, type);
        rack.sync(); wait (300);
        snap ("rack-5-units");
        report ("rack window: eight built-ins on an instrument, after its sound", rack.units().size() == 8 + 2 && rack.units()[1] == "strip" && order (0) == "kaleido choir pedalboard amp pre fet76 console tape", order (0));
        rack.reveal (board); wait (300); snap ("rack-6-pedals");
        {
            // A light theme while the rack is open, with the first units folded and one bypassed
            const juce::String mine = theme::now().name;
            theme::use ("Day");
            s.setSlotOn (rack.trackIndex(), board, false);
            rack.follow(); wait (150);
            for (int n = 0; n < 2; ++n)
                if (auto* b = findChild<juce::Button> (rack, [] (auto& c) { return c.getTitle() == "Fold" && ! c.getToggleState(); })) { b->triggerClick(); wait (100); }
            rack.reveal (rack.units()[0]); wait (300);
            snap ("rack-7-day");
            rack.reveal (board); wait (300);
            snap ("rack-8-day-bypassed");
            theme::use (mine); s.undo(); wait (150);
        }
        if (device.isNotEmpty())
        {
            // Live: the noise bursts on track 3 go through its units while they are moved about
            main.select (2); wait (200);
            const auto loudest = [&] (double seconds)
            {
                float top = 0;
                for (int i = 0; i < (int) (seconds * 50); ++i) { wait (20); for (auto& d : s.devices (2)) if (d.unit == kal && d.tap != nullptr) { std::array<float, 1024> x {}; d.tap->latest (x.data(), 1024); for (const float v : x) top = juce::jmax (top, std::abs (v)); } }
                return top;
            };
            s.setPosition (0.8); s.play();
            const float one = loudest (1.2);
            s.moveDevice (2, kal, 0); wait (100);
            const bool goes = s.isPlaying();
            const float two = loudest (1.8);
            s.stop(); s.undo(); wait (200);
            report ("rack live: units sound, and can be moved while playing", one > 0.001f && two > 0.001f && goes && wired(), juce::String (one, 3) + ", " + juce::String (two, 3));

            s.setKeysTrack (0);
            const auto began = s.recordKeys (0); wait (700);
            const bool running = s.isRecording();
            LiveChoir::Settings c; c.on = true;
            s.setChoir (2, c); wait (500);
            const bool still = s.isRecording() && s.isPlaying();
            s.stop(); wait (300);
            report ("rack live: a unit put in during a take waits for its end", began.wasOk() && running && still && wired() && order().startsWith ("choir"), began.wasOk() ? order() : began.getErrorMessage());
            main.select (0); wait (200);
        }
        s.removeTrack (0); wait (300);
        report ("rack window: goes on after its channel is deleted", find() == window && rack.trackIndex() != 0 ? true : rack.units().size() > 0);
        s.undo(); wait (300);
        window->closeButtonPressed(); wait (200);
        report ("rack window: closes", find() == nullptr);
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}
