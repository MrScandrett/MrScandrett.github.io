#include "MidiCurves.h"
#include "Session.h"
#include "MixMeter.h"
using juce::var;
using juce::String;
using juce::Result;
using juce::File;

juce::Array<Session::Lane> Session::lanes (int row) const
{
    juce::Array<Lane> list;
    list.add (Lane { {}, "volume", "Volume" });
    list.add (Lane { {}, "pan", "Pan" });
    for (auto d : devices (row))
        if (d.plugin && ! d.standIn && (d.unit.isEmpty() || InsertUnit::stackable (d.unit)))
            for (auto* p : d.plugin->getAutomatableParameters())
                if (p->paramID.isNotEmpty()) list.add (Lane {d.id, p->paramID, d.name + (d.unit.isEmpty() || d.id.contains ("@") ? String() : " [" + (d.id.contains ("@") ? d.id.fromFirstOccurrenceOf ("@",false,false).substring (0,4) : String ("1")) + "]") + " / " + p->getParameterName()});
    return list;
}

var Session::lanePoints (int row, const Lane& lane) const
{
    const auto& t = tracks[row]->json;
    if (lane.device.isEmpty()) return t["automation"][juce::Identifier(lane.key)];
    if (auto* list=t["studioLanes"].getArray())
        for (auto& l:*list) if (l["device"]==lane.device && l["key"]==lane.key) return l["points"];
    return {};
}

void Session::writeLane (int row, const Lane& lane, var points)
{
    if (isRecording() || ! juce::isPositiveAndBelow(row,tracks.size()) || !points.isArray()) return;
    finishPass();
    checkpoint();
    storeLane(row,lane,points);
    applyMix(*tracks[row]);
    edit->restartPlayback();
    changed();
}

void Session::storeLane (int row,const Lane& lane,var points)
{
    auto& t=tracks[row]->json;
    if (lane.device.isEmpty())
    {
        if (!t["automation"].isObject()) t.getDynamicObject()->setProperty("automation",var(new juce::DynamicObject()));
        t["automation"].getDynamicObject()->setProperty(juce::Identifier(lane.key),points.clone());
    }
    else
    {
        juce::Array<var> list;
        if(auto* old=t["studioLanes"].getArray())
            for(auto l:*old) if(l["device"]!=lane.device || l["key"]!=lane.key) list.add(l);
        if(points.size()){
            var l(new juce::DynamicObject());
            l.getDynamicObject()->setProperty("device",lane.device);
            l.getDynamicObject()->setProperty("key",lane.key);
            l.getDynamicObject()->setProperty("points",points.clone());
            list.add(l);
        }
        t.getDynamicObject()->setProperty("studioLanes",list);
    }
    syncLanes(row);
    dirty=true;
    ++laneRevision;
}

void Session::syncLanes (int row)
{
    if (!juce::isPositiveAndBelow(row,tracks.size())) return;
    auto& t=*tracks[row];
    auto apply=[&](te::AutomatableParameter& parameter, const Lane& lane)
    {
        if (pass.active() && armed(row,lane)) return;
        const auto points=lanePoints(row,lane);
        auto& curve=parameter.getCurve();
        if(curve.getNumPoints()) curve.clear();
        if (!points.isArray() || !points.size()) return;
        const bool volume=lane.device.isEmpty() && lane.key=="volume";
        double previous=-1, value=0;
        auto add=[&](double b,double v){
            const auto x=volume?te::decibelsToVolumeFaderPosition(juce::Decibels::gainToDecibels((float)v)):
                lane.device.isEmpty()?(float)v:parameter.valueRange.convertFrom0to1((float)v);
            curve.addPoint(tracktion::TimePosition::fromSeconds(b*song.secondsPerBeat()),x,0);
        };
        for (auto& point:*points.getArray())
        {
            double beat=SongFile::number(point,"b",-1);
            if(beat<0 || beat<=previous)continue;
            double v=juce::jlimit(lane.device.isEmpty()&&!volume?-1.:0.,volume?1.2:1.,SongFile::number(point,"v",0));
            if(previous<0 && beat>0) add(0,v);
            // The engine interpolates fader position. Subdivide gain ramps to follow the web's linear amplitudes.
            if(volume && previous>=0){
                int steps=(int)std::ceil(std::abs(v-value)*32);
                for(int k=1;k<steps;k++)add(previous+(beat-previous)*k/steps,value+(v-value)*k/steps);
            }
            add(beat,v);previous=beat;value=v;
        }
        if(previous>=0) add(previous+1,value);
    };
    if(auto* f=t.track->getVolumePlugin()){
        apply(*f->volParam,{{},"volume",{}});
        apply(*f->panParam,{{},"pan",{}});
    }
    for(auto d:devices(row))if(d.plugin && !d.standIn && (d.unit.isEmpty() || InsertUnit::stackable(d.unit)))
    {
        for(auto* p:d.plugin->getAutomatableParameters())
            if(p->hasAutomationPoints() || t.json["studioLanes"].size())apply(*p,{d.id,p->paramID,{}});
        if (auto* insert = dynamic_cast<InsertUnit*> (d.plugin))
            insert->automationMask.store ((lanePoints(row,{d.id,"wet",{}}).size() ? 1 : 0) |
                                          (lanePoints(row,{d.id,"drive",{}}).size() ? 2 : 0));
    }
}

