/* instrument-voices.js: turns a list of sound presets into something a lesson can play.
 *
 * Nothing here makes sound by itself. Each preset is a recipe for Music Lab's own voices
 * (music-synth.js, its recorded samples, and the engines in music-synth-engines.js), played through AudioKit (or bank(PRESETS, outputFn)):
 *   layers  voices started together for one note: { instrument, semis, vel, settings } or { lab: '<Music Lab preset id>' }
 *   semis   transposes the whole preset (a tenor sax, a cello)
 *   chain   tone shaping after the voices: [type, frequency, gain dB, Q] filters, or ['drive', amount] for an overdriven amp
 *   tremolo { rate, depth } auto-pan
 *   touch   false when the real instrument ignores how hard you press (harpsichord, organ)
 *   hold    longest a note may ring, in seconds (a palm mute)
 *   express the note follows the player while it sounds (breath, bow weight): note.express(0..1), where .7 is the written level
 *   gain    evens loudness across presets, measured with an OfflineAudioContext
 *
 *   var bank = InstrumentVoices.bank(PRESETS);
 *   var note = bank.start('grand', 60, .8);  note.glide(62);  note.release();
 *   bank.start('grand', 60, .8, 1.5, when);   // 1.5 seconds long, at an AudioContext time
 *
 * Used by piano-voices.js and jam-kits.js. Tests: tests/piano-voices.test.mjs, tests/instrument-jam.test.mjs
 */
