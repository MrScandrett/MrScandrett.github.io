import { root, EPS, playList, clockOf, floorIndex, writtenBeat, perfBeat, passBeat } from "./model.mjs";
import { planMix, DOUBLED_VELOCITY } from "./mix.mjs";

// ── Playback ──────────────────────────────────────────────────────────────
var audio = { ctx: null, out: null };

// A short, dark concert-hall tail made once per context: decorrelated noise per ear with a
// 1.4 s decay that loses its highs as it fades (air absorption), after a 14 ms pre-delay.
function hallImpulse(c) {
  var rate = c.sampleRate, length = Math.floor(rate * 1.4), pre = Math.floor(rate * 0.014);
  var ir = c.createBuffer(2, length, rate), seed = 7;
  for (var ch = 0; ch < 2; ch++) {
    var data = ir.getChannelData(ch), smooth = 0;
    for (var i = pre; i < length; i++) {
      var t = (i - pre) / rate;
      seed = (seed * 16807) % 2147483647;
      var noise = seed / 1073741823.5 - 1;
      var damp = 0.55 + 0.42 * Math.min(1, t / 1.1);      // one-pole low-pass closing over time
      smooth = smooth * damp + noise * (1 - damp);
      data[i] = smooth * Math.exp(-6.9 * t / 1.4) * (1.6 + 2 * damp);
    }
  }
  return ir;
}

