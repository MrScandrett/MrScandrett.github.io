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

        const auto tube = InsertUnit::tubeType;
        report ("6SN7: add to track", s.addUnit (2,tube));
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
        s.setTube (2,3,-12);
        const double coloured = burst();
        report ("6SN7: audible on export", coloured < plain-9 && coloured > plain-40, show (plain,coloured));
        s.setSlotOn (2,tube,false);
        report ("6SN7: bypass", near (burst(),plain,.01));
        s.removeSlot (2,tube);

        const auto fet = InsertUnit::fetType;
        report ("1176: add to track", s.addUnit (2,fet));
        s.setFet (2,0,24);
        s.setFet (2,1,-24);
        s.setFet (2,5,3);
        const double compressed = burst();
        report ("1176: compression reaches export", compressed < plain-2 && compressed > plain-50, show (plain,compressed));
        s.setSlotOn (2,fet,false);
        report ("1176: bypass restores dry level", near (burst(),plain,.01));
        s.removeSlot (2,fet);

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
        report ("rack window: all built-ins on an instrument, after its sound", rack.units().size() == InsertUnit::count + 2 && rack.units()[1] == "strip" && order (0) == "kaleido choir pedalboard amp pre fet76", order (0));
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
