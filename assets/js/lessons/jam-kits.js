/* jam-kits.js: what each lesson's opening sandbox plays (instrument-jam.js draws it).
 *
 * Pure data and music theory, no DOM. Load instrument-voices.js first.
 *   surface  'strum' hold a chord and strum · 'neck' notes on a real-scale fingerboard · 'horn' note keys under a drawn horn
 *            'tines' a kalimba · 'pads' a drum kit
 *   sounds   presets for InstrumentVoices.bank(); on drums, kits from drum-engine.js. A sound may also be a different
 *            instrument: any kit field it carries (tuning, strings, low, range, pads…) wins, see setup(). Labels always
 *            name the pitch you hear, so a cello gets a cello's strings instead of a transposed violin.
 *   art      which picture jam-scenes.js draws
 *   room     where it is played by default (jam-sound.js)
 * Tests: node --test tests/instrument-jam.test.mjs
 */
(function (root) {
  'use strict';

  var ROW = 'asdfghjkl'.split('');

  /* ------------------------------------------------------------------ notes, scales and chords */
  var LETTERS = 'CDEFGAB', NATURAL = [0, 2, 4, 5, 7, 9, 11];
  var KEYS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, 'B♭': 10 };
  // [semitones above the key note, which letter of the scale], so E♭ in C minor is never called D♯.
  var SCALES = {
    major: { name: 'Major', steps: [[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [9, 5], [11, 6]] },
    minor: { name: 'Minor', steps: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [8, 5], [10, 6]] },
    pentatonic: { name: 'Major pentatonic', steps: [[0, 0], [2, 1], [4, 2], [7, 4], [9, 5]] },
    'minor pentatonic': { name: 'Minor pentatonic', steps: [[0, 0], [3, 2], [5, 3], [7, 4], [10, 6]] },
    blues: { name: 'Blues', steps: [[0, 0], [3, 2], [5, 3], [6, 4], [7, 4], [10, 6]] }
  };
  function spell(key, semis, letter) {
    var at = (LETTERS.indexOf(key[0]) + letter) % 7;
    var off = (((KEYS[key] + semis - NATURAL[at]) % 12) + 18) % 12 - 6;
    return LETTERS[at] + (off < 0 ? '♭♭'.slice(0, -off) : '♯♯'.slice(0, off));
  }
  /** `count` scale notes going up from the first one at or above MIDI `low`. `fromKey` starts on the key note. */
  function scaleNotes(key, scale, low, count, fromKey) {
    var out = [], steps = SCALES[scale].steps;
    for (var base = KEYS[key] + 12 * (Math.floor(low / 12) - 1); out.length < count; base += 12) {
      steps.forEach(function (s) {
        var midi = base + s[0];
        if (midi < low || out.length >= count || (fromKey && !out.length && s[0])) return;
        out.push({ midi: midi, name: spell(key, s[0], s[1]), tonic: s[0] === 0 });
      });
    }
    return out;
  }

  /** Nine notes a player can reach: scale notes inside `range`, starting as near `low` as they can while still fitting. */
  function rowIn(key, scale, low, range, count) {
    var all = scaleNotes(key, scale, range[0], 60).filter(function (n) { return n.midi <= range[1]; });
    var at = all.findIndex(function (n) { return n.midi >= low; });
    if (at < 0) at = all.length;
    return all.slice(Math.max(0, Math.min(at, all.length - count)), Math.max(0, Math.min(at, all.length - count)) + count);
  }
  /** The kit as one of its sounds plays it. */
  function setup(kit, soundId) {
    var s = kit.sounds.filter(function (x) { return x.id === soundId; })[0] || kit.sounds[0], out = Object.assign({}, kit);
    ['tuning', 'strings', 'reentrant', 'low', 'range', 'pads', 'extras', 'art', 'how', 'transpose', 'sorted', 'hole'].forEach(function (f) { if (f in s) out[f] = s[f]; });
    return out;
  }

  // The chords songs in a major key use most, in number order. [numeral, semitones, letter, quality]
  var CHORDS = [['I', 0, 0, ''], ['ii', 2, 1, 'm'], ['iii', 4, 2, 'm'], ['IV', 5, 3, ''], ['V', 7, 4, ''], ['vi', 9, 5, 'm'], ['♭VII', 10, 6, ''], ['V7', 7, 4, '7']];
  var TONES = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10] };
  /** Each string plays the nearest chord note in the first few frets; strings below the root stay quiet. */
  function voiceChord(tuning, rootPitch, quality, reentrant) {
    var tones = TONES[quality].map(function (t) { return (rootPitch + t) % 12; });
    var started = !!reentrant;
    return tuning.map(function (open) {
      for (var fret = 0; fret <= 4; fret++) {
        var pc = (open + fret) % 12;
        if (started ? tones.indexOf(pc) >= 0 : pc === rootPitch % 12) { started = true; return open + fret; }
      }
      return null;
    });
  }
  function chordsIn(key, kit) {
    return CHORDS.map(function (c, i) {
      return { key: ROW[i], numeral: c[0], name: spell(key, c[1], c[2]) + c[3], quality: c[3],
        notes: voiceChord(kit.tuning, KEYS[key] + c[1], c[3], kit.reentrant) };
    });
  }

  /* ------------------------------------------------------------------ sounds */
  // A bar clamped at one end also rings at 6.27 times its main pitch, 31.8 semitones up, for an instant.
  function sine(decay, level) {
    return { algorithm: 'stack', ratio2: 1, ratio3: 1, index2: 0, index3: 0, detune: 0, brightness: 12000, velToIndex: 0, attack: .002, decay: decay, sustain: 0, release: .4, level: level };
  }

  // A drum machine has no drums to draw: twelve pads in a grid. Drum ids are drum-engine.js's.
  var MACHINE = [['kick', 'Kick', 'a'], ['snare', 'Snare', 's'], ['hat', 'Closed hat', 'd'], ['ohat', 'Open hat', 'f'], ['tomHi', 'High tom', 'g'], ['tomMid', 'Mid tom', 'h'],
    ['tomLo', 'Low tom', 'j'], ['crash', 'Crash', 'k'], ['ride', 'Ride', 'l'], ['clap', 'Clap', 'w'], ['rim', 'Rim', 'e'], ['perc', 'Woodblock', 'r']]
    .map(function (p, i) { return { id: p[0], name: p[1], key: p[2], x: 12.5 + (i % 6) * 15, y: i < 6 ? 43 : 77, size: 13.4, ratio: 1, look: 'button' }; });
  // Hand drums say which recording to use and how far to tune it, because one conga sample becomes four drums.
  var HANDS = [
    { id: 'kick', name: 'Low conga', key: 'a', sample: 'conga', tune: -7, x: 24, y: 45, size: 24, ratio: .46, look: 'conga' }, { id: 'snare', name: 'High conga', key: 's', sample: 'conga', tune: -2, x: 49, y: 51, size: 21, ratio: .46, look: 'conga' },
    { id: 'perc', name: 'Shaker', key: 'd', sample: 'shaker', x: 91, y: 70, size: 13, ratio: .62, look: 'shaker' }, { id: 'perc', name: 'Tambourine', key: 'f', sample: 'tamb', x: 85, y: 24, size: 21, ratio: .72, look: 'tambourine' },
    { id: 'tomHi', name: 'High bongo', key: 'g', sample: 'conga', tune: 7, x: 64.5, y: 21, size: 12, ratio: .5, look: 'bongo' }, { id: 'tomMid', name: 'Low bongo', key: 'h', sample: 'conga', tune: 3, x: 50, y: 18, size: 15, ratio: .5, look: 'bongo' },
    { id: 'tomLo', name: 'Cajón', key: 'j', sample: 'punch', x: 72, y: 67, size: 18, ratio: 1.15, look: 'cajon' },
    { id: 'perc', name: 'High block', key: 'k', sample: 'wood', tune: 4, x: 8, y: 16, size: 13, ratio: .42, look: 'block' }, { id: 'perc', name: 'Low block', key: 'l', sample: 'wood', tune: -3, x: 8, y: 33, size: 15, ratio: .42, look: 'block' }
  ];

  var KITS = {
    guitar: {
      title: 'Play the guitar', surface: 'strum', art: 'steel', room: 'living',
      how: 'Pick a chord, then strum across the strings. Near the bridge is bright, over the neck is mellow.',
      tuning: [40, 45, 50, 55, 59, 64], strings: ['E', 'A', 'D', 'G', 'B', 'E'], keys: ['C', 'G', 'D', 'A', 'E'], key: 'G',
      solo: { low: 52, scale: 'pentatonic', frets: 12, bend: 2, how: 'Tap a string to play it. Slide along the neck, or push the string sideways to bend the note.' },
      sounds: [
        { id: 'acoustic', name: 'Acoustic', gain: 1, layers: [{ instrument: 'pluck' }],
          about: 'Recorded from a real guitar. The strings shake the wooden top, and the hollow body makes it louder.' },
        { id: 'nylon', name: 'Nylon strings', art: 'nylon', gain: 0.75, layers: [{ instrument: 'pluck', settings: { attack: .006 } }],
          chain: [['lowpass', 1900, 0, .4], ['peaking', 220, 3, .8]],
          about: 'Classical guitars use soft nylon strings, so the bright overtones fade and the tone is rounder.' },
        { id: 'clean', name: 'Clean electric', art: 'electric', gain: 1, layers: [{ instrument: 'pluck' }],
          chain: [['highpass', 140, 0, .7], ['peaking', 2300, 6, .8], ['lowpass', 5200, 0, .5]], tremolo: { rate: 3.6, depth: .4 },
          about: 'Magnets under the strings turn their movement into electricity. The sway is tremolo, an effect built into many amps.' },
        { id: 'overdrive', name: 'Overdrive', art: 'rock', gain: 0.15, layers: [{ instrument: 'pluck' }],
          chain: [['highpass', 120, 0, .7], ['drive', 14], ['peaking', 900, 4, .7], ['lowpass', 3600, 0, .7]],
          about: 'The amp is turned up until it flattens the tops of the sound waves, which adds new overtones. Try just two strings at a time.' },
        { id: 'mute', name: 'Palm mute', gain: 1, hold: .16, layers: [{ instrument: 'pluck', settings: { release: .12 } }],
          chain: [['lowpass', 1400, 0, .6]],
          about: 'The side of the picking hand rests on the strings, so each note is a short thump.' },
        { id: 'twelve', name: '12-string', art: 'twelve', gain: .8, layers: [{ instrument: 'pluck' }, { instrument: 'pluck', semis: 12.06, vel: .55 }],
          about: 'Strings sit in pairs. Most pairs are an octave apart and never perfectly in tune, so the sound shimmers.' }
      ]
    },
    ukulele: {
      title: 'Play the ukulele', surface: 'strum', art: 'uke', room: 'living',
      how: 'Pick a chord, then strum across the strings. Near the bridge is bright, over the neck is mellow.',
      tuning: [67, 60, 64, 69], strings: ['G', 'C', 'E', 'A'], reentrant: true, keys: ['C', 'F', 'G', 'D', 'A'], key: 'C',
      solo: { low: 60, scale: 'pentatonic', frets: 12, bend: 1, how: 'Tap a string to play it. Slide along the neck, or push the string sideways to bend the note.' },
      sounds: [
        { id: 'ukulele', name: 'Ukulele', gain: 0.8, layers: [{ instrument: 'pluck', settings: { release: .25 } }],
          chain: [['highpass', 260, 0, .7], ['peaking', 900, 4, .9], ['lowpass', 3800, 0, .5]],
          about: 'A small body cannot push much low sound into the air, so a ukulele sounds light and quick.' },
        { id: 'baritone', name: 'Baritone', gain: 0.9, tuning: [50, 55, 59, 64], strings: ['D', 'G', 'B', 'E'], low: 50, art: 'baritone', layers: [{ instrument: 'pluck' }], chain: [['lowpass', 3000, 0, .5]],
          about: 'The biggest ukulele. Its strings match the top four of a guitar, so it uses guitar chord shapes.' },
        { id: 'muted', name: 'Muted chop', gain: 0.9, hold: .12, layers: [{ instrument: 'pluck', settings: { release: .08 } }], chain: [['highpass', 260, 0, .7]],
          about: 'Players touch the strings right after a strum to cut it off. Mix it with open strums to make a rhythm.' },
        { id: 'lowg', name: 'Low G', gain: 0.85, tuning: [55, 60, 64, 69], layers: [{ instrument: 'pluck', settings: { release: .3 } }],
          chain: [['highpass', 170, 0, .7], ['peaking', 700, 3, .9], ['lowpass', 3600, 0, .5]],
          about: 'Some players swap the high G string for one an octave lower. The strings then climb in order and tunes can go deeper.' }
      ]
    },
    violin: {
      title: 'Play the violin', surface: 'neck', bowed: true, art: 'violin', room: 'hall', pressure: 'Bow weight', frets: 7,
      how: 'Press and hold to bow. There are no frets: slide along a string, or rock your finger for vibrato.',
      tuning: [55, 62, 69, 76], strings: ['G', 'D', 'A', 'E'], keys: ['D', 'G', 'A', 'C', 'F'], key: 'D', scale: 'major',
      scales: ['major', 'minor', 'pentatonic', 'blues'], low: 57, range: [55, 83],
      sounds: [
        { id: 'violin', name: 'Violin', gain: 1.05, sustain: true, express: 'bow', layers: [{ instrument: 'violin', settings: { attack: 0.018, release: 0.22, scoreExpression: true } }],
          about: 'Sticky rosin on the bow grabs the string and lets go hundreds of times a second, so the note lasts as long as you bow.' },
        { id: 'pizzicato', name: 'Pizzicato', gain: 1.1, hold: .35, layers: [{ instrument: 'pluck', settings: { release: .18, scoreExpression: true } }],
          chain: [['highpass', 180, 0, .7], ['peaking', 520, 2.5, 1.1], ['lowpass', 2600, 0, .65]],
          about: 'Put the bow down and pluck with a fingertip. With no bow feeding it, the note dies away fast.' },
        { id: 'section', name: 'Violin section', gain: 1.6, sustain: true, express: 'bow', layers: [{ instrument: 'strings', settings: { sampleInstrument: 'violin-section' } }],
          about: 'Many violins on one part. They are never perfectly in tune with each other, which makes the sound wide and smooth.' },
        { id: 'viola', name: 'Viola', gain: 2.1, sustain: true, express: 'bow', tuning: [48, 55, 62, 69], strings: ['C', 'G', 'D', 'A'], low: 50, range: [48, 76], art: 'viola', layers: [{ instrument: 'viola' }],
          about: 'A little bigger than a violin and tuned five notes lower, with a darker sound.' },
        { id: 'cello', name: 'Cello', gain: 0.8, sustain: true, express: 'bow', tuning: [36, 43, 50, 57], strings: ['C', 'G', 'D', 'A'], low: 38, range: [36, 64], art: 'cello', layers: [{ instrument: 'cello' }],
          about: 'Held between the knees. Its strings have the same names as a viola’s but sound an octave lower.' }
      ]
    },
    saxophone: {
      title: 'Play the saxophone', surface: 'horn', mono: true, art: 'alto', room: 'club', pressure: 'Breath',
      how: 'Press and hold to blow. Slide across to slur, and slide down a key to blow harder.',
      keys: ['C', 'D', 'E', 'F', 'G', 'A', 'B♭'], key: 'C', scale: 'blues', scales: ['blues', 'major', 'minor', 'pentatonic', 'minor pentatonic'], low: 60, range: [49, 80], transpose: 9,
      note: 'Note names show the pitch you hear, which saxophone players call concert pitch.',
      sounds: [
        { id: 'alto', name: 'Alto sax', gain: 1.05, sustain: true, express: 'reed', layers: [{ instrument: 'sax' }],
          about: 'A thin reed flaps against the mouthpiece and shakes the air inside the brass tube.' },
        { id: 'tenor', name: 'Tenor sax', gain: 1.05, sustain: true, express: 'reed', art: 'tenor', low: 48, range: [44, 75], transpose: 14, layers: [{ instrument: 'sax' }],
          about: 'A longer tube, so the same fingering sounds five semitones lower. Built from the alto recording.' },
        { id: 'soprano', name: 'Soprano sax', gain: 1, sustain: true, express: 'reed', art: 'soprano', low: 72, range: [56, 87], transpose: 2, layers: [{ instrument: 'sax' }],
          about: 'A shorter tube sounds higher, and it is usually built straight. Made from the alto recording.' },
        { id: 'clarinet', name: 'Clarinet', gain: 0.8, sustain: true, express: 'reed', art: 'clarinet', range: [50, 89], transpose: 0, layers: [{ instrument: 'clarinet' }],
          about: 'It has a reed like a saxophone, but a straight tube instead of a cone. That weakens every second overtone and makes it sound hollow.' },
        { id: 'flute', name: 'Flute', gain: 0.9, sustain: true, express: 'air', art: 'flute', low: 72, range: [60, 96], transpose: 0, layers: [{ instrument: 'flute' }],
          about: 'No reed at all. You blow across a hole, like blowing over the top of a bottle.' },
        { id: 'trumpet', name: 'Trumpet', gain: 1.1, sustain: true, express: 'brass', art: 'trumpet', range: [52, 82], transpose: 2, layers: [{ instrument: 'trumpet' }],
          about: 'The player’s buzzing lips do the job of the reed. That makes it a brass instrument, and the saxophone a woodwind.' }
      ]
    },
    kalimba: {
      title: 'Play the kalimba', surface: 'tines', art: 'kalimba', hole: true, room: 'living',
      how: 'Tap the metal tines, or slide across them for a shower of notes.',
      sounds: [
        { id: 'kalimba', name: 'Kalimba', gain: 0.9, layers: [{ instrument: 'retro-fm', settings: sine(1.5, 1) }, { instrument: 'retro-fm', semis: 31.8, vel: .5, settings: sine(.09, .35) }],
          about: 'A tine is held at one end and free at the other. It gives an almost pure note, with a tiny high ping as your thumb lets go.' },
        { id: 'mbira', name: 'With buzzers', art: 'mbira', buzz: true, gain: .9, layers: [{ instrument: 'retro-fm', settings: sine(1.2, 1) }, { instrument: 'retro-fm', semis: 31.8, vel: .5, settings: sine(.09, .35) }],
          about: 'The kalimba comes from older African instruments such as the mbira. Shells or bottle caps on the wood buzz with each note.' },
        { id: 'musicbox', name: 'Music box', art: 'musicbox', sorted: true, hole: false, how: 'Tap the steel teeth, or slide across the comb.', gain: 0.85, semis: 12, layers: [{ instrument: 'retro-fm', settings: sine(2.2, .9) }, { instrument: 'retro-fm', semis: 31.8, vel: .7, settings: sine(.25, .5) }],
          about: 'The same idea made tiny: pins on a turning drum pluck a steel comb. Shorter teeth sound higher.' },
        { id: 'xylophone', name: 'Xylophone', art: 'xylophone', sorted: true, hole: false, how: 'Tap the wooden bars, or slide across them.', gain: 1.5, semis: 12, layers: [{ instrument: 'xylophone' }],
          about: 'Wooden bars struck with mallets. Wood soaks up its own vibration, so the notes are short.' }
      ]
    },
    drums: {
      title: 'Play the drums', surface: 'pads', art: 'kit', room: 'studio',
      how: 'Tap anywhere on the kit. The middle of a drum is loud and full, the edge is light.',
      // The kit from the drummer's seat. x, y and size are percentages of the picture; ratio is height over width.
      pads: [
        { id: 'kick', name: 'Kick', key: 'a', x: 50, y: 66, size: 25, ratio: 1, look: 'kick' },
        { id: 'tomHi', name: 'High tom', key: 'g', x: 39, y: 30, size: 18, ratio: .56, look: 'tom' }, { id: 'tomMid', name: 'Mid tom', key: 'h', x: 60, y: 30, size: 19, ratio: .56, look: 'tom' },
        { id: 'snare', name: 'Snare', key: 's', x: 29, y: 67, size: 21, ratio: .46, look: 'snare' }, { id: 'tomLo', name: 'Floor tom', key: 'j', x: 75, y: 64, size: 24, ratio: .46, look: 'floor' },
        { id: 'hat', name: 'Hi-hat', key: 'd', x: 10.5, y: 49, size: 20, ratio: .34, look: 'hat' }, { id: 'ohat', name: 'Open hat', key: 'f', x: 10.5, y: 87, size: 13, ratio: .52, look: 'pedal' },
        { id: 'crash', name: 'Crash', key: 'k', x: 17, y: 17, size: 25, ratio: .32, look: 'cymbal' }, { id: 'ride', name: 'Ride', key: 'l', x: 85, y: 22, size: 28, ratio: .34, look: 'cymbal' }
      ],
      extras: [{ id: 'clap', name: 'Clap', key: 'w' }, { id: 'rim', name: 'Rim', key: 'e' }, { id: 'perc', name: 'Cowbell', key: 'r' }],
      sounds: [
        { id: 'studio', name: 'Studio kit', about: 'Skins stretched over shells, and bronze cymbals. A bigger drum moves more air and sounds lower.' },
        { id: 'electronic', name: 'Drum machine', art: 'machine', how: 'Tap the pads. The lights count the sixteen steps of the beat.', pads: MACHINE, extras: [], about: 'No drums at all. Circuits make each sound, the way 1980s machines did. Hip-hop and house grew up on them.' },
        { id: 'brush', name: 'Soft brushes', art: 'brushes', about: 'Wire brushes sweep and tap instead of hitting, so a jazz trio can talk over the drums.' },
        { id: 'percussion', name: 'Hand percussion', art: 'hands', how: 'Tap with your fingers. The middle of a skin is loud and full, the edge is light.', pads: HANDS,
          extras: [{ id: 'clap', name: 'Clap', key: 'w' }, { id: 'perc', name: 'Cowbell', key: 'r' }], about: 'Congas, bongos, a shaker and a tambourine, played with the hands instead of sticks.' }
      ]
    }
  };

  // 17 tines, left to right as they sit on the instrument; computer keys go up the scale instead.
  var TINES = [86, 83, 79, 76, 72, 69, 65, 62, 60, 64, 67, 71, 74, 77, 81, 84, 88];
  function tines(sorted) {
    var up = TINES.slice().sort(function (a, b) { return a - b; }), keys = ROW.concat('wertyuio'.split(''));
    return (sorted ? up : TINES).map(function (midi) {
      var i = up.indexOf(midi);
      return { midi: midi, key: keys[i], name: LETTERS[NATURAL.indexOf(midi % 12)], rank: i };
    });
  }

  // One bar each, sixteen steps. Swing plays the second eighth of each beat late.
  var BEATS = [
    { id: 'off', name: 'No beat' },
    { id: 'click', name: 'Click' },
    { id: 'rock', name: 'Rock', kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    { id: 'hiphop', name: 'Hip-hop', kit: 'electronic', kick: 'x..x......x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx' },
    { id: 'disco', name: 'Disco', kick: 'x...x...x...x...', snare: '....x.......x...', ohat: '..x...x...x...x.', hat: 'x...x...x...x...' },
    { id: 'swing', name: 'Swing', kit: 'brush', swing: true, kick: 'x.......x.......', snare: '....x.......x...', ride: 'x...x.x.x...x.x.' }
  ];

  // Trumpet valves by written note, F♯3 to C6. Open notes press nothing.
  var VALVES = '123 13 23 12 1 2 0 123 13 23 12 1 2 0 23 12 1 2 0 12 1 2 0 1 2 0 23 12 1 2 0'.split(' ');
  /** What the player's fingers do for a note you hear: sax key ids, trumpet valves, or null when the picture doesn't show it. */
  function fingering(art, written) {
    if (art === 'trumpet') { var v = VALVES[written - 54]; return v == null ? null : v === '0' ? [] : v.split(''); }
    var F = root.SaxFingerings, n = /alto|tenor|soprano/.test(art) && F && F.byMidi.get(written);
    return n ? n.variants[0].keys : null;
  }

  var api = { setup: setup, rowIn: rowIn, fingering: fingering, KITS: KITS, KEYS: KEYS, SCALES: SCALES, CHORDS: CHORDS, TONES: TONES, BEATS: BEATS, ROW: ROW, spell: spell, scaleNotes: scaleNotes, chordsIn: chordsIn, tines: tines };
  root.JamKits = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
