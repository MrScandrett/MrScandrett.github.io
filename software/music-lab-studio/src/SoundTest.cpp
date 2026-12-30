#include "SelfTest.h"
#include "TestTools.h"

/** Keeps the sound card waiting from 1 to 1.4 s, as a plugin that is too heavy for this Mac would. */
class BusyPlugin : public te::Plugin
{
public:
    explicit BusyPlugin (te::PluginCreationInfo info) : Plugin (info) {}
    ~BusyPlugin() override                                  { notifyListenersOfDeletion(); }
    static const char* getPluginName()                      { return "Busy"; }
    static inline const char* xmlTypeName = "musicLabBusyTest";
    static juce::ValueTree create()                         { juce::ValueTree v (te::IDs::PLUGIN); v.setProperty (te::IDs::type, xmlTypeName, nullptr); return v; }
    juce::String getName() const override                   { return getPluginName(); }
    juce::String getPluginType() override                   { return xmlTypeName; }
    juce::String getSelectableDescription() override        { return getPluginName(); }
    bool takesMidiInput() override                          { return true; }
    bool takesAudioInput() override                         { return true; }
    bool producesAudioWhenNoAudioInput() override           { return true; }
    int getNumOutputChannelsGivenInputs (int n) override    { return n; }
    void initialise (const te::PluginInitialisationInfo& i) override { rate = i.sampleRate; }
    void deinitialise() override {}
    void applyToBuffer (const te::PluginRenderContext& c) override
    {
        const double at = c.editTime.getStart().inSeconds();
        if (! c.isPlaying || at < 1.2 || at > 1.6) return;       // not on a whole second: the report rounds down
        const double until = juce::Time::getMillisecondCounterHiRes() + 1300.0 * c.bufferNumSamples / rate;
        while (juce::Time::getMillisecondCounterHiRes() < until) {}
    }

private:
    double rate = 48000;
};

static juce::File tone (const juce::File& f, double hz, double rate)
{
    juce::WavAudioFormat format;
    std::unique_ptr<juce::AudioFormatWriter> w (format.createWriterFor (new juce::FileOutputStream (f), rate, 1, 24, {}, 0));
    juce::AudioBuffer<float> b (1, (int) (rate * 2));
    for (int i = 0; i < b.getNumSamples(); ++i) b.setSample (0, i, 0.5f * (float) std::sin (juce::MathConstants<double>::twoPi * hz * i / rate));
    w->writeFromAudioSampleBuffer (b, 0, b.getNumSamples());
    return f;
}

/** Half a second of a file: how loud the tone is, and how loud everything else is, in dB. */
static std::pair<double, double> toneAndRest (const juce::File& f, double hz)
{
    juce::WavAudioFormat format;
    std::unique_ptr<juce::AudioFormatReader> r (format.createReaderFor (new juce::FileInputStream (f), true));
    if (r == nullptr) return { -200, 0 };
    juce::AudioBuffer<float> b ((int) r->numChannels, (int) (r->sampleRate / 2));
    r->read (&b, 0, b.getNumSamples(), (juce::int64) (r->sampleRate * 0.75), true, true);
    const int n = b.getNumSamples();
    const auto wave = [&] (int i) { return std::polar (1.0, juce::MathConstants<double>::twoPi * hz * i / r->sampleRate); };
    std::complex<double> sum;
    for (int i = 0; i < n; ++i) sum += (double) b.getSample (0, i) * std::conj (wave (i));
    sum *= 2.0 / n;                         // whole cycles fit in half a second, so this is the tone exactly
    double rest = 0, all = 0;
    for (int i = 0; i < n; ++i)
    {
        const double x = b.getSample (0, i), t = hz < r->sampleRate / 2 ? (sum * wave (i)).real() : 0.0;
        all += t * t;
        rest += (x - t) * (x - t);
    }
    return { 10 * std::log10 (all / n + 1e-20), 10 * std::log10 (rest / n + 1e-20) };
}

