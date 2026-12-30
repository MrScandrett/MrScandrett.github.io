#include "Session.h"

using juce::String;
using juce::Result;
using juce::File;
using juce::var;

namespace
{
void put (const var& obj, const char* key, const var& value) { obj.getDynamicObject()->setProperty (key, value); }
double number (const var& obj, const char* key) { return SongFile::number (obj, key, 0); }

std::unique_ptr<juce::AudioFormatWriter> writer (const File& file, double rate, unsigned channels)
{
    auto stream = file.createOutputStream();
    if (! stream || ! stream->openedOk()) return {};
    juce::WavAudioFormat wav;
    std::unique_ptr<juce::AudioFormatWriter> out (wav.createWriterFor (stream.get(), rate, channels, 24, {}, 0));
    if (out) stream.release();
    return out;
}
}

void Session::marker (double beat, const String& title)
{
    if (isRecording() || beat < 0) return;
    checkpoint();
    juce::Array<var> list;
    if (auto* old = song.project["markers"].getArray())
        for (auto m : *old) if (std::abs (number (m, "b") - beat) > 1.e-6) list.add (m);
    if (title.trim().isNotEmpty())
    {
        var m (new juce::DynamicObject());
        put (m, "b", beat);
        put (m, "name", title.trim().substring (0, 24));
        list.add (m);
    }
    std::sort (list.begin(), list.end(), [] (auto& a, auto& b) { return number (a, "b") < number (b, "b"); });
    put (song.project, "markers", list);
    dirty = true;
    changed();
}

void Session::batch (int row, const juce::StringArray& ids, Batch action, double by)
{
    if (isRecording() || ! juce::isPositiveAndBelow (row, tracks.size())) return;
    auto* clips = tracks[row]->json["clips"].getArray();
    if (! clips) return;
    double start = 1.e12, end = 0;
    for (auto& c : *clips) if (ids.contains (c["id"].toString()))
    {
        start = std::min (start, number (c, "start"));
        end = std::max (end, number (c, "start") + clipLength (c));
    }
    if (end <= start) return;
    checkpoint();
    for (int i = clips->size(); --i >= 0;)
    {
        auto c = (*clips)[i];
        if (! ids.contains (c["id"].toString())) continue;
        if (action == Batch::erase) clips->remove (i);
        else if (action == Batch::duplicate)
        {
            auto copy = c.clone();
            put (copy, "id", SongFile::newId());
            put (copy, "start", number (c, "start") + end - start);
            clips->add (copy);
        }
        else if (action == Batch::move) put (c, "start", number (c, "start") + std::max (-start, by));
        else put (c, "muted", action == Batch::mute);
    }
    clipsChanged (row);
}

void Session::clipLevel (int row, String id, double gain, double in, double out)
{
    auto c = clip (row, id);
    if (isRecording() || c["type"] != "audio") return;
    checkpoint();
    const double max = number (c, "duration") / 2;
    put (c, "gain", juce::jlimit (0.0, 4.0, gain));
    put (c, "fadeIn", juce::jlimit (0.0, max, in));
    put (c, "fadeOut", juce::jlimit (0.0, max, out));
    clipsChanged (row);
}

Result Session::crossfade (int row, String id)
{
    const auto left = clip (row, id);
    if (isRecording() || left["type"] != "audio" || (bool) left["muted"]) return Result::fail ("Choose an unmuted audio clip.");
    auto& clips = *tracks[row]->json["clips"].getArray();
    const double spb = song.secondsPerBeat(), a = number (left, "start");
    var right;
    for (auto c : clips)
        if (c["type"] == "audio" && ! (bool) c["muted"] && number (c, "start") > a
            && (! right.isObject() || number (c, "start") < number (right, "start"))) right = c;
    if (! right.isObject()) return Result::fail ("Choose the first of two clips on this track.");
    for (const auto& c : { left, right })
        if (! song.audioFile (c["bufferId"].toString()).existsAsFile()) return Result::fail ("Restore both source files before crossfading.");
    const double b = number (right, "start"), len = number (left, "duration"), limit = std::min (len, number (right, "duration")) / 2;
    const double overlap = len - (b - a) * spb;
    if (overlap < -1.e-6 || overlap > limit + 1.e-6) return Result::fail ("Make the clips touch or overlap by at most half the shorter clip.");
    const double tail = std::max (0.0, (clipLimits (row, id).getEnd() - a) * spb - len);
    const double room = std::min (number (right, "offset"), b * spb);
    const double extra = overlap > 1.e-6 ? 0 : std::min ({ 0.05, limit, tail + room });
    const double fade = std::min (limit, overlap + extra);
    if (fade < 0.012) return Result::fail ("Overlap the clips by at least 12 ms or leave more trimmed audio at the cut.");
    const double before = std::min (room, std::max (extra / 2, extra - tail)), after = extra - before;
    for (auto c : clips)
        if (c != left && c != right && ! (bool) c["muted"] && number (c, "start") < a + (len + after) / spb - 1.e-6
            && number (c, "start") + clipLength (c) > b - before / spb + 1.e-6)
            return Result::fail ("Move or mute the third clip at this edit first.");
    checkpoint();
    put (left, "duration", len + after);
    put (right, "start", b - before / spb);
    put (right, "offset", number (right, "offset") - before);
    put (right, "duration", number (right, "duration") + before);
    put (left, "fadeOut", fade);
    put (right, "fadeIn", fade);
    clipsChanged (row);
    return Result::ok();
}

