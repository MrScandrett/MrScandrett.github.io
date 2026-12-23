import {
  LETTERS, NAT, ACC, EPS, mod, near, pitch, spellAt, respell, keySig,
  shiftBetween,
} from "./pitches.mjs";

/* ================================================================ chords */
var Q = {
  '': { iv: [0, 4, 7], lo: [0, 2, 4], sym: '', name: 'major triad' },
  'm': { iv: [0, 3, 7], lo: [0, 2, 4], sym: 'm', name: 'minor triad' },
  '7': { iv: [0, 4, 7, 10], lo: [0, 2, 4, 6], sym: '7', name: 'dominant seventh' },
  'maj7': { iv: [0, 4, 7, 11], lo: [0, 2, 4, 6], sym: 'maj7', name: 'major seventh' },
  'm7': { iv: [0, 3, 7, 10], lo: [0, 2, 4, 6], sym: 'm7', name: 'minor seventh' },
  'dim': { iv: [0, 3, 6], lo: [0, 2, 4], sym: '°', name: 'diminished triad' },
  'dim7': { iv: [0, 3, 6, 9], lo: [0, 2, 4, 6], sym: '°7', name: 'diminished seventh' },
  'm7b5': { iv: [0, 3, 6, 10], lo: [0, 2, 4, 6], sym: 'ø7', name: 'half-diminished seventh' },
  '6': { iv: [0, 4, 7, 9], lo: [0, 2, 4, 5], sym: '6', name: 'major sixth' },
  'm6': { iv: [0, 3, 7, 9], lo: [0, 2, 4, 5], sym: 'm6', name: 'minor sixth' },
  'aug': { iv: [0, 4, 8], lo: [0, 2, 4], sym: '+', name: 'augmented triad' },
  'sus4': { iv: [0, 5, 7], lo: [0, 3, 4], sym: 'sus4', name: 'suspended fourth' },
  'sus2': { iv: [0, 2, 7], lo: [0, 1, 4], sym: 'sus2', name: 'suspended second' },
  '7sus4': { iv: [0, 5, 7, 10], lo: [0, 3, 4, 6], sym: '7sus4', name: 'dominant seventh suspended fourth' },
  'mmaj7': { iv: [0, 3, 7, 11], lo: [0, 2, 4, 6], sym: 'm(maj7)', name: 'minor-major seventh' },
  '9': { iv: [0, 4, 7, 10, 14], lo: [0, 2, 4, 6, 8], sym: '9', name: 'dominant ninth' }
};
// The triad a chord is built on, for the triad practice views. Sus chords have no 3rd: they keep their 2nd or 4th.
var TRIADS = { major: [0, 4, 7], minor: [0, 3, 7], diminished: [0, 3, 6], augmented: [0, 4, 8], sus2: [0, 2, 7], sus4: [0, 5, 7],
  'major flat-five': [0, 4, 6], 'minor sharp-five': [0, 3, 8] };