// Master bus: staff strips → glue compressor → make-up → peak limiter → speakers, with one
// shared hall send. The glue is gentle (2.5:1 from -20 dB, 30 ms attack) so a tutti is held
// together without pumping the quiet parts down every time the brass enter; the limiter only
// catches peaks.
function context() {
  var kit = root.AudioKit;
  if (!audio.ctx) {
    // 'playback' = bigger hardware buffers: a score is not latency-critical, and iPad Safari glitches at the default.
    if (kit) audio.ctx = kit.context({ latencyHint: 'playback' });
    else { var AC = root.AudioContext || root.webkitAudioContext; audio.ctx = new AC(); }
    var c = audio.ctx;
    function settings(node, list) { list.forEach(function (s) { if (node[s[0]]) node[s[0]].value = s[1]; }); return node; }
    var glue = settings(c.createDynamicsCompressor(), [['threshold', -20], ['knee', 10], ['ratio', 2.5], ['attack', 0.03], ['release', 0.3]]);
    var makeup = c.createGain();
    makeup.gain.value = 1.12;
    // Web Audio's compressor has no look-ahead, so the limiter sits a little lower than a
    // mastering limiter would: a fast attack still overshoots by a dB or two.
    var limiter = settings(c.createDynamicsCompressor(), [['threshold', -5], ['knee', 0], ['ratio', 20], ['attack', 0.001], ['release', 0.1]]);
    audio.out = c.createGain();
    audio.out.gain.value = 0.9;
    audio.out.connect(glue);
    glue.connect(makeup); makeup.connect(limiter);
    if (c.createConvolver && c.createBiquadFilter) {
      // The hall send skips the low end, so reverb never thickens the basses into mud.
      var send = c.createBiquadFilter(), hall = c.createConvolver(), wet = c.createGain();
      send.type = 'highpass'; send.frequency.value = 220; send.Q.value = 0.6;
      hall.normalize = true; hall.buffer = hallImpulse(c);
      wet.gain.value = 0.16;
      audio.out.connect(send); send.connect(hall); hall.connect(wet); wet.connect(glue);
    } else if (c.createDelay) [.023, .047, .079].forEach(function (delayTime, i) {
      var delay = c.createDelay(.1), tone = c.createBiquadFilter(), level = c.createGain();
      delay.delayTime.value = delayTime; tone.type = 'lowpass'; tone.frequency.value = 4300 - i * 800;
      level.gain.value = [.07, .045, .025][i];
      audio.out.connect(delay); delay.connect(tone); tone.connect(level); level.connect(glue);
    });
    limiter.connect(kit ? kit.output() : c.destination);
    if (kit) kit.onStop(function () { players.forEach(function (p) { if (p.playing || p.loading) p.halt(); }); });
  }
  if (kit) kit.resume();
  else if (audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

// Equal-power panning puts a centred part at -3 dB in each ear (√2 back), and folding a stereo
// recording to mono, (L + R) / 2, loses another 3 dB of its mostly uncorrelated sides (√2 more).
function placementGain(plan, c) {
  if (plan.pan == null || !c || !c.createStereoPanner) return 1;
  return plan.stereo ? 2 : Math.SQRT2;
}

// One staff's channel strip: level (mute, headroom, balance) → high-pass → EQ → pan.
// A placed strip folds its part to mono first: StereoPanner only re-balances a stereo
// recording (the section strings and timpani are stereo), so they would neither move nor
// match the mono instruments' level. placementGain() keeps every part as loud as before.
function buildStrip(c, plan, level, out) {
  var input = c.createGain(), last = input, nodes = [input];
  var placed = plan.pan != null && !!c.createStereoPanner;
  if (placed) { input.channelCount = 1; input.channelCountMode = 'explicit'; input.channelInterpretation = 'speakers'; }
  input.gain.value = level;
  if (c.createBiquadFilter) {
    if (plan.highpass) {
      var hp = c.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = plan.highpass; hp.Q.value = 0.707;
      last.connect(hp); last = hp; nodes.push(hp);
    }
    plan.eq.forEach(function (band) {
      var f = c.createBiquadFilter();
      f.type = band.type; f.frequency.value = band.freq; f.Q.value = band.q; f.gain.value = band.gain;
      last.connect(f); last = f; nodes.push(f);
    });
  }
  if (placed) {
    var pan = c.createStereoPanner();
    pan.pan.value = plan.pan;
    last.connect(pan); last = pan; nodes.push(pan);
  }
  last.connect(out);
  return { input: input, output: last, nodes: nodes };
}

const players = new Set();
var AUDIO_LOOKAHEAD = 0.25;
// Engraving and fullscreen layout can block main-thread scheduling.
var REDRAW_LOOKAHEAD = 0.65;
// After the last note is let go, its release rings this long before playback counts as finished.
var RING_OUT = 0.6;

function noteEnds(notes) {
  var end = 0;
  return notes.map(function (n) {
    end = Math.max(end, n.start + n.dur);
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
  this.clock = this.nextClock = clockOf(model);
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
// Grace notes that lean on `beat` sound before it, so starting or looping there must fetch them.
// `shift` moves them from the top of a loop to just before its seam.
Player.prototype.leadIn = function (beat, shift) {
  return this.notes.filter(function (n) { return n.grace && Math.abs(n.main - beat) < EPS; }).map(function (n) {
    var start = n.main + shift - n.lead;
    return { note: n, start: start, end: start + n.dur };
  }).sort(function (a, b) { return a.start - b.start; });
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
  this.b0 = this.pos;
  this.activeRate = this.rate;
  this.leads = this.leadIn(this.pos, 0);
  this.seam = null;
  this.t0 = (restartTime === undefined ? c.currentTime + 0.08 : restartTime) +
    (this.leads.length ? (this.clock.secondsAt(this.pos) - this.clock.secondsAt(this.leads[0].start)) / this.rate : 0);
  // Earlier stretches of the clock (before a speed change or a loop seam) that may still be heard.
  this.history = [];
  this.scheduledUntil = c.currentTime;
  if (!this.staffOutputs) {
    var mix = this.mixPlan();
    this.strips = mix.strips.map(function (plan, i) {
      return buildStrip(c, plan, self.mutes[i] ? 0 : self.stripLevel(i), audio.out);
    });
    this.staffOutputs = this.strips.map(function (strip) { return strip.input; });
    this.staffTaps = this.strips.map(function (strip) { return strip.output; });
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
// Seating, balance and EQ come from the score's own instruments, whatever sound is chosen.
Player.prototype.mixPlan = function () {
  if (!this.mix) {
    var self = this;
    this.mix = planMix(this.model, this.notes, function (i) { return self.model.staves[i].instrument ? self.sampleInstrument(i) : self.instrument; });
  }
  return this.mix;
};
Player.prototype.stripLevel = function (staff) {
  var plan = this.mixPlan().strips[staff];
  return this.headroom * plan.gain * placementGain(plan, audio.ctx);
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
  gain.setTargetAtTime(muted ? 0 : this.stripLevel(staff), now, 0.008);
};
Player.prototype.beatAt = function (time) {
  if (time < this.t0 && this.history.length) {
    for (var i = this.history.length - 1; i >= 0; i--) {
      var past = this.history[i];
      if (time >= past.time || i === 0) return Math.min(past.end, Math.max(past.from, past.clock.beatAt(past.clock.secondsAt(past.beat) + (time - past.time) * past.rate)));
    }
  }
  return Math.min(this.model.perfTotal, Math.max(this.pos, this.clock.beatAt(this.clock.secondsAt(this.b0) + (time - this.t0) * this.activeRate)));
};
// The beat reaching the listener now. Sound leaves the speakers after the context clock says so
// (a few ms wired, 200 ms or more over Bluetooth); the cursor and lit notes follow the sound.
Player.prototype.heardBeat = function () {
  var c = audio.ctx, delay = Number(c.outputLatency) || Number(c.baseLatency) || 0;
  return this.beatAt(c.currentTime - Math.min(0.6, Math.max(0, delay)));
};
// Beats a minute over the whole piece: the piano roll's scale, so a slow introduction doesn't set it for a fast movement.
// Rubato on or off. While playing, the change waits for the first beat not yet queued, like a change of speed.
Player.prototype.setRubato = function (on) {
  this.nextClock = clockOf(this.model, !on);
  if (!this.playing) this.clock = this.nextClock;
};
Player.prototype.averageQpm = function () { return this.model.perfTotal * 60 / this.clock.total * this.rate; };
Player.prototype.timeOf = function (beat) { return this.t0 + (this.clock.secondsAt(beat) - this.clock.secondsAt(this.b0)) / this.activeRate; };
// Start a new stretch of the clock: `beat` falls at `time`, at the current speed setting.
Player.prototype.turnClock = function (time, beat, end) {
  this.history.push({ time: this.t0, beat: this.b0, rate: this.activeRate, clock: this.clock, from: this.pos, end: end });
  while (this.history.length > 1 && this.history[1].time < audio.ctx.currentTime - 1) this.history.shift();
  this.t0 = time; this.b0 = beat; this.activeRate = this.rate; this.clock = this.nextClock;
};
Player.prototype.strike = function (n, start, end, limit) {
  var c = audio.ctx, self = this, attack = this.timeOf(start);
  // If a redraw outlasts even the extended buffer, resume the rhythm
  // without bunching the missed attacks together.
  if (attack < c.currentTime - 0.04 || this.timeOf(Math.min(end, limit)) <= c.currentTime) return;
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
  // The second copy of an exact doubling plays softer (unless the first staff is muted).
  var vel = n.dupOf != null && !this.mutes[n.dupOf] ? n.vel * DOUBLED_VELOCITY : n.vel;
  var v = root.MusicSynth.startVoice(c, this.staffOutputs[n.staff], inst, n.midi + (Number(this.model.score.playbackTranspose) || 0), vel, t, function (voice) { self.voices.delete(voice); }, { samples: this.samples, scoreExpression: true, sampleInstrument: this.instOverride ? this.instrument : this.sampleInstrument(n.staff) });
  v.startBeat = start;
  v.endBeat = end;
  this.voices.add(v);
};
Player.prototype.queueReleases = function (horizon, limit) {
  var self = this, now = audio.ctx.currentTime;
  this.voices.forEach(function (voice) {
    if (voice.releaseQueued) return;
    var release = Math.max(voice.t + 0.01, self.timeOf(Math.min(limit, voice.endBeat)), now);
    if (release >= horizon) return;
    voice.releaseQueued = true;
    voice.release(release);
  });
};
Player.prototype.schedule = function (lookahead) {
  var now = audio.ctx.currentTime, span = this.span(), self = this;
  var horizon = now + (lookahead || AUDIO_LOOKAHEAD);
  // Change tempo at the first unqueued instant. Already sounding attacks
  // keep their envelopes, and sustaining notes take their new release time.
  if (this.rate !== this.activeRate || this.clock !== this.nextClock) {
    if (now < this.t0 && (!this.history.length || this.t0 >= this.scheduledUntil - EPS)) {
      this.activeRate = this.rate; this.clock = this.nextClock;
    } else if (now >= this.t0) {
      var boundary = Math.max(now, this.scheduledUntil);
      if (boundary >= this.timeOf(span.to)) boundary = now;
      var beat = this.clock.beatAt(this.clock.secondsAt(this.b0) + (boundary - this.t0) * this.activeRate);
      this.turnClock(boundary, beat, beat);
    }
  }
  // Each pass of this loop queues up to the horizon or the loop's seam, whichever is first.
  for (;;) {
    var limit = span.to;
    while (this.leads.length && this.timeOf(this.leads[0].start) < horizon) {
      var lead = this.leads.shift();
      this.strike(lead.note, lead.start, lead.end, limit);
    }
    while (this.next < this.notes.length && this.timeOf(this.notes[this.next].start) < horizon && this.notes[this.next].start < span.to - EPS) {
      var n = this.notes[this.next++];
      // Graces of the opening beat came with the lead-in; those of the beat after a loop stay out of it.
      if (n.grace && (n.main <= this.pos + EPS || n.main >= span.to - EPS)) continue;
      var end = n.start + n.dur;
      // The pedal belongs to the piano: another instrument choice plays the written lengths.
      if (n.ring && !(this.instOverride && this.instrument !== 'piano')) end = n.ring;
      if (n.start + n.dur > this.pos + EPS) this.strike(n, Math.max(this.pos, n.start), end, limit);
    }
    if (this.loop) {
      if (!this.seam || this.seam.from !== span.from || this.seam.to !== span.to) {
        this.seam = { from: span.from, to: span.to, leads: this.leadIn(span.from, span.to - span.from) };
      }
      while (this.seam.leads.length && this.timeOf(this.seam.leads[0].start) < horizon) {
        var pickup = this.seam.leads.shift();
        this.strike(pickup.note, pickup.start, pickup.end, limit);
      }
    }
    var seamTime = this.timeOf(span.to);
    if (!this.loop || seamTime >= horizon || span.to - span.from < EPS) break;
    // Turn the loop ahead of time, on the beat: the last notes end at the seam and ring into the next pass.
    if (seamTime < now - 0.04) {      // looping was switched on past the range's end, or the page stalled
      this.stopVoices(true);
      seamTime = now;
    } else {
      this.voices.forEach(function (voice) { if (voice.startBeat >= span.to - EPS) { voice.kill(now); self.voices.delete(voice); } });
      this.queueReleases(Infinity, span.to);
    }
    this.turnClock(seamTime, span.from, span.to);
    this.pos = span.from;
    this.leads = []; this.seam = null;
    this.next = floorIndex(this.ends, this.pos + EPS) + 1;
  }
  this.queueReleases(horizon, span.to);
  this.scheduledUntil = Math.max(this.scheduledUntil, horizon);
  if (!this.loop && this.timeOf(span.to) + RING_OUT < now) {
    this.stop();
    // A piece that played to its end starts from the top next time.
    if (this.ui.ended) this.ui.ended();
  }
};
Player.prototype.stopVoices = function (hard) {
  var now = audio.ctx ? audio.ctx.currentTime : 0;
  this.voices.forEach(function (v) { if (hard) v.kill(now); else v.release(now); });
  if (hard) this.voices.clear();
};
Player.prototype.pause = function () {
  if (!this.playing) return;
  this.pos = this.heardBeat();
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
// Seek to a printed beat. With repeats, stay in the pass being heard (or take the next time after `after`).
Player.prototype.seek = function (written, after) {
  var was = this.playing, near = was ? this.heardBeat() : this.pos;
  if (was) this.halt();
  this.pos = after == null ? passBeat(this.model, written, near) : perfBeat(this.model, written, after);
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
    var beat = writtenBeat(this.model, this.heardBeat());
    this.ui.light(beat);
    this.ui.cursor(beat);
    this.lastUiTime = now;
  }
  this.raf = requestAnimationFrame(function () { self.frame(); });
};

// "Complete piece · 34 bars · about 1:50" or "Excerpt · bars 1–8 of the whole song".

export { audio, noteEnds, context, players, REDRAW_LOOKAHEAD, Player };