Result Session::importMedia (const File& file, double beat)
{
    if (! file.hasFileExtension ("mid;midi;wav;wave;flac;mp3;aif;aiff")) return Result::fail ("Unsupported file type.");
    if (isRecording() || ! file.existsAsFile()) return Result::fail ("Stop recording and choose a local file.");
    const auto name = file.getFileNameWithoutExtension();
    const bool midi = file.hasFileExtension ("mid;midi");
    var c (new juce::DynamicObject());
    put (c, "name", name);
    put (c, "id", SongFile::newId());
    put (c, "start", std::max (0.0, beat));
    put (c, "type", midi ? "midi" : "audio");
    if (midi)
    {
        juce::MidiFile data;
        juce::FileInputStream input (file);
        if (! data.readFrom (input, true) || data.getTimeFormat() <= 0) return Result::fail ("Choose a beat-based MIDI file.");
        juce::Array<var> notes;
        double end = 0;
        for (int i = 0; i < data.getNumTracks(); ++i)
            for (auto* e : *data.getTrack (i))
                if (e->message.isNoteOn() && e->noteOffObject)
                {
                    const auto start = e->message.getTimeStamp() / data.getTimeFormat();
                    const auto stop = e->noteOffObject->message.getTimeStamp() / data.getTimeFormat();
                    if (stop <= start) continue;
                    var note (new juce::DynamicObject());
                    put (note, "start", start);
                    put (note, "duration", stop - start);
                    put (note, "pitch", e->message.getNoteNumber());
                    put (note, "velocity", e->message.getFloatVelocity());
                    notes.add (note);
                    end = std::max (end, stop);
                }
        if (notes.isEmpty()) return Result::fail ("No complete MIDI notes found.");
        put (c, "notes", notes);
        put (c, "length", std::ceil (end / barLength()) * barLength());
    }
    else
    {
        juce::AudioFormatManager formats;
        formats.registerBasicFormats();
        std::unique_ptr<juce::AudioFormatReader> reader (formats.createReaderFor (file));
        if (! reader || reader->sampleRate <= 0 || reader->lengthInSamples <= 0 || reader->numChannels > 2)
            return Result::fail ("Choose a readable mono or stereo audio file.");
        const auto dest = song.recordingsFolder().getChildFile ("import-" + SongFile::newId() + ".wav");
        auto out = writer (dest, reader->sampleRate, reader->numChannels);
        if (! out || ! out->writeFromAudioReader (*reader, 0, reader->lengthInSamples) || ! out->flush())
        {
            out.reset(); dest.deleteFile();
            return Result::fail ("Could not copy audio into the song.");
        }
        out.reset();
        put (c, "bufferId", song.addRecording (dest, name, reader->sampleRate));
        put (c, "duration", reader->lengthInSamples / reader->sampleRate);
        put (c, "gain", 1.0);
        put (c, "offset", 0.0);
    }
    checkpoint (true);
    auto json = song.addTrack (midi, name);
    json["clips"].getArray()->add (c);
    addTrack (json);
    dirty = true;
    changed();
    return Result::ok();
}

namespace
{
// WSOLA. Read only a small search window per hop and use the same splice for both channels.
struct StretchJob final : juce::ThreadWithProgressWindow
{
    juce::AudioFormatReader& input;
    juce::AudioFormatWriter& output;
    juce::int64 first, length, target;
    bool ok = false;
    StretchJob (juce::AudioFormatReader& r, juce::AudioFormatWriter& w, juce::int64 offset, juce::int64 samples, juce::int64 total)
        : ThreadWithProgressWindow ("Stretching audio", true, true, 10000), input (r), output (w), first (offset), length (samples), target (total) {}

