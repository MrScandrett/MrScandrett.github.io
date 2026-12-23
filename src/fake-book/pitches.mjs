/* ================================================================ pitch */
var LETTERS = 'CDEFGAB', NAT = [0, 2, 4, 5, 7, 9, 11], FIFTHS = [0, 2, 4, -1, 1, 3, 5];
var SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6], FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];
var ACC = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
var DUR = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
var EPS = 1e-6;
function mod(n, m) { return ((n % m) + m) % m; }
function near(a, b) { return Math.abs(a - b) < EPS; }

function pitch(dia, a) {
  var l = mod(dia, 7), o = Math.floor(dia / 7);
  return { l: l, o: o, a: a, dia: dia, midi: 12 * (o + 1) + NAT[l] + a };
}
function natMidi(dia) { return 12 * (Math.floor(dia / 7) + 1) + NAT[mod(dia, 7)]; }
function spellAt(dia, midi) { return pitch(dia, midi - natMidi(dia)); }
var SPELL_FLAT = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
var SPELL_SHARP = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
function respell(midi, preferFlat) {
  var s = (preferFlat ? SPELL_FLAT : SPELL_SHARP)[mod(midi, 12)];
  var o = Math.round((midi - NAT[s[0]] - s[1]) / 12) - 1;
  return pitch(o * 7 + s[0], s[1]);
}
function shiftPitch(p, letters, semis, preferFlat) {
  var q = spellAt(p.dia + letters, p.midi + semis);
  // Never introduce a double sharp or flat: students read G more easily than F𝄪.
  return Math.abs(q.a) > Math.max(1, Math.abs(p.a)) ? respell(q.midi, preferFlat) : q;
}
function noteName(p) { return LETTERS[p.l] + ACC[p.a]; }

/* ================================================================ keys */
function parseKey(name, minor) {
  var m = /^([A-G])(#|b)?$/.exec(name);
  return { l: LETTERS.indexOf(m[1]), a: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, minor: !!minor };
}
function keyPc(k) { return mod(NAT[k.l] + k.a, 12); }
function keySig(k) { return FIFTHS[k.l] + 7 * k.a - (k.minor ? 3 : 0); }
function keyAcc(sig, l) {
  if (sig > 0) return SHARP_ORDER.indexOf(l) < sig ? 1 : 0;
  if (sig < 0) return FLAT_ORDER.indexOf(l) < -sig ? -1 : 0;
  return 0;
}
function keyLabel(k) { return LETTERS[k.l] + ACC[k.a] + (k.minor ? ' minor' : ' major'); }
// Simplest spelling of a tonic: never more than six sharps or flats.
function normalizeKey(k) {
  if ((Math.abs(keySig(k)) < 6 || (Math.abs(keySig(k)) === 6 && !(k.minor && keySig(k) > 0))) && Math.abs(k.a) <= 1) return k;
  var pc = keyPc(k), best = k;
  for (var l = 0; l < 7; l++) for (var a = -1; a <= 1; a++) {
    if (mod(NAT[l] + a, 12) !== pc) continue;
    var c = { l: l, a: a, minor: k.minor };
    var d = Math.abs(keySig(c)) - Math.abs(keySig(best));
    // On a tie (six sharps vs six flats) minor keys take flats: E♭ minor reads easier than D♯ minor's C𝄪.
    if (d < 0 || (d === 0 && k.minor && keySig(c) < 0)) best = c;
  }
  return best;
}
// Letter steps + semitones that carry one key to another by the nearest route.
function shiftBetween(from, to) {
  var s = mod(keyPc(to) - keyPc(from), 12);
  if (s > 5) s -= 12;
  var l = mod(to.l - from.l, 7), alt = l - 7;
  if (Math.abs(alt * 12 / 7 - s) < Math.abs(l * 12 / 7 - s)) l = alt;
  return { letters: l, semis: s };
}
function shiftKey(k, letters, semis) {
  var q = spellAt(k.l + letters, NAT[k.l] + k.a + 12 + semis);
  return normalizeKey({ l: q.l, a: q.a, minor: k.minor });
}
var MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
var MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

var INSTR = {
  concert: { label: 'Concert pitch, treble clef', who: 'piano, flute, oboe, violin, voice, bells', letters: 0, semis: 0, clef: 'treble', center: 71, sound: 71 },
  // range = written MIDI limits the melody is kept inside whatever the key (sax: B♭3 to F6, as in fake-book-sax.js).
  bb: { label: 'B♭ instruments', who: 'trumpet, clarinet, tenor & soprano sax', letters: 1, semis: 2, clef: 'treble', center: 71, sound: 67, range: [58, 89] },
  eb: { label: 'E♭ instruments', who: 'alto & baritone sax', letters: 5, semis: 9, clef: 'treble', center: 71, sound: 67, range: [58, 89] },
  f: { label: 'F instruments', who: 'French horn', letters: 4, semis: 7, clef: 'treble', center: 71, sound: 64 },
  bass: { label: 'Concert pitch, bass clef', who: 'trombone, cello, bass, bassoon, tuba', letters: 0, semis: 0, clef: 'bass', center: 50, sound: 57 }
};

// "I play": one choice sets the written part (INSTR), the chord-diagram instrument and guitar tab.
var PLAYERS = {
  piano: { instr: 'concert', chords: 'piano' }, guitar: { instr: 'concert', chords: 'guitar', tab: true },
  violin: { instr: 'concert', chords: 'violin' }, cello: { instr: 'bass', chords: 'piano' }, bass: { instr: 'bass', chords: 'piano' },
  recorder: { instr: 'concert', chords: 'piano' }, flute: { instr: 'concert', chords: 'piano' }, clarinet: { instr: 'bb', chords: 'piano' }, alto: { instr: 'eb', chords: 'piano' },
  tenor: { instr: 'bb', chords: 'piano' }, trumpet: { instr: 'bb', chords: 'piano' }, horn: { instr: 'f', chords: 'piano' },
  trombone: { instr: 'bass', chords: 'piano' }, voice: { instr: 'concert', chords: 'piano' }, bells: { instr: 'concert', chords: 'piano' }
};
var CLICK_NAMES = { all: 'Every beat', backbeat: 'Beats 2 & 4', one: 'Beat 1 only', gap: '2 on, 2 off', off: 'Count-in only', none: 'Off' };

export {
  LETTERS, NAT, ACC, EPS, mod, near, pitch, spellAt, respell, shiftPitch, keySig,
  shiftBetween, DUR, parseKey, keyAcc, noteName, keyPc, keyLabel, shiftKey, MAJOR_KEYS,
  MINOR_KEYS, INSTR, PLAYERS, CLICK_NAMES,
};
