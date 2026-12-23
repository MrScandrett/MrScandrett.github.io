/* piano-voices.js: the pianos (and the piano's relatives) you can choose on the Piano lesson's first keyboard.
 * The recipe format is in instrument-voices.js (load it first). `pedal: false` marks instruments with no sustain pedal.
 * Tests: node --test tests/piano-voices.test.mjs
 */
(function (root) {
  'use strict';

  var PRESETS = [
    { id: 'grand', name: 'Grand piano', gain: 1, layers: [{ instrument: 'piano' }],
      about: 'Recorded from a real piano. Felt hammers hit steel strings, so a harder press is louder and brighter.' },
    { id: 'felt', name: 'Soft upright', gain: .76, layers: [{ instrument: 'piano', settings: { attack: .012, release: .5 } }],
      chain: [['lowpass', 1100, 0, .5], ['peaking', 260, 3, .8]],
      about: 'The same recordings with the bright overtones filtered out. An upright does this by lowering a strip of felt in front of the strings.' },
    { id: 'honky', name: 'Honky-tonk', gain: .62,
      layers: [{ instrument: 'piano', semis: -.08, vel: .85 }, { instrument: 'piano', semis: .1, vel: .75 }],
      chain: [['highpass', 160, 0, .7], ['peaking', 2400, 5, .9]],
      about: 'Two strings per key, tuned slightly apart on purpose. The wobble you hear is called beating.' },
    { id: 'tine', name: 'Electric piano', gain: .65, layers: [{ instrument: 'ePiano', settings: { decay: 2.6, sustain: .12, release: .35 } }],
      chain: [['peaking', 700, 2, .8]], tremolo: { rate: 4.2, depth: .45 },
      about: 'A hammer hits a thin metal tine, and a pickup turns its wobble into electricity. Rhodes pianos work this way.' },
    { id: 'digital', name: '80s digital', gain: .68, layers: [{ lab: 'fm-crystal-ep' }],
      about: 'No strings at all. One sine wave bends the pitch of another, which is called FM synthesis. The Yamaha DX7 made it famous in 1983.' },
    { id: 'harpsichord', name: 'Harpsichord', gain: 1.35, touch: false, pedal: false,
      layers: [
        { instrument: 'vintage-poly', settings: { sawLevel: .35, pulseLevel: .9, pulseWidth: .12, subLevel: 0, detune: 2, hpf: 220, cutoff: 5200, resonance: .8, filterEnvAmt: 5000, filterDecay: .5, lfoPitch: 0, lfoPwm: 0, lfoCutoff: 0, chorus: 0, attack: .002, decay: 2.2, sustain: 0, release: .09, level: 1 } },
        { instrument: 'vintage-poly', semis: 12, vel: .5, settings: { sawLevel: .5, pulseLevel: .5, pulseWidth: .2, subLevel: 0, detune: 2, hpf: 600, cutoff: 7000, resonance: .8, filterEnvAmt: 4000, filterDecay: .3, lfoPitch: 0, lfoPwm: 0, lfoCutoff: 0, chorus: 0, attack: .002, decay: 1.3, sustain: 0, release: .07, level: .5 } }
      ],
      about: 'A small pick plucks each string, so pressing harder does not make it louder. The piano was invented to fix that.' },
    { id: 'clav', name: 'Clavinet', gain: 1.25, pedal: false,
      layers: [{ instrument: 'vintage-poly', settings: { sawLevel: .25, pulseLevel: 1, pulseWidth: .22, subLevel: 0, detune: 0, hpf: 180, cutoff: 1300, resonance: 3.2, filterEnvAmt: 4200, filterDecay: .22, lfoPitch: 0, lfoPwm: 0, lfoCutoff: 0, chorus: 0, attack: .002, decay: 1.1, sustain: .05, release: .05, level: 1 } }],
      about: 'A rubber tip pins a string against metal, and pickups send the sound to an amplifier. It is the snappy sound in 1970s funk.' },
    { id: 'celesta', name: 'Celesta', gain: .54,
      layers: [{ instrument: 'retro-fm', semis: 12, settings: { algorithm: 'bell', ratio2: 4, ratio3: 6, index2: .55, index3: .25, modDecay2: .35, modDecay3: .15, modSustain: .05, detune: 1, brightness: 12000, velToIndex: .6, attack: .002, decay: 2.2, sustain: 0, release: .5, level: 1 } }],
      about: 'Felt hammers hit steel bars instead of strings. It sounds one octave higher than the key you press. Tchaikovsky gave it to the Sugar Plum Fairy.' },
    { id: 'toy', name: 'Toy piano', gain: .7, pedal: false,
      layers: [{ instrument: 'retro-fm', semis: 12, settings: { algorithm: 'bell', ratio2: 2.75, ratio3: 5.4, index2: 1.3, index3: .5, modDecay2: .3, modDecay3: .12, modSustain: .1, detune: 5, brightness: 9000, velToIndex: .5, attack: .002, decay: .9, sustain: 0, release: .25, level: 1 } }],
      about: 'Tiny hammers hit metal rods. A rod’s overtones do not line up as neatly as a string’s, so it sounds clangy.' },
    { id: 'organ', name: 'Pipe organ', gain: .75, touch: false, pedal: false, layers: [{ instrument: 'organ' }],
      about: 'Air blows through pipes, so a note lasts as long as you hold the key. On a piano, every note fades away.' }
  ];

  root.PianoVoices = root.InstrumentVoices.bank(PRESETS);
  if (typeof module === 'object' && module.exports) module.exports = root.PianoVoices;
})(typeof window !== 'undefined' ? window : globalThis);