Session::Loudness Session::loudness(const File& file)
{
    juce::AudioFormatManager formats;formats.registerBasicFormats();
    std::unique_ptr<juce::AudioFormatReader> reader(formats.createReaderFor(file));
    if(!reader)return {};
    MixMeter meter(reader->sampleRate);
    juce::AudioBuffer<float> samples(2,8192);
    for(juce::int64 at=0;at<reader->lengthInSamples;at+=8192){
        int count=(int)std::min<juce::int64>(8192,reader->lengthInSamples-at);
        if(!reader->read(&samples,0,count,at,true,true))return {};
        for(int i=0;i<count;i++)meter.push(samples.getSample(0,i),reader->numChannels>1?samples.getSample(1,i):0);
    }
    return {true,meter.integrated(),meter.peakDb(),reader->lengthInSamples/reader->sampleRate,reader->sampleRate,meter.truePeakDb()};
}

String Session::measureMix(const File& file)
{
    const auto m=loudness(file);
    if(!m.read)return "WAV saved. Meter could not read file.";
    return (std::isfinite(m.lufs)?String(m.lufs,1)+" LUFS integrated":"Below gate or under 400 ms")
        +"  •  "+(std::isfinite(m.peak)?String(m.peak,1)+" dBFS sample peak":String("Silent"))
        +(std::isfinite(m.truePeak)?"  •  "+String(m.truePeak,2)+" dBTP":String())
        +(m.truePeak>=-0.01?"  •  Check for clipping":"");
}

Result Session::exportMidi(const File& dest)
{
    constexpr int ppq=960;
    juce::MidiFile midi; midi.setTicksPerQuarterNote(ppq);
    juce::MidiMessageSequence map;
    map.addEvent(juce::MidiMessage::tempoMetaEvent((int)std::round(song.secondsPerBeat()*1.e6)));
    map.addEvent(juce::MidiMessage::timeSignatureMetaEvent(beatsInBar(),beatUnit()));
    midi.addTrack(map);
    int count=0;
    for(auto* t:tracks){
        if(!t->isInstrument())continue;
        const int channel=t->json["instrument"]=="drums"?10:1+count%15+(count%15>=9?1:0);
        juce::MidiMessageSequence part;
        const auto name=t->json["name"].toString();
        part.addEvent(juce::MidiMessage::textMetaEvent(3,name));
        if(auto* clips=t->json["clips"].getArray())for(auto& c:*clips){
            if((bool)c["muted"])continue;
            midiCurves::render (c, clipLength (c), [&] (double beat, int cc, int v)
            {
                const auto msg = cc == -1 ? juce::MidiMessage::pitchWheel (channel, v)
                    : cc == -2 ? juce::MidiMessage::channelPressureChange (channel, v)
                               : juce::MidiMessage::controllerEvent (channel, cc, v);
                part.addEvent (msg, std::round ((SongFile::number (c, "start", 0) + beat) * ppq));
            });
            if(auto* notes=c["notes"].getArray()) for(auto& n:*notes){
                const double begin=SongFile::number(n,"start",0),duration=std::min(clipLength(c)-begin,SongFile::number(n,"duration",0));
                const int pitch=(int)n["pitch"];
                const float velocity=juce::jlimit(0.f,1.f,(float)SongFile::number(n,"velocity",0.8));
                if(duration<=0 || velocity<=0 || pitch<0 || pitch>127)continue;
                const double tick=std::round((SongFile::number(c,"start",0)+begin)*ppq);
                part.addEvent(juce::MidiMessage::noteOn(channel,pitch,velocity),tick);
                part.addEvent(juce::MidiMessage::noteOff(channel,pitch),tick+std::max(1.,std::round(duration*ppq)));
            }
        }
        if(part.getNumEvents()>1){midi.addTrack(part);++count;}
    }
    if(!count)return Result::fail("No MIDI notes to export.");
    juce::TemporaryFile temp(dest);
    {
        juce::FileOutputStream stream(temp.getFile());
        if(!stream.openedOk() || !midi.writeTo(stream,1))return Result::fail("MIDI write failed.");
        stream.flush();if(stream.getStatus().failed())return stream.getStatus();
    }
    return temp.overwriteTargetFileWithTemporary()?Result::ok():Result::fail("Could not save MIDI.");
}

