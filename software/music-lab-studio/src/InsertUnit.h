#pragma once
#include "Common.h"
#include "LivePreset.h"
#include "AdvancedEQ.h"
#include "AdvancedDynamics.h"
#include "SpatialMix.h"
#include "TubePre.h"
#include "FilteredDrive.h"
#include "Fet76.h"
#include "ConsoleSum.h"
#include "TapeMachine.h"
#include <atomic>
#include "GuitarAmp.h"
#include "Kaleido.h"
#include "LiveChoir.h"
#include "Pedalboard.h"

/** One of the app's own effects as a device of its own, so it can stand anywhere among a channel's VST3s.
    The song keeps its settings in the track's effects, as the website does; its id among the inserts is its type. */
class InsertUnit : public te::Plugin
{
public:
    static constexpr const char *tubeType = "browser-tube-pre", *choirType = "browser-live-choir", *ampType = "browser-guitar-amp", *kaleidoType = "browser-kaleido", *boardType = Pedalboard::type;
    static constexpr const char* fetType = "studio-fet76", *consoleType = "studio-console", *tapeType = "studio-tape";
    static constexpr const char* spaceType="studio-spatial";
    std::unique_ptr<SpatialMix> spatial;
    static constexpr const char* dynType="studio-dynamics";
    std::unique_ptr<AdvancedDynamics> dynamics;
    static constexpr const char* eqType="studio-advancedEQ";
    std::unique_ptr<AdvancedEQ> advanced;
    static constexpr const char* types[] { kaleidoType, choirType, boardType, ampType, tubeType, fetType, consoleType, tapeType, eqType, dynType, spaceType };
    static constexpr int count = int (std::size (types));
    static bool stackable (const juce::String& kind)
    {
        return kind == tapeType || kind == consoleType || kind == fetType || kind == tubeType;
    }
    static juce::String model (const juce::String& id)
    {
        const auto base = id.upToFirstOccurrenceOf ("@", false, false);
        const auto suffix = id.fromFirstOccurrenceOf ("@", false, false);
        return stackable (base) && suffix.length() == 32 && suffix.containsOnly ("0123456789abcdef") ? base : id;
    }
    static bool plays (const juce::String& type)            { return stackable (model (type)) || std::any_of (std::begin (types), std::end (types), [&] (auto* t) { return type == t; }); }
    static juce::String nameOf (const juce::String& id)
    {
        const auto type = model (id);
        return type == spaceType ? "Spatial Mix" : type == dynType ? "Advanced Dynamics" : type == eqType ? "Advanced EQ" : type == tapeType ? "Tape Machine" : type == consoleType ? "Console Sum" : type == fetType ? "1176 FET" : type == tubeType ? "6SN7 Tube Pre" : type == choirType ? "Live Choir" : type == ampType ? "Guitar Amp" : type == boardType ? "Pedalboard" : "Kaleido 8";
    }

    struct Settings
    {
        int mode = 0;
        SpatialMix::Settings space;
        AdvancedDynamics::Settings dyn;
        AdvancedEQ::Settings eq;
        TubePre::Settings tube;
        Fet76::Settings fet;
        ConsoleSum::Settings console;
        TapeMachine::Settings tape;
        LiveChoir::Settings choir;
        Pedalboard::State board;
        GuitarAmp::State amp;
        Kaleido::Settings kaleido;
    };

    std::shared_ptr<LivePreset<Settings>> comparison=std::make_shared<LivePreset<Settings>>();
    Settings currentSettings()
    {
        const juce::SpinLock::ScopedLockType sl(lock);
        return wanted;
    }
    explicit InsertUnit (te::PluginCreationInfo info) : Plugin (info) {}
    ~InsertUnit() override                                  { notifyListenersOfDeletion(); }
    static const char* getPluginName()                      { return "Insert unit"; }
    static inline const char* xmlTypeName = "musicLabUnit";
    static juce::ValueTree create()                         { juce::ValueTree v (te::IDs::PLUGIN); v.setProperty (te::IDs::type, xmlTypeName, nullptr); return v; }

