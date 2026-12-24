#include "SampleInstrument.h"

const char* SampleInstrument::xmlTypeName = "musicLabSamples";

SampleInstrument::SampleInstrument (te::PluginCreationInfo info) : Plugin (info) {}
SampleInstrument::~SampleInstrument()                                         { notifyListenersOfDeletion(); }
void SampleInstrument::initialise (const te::PluginInitialisationInfo&)       { const juce::SpinLock::ScopedLockType l (lock); for (auto& v : voices) v.sound = nullptr; }
void SampleInstrument::deinitialise()                                         { const juce::SpinLock::ScopedLockType l (lock); for (auto& v : voices) v.sound = nullptr; }

juce::ValueTree SampleInstrument::create()
{
    juce::ValueTree v (te::IDs::PLUGIN);
    v.setProperty (te::IDs::type, xmlTypeName, nullptr);
    return v;
}

juce::Result SampleInstrument::load (const juce::Array<SampleZone>& zones)
{
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    auto next = std::make_shared<Sounds>();
    std::map<juce::String, Sound> read;
    juce::int64 total = 0;

    for (auto& z : zones)
    {
        auto& s = read[z.file.getFullPathName()];

        if (s.audio == nullptr)
        {
            std::unique_ptr<juce::AudioFormatReader> reader (formats.createReaderFor (z.file));
            if (reader == nullptr || reader->lengthInSamples < 2)
                return juce::Result::fail ("The recording " + z.file.getFileName() + " can't be read.");

            total += reader->lengthInSamples * 2 * (juce::int64) sizeof (float);
            if (total > (juce::int64) 1024 * 1024 * 1024)
                return juce::Result::fail ("This sound needs more than 1 GB of memory, so it wasn't loaded.");

            s.rate = reader->sampleRate;
            s.audio = std::make_shared<juce::AudioBuffer<float>> (2, (int) reader->lengthInSamples);
            if (! reader->read (s.audio.get(), 0, (int) reader->lengthInSamples, 0, true, true))
                return juce::Result::fail ("The recording " + z.file.getFileName() + " can't be read.");
        }

        Sound copy = s;
        copy.zone = z;
        const juce::int64 length = s.audio->getNumSamples();
        auto& c = copy.zone;
        c.end = c.end > 0 ? juce::jmin (c.end, length) : length;
        c.start = juce::jlimit ((juce::int64) 0, c.end - 2, c.start);
        c.loopEnd = juce::jlimit (c.start, c.end, c.loopEnd);
        c.loopStart = juce::jlimit (c.start, c.loopEnd, c.loopStart);
        if (c.loopEnd - c.loopStart < 16) c.loops = false;
        next->push_back (std::move (copy));
    }

    {
        const juce::SpinLock::ScopedLockType l (lock);
        for (auto& v : voices) v.sound = nullptr;
        std::swap (sounds, next);
    }
    return juce::Result::ok();      // the old recordings are freed here, off the audio thread
}

void SampleInstrument::noteOn (int key, float velocity)
{
    const int v127 = juce::jlimit (1, 127, juce::roundToInt (velocity * 127.0f));

    for (auto& s : *sounds)
    {
        auto& z = s.zone;
        if (key < z.lowKey || key > z.highKey || v127 < z.lowVelocity || v127 > z.highVelocity) continue;

        if (z.chokeGroup > 0)
            for (auto& v : voices)
                if (v.sound != nullptr && v.sound->zone.chokeGroup == z.chokeGroup && v.key != key) v.stage = Voice::release;

        auto* chosen = &voices[0];
        for (auto& v : voices)
        {
            if (v.sound == nullptr) { chosen = &v; break; }
            if (v.age < chosen->age) chosen = &v;
        }

        auto& v = *chosen;
        v = {};
        v.sound = &s;
        v.key = key;
        v.age = ++clock;
        v.at = (double) z.start;
        const double playing = z.playedKey >= 0 ? z.playedKey : key;
        v.step = std::pow (2.0, (playing - z.rootKey + z.semitones) / 12.0) * s.rate / sampleRate;
        const double loud = z.gain * (1.0 - z.velocityAmount * (1.0 - velocity)), angle = (juce::jlimit (-1.0, 1.0, z.pan) + 1.0) * juce::MathConstants<double>::pi / 4;
        v.left = (float) (loud * std::cos (angle) * juce::MathConstants<double>::sqrt2);
        v.right = (float) (loud * std::sin (angle) * juce::MathConstants<double>::sqrt2);

        if (z.filter >= 0)
        {
            const double hz = juce::jlimit (20.0, sampleRate * 0.45, z.cutoff * std::pow (2.0, (playing - 60) / 12.0 * z.cutoffFollowsKey));
            v.g = (float) std::tan (juce::MathConstants<double>::pi * hz / sampleRate);
            v.k = (float) (1.0 / juce::jmap (juce::jlimit (0.0, 1.25, z.resonance), 0.0, 1.25, 0.707, 12.0));
        }
    }
}

void SampleInstrument::noteOff (int key)
{
    for (auto& v : voices)
        if (v.sound != nullptr && v.key == key && ! v.sound->zone.oneShot) v.stage = Voice::release;
}