    void run() override
    {
        const int channels = (int) input.numChannels;
        const int hop = std::max (32, (int) std::round (input.sampleRate * 0.020)), radius = hop / 2;
        juce::AudioBuffer<float> window (channels, 2 * (hop + radius)), tail (channels, hop), block (channels, hop);
        tail.clear();
        for (juce::int64 at = 0; at < target; at += hop)
        {
            if (threadShouldExit()) return;
            const auto ideal = (juce::int64) std::llround ((double) at * length / target);
            const auto from = std::max<juce::int64> (0, ideal - radius);
            const int count = (int) std::min<juce::int64> (length - from, window.getNumSamples());
            window.clear();
            if (! input.read (&window, 0, count, first + from, true, true)) return;
            const int use = (int) std::min<juce::int64> (hop, target - at);
            const int last = std::max (0, count - use);
            int best = std::min (last, (int) (ideal - from));
            if (at > 0)
            {
                int ref = channels == 2 && tail.getMagnitude (1, 0, hop) > tail.getMagnitude (0, 0, hop) ? 1 : 0;
                const auto* a = tail.getReadPointer (ref);
                const auto* b = window.getReadPointer (ref);
                auto score = [&] (int offset)
                {
                    double dot = 0, power = 1.e-12;
                    for (int n = 0; n < use; n += 4) { dot += a[n] * b[n + offset]; power += b[n + offset] * b[n + offset]; }
                    return dot / std::sqrt (power);
                };
                double top = score (best);
                auto test = [&] (int pos) { if (const double value = score (pos); value > top) { best = pos; top = value; } };
                for (int pos = 0; pos <= std::min (last, 2 * radius); pos += 6) test (pos);
                const int coarse = best;
                for (int pos = std::max (0, coarse - 5); pos <= std::min (last, coarse + 5); ++pos) test (pos);
            }
            for (int ch = 0; ch < channels; ++ch)
            {
                auto* dst = block.getWritePointer (ch);
                auto* prev = tail.getWritePointer (ch);
                const auto* src = window.getReadPointer (ch, best);
                for (int n = 0; n < use; ++n)
                {
                    const float weight = at == 0 ? 1.0f : (float) n / hop;
                    dst[n] = prev[n] + weight * (src[n] - prev[n]);
                }
                if (at + hop < target) tail.copyFrom (ch, 0, window, ch, best + hop, hop);
            }
            if (! output.writeFromAudioSampleBuffer (block, 0, use)) return;
            setProgress ((double) (at + use) / target);
        }
        ok = output.flush();
    }
};
}

Result Session::stretchAudio (int row, String id, double ratio)
{
    auto c = clip (row, id);
    if (isRecording() || c["type"] != "audio" || ! (ratio >= 0.5 && ratio <= 2)) return Result::fail ("Choose an audio clip and a length from 50% to 200%.");
    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> reader (formats.createReaderFor (song.audioFile (c["bufferId"].toString())));
    if (! reader || reader->numChannels > 2 || reader->sampleRate <= 0) return Result::fail ("The original mono or stereo audio is unavailable.");
    const double rate = reader->sampleRate;
    const juce::int64 first = std::llround (number (c, "offset") * rate);
    const auto length = std::min<juce::int64> (reader->lengthInSamples - first, std::llround (number (c, "duration") * rate));
    if (first < 0 || length < 0.08 * rate) return Result::fail ("Choose at least 80 ms of recorded audio.");
    const juce::int64 target = std::llround (length * ratio);
    const auto dest = song.recordingsFolder().getChildFile ("stretch-" + SongFile::newId() + ".wav");
    auto out = writer (dest, rate, reader->numChannels);
    if (! out) return Result::fail ("Cannot write stretched audio.");
    StretchJob job (*reader, *out, first, length, target);
    const bool finished = job.runThread();
    out.reset();
    if (! finished || ! job.ok || clip (row, id) != c)
    {
        dest.deleteFile();
        return Result::fail ("Stretch cancelled or could not be written. Original kept.");
    }
    checkpoint();
    put (c, "bufferId", song.addRecording (dest, c["name"].toString(), rate));
    put (c, "offset", 0.0);
    put (c, "duration", target / rate);
    for (auto* key : { "fadeIn", "fadeOut" }) put (c, key, number (c, key) * ratio);
    clipsChanged (row);
    return Result::ok();
}
