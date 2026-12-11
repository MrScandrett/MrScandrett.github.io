/* Drum mic studio: top-down & front-height kit map with real-time Web Audio
 * multi-mic auditioning, cardioid polar aiming, mono/phase & polarity (Ø)
 * checks, tom gating, and 3 Soundcheck troubleshooting challenges.
 * Markup lives in drums.html (#drMicMap); audio uses DrumEngine + AudioKit. */
(function () {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';
  var SPEED_OF_SOUND_CM_PER_S = 34300;
  var FLOOR_Y = 282;
  var PX_PER_M = 120;
  var SNARE = [238, 306];
  var SNARE_ELEV = [238, 194];
  var HAT = [148, 262];

  var DRUMS = {
    kick:   { x: 300, y: 215, z: 0.34, ex: 300, ey: 244, label: 'Kick' },
    snare:  { x: 238, y: 306, z: 0.72, ex: 238, ey: 203, label: 'Snare' },
    hat:    { x: 148, y: 262, z: 1.05, ex: 148, ey: 160, label: 'Hi-hat' },
    tomHi:  { x: 262, y: 190, z: 0.98, ex: 262, ey: 179, label: 'Tom 1' },
    tomMid: { x: 338, y: 190, z: 0.98, ex: 340, ey: 177, label: 'Tom 2' },
    tomLo:  { x: 420, y: 300, z: 0.74, ex: 420, ey: 210, label: 'Floor tom' },
    crash:  { x: 190, y: 150, z: 1.32, ex: 190, ey: 120, label: 'Crash' },
    ride:   { x: 430, y: 175, z: 1.26, ex: 430, ey: 128, label: 'Ride' }
  };
  var DRUM_KEYS = Object.keys(DRUMS);

  var MICS = {
    front: {
      name: 'One mic in front', model: 'ldc', x: 300, y: 62, z: 1.25, aim: [300, 250], high: true,
      elevX: 300, elevAim: [300, 205], depthTag: '1.5 m out',
      type: 'Condenser / Dynamic', phantom: false, heightLabel: '1.25 m high · 1.5 m in front', pan: 0,
      where: 'About 1 to 2 metres in front of the kick drum, at about the drummer’s chest height, pointed at the snare.',
      mic: 'Any decent cardioid. A phone voice memo works too.',
      why: 'One mic hears the kit the way a listener in the room does. Moving it is the only mixing you can do, so walk it closer for more punch and farther back for more room.',
      watch: 'The kick usually sounds weak and the cymbals loud. Lower the mic toward the kick, or ask the drummer to play the cymbals softer.'
    },
    kick: {
      name: 'Kick drum', model: 'kick', x: 300, y: 150, z: 0.28, aim: [300, 230],
      elevX: 330, elevAim: [312, 252],
      type: 'Dynamic', phantom: false, heightLabel: '28 cm high · front head / port', pan: 0,
      where: 'Just outside the front head, pointing at the beater. Through the port hole and inside the drum gives more “click”; out near the head gives more boom.',
      mic: 'A large-diaphragm dynamic kick mic (big, low-frequency capsule). It has to survive very loud, very low sound.',
      why: 'The kick is the heartbeat of the mix and the overheads hardly hear its low end.',
      watch: 'Air from the port can thump the capsule. Aim slightly off the hole, and listen to the same kick pattern each time you move it.'
    },
    snare: {
      name: 'Snare (top)', model: 'dynamic', x: 209, y: 292, z: 0.80, aim: [238, 306],
      elevX: 212, elevAim: [238, 194],
      type: 'Dynamic', phantom: false, heightLabel: '4 cm above rim', pan: -0.18,
      where: 'Two to five centimetres above the rim, angled down toward the centre of the head, where the stick lands.',
      mic: 'A cardioid dynamic (the classic SM57 type). It shrugs off stick hits and very loud sound.',
      why: 'The snare is the backbeat. A close mic gives the crack and lets you balance it against the rest of the kit.',
      watch: 'Point the back of the mic (its quiet side) at the hi-hat to cut spill, and keep it clear of the sticks. A drummer will hit a mic that is in the way.'
    },
    snareBottom: {
      name: 'Snare (bottom)', model: 'dynamic', x: 252, y: 330, z: 0.48, aim: [238, 306], under: true,
      elevX: 250, elevAim: [238, 214],
      type: 'Dynamic / Condenser', phantom: false, heightLabel: 'Under snare · aimed up', pan: -0.18,
      where: 'Under the snare, aimed up at the wires (the snares).',
      mic: 'A small cardioid dynamic or condenser.',
      why: 'The top mic hears the stick; this one hears the sizzle of the wires.',
      watch: 'It faces the opposite way from the top mic, so when the top head moves down, toward the bottom mic, the two signals cancel. Flip its polarity (Ø) and keep whichever setting sounds fuller in mono.'
    },
    tom1: {
      name: 'Rack tom 1', model: 'dynamic', x: 236, y: 152, z: 1.06, aim: [262, 186],
      elevX: 252, elevAim: [262, 166],
      type: 'Dynamic', phantom: false, heightLabel: '4 cm above rim', pan: -0.22,
      where: 'A few centimetres above the rim on the audience side, angled toward the centre.',
      mic: 'A cardioid dynamic, or a small clip-on drum mic.',
      why: 'Toms only play in fills, but those fills need to be heard clearly.',
      watch: 'Between fills a tom mic only collects cymbals and snare. Many engineers turn tom mics down (or gate them) when the toms aren’t playing.'
    },
    tom2: {
      name: 'Rack tom 2', model: 'dynamic', x: 364, y: 152, z: 1.08, aim: [338, 186],
      elevX: 350, elevAim: [340, 162],
      type: 'Dynamic', phantom: false, heightLabel: '4 cm above rim', pan: 0.16,
      where: 'Same as rack tom 1: above the rim, angled toward the centre, out of the drummer’s way.',
      mic: 'A cardioid dynamic or clip-on drum mic.',
      why: 'Each tom gets its own mic so a fill can travel across the stereo picture.',
      watch: 'Check the ride and crash aren’t right behind the mic’s front. Turn it until they sit in its quiet side.'
    },
    floor: {
      name: 'Floor tom', model: 'dynamic', x: 462, y: 268, z: 0.84, aim: [420, 300],
      elevX: 454, elevAim: [420, 190],
      type: 'Dynamic', phantom: false, heightLabel: '5 cm above rim', pan: 0.56,
      where: 'Above the rim on the outside of the kit, angled toward the centre.',
      mic: 'A cardioid dynamic or clip-on drum mic.',
      why: 'The floor tom is the deepest tom and the end point of most fills.',
      watch: 'It rings for a long time. If the mic makes it boom too much, move the mic farther toward the rim, or tune the drum.'
    },
    hat: {
      name: 'Hi-hat', model: 'pencil', x: 120, y: 276, z: 1.24, aim: [148, 262], high: true,
      elevX: 132, elevAim: [148, 158],
      type: 'Condenser', phantom: true, heightLabel: '12 cm above top cymbal', pan: -0.58,
      where: 'Ten to fifteen centimetres above the top cymbal, pointing down at the area between the bell and the edge, aimed away from the snare.',
      mic: 'A small-diaphragm condenser (pencil mic). It catches the fast, bright detail.',
      why: 'The overheads hear the hat, but often not clearly enough for busy patterns.',
      watch: 'Don’t point it at the edge: every time the hat closes it puffs air. Use the mic’s pad switch if it distorts.'
    },
    ohLeft: {
      name: 'Overhead (left)', model: 'pencil', x: 140, y: 206, z: 1.92, aim: [238, 306], high: true, pair: 'ohRight',
      elevX: 165, elevAim: [238, 194],
      type: 'Condenser', phantom: true, heightLabel: '1.9 m high · matched distance', pan: -0.68,
      where: 'About 60 to 90 cm above the cymbals, over the hi-hat and crash side.',
      mic: 'One of a matched pair of small-diaphragm condensers (they need 48 V phantom power).',
      why: 'The overheads are the kit. Get these sounding good first, then use the close mics to add punch.',
      watch: 'Measure from the centre of the snare to each overhead with a mic cable. Make both lengths match, or the snare arrives at the two mics at different times and sounds thin.'
    },
    ohRight: {
      name: 'Overhead (right)', model: 'pencil', x: 366, y: 250, z: 1.92, aim: [238, 306], high: true, pair: 'ohLeft',
      elevX: 356, elevAim: [238, 194],
      type: 'Condenser', phantom: true, heightLabel: '1.9 m high · matched distance', pan: 0.68,
      where: 'About 60 to 90 cm above the cymbals, over the toms on the ride side, the same distance from the snare as the left one.',
      mic: 'The other mic of the matched small-diaphragm condenser pair.',
      why: 'Two overheads, panned left and right, give the kit its width.',
      watch: 'Same distance from the snare as the left overhead. Then sum to mono and listen: the snare should stay solid, not hollow.'
    },
    gjTop: {
      name: 'Overhead 1 (over the snare)', model: 'ldc', x: 238, y: 306, z: 1.72, boom: [-0.55, -0.83], high: true, pair: 'gjSide',
      elevX: 238, elevAim: [238, 194],
      type: 'Condenser', phantom: true, heightLabel: '1.0 m straight above snare', pan: -0.45,
      where: 'About 1 metre straight above the snare, pointing down at it, so it hears the snare, toms and hi-hat evenly.',
      mic: 'A condenser: large- or small-diaphragm.',
      why: 'This is the Glyn Johns method, named after the engineer who recorded the Who, Led Zeppelin and the Rolling Stones. Two overheads plus kick and snare make a full, natural kit.',
      watch: 'Measure from the snare centre to both overheads with a mic cable. The two lengths must match.'
    },
    gjSide: {
      name: 'Overhead 2 (beside the floor tom)', model: 'ldc', x: 492, y: 318, z: 0.78, aim: [238, 306], high: true, pair: 'gjTop',
      elevX: 492, elevAim: [238, 194],
      type: 'Condenser', phantom: true, heightLabel: '1.0 m from snare · beside floor tom', pan: 0.52,
      where: 'Just above the floor tom rim on the drummer’s right, pointing across the kit toward the snare and hi-hat.',
      mic: 'The same kind of condenser as Overhead 1.',
      why: 'It hears the kit from the side, so with Overhead 1 it makes a wide stereo picture.',
      watch: 'Keep it the same distance from the snare as Overhead 1, and keep it low enough that it doesn’t just hear the ride.'
    },
    room: {
      name: 'Room mic', model: 'ldc', x: 300, y: 36, z: 1.50, aim: [300, 250], high: true,
      elevX: 300, elevAim: [300, 200], depthTag: '3 m out',
      type: 'Condenser', phantom: true, heightLabel: '1.5 m high · 2–4 m out', pan: 0,
      where: 'Two to four metres in front of the kit, in the room. Try a few spots by walking around and listening.',
      mic: 'A condenser (it is far away, so it needs to be sensitive).',
      why: 'It records the room’s sound: the size and the echo that make a kit feel real.',
      watch: 'In a small, boxy room it can sound worse, not better. Leave it out, or keep it low in the mix.'
    }
  };

  var SETUPS = {
    one: { label: '1 mic', mics: ['front'], lines: [],
      note: 'The simplest kit recording. Good for practice, demos and hearing how the drums balance on their own.' },
    two: { label: '2 mics', mics: ['kick', 'gjTop'], lines: [],
      note: 'One overhead hears the whole kit, the kick mic adds the low end it misses. A great start for a school band.' },
    four: { label: '4 mics (Glyn Johns)', mics: ['kick', 'snare', 'gjTop', 'gjSide'], lines: [['gjTop', 'gjSide']],
      note: 'A classic studio method: one overhead 1 m above the snare, one 1 m away beside the floor tom. Match both cable distances to the snare so it stays solid in mono.' },
    full: { label: 'Close-mic’d kit', mics: ['kick', 'snare', 'snareBottom', 'tom1', 'tom2', 'floor', 'hat', 'ohLeft', 'ohRight', 'room'], lines: [['ohLeft', 'ohRight']],
      note: 'One mic for every drum, plus overheads and a room mic: ten channels on the mixer. Listen for spill between mics, phase in mono, and snare-bottom polarity (Ø).' }
  };
  var ORDER = ['one', 'two', 'four', 'full'];

  // Two-bar (32 sixteenth-note) audition patterns at 96 BPM.
  var PATTERNS = {
    groove: [
      ['kick', 'hat'], [], ['hat'], [], ['snare', 'hat'], [], ['hat'], ['kick'],
      ['kick', 'hat'], [], ['hat'], [], ['snare', 'hat'], [], ['ohat'], [],
      ['kick', 'ride'], [], ['ride'], [], ['snare', 'ride'], [], ['ride'], ['kick'],
      ['tomHi'], ['tomHi'], ['tomMid'], ['tomMid'], ['tomLo'], [], ['tomLo'], []
    ],
    snarehat: [
      ['kick', 'hat'], [], ['hat'], [], ['snare', 'hat'], [], ['hat'], [],
      ['kick', 'hat'], [], ['hat'], [], ['snare', 'hat'], [], ['hat'], [],
      ['kick', 'hat'], [], ['hat'], [], ['snare', 'hat'], [], ['hat'], ['kick'],
      ['kick', 'hat'], [], ['hat'], [], ['snare', 'hat'], [], ['hat'], []
    ]
  };
  var STEP_SEC = 60 / 96 / 4; // 96 BPM sixteenths

  var CHALLENGES = [
    {
      id: 'phase',
      label: '1. Thin snare in mono',
      goal: 'Overhead 2 is 38 cm farther from the snare than Overhead 1, causing comb filtering in mono. Match the overhead distance (within 4 cm).',
      solvedText: 'Solved! Both overheads match distance to the snare, so the mono sum snaps back into focus.'
    },
    {
      id: 'spill',
      label: '2. Too much hi-hat in snare',
      goal: 'The snare top mic is aimed straight toward the hi-hat. Soloed on snare, rotate it until its quiet back side points at the hi-hat (within ±18°).',
      solvedText: 'Solved! The cardioid null now faces the hi-hat, cutting spill while keeping the snare crack.'
    },
    {
      id: 'polarity',
      label: '3. Weak snare with bottom mic',
      goal: 'The snare top and bottom mics face opposite ways and cancel each other’s low end. Flip the bottom mic’s polarity (Ø) to bring the body back.',
      solvedText: 'Solved! Flipping polarity (Ø) puts top and bottom snare mics back in phase.'
    }
  ];

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }

  function html(tag, cls, text, parent) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function init() {
    var root = document.getElementById('drMicMap');
    if (!root) return;

    var topSvg = root.querySelector('[data-mic-svg="top"]');
    var sideSvg = root.querySelector('[data-mic-svg="side"]');
    var hitLayer = topSvg && topSvg.querySelector('[data-hit-layer]');
    var polarLayer = topSvg && topSvg.querySelector('[data-polar-layer]');
    var micLayer = topSvg && topSvg.querySelector('[data-mic-layer]');
    var sideHitLayer = sideSvg && sideSvg.querySelector('[data-side-hit-layer]');
    var sidePolarLayer = sideSvg && sideSvg.querySelector('[data-side-polar-layer]');
    var sideMicLayer = sideSvg && sideSvg.querySelector('[data-side-mic-layer]');

    var picker = root.querySelector('[data-mic-setups]');
    var list = root.querySelector('[data-mic-list]');
    var card = root.querySelector('[data-mic-card]');
    var note = root.querySelector('[data-mic-note]');
    var caption = root.querySelector('[data-mic-caption]');

    var playBtn = root.querySelector('[data-mic-play]');
    var patternSel = root.querySelector('[data-mic-pattern]');
    var modeBtns = Array.prototype.slice.call(root.querySelectorAll('[data-mic-mode]'));
    var monoBtn = root.querySelector('[data-mic-mono]');
    var resetBtn = root.querySelector('[data-mic-reset]');
    var viewBtns = Array.prototype.slice.call(root.querySelectorAll('[data-mic-view]'));
    var polarCheck = root.querySelector('[data-mic-polar]');
    var challengeBar = root.querySelector('[data-mic-challenge-bar]');
    var challengeList = root.querySelector('[data-mic-challenge-list]');

    if (!topSvg || !micLayer || !picker || !list || !card) return;

    var state = {
      setup: 'four',
      current: 'gjTop',
      view: 'top',
      showPolar: true,
      playing: false,
      pattern: 'groove',
      listenMode: 'mix',
      mono: false,
      muted: {},
      snareAngleDeg: 0,
      snareBottomFlip: true,
      ohOffsetCm: 0,
      kickDepth: 45,
      tomGate: false,
      activeChallenge: null,
      solved: {}
    };

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ----------------------------------------------------------- geometry */
    function snareGeom() {
      var base = Math.atan2(HAT[1] - SNARE[1], HAT[0] - SNARE[0]);
      var a = base + (state.snareAngleDeg * Math.PI) / 180;
      var x = SNARE[0] + Math.cos(a) * 33;
      var y = SNARE[1] + Math.sin(a) * 33;
      return { x: x, y: y, aim: [SNARE[0], SNARE[1]] };
    }

    function micGeom(id) {
      var m = MICS[id];
      var x = m.x, y = m.y, z = m.z, aim = m.aim;
      var ex = m.elevX, ey = FLOOR_Y - z * PX_PER_M, eAim = m.elevAim;
      if (id === 'snare') {
        var sg = snareGeom();
        x = sg.x; y = sg.y; aim = sg.aim;
        ex = 212 + (state.snareAngleDeg / 90) * 18;
      } else if (id === 'ohRight' || id === 'gjSide') {
        var shift = (state.ohOffsetCm / 45) * 24;
        var dx = x - SNARE[0], dy = y - SNARE[1], d = Math.hypot(dx, dy) || 1;
        x += (dx / d) * shift;
        y += (dy / d) * shift;
        ex = clamp(ex + shift * 0.7, 340, 540);
      } else if (id === 'kick') {
        var depthShift = (state.kickDepth / 100) * 26;
        y += depthShift;
        ex = 334 - (state.kickDepth / 100) * 14;
        ey = FLOOR_Y - (0.24 + (state.kickDepth / 100) * 0.03) * PX_PER_M;
      }
      var vx = m.boom ? -m.boom[0] : (aim[0] - x);
      var vy = m.boom ? -m.boom[1] : (aim[1] - y);
      var vLen = Math.hypot(vx, vy) || 1;
      return {
        x: x, y: y, z: z, aim: aim,
        ux: vx / vLen, uy: vy / vLen,
        ex: ex, ey: ey, elevAim: eAim,
        model: m.model || 'dynamic',
        boom: m.boom, high: m.high, under: m.under, depthTag: m.depthTag
      };
    }

    // Cardioid polar sensitivity (0.10 rear floor .. 1.00 on-axis) to a drum in 2D/3D.
    function cardioidToDrum(micId, drumKey) {
      var g = micGeom(micId);
      var d = DRUMS[drumKey];
      var distPx = Math.hypot(d.x - g.x, d.y - g.y);
      var distZ = (d.z - g.z) * 140;
      var dist3 = Math.hypot(distPx, distZ);

      var cosTheta = 1;
      if (g.boom) {
        // Overhead pointing straight down: angle comes from vertical vs horizontal offset.
        cosTheta = dist3 > 0 ? clamp(Math.abs(d.z - g.z) * 140 / dist3, 0.25, 1) : 1;
      } else {
        var tx = d.x - g.x, ty = d.y - g.y, tLen = Math.hypot(tx, ty);
        if (tLen > 1) cosTheta = clamp((g.ux * tx + g.uy * ty) / tLen, -1, 1);
      }
      var pattern = 0.5 + 0.5 * cosTheta;
      var polar = Math.max(0.08, pattern);
      return { dist: dist3, polar: polar, cosTheta: cosTheta };
    }

    function snareHatBleedDb() {
      var c = cardioidToDrum('snare', 'hat');
      var db = 20 * Math.log10(c.polar);
      return Math.round(db);
    }

    /* ----------------------------------------------------------- Web Audio */
    var audio = null;
    var timer = null;
    var nextStepTime = 0;
    var stepIndex = 0;
    var rafId = null;
    var micLevels = {};
    var sendWeights = {}; // micId -> { drumKey: weight }
    var stopRegistered = false;

    function getPageVolume() {
      var volIn = document.getElementById('drVolume');
      return volIn ? Number(volIn.value) / 100 : 0.7;
    }

    function ensureAudio() {
      if (audio) {
        if (audio.ctx.state === 'suspended') audio.ctx.resume();
        return audio;
      }
      var AK = window.AudioKit;
      var AC = window.AudioContext || window.webkitAudioContext;
      if ((!AK || !AK.context) && !AC) return null;
      if (!window.DrumEngine) return null;

      var ctx = AK && AK.context ? AK.context() : new AC();
      if (!ctx) return null;
      if (ctx.state === 'suspended') ctx.resume();

      if (AK && AK.onStop && !stopRegistered) {
        AK.onStop(stopPlayback);
        stopRegistered = true;
      }

      var master = ctx.createGain();
      master.gain.value = 0.85 * getPageVolume();
      var dest = (AK && AK.output && AK.output()) || ctx.destination;
      master.connect(dest);

      var volIn = document.getElementById('drVolume');
      if (volIn) {
        volIn.addEventListener('input', function () {
          if (audio) audio.master.gain.setTargetAtTime(0.85 * getPageVolume(), audio.ctx.currentTime, 0.02);
        });
      }

      // Stereo & Mono summing buses so mono phase check is sample-accurate.
      var stereoBus = ctx.createGain();
      var monoCollapse = ctx.createGain();
      monoCollapse.channelCount = 1;
      monoCollapse.channelCountMode = 'explicit';
      monoCollapse.channelInterpretation = 'speakers';
      var stereoGate = ctx.createGain();
      var monoGate = ctx.createGain();
      stereoBus.connect(stereoGate);
      stereoGate.connect(master);
      stereoBus.connect(monoCollapse);
      monoCollapse.connect(monoGate);
      monoGate.connect(master);

      // Room convolver (0.65 s natural room decay).
      var roomVerb = ctx.createConvolver();
      var rLen = Math.floor(ctx.sampleRate * 0.65);
      var imp = ctx.createBuffer(2, rLen, ctx.sampleRate);
      for (var c = 0; c < 2; c++) {
        var ch = imp.getChannelData(c);
        for (var i = 0; i < rLen; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rLen, 2.8);
      }
      roomVerb.buffer = imp;
      var roomPreDelay = ctx.createDelay(0.05);
      roomPreDelay.delayTime.value = 0.011;
      var roomIn = ctx.createGain();
      roomIn.connect(roomPreDelay);
      roomPreDelay.connect(roomVerb);

      // 8 dry drum buses, each with its own DrumEngine instance.
      var drumBuses = {};
      var kits = {};
      DRUM_KEYS.forEach(function (dk) {
        var b = ctx.createGain();
        b.gain.value = 1;
        drumBuses[dk] = b;
        kits[dk] = window.DrumEngine.create(ctx, b);
        b.connect(roomIn);
      });

      // Split kick into sub-boom & beater-click paths for the Kick depth slider.
      var kickLow = ctx.createBiquadFilter();
      kickLow.type = 'lowpass'; kickLow.frequency.value = 180;
      var kickClick = ctx.createBiquadFilter();
      kickClick.type = 'highpass'; kickClick.frequency.value = 1400;
      drumBuses.kick.connect(kickLow);
      drumBuses.kick.connect(kickClick);

      // 13 mic channels.
      var channels = {};
      Object.keys(MICS).forEach(function (micId) {
        var m = MICS[micId];
        var sum = ctx.createGain();
        var eq = ctx.createBiquadFilter();
        eq.type = 'highpass'; eq.frequency.value = 30;
        var extraFilter = ctx.createBiquadFilter();
        extraFilter.type = 'allpass';
        var delay = ctx.createDelay(0.06);
        delay.delayTime.value = 0;
        var polarity = ctx.createGain();
        polarity.gain.value = 1;
        var gateGain = ctx.createGain();
        gateGain.gain.value = 1;
        var fader = ctx.createGain();
        fader.gain.value = 0;
        var panner = ctx.createStereoPanner();
        panner.pan.value = m.pan || 0;

        if (micId === 'snareBottom') {
          eq.type = 'highpass'; eq.frequency.value = 160;
          extraFilter.type = 'highshelf'; extraFilter.frequency.value = 3600; extraFilter.gain.value = 7;
        } else if (micId === 'ohLeft' || micId === 'ohRight' || micId === 'gjTop' || micId === 'gjSide') {
          eq.type = 'highpass'; eq.frequency.value = 95;
        } else if (micId === 'front') {
          eq.type = 'highpass'; eq.frequency.value = 120;
          extraFilter.type = 'highshelf'; extraFilter.frequency.value = 5000; extraFilter.gain.value = 2.5;
        } else if (micId === 'room') {
          eq.type = 'lowpass'; eq.frequency.value = 6500;
        }

        sum.connect(eq);
        eq.connect(extraFilter);
        extraFilter.connect(delay);
        delay.connect(polarity);
        polarity.connect(gateGain);
        gateGain.connect(fader);
        fader.connect(panner);
        panner.connect(stereoBus);

        var sends = {};
        DRUM_KEYS.forEach(function (dk) {
          var s = ctx.createGain();
          s.gain.value = 0;
          drumBuses[dk].connect(s);
          s.connect(sum);
          sends[dk] = s;
        });

        var kickLowSend = null, kickClickSend = null;
        if (micId === 'kick') {
          kickLowSend = ctx.createGain();
          kickClickSend = ctx.createGain();
          kickLow.connect(kickLowSend);
          kickClick.connect(kickClickSend);
          kickLowSend.connect(sum);
          kickClickSend.connect(sum);
        }

        var roomSend = ctx.createGain();
        roomSend.gain.value = micId === 'room' ? 0.55 : (micId === 'front' ? 0.30 : (m.high ? 0.14 : 0.02));
        roomVerb.connect(roomSend);
        roomSend.connect(sum);

        channels[micId] = {
          sum: sum, delay: delay, polarity: polarity, gateGain: gateGain,
          fader: fader, panner: panner, sends: sends,
          kickLowSend: kickLowSend, kickClickSend: kickClickSend
        };
      });

      audio = {
        ctx: ctx, master: master, stereoGate: stereoGate, monoGate: monoGate,
        kits: kits, channels: channels
      };
      updateRouting();
      return audio;
    }

    function computeSendWeights(micId) {
      var w = {};
      if (micId === 'front') {
        w = { kick: 0.36, snare: 0.62, hat: 0.78, tomHi: 0.58, tomMid: 0.58, tomLo: 0.52, crash: 0.84, ride: 0.82 };
      } else if (micId === 'room') {
        w = { kick: 0.42, snare: 0.56, hat: 0.54, tomHi: 0.50, tomMid: 0.50, tomLo: 0.48, crash: 0.62, ride: 0.60 };
      } else if (micId === 'kick') {
        var depth = state.kickDepth / 100;
        w = { kick: 0.92, snare: 0.07, hat: 0.04, tomHi: 0.08, tomMid: 0.08, tomLo: 0.12, crash: 0.05, ride: 0.05 };
        w._kickLow = 1.25 - depth * 0.72;
        w._kickClick = 0.25 + depth * 1.15;
      } else if (micId === 'snare') {
        var hatCard = cardioidToDrum('snare', 'hat').polar;
        var hatSpill = 0.07 + Math.pow((hatCard - 0.08) / 0.92, 1.15) * 0.78;
        w = {
          kick: 0.08,
          snare: 0.98,
          hat: hatSpill,
          tomHi: 0.13,
          tomMid: 0.09,
          tomLo: 0.07,
          crash: 0.18,
          ride: 0.10
        };
      } else if (micId === 'snareBottom') {
        w = { kick: 0.04, snare: 0.72, hat: 0.12, tomHi: 0.06, tomMid: 0.04, tomLo: 0.05, crash: 0.06, ride: 0.05 };
      } else if (micId === 'tom1' || micId === 'tom2' || micId === 'floor') {
        var own = micId === 'tom1' ? 'tomHi' : (micId === 'tom2' ? 'tomMid' : 'tomLo');
        DRUM_KEYS.forEach(function (dk) {
          if (dk === own) w[dk] = 1.0;
          else {
            var info = cardioidToDrum(micId, dk);
            w[dk] = clamp((78 / Math.max(45, info.dist)) * info.polar * 0.42, 0.04, 0.34);
          }
        });
      } else if (micId === 'hat') {
        w = { kick: 0.04, snare: 0.22, hat: 0.95, tomHi: 0.08, tomMid: 0.05, tomLo: 0.04, crash: 0.28, ride: 0.08 };
      } else if (micId === 'ohLeft') {
        w = { kick: 0.36, snare: 0.72, hat: 0.72, tomHi: 0.66, tomMid: 0.56, tomLo: 0.44, crash: 0.85, ride: 0.48 };
      } else if (micId === 'ohRight') {
        w = { kick: 0.36, snare: 0.72, hat: 0.42, tomHi: 0.58, tomMid: 0.70, tomLo: 0.76, crash: 0.46, ride: 0.86 };
      } else if (micId === 'gjTop') {
        w = { kick: 0.44, snare: 0.82, hat: 0.66, tomHi: 0.68, tomMid: 0.62, tomLo: 0.48, crash: 0.76, ride: 0.54 };
      } else if (micId === 'gjSide') {
        w = { kick: 0.42, snare: 0.78, hat: 0.40, tomHi: 0.54, tomMid: 0.68, tomLo: 0.84, crash: 0.48, ride: 0.76 };
      }
      return w;
    }

    function updateRouting() {
      var activeMics = SETUPS[state.setup].mics;
      activeMics.forEach(function (id) { sendWeights[id] = computeSendWeights(id); });
      if (!audio) return;

      var ctx = audio.ctx;
      var t = ctx.currentTime;
      var tau = 0.015;

      audio.stereoGate.gain.setTargetAtTime(state.mono ? 0 : 1, t, tau);
      audio.monoGate.gain.setTargetAtTime(state.mono ? 1 : 0, t, tau);

      // Baseline alignment delay so overheads & close snare share coherent timing when matched.
      var BASE_OH_DELAY = 0.0029; // ~100 cm
      var extraDelay = Math.min(0.045, state.ohOffsetCm / SPEED_OF_SOUND_CM_PER_S);

      Object.keys(MICS).forEach(function (micId) {
        var ch = audio.channels[micId];
        var inSetup = activeMics.indexOf(micId) !== -1;
        var muted = !!state.muted[micId];
        var soloedOut = state.listenMode === 'solo' && micId !== state.current;
        var level = 0;

        if (inSetup && !muted && !soloedOut) {
          level = state.listenMode === 'solo' ? 1.1 : (activeMics.length === 1 ? 1.05 : 0.78);
          if (micId === 'snareBottom') level *= 0.78;
          if (micId === 'room') level *= 0.68;
          if (micId === 'hat') level *= 0.62;
        }
        ch.fader.gain.setTargetAtTime(level, t, tau);

        var w = sendWeights[micId] || computeSendWeights(micId);
        DRUM_KEYS.forEach(function (dk) {
          var val = w[dk] || 0;
          if (micId === 'kick' && dk === 'kick') val = 0; // handled by split low/click sends
          ch.sends[dk].gain.setTargetAtTime(val, t, tau);
        });

        if (micId === 'kick' && ch.kickLowSend && ch.kickClickSend) {
          ch.kickLowSend.gain.setTargetAtTime(w._kickLow || 0.9, t, tau);
          ch.kickClickSend.gain.setTargetAtTime(w._kickClick || 0.6, t, tau);
        }

        if (micId === 'snareBottom') {
          ch.polarity.gain.setTargetAtTime(state.snareBottomFlip ? 1 : -1, t, tau);
        }

        if (micId === 'gjTop' || micId === 'ohLeft') {
          ch.delay.delayTime.setTargetAtTime(BASE_OH_DELAY, t, tau);
        } else if (micId === 'gjSide' || micId === 'ohRight') {
          ch.delay.delayTime.setTargetAtTime(BASE_OH_DELAY + extraDelay, t, tau);
        } else if (micId === 'front') {
          ch.delay.delayTime.setTargetAtTime(0.0044, t, tau);
        } else if (micId === 'room') {
          ch.delay.delayTime.setTargetAtTime(0.009, t, tau);
        }

        if (micId === 'tom1' || micId === 'tom2' || micId === 'floor') {
          if (!state.tomGate) {
            ch.gateGain.gain.setTargetAtTime(1, t, 0.02);
          } else {
            ch.gateGain.gain.setTargetAtTime(0.06, t, 0.03);
          }
        }
      });
    }

    function openTomGate(drumKey, when) {
      if (!audio || !state.tomGate) return;
      var micId = drumKey === 'tomHi' ? 'tom1' : (drumKey === 'tomMid' ? 'tom2' : (drumKey === 'tomLo' ? 'floor' : null));
      if (!micId) return;
      var ch = audio.channels[micId];
      if (!ch) return;
      var g = ch.gateGain.gain;
      g.cancelScheduledValues(when);
      g.setTargetAtTime(1.0, when, 0.003);
      g.setTargetAtTime(0.06, when + 0.34, 0.08);
    }

    /* ----------------------------------------------------------- hit visuals & meters */
    function triggerHitVisual(drumKey, delaySec) {
      if (reduceMotion) return;
      setTimeout(function () {
        if (!state.playing || !root.isConnected) return;
        var d = DRUMS[drumKey];
        if (!d) return;
        var isCym = drumKey === 'hat' || drumKey === 'crash' || drumKey === 'ride';
        var activeSvg = state.view === 'top' ? topSvg : sideSvg;
        var visualEl = activeSvg && activeSvg.querySelector('[data-drum-visual="' + drumKey + '"]');
        if (visualEl) {
          visualEl.classList.add('is-struck');
          setTimeout(function () { visualEl.classList.remove('is-struck'); }, 150);
        }
        var targetLayer = state.view === 'top' ? hitLayer : sideHitLayer;
        if (!targetLayer) return;
        var hx = state.view === 'top' ? d.x : d.ex;
        var hy = state.view === 'top' ? d.y : d.ey;
        var ringCls = 'dr-mic-hit-ring' + (isCym ? ' is-cym' : '');
        var ring = el('circle', { cx: hx, cy: hy, r: isCym ? 16 : 13, class: ringCls }, targetLayer);
        var echo = el('circle', { cx: hx, cy: hy, r: isCym ? 11 : 9, class: ringCls + ' is-echo' }, targetLayer);
        requestAnimationFrame(function () {
          ring.classList.add('is-fade');
          echo.classList.add('is-fade');
        });
        setTimeout(function () {
          if (ring.parentNode) ring.parentNode.removeChild(ring);
          if (echo.parentNode) echo.parentNode.removeChild(echo);
        }, 420);
      }, Math.max(0, delaySec * 1000));
    }

    function bumpMeters(drumKey, delaySec) {
      setTimeout(function () {
        if (!state.playing || !root.isConnected) return;
        var active = SETUPS[state.setup].mics;
        active.forEach(function (micId) {
          if (state.muted[micId]) return;
          if (state.listenMode === 'solo' && micId !== state.current) return;
          var w = (sendWeights[micId] && sendWeights[micId][drumKey]) || 0;
          if (state.tomGate && (micId === 'tom1' || micId === 'tom2' || micId === 'floor')) {
            var own = micId === 'tom1' ? 'tomHi' : (micId === 'tom2' ? 'tomMid' : 'tomLo');
            if (drumKey !== own) w *= 0.08;
          }
          micLevels[micId] = Math.min(1, Math.max(micLevels[micId] || 0, w * 1.15));
        });
      }, Math.max(0, delaySec * 1000));
    }

    function meterLoop() {
      if (!state.playing) { rafId = null; return; }
      var bars = list.querySelectorAll('[data-mic-meter]');
      Array.prototype.forEach.call(bars, function (bar) {
        var id = bar.getAttribute('data-mic-meter');
        var v = micLevels[id] || 0;
        bar.style.transform = 'scaleX(' + v.toFixed(3) + ')';
        micLevels[id] = v * 0.86;
      });
      rafId = requestAnimationFrame(meterLoop);
    }

    function clearMeters() {
      micLevels = {};
      var bars = list.querySelectorAll('[data-mic-meter]');
      Array.prototype.forEach.call(bars, function (bar) {
        bar.style.transform = 'scaleX(0)';
      });
    }

    function scheduleTick() {
      if (!state.playing) return;
      if (!root.isConnected || root.offsetParent === null) { stopPlayback(); return; }
      var a = ensureAudio();
      if (!a) { stopPlayback(); return; }
      var pat = PATTERNS[state.pattern] || PATTERNS.groove;
      var now = a.ctx.currentTime;
      while (nextStepTime < now + 0.12) {
        var hits = pat[stepIndex % pat.length];
        for (var i = 0; i < hits.length; i++) {
          var voice = hits[i];
          var busKey = voice === 'ohat' ? 'hat' : voice;
          var kit = a.kits[busKey];
          if (kit) {
            var vel = (stepIndex % 4 === 0) ? 0.92 : 0.72;
            kit.hit(voice, nextStepTime, vel);
            openTomGate(busKey, nextStepTime);
            triggerHitVisual(busKey, nextStepTime - now);
            bumpMeters(busKey, nextStepTime - now);
          }
        }
        nextStepTime += STEP_SEC;
        stepIndex = (stepIndex + 1) % pat.length;
      }
      timer = setTimeout(scheduleTick, 35);
    }

    function startPlayback() {
      if (state.playing) return;
      if (window.AudioKit && window.AudioKit.stopAll) window.AudioKit.stopAll();
      var a = ensureAudio();
      if (!a) return;
      state.playing = true;
      if (window.AudioKit && window.AudioKit.notifyPlay) {
        window.AudioKit.notifyPlay({ source: 'drum-mic-map' });
      }
      stepIndex = 0;
      nextStepTime = a.ctx.currentTime + 0.04;
      updateRouting();
      syncTransportUI();
      scheduleTick();
      if (!rafId) rafId = requestAnimationFrame(meterLoop);
    }

    function stopPlayback() {
      if (!state.playing && !timer) return;
      state.playing = false;
      if (timer) { clearTimeout(timer); timer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (audio && audio.kits) {
        DRUM_KEYS.forEach(function (dk) {
          try { audio.kits[dk].stopAll(); } catch (_e) {}
        });
      }
      clearMeters();
      syncTransportUI();
    }

    /* ----------------------------------------------------------- SVG drawing */
    function drawPill(parent, x, y, text, cls, padX) {
      var px = padX || 7;
      var w = Math.max(36, text.length * 6.5 + px * 2);
      var h = 18;
      var g = el('g', { class: 'dr-mic-pill-grp' + (cls ? ' ' + cls : '') }, parent);
      el('rect', {
        x: (x - w / 2).toFixed(1),
        y: (y - h / 2).toFixed(1),
        width: w.toFixed(1),
        height: h,
        rx: 9,
        class: 'dr-mic-pill-bg'
      }, g);
      var t = el('text', { x: x.toFixed(1), y: (y + 3.6).toFixed(1), 'text-anchor': 'middle', class: 'dr-mic-pill-text' }, g);
      t.textContent = text;
      return g;
    }

    function drawPolarLobe(layer, cx, cy, ux, uy, fillUrl, nullUrl, R, bounds) {
      var baseAngle = Math.atan2(uy, ux);
      var pts = [];
      for (var deg = 0; deg < 360; deg += 6) {
        var a = (deg * Math.PI) / 180;
        var r = R * (0.5 + 0.5 * Math.cos(a));
        var worldA = baseAngle + a;
        pts.push((cx + r * Math.cos(worldA)).toFixed(1) + ',' + (cy + r * Math.sin(worldA)).toFixed(1));
      }
      el('polygon', {
        points: pts.join(' '),
        fill: 'url(#' + fillUrl + ')',
        class: 'dr-mic-polar-lobe'
      }, layer);

      // Subtle concentric sensitivity arc at 50% cardioid reach.
      var innerPts = [];
      for (var d2 = -90; d2 <= 90; d2 += 10) {
        var a2 = (d2 * Math.PI) / 180;
        var r2 = R * 0.62 * (0.5 + 0.5 * Math.cos(a2));
        var w2 = baseAngle + a2;
        innerPts.push((d2 === -90 ? 'M' : 'L') + (cx + r2 * Math.cos(w2)).toFixed(1) + ' ' + (cy + r2 * Math.sin(w2)).toFixed(1));
      }
      el('path', { d: innerPts.join(' '), class: 'dr-mic-polar-ring' }, layer);

      // On-axis aim vector sightline.
      el('line', {
        x1: cx.toFixed(1),
        y1: cy.toFixed(1),
        x2: (cx + ux * (R * 0.96)).toFixed(1),
        y2: (cy + uy * (R * 0.96)).toFixed(1),
        class: 'dr-mic-polar-axis'
      }, layer);

      // Rear rejection null wedge (±26° around 180° behind the capsule).
      var nullA = baseAngle + Math.PI;
      var spread = (26 * Math.PI) / 180;
      var nR = R * 1.07;
      var x1 = cx + nR * Math.cos(nullA - spread), y1 = cy + nR * Math.sin(nullA - spread);
      var x2 = cx + nR * Math.cos(nullA + spread), y2 = cy + nR * Math.sin(nullA + spread);
      el('path', {
        d: 'M' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' L' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
           ' A' + nR.toFixed(1) + ' ' + nR.toFixed(1) + ' 0 0 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z',
        fill: 'url(#' + nullUrl + ')',
        class: 'dr-mic-polar-null'
      }, layer);

      var lx = clamp(cx + R * 0.92 * Math.cos(nullA), bounds.minX, bounds.maxX);
      var ly = clamp(cy + R * 0.92 * Math.sin(nullA), bounds.minY, bounds.maxY);
      var badgeX = cx - ux * 18, badgeY = cy - uy * 18;
      if (Math.hypot(lx - badgeX, ly - badgeY) < 52) {
        var optA = {
          x: clamp(cx + R * 0.88 * Math.cos(nullA + 0.36), bounds.minX, bounds.maxX),
          y: clamp(cy + R * 0.88 * Math.sin(nullA + 0.36), bounds.minY, bounds.maxY)
        };
        var optB = {
          x: clamp(cx + R * 0.88 * Math.cos(nullA - 0.36), bounds.minX, bounds.maxX),
          y: clamp(cy + R * 0.88 * Math.sin(nullA - 0.36), bounds.minY, bounds.maxY)
        };
        var pick = Math.hypot(optA.x - badgeX, optA.y - badgeY) >= Math.hypot(optB.x - badgeX, optB.y - badgeY) ? optA : optB;
        lx = pick.x;
        ly = pick.y;
      }
      drawPill(layer, lx, ly, 'Quiet side', 'is-null', 7);
    }

    function drawPolar() {
      if (!polarLayer) return;
      while (polarLayer.firstChild) polarLayer.removeChild(polarLayer.firstChild);
      if (!state.showPolar || state.view !== 'top' || !state.current) return;
      var g = micGeom(state.current);
      if (g.boom) {
        // Overhead pointing straight down: show circular downward pickup field.
        el('circle', { cx: g.x, cy: g.y, r: 64, fill: 'url(#dmTop-polar-fill)', class: 'dr-mic-polar-lobe' }, polarLayer);
        el('circle', { cx: g.x, cy: g.y, r: 40, class: 'dr-mic-polar-ring' }, polarLayer);
        drawPill(polarLayer, g.x - 32, g.y + 74, 'Aimed straight down', 'is-polar', 8);
        return;
      }
      drawPolarLobe(polarLayer, g.x, g.y, g.ux, g.uy, 'dmTop-polar-fill', 'dmTop-null-fill', 106, {
        minX: 54, maxX: 546, minY: 24, maxY: 420
      });
    }

    function drawSidePolar() {
      if (!sidePolarLayer) return;
      while (sidePolarLayer.firstChild) sidePolarLayer.removeChild(sidePolarLayer.firstChild);
      if (!state.showPolar || state.view !== 'side' || !state.current) return;
      var g = micGeom(state.current);
      var dx = g.elevAim[0] - g.ex, dy = g.elevAim[1] - g.ey, len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len;
      drawPolarLobe(sidePolarLayer, g.ex, g.ey, ux, uy, 'dmSide-polar-fill', 'dmSide-null-fill', 84, {
        minX: 56, maxX: 522, minY: 22, maxY: 268
      });
    }

    function buildMicGraphic(grp, id, idx, x, y, ux, uy, opts) {
      var model = opts.model || 'dynamic';
      var angleDeg = (Math.atan2(uy, ux) * 180) / Math.PI;
      var bodyG = el('g', {
        class: 'dr-mic-hw',
        filter: opts.shadowId ? 'url(#' + opts.shadowId + ')' : ''
      }, grp);

      if (opts.topDownSuspended && opts.boom) {
        // Suspended overhead LDC seen looking straight down at its spider shockmount.
        var bx = opts.boom[0], by = opts.boom[1];
        el('line', {
          x1: x, y1: y,
          x2: (x + bx * 48).toFixed(1), y2: (y + by * 48).toFixed(1),
          class: 'dr-mic-boom'
        }, bodyG);
        el('circle', { cx: (x + bx * 48).toFixed(1), cy: (y + by * 48).toFixed(1), r: 3.5, class: 'dr-mic-knuckle' }, bodyG);
        el('circle', { cx: x, cy: y, r: 15, class: 'dr-mic-oh-halo' }, bodyG);
        el('circle', { cx: x, cy: y, r: 11.5, class: 'dr-mic-shockmount' }, bodyG);
        el('circle', { cx: x, cy: y, r: 7.5, class: 'dr-mic-cap-ldc' }, bodyG);
        el('circle', { cx: x, cy: y, r: 3.2, class: 'dr-mic-diaphragm' }, bodyG);
      } else {
        var rotG = el('g', {
          transform: 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + angleDeg.toFixed(1) + ')'
        }, bodyG);

        // Boom / clip mount arm extending behind the barrel.
        var armLen = opts.isHigh ? 42 : 30;
        el('line', { x1: -14, y1: 0, x2: -armLen, y2: 0, class: 'dr-mic-boom' }, rotG);
        if (opts.isHigh) {
          el('circle', { cx: -armLen, cy: 0, r: 2.8, class: 'dr-mic-knuckle' }, rotG);
          el('circle', { cx: 0, cy: 0, r: 14, class: 'dr-mic-oh-halo' }, rotG);
        }

        if (model === 'kick') {
          // Bulbous large-diaphragm kick dynamic + yoke bracket.
          el('path', { d: 'M-14 -8 L-5 -8 L-5 8 L-14 8', fill: 'none', class: 'dr-mic-yoke' }, rotG);
          el('rect', { x: -23, y: -5.2, width: 14, height: 10.4, rx: 3, class: 'dr-mic-barrel' }, rotG);
          el('ellipse', { cx: -2, cy: 0, rx: 8.5, ry: 7.2, class: 'dr-mic-grille' }, rotG);
          el('line', { x1: -6, y1: -5.5, x2: -6, y2: 5.5, class: 'dr-mic-collar' }, rotG);
          el('line', { x1: 1, y1: -4.2, x2: 1, y2: 4.2, class: 'dr-mic-grille-slot' }, rotG);
          el('line', { x1: 4, y1: -3, x2: 4, y2: 3, class: 'dr-mic-grille-slot' }, rotG);
        } else if (model === 'pencil') {
          // Slender small-diaphragm condenser pencil mic.
          el('rect', { x: -29, y: -3.2, width: 25, height: 6.4, rx: 2.5, class: 'dr-mic-barrel is-condenser' }, rotG);
          el('rect', { x: -16, y: -4.4, width: 5, height: 8.8, rx: 1.5, class: 'dr-mic-clip' }, rotG);
          el('rect', { x: -5, y: -3.2, width: 2.4, height: 6.4, class: 'dr-mic-brass-ring' }, rotG);
          el('rect', { x: -2.6, y: -3, width: 6.6, height: 6, rx: 1.8, class: 'dr-mic-grille' }, rotG);
          el('line', { x1: 0, y1: -2.5, x2: 0, y2: 2.5, class: 'dr-mic-grille-slot' }, rotG);
        } else if (model === 'ldc') {
          // Large-diaphragm studio condenser with spider shockmount.
          el('circle', { cx: -12, cy: 0, r: 9.2, class: 'dr-mic-shockmount' }, rotG);
          el('rect', { x: -24, y: -4.8, width: 17, height: 9.6, rx: 2.8, class: 'dr-mic-barrel is-condenser' }, rotG);
          el('rect', { x: -7, y: -5.2, width: 12.5, height: 10.4, rx: 4, class: 'dr-mic-grille is-ldc' }, rotG);
          el('circle', { cx: -0.5, cy: 0, r: 2.8, class: 'dr-mic-diaphragm' }, rotG);
        } else {
          // Classic SM57-style cardioid instrument dynamic.
          el('path', { d: 'M-27 -3.4 L-8 -4.4 L-8 4.4 L-27 3.4 Z', class: 'dr-mic-barrel' }, rotG);
          el('rect', { x: -19, y: -5, width: 5.5, height: 10, rx: 1.6, class: 'dr-mic-clip' }, rotG);
          el('rect', { x: -8, y: -5, width: 12, height: 10, rx: 2.5, class: 'dr-mic-grille' }, rotG);
          el('line', { x1: -5, y1: -4.6, x2: -5, y2: 4.6, class: 'dr-mic-collar' }, rotG);
          el('line', { x1: -1.5, y1: -4.2, x2: 2, y2: 4.2, class: 'dr-mic-grille-slot' }, rotG);
          el('line', { x1: 1.5, y1: -4.2, x2: -2, y2: 4.2, class: 'dr-mic-grille-slot' }, rotG);
        }
      }

      // Generous invisible pointer hit target centered on the capsule.
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 19, fill: 'transparent' }, grp);

      // Upright high-contrast channel number badge placed neatly at the clip collar.
      var bxPos, byPos;
      if (opts.topDownSuspended && opts.boom) {
        bxPos = x + opts.boom[0] * 18;
        byPos = y + opts.boom[1] * 18;
      } else {
        bxPos = x - ux * 18;
        byPos = y - uy * 18;
      }
      bxPos = clamp(bxPos, 16, 584);
      byPos = clamp(byPos, 16, (opts.maxY || 424));

      var badgeG = el('g', { class: 'dr-mic-badge-grp' }, grp);
      el('circle', { cx: bxPos.toFixed(1), cy: byPos.toFixed(1), r: 9.8, class: 'dr-mic-badge-bg' }, badgeG);
      var num = el('text', { x: bxPos.toFixed(1), y: (byPos + 3.8).toFixed(1), 'text-anchor': 'middle', class: 'dr-mic-num' }, badgeG);
      num.textContent = String(idx + 1);
      if (state.muted[id]) {
        el('line', {
          x1: (bxPos - 8).toFixed(1), y1: (byPos + 8).toFixed(1),
          x2: (bxPos + 8).toFixed(1), y2: (byPos - 8).toFixed(1),
          class: 'dr-mic-slash'
        }, badgeG);
      }
    }

    function drawTop() {
      while (micLayer.firstChild) micLayer.removeChild(micLayer.firstChild);
      var s = SETUPS[state.setup];
      var matchCls = state.ohOffsetCm <= 4 ? 'is-matched' : 'is-mismatch';

      s.lines.forEach(function (pair) {
        pair.forEach(function (id, idx) {
          var g = micGeom(id);
          var d = Math.hypot(g.x - SNARE[0], g.y - SNARE[1]);
          var cm = 100 + (idx === 1 ? state.ohOffsetCm : 0);
          if (d < 4) {
            drawPill(micLayer, g.x - 18, g.y - 54, cm + ' cm ↑', matchCls, 7);
            return;
          }
          el('line', { x1: SNARE[0], y1: SNARE[1], x2: g.x, y2: g.y, class: 'dr-mic-measure ' + matchCls }, micLayer);
          el('circle', { cx: SNARE[0], cy: SNARE[1], r: 3, class: 'dr-mic-measure-dot ' + matchCls }, micLayer);
          el('circle', { cx: g.x, cy: g.y, r: 3, class: 'dr-mic-measure-dot ' + matchCls }, micLayer);
          var mx = (SNARE[0] + g.x) / 2, my = (SNARE[1] + g.y) / 2 - 4;
          if (Math.hypot(mx - 300, my - 266) < 28) my += 22;
          drawPill(micLayer, mx, my, cm + ' cm', matchCls, 7);
        });
      });

      s.mics.forEach(function (id, i) {
        var g = micGeom(id);
        var cls = 'dr-mic' + (g.high ? ' is-high' : '') + (g.under ? ' is-under' : '') +
          (id === state.current ? ' is-on' : '') + (state.muted[id] ? ' is-muted' : '');
        var grp = el('g', { class: cls, 'data-mic': id, tabindex: '0', role: 'button', 'aria-label': (i + 1) + '. ' + MICS[id].name }, micLayer);
        buildMicGraphic(grp, id, i, g.x, g.y, g.ux, g.uy, {
          model: g.model,
          isHigh: g.high,
          topDownSuspended: !!g.boom,
          boom: g.boom,
          shadowId: g.high ? 'dmTop-sh-high' : 'dmTop-sh-ground',
          maxY: 424
        });
        grp.addEventListener('click', function () { select(id); });
        grp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); }
        });
      });
      drawPolar();
    }

    function drawSideStand(standX, micX, micY, knuckleY, subtle) {
      var st = el('g', { class: 'dr-mic-stand-grp' + (subtle ? ' is-subtle' : '') }, sideMicLayer);
      if (!subtle) {
        el('line', { x1: standX, y1: knuckleY, x2: standX, y2: FLOOR_Y - 4, class: 'dr-mic-stand-pole' }, st);
        el('line', { x1: standX, y1: FLOOR_Y - 18, x2: standX - 15, y2: FLOOR_Y, class: 'dr-mic-stand-leg' }, st);
        el('line', { x1: standX, y1: FLOOR_Y - 18, x2: standX + 15, y2: FLOOR_Y, class: 'dr-mic-stand-leg' }, st);
        el('circle', { cx: standX, cy: knuckleY, r: 3.2, class: 'dr-mic-knuckle' }, st);
        el('line', { x1: standX, y1: knuckleY, x2: micX, y2: micY, class: 'dr-mic-stand-boom' }, st);
      } else {
        el('line', { x1: standX, y1: micY + 12, x2: standX, y2: FLOOR_Y, class: 'dr-mic-stand-pole' }, st);
        el('line', { x1: standX - 12, y1: FLOOR_Y, x2: standX + 12, y2: FLOOR_Y, class: 'dr-mic-stand-leg' }, st);
      }
    }

    function drawSide() {
      if (!sideMicLayer) return;
      while (sideMicLayer.firstChild) sideMicLayer.removeChild(sideMicLayer.firstChild);
      var s = SETUPS[state.setup];
      var matchCls = state.ohOffsetCm <= 4 ? 'is-matched' : 'is-mismatch';

      if (state.setup === 'four') {
        var gTop = micGeom('gjTop'), gSide = micGeom('gjSide');
        var r = Math.hypot(gTop.ex - SNARE_ELEV[0], gTop.ey - SNARE_ELEV[1]);
        el('path', {
          d: 'M ' + gTop.ex + ' ' + gTop.ey + ' A ' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + (SNARE_ELEV[0] + r).toFixed(1) + ' ' + SNARE_ELEV[1],
          class: 'dr-elev-arc'
        }, sideMicLayer);
        el('line', { x1: SNARE_ELEV[0], y1: SNARE_ELEV[1], x2: gTop.ex, y2: gTop.ey, class: 'dr-mic-measure ' + matchCls }, sideMicLayer);
        el('line', { x1: SNARE_ELEV[0], y1: SNARE_ELEV[1], x2: gSide.ex, y2: gSide.ey, class: 'dr-mic-measure ' + matchCls }, sideMicLayer);
        drawPill(sideMicLayer, gTop.ex + 34, (gTop.ey + SNARE_ELEV[1]) / 2, '100 cm', matchCls, 7);
        drawPill(sideMicLayer, (SNARE_ELEV[0] + gSide.ex) / 2, SNARE_ELEV[1] - 14, (100 + state.ohOffsetCm) + ' cm', matchCls, 7);
      } else if (state.setup === 'full') {
        ['ohLeft', 'ohRight'].forEach(function (id, idx) {
          var gm = micGeom(id);
          el('line', { x1: SNARE_ELEV[0], y1: SNARE_ELEV[1], x2: gm.ex, y2: gm.ey, class: 'dr-mic-measure ' + matchCls }, sideMicLayer);
          drawPill(sideMicLayer, (SNARE_ELEV[0] + gm.ex) / 2, (SNARE_ELEV[1] + gm.ey) / 2 - 4, (100 + (idx === 1 ? state.ohOffsetCm : 0)) + ' cm', matchCls, 7);
        });
      }

      // Draw studio mic stands behind the mic bodies.
      s.mics.forEach(function (id) {
        var g = micGeom(id);
        if (id === 'ohLeft') drawSideStand(112, g.ex, g.ey, 62, false);
        else if (id === 'ohRight') drawSideStand(502, g.ex, g.ey, 62, false);
        else if (id === 'gjTop') drawSideStand(112, g.ex, g.ey, 68, false);
        else if (id === 'gjSide') drawSideStand(Math.min(542, g.ex + 28), g.ex, g.ey, 174, false);
        else if (id === 'hat') drawSideStand(92, g.ex, g.ey, 138, false);
        else if (id === 'kick') drawSideStand(358, g.ex, g.ey, 250, false);
        else if (id === 'front' || id === 'room') drawSideStand(g.ex, g.ex, g.ey, g.ey + 12, true);
      });

      s.mics.forEach(function (id, i) {
        var g = micGeom(id);
        var dx = g.elevAim[0] - g.ex, dy = g.elevAim[1] - g.ey, len = Math.hypot(dx, dy) || 1;
        var ux = dx / len, uy = dy / len;
        var cls = 'dr-mic' + (g.high ? ' is-high' : '') + (g.under ? ' is-under' : '') +
          (id === state.current ? ' is-on' : '') + (state.muted[id] ? ' is-muted' : '');
        var grp = el('g', { class: cls, 'data-mic': id, tabindex: '0', role: 'button', 'aria-label': (i + 1) + '. ' + MICS[id].name }, sideMicLayer);
        buildMicGraphic(grp, id, i, g.ex, g.ey, ux, uy, {
          model: g.model,
          isHigh: g.high,
          topDownSuspended: false,
          shadowId: 'dmSide-sh-soft',
          maxY: 304
        });
        if (g.depthTag) {
          drawPill(grp, g.ex + 46, g.ey, g.depthTag, 'is-depth', 7);
        }
        grp.addEventListener('click', function () { select(id); });
        grp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); }
        });
      });
      drawSidePolar();
    }

    function drawDiagrams() {
      drawTop();
      drawSide();
    }

    /* ----------------------------------------------------------- UI builders */
    function isDefaultTuning() {
      return state.snareAngleDeg === 0 &&
        state.snareBottomFlip === true &&
        state.ohOffsetCm === 0 &&
        state.kickDepth === 45 &&
        state.tomGate === false &&
        Object.keys(state.muted).every(function (k) { return !state.muted[k]; });
    }

    function syncTransportUI() {
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
        playBtn.innerHTML = state.playing ? '<span aria-hidden="true">■</span> Stop kit' : '<span aria-hidden="true">▶</span> Listen to kit';
      }
      if (patternSel) patternSel.value = state.pattern;
      modeBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-mic-mode') === state.listenMode ? 'true' : 'false');
      });
      if (monoBtn) {
        monoBtn.setAttribute('aria-pressed', state.mono ? 'true' : 'false');
        monoBtn.textContent = state.mono ? 'Mono (phase check)' : 'Stereo';
      }
      if (resetBtn) resetBtn.hidden = isDefaultTuning();
      viewBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-mic-view') === state.view ? 'true' : 'false');
      });
      if (topSvg && sideSvg) {
        if (state.view !== 'top') topSvg.setAttribute('hidden', '');
        else topSvg.removeAttribute('hidden');
        if (state.view !== 'side') sideSvg.setAttribute('hidden', '');
        else sideSvg.removeAttribute('hidden');
      }
      if (polarCheck) {
        polarCheck.checked = state.showPolar;
        polarCheck.disabled = false;
      }
      if (caption) {
        caption.textContent = state.view === 'top'
          ? 'Seen from above. Dynamic close mics hug each drum; dashed condenser badges hang overhead. The blue field shows pickup sensitivity and the amber wedge shows the cardioid quiet side.'
          : 'Front elevation (heights in metres). Overheads sit high on boom stands; close dynamics clip near each head, and snare bottom aims up at the wires.';
      }
    }

    function buildList() {
      list.innerHTML = '';
      var mics = SETUPS[state.setup].mics;
      var showMute = mics.length > 1;
      mics.forEach(function (id, i) {
        var wrap = html('div', 'dr-mic-item-wrap', null, list);
        var b = html('button', 'dr-mic-item', null, wrap);
        b.type = 'button'; b.dataset.mic = id;
        b.setAttribute('aria-pressed', id === state.current ? 'true' : 'false');
        html('span', 'dr-mic-item-num', String(i + 1), b).setAttribute('aria-hidden', 'true');
        var nameSpan = html('span', 'dr-mic-item-name', MICS[id].name, b);
        nameSpan.title = MICS[id].name;
        var meter = html('span', 'dr-mic-meter', null, b);
        meter.setAttribute('aria-hidden', 'true');
        var fill = html('i', null, null, meter);
        fill.setAttribute('data-mic-meter', id);
        b.addEventListener('click', function () { select(id); });

        if (showMute) {
          var mb = html('button', 'dr-mic-mute', 'M', wrap);
          mb.type = 'button'; mb.dataset.micMute = id;
          mb.setAttribute('aria-label', 'Mute ' + MICS[id].name);
          mb.setAttribute('aria-pressed', state.muted[id] ? 'true' : 'false');
          mb.addEventListener('click', function () {
            state.muted[id] = !state.muted[id];
            mb.setAttribute('aria-pressed', state.muted[id] ? 'true' : 'false');
            updateRouting();
            drawDiagrams();
            syncTransportUI();
          });
        }
      });
    }

    function renderLabControl(id) {
      var box = html('div', 'dr-mic-lab', null, card);
      if (id === 'snare') {
        var lbl = html('label', 'dr-mic-lab-label', null, box);
        html('strong', null, 'Aim the quiet side ', lbl);
        var out = html('output', 'dr-mic-lab-out', null, lbl);
        var slider = document.createElement('input');
        slider.type = 'range'; slider.min = '-90'; slider.max = '90'; slider.step = '1';
        slider.value = String(state.snareAngleDeg);
        slider.setAttribute('aria-label', 'Rotate snare mic angle in degrees');
        box.appendChild(slider);
        var readout = html('p', 'dr-mic-lab-readout', null, box);
        var updateSnare = function () {
          var deg = state.snareAngleDeg;
          var db = snareHatBleedDb();
          out.textContent = (deg > 0 ? '+' : '') + deg + '°';
          readout.textContent = 'Hi-hat spill: ' + db + ' dB — ' +
            (Math.abs(deg) <= 18 ? 'null aimed right at the hi-hat.' : 'turned away from the null, more cymbal bleed.');
        };
        updateSnare();
        slider.addEventListener('input', function () {
          state.snareAngleDeg = Number(slider.value);
          updateSnare();
          updateRouting();
          drawDiagrams();
          syncTransportUI();
          checkChallengeSolved();
        });
      } else if (id === 'snareBottom') {
        html('p', 'dr-mic-lab-label', null, box).innerHTML = '<strong>Polarity switch (Ø)</strong> — match phase with the top snare mic';
        var btn = html('button', 'dr-mic-pill', state.snareBottomFlip ? 'Ø Polarity flipped (in phase)' : 'Normal polarity (cancels top mic)', box);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', state.snareBottomFlip ? 'true' : 'false');
        var noteP = html('p', 'dr-mic-lab-readout', null, box);
        var syncPol = function () {
          btn.setAttribute('aria-pressed', state.snareBottomFlip ? 'true' : 'false');
          btn.textContent = state.snareBottomFlip ? 'Ø Polarity flipped (in phase)' : 'Normal polarity (cancels top mic)';
          noteP.textContent = state.snareBottomFlip
            ? 'Top + bottom push the speaker together — full body plus crisp snare wire sizzle.'
            : 'Bottom mic pushes while top pulls — low end cancels out! Try Mono to hear it clearly.';
        };
        syncPol();
        btn.addEventListener('click', function () {
          state.snareBottomFlip = !state.snareBottomFlip;
          syncPol();
          updateRouting();
          syncTransportUI();
          checkChallengeSolved();
        });
      } else if (id === 'ohLeft' || id === 'ohRight' || id === 'gjTop' || id === 'gjSide') {
        var lblOh = html('label', 'dr-mic-lab-label', null, box);
        html('strong', null, 'Overhead distance mismatch ', lblOh);
        var outOh = html('output', 'dr-mic-lab-out', null, lblOh);
        var slOh = document.createElement('input');
        slOh.type = 'range'; slOh.min = '0'; slOh.max = '45'; slOh.step = '1';
        slOh.value = String(state.ohOffsetCm);
        slOh.setAttribute('aria-label', 'Extra distance on second overhead in centimetres');
        box.appendChild(slOh);
        var roOh = html('p', 'dr-mic-lab-readout', null, box);
        var syncOh = function () {
          var cm = state.ohOffsetCm;
          var ms = (cm / SPEED_OF_SOUND_CM_PER_S) * 1000;
          outOh.textContent = cm === 0 ? '0 cm (matched)' : '+' + cm + ' cm';
          roOh.textContent = cm === 0
            ? 'Matched cable length (0.00 ms delay) — snare stays full and centered in mono.'
            : 'Arrival delay: ' + ms.toFixed(2) + ' ms. Turn on Mono above to hear comb-filter hollowing!';
        };
        syncOh();
        slOh.addEventListener('input', function () {
          state.ohOffsetCm = Number(slOh.value);
          syncOh();
          updateRouting();
          drawDiagrams();
          syncTransportUI();
          checkChallengeSolved();
        });
      } else if (id === 'kick') {
        var lblK = html('label', 'dr-mic-lab-label', null, box);
        html('strong', null, 'Kick mic depth ', lblK);
        var outK = html('output', 'dr-mic-lab-out', null, lblK);
        var slK = document.createElement('input');
        slK.type = 'range'; slK.min = '0'; slK.max = '100'; slK.step = '5';
        slK.value = String(state.kickDepth);
        slK.setAttribute('aria-label', 'Kick microphone position from outside head to inside near beater');
        box.appendChild(slK);
        var roK = html('p', 'dr-mic-lab-readout', null, box);
        var syncK = function () {
          var v = state.kickDepth;
          outK.textContent = v < 30 ? 'Outside (boom)' : (v > 70 ? 'Inside (click)' : 'At port hole');
          roK.textContent = v < 30
            ? 'Outside the front head: rounder sub-bass, softer beater attack.'
            : (v > 70 ? 'Inside near the beater: sharp attack click that cuts through a dense mix.'
              : 'Just inside the port hole: balanced low thump and beater definition.');
        };
        syncK();
        slK.addEventListener('input', function () {
          state.kickDepth = Number(slK.value);
          syncK();
          updateRouting();
          drawDiagrams();
          syncTransportUI();
        });
      } else if (id === 'tom1' || id === 'tom2' || id === 'floor') {
        html('p', 'dr-mic-lab-label', null, box).innerHTML = '<strong>Noise gate</strong> — mute spill when the tom is silent';
        var tBtn = html('button', 'dr-mic-pill', state.tomGate ? 'Tom gate: ON (opens on fills)' : 'Tom gate: OFF (cymbal spill)', box);
        tBtn.type = 'button';
        tBtn.setAttribute('aria-pressed', state.tomGate ? 'true' : 'false');
        var tNote = html('p', 'dr-mic-lab-readout', null, box);
        var syncTom = function () {
          tBtn.setAttribute('aria-pressed', state.tomGate ? 'true' : 'false');
          tBtn.textContent = state.tomGate ? 'Tom gate: ON (opens on fills)' : 'Tom gate: OFF (cymbal spill)';
          tNote.textContent = state.tomGate
            ? 'Gate stays closed during the groove and snaps open when the tom is struck.'
            : 'Hear how much snare and cymbal spill enters the tom mic between fills? Switch to Solo selected above.';
        };
        syncTom();
        tBtn.addEventListener('click', function () {
          state.tomGate = !state.tomGate;
          syncTom();
          updateRouting();
          syncTransportUI();
        });
      } else {
        box.parentNode.removeChild(box);
      }
    }

    function select(id) {
      state.current = id;
      var m = MICS[id];
      card.innerHTML = '';
      html('h4', null, m.name, card);

      var specs = html('div', 'dr-mic-specs', null, card);
      html('span', 'dr-mic-badge', m.type, specs);
      html('span', 'dr-mic-badge', m.heightLabel, specs);
      if (m.phantom) html('span', 'dr-mic-badge is-phantom', '48 V phantom', specs);

      renderLabControl(id);

      [['Where', m.where], ['Which mic', m.mic], ['Why', m.why], ['Watch out', m.watch]].forEach(function (row) {
        var p = html('p', null, null, card);
        html('strong', null, row[0] + ': ', p);
        p.appendChild(document.createTextNode(row[1]));
      });

      Array.prototype.forEach.call(list.querySelectorAll('.dr-mic-item'), function (b) {
        b.setAttribute('aria-pressed', b.dataset.mic === id ? 'true' : 'false');
      });
      updateRouting();
      drawDiagrams();
    }

    function setSetup(id, preferredMic) {
      state.setup = id;
      Array.prototype.forEach.call(picker.querySelectorAll('.dr-mic-setup'), function (b) {
        b.setAttribute('aria-pressed', b.dataset.setup === id ? 'true' : 'false');
      });
      if (note) note.textContent = SETUPS[id].note;
      topSvg.setAttribute('aria-label', 'Top view of a drum kit with ' + SETUPS[id].mics.length + ' microphone' +
        (SETUPS[id].mics.length === 1 ? '' : 's') + ': ' + SETUPS[id].mics.map(function (m) { return MICS[m].name; }).join(', ') + '.');
      if (sideSvg) {
        sideSvg.setAttribute('aria-label', 'Front height view of a drum kit with ' + SETUPS[id].mics.length + ' microphone' +
          (SETUPS[id].mics.length === 1 ? '' : 's') + '.');
      }
      var nextMic = (preferredMic && SETUPS[id].mics.indexOf(preferredMic) !== -1) ? preferredMic : SETUPS[id].mics[0];
      state.current = nextMic;
      buildList();
      select(nextMic);
      syncTransportUI();
    }

    /* ----------------------------------------------------------- Soundcheck challenges */
    function renderChallengeBanner() {
      if (!challengeBar) return;
      if (!state.activeChallenge) {
        challengeBar.hidden = true;
        challengeBar.textContent = '';
        challengeBar.classList.remove('is-solved');
        return;
      }
      var ch = CHALLENGES.find(function (c) { return c.id === state.activeChallenge; });
      if (!ch) return;
      var solved = !!state.solved[ch.id];
      challengeBar.hidden = false;
      challengeBar.classList.toggle('is-solved', solved);
      challengeBar.innerHTML = '';
      html('strong', null, solved ? '✓ ' + ch.label + ': ' : 'Soundcheck — ' + ch.label + ': ', challengeBar);
      challengeBar.appendChild(document.createTextNode(solved ? ch.solvedText : ch.goal));
    }

    function renderChallengeButtons() {
      if (!challengeList) return;
      challengeList.innerHTML = '';
      CHALLENGES.forEach(function (ch) {
        var b = html('button', 'dr-mic-challenge-btn', (state.solved[ch.id] ? '✓ ' : '') + ch.label, challengeList);
        b.type = 'button';
        b.dataset.challenge = ch.id;
        b.setAttribute('aria-pressed', state.activeChallenge === ch.id ? 'true' : 'false');
        b.classList.toggle('is-solved', !!state.solved[ch.id]);
        b.addEventListener('click', function () { launchChallenge(ch.id); });
      });
    }

    function checkChallengeSolved() {
      if (!state.activeChallenge) return;
      var ok = false;
      if (state.activeChallenge === 'phase') ok = state.ohOffsetCm <= 4;
      else if (state.activeChallenge === 'spill') ok = Math.abs(state.snareAngleDeg) <= 18;
      else if (state.activeChallenge === 'polarity') ok = state.snareBottomFlip === true;
      if (ok && !state.solved[state.activeChallenge]) {
        state.solved[state.activeChallenge] = true;
        renderChallengeBanner();
        renderChallengeButtons();
      } else {
        renderChallengeBanner();
      }
    }

    function launchChallenge(id) {
      state.activeChallenge = id;
      delete state.solved[id];
      state.muted = {};
      state.pattern = 'snarehat';
      if (id === 'phase') {
        state.mono = true;
        state.listenMode = 'mix';
        state.ohOffsetCm = 38;
        setSetup('four', 'gjSide');
      } else if (id === 'spill') {
        state.mono = false;
        state.listenMode = 'solo';
        state.snareAngleDeg = 80;
        setSetup('four', 'snare');
      } else if (id === 'polarity') {
        state.mono = true;
        state.listenMode = 'mix';
        state.snareBottomFlip = false;
        SETUPS.full.mics.forEach(function (m) {
          if (m !== 'snare' && m !== 'snareBottom') state.muted[m] = true;
        });
        setSetup('full', 'snareBottom');
      }
      renderChallengeBanner();
      renderChallengeButtons();
      startPlayback();
    }

    /* ----------------------------------------------------------- wire controls */
    ORDER.forEach(function (id) {
      var b = html('button', 'dr-mic-setup', SETUPS[id].label, picker);
      b.type = 'button'; b.dataset.setup = id;
      b.addEventListener('click', function () {
        state.activeChallenge = null;
        renderChallengeBanner();
        renderChallengeButtons();
        setSetup(id);
      });
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (state.playing) stopPlayback();
        else startPlayback();
      });
    }
    if (patternSel) {
      patternSel.addEventListener('change', function () {
        state.pattern = patternSel.value;
      });
    }
    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.listenMode = b.getAttribute('data-mic-mode');
        updateRouting();
        syncTransportUI();
      });
    });
    if (monoBtn) {
      monoBtn.addEventListener('click', function () {
        state.mono = !state.mono;
        updateRouting();
        syncTransportUI();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.snareAngleDeg = 0;
        state.snareBottomFlip = true;
        state.ohOffsetCm = 0;
        state.kickDepth = 45;
        state.tomGate = false;
        state.muted = {};
        state.activeChallenge = null;
        renderChallengeBanner();
        renderChallengeButtons();
        setSetup(state.setup, state.current);
      });
    }
    viewBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.view = b.getAttribute('data-mic-view');
        syncTransportUI();
        drawDiagrams();
      });
    });
    if (polarCheck) {
      polarCheck.addEventListener('change', function () {
        state.showPolar = polarCheck.checked;
        drawPolar();
        drawSidePolar();
      });
    }

    // Lifecycle & global stop-all listeners.
    var stopAllBtn = document.getElementById('drStopAll');
    if (stopAllBtn) stopAllBtn.addEventListener('click', stopPlayback);
    window.addEventListener('audiokit:play', function (e) {
      if (e && e.detail && e.detail.source !== 'drum-mic-map') stopPlayback();
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopPlayback(); });
    window.addEventListener('pagehide', stopPlayback);
    window.addEventListener('hashchange', stopPlayback);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !e.target.closest('dialog, [role=dialog]')) stopPlayback();
    });

    setSetup(state.setup, 'gjTop');
    renderChallengeButtons();
    renderChallengeBanner();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