(function (root) {
  'use strict';

  /* ---- the engine file is only fetched by a preset that needs it */
  var src = root.document && document.currentScript ? document.currentScript.src : '';
  var enginesLoading = null;
  function needsEngines(preset) {
    return preset.layers.some(function (l) { return l.lab || /^(vintage-poly|retro-fm)$/.test(l.instrument); });
  }
  function loadEngines() {
    if (root.MusicSynthEngines || !src) return Promise.resolve();
    if (!enginesLoading) enginesLoading = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = new URL('../music-synth-engines.js', src).href;
      s.onload = resolve;
      s.onerror = function () { enginesLoading = null; s.remove(); resolve(); };
      document.head.append(s);
    });
    return enginesLoading;
  }
  function labPreset(id) {
    var E = root.MusicSynthEngines;
    return E ? E.factoryPresets().filter(function (p) { return p.id === id; })[0] : null;
  }

  function driveCurve(amount) {
    var curve = new Float32Array(1025);
    for (var i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 512 - 1) * amount) / Math.tanh(amount);
    return curve;
  }
  /** Tone shaping for a preset; returns the node its voices feed. */
  function buildChain(ctx, preset, destination) {
    var input = ctx.createGain(), last = input;
    (preset.chain || []).forEach(function (f) {
      var node;
      if (f[0] === 'drive') {
        node = ctx.createWaveShaper();
        node.curve = driveCurve(f[1]); node.oversample = '2x';
      } else {
        node = ctx.createBiquadFilter();
        node.type = f[0]; node.frequency.value = f[1]; node.gain.value = f[2]; node.Q.value = f[3];
      }
      last.connect(node); last = node;
    });
    if (preset.tremolo && ctx.createStereoPanner) {
      var pan = ctx.createStereoPanner(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = preset.tremolo.rate; depth.gain.value = preset.tremolo.depth;
      lfo.connect(depth); depth.connect(pan.pan); lfo.start();
      last.connect(pan); last = pan;
    }
    var level = ctx.createGain();
    level.gain.value = preset.gain;
    last.connect(level); level.connect(destination);
    return input;
  }

  // Pushing harder is louder and, more than that, brighter.
  function effort(p) { return { gain: .25 + .75 * p / .7, hz: 900 * Math.pow(20, p) }; }

  function bank(PRESETS, output) {
    var buses = {};
    function get(id) { return PRESETS.filter(function (p) { return p.id === id; })[0] || PRESETS[0]; }

    /** The plain MusicSynth calls one note becomes. Pure, so tests and offline renders share it. */
    function voicesFor(id, midi, velocity) {
      var preset = get(id), touch = preset.touch === false ? .8 : velocity;
      return preset.layers.map(function (l) {
        var lab = l.lab && labPreset(l.lab);
        return {
          instrument: lab ? lab.engine : l.instrument || 'ePiano',
          midi: midi + (preset.semis || 0) + (l.semis || 0),
          velocity: Math.max(.05, Math.min(1, touch * (l.vel || 1))),
          settings: Object.assign({}, lab ? lab.params : null, l.settings)
        };
      });
    }

    // Until this finishes (and if it fails), notes still play on MusicSynth's simple built-in voice.
    function prepare(id, pitches) {
      var preset = get(id), jobs = [], ctx = root.AudioKit && root.AudioKit.peek();
      if (needsEngines(preset)) jobs.push(loadEngines());
      if (ctx && root.MusicSynth) {
        jobs.push(root.MusicSynth.prepare(ctx, preset.layers.filter(function (l) { return l.instrument; }).map(function (l) {
          return {
            instrument: (l.settings && l.settings.sampleInstrument) || l.instrument,
            pitches: pitches.map(function (m) { return m + (preset.semis || 0) + (l.semis || 0); })
          };
        })));
      }
      return Promise.all(jobs);
    }

    /** Starts a note. Returns { release(), glide(midi), express(0..1) }, or null without Web Audio.
     *  `color` is where a string is plucked: 0 over the neck (mellow), .5 normal, 1 by the bridge (bright). */
    function start(id, midi, velocity, duration, at, color) {
      var A = root.AudioKit, ctx = A && A.context();
      if (!ctx) return null;
      var preset = get(id), shift = preset.semis || 0;
      var bus = buses[preset.id] || (buses[preset.id] = buildChain(ctx, preset, output ? output() : A.output()));
      if (preset.hold) duration = Math.min(preset.hold, duration || preset.hold);
      var into = bus, shaper = null, lift = null, left = preset.layers.length;
      if (preset.express) {
        lift = ctx.createGain(); shaper = ctx.createBiquadFilter(); shaper.type = 'lowpass'; shaper.Q.value = .4;
        lift.gain.value = effort(velocity).gain; shaper.frequency.value = effort(velocity).hz;
        shaper.connect(lift); lift.connect(bus); into = shaper;
      } else if (color != null && Math.abs(color - .5) > .05) {
        shaper = ctx.createBiquadFilter(); shaper.type = 'highshelf'; shaper.frequency.value = 1500; shaper.gain.value = (color - .5) * 20;
        shaper.connect(bus); into = shaper;
      }
      function ended() { if (--left || !shaper) return; shaper.disconnect(); if (lift) lift.disconnect(); }
      var voices = voicesFor(id, midi, preset.express ? .8 : velocity).map(function (v) {
        return A.note(Object.assign(v, { destination: into, duration: duration || null, at: at, onEnded: ended }));
      });
      return {
        express: function (p) {
          if (!lift) return;
          lift.gain.setTargetAtTime(effort(p).gain, ctx.currentTime, .03);
          shaper.frequency.setTargetAtTime(effort(p).hz, ctx.currentTime, .03);
        },
        release: function () { voices.forEach(function (v) { if (v) v.release(ctx.currentTime); }); },
        glide: function (to, when) {
          voices.forEach(function (v, i) { if (v && v.glide) v.glide(to + shift + (preset.layers[i].semis || 0), when || ctx.currentTime, .02); });
        }
      };
    }
    return { PRESETS: PRESETS, get: get, prepare: prepare, voicesFor: voicesFor, buildChain: buildChain, start: start };
  }

  root.InstrumentVoices = { bank: bank };
  if (typeof module === 'object' && module.exports) module.exports = root.InstrumentVoices;
})(typeof window !== 'undefined' ? window : globalThis);