    /** Once, before it is put in a channel. */
    void become (const juce::String& type, int quality = 1, int live = 0)
    {
        name = nameOf (type);
        if (stackable (type))
        {
            mixParam = addParam ("wet", "Mix", {0.f, 1.f});
            driveParam = addParam ("drive", "Input drive", type == fetType ? juce::NormalisableRange<float> (-18,36) : juce::NormalisableRange<float> (0,24));
        }
        if (usesDrive (type))
        {
            renderFactor = FilteredDrive::valid (quality);
            factor = liveFactor = live ? FilteredDrive::valid (live) : renderFactor;
        }
        if (type == spaceType) spatial=std::make_unique<SpatialMix>();
        else if (type == dynType) dynamics=std::make_unique<AdvancedDynamics>();
        else if (type == eqType) advanced=std::make_unique<AdvancedEQ>();
        else if (type == tapeType) { tape = std::make_unique<TapeMachine>(); tapeR = std::make_unique<TapeMachine>(); }
        else if (type == consoleType) { console = std::make_unique<ConsoleSum>(); consoleR = std::make_unique<ConsoleSum>(); }
        else if (type == fetType) { fet = std::make_unique<Fet76>(); fetR = std::make_unique<Fet76>(); }
        else if (type == tubeType) { tube = std::make_unique<TubePre>(); tubeR = std::make_unique<TubePre>(); }
        else if (type == choirType) choir = std::make_unique<LiveChoir>();
        else if (type == ampType) amp = std::make_unique<GuitarAmp>();
        else if (type == boardType) board = std::make_unique<Pedalboard>();
        else kaleido = std::make_unique<Kaleido>();
    }
    static bool usesDrive (const juce::String& id)
    {
        const auto type = model (id);
        return type == tapeType || type == consoleType || type == tubeType || type == fetType || type == ampType || type == boardType;
    }
    int multiplier() const { return liveFactor; }
    int exportMultiplier() const { return renderFactor; }
    double getLatencySeconds() override { return (advanced ? AdvancedEQ::delay : FilteredDrive::latency (factor)) / rate; }
    /** From the message thread. */
    void use (const Settings& s)                            { const juce::SpinLock::ScopedLockType sl (lock); wanted = s; }

    /** The pitch Live Choir hears now, or 0. */
    float gainReduction() const { return gr.load(); }
    double heard() const                                    { return choir != nullptr ? choir->heard() : 0; }
    Kaleido::Meter meter()                                  { return kaleido != nullptr ? kaleido->meter() : Kaleido::Meter(); }