function triadQuality(iv) {
  var has = function (x) { return iv.indexOf(x) >= 0; };
  if (has(3)) return has(7) ? 'minor' : has(6) ? 'diminished' : has(8) ? 'minor sharp-five' : 'minor';
  if (has(4)) return has(7) ? 'major' : has(8) || has(20) ? 'augmented' : has(6) ? 'major flat-five' : 'major';
  return has(2) ? 'sus2' : has(5) || has(17) ? 'sus4' : 'major';
}
function triadDegree(iv) { return iv === 0 ? 'R' : iv === 2 ? '2' : iv === 5 ? '4' : (iv === 3 || iv === 4) ? '3' : '5'; }
function triadSteps(quality) { return quality === 'sus2' ? '1-2-5' : quality === 'sus4' ? '1-4-5' : '1-3-5'; }
function pcOf(p) { return mod(NAT[p.l] + p.a, 12); }
function chordTones(c) {
  var r = pitch(c.root.l, c.root.a), q = Q[c.q];
  return q.iv.map(function (iv, i) { var p = spellAt(r.dia + q.lo[i], r.midi + iv); return { l: p.l, a: p.a, pc: mod(p.midi, 12) }; });
}
// What each tone is called over its root: R, ♭3, 5, 𝄫7, ♯11. The degree comes from the chord symbol, so the same key
// is ♭3 in Cm, ♯9 in C7♯9 and 𝄫7 or 13 according to the chord. `role` groups tones for the diagrams' colours.
var MAJOR_IV = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21 };
function toneInfo(q, semis) {
  var i = Q[q] ? Q[q].iv.findIndex(function (iv) { return mod(iv - semis, 12) === 0; }) : -1;
  if (i < 0) return null;
  var d = Q[q].lo[i] + 1, a = Q[q].iv[i] - MAJOR_IV[d];
  return { degree: d, alter: a, label: d === 1 ? 'R' : ACC[a] + d,
    role: d === 1 ? 'root' : d === 3 ? 'third' : d === 5 ? 'fifth' : d === 7 || d === 6 ? 'seventh' : 'other' };
}
// The chord tone by tone, for the explorer: [{ label: '♭9', note: 'D♭', pc, role }].
function chordRecipe(c) {
  return chordTones(c).map(function (t, i) {
    return Object.assign({ note: LETTERS[t.l] + ACC[t.a], pc: t.pc }, toneInfo(c.q, Q[c.q].iv[i]));
  });
}
// Preserve harmonic spelling (Db9 = Db F Ab Cb Eb), including on physical keys. A slash bass outside the chord keeps the
// name it was written with (C/B♭, not A♯); any other note takes flats when the chord does, or when `flat` says so.
function chordPitch(c, midi, flat) {
  var tones = chordTones(c), tone = tones.find(function (t) { return t.pc === mod(midi, 12); });
  if (!tone && c.bass && pcOf(c.bass) === mod(midi, 12)) tone = c.bass;
  if (!tone && flat === undefined) {
    // An added colour is spelled as the degree it is: over C, the key between A and B is ♭7 (B♭), the one after C is ♭9 (D♭).
    var semis = mod(midi - pcOf(c.root), 12), p = spellAt(c.root.l + 28 + [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][semis], pitch(c.root.l + 28, c.root.a).midi + semis);
    if (Math.abs(p.a) <= 1) tone = p;
  }
  if (!tone) return respell(midi, flat === undefined ? tones.some(function (t) { return t.a < 0; }) : flat);
  return pitch((Math.round((midi - NAT[tone.l] - tone.a) / 12) - 1) * 7 + tone.l, tone.a);
}
function chordName(c) {
  var sym = c.display !== undefined && c.display !== null ? c.display : (Q[c.q] ? Q[c.q].sym : c.q);
  var name = LETTERS[c.root.l] + ACC[c.root.a] + sym;
  if (c.bass) name += '/' + LETTERS[c.bass.l] + ACC[c.bass.a];
  return name;
}
// The sheet's Realbook chord font has no lowercase, so "Gm7" would print as "GM7", a major chord.
// On the sheet, minor is written Real Book style: G-7, A-(maj7). Everywhere else keeps a lowercase m.
function realbookChord(name) { return name.replace(/^([A-G][#b♯♭]?)(?:min|mi|m)(?!aj)/, '$1-'); }
// Width of a chord label on the sheet, in ems of its font size: Realbook's own advances (♭ and ♯ come from a
// fallback font a full em wide), so a label is only pushed off its beat when it would really touch the last one.
var REALBOOK_EM = { '0': .4, '1': .33, '2': .44, '3': .37, '4': .44, '5': .33, '6': .41, '7': .4, '8': .4, '9': .34,
  ' ': .24, '/': .25, '(': .28, ')': .26, 'ø': .33, '°': .29, '+': .34, '-': .36, 'i': .23, 'M': .68, 'm': .53,
  'A': .44, 'B': .5, 'C': .5, 'D': .56, 'E': .47, 'F': .39, 'G': .57, 'a': .36, 'j': .39, '♭': 1, '♯': 1, '𝄫': 1, '𝄪': 1 };
function chordLabelEm(text, plainFont) {
  return Array.from(text).reduce(function (sum, ch) {
    return sum + (/[♭♯𝄫𝄪]/u.test(ch) ? 1 : plainFont ? .65 : REALBOOK_EM[ch] || .5);
  }, 0);
}
// Chord labels on the sheet: letters (C, Am7), Roman numerals (I, vi7) or Nashville numbers (1, 6m7).
// The degree is measured from the key the sheet is written in; Roman numerals in a minor key count from
// the natural minor scale (i, iv, ♭III), Nashville numbers always count from the major scale.
var DEG_MAJOR = { 0: [1, 0], 1: [2, -1], 2: [2, 0], 3: [3, -1], 4: [3, 0], 5: [4, 0], 6: [4, 1], 7: [5, 0], 8: [6, -1], 9: [6, 0], 10: [7, -1], 11: [7, 0] };
var DEG_MINOR = { 0: [1, 0], 1: [2, -1], 2: [2, 0], 3: [3, 0], 4: [3, 1], 5: [4, 0], 6: [4, 1], 7: [5, 0], 8: [6, 0], 9: [6, 1], 10: [7, 0], 11: [7, 1] };
var NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
var FN_LOW = { 'm': 1, 'm7': 1, 'm6': 1, 'mmaj7': 1, 'dim': 1, 'dim7': 1, 'm7b5': 1 };
var FN_ROMAN = { '': '', 'm': '', '7': '7', 'maj7': 'maj7', 'm7': '7', 'dim': '°', 'dim7': '°7', 'm7b5': 'ø7', '6': '6', 'm6': '6', 'aug': '+', 'sus4': 'sus4', 'sus2': 'sus2', '7sus4': '7sus4', 'mmaj7': 'maj7', '9': '9' };
var FN_NASH = { '': '', 'm': 'm', '7': '7', 'maj7': 'maj7', 'm7': 'm7', 'dim': '°', 'dim7': '°7', 'm7b5': 'ø7', '6': '6', 'm6': 'm6', 'aug': '+', 'sus4': 'sus4', 'sus2': 'sus2', '7sus4': '7sus4', 'mmaj7': 'm(maj7)', '9': '9' };
// The letter decides: in C, C♯°7 is ♯i°7 (it climbs to D) and D♭7 is ♭II7, though they share a key on the piano.
var SCALE_MAJOR = [0, 2, 4, 5, 7, 9, 11], SCALE_MINOR = [0, 2, 3, 5, 7, 8, 10];
function degreeOf(p, key, nashville) {
  if (p.was && pcOf(p.was) === pcOf(p)) p = p.was;
  var d = mod(NAT[p.l] + p.a - (NAT[key.l] + key.a), 12), step = mod(p.l - key.l, 7);
  var a = mod(d - (key.minor && !nashville ? SCALE_MINOR : SCALE_MAJOR)[step] + 6, 12) - 6;
  if (Math.abs(a) <= 1) return { n: step + 1, a: a };
  var g = (key.minor && !nashville ? DEG_MINOR : DEG_MAJOR)[d];
  return { n: g[0], a: g[1] };
}
function accMark(a) { return a < 0 ? '♭' : a > 0 ? '♯' : ''; }
function functionName(c, key, style) {
  var nash = style === 'nashville', g = degreeOf(c.root, key, nash), q = c.q;
  var tail = (nash ? FN_NASH : FN_ROMAN)[q];
  if (tail === undefined) {
    tail = Q[q] ? Q[q].sym : q;
    if (!nash) tail = tail.replace(/^m\((maj\d+)\)/, '$1').replace(/^m(?!aj)/, '');
  }
  var head = nash ? String(g.n) : ((FN_LOW[q] || (Q[q] && Q[q].lo.some(function (d, i) { return d === 2 && Q[q].iv[i] === 3; }))) ? NUMERALS[g.n].toLowerCase() : NUMERALS[g.n]);
  var out = accMark(g.a) + head + tail;
  if (c.bass) { var b = degreeOf(c.bass, key, nash); out += '/' + accMark(b.a) + b.n; }
  return out;
}
// A Nashville number as charts write it: the number and a quality mark on the line, the extension raised,
// and any slash bass back on the line. Raising keeps digits apart: C7♭9 in F is 5 with a small 7(♭9), never "57♭9".
function nashvilleParts(c, key) {
  var g = degreeOf(c.root, key, true), q = c.q, mark = '', sup = q;
  var take = function (n, m) { mark = m; sup = q.slice(n); };
  if (q === 'm7b5') { mark = 'ø'; sup = '7'; }
  else if (/^mmaj/.test(q)) take(1, '−');
  else if (/^m(?!aj)/.test(q)) take(1, '−');
  else if (/^dim/.test(q)) take(3, '°');
  else if (/^aug/.test(q)) take(3, '+');
  sup = sup.replace(/^6add9$/, '6/9').replace(/^((?:maj)?\d+)([b#].*)$/, '$1($2)').replace(/b/g, '♭').replace(/#/g, '♯');
  var bass = '';
  if (c.bass) { var b = degreeOf(c.bass, key, true); bass = '/' + accMark(b.a) + b.n; }
  return { base: accMark(g.a) + g.n + mark, sup: sup, bass: bass };
}
function chordAt(chords, t) {
  for (var i = chords.length - 1; i >= 0; i--) if (chords[i].start <= t + EPS) return chords[i];
  return chords[0] || null;
}

// Keep the chord's actual degrees, including extensions and alterations. A printed
// 7b9 must never sound as an unaltered 7, nor may a ninth be silently discarded.
function mapQuality(rawQ) {
  var q = plainQuality(rawQ);
  if (Object.prototype.hasOwnProperty.call(Q, q)) return q;
  var match = /^(mmaj|maj|dim|aug|m)?(13|11|9|7|6|5)?/.exec(q);
  var prefix = match[1] || '', number = Number(match[2] || 0), tail = q.slice(match[0].length);
  var degrees = [{ d: 1, iv: 0 }, { d: 3, iv: prefix === 'm' || prefix === 'mmaj' || prefix === 'dim' ? 3 : 4 },
    { d: 5, iv: prefix === 'dim' ? 6 : prefix === 'aug' ? 8 : 7 }];
  if (number === 5 && !prefix) degrees.splice(1, 1);
  if (number === 6) degrees.push({ d: 6, iv: 9 });
  if (number >= 7) degrees.push({ d: 7, iv: prefix === 'maj' || prefix === 'mmaj' ? 11 : prefix === 'dim' ? 9 : 10 });
  if (number >= 9) degrees.push({ d: 9, iv: 14 });
  if (number === 11) {
    degrees.push({ d: 11, iv: 17 });
    // A plain dominant 11 is conventionally a suspended sound. Keep its 11;
    // omit the major third rather than automatically sharpening the melody.
    if (!prefix) degrees = degrees.filter(function (x) { return x.d !== 3; });
  }
  // 13 does not require the natural 11: adding it against a major third is
  // an avoid-note clash. Explicit add11 / maj11 remains an authored choice.
  if (number === 13) degrees.push({ d: 13, iv: 21 });
  var natural = { 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 10, 9: 14, 11: 17, 13: 21 };
  while (tail) {
    var token = /^(sus[24]?|alt|(?:add|no)?[b#]?(?:13|11|9|[2-7]))/.exec(tail);
    if (!token) throw new Error('Unsupported chord quality “' + rawQ + '”. Use an explicit chord symbol such as m7, maj9 or 7b9.');
    var term = token[0]; tail = tail.slice(term.length);
    if (/^sus/.test(term)) {
      degrees = degrees.filter(function (x) { return x.d !== 3; });
      degrees.push({ d: term === 'sus2' ? 2 : 4, iv: term === 'sus2' ? 2 : 5 });
    } else if (term === 'alt') {
      // "alt" gives a choice of altered dominant tensions, not a demand to
      // sound the entire altered scale. Use b9 + b13, with 3 and b7 intact.
      degrees = [{ d: 1, iv: 0 }, { d: 3, iv: 4 }, { d: 7, iv: 10 }, { d: 9, iv: 13 }, { d: 13, iv: 20 }];
    } else {
      var d = Number(/\d+/.exec(term)[0]);
      if (/^no/.test(term)) degrees = degrees.filter(function (x) { return x.d !== d; });
      else {
        var al = term.indexOf('b') >= 0 ? -1 : term.indexOf('#') >= 0 ? 1 : 0;
        degrees = degrees.filter(function (x) {
          return x.d !== d || (d === 9 && al !== 0 && x.iv !== natural[d] && x.iv !== natural[d] + al);
        });
        degrees.push({ d: d, iv: natural[d] + al });
      }
    }
  }
  degrees.sort(function (a, b) { return a.iv - b.iv; });
  // A degree such as add13 can double a sixth. Keep one voice per pitch class.
  degrees = degrees.filter(function (x, i, all) { return !all.slice(i + 1).some(function (y) { return mod(y.iv - x.iv, 12) === 0; }); });
  Q[q] = { iv: degrees.map(function (x) { return x.iv; }), lo: degrees.map(function (x) { return x.d - 1; }),
    sym: formatDisplayQuality(q), name: qualityName(q) };
  return q;
}

// One spelling for the many ways people write a chord: CM7, CMaj7, Cma7 and CΔ are all "maj7"; C7-9 and C7(♭9) are "7b9".
function plainQuality(raw) {
  var q = String(raw || '').trim().replace(/♭/g, 'b').replace(/♯/g, '#').replace(/º/g, '°').replace(/[△∆^]/g, 'Δ').replace(/[−–]/g, '-')
    .replace(/6\/9/g, '6add9').replace(/^m\/(?=maj)/i, 'm').replace(/[(),\s]/g, '')
    .replace(/omit/gi, 'no').replace(/sus|add|alt|aug|dim|no/gi, function (w) { return w.toLowerCase(); })
    .replace(/(?:major|maj|ma|j)(?=\d|[#b]|$)/gi, 'maj').replace(/^dom(?=\d)/i, '')
    .replace(/^(?:minor|min|mi)/i, 'm').replace(/^-/, 'm').replace(/^\+/, 'aug').replace(/^[°o]/, 'dim')
    .replace(/^(m|dim|aug)?Δ(\d)?/, function (_, before, n) { return (before || '') + 'maj' + (n || '7'); })
    .replace(/^(m|dim|aug)?M(?=\d|[#b]|add|sus|$)/, '$1maj')
    .replace(/^[øh]7?/, 'ø').replace(/^ø(9|11)?/, function (_, n) { return 'm' + (n || '7') + 'b5'; })
    // After the first character a sign belongs to the number behind it: 7-9 is 7♭9, 7+9 is 7♯9, and a last + raises the 5th.
    .replace(/(.)-(?=\d)/g, '$1b').replace(/(.)\+(?=\d)/g, '$1#').replace(/(\d)(?:\+|aug)$/, '$1#5')
    .replace(/^dimmaj(\d+)/, 'mmaj$1b5').replace(/^augmaj(\d+)/, 'maj$1#5').replace(/^(?:aug|#)5$/, 'aug')
    .replace(/^maj(?!\d)/, '').replace(/^maj6/, '6').replace(/^(m?)69/, '$16add9')
    .replace(/^sus(7|9|13)(?!\d)/, '$1sus4').replace(/sus(?![24])/g, 'sus4');
  return q === 'alt' ? '7alt' : q;
}
// The suffix as it is printed. It always reads back as the same chord: C(♭5) keeps its brackets, because C♭5 is a chord on C♭.
function formatDisplayQuality(rawQ) {
  return plainQuality(rawQ).replace(/^dim/, '°').replace(/^m(7|9|11)b5$/, 'ø$1').replace(/^aug/, '+')
    .replace(/^mmaj(\d+)/, 'm(maj$1)').replace(/^(m?)6add9/, '$16/9').replace(/^([b#].*)$/, '($1)')
    .replace(/b/g, '♭').replace(/#/g, '♯');
}
// "13b9" in words: dominant thirteenth, flat ninth.
var NTH = { 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 9: 'ninth', 11: 'eleventh', 13: 'thirteenth' };
function qualityName(q) {
  var half = /^m(7|9|11)b5(.*)$/.exec(q);
  var m = half ? [null, null, half[1], half[2]] : /^(mmaj|maj|dim|aug|m)?(13|11|9|7|6|5)?(.*)$/.exec(q);
  var kind = half ? 'half-diminished' : { mmaj: 'minor-major', maj: 'major', dim: 'diminished', aug: 'augmented', m: 'minor' }[m[1]] ||
    (Number(m[2]) >= 7 ? 'dominant' : 'major');
  if (/^7alt/.test(q)) return 'altered dominant: flat ninth and flat thirteenth, no fifth';
  var words = q === '5' ? 'power chord: root and fifth, no third' : kind + ' ' + (m[2] ? NTH[m[2]] : 'triad');
  (m[3].match(/sus[24]|(?:add|no)?[b#]?(?:13|11|9|[2-7])/g) || []).forEach(function (t) {
    var n = NTH[/\d+/.exec(t)[0]], sign = /b/.test(t) ? 'flat ' : /#/.test(t) ? 'sharp ' : '';
    words += ', ' + (/^sus/.test(t) ? 'suspended ' : /^no/.test(t) ? 'no ' : sign && !/^add/.test(t) ? '' : 'added ') + sign + n;
  });
  return words;
}

/* ================================================================ parsing */
// A 3 after the duration letter makes it a triplet: three e3 notes fill one beat, three q3 fill two.
var NOTE_RE = /^([A-G])(##|bb|#|b)?(\d)([whqes])(3)?(\.)?(~)?$/;
var REST_RE = /^r\d?([whqes])(3)?(\.)?$/;
var CHORD_RE = /^([A-G])(##|bb|#|b)?((?:m?6\/9|m\/[Mm]aj)?[^\/: \t\r\n]*)(?:\/([A-G])(##|bb|#|b)?)?(?::([\d.]+))?$/;

function parseChordBar(text, song, bar) {
  var sb = song.scoreBars && song.scoreBars.find(function (b) { return b.bar === bar; });
  var barLen = sb ? sb.len : song.M;
  var pos = sb ? sb.start : (bar - 1) * song.M;
  var toks = text.split(/\s+/).filter(Boolean), parsed = [], fixed = 0, free = 0;
  toks.forEach(function (tok) {
    var m = CHORD_RE.exec(tok);
    if (!m) throw new Error('Check the chord “' + tok + '”. Try a name like C, Am or G7.');
    var beats = m[6] ? Number(m[6]) : null;
    if (beats !== null && (!Number.isFinite(beats) || beats <= 0)) throw new Error('Use chord durations greater than zero.');
    if (beats) fixed += beats; else free++;
    var q = mapQuality(m[3]);
    var display = formatDisplayQuality(m[3]);
    var bass = m[4] ? { l: LETTERS.indexOf(m[4]), a: m[5] ? (m[5][0] === '#' ? m[5].length : -m[5].length) : 0 } : null;
    parsed.push({
      root: { l: LETTERS.indexOf(m[1]), a: m[2] ? (m[2][0] === '#' ? m[2].length : -m[2].length) : 0 },
      q: q,
      display: display,
      bass: bass,
      beats: beats
    });
  });
  if (parsed.length && (fixed > barLen + EPS || (!free && !near(fixed, barLen)) || (free && fixed >= barLen - EPS))) {
    throw new Error('Check your chord durations. They must fill measure ' + bar + ' (' + barLen + ' quarter-note beats).');
  }
  var share = free ? (barLen - fixed) / free : 0;
  return parsed.map(function (c) {
    var dur = c.beats || share;
    var entry = { start: pos, dur: dur, root: c.root, q: c.q, display: c.display, bass: c.bass, bar: bar };
    pos += dur;
    return entry;
  });
}

// A root students can read: never a double sharp or flat. `was` keeps the strict spelling (A𝄫7 as the tritone substitute
// in G♭), so the Roman numeral still says ♭II7 and is the same in every key.
function plainRoot(p, flat) {
  if (Math.abs(p.a) <= 1) return { l: p.l, a: p.a };
  var r = respell(p.midi, flat === undefined ? p.a < 0 : flat);
  return { l: r.l, a: r.a, was: { l: p.l, a: p.a } };
}
function shiftChord(chord, from, to) {
  var sh = shiftBetween(from, to), flat = keySig(to) < 0;
  function strict(note) { var n = note.was || note; return spellAt(n.l + 28 + sh.letters, pitch(n.l + 28, n.a).midi + sh.semis); }
  var root = plainRoot(strict(chord.root), flat), bass = chord.bass;
  if (bass) {
    // The bass keeps its place in the chord: D♭/F down a half step is C/E, and up one is D/F♯, never D/G♭.
    var moved = strict(bass), over = pitch(root.l + 28, root.a);
    var p = spellAt(over.dia + mod(bass.l - chord.root.l, 7), over.midi + mod(pcOf(bass) - pcOf(chord.root), 12));
    bass = plainRoot(p, flat);
    if (bass.was || moved.l !== bass.l) bass.was = { l: moved.l, a: moved.a };
  }
  return Object.assign({}, chord, { root: root, bass: bass });
}
// The same chord however it is written: saved shapes are looked up by this, so tidier names never lose one.
var SIGNATURES = new Map();
function chordSignature(name) {
  if (!SIGNATURES.has(name)) {
    var out = name;
    try {
      var c = parseChordBar(String(name).replace(/♭/g, 'b').replace(/♯/g, '#').replace(/𝄫/g, 'bb').replace(/𝄪/g, '##'), { M: 4 }, 1)[0];
      out = [pcOf(c.root), Q[c.q].iv.map(function (iv) { return mod(iv, 12); }).sort().join('.'), c.bass ? pcOf(c.bass) : ''].join('|');
    } catch (e) { /* not a chord name: it only matches itself */ }
    SIGNATURES.set(name, out);
  }
  return SIGNATURES.get(name);
}

export {
  chordLabelEm,
  realbookChord, TRIADS, mapQuality, chordTones, chordAt, NOTE_RE, REST_RE, parseChordBar,
  Q, triadQuality, triadDegree, triadSteps, chordPitch, chordName, functionName, nashvilleParts,
  formatDisplayQuality, shiftChord, toneInfo, chordRecipe, plainRoot, plainQuality, chordSignature,
};