void testSound (const juce::StringArray& args)
{
    const juce::File out (option (args, "--out"));
    const auto device = option (args, "--device");
    Session s ("Music Lab Studio Self Test", device.isEmpty() ? 0 : 256);
    if (device.isNotEmpty()) useDevice (s, device);
    s.getEngine().getPluginManager().createBuiltInType<BusyPlugin>();
    auto& card = s.getEngine().getDeviceManager().deviceManager;
    const auto before = card.getAudioDeviceSetup();
    const auto empty = [&] { while (! s.tracks.isEmpty()) s.removeTrack (0); s.rewind(); };
    int number = 0;
    const auto play = [&] (double hz)
    {
        const auto f = out.getChildFile ("rate-" + juce::String (++number) + ".wav");
        const auto r = s.exportWav (f);
        return r.wasOk() ? toneAndRest (f, hz) : std::pair<double, double> { -200, 0 };
    };
    const auto say = [] (std::pair<double, double> x) { return "tone " + juce::String (x.first, 1) + " dB, everything else " + juce::String (x.second, 1) + " dB"; };

    for (const auto& [hz, rate] : { std::pair { 1000.0, 44100.0 }, { 10000.0, 44100.0 }, { 1000.0, 48000.0 }, { 10000.0, 48000.0 }, { 18000.0, 96000.0 } })
    {
        empty();
        s.addTake (tone (out.getChildFile ("tone-" + juce::String (hz) + "-" + juce::String (rate) + ".wav"), hz, rate), "Tone");
        const auto x = play (hz);
        report ("rates: a " + juce::String (hz, 0) + " Hz tone recorded at " + juce::String (rate, 0) + " stays clean", x.first > -20 && x.second < x.first - 100, say (x));
    }
    empty();
    s.addTake (tone (out.getChildFile ("tone-high.wav"), 30000, 96000), "Too high");
    const auto high = play (30000);
    report ("rates: sound too high for the song's rate is gone, not folded back", high.second < -100, say (high));

    if (device.isEmpty()) return;

    // The interface changes rate with the song open
    empty();
    s.addTake (tone (out.getChildFile ("tone-switch.wav"), 10000, 48000), "Tone");
    juce::StringArray heard;
    bool clean = true;
    for (const double rate : { 48000.0, 44100.0, 48000.0 })
    {
        auto setup = card.getAudioDeviceSetup();
        setup.sampleRate = rate;
        card.setAudioDeviceSetup (setup, true);
        wait (800);
        const auto x = play (10000);
        clean = clean && s.getEngine().getDeviceManager().getSampleRate() == rate && x.first > -20 && x.second < x.first - 100;
        heard.add (juce::String (rate, 0) + ": " + juce::String (x.second, 1));
    }
    report ("rates: still clean after the interface changes rate", clean, heard.joinIntoString (", ") + " dB");

    // Dropouts
    const auto warned = [&] { return s.notes.joinIntoString (" ").contains ("sound was lost"); };
    juce::StringArray said;
    s.onProblem = [&] (const juce::String& w) { said.add (w); };
    const auto take = [&] (bool sound)
    {
        s.rewind();
        juce::Result r = juce::Result::ok();
        if (sound) { const auto in = s.inputs(); r = in.isEmpty() ? juce::Result::fail ("no input") : s.record (1, in[0]); }
        else r = s.recordKeys (2);
        const int count = card.getCurrentAudioDevice()->getXRunCount();
        wait (1900);
        s.stop(); wait (400);
        return r.wasOk() ? card.getCurrentAudioDevice()->getXRunCount() - count : -1;
    };
    s.addTrack (false);
    s.addTrack (true);
    const int calm = take (true);
    report ("dropouts: a good take says nothing", calm >= 0 && warned() == (calm > 0) && said.isEmpty() == (calm == 0), juce::String (calm) + " dropouts");
    said.clear();
    auto busy = s.tracks[0]->track->pluginList.insertPlugin (BusyPlugin::create(), 0);
    const int bad = take (true);
    report ("dropouts: lost sound is reported while recording and after", bad > 0 && warned() && said.size() >= 1 && said[0].contains ("near 0:01"), juce::String (bad) + " dropouts, " + said.joinIntoString (" | "));
    const int keys = take (false);
    report ("dropouts: the next take clears it, and notes alone don't need it", keys > 0 && ! warned(), juce::String (keys) + " dropouts");
    if (busy != nullptr) busy->deleteFromParent();
    s.onProblem = nullptr;
    card.setAudioDeviceSetup (before, true);
    wait (300);
}
