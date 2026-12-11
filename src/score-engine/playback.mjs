import { root, EPS, playList, floorIndex, writtenBeat, perfBeat } from "./model.mjs";

// ── Playback ──────────────────────────────────────────────────────────────
var audio = { ctx: null, out: null };
function context() {
  var kit = root.AudioKit;
  if (!audio.ctx) {
    // 'playback' = bigger hardware buffers: a score is not latency-critical, and iPad Safari glitches at the default.
    if (kit) audio.ctx = kit.context({ latencyHint: 'playback' });
    else { var AC = root.AudioContext || root.webkitAudioContext; audio.ctx = new AC(); }
    // Gentle bus compression: a 20 ms attack shapes loudness without riding inside the
    // waveform of low notes (a 3 ms attack distorts sustained tutti chords into sourness).
    var comp = audio.ctx.createDynamicsCompressor();
    [['threshold', -18], ['knee', 12], ['ratio', 4], ['attack', 0.02], ['release', 0.25]].forEach(function (s) {
      if (comp[s[0]]) comp[s[0]].value = s[1];
    });
    audio.out = audio.ctx.createGain();
    audio.out.gain.value = 0.9;
    audio.out.connect(comp);
    if (audio.ctx.createDelay) [.023, .047, .079].forEach(function (delayTime, i) {
      var delay = audio.ctx.createDelay(.1), tone = audio.ctx.createBiquadFilter(), level = audio.ctx.createGain();
      delay.delayTime.value = delayTime; tone.type = 'lowpass'; tone.frequency.value = 4300 - i * 800;
      level.gain.value = [.07, .045, .025][i];
      audio.out.connect(delay); delay.connect(tone); tone.connect(level); level.connect(comp);
    });
    comp.connect(kit ? kit.output() : audio.ctx.destination);
    if (kit) kit.onStop(function () { players.forEach(function (p) { if (p.playing || p.loading) p.halt(); }); });
  }
  if (kit) kit.resume();
  else if (audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

const players = new Set();
var AUDIO_LOOKAHEAD = 0.25;
// Engraving and fullscreen layout can block main-thread scheduling.
var REDRAW_LOOKAHEAD = 0.65;

function noteEnds(notes) {
  var end = 0;
  return notes.map(function (n) {
    end = Math.max(end, n.start + n.dur * (n.fermata ? 1.8 : 1));
    return end;
  });
}

// Mix headroom for ensembles: correlated doublings add almost linearly, so a 13-staff tutti
// summed at full level hits the bus about 17 dB above a quiet passage. Scale every staff by the
// score's peak polyphony (8 simultaneous notes play at full level) before compression.
function mixHeadroom(notes) {
  var edges = [];
  notes.forEach(function (n) { if (!n.grace) { edges.push([n.start, 1]); edges.push([n.start + n.dur, -1]); } });
  edges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  var now = 0, peak = 0;
  edges.forEach(function (e) { now += e[1]; peak = Math.max(peak, now); });
  return peak > 8 ? Math.sqrt(8 / peak) : 1;
}

function Player(fig, model) {
  this.fig = fig; this.model = model;
  this.notes = playList(model);
  this.headroom = mixHeadroom(this.notes);
  this.ends = noteEnds(this.notes);
  this.maxVoices = 128;
  var sc = model.score;
  this.baseQpm = model.baseQpm;
  this.rate = 1; this.activeRate = 1; this.pos = 0; this.playing = false; this.voices = new Set();
  this.mutes = model.staves.map(function () { return false; });
  this.instrument = sc.instrument || 'piano';
  this.loadToken = 0; this.soundToken = 0; this.loading = false; this.samples = true; this.destroyed = false;
  this.loop = false;
  this.range = null;   // { from, to } in performance beats while a loop range is set
}
Player.prototype.span = function () {
  return this.loop && this.range ? this.range : { from: 0, to: this.model.perfTotal };
};
Player.prototype.qpm = function () { return this.baseQpm * this.rate; };
Player.prototype.play = function (restartTime) {
  if (this.playing || this.destroyed) return;
  var self = this;
  players.forEach(function (p) { if (p !== self && (p.playing || p.loading)) p.halt(); });
  if (root.AudioKit && root.AudioKit.notifyPlay) root.AudioKit.notifyPlay({ source: 'score-engine' });
  var c = context();
  var span = this.span();
  if (this.pos >= span.to - EPS || this.pos < span.from - EPS) this.pos = span.from;
  this.playing = true;
  this.t0 = restartTime === undefined ? c.currentTime + 0.08 : restartTime;
  this.b0 = this.pos;
  this.activeRate = this.rate;
  this.previousTempo = null;
  this.scheduledUntil = c.currentTime;
  if (!this.staffOutputs) {
    this.staffOutputs = this.mutes.map(function (muted) {
      var gain = c.createGain();
      gain.gain.value = muted ? 0 : self.headroom;
      gain.connect(audio.out);
      return gain;
    });
  }
  // Include notes already sustaining at a seek/pause position. Prefix maximum
  // note ends let a late seek skip all earlier, fully completed polyphony.
  this.next = floorIndex(this.ends, this.pos + EPS) + 1;
  this.lastUiTime = null;
  this.timer = setInterval(function () { self.schedule(); }, 25);
  this.schedule();
  this.frame();
  this.ui.update();
};
Player.prototype.requestPlay = async function () {
  if (this.destroyed || this.loading || this.playing) return;
  var self = this, token = ++this.loadToken, c = context();
  this.soundToken++;
  if (this.soundSelection) Object.assign(this, this.soundSelection);
  players.forEach(function (p) { if (p !== self && (p.playing || p.loading)) p.halt(); });
  if (root.AudioKit && root.AudioKit.notifyPlay) root.AudioKit.notifyPlay({ source: 'score-engine' });
  // Resume synchronously with the gesture, then load only the roots used by this score.
  this.loading = true; this.ui.update();
  var report = await this.prepareSound(c, this.instrument, this.instOverride, this.samples);
  if (this.destroyed || token !== this.loadToken) return;
  this.loading = false;
  if (this.ui.soundStatus) this.ui.soundStatus(report);
  this.play();
};
Player.prototype.sampleInstrument = function (staffIndex) {
  var staff = this.model.staves[staffIndex], instrument = staff.instrument || this.instrument;
  if (this.model.staves.length < 3 || /solo/i.test(staff.label)) return instrument;
  var label = staff.label || '';
  if (instrument === 'viola' || /viola/i.test(label)) return 'viola-section';
  if (instrument === 'cello' || /cello|continuo bass/i.test(label)) return 'cello-section';
  if (instrument === 'violin' || instrument === 'strings') return 'violin-section';
  return instrument;
};

Player.prototype.prepareSound = async function (c, instrument, override, samples) {
  if (!samples || !root.MusicSynth.prepare) return { loaded: 0, failed: 0 };
  var grouped = new Map(), model = this.model;
  var transpose = Number(model.score.playbackTranspose) || 0;
  this.notes.forEach(function (n) {
    var sound = override ? instrument : (model.staves[n.staff].instrument ? this.sampleInstrument(n.staff) : instrument);
    if (!grouped.has(sound)) grouped.set(sound, new Set());
    grouped.get(sound).add(n.midi + transpose);
  }, this);
  return root.MusicSynth.prepare(c, Array.from(grouped, function (pair) {
    return { instrument: pair[0], pitches: Array.from(pair[1]) };
  }));
};
Player.prototype.setSound = async function (instrument, override, samples) {
  var token = ++this.soundToken;
  var selection = { instrument: instrument, instOverride: override, samples: samples };
  this.soundSelection = selection;
  var loading = this.loading;
  if (loading) this.halt();
  // Keep the current sound until the replacement is ready. Already queued
  // attacks and sounding notes keep their instruments and finish normally.
  var report = this.playing && samples ? await this.prepareSound(audio.ctx, instrument, override, samples) : null;
  if (this.destroyed || token !== this.soundToken) return;
  Object.assign(this, selection);
  if (loading) this.requestPlay();
  else if (report && this.playing && this.ui.soundStatus) this.ui.soundStatus(report);
};
Player.prototype.setMuted = function (staff, muted) {
  this.mutes[staff] = muted;
  if (!this.staffOutputs) return;
  var now = audio.ctx.currentTime, gain = this.staffOutputs[staff].gain;
  gain.setTargetAtTime(muted ? 0 : this.headroom, now, 0.008);
};
Player.prototype.beatAt = function (time) {
  var previous = this.previousTempo;
  if (previous && time < this.t0) return previous.beat + (time - previous.time) * previous.qpm / 60;
  return Math.max(this.pos, this.b0 + (time - this.t0) * this.baseQpm * this.activeRate / 60);
};
Player.prototype.timeOf = function (beat) { return this.t0 + (beat - this.b0) * 60 / (this.baseQpm * this.activeRate); };
Player.prototype.schedule = function (lookahead) {
  var c = audio.ctx, now = c.currentTime, horizon = now + (lookahead || AUDIO_LOOKAHEAD), self = this, span = this.span();
  // Change tempo at the first unqueued instant. Already sounding attacks
  // keep their envelopes, and sustaining notes take their new release time.
  if (this.rate !== this.activeRate) {
    if (now < this.t0 && (!this.previousTempo || this.t0 >= this.scheduledUntil - EPS)) {
      this.activeRate = this.rate;
    } else if (now >= this.t0) {
      var boundary = Math.max(now, this.scheduledUntil);
      if (boundary < this.timeOf(span.to)) {
        var beat = this.beatAt(boundary);
        this.previousTempo = { time: this.t0, beat: this.b0, qpm: this.baseQpm * this.activeRate };
        this.t0 = boundary; this.b0 = beat; this.activeRate = this.rate;
      } else {
        var beatNow = this.beatAt(now);
        this.previousTempo = { time: this.t0, beat: this.b0, qpm: this.baseQpm * this.activeRate };
        this.t0 = now; this.b0 = beatNow; this.activeRate = this.rate;
      }
    }
  }
  while (this.next < this.notes.length && this.timeOf(this.notes[this.next].start) < horizon && this.notes[this.next].start < span.to - EPS) {
    var n = this.notes[this.next++];
    var end = n.start + n.dur * (n.fermata ? 1.8 : 1);
    if (n.fermata) {
      for (var j = this.next; j < this.notes.length; j++) {
        var nx = this.notes[j];
        if (nx.start >= end - EPS) break;
        if (!nx.grace && nx.staff === n.staff && nx.start >= n.start + n.dur - EPS) {
          end = Math.max(n.start + n.dur, nx.start - 0.02);
          break;
        }
      }
    }
    var attack = this.timeOf(Math.max(this.pos, n.start));
    // If a redraw outlasts even the extended buffer, resume the rhythm
    // without bunching the missed attacks together.
    if (attack < now - 0.04 || this.timeOf(Math.min(end, span.to)) <= now || end <= this.pos + EPS) continue;
    var st = this.model.staves[n.staff];
    var inst = this.instOverride ? this.instrument : (st.instrument || this.instrument);
    var t = Math.max(c.currentTime, attack);
    // Bound the Web Audio graph, including release tails. Steal the earliest
    // ending voice only at extreme density; ordinary scores keep every part.
    if (this.voices.size >= this.maxVoices) {
      var oldest = null;
      this.voices.forEach(function (voice) { if (!oldest || voice.endBeat < oldest.endBeat) oldest = voice; });
      oldest.kill(c.currentTime); this.voices.delete(oldest);
    }
    var v = root.MusicSynth.startVoice(c, this.staffOutputs[n.staff], inst, n.midi + (Number(this.model.score.playbackTranspose) || 0), n.vel, t, function (voice) { self.voices.delete(voice); }, { samples: this.samples, scoreExpression: true, sampleInstrument: this.instOverride ? this.instrument : this.sampleInstrument(n.staff) });
    v.startBeat = n.start;
    v.endBeat = end;
    this.voices.add(v);
  }
  this.voices.forEach(function (voice) {
    if (voice.releaseQueued) return;
    var end = Math.min(span.to, voice.endBeat);
    var release = Math.max(voice.t + 0.01, self.timeOf(end), c.currentTime);
    if (release >= horizon) return;
    voice.releaseQueued = true;
    voice.release(release);
  });
  this.scheduledUntil = Math.max(this.scheduledUntil, horizon);
  if (this.timeOf(span.to) < c.currentTime) {
    if (this.loop) {
      this.pos = span.from;
      this.playing = false;
      clearInterval(this.timer);
      cancelAnimationFrame(this.raf);
      this.stopVoices(true);
      this.play(c.currentTime);
    } else this.stop();
  }
};
Player.prototype.stopVoices = function (hard) {
  var now = audio.ctx ? audio.ctx.currentTime : 0;
  this.voices.forEach(function (v) { if (hard) v.kill(now); else v.release(now); });
  if (hard) this.voices.clear();
};
Player.prototype.pause = function () {
  if (!this.playing) return;
  this.pos = Math.min(this.model.perfTotal, this.beatAt(audio.ctx.currentTime));
  this.halt();
};
Player.prototype.halt = function () {
  this.loadToken++; this.loading = false;
  this.playing = false;
  clearInterval(this.timer);
  cancelAnimationFrame(this.raf);
  this.stopVoices(true);
  this.ui.light(-1);
  this.ui.update();
};
Player.prototype.stop = function () { this.pos = this.span().from; this.halt(); this.ui.cursor(writtenBeat(this.model, this.pos)); };
// Seek to a printed beat. With repeats, the first time that bar is played (or the next time after `after`).
Player.prototype.seek = function (written, after) {
  var was = this.playing;
  if (was) this.halt();
  this.pos = perfBeat(this.model, written, after);
  this.ui.cursor(written);
  if (was) this.play();
};
Player.prototype.frame = function () {
  var self = this;
  if (!this.playing) return;
  var now = audio.ctx.currentTime;
  // Visual updates at 30 fps remain fluid while leaving slower tablets enough
  // main-thread time for controls, scrolling and the audio scheduler.
  if (!this.lastUiTime || now - this.lastUiTime >= 1 / 30) {
    var beat = writtenBeat(this.model, this.beatAt(now));
    this.ui.light(beat);
    this.ui.cursor(beat);
    this.lastUiTime = now;
  }
  this.raf = requestAnimationFrame(function () { self.frame(); });
};

// "Complete piece · 34 bars · about 1:50" or "Excerpt · bars 1–8 of the whole song".

export { audio, noteEnds, context, players, REDRAW_LOOKAHEAD, Player };