Result Session::exportStems(const File& folder)
{
    if(isRecording() || tracks.isEmpty())return Result::fail("Stop recording and choose a song with tracks.");
    if(folder.exists())return Result::fail("Choose a new stems folder.");
    if(auto r=folder.createDirectory();r.failed())return r;
    for(int root=0;root<tracks.size();++root){
        if(output(root)>=0)continue;
        juce::Array<te::Track*> members;
        for(int i=0;i<tracks.size();++i){
            int current=i;
            for(int n=0;n<tracks.size() && current>=0;++n,current=output(current))
                if(current==root){members.add(tracks[i]->track.get());break;}
        }
        const auto name=File::createLegalFileName(tracks[root]->json["name"].toString()).substring(0,80);
        const auto file=folder.getChildFile(String(root+1).paddedLeft('0',2)+" - "+name+".wav");
        if(auto r=render(file,members,false);r.failed())return Result::fail(file.getFileName()+": "+r.getErrorMessage());
    }
    return Result::ok();
}

int Session::armedRow() const
{
    return pass.mode==AutomationPass::read ? -1 : trackWithId(armedTrack);
}

bool Session::armed (int row,const Lane& lane) const
{
    return row>=0 && row==armedRow() && lane.device==armedLane.device && lane.key==armedLane.key;
}

te::AutomatableParameter::Ptr Session::laneParameter (int row,const Lane& lane) const
{
    if (!juce::isPositiveAndBelow(row,tracks.size())) return {};
    if (lane.device.isEmpty())
    {
        if (auto* f=tracks[row]->track->getVolumePlugin())
        {
            if (lane.key=="pan") return f->panParam;
            if (lane.key=="volume") return f->volParam;
        }
    }
    else for (const auto& d:devices(row))
        if (d.id==lane.device && d.plugin) return d.plugin->getAutomatableParameterByID(lane.key);
    return {};
}

double Session::laneValue (int row,const Lane& lane,double beat) const
{
    if (pass.active() && armed(row,lane)) return pass.value;
    const auto points=lanePoints(row,lane);
    if (points.size()) return AutomationPass::at(points,beat,0);
    if (lane.device.isEmpty()) return SongFile::number(tracks[row]->json,lane.key.toRawUTF8(),lane.key=="pan"?0.:.8);
    if (auto param=laneParameter(row,lane)) return param->getCurrentNormalisedValue();
    return 0;
}

void Session::armLane (int row,const Lane& lane,AutomationPass::Mode mode)
{
    finishPass();
    if (mode==AutomationPass::read || isRecording() || !laneParameter(row,lane)) return;
    armedTrack=tracks[row]->json["id"].toString();
    armedLane=lane;
    pass.mode=mode;
    if (isPlaying()) followPass(position()/song.secondsPerBeat());
}

void Session::ride (double beat,double value)
{
    const int row=armedRow();
    if (row<0 || isRecording() || !std::isfinite(value)) return;
    if (pass.active() && beat<pass.last-.01) { finishPass(); return; }
    auto param=laneParameter(row,armedLane);
    if (!param) { finishPass(); return; }
    if (!pass.active())
    {
        initial=laneValue(row,armedLane,beat);
        checkpoint();
        // Suspend only this lane while the hand is driving it.
        param->getCurve().clear();
    }
    const bool external=armedLane.device.isNotEmpty();
    const bool pan=!external && armedLane.key=="pan";
    pass.sample(std::max(beat,pass.last),juce::jlimit(pan?-1.:0.,external||pan?1.:1.2,value));
    if (external) param->setNormalisedParameter(float(pass.value),juce::sendNotificationSync);
    else if (auto* f=tracks[row]->track->getVolumePlugin())
    {
        if (pan) f->setPan(float(pass.value));
        else f->setVolumeDb(juce::Decibels::gainToDecibels(float(pass.value)));
    }
    dirty=true;
}