    juce::String getName() const override                   { return name; }
    juce::String getPluginType() override                   { return xmlTypeName; }
    juce::String getSelectableDescription() override        { return name; }
    bool takesMidiInput() override                          { return true; }
    bool takesAudioInput() override                         { return true; }
    bool producesAudioWhenNoAudioInput() override           { return true; }        // echoes and reverbs ring on
    int getNumOutputChannelsGivenInputs (int n) override    { return n; }
    void initialise (const te::PluginInitialisationInfo& i) override
    {
        rate = i.sampleRate;
        factor = edit.isRendering() ? renderFactor : liveFactor;
        if (factor > 1) filters = std::make_unique<FilteredDrive>();
        else filters.reset();
        { const juce::SpinLock::ScopedLockType sl (lock); committed = now = wanted; }
        if(spatial)spatial->prepare(rate);
        if(dynamics)dynamics->prepare(rate);
        if(advanced)advanced->prepare(rate);
        if (fetR) *fetR = Fet76{};
        if (consoleR) *consoleR = ConsoleSum{};
        if (tubeR) *tubeR = TubePre{};
        if (tapeR) *tapeR = TapeMachine{};
        if (choir != nullptr) choir->reset();
        if (fet) { *fet = Fet76{}; gr.store (0); }
        if (console) *console = ConsoleSum{};
        if (tape) *tape = TapeMachine{};
        if (tube) *tube = TubePre{};
        if (amp != nullptr) amp->reset();
        if (board != nullptr) board->prepare (rate * factor, now.board);
        if (kaleido != nullptr) kaleido->prepare (rate);
    }
    void deinitialise() override {}
    void applyToBuffer (const te::PluginRenderContext& c) override
    {
        if (c.destBuffer == nullptr || c.destBuffer->getNumChannels() < 1) return;
        if (const juce::SpinLock::ScopedTryLockType sl (lock); sl.isLocked()) committed = wanted;
        now = committed;
        if (!c.isRendering && !edit.isRendering()) comparison->read(now);
        if (mixParam)
        {
            auto* values = fet ? now.fet.value : tube ? now.tube.value : console ? now.console.value : now.tape.value;
            if (automationMask.load() & 1) values[4] = mixParam->getCurrentValue();
            if (automationMask.load() & 2) values[0] = driveParam->getCurrentValue();
        }
        auto* left = c.destBuffer->getWritePointer (0, c.bufferStartSample);
        auto* right = c.destBuffer->getNumChannels() > 1 ? c.destBuffer->getWritePointer (1, c.bufferStartSample) : nullptr;
        if(spatial){spatial->render(left,right,c.bufferNumSamples,now.space);return;}
        if(dynamics){dynamics->render(left,right,c.bufferNumSamples,now.dyn);return;}
        if(advanced){advanced->render(left,right,c.bufferNumSamples,now.eq,c.isRendering||edit.isRendering());return;}
        if (choir != nullptr) choir->render (left, right, c.bufferNumSamples, rate, now.choir);
        auto drive = [this] (float* l, float* r, int count)
        {
            const double hz = rate * factor;
            if (board) board->render (now.board, hz, l, r, count);
            const bool mono = r && now.mode == 1;
            const bool dual = r && now.mode == 2;
            if (mono) for (int i=0; i<count; ++i) l[i] = .5f*(l[i]+r[i]);
            auto* stereo = mono || dual ? nullptr : r;
            auto process = [&] (auto& main, auto& other, const auto& state, auto... extra)
            {
                if (! main) return;
                main->render (l, stereo, count, hz, state, extra...);
                if (dual) other->render (r, nullptr, count, hz, state, extra...);
            };
            process (fet, fetR, now.fet);
            process (console, consoleR, now.console);
            process (tape, tapeR, now.tape);
            process (tube, tubeR, now.tube, factor > 1);
            if (fet) gr.store (float (dual ? std::max (fet->reduction, fetR->reduction) : fet->reduction));
            if (mono) std::copy_n (l, count, r);
            if (amp) amp->render (now.amp, hz, l, r, count);
        };
        if (filters) filters->run (left, right, c.bufferNumSamples, factor, drive);
        else drive (left, right, c.bufferNumSamples);
        if (kaleido != nullptr) kaleido->render (left, right, c.bufferNumSamples, now.kaleido);
    }

    std::atomic<int> automationMask {0};
private:
    te::AutomatableParameter *mixParam = nullptr, *driveParam = nullptr;
    std::unique_ptr<LiveChoir> choir;
    std::atomic<float> gr {0};
    std::unique_ptr<Fet76> fet, fetR;
    std::unique_ptr<ConsoleSum> console, consoleR;
    std::unique_ptr<TapeMachine> tape, tapeR;
    std::unique_ptr<TubePre> tube, tubeR;
    std::unique_ptr<GuitarAmp> amp;
    std::unique_ptr<Pedalboard> board;
    std::unique_ptr<Kaleido> kaleido;
    juce::String name { "Insert unit" };
    juce::SpinLock lock;
    Settings wanted, committed, now;
    int factor = 1, liveFactor = 1, renderFactor = 1;
    std::unique_ptr<FilteredDrive> filters;
    double rate = 44100;
};
