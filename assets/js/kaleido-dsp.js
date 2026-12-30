/* Kaleido 8: Music Lab's own two-engine studio multi-effects unit. Each engine runs one of eight
 * algorithms (pitch, harmony, reverse grains, reverb, band echoes, modulation, frequency shift), and an
 * LFO and an envelope follower can move any control. DOM-free, so the worklet, the page and Node share it.
 * software/music-lab-studio/src/Kaleido.h is this file line for line: change both, then run
 * `node software/music-lab-studio/tests/kaleido.mjs`. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.KaleidoDSP = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const TICK = 32, TAU = Math.PI * 2;
  const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SCALES = [['Major', [0, 2, 4, 5, 7, 9, 11]], ['Minor', [0, 2, 3, 5, 7, 8, 10]], ['Harmonic minor', [0, 2, 3, 5, 7, 8, 11]], ['Dorian', [0, 2, 3, 5, 7, 9, 10]], ['Mixolydian', [0, 2, 4, 5, 7, 9, 10]]];
  // Steps along the scale, −7 to 7.
  const STEPS = ['Octave down', '7th down', '6th down', '5th down', '4th down', '3rd down', '2nd down', 'Unison', '2nd up', '3rd up', '4th up', '5th up', '6th up', '7th up', 'Octave up'];
  const lin = (label, min, max, value, unit, step = 1) => ({ label, min, max, value, unit, step });
  const log = (label, min, max, value, unit, step = 1) => ({ label, min, max, value, unit, step, log: true });
  const pick = (label, names, value, min = 0) => ({ label, min, max: min + names.length - 1, value, unit: '', step: 1, names });
  const tone = value => log('Tone', 500, 20000, value, 'Hz', 10), spread = value => lin('Spread', 0, 100, value, '%');
  const ALGORITHMS = [
    { name: 'Off', about: 'Sound passes straight through this engine.', controls: [] },
    { name: 'Pitch Twins', about: 'Two pitch shifters with their own echoes. Feedback goes back through the shifter, so each repeat climbs or falls again.',
      controls: [lin('Voice 1', -24, 24, 12, 'st', .1), lin('Voice 2', -24, 24, 7, 'st', .1), lin('Delay 1', 0, 1000, 0, 'ms'), lin('Delay 2', 0, 1000, 0, 'ms'), lin('Feedback', 0, 90, 0, '%'), spread(60)] },
    { name: 'Micro Shift', about: 'One copy a few cents sharp, one a few cents flat, both slightly late. Makes one voice or guitar sound wide.',
      controls: [lin('Sharp', 0, 50, 9, 'ct'), lin('Flat', 0, 50, 9, 'ct'), lin('Delay 1', 0, 100, 12, 'ms'), lin('Delay 2', 0, 100, 18, 'ms'), spread(100), tone(14000)] },
    { name: 'Key Harmony', about: 'Listens for one note at a time and adds two voices that stay in the key, so a third is major or minor as the scale asks.',
      controls: [pick('Key', KEYS, 0), pick('Scale', SCALES.map(s => s[0]), 0), pick('Voice 1', STEPS, 2, -7), pick('Voice 2', STEPS, 4, -7), log('Glide', 1, 400, 20, 'ms'), spread(60)] },
    { name: 'Reverse Shards', about: 'Cuts the sound into grains, plays each one backwards at a new pitch and feeds them round again.',
      controls: [lin('Voice 1', -12, 12, 12, 'st', .1), lin('Voice 2', -12, 12, 0, 'st', .1), log('Grain', 50, 800, 320, 'ms'), lin('Feedback', 0, 90, 45, '%'), tone(9000), spread(80)] },
    { name: 'Halo Reverb', about: 'A large reverb. Shimmer sends its tail back in through a pitch shifter, so the room itself rises.',
      controls: [lin('Size', 0, 100, 70, '%'), log('Decay', .2, 30, 4, 's', .1), lin('Shimmer', 0, 100, 35, '%'), lin('Interval', -12, 12, 12, 'st'), tone(7000), lin('Pre-delay', 0, 250, 20, 'ms')] },
    { name: 'Band Echoes', about: 'Eight echoes in a row, each letting through a different slice of the sound from low to high.',
      controls: [log('Time', 100, 2000, 800, 'ms'), log('First band', 60, 2000, 200, 'Hz'), log('Last band', 500, 12000, 5000, 'Hz'), log('Focus', .5, 12, 2.5, 'Q', .1), lin('Feedback', 0, 90, 35, '%'), spread(90)] },
    { name: 'Swirl', about: 'Slow movement in stereo: a phaser, a flanger or a chorus.',
      controls: [pick('Type', ['Phaser', 'Flanger', 'Chorus'], 0), log('Rate', .02, 10, .3, 'Hz', .01), lin('Depth', 0, 100, 60, '%'), lin('Centre', 0, 100, 45, '%'), lin('Feedback', -90, 90, 30, '%'), spread(50)] },
    { name: 'Spiral Shift', about: 'Adds the same number of hertz to every overtone, which bends notes into bells. In the echo it spirals up or down.',
      controls: [lin('Shift', -1000, 1000, 4, 'Hz', .5), pick('Type', ['Shift', 'Ring'], 0), log('Delay', 1, 1000, 180, 'ms'), lin('Feedback', 0, 90, 40, '%'), tone(9000), spread(100)] },
  ];
  const ROUTES = ['A into B', 'A beside B', 'Left A, right B'];
  const LFO_SHAPES = ['Sine', 'Triangle', 'Square', 'Random'];
  // 0 nothing, 1–6 A's controls, 7 A's mix, 8–13 B's controls, 14 B's mix
  const GLOBALS = {
    route: pick('Routing', ROUTES, 0),
    aMix: lin('Mix A', 0, 100, 50, '%'), bMix: lin('Mix B', 0, 100, 35, '%'),
    lfoRate: log('LFO rate', .02, 12, .5, 'Hz', .01), lfoShape: pick('LFO shape', LFO_SHAPES, 0), lfoDepth: lin('LFO depth', 0, 100, 0, '%'), lfoTo: lin('LFO moves', 0, 14, 0, ''),
    envDepth: lin('Loudness depth', -100, 100, 0, '%'), envTo: lin('Loudness moves', 0, 14, 0, ''),
    level: lin('Output', -24, 12, 0, 'dB', .5),
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const take = (v, c) => { const n = Number(v), x = clamp(v !== null && v !== undefined && Number.isFinite(n) ? n : c.value, c.min, c.max); return c.names ? Math.floor(x + .5) : x; };
  /** Every setting, inside its limits. A control's limits depend on the algorithm its engine runs. */
  function normalize(raw = {}) {
    const p = {};
    for (const [key, c] of Object.entries(GLOBALS)) p[key] = take(raw[key], c);
    p.lfoTo = Math.round(p.lfoTo); p.envTo = Math.round(p.envTo);
    for (const [e, first] of [['a', 2], ['b', 5]]) {
      const type = Number(raw[e + 'Type'] ?? first);
      p[e + 'Type'] = Number.isFinite(type) ? clamp(Math.round(type), 0, 8) : first;
      const controls = ALGORITHMS[p[e + 'Type']].controls;
      for (let i = 0; i < 6; i++) p[e + (i + 1)] = controls[i] ? take(raw[e + (i + 1)], controls[i]) : 0;
    }
    return p;
  }
  /** The settings with one engine running another algorithm, at that algorithm's usual settings. */
  function load(raw, engine, type) {
    const p = normalize(raw);
    p[engine + 'Type'] = type;
    ALGORITHMS[type].controls.forEach((c, i) => { p[engine + (i + 1)] = c.value; });
    return normalize(p);
  }

  // Starting points: engine A, engine B, then anything else.
  const program = (group, name, a, b, rest = {}) => {
    const raw = { ...rest };
    for (const [e, list] of [['a', a], ['b', b]]) { raw[e + 'Type'] = list[0]; list.slice(1).forEach((v, i) => { raw[e + (i + 1)] = v; }); }
    return { group, name, params: normalize(raw) };
  };
  const PROGRAMS = [
    program('Voice', 'Wide Double', [2, 9, 9, 12, 18, 100, 14000], [5, 45, 1.4, 0, 12, 7000, 15], { aMix: 45, bMix: 15 }),
    program('Voice', 'Thirds and Fifths', [3, 0, 0, 2, 4, 20, 70], [5, 60, 2.2, 0, 12, 7000, 25], { aMix: 45, bMix: 20 }),
    program('Voice', 'Low Monks', [1, -12, -5, 14, 22, 0, 60], [5, 90, 6, 0, 12, 3500, 40], { aMix: 50, bMix: 40 }),
    program('Voice', 'Choir of Glass', [3, 0, 0, 7, 4, 60, 100], [5, 90, 8, 60, 12, 9000, 40], { aMix: 45, bMix: 50 }),
    program('Voice', 'Little Robot', [8, 90, 1, 1, 0, 9000, 0], [2, 20, 20, 6, 11, 100, 9000], { aMix: 85, bMix: 40 }),
    program('Guitar', 'Slow Swirl', [7, 0, .25, 65, 45, 45, 50], [5, 60, 2.8, 0, 12, 6000, 20], { aMix: 100, bMix: 25 }),
    program('Guitar', 'Twin Lead', [3, 9, 1, 2, 0, 8, 60], [6, 750, 300, 4500, 1.2, 25, 70], { aMix: 45, bMix: 25 }),
    program('Guitar', 'Jet Flanger', [7, 1, .12, 90, 35, 70, 40], [0], { aMix: 100 }),
    program('Guitar', 'Rising Stairs', [1, 7, 12, 375, 500, 55, 80], [5, 70, 4, 0, 12, 7000, 20], { aMix: 40, bMix: 30 }),
    program('Guitar', 'Quiet Chorus', [7, 2, .5, 45, 40, 0, 50], [5, 50, 1.8, 0, 12, 7000, 10], { aMix: 45, bMix: 20 }),
    program('Space', 'Angel Room', [2, 7, 7, 20, 30, 100, 12000], [5, 95, 12, 65, 12, 8000, 60], { aMix: 40, bMix: 50 }),
    program('Space', 'Dark Star', [5, 100, 25, 45, -12, 2500, 100], [7, 0, .06, 70, 40, 40, 60], { aMix: 60, bMix: 40 }),
    program('Space', 'Fifth Cathedral', [5, 100, 9, 55, 7, 6000, 50], [0], { aMix: 45 }),
    program('Space', 'Backwards Rain', [4, 12, 0, 280, 55, 9000, 100], [5, 85, 7, 25, 12, 8000, 30], { aMix: 45, bMix: 45 }),
    program('Space', 'Tide', [6, 1600, 150, 6000, 3, 55, 100], [5, 90, 9, 20, 12, 5000, 0], { aMix: 50, bMix: 45, lfoTo: 5, lfoRate: .07, lfoDepth: 25 }),
    program('Strange', 'Barber Pole', [8, 2.5, 0, 120, 75, 12000, 100], [5, 60, 3, 0, 12, 7000, 20], { aMix: 60, bMix: 20 }),
    program('Strange', 'Broken Clock', [4, -12, 7, 110, 70, 6000, 100], [6, 1200, 400, 8000, 6, 50, 100], { aMix: 60, bMix: 50, lfoTo: 3, lfoShape: 3, lfoRate: 2, lfoDepth: 50 }),
    program('Strange', 'Bell Foundry', [8, 340, 1, 1, 0, 14000, 0], [5, 80, 10, 40, 12, 9000, 0], { aMix: 60, bMix: 45 }),
    program('Strange', 'Falling Forever', [1, -1, -2, 180, 260, 85, 100], [7, 0, .1, 60, 55, 20, 50], { aMix: 50, bMix: 40 }),
    program('Strange', 'Play Harder', [7, 0, .02, 0, 10, 65, 0], [6, 500, 250, 5000, 1.5, 20, 80], { aMix: 100, bMix: 15, envTo: 4, envDepth: 90 }),
  ];
  /** Which program these settings are, or -1 once something has been turned. */
  function programOf(raw) {
    const p = normalize(raw);
    return PROGRAMS.findIndex(({ params }) => Object.keys(params).every(k => Math.abs(params[k] - p[k]) < 1e-6));
  }

  /** Stays exact at normal levels and bends only what would overload, so feedback can't run away. */
  function soft(x) {
    const a = Math.abs(x);
    return a <= .8 ? x : Math.sign(x) * (.8 + .4 * Math.tanh((a - .8) / .4));
  }
  class Line {
    constructor(size) { this.data = new Float32Array(size); this.mask = size - 1; this.pos = 0; }
    clear() { this.data.fill(0); this.pos = 0; }
    write(x) { this.pos = (this.pos + 1) & this.mask; this.data[this.pos] = x; }
    /** Four-point curve between samples; the delay is at least 2. */
    read(delay) {
      const whole = Math.floor(delay), t = 1 - (delay - whole), i = this.pos - whole - 1, d = this.data, m = this.mask;
      const a = d[(i - 1) & m], b = d[i & m], c = d[(i + 1) & m], e = d[(i + 2) & m];
      const c1 = .5 * (c - a), c2 = a - 2.5 * b + 2 * c - .5 * e, c3 = .5 * (e - a) + 1.5 * (b - c);
      return ((c3 * t + c2) * t + c1) * t + b;
    }
    straight(delay) {
      const whole = Math.floor(delay), part = delay - whole, i = this.pos - whole;
      return this.data[i & this.mask] * (1 - part) + this.data[(i - 1) & this.mask] * part;
    }
  }
  /** Reads a line faster or slower to change its pitch. When it runs out of room it jumps to the place that
   *  matches best, so held notes don't warble. */
  class Shifter {
    constructor(rate) {
      this.fadeLength = Math.round(rate * .01); this.window = Math.round(rate * .036);
      this.stride = Math.max(1, Math.round(rate / 8000)); this.coarse = Math.max(1, Math.round(rate / 12000));
      this.reset();
    }
    reset() { this.at = 4; this.old = 4; this.fade = 0; this.length = this.fadeLength; }
    step(line, ratio, offset) {
      const move = 1 - ratio, low = 4 + (ratio > 1 ? this.fadeLength * Math.min(1, ratio - 1) : 0);
      this.at += move;
      if (this.fade > 0) { this.old += move; this.fade--; }
      else if (this.at < low) this.jump(line, offset, 1, move);
      else if (this.at > low + this.window) this.jump(line, offset, -1, move);
      const now = line.read(this.at + offset);
      if (this.fade <= 0) return now;
      const w = this.fade / this.length, s = w * w * (3 - 2 * w);
      return now + (line.read(Math.max(2, this.old + offset)) - now) * s;
    }
    jump(line, offset, way, move) {
      const from = line.pos - Math.floor(this.at + offset), half = this.window >> 1;
      let best = this.window, top = -Infinity;
      const score = by => {
        const to = from - way * by, d = line.data, m = line.mask;
        let dot = 0, power = 1e-9;
        for (let k = 0; k < 80; k++) { const y = d[(to - k * this.stride) & m]; dot += d[(from - k * this.stride) & m] * y; power += y * y; }
        return dot / Math.sqrt(power);
      };
      for (let by = half; by <= this.window; by += this.coarse) { const s = score(by); if (s > top) { top = s; best = by; } }
      const middle = best;
      for (let by = Math.max(half, middle - this.coarse + 1); by < Math.min(this.window, middle + this.coarse); by++) { const s = score(by); if (s > top) { top = s; best = by; } }
      this.old = this.at; this.at += way * best;
      this.length = Math.round(this.fadeLength / Math.max(1, Math.abs(move))); this.fade = this.length;      // fast readers have less room to fade in
    }
  }
  /** Hears one note at a time: the first strong peak of the autocorrelation at about 12 kHz. */
  class Ear {
    constructor(rate) {
      this.stride = Math.max(1, Math.round(rate / 12000)); this.rate = rate / this.stride;
      this.pole = 1 - Math.exp(-TAU * 1200 / rate); this.every = Math.round(rate * .01);
      this.data = new Float32Array(1024); this.reset();
    }
    reset() { this.data.fill(0); this.pos = 0; this.a = 0; this.b = 0; this.skip = 0; this.wait = this.every; this.midi = 0; }
    /** True when it has just listened; midi is then the note, or 0 for none. */
    hear(x) {
      this.a += (x - this.a) * this.pole; this.b += (this.a - this.b) * this.pole;
      if (++this.skip >= this.stride) { this.skip = 0; this.pos = (this.pos + 1) & 1023; this.data[this.pos] = this.b; }
      if (--this.wait > 0) return false;
      this.wait = this.every; this.midi = this.find(); return true;
    }
    find() {
      const d = this.data, p = this.pos; let energy = 0;
      for (let i = 0; i < 240; i++) { const x = d[(p - i) & 1023]; energy += x * x; }
      if (energy < 240e-6) return 0;
      let a = 0, b = 0;
      const last = Math.floor(this.rate / 70);
      for (let lag = 8; lag <= last + 1; lag++) {
        let dot = 0, power = 0;
        for (let i = 0; i < 240; i++) { const y = d[(p - i - lag) & 1023]; dot += d[(p - i) & 1023] * y; power += y * y; }
        const c = 2 * dot / (energy + power);
        if (lag >= 10 && b > .82 && b > a && b >= c) return 69 + 12 * Math.log2(this.rate / (lag - 1 + .5 * (a - c) / (a - 2 * b + c)) / 440);
        a = b; b = c;
      }
      return 0;
    }
  }
  /** Which note of the scale is nearest, and how far up or down `steps` along the scale lies from it. */
  function nearest(midi, key, scale) {
    const notes = SCALES[scale][1]; let best = 0, far = 99;
    const octave = Math.floor((midi - key) / 12);
    for (let o = -1; o <= 1; o++) for (const n of notes) { const at = key + (octave + o) * 12 + n, off = Math.abs(midi - at); if (off < far) { far = off; best = at; } }
    return best;
  }
  function interval(note, steps, key, scale) {
    const notes = SCALES[scale][1], from = ((note - key) % 12 + 12) % 12, degree = Math.max(0, notes.indexOf(from)) + steps;
    const octave = Math.floor(degree / 7);
    return notes[degree - octave * 7] + octave * 12 - from;
  }

  const FDN = [29.7, 37.1, 41.1, 43.7, 53.3, 61.9, 71.3, 83.9], SMEAR = [4.7, 3.6, 12.7, 9.3];
  const HILBERT_A = [.6923878, .9360654322959, .9882295226860, .9987488452737].map(x => x * x);
  const HILBERT_B = [.4021921162426, .8561710882420, .9722909545651, .9952884791278].map(x => x * x);
  class Engine {
    constructor(rate) {
      this.rate = rate;
      let size = 1; while (size < rate * 2.6) size *= 2;
      this.lines = [0, 1, 2].map(() => new Line(size));
      this.tank = FDN.map(() => new Line(size >> 4));
      this.smear = SMEAR.map(() => new Line(size >> 6));
      this.shifters = [new Shifter(rate), new Shifter(rate)];
      this.ear = new Ear(rate);
      this.type = 0; this.p = new Float64Array(6); this.goal = new Float64Array(6);
      this.ratio = [1, 1]; this.late = [0, 0]; this.last = [0, 0]; this.low = [0, 0];
      this.grain = [1, 1, 1, 1];
      this.damp = new Float64Array(8); this.gain = new Float64Array(8); this.wander = new Float64Array(8); this.t = new Float64Array(8);
      this.band = Array.from({ length: 8 }, () => [0, 0]); this.bandG = new Float64Array(8);
      this.all = [new Float64Array(8), new Float64Array(8)];
      this.out = new Float64Array(8); this.sweep = [0, 0]; this.sweepBy = [0, 0];
      this.hilbert = [0, 1].map(() => ({ a: new Float64Array(16), b: new Float64Array(16), held: 0 }));
      this.quick = 1 - Math.exp(-1 / (rate * .05)); this.smooth = 1 - Math.exp(-TICK / (rate * .01));
      this.clear();
    }
    clear() {
      for (const l of [...this.lines, ...this.tank, ...this.smear]) l.clear();
      for (const s of this.shifters) s.reset();
      this.ear.reset();
      this.note = 0; this.heard = 0; this.maybe = 0;
      for (const list of [this.last, this.low, this.damp, this.wander, ...this.all, this.sweep, this.sweepBy]) list.fill(0);
      for (const b of this.band) b.fill(0);
      for (const h of this.hilbert) { h.a.fill(0); h.b.fill(0); h.held = 0; }
      this.phase = 0; this.clock = 0; this.cut = 0; this.fresh = true; this.grainSize = 0; this.wl = 0; this.wr = 0;
    }
    use(type) { this.type = type; this.clear(); }
    /** Every 32 samples: settle the controls and work out what only changes slowly. */
    tick(values) {
      const c = ALGORITHMS[this.type].controls, rate = this.rate, p = this.p;
      for (let i = 0; i < c.length; i++) p[i] = this.fresh || c[i].names ? values[i] : p[i] + (values[i] - p[i]) * this.smooth;
      const pole = hz => 1 - Math.exp(-TAU * Math.min(hz, rate * .49) / rate);
      const goLate = (a, b) => { this.goal[0] = a * rate / 1000; this.goal[1] = b * rate / 1000; if (this.fresh) { this.late[0] = this.goal[0]; this.late[1] = this.goal[1]; } };
      switch (this.type) {
        case 1:
          this.ratio[0] = 2 ** (p[0] / 12); this.ratio[1] = 2 ** (p[1] / 12);
          goLate(p[2], p[3]); this.back = p[4] / 100; this.wide = p[5] / 100; break;
        case 2:
          this.ratio[0] = 2 ** (p[0] / 1200); this.ratio[1] = 2 ** (-p[1] / 1200);
          goLate(p[2], p[3]); this.wide = p[4] / 100; this.pole = pole(p[5]); break;
        case 3: {
          const near = nearest(this.note || 60 + p[0], p[0], p[1]), k = this.fresh ? 1 : 1 - Math.exp(-TICK / (rate * p[4] / 1000));
          for (let v = 0; v < 2; v++) this.ratio[v] += (2 ** (interval(near, p[2 + v], p[0], p[1]) / 12) - this.ratio[v]) * k;
          this.wide = p[5] / 100; break;
        }
        case 4:
          this.back = p[3] / 100; this.pole = pole(p[4]); this.wide = p[5] / 100;
          if (this.fresh) { this.grainSize = p[2] * rate / 1000; this.grain[0] = this.grain[1] = 2 ** (p[0] / 12); this.grain[2] = this.grain[3] = 2 ** (p[1] / 12); }
          break;
        case 5: {
          const scale = .4 + p[0] / 100; let sum = 0;
          this.clock += TICK / rate;
          for (let i = 0; i < 8; i++) {
            this.t[i] = FDN[i] * scale * rate / 1000 + .00012 * rate * Math.sin(this.clock * (1.7 + i * .43) + i * 2.1) + 8;
            this.gain[i] = 10 ** (-3 * this.t[i] / (rate * p[1])); sum += this.gain[i] * this.gain[i];
          }
          this.enter = Math.sqrt(1 - sum / 8); this.shimmer = p[2] / 100 * .7 * Math.min(1, .08 + Math.abs(p[3]) / 2);   // unshifted, it would ring on its own notes
          this.ratio[0] = 2 ** (p[3] / 12);
          this.pole = pole(p[4]); goLate(p[5], 0); this.rumble = pole(60); break;
        }
        case 6:
          goLate(p[0], 0); this.back = p[4] / 100; this.wide = p[5] / 100; this.focus = 1 / p[3];
          for (let i = 0; i < 8; i++) this.bandG[i] = Math.tan(Math.PI * Math.min(p[1] * (p[2] / p[1]) ** (i / 7), rate * .45) / rate);
          break;
        case 7: {
          this.back = p[4] / 100; this.phase += p[1] * TICK / rate; this.phase -= Math.floor(this.phase);
          for (let ch = 0; ch < 2; ch++) {
            const wave = Math.sin(TAU * (this.phase + ch * p[5] / 200)), depth = p[2] / 100, centre = p[3] / 100;
            let to;
            if (p[0] === 0) { const w = Math.tan(Math.PI * clamp(100 * 2 ** (centre * 6 + wave * depth * 2), 40, rate * .4) / rate); to = (w - 1) / (w + 1); }
            else if (p[0] === 1) to = Math.max(2, (.3 + centre * 6) * (1 + wave * depth * .9) * rate / 1000);
            else to = (9 + centre * 18 + wave * depth * 6) * rate / 1000;
            if (this.fresh || this.kind !== p[0]) this.sweep[ch] = to;
            this.sweepBy[ch] = (to - this.sweep[ch]) / TICK;
          }
          this.kind = p[0]; break;
        }
        case 8:
          this.turn = p[0] / rate; this.kind = p[1]; goLate(p[2], p[2]); this.back = p[3] / 100; this.pole = pole(p[4]); this.wide = 1 - p[5] / 50; break;
      }
      this.fresh = false;
    }
    pair(a, b) { const near = .5 + .5 * this.wide, far = .5 - .5 * this.wide; this.wl = a * near + b * far; this.wr = a * far + b * near; }
    drift() { this.late[0] += (this.goal[0] - this.late[0]) * this.quick; this.late[1] += (this.goal[1] - this.late[1]) * this.quick; }
    /** One sample in; what the algorithm makes of it is left in wl and wr. */
    run(l, r) {
      const m = (l + r) * .5, lines = this.lines;
      switch (this.type) {
        case 1: {
          this.drift();
          for (let v = 0; v < 2; v++) { lines[v].write(soft(m + this.back * this.last[v])); this.last[v] = this.shifters[v].step(lines[v], this.ratio[v], this.late[v]); }
          return this.pair(this.last[0], this.last[1]);
        }
        case 2: {
          this.drift(); lines[0].write(m);
          for (let v = 0; v < 2; v++) this.low[v] += (this.shifters[v].step(lines[0], this.ratio[v], this.late[v]) - this.low[v]) * this.pole;
          return this.pair(this.low[0], this.low[1]);
        }
        case 3: {
          lines[0].write(m);
          if (this.ear.hear(m)) {
            this.heard = this.ear.midi;
            // Two hearings must agree before the harmony moves.
            if (this.heard > 0) { const n = nearest(this.heard, this.p[0], this.p[1]); if (n === this.maybe) this.note = n; this.maybe = n; }
          }
          return this.pair(this.shifters[0].step(lines[0], this.ratio[0], 0), this.shifters[1].step(lines[0], this.ratio[1], 0));
        }
        case 4: {
          const before = this.phase;
          this.phase += 1 / this.grainSize;
          if (before < .5 && this.phase >= .5) { this.grain[1] = 2 ** (this.p[0] / 12); this.grain[3] = 2 ** (this.p[1] / 12); }
          if (this.phase >= 1) { this.phase -= 1; this.grainSize = this.p[2] * this.rate / 1000; this.grain[0] = 2 ** (this.p[0] / 12); this.grain[2] = 2 ** (this.p[1] / 12); }
          const w = Math.sin(Math.PI * this.phase), first = w * w, half = this.phase < .5 ? this.phase + .5 : this.phase - .5;
          for (let v = 0; v < 2; v++) {
            lines[v].write(soft(m + this.back * this.last[v]));
            const x = lines[v].read(2 + this.phase * this.grainSize * (1 + this.grain[v * 2])) * first + lines[v].read(2 + half * this.grainSize * (1 + this.grain[v * 2 + 1])) * (1 - first);
            this.low[v] += (x - this.low[v]) * this.pole; this.last[v] = this.low[v];
          }
          return this.pair(this.last[0], this.last[1]);
        }
        case 5: {
          this.drift(); lines[0].write(m);
          let x = lines[0].straight(this.late[0]);
          if (this.shimmer > 0) x += soft(this.shifters[0].step(lines[1], this.ratio[0], 0) * this.shimmer);
          this.cut += (x - this.cut) * this.rumble; x -= this.cut;
          for (let i = 0; i < 4; i++) { const s = this.smear[i], y = s.straight(Math.floor(SMEAR[i] * this.rate / 1000)); const into = x - .6 * y; s.write(into); x = y + .6 * into; }
          x *= this.enter;
          const t = this.tank, d = this.damp, y = this.out;
          for (let i = 0; i < 8; i++) { d[i] += (t[i].straight(this.t[i]) - d[i]) * this.pole; y[i] = d[i]; }
          this.wl = .5 * (y[0] - y[2] + y[4] - y[6]); this.wr = .5 * (y[1] - y[3] + y[5] - y[7]);
          for (let i = 0; i < 8; i++) y[i] *= this.gain[i];
          for (let step = 1; step < 8; step *= 2) for (let i = 0; i < 8; i++) if (!(i & step)) { const a = y[i], b = y[i + step]; y[i] = a + b; y[i + step] = a - b; }
          for (let i = 0; i < 8; i++) t[i].write(y[i] * Math.SQRT1_2 * .5 + (i & 2 ? -x : x));
          lines[1].write((this.wl + this.wr) * .5);
          return;
        }
        case 6: {
          this.drift(); lines[0].write(soft(m + this.back * this.last[0]));
          let a = 0, b = 0;
          for (let i = 0; i < 8; i++) {
            const x = lines[0].straight(this.late[0] * (i + 1) / 8);
            if (i === 7) this.last[0] = x;
            const s = this.band[i], g = this.bandG[i], h = (x - (g + this.focus) * s[0] - s[1]) / (1 + g * (g + this.focus)), v = g * h + s[0], low = g * v + s[1];
            s[0] = g * h + v; s[1] = g * v + low;
            if (i & 1) b += v * this.focus; else a += v * this.focus;
          }
          return this.pair(a * 1.5, b * 1.5);
        }
        case 7: {
          for (let ch = 0; ch < 2; ch++) {
            const dry = ch ? r : l; let y = soft(dry + this.back * this.last[ch]);
            this.sweep[ch] += this.sweepBy[ch];
            if (this.kind === 0) {
              const a = this.sweep[ch], z = this.all[ch];
              for (let i = 0; i < 8; i++) { const out = a * y + z[i]; z[i] = y - a * out; y = out; }
            } else { lines[ch].write(y); y = lines[ch].read(Math.max(2, this.sweep[ch])); }
            this.last[ch] = y;
            const out = this.kind === 2 ? y : (dry + y) * .5;
            if (ch) this.wr = out; else this.wl = out;
          }
          return;
        }
        case 8: {
          this.drift();
          for (let ch = 0; ch < 2; ch++) {
            lines[ch].write(soft((ch ? r : l) + this.back * this.last[ch]));
            const x = lines[ch].straight(this.late[ch]), h = this.hilbert[ch], q = ch ? this.wide : 1;
            this.sweep[ch] += this.turn * q; this.sweep[ch] -= Math.floor(this.sweep[ch]);
            const cos = Math.cos(TAU * this.sweep[ch]), sin = Math.sin(TAU * this.sweep[ch]);
            const re = h.held; h.held = quarter(h.a, HILBERT_A, x);
            const im = quarter(h.b, HILBERT_B, x), y = this.kind === 1 ? x * cos : re * cos + im * sin;
            this.low[ch] += (y - this.low[ch]) * this.pole; this.last[ch] = this.low[ch];
          }
          this.wl = this.last[0]; this.wr = this.last[1];
          return;
        }
        default: this.wl = l; this.wr = r;
      }
    }
  }
  /** Four second-order all-passes. Two of these chains keep a quarter turn between them at every pitch. */
  function quarter(z, k, x) {
    for (let i = 0; i < 4; i++) {
      const at = i * 4, y = k[i] * (x + z[at + 3]) - z[at + 1];
      z[at + 1] = z[at]; z[at] = x; z[at + 3] = z[at + 2]; z[at + 2] = y; x = y;
    }
    return x;
  }

  class Processor {
    constructor(rate, settings) {
      this.rate = rate;
      this.engines = [new Engine(rate), new Engine(rate)];
      this.goals = [new Float64Array(6), new Float64Array(6)];
      this.mix = [0, 0]; this.mixTo = [0, 0]; this.gate = [1, 1]; this.gain = 1; this.gainTo = 1;
      this.frame = 0; this.lfo = 0; this.lfoWave = 0; this.dice = 1; this.random = 0; this.follow = 0;
      this.quick = 1 - Math.exp(-1 / (rate * .005)); this.fade = 1 / (rate * .01);
      this.rise = 1 - Math.exp(-1 / (rate * .005)); this.fall = 1 - Math.exp(-1 / (rate * .15));
      this.peaks = [0, 0, 0]; this.first = true;
      this.set(settings);
    }
    set(settings) { this.p = normalize(settings); }
    /** What the settings page draws: peaks since the last look, both movers, and the note Key Harmony hears. */
    meter() {
      const m = { in: this.peaks[0], a: this.peaks[1], b: this.peaks[2], lfo: this.lfoWave, loud: Math.min(1, this.follow * 2),
        note: this.engines[0].type === 3 ? this.engines[0].heard : this.engines[1].type === 3 ? this.engines[1].heard : 0 };
      this.peaks.fill(0); return m;
    }
    tick() {
      const p = this.p, before = this.lfo;
      this.lfo += p.lfoRate * TICK / this.rate; this.lfo -= Math.floor(this.lfo);
      if (this.lfo < before) { this.dice = (this.dice * 16807) % 2147483647; this.random = this.dice / 1073741823.5 - 1; }
      const t = this.lfo;
      this.lfoWave = p.lfoShape === 0 ? Math.sin(TAU * t) : p.lfoShape === 1 ? 1 - 4 * Math.abs(t - .5) : p.lfoShape === 2 ? (t < .5 ? 1 : -1) : this.random;
      const lfo = this.lfoWave * p.lfoDepth / 100, loud = Math.min(1, this.follow * 2) * p.envDepth / 100;
      for (let e = 0; e < 2; e++) {
        const name = e ? 'b' : 'a', type = p[name + 'Type'], engine = this.engines[e];
        if (this.first || (engine.type !== type && this.gate[e] <= 0)) engine.use(type);
        const push = i => (p.lfoTo === e * 7 + i ? lfo : 0) + (p.envTo === e * 7 + i ? loud * 2 : 0);
        this.mixTo[e] = clamp(p[name + 'Mix'] / 100 + push(7) * .5, 0, 1);
        if (this.first) this.mix[e] = this.mixTo[e];
        if (engine.type !== type) continue;             // fading out before it changes
        const controls = ALGORITHMS[type].controls, goals = this.goals[e];
        for (let i = 0; i < controls.length; i++) {
          const c = controls[i], by = push(i + 1); let v = p[name + (i + 1)];
          if (by !== 0) {
            v = clamp(c.log ? v * Math.exp(by * .5 * Math.log(c.max / c.min)) : v + by * .5 * (c.max - c.min), c.min, c.max);
            if (c.names) v = Math.floor(v + .5);
          }
          goals[i] = v;
        }
        engine.tick(goals);
      }
      this.gainTo = 10 ** (p.level / 20);
      if (this.first) { this.gain = this.gainTo; this.first = false; }
    }
    /** One engine and its mix: sound in, sound out in wl and wr. */
    pass(e, l, r) {
      const engine = this.engines[e];
      this.gate[e] = clamp(this.gate[e] + (engine.type === this.p[e ? 'bType' : 'aType'] ? this.fade : -this.fade), 0, 1);
      this.mix[e] += (this.mixTo[e] - this.mix[e]) * this.quick;
      engine.run(l, r);
      const mix = this.mix[e] * this.gate[e];
      engine.wl = l + (engine.wl - l) * mix; engine.wr = r + (engine.wr - r) * mix;
      const peak = Math.max(Math.abs(engine.wl), Math.abs(engine.wr)); if (peak > this.peaks[e + 1]) this.peaks[e + 1] = peak;
      return engine;
    }
    process(inL, inR, outL, outR, size) {
      for (let i = 0; i < size; i++) {
        if (this.frame === 0) this.tick();
        this.frame = (this.frame + 1) % TICK;
        const l = inL ? inL[i] : 0, r = inR ? inR[i] : l, loud = Math.max(Math.abs(l), Math.abs(r));
        if (loud > this.peaks[0]) this.peaks[0] = loud;
        this.follow += (loud - this.follow) * (loud > this.follow ? this.rise : this.fall);
        let x, y;
        if (this.p.route === 0) { const a = this.pass(0, l, r), b = this.pass(1, a.wl, a.wr); x = b.wl; y = b.wr; }
        else if (this.p.route === 1) { const a = this.pass(0, l, r), b = this.pass(1, l, r); x = (a.wl + b.wl) * .5; y = (a.wr + b.wr) * .5; }
        else { const a = this.pass(0, l, l), b = this.pass(1, r, r); x = (a.wl + a.wr) * .5; y = (b.wl + b.wr) * .5; }
        this.gain += (this.gainTo - this.gain) * this.quick;
        outL[i] = x * this.gain; if (outR) outR[i] = y * this.gain;
      }
    }
  }

  return { TICK, ALGORITHMS, ROUTES, LFO_SHAPES, GLOBALS, KEYS, SCALES, STEPS, PROGRAMS, programOf, normalize, load, Processor, Engine, Shifter, Line, Ear, soft, nearest, interval };
}));