void Session::followPass (double beat)
{
    if (pass.mode==AutomationPass::read) return;
    const int row=armedRow();
    if (row<0 || isRecording() || (pass.active() && beat<pass.last-.01)) { finishPass(); return; }
    if (pass.active()) pass.sample(std::max(pass.last,beat),pass.value);
    else if (pass.mode==AutomationPass::write) ride(beat,laneValue(row,armedLane,beat));
}

void Session::releaseLane (int row,const Lane& lane)
{
    if (armed(row,lane) && pass.mode==AutomationPass::touch) finishPass(false);
}

void Session::finishPass (bool disarm)
{
    const int row=armedRow();
    if (pass.active() && row>=0)
    {
        auto points=pass.merge(lanePoints(row,armedLane),initial,.08/song.secondsPerBeat());
        pass.take.clear();
        pass.last=0;
        if (points.size()<=2000) storeLane(row,armedLane,points);
        else
        {
            syncLanes(row);
            if (onProblem) onProblem("Lane exceeds 2,000 points. Original automation kept.");
        }
    }
    if (disarm) { pass={}; armedTrack.clear(); }
}

// Work from the floating-point render. Verify the quantized output before
// replacing it, since changing gain can shift reconstructed peaks slightly.
Result Session::limitWav (const File& file, int ceiling)
{
    juce::WavAudioFormat wav;
    std::unique_ptr<juce::AudioFormatReader> input (wav.createReaderFor (new juce::FileInputStream (file), true));
    const auto failure = Result::fail ("Could not verify the limited WAV. The destination was left unchanged.");
    if (!input || !input->usesFloatingPointData || input->numChannels != 2) return failure;
    PeakEnvelope envelope (input->sampleRate, ceiling);
    juce::AudioBuffer<float> block (2, 8192);
    auto scan = [&] (juce::AudioFormatWriter* output, double trim)
    {
        for (juce::int64 pos = 0; pos < input->lengthInSamples; pos += 8192)
        {
            const int count = (int) std::min<juce::int64> (8192, input->lengthInSamples - pos);
            if (!input->read (&block, 0, count, pos, true, true)) return false;
            auto* l = block.getWritePointer (0);
            auto* r = block.getWritePointer (1);
            for (int i = 0; i < count; ++i)
            {
                if (!std::isfinite (l[i]) || !std::isfinite (r[i])) return false;
                if (!output) envelope.push (l[i], r[i]);
                else
                {
                    const auto gain = trim * envelope.at ((size_t) pos + i);
                    l[i] = float (l[i] * gain);
                    r[i] = float (r[i] * gain);
                }
            }
            if (output && !output->writeFromAudioSampleBuffer (block, 0, count)) return false;
        }
        return true;
    };
    if (!scan (nullptr, 1)) return failure;
    envelope.prepare();
    double trim = 1;
    for (int pass = 0; pass < 2; ++pass)
    {
        juce::TemporaryFile limited (file);
        auto stream = limited.getFile().createOutputStream();
        if (!stream || !stream->openedOk()) return failure;
        std::unique_ptr<juce::AudioFormatWriter> out (wav.createWriterFor (stream.get(), input->sampleRate, 2, 24, {}, 0));
        if (!out) return failure;
        stream.release();
        if (!scan (out.get(), trim) || !out->flush()) return failure;
        out.reset();
        const auto check = loudness (limited.getFile());
        if (!check.read || check.seconds != input->lengthInSamples / input->sampleRate
            || limited.getFile().getSize() < input->lengthInSamples * 6) return failure;
        if (check.truePeak <= ceiling)
        {
            input.reset();
            return limited.overwriteTargetFileWithTemporary() ? Result::ok() : failure;
        }
        trim = std::pow (10., (ceiling - check.truePeak - .002) / 20);
    }
    return failure;
}
