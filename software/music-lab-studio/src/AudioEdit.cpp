#include "MidiCurves.h"
#include "Session.h"

using juce::String;
using juce::Result;
using juce::File;
using juce::var;

namespace
{
void put (const var& obj, const char* key, const var& value) { obj.getDynamicObject()->setProperty (key, value); }
double number (const var& obj, const char* key) { return SongFile::number (obj, key, 0); }

std::unique_ptr<juce::AudioFormatWriter> writer (const File& file, double rate, unsigned channels, int bits = 24)
{
    auto stream = file.createOutputStream();
    if (! stream || ! stream->openedOk()) return {};
    juce::WavAudioFormat wav;
    std::unique_ptr<juce::AudioFormatWriter> out (wav.createWriterFor (stream.get(), rate, channels, bits, {}, 0));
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

int Session::fadeClips (int row, const juce::StringArray& ids, double in, double out)
{
    juce::Array<var> hit;
    for (auto& id : ids) if (const auto c = clip (row, id); c["type"] == "audio") hit.add (c);
    if (isRecording() || hit.isEmpty() || (in < 0 && out < 0)) return 0;
    checkpoint();
    for (auto& c : hit)
    {
        const double max = number (c, "duration") / 2;
        if (in >= 0)  put (c, "fadeIn", juce::jmin (max, in));
        if (out >= 0) put (c, "fadeOut", juce::jmin (max, out));
    }
    clipsChanged (row);
    return hit.size();
}

int Session::fadeTo (int row, const juce::StringArray& ids, double beat, bool in)
{
    juce::Array<var> hit;
    for (auto& id : ids)
        if (const auto c = clip (row, id); c["type"] == "audio" && beat > number (c, "start") && beat < number (c, "start") + clipLength (c)) hit.add (c);
    if (isRecording() || hit.isEmpty()) return 0;
    checkpoint();
    for (auto& c : hit)
    {
        const double from = (beat - number (c, "start")) * song.secondsPerBeat(), length = number (c, "duration");
        put (c, in ? "fadeIn" : "fadeOut", juce::jmin (length / 2, in ? from : length - from));
    }
    clipsChanged (row);
    return hit.size();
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

namespace
{
/** One clip on its way into a joined recording. Positions are samples at the new file's rate. */
struct Piece
{
    var clip;
    std::shared_ptr<juce::AudioFormatReader> reader;
    juce::AudioBuffer<float> converted;     // only when the clip's file has another sample rate
    juce::int64 at = 0, first = 0, length = 0;
    double gain = 1, in = 0, out = 0;
    juce::int64 end() const { return at + length; }

    void convert (double rate)
    {
        const double ratio = reader->sampleRate / rate;
        if (std::abs (ratio - 1) < 1.e-9) return;
        // The filter needs sound from before and after the cut, and answers a little late.
        juce::Interpolators::WindowedSinc sinc;
        const auto from = std::llround (SongFile::number (clip, "offset", 0) * reader->sampleRate);
        // Start where that lateness comes out nearest to whole samples, so the sound stays in time.
        const auto skipFor = [&] (int l) { return (l + sinc.getBaseLatency()) / ratio; };
        const auto miss = [&] (int l) { return std::abs (skipFor (l) - std::round (skipFor (l))); };
        int lead = 256;
        for (int l = 257; l < 512; ++l) if (miss (l) < miss (lead) - 1.e-6) lead = l;
        const int skip = juce::roundToInt (skipFor (lead)), wanted = skip + (int) length;
        juce::AudioBuffer<float> source ((int) reader->numChannels, (int) std::ceil (wanted * ratio) + lead), all (source.getNumChannels(), wanted);
        source.clear();
        reader->read (&source, 0, source.getNumSamples(), from - lead, true, true);
        converted.setSize (source.getNumChannels(), (int) length);
        for (int ch = 0; ch < source.getNumChannels(); ++ch)
        {
            sinc.reset();
            sinc.process (ratio, source.getReadPointer (ch), all.getWritePointer (ch), wanted);
            converted.copyFrom (ch, 0, all, ch, skip, (int) length);
        }
    }

    void addTo (juce::AudioBuffer<float>& mix, juce::int64 start) const
    {
        const auto a = std::max (start, at), b = std::min (start + mix.getNumSamples(), end());
        if (b <= a) return;
        const int count = (int) (b - a), channels = (int) reader->numChannels;
        juce::AudioBuffer<float> part (channels, count);
        if (converted.getNumSamples() > 0) for (int ch = 0; ch < channels; ++ch) part.copyFrom (ch, 0, converted, ch, (int) (a - at), count);
        else reader->read (&part, 0, count, first + a - at, true, true);
        for (int ch = 0; ch < mix.getNumChannels(); ++ch)
        {
            const auto* from = part.getReadPointer (std::min (ch, channels - 1));
            auto* to = mix.getWritePointer (ch, (int) (a - start));
            for (int i = 0; i < count; ++i)
            {
                const double p = (double) (a - at + i);
                double level = gain;
                if (p < in) level *= p / in;
                if (length - p < out) level *= (length - p) / out;
                to[i] += (float) (from[i] * level);
            }
        }
    }
};
}

Result Session::joinClips (int row, const juce::StringArray& ids, String* joined)
{
    if (isRecording() || ! juce::isPositiveAndBelow (row, tracks.size())) return Result::fail ("Stop recording first.");
    std::vector<var> list;
    if (auto* all = tracks[row]->json["clips"].getArray())
        for (auto& c : *all) if (ids.contains (c["id"].toString())) list.push_back (c);
    if (list.size() < 2) return Result::fail ("Choose two or more clips on one track.");
    std::stable_sort (list.begin(), list.end(), [] (auto& a, auto& b) { return number (a, "start") < number (b, "start"); });

    const bool audio = list.front()["type"] == "audio";
    const double spb = song.secondsPerBeat(), from = number (list.front(), "start");
    double to = from;
    for (auto& c : list)
    {
        if ((bool) c["muted"]) return Result::fail ("Unmute the muted clip, or leave it out. Joining would lose it.");
        if ((c["type"] == "audio") != audio || (! audio && ! c["notes"].isArray())) return Result::fail ("Join audio clips with audio clips, and note clips with note clips.");
        to = std::max (to, number (c, "start") + clipLength (c));
    }

    auto whole = list.front().clone();
    put (whole, "id", SongFile::newId());

    if (audio)
    {
        juce::AudioFormatManager formats;
        formats.registerBasicFormats();
        std::vector<Piece> pieces;
        double rate = 0;
        unsigned channels = 1;
        for (auto& c : list)
        {
            Piece p;
            p.clip = c;
            p.reader.reset (formats.createReaderFor (song.audioFile (c["bufferId"].toString())));
            if (! p.reader || p.reader->numChannels > 2 || p.reader->sampleRate <= 0) return Result::fail ("The original mono or stereo audio is unavailable for " + c["name"].toString() + ".");
            rate = std::max (rate, p.reader->sampleRate);
            channels = std::max (channels, (unsigned) p.reader->numChannels);
            pieces.push_back (std::move (p));
        }
        juce::int64 total = 0;
        for (auto& p : pieces)
        {
            p.at = std::llround ((number (p.clip, "start") - from) * spb * rate);
            p.first = std::llround (number (p.clip, "offset") * rate);
            p.length = std::llround (number (p.clip, "duration") * rate);
            p.gain = SongFile::number (p.clip, "gain", 1);
            p.in = number (p.clip, "fadeIn") * rate;
            p.out = number (p.clip, "fadeOut") * rate;
            total = std::max (total, p.end());
        }
        // Playback softens every cut by 6 ms. The seams keep that, except where a split is only being put back together.
        const double soft = 0.006 * rate;
        std::vector<bool> healedIn (pieces.size()), healedOut (pieces.size());
        for (size_t i = 0; i < pieces.size(); ++i)
            for (size_t k = 0; k < pieces.size(); ++k)
            {
                auto &a = pieces[i], &b = pieces[k];
                if (i == k || healedOut[i] || healedIn[k] || a.clip["bufferId"] != b.clip["bufferId"] || a.gain != b.gain || a.out > 0 || b.in > 0
                    || std::abs (a.end() - b.at) > 1 || std::abs (a.first + a.length - b.first) > 1) continue;
                const auto end = b.end();
                b.at = a.end();
                b.first = a.first + a.length;
                b.length = end - b.at;
                healedOut[i] = healedIn[k] = true;
            }
        for (size_t i = 0; i < pieces.size(); ++i)
        {
            auto& p = pieces[i];
            if (p.at > 0 && ! healedIn[i]) p.in = std::max (p.in, soft);
            if (p.end() < total && ! healedOut[i]) p.out = std::max (p.out, soft);
            p.convert (rate);
        }

        const auto dest = song.recordingsFolder().getChildFile ("join-" + SongFile::newId() + ".wav");
        auto out = writer (dest, rate, channels, 32);       // floating point, so clips that overlap can't clip
        bool ok = out != nullptr;
        juce::AudioBuffer<float> mix ((int) channels, 65536);
        for (juce::int64 at = 0; ok && at < total; at += mix.getNumSamples())
        {
            mix.clear();
            for (auto& p : pieces) p.addTo (mix, at);
            ok = out->writeFromAudioSampleBuffer (mix, 0, (int) std::min<juce::int64> (mix.getNumSamples(), total - at));
        }
        ok = ok && out->flush();
        out.reset();
        if (! ok || total <= 0) { dest.deleteFile(); return Result::fail ("The joined audio couldn't be written. The clips are unchanged."); }

        checkpoint();
        put (whole, "bufferId", song.addRecording (dest, whole["name"].toString(), rate));
        put (whole, "offset", 0.0);
        put (whole, "duration", total / rate);
        put (whole, "gain", 1.0);
        put (whole, "fadeIn", 0.0);
        put (whole, "fadeOut", 0.0);
    }
    else
    {
        juce::Array<var> notes;
        var score;
        for (auto& c : list)
        {
            const double by = number (c, "start") - from, length = clipLength (c);
            for (auto& n : *c["notes"].getArray())
            {
                const double at = number (n, "start");
                if (at < 0 || at >= length) continue;           // hidden past the clip's edge, and silent there
                auto copy = n.clone();
                put (copy, "start", at + by);
                if (SongFile::number (n, "duration", 0.25) > length - at) put (copy, "duration", length - at);
                notes.add (copy);
            }
            if (! c["score"].isObject()) continue;
            const auto page = c["score"].clone();
            for (auto* kind : { "dynamics", "hairpins", "slurs" })
                if (auto* marks = page[kind].getArray())
                    for (auto& m : *marks)
                        for (auto* place : { "at", "from", "to" }) if (m.hasProperty (place)) put (m, place, number (m, place) + by);
            if (! score.isObject()) { score = page; continue; }
            for (auto* kind : { "dynamics", "hairpins", "slurs" })
                if (auto* marks = page[kind].getArray())
                {
                    if (! score[kind].isArray()) put (score, kind, juce::Array<var>());
                    score[kind].getArray()->addArray (*marks);
                }
        }
        std::stable_sort (notes.begin(), notes.end(), [] (auto& a, auto& b) { return number (a, "start") < number (b, "start"); });
        checkpoint();
        put (whole, "notes", notes);
        put (whole, "length", to - from);
        if (score.isObject()) put (whole, "score", score);
    }

    auto& clips = *tracks[row]->json["clips"].getArray();
    for (int i = clips.size(); --i >= 0;) if (ids.contains (clips[i]["id"].toString())) clips.remove (i);
    clips.add (whole);
    if (joined != nullptr) *joined = whole["id"].toString();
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
        midiCurves::Bank bank;
        for (int i = 0; i < data.getNumTracks(); ++i)
            for (auto* e : *data.getTrack (i))
            {
                const auto& m = e->message;
                const int cc = m.isPitchWheel() ? -1 : m.isChannelPressure() ? -2 : m.isController() ? m.getControllerNumber() : -3;
                for (int k = 0; k < midiCurves::count; ++k) if (midiCurves::kinds[k].cc == cc)
                {
                    const double at = m.getTimeStamp() / data.getTimeFormat();
                    bank[k].shape = midiCurves::hold;
                    bank[k].points[at] = cc == -1 ? m.getPitchWheelValue() : cc == -2 ? m.getChannelPressureValue() : m.getControllerValue();
                    end = std::max (at, end);
                }
            }
        put (c, "studioControllers", midiCurves::write (bank));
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
