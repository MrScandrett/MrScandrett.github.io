#include "SelfTest.h"
#include "MainView.h"
#include "TestTools.h"

static std::vector<float> sine (float peakDb, int count)
{
    std::vector<float> x ((size_t) count);
    for (size_t i = 0; i < x.size(); ++i) x[i] = juce::Decibels::decibelsToGain (peakDb) * (float) std::sin (juce::MathConstants<double>::twoPi * 997 * (double) i / 48000);
    return x;
}

int runVuTest (const juce::StringArray& args)
{
    const juce::File out (option (args, "--out"));
    const auto effect = option (args, "--effect");
    const auto near = [] (float a, float b, float by = 0.1f) { return std::abs (a - b) < by; };
    {
        deskMeter::Peak l,r;
        l.read(.5f,.03); r.read(-24,.03);
        report("meters: independent stereo overload",l.clipped() && !r.clipped() && r.marker==-24);
        l.read(-100,.6);
        report("meters: hold while bar falls",l.marker==.5f && near(l.bar,-17.5f));
        l.read(-100,.55);
        report("meters: elapsed-time decay and latch",near(l.marker,-3.1f) && l.clipped());
        l.clear(); l.read(-100,.03);
        report("meters: reset during decay",!l.clipped() && l.marker==-100);
        deskMeter::Needle quick,slow;
        const auto start=quick.step(-18,.01);
        for (int i=1;i<30;++i) quick.step(-18,.01);
        for (int i=0;i<9;++i) slow.step(-18,1./30);
        report("meters: calibrated, frame-independent needle",start<-25 && near(quick.step(-18,0),-18) && near(slow.step(-18,0),-18));
        const auto falling=slow.step(-100,.02);
        report("meters: damped return",falling<-18 && falling>-60 && slow.step(-100,.25)<-90);
    }
    const auto show = [] (float v) { return juce::String (v, 2) + " dB"; };
    {
        Probe p;
        const auto feed = [&] (const std::vector<float>& l, const std::vector<float>& r) { for (size_t at = 0; at + 480 <= l.size(); at += 480) { p.measure (l.data() + at, r.data() + at, 480, 48000); if (at % 1440 == 0) p.read(); } };
        feed (sine (-18, 48000), sine (-24, 48000));
        p.read();
        report ("vu: a sine at -18 dBFS reads -18, each side by itself", near (p.level[0], -18, 0.2f) && near (p.level[1], -24, 0.2f) && near (p.highest, -18, 0.05f) && p.heat() == Probe::Heat::fine, show (p.level[0]) + ", " + show (p.level[1]) + ", highest " + show (p.highest));
        p.clear();
        feed (sine (-3, 9600), sine (-3, 9600)); p.read();
        const bool hot = p.heat() == Probe::Heat::hot;
        auto loud = sine (2, 4800); loud.resize (48000);              // a tenth of a second too loud, then quiet, twice
        feed (loud, loud); feed (loud, loud); p.read();
        for (int i = 0; i < 100; ++i) p.read();
        report ("vu: too loud counts once each time and stays lit", hot && p.clips == 2 && p.heat() == Probe::Heat::over && near (p.highest, 2) && p.peak[0] <= -99 && p.level[0] <= -99, juce::String (p.clips) + " times, highest " + show (p.highest));
        p.clear();
        report ("vu: clearing puts it out", p.heat() == Probe::Heat::silent && p.highest <= -99);
    }

    StudioLook look;
    juce::LookAndFeel::setDefaultLookAndFeel (&look);
    {
        Session s ("Music Lab Studio Self Test", 0);
        while (! s.tracks.isEmpty()) s.removeTrack (0);
        const auto file = out.getChildFile ("vu-tone.wav");
        {
            file.deleteFile();
            juce::WavAudioFormat format;
            std::unique_ptr<juce::AudioFormatWriter> w (format.createWriterFor (new juce::FileOutputStream (file), 48000, 1, 24, {}, 0));
            const auto x = sine (-18, 96000);
            const float* one[] { x.data() };
            w->writeFromFloatArrays (one, 1, (int) x.size());
        }
        const int row = s.addTake (file, "Tone");
        const auto run = [&] { s.clearProbes(); s.exportWav (out.getChildFile ("vu.wav")); s.readProbes(); };
        const auto stage = [&] (int track, const juce::String& id) { for (auto& x : s.stages (track)) if (x.id == id) return x; return Session::Stage(); };
        const auto in = [&] (const juce::String& id) { const auto x = stage (row, id); return x.in != nullptr ? x.in->highest : -100.0f; };

        run();
        const float arrives = in ("strip"), leaves = in ("fader");
        s.setStrip (row, "trim", 6.0);
        run();
        report ("vu: the level at each step of a channel", near (arrives, -18) && near (leaves, -18) && near (in ("strip"), -18) && near (in ("fader"), -12), show (arrives) + " in; with 6 dB of trim " + show (in ("strip")) + " in and " + show (in ("fader")) + " out");
        auto amp = juce::JSON::parse (R"({"type":"browser-guitar-amp","params":{"model":0},"wet":1})");
        s.setAmp (row, amp);
        run();
        report ("vu: the amp is measured before and after", stage (row, InsertUnit::ampType).on && near (in (InsertUnit::ampType), -12) && ! near (in ("fader"), -12, 0.5f), show (in (InsertUnit::ampType)) + " in, " + show (in ("fader")) + " out");
        s.setAmp (row, {});

        juce::String first, second;
        if (effect.isNotEmpty())
        {
            const auto a = load (s, row, juce::File (effect)), b = load (s, row, juce::File (effect));
            const auto slots = s.slots (row);
            report ("vu: two plugins loaded", a.wasOk() && b.wasOk() && slots.size() == 2, a.getErrorMessage() + b.getErrorMessage());
            if (slots.size() != 2) return 1;
            first = slots[0].id; second = slots[1].id;
            s.setStrip (row, "trim", 20.0);
            run();
            report ("vu: only the step that is too hot lights up", near (in (first), 2) && stage (row, first).in->heat() == Probe::Heat::over && stage (row, "strip").in->clips == 0 && stage (row, first).out == stage (row, second).in,
                    show (in ("strip")) + " into the channel, " + show (in (first)) + " into the first plugin, " + show (in (second)) + " into the second");
            s.moveDevice (row, second, 0);
            run();
            report ("vu: levels follow a plugin that is moved", near (in (second), 2) && stage (row, second).out == stage (row, first).in, show (in (second)));
            const auto onMaster = load (s, Session::masterIndex, juce::File (effect));
            run();
            const auto m = s.stages (Session::masterIndex);
            report ("vu: the master's plugins too", onMaster.wasOk() && m.size() == 2 && m[0].plugin && m[0].in != nullptr && m[0].in->highest > -40 && m[0].out == m[1].in, m[0].in != nullptr ? show (m[0].in->highest) : juce::String ("nothing"));
        }

        MainView view (s);
        view.setSize (1280, 860);
        view.select (row);
        wait (200);
        if (effect.isNotEmpty())
        {
            const auto windows = [&] { VuView* found = nullptr; int n = 0; for (int i = 0; i < juce::TopLevelWindow::getNumTopLevelWindows(); ++i) if (auto* w = dynamic_cast<VuWindow*> (juce::TopLevelWindow::getTopLevelWindow (i))) { found = &w->view; ++n; } return n == 1 ? found : nullptr; };
            const auto rightClick = [] (juce::Component& c)
            {
                const auto p = c.getLocalBounds().getCentre().toFloat();
                const auto now = juce::Time::getCurrentTime();
                const juce::MouseEvent e (juce::Desktop::getInstance().getMainMouseSource(), p, juce::ModifierKeys::rightButtonModifier, 1.0f, 0, 0, 0, 0, &c, &c, now, p, now, 1, false);
                c.mouseDown (e); c.mouseUp (e);
            };
            const auto picture = [&] (juce::Component& c, const juce::String& name)
            {
                juce::FileOutputStream f (out.getChildFile (name + ".png"));
                f.setPosition (0); f.truncate();
                juce::PNGImageFormat().writeImageToStream (c.createComponentSnapshot (c.getLocalBounds(), true, 2.0f), f);
            };
            // The export fills the meters while the window looks on; the app's own timer reads them.
            s.clearProbes();
            s.exportWav (out.getChildFile ("vu.wav"));
            wait (150);
            auto* light = findChild<LevelLight> (view, [] (auto& l) { return l.heat == Probe::Heat::over; });
            auto* slot = findChild<VuButton> (view, [&] (auto& b) { return b.getButtonText() == s.slots (row)[0].name; });
            report ("vu: the light beside the plugin is red", light != nullptr && slot != nullptr);
            if (slot != nullptr) rightClick (*slot);
            wait (100);
            auto* vu = windows();
            report ("vu: a right click opens the meters on that plugin, and no menu", vu != nullptr && vu->chosen() == second && juce::PopupMenu::dismissAllActiveMenus() == false);
            if (vu == nullptr) return 1;
            picture (*vu, "vu-window");
            picture (view, "vu-mixer");
            auto* line = findChild<juce::Button> (*vu, [] (auto& b) { return b.getButtonText() == "Trim and EQ"; });
            if (line != nullptr) line->triggerClick();
            wait (100);
            report ("vu: choosing another step in the chain", vu->chosen() == "strip");
            if (auto* b = findChild<juce::TextButton> (view, [] (auto& c) { return c.getButtonText() == "Console"; })) b->triggerClick();
            wait (300);
            picture (view, "vu-console");
            for (auto [name, type] : { std::pair { "Choir", InsertUnit::choirType }, { "Pedals", InsertUnit::boardType }, { "Amp", InsertUnit::ampType } })
            {
                auto* b = findChild<VuButton> (view, [&] (auto& c) { return c.getButtonText() == name; });
                if (b != nullptr) rightClick (*b);
                wait (50);
                report ("vu: a right click on " + juce::String (name), windows() == vu && vu->chosen() == type);
            }
            // Live needles, straight from the song playing on the sound card
            s.setStrip (row, "trim", 0.0);
            s.rewind(); s.play(); wait (1200);
            if (s.isPlaying() && s.position() > 0.3) report ("vu: Play clears the lights, and the needles move", stage (row, second).in->clips == 0 && near (stage (row, second).in->level[0], -18, 0.5f), show (stage (row, second).in->level[0]));
            s.stop();
            s.removeSlot (row, first); wait (50);
            s.undo(); wait (50);
            report ("vu: removing a plugin and undo leave the window open", windows() == vu);
            s.removeTrack (row); wait (50);
            report ("vu: deleting the channel closes it", windows() == nullptr);
        }
    }
    juce::LookAndFeel::setDefaultLookAndFeel (nullptr);
    return 0;
}
