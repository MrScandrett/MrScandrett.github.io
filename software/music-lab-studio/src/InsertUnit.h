#pragma once
#include "Common.h"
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
    static constexpr const char* types[] { kaleidoType, choirType, boardType, ampType, tubeType, fetType, consoleType, tapeType };
    static constexpr int count = int (std::size (types));
    static bool plays (const juce::String& type)            { return std::any_of (std::begin (types), std::end (types), [&] (auto* t) { return type == t; }); }
    static juce::String nameOf (const juce::String& type)
    {
        return type == tapeType ? "Tape Machine" : type == consoleType ? "Console Sum" : type == fetType ? "1176 FET" : type == tubeType ? "6SN7 Tube Pre" : type == choirType ? "Live Choir" : type == ampType ? "Guitar Amp" : type == boardType ? "Pedalboard" : "Kaleido 8";
    }

    struct Settings
    {
        TubePre::Settings tube;
        Fet76::Settings fet;
        ConsoleSum::Settings console;
        TapeMachine::Settings tape;
        LiveChoir::Settings choir;
        Pedalboard::State board;
        GuitarAmp::State amp;
        Kaleido::Settings kaleido;
    };

    explicit InsertUnit (te::PluginCreationInfo info) : Plugin (info) {}
    ~InsertUnit() override                                  { notifyListenersOfDeletion(); }
    static const char* getPluginName()                      { return "Insert unit"; }
    static inline const char* xmlTypeName = "musicLabUnit";
    static juce::ValueTree create()                         { juce::ValueTree v (te::IDs::PLUGIN); v.setProperty (te::IDs::type, xmlTypeName, nullptr); return v; }

    /** Once, before it is put in a channel. */
    void become (const juce::String& type, int quality = 1, int live = 0)
    {
        name = nameOf (type);
        if (usesDrive (type))
        {
            renderFactor = FilteredDrive::valid (quality);
            factor = liveFactor = live ? FilteredDrive::valid (live) : renderFactor;
        }
        if (type == tapeType) tape = std::make_unique<TapeMachine>();
        else if (type == consoleType) console = std::make_unique<ConsoleSum>();
        else if (type == fetType) fet = std::make_unique<Fet76>();
        else if (type == tubeType) tube = std::make_unique<TubePre>();
        else if (type == choirType) choir = std::make_unique<LiveChoir>();
        else if (type == ampType) amp = std::make_unique<GuitarAmp>();
        else if (type == boardType) board = std::make_unique<Pedalboard>();
        else kaleido = std::make_unique<Kaleido>();
    }
    static bool usesDrive (const juce::String& type)
    {
        return type == tapeType || type == consoleType || type == tubeType || type == fetType || type == ampType || type == boardType;
    }
    int multiplier() const { return liveFactor; }
    int exportMultiplier() const { return renderFactor; }
    double getLatencySeconds() override { return FilteredDrive::latency (factor) / rate; }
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
        { const juce::SpinLock::ScopedLockType sl (lock); now = wanted; }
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
        if (const juce::SpinLock::ScopedTryLockType sl (lock); sl.isLocked()) now = wanted;
        auto* left = c.destBuffer->getWritePointer (0, c.bufferStartSample);
        auto* right = c.destBuffer->getNumChannels() > 1 ? c.destBuffer->getWritePointer (1, c.bufferStartSample) : nullptr;
        if (choir != nullptr) choir->render (left, right, c.bufferNumSamples, rate, now.choir);
        auto drive = [this] (float* l, float* r, int count)
        {
            const double hz = rate * factor;
            if (board) board->render (now.board, hz, l, r, count);
            if (fet) { fet->render (l, r, count, hz, now.fet); gr.store (float (fet->reduction)); }
            if (console) console->render (l,r,count,hz,now.console);
            if (tape) tape->render (l,r,count,hz,now.tape);
            if (tube) tube->render (l, r, count, hz, now.tube, factor > 1);
            if (amp) amp->render (now.amp, hz, l, r, count);
        };
        if (filters) filters->run (left, right, c.bufferNumSamples, factor, drive);
        else drive (left, right, c.bufferNumSamples);
        if (kaleido != nullptr) kaleido->render (left, right, c.bufferNumSamples, now.kaleido);
    }

private:
    std::unique_ptr<LiveChoir> choir;
    std::atomic<float> gr {0};
    std::unique_ptr<Fet76> fet;
    std::unique_ptr<ConsoleSum> console;
    std::unique_ptr<TapeMachine> tape;
    std::unique_ptr<TubePre> tube;
    std::unique_ptr<GuitarAmp> amp;
    std::unique_ptr<Pedalboard> board;
    std::unique_ptr<Kaleido> kaleido;
    juce::String name { "Insert unit" };
    juce::SpinLock lock;
    Settings wanted, now;
    int factor = 1, liveFactor = 1, renderFactor = 1;
    std::unique_ptr<FilteredDrive> filters;
    double rate = 44100;
};
