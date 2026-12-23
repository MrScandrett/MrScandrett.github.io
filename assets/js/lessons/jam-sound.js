/* jam-sound.js: what surrounds the notes in an instrument sandbox: the room, and the small noises of playing.
 *
 *   JamSound.input('hall')      the node the instrument feeds; dry sound plus that room's echo
 *   JamSound.setRoom('club')    changes the room under notes that are already ringing
 *   JamSound.touch('squeak')    a one-shot noise: squeak (fingers on wound strings), pick, knock (the wooden body), key, buzz
 *   JamSound.air('bow')         a held noise that follows the player: { set(0..1), stop() }
 *   JamSound.wah(true)          covers the kalimba's sound hole
 *
 * Rooms are made of shaped noise here, not recordings: early echoes, then a tail that darkens as it fades.
 * Everything plays through AudioKit. Tests: tests/instrument-jam.test.mjs
 */
(function (root) {
  'use strict';
  // seconds: how long the echo takes to fade by 60 dB · wet: how much of it you hear · dark: how fast its high end goes
  var ROOMS = [
    { id: 'dry', name: 'Right beside you', seconds: 0, wet: 0 },
    { id: 'living', name: 'Living room', seconds: .45, wet: .16, dark: .55, early: [.007, .012, .019] },
    { id: 'studio', name: 'Recording studio', seconds: .7, wet: .15, dark: .35, early: [.009, .016, .023] },
    { id: 'club', name: 'Jazz club', seconds: 1, wet: .24, dark: .6, early: [.013, .022, .034] },
    { id: 'hall', name: 'Concert hall', seconds: 2.2, wet: .3, dark: .5, early: [.021, .034, .052] },
    { id: 'church', name: 'Stone church', seconds: 4.2, wet: .4, dark: .3, early: [.028, .047, .071] }
  ];
  function roomOf(id) { return ROOMS.filter(function (r) { return r.id === id; })[0] || ROOMS[0]; }

  /** Left and right echo samples for a room. Pure and repeatable. */
  function impulse(room, rate) {
    var length = Math.max(1, Math.ceil(rate * room.seconds)), seed = 20261;
    function random() { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; }
    return [0, 1].map(function (side) {
      var out = new Float32Array(length), low = 0;
      for (var i = Math.floor(room.early[0] * rate); i < length; i++) {
        var t = i / rate, keep = Math.min(.97, room.dark * (.35 + t / room.seconds));
        low = low * keep + random() * (1 - keep);
        out[i] = low * Math.exp(-6.9 * t / room.seconds) / Math.sqrt((1 - keep) / (1 + keep));
      }
      room.early.forEach(function (t, n) { out[Math.min(length - 1, Math.floor((t + side * .0013 * (n + 1)) * rate))] += (n % 2 ? -1 : 1) * 2.2 / (n + 1); });
      return out;
    });
  }

  var A = root.AudioKit, entry = null, filter = null, hall = null, wet = null, irs = {}, now = null, white = null;
  function input(id) {
    var c = A && A.context();
    if (!c) return null;
    if (!entry) {
      entry = c.createGain();
      filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 20000; filter.Q.value = .5;
      entry.connect(filter); filter.connect(A.output());
      // The echo skips the low end, so a big room never turns the bass to mud.
      var send = c.createBiquadFilter(); send.type = 'highpass'; send.frequency.value = 180;
      hall = c.createConvolver(); wet = c.createGain(); wet.gain.value = 0;
      filter.connect(send); send.connect(hall); hall.connect(wet); wet.connect(A.output());
      setRoom(now || id);
    }
    return entry;
  }
  function setRoom(id) {
    now = id;
    var c = A && A.peek(), room = roomOf(id);
    if (!c || !wet) return;
    if (room.seconds) {
      if (!irs[id]) {
        var sides = impulse(room, c.sampleRate);
        irs[id] = c.createBuffer(2, sides[0].length, c.sampleRate);
        sides.forEach(function (d, i) { irs[id].getChannelData(i).set(d); });
      }
      if (hall.buffer !== irs[id]) hall.buffer = irs[id];
    }
    wet.gain.setTargetAtTime(room.wet, c.currentTime, .03);
  }
  function wah(covered) {
    var c = A && A.peek();
    if (c && filter) { filter.frequency.setTargetAtTime(covered ? 620 : 20000, c.currentTime, covered ? .025 : .05); filter.Q.setTargetAtTime(covered ? 3 : .5, c.currentTime, .03); }
  }

  function noise(c) {
    if (!white) {
      white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      for (var d = white.getChannelData(0), i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource();
    s.buffer = white; s.loop = true;
    return s;
  }
  // [filter, start Hz, end Hz, Q, level, seconds]
  var TOUCHES = {
    squeak: ['bandpass', 1900, 3300, 7, .05, .11], pick: ['bandpass', 3800, 2600, 1.2, .12, .014], knock: ['lowpass', 420, 160, 1, .5, .1],
    key: ['bandpass', 1500, 900, 1.5, .25, .022], buzz: ['bandpass', 3400, 2900, 2.5, .7, .5]
  };
  function touch(kind, level, hz) {
    var c = A && A.context(), T = TOUCHES[kind], out = input();
    if (!c || !out) return;
    var t = c.currentTime, n = noise(c), f = c.createBiquadFilter(), g = c.createGain(), last = g, nodes = [n, f, g], extra = null;
    f.type = T[0]; f.frequency.setValueAtTime(T[1], t); f.frequency.exponentialRampToValueAtTime(T[2], t + T[5]); f.Q.value = T[3];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(T[4] * (level == null ? 1 : level), t + (kind === 'squeak' ? .03 : .002));
    g.gain.exponentialRampToValueAtTime(.0001, t + T[5]);
    n.connect(f); f.connect(g);
    if (kind === 'buzz') {          // a bottle cap rattles once per swing of the tine
      last = c.createGain(); last.gain.value = 0; extra = c.createOscillator(); extra.type = 'sawtooth'; extra.frequency.value = hz || 200;
      g.connect(last); extra.connect(last.gain); extra.start(t); extra.stop(t + T[5]); nodes.push(last, extra);
    } else if (kind === 'knock') {  // the hollow body answers with its own low note
      extra = c.createOscillator(); extra.frequency.setValueAtTime(128, t); extra.frequency.exponentialRampToValueAtTime(98, t + .12);
      var body = c.createGain(); body.gain.setValueAtTime(.5 * (level || 1), t); body.gain.exponentialRampToValueAtTime(.0001, t + .2);
      extra.connect(body); body.connect(out); extra.start(t); extra.stop(t + .21); nodes.push(extra, body);
    }
    last.connect(out);
    n.start(t, Math.random()); n.stop(t + Math.max(T[5], kind === 'knock' ? .22 : 0) + .01);
    n.onended = function () { nodes.forEach(function (x) { x.disconnect(); }); };
  }

  // [centre Hz, Q, level at full effort]: rosin on a string, air past a reed, air across a flute
  var AIR = { bow: [3600, .5, .012], reed: [1500, .5, .018], air: [2300, .5, .05], brass: [1100, .6, .02] };
  function air(kind) {
    var c = A && A.context(), K = AIR[kind], out = input();
    if (!c || !K || !out) return null;
    var n = noise(c), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = K[0]; f.Q.value = K[1]; g.gain.value = 0;
    n.connect(f); f.connect(g); g.connect(out); n.start(c.currentTime, Math.random());
    n.onended = function () { [n, f, g].forEach(function (x) { x.disconnect(); }); };
    return {
      set: function (p) { g.gain.setTargetAtTime(K[2] * p, c.currentTime, .02); },
      stop: function () { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .02); n.stop(c.currentTime + .15); }
    };
  }

  root.JamSound = { ROOMS: ROOMS, impulse: impulse, input: input, setRoom: setRoom, wah: wah, touch: touch, air: air };
  if (typeof module === 'object' && module.exports) module.exports = root.JamSound;
})(typeof window !== 'undefined' ? window : globalThis);