void SampleInstrument::render (juce::AudioBuffer<float>& out, int start, int count)
{
    if (count <= 0) return;
    auto* l = out.getWritePointer (0, start);
    auto* r = out.getNumChannels() > 1 ? out.getWritePointer (1, start) : nullptr;

    for (auto& v : voices)
    {
        if (v.sound == nullptr) continue;
        auto& z = v.sound->zone;
        const float* in[] = { v.sound->audio->getReadPointer (0), v.sound->audio->getReadPointer (1) };
        const int last = v.sound->audio->getNumSamples() - 1;
        const float up = (float) (1.0 / juce::jmax (1.0, z.attack * sampleRate));
        const float fall = z.decay > 0 ? (float) std::exp (-5.0 / (z.decay * sampleRate)) : 0.0f, held_ = (float) z.sustain;
        const float away = (float) std::exp (-7.0 / juce::jmax (64.0, z.release * sampleRate));
        const double ending = juce::jmax (32.0, 0.003 * sampleRate) * v.step;       // a short fade where the recording stops

        for (int i = 0; i < count; ++i)
        {
            if (v.stage == Voice::attack)       { v.level += up; if (v.level >= 1.0f) { v.level = 1.0f; v.stage = Voice::decay; } }
            else if (v.stage == Voice::decay)   v.level = held_ + (v.level - held_) * fall;
            else if (v.stage == Voice::release) v.level *= away;

            const bool looping = z.loops;
            if (looping && v.at >= (double) z.loopEnd) v.at -= (double) (z.loopEnd - z.loopStart);
            if (v.at >= (double) z.end - 1 || (v.stage != Voice::attack && v.level < 1.0e-4f)) { v.sound = nullptr; break; }

            const int n = (int) v.at;
            const float f = (float) (v.at - n);
            const float edge = looping ? 1.0f : (float) juce::jmin (1.0, ((double) z.end - v.at) / ending);
            float s[2];

            for (int ch = 0; ch < 2; ++ch)      // four-point Hermite interpolation
            {
                const auto at = [&] (int k) { return in[ch][juce::jlimit (0, last, k)]; };
                const float a = at (n - 1), b = at (n), c = at (n + 1), d = at (n + 2);
                const float c1 = 0.5f * (c - a), c2 = a - 2.5f * b + 2.0f * c - 0.5f * d, c3 = 0.5f * (d - a) + 1.5f * (b - c);
                s[ch] = ((c3 * f + c2) * f + c1) * f + b;

                if (z.filter >= 0)
                {
                    const float h = (s[ch] - (v.g + v.k) * v.z1[ch] - v.z2[ch]) / (1.0f + v.g * (v.g + v.k));
                    const float band = v.g * h + v.z1[ch], low = v.g * band + v.z2[ch];
                    v.z1[ch] = v.g * h + band;
                    v.z2[ch] = v.g * band + low;
                    s[ch] = z.filter == 0 ? low : z.filter == 1 ? h : z.filter == 2 ? band : h + low;
                }
            }

            const float loud = v.level * edge;
            if (r != nullptr)   { l[i] += s[0] * v.left * loud; r[i] += s[1] * v.right * loud; }
            else                l[i] += 0.5f * (s[0] * v.left + s[1] * v.right) * loud;
            v.at += v.step;
        }
    }
}

void SampleInstrument::applyToBuffer (const te::PluginRenderContext& fc)
{
    if (fc.destBuffer == nullptr) return;
    te::clearChannels (*fc.destBuffer, 0, -1, fc.bufferStartSample, fc.bufferNumSamples);

    const juce::SpinLock::ScopedTryLockType l (lock);
    if (! l.isLocked()) return;

    int done = 0;
    if (fc.bufferForMidiMessages != nullptr)
    {
        if (fc.bufferForMidiMessages->isAllNotesOff)
        {
            pedal = false;
            held = {};
            for (auto& v : voices) v.stage = Voice::release;
        }

        for (auto& m : *fc.bufferForMidiMessages)
        {
            const int at = juce::jlimit (done, fc.bufferNumSamples, juce::roundToInt (m.getTimeStamp() * sampleRate));
            render (*fc.destBuffer, fc.bufferStartSample + done, at - done);
            done = at;

            if (m.isNoteOn())                   { held[(size_t) m.getNoteNumber()] = true; noteOn (m.getNoteNumber(), m.getFloatVelocity()); }
            else if (m.isNoteOff())             { held[(size_t) m.getNoteNumber()] = false; if (! pedal) noteOff (m.getNoteNumber()); }
            else if (m.isSustainPedalOn())      pedal = true;
            else if (m.isSustainPedalOff())     { pedal = false; for (int k = 0; k < 128; ++k) if (! held[(size_t) k]) noteOff (k); }
            else if (m.isAllNotesOff() || m.isAllSoundOff()) for (auto& v : voices) v.stage = Voice::release;
        }
    }
    render (*fc.destBuffer, fc.bufferStartSample + done, fc.bufferNumSamples - done);
}
