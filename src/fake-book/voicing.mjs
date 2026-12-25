import { LETTERS, NAT, ACC, mod, pitch, spellAt, noteName, keyPc, keySig, keyAcc } from "./pitches.mjs";
import { Q, chordTones, chordPitch, mapQuality, plainRoot } from "./chords.mjs";
import { rootlessForms, quartalForms } from "./piano-styles.mjs";

/* ================================================================ voicings */
var VOICING = {
  root: { label: 'Root position', tip: 'The root on the bottom, then the 3rd and 5th (and 7th) stacked above.', group: 'One position' },
  inv1: { label: '1st inversion', tip: 'The root moves up an octave, so the 3rd is on the bottom.', k: 1, group: 'One position' },
  inv2: { label: '2nd inversion', tip: 'The 5th is on the bottom.', k: 2, group: 'One position' },
  inv3: { label: '3rd inversion', tip: 'For seventh chords, the 7th is on the bottom. Triads only have two inversions, so they wrap back to root position.', k: 3, group: 'One position' },
  shell: { label: 'Shell', term: 'shell voicing', tip: 'Root, 3rd and 7th for seventh chords; a 6th for sixth chords. Triads keep their tones, and suspended chords keep the suspension instead of a 3rd.', group: 'One position' },
  smooth: { label: 'Smooth progression', term: 'voice leading', tip: 'Plans the whole tune at once: shared notes stay, the others move by small steps, 7ths settle into the next chord, and the chords keep under the melody when they can.', group: 'Flowing chords' },
  common: { label: 'Hold common tones', term: 'voice leading', tip: 'Favors keeping shared notes in the same octave, then minimizes movement. Suggested piano voicings; slash-chord bass is played separately.', group: 'Flowing chords' },
  shellSmooth: { label: 'Smooth shells', term: 'shell voicing', tip: 'Connects root, 3rd and the upper color tone (usually the 7th) with small steps. Triads keep all three tones.', group: 'Flowing chords' },
  rootless: { label: 'Rootless A/B', term: 'rootless voicing', tip: 'For playing with a bass player, who has the root. Four notes with the 3rd or the 7th on the bottom, switching between the two so the hand hardly moves. Adds a 9th where it suits the key and the tune. Plain triads keep their root.', group: 'Jazz piano' },
  open: { label: 'Open / drop 2', tip: 'Lowers the second-highest tone an octave, then connects these wider piano voicings with small steps. Check the stretch before playing.', group: 'Jazz piano' },
  drop3: { label: 'Drop 3', tip: 'Lowers the third-highest tone an octave, leaving a wide gap above the lowest note. Play it with two hands. Chords of three notes use drop 2.', group: 'Jazz piano' },
  quartal: { label: 'Stacked 4ths', term: 'quartal harmony', tip: 'Builds chords from 4ths instead of 3rds, the open modern sound of “So What”. Chords whose notes don’t stack in 4ths are played close together.', group: 'Jazz piano' },
  melodyTop: { label: 'Melody on top', term: 'voice leading', tip: 'Keep the tune as the highest note. Hold shared notes below it and move the remaining fingers by small steps. Play wider shapes with two hands. The bass part carries slash notes.', group: 'Solo piano with the tune' },
  block: { label: 'Block chords', tip: 'Locked hands: the right hand plays a full chord under every melody note, and the left hand doubles the tune an octave lower. Notes passing between chord tones get a diminished chord, and very quick notes stay as octaves.', group: 'Solo piano with the tune' },
  spread: { label: 'Two-hand ballad', tip: 'A piano on its own. The left hand holds the root with a 5th or 7th; the right hand plays the tune with the rest of the chord under it. The band’s bass player rests.', group: 'Solo piano with the tune' },
  stride: { label: 'Stride', tip: 'A piano on its own. The left hand swings between a low bass note and a chord in the middle while the right hand plays the tune. The band’s bass player rests.', group: 'Solo piano with the tune' },
  evans: { label: 'Bill Evans', term: 'rootless voicing', tip: 'In the manner of Bill Evans’s trio. The left hand plays rootless chords in the middle of the keyboard, moving by small steps, and the bass player has the roots. The right hand sings the tune with a note or two under it. Where a dominant leads home, a simple triad goes over its 3rd and 7th. Adds 6ths, 7ths and 9ths the symbols don’t show. Play the top note a little louder than the rest.', group: 'Solo piano with the tune' }
};
function rootPosition(c) {
  var pc = mod(NAT[c.root.l] + c.root.a, 12), base = 48 + pc;
  if (base > 55) base -= 12;
  if (base < 48) base += 12;
  return Q[c.q].iv.map(function (iv) { return base + iv; });
}
function rotate(notes, k) {
  var n = notes.slice();
  for (var i = 0; i < k; i++) { var low = n.shift(); n.push(low + 12); n.sort(function (a, b) { return a - b; }); }
  return n;
}
// An inversion is named for the tone on the bottom, so find that tone rather than counting places: an 11 chord has no 3rd
// and its 4th stands in; a chord without the tone asked for stays in root position.
var BOTTOMS = [null, [3, 2, 4, 11], [5], [7, 6]];
function invert(c, k) {
  var notes = rootPosition(c).sort(function (a, b) { return a - b; }), lo = Q[c.q].lo;
  var d = k && BOTTOMS[k].find(function (x) { return lo.indexOf(x - 1) >= 0; });
  if (!d) return notes;
  var pc = mod(notes[0] + Q[c.q].iv[lo.indexOf(d - 1)], 12);
  while (mod(notes[0], 12) !== pc) notes = rotate(notes, 1);
  return notes;
}
function recenter(n, target) {
  var mean = n.reduce(function (a, b) { return a + b; }, 0) / n.length;
  var k = Math.round((target - mean) / 12);
  return n.map(function (x) { return x + 12 * k; });
}
// Compare voices from low to high; added/removed voices cost six semitones.
// Unlike index-only matching, this handles triads becoming seventh chords.
function voiceMotion(a, b, holdCommon) {
  var costs = Array.from({ length: a.length + 1 }, function () { return []; });
  for (var i = 0; i <= a.length; i++) costs[i][0] = i * 6;
  for (var j = 0; j <= b.length; j++) costs[0][j] = j * 6;
  for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
    var step = Math.abs(a[i - 1] - b[j - 1]);
    costs[i][j] = Math.min(costs[i - 1][j] + 6, costs[i][j - 1] + 6,
      costs[i - 1][j - 1] + step + (step > 7 ? (step - 7) * .5 : 0));
  }
  var cost = costs[a.length][b.length];
  if (holdCommon) {
    a.forEach(function (note) {
      if (b.some(function (next) { return mod(next, 12) === mod(note, 12); }) && b.indexOf(note) < 0) cost += 5;
    });
  }
  return cost;
}
// Which note goes where, pairing voices from low to high: [{ from, to }], with null for a voice that joins or drops out.
function voiceMoves(a, b) {
  var gap = 6, cost = [[0]], i, j, out = [];
  for (i = 0; i <= a.length; i++) for (j = 0, cost[i] = cost[i] || []; j <= b.length; j++) {
    if (i || j) cost[i][j] = Math.min(i ? cost[i - 1][j] + gap : Infinity, j ? cost[i][j - 1] + gap : Infinity, i && j ? cost[i - 1][j - 1] + Math.abs(a[i - 1] - b[j - 1]) : Infinity);
  }
  for (i = a.length, j = b.length; i || j;) {
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + Math.abs(a[i - 1] - b[j - 1])) out.unshift({ from: a[--i], to: b[--j] });
    else if (i && cost[i][j] === cost[i - 1][j] + gap) out.unshift({ from: a[--i], to: null });
    else out.unshift({ from: null, to: b[--j] });
  }
  return out;
}
// Half steps each voice travels per chord change, averaged over the tune.
function averageMove(voicings) {
  var sum = 0, n = 0;
  voicings.forEach(function (v, i) {
    if (!i || v.join() === voicings[i - 1].join()) return;
    voiceMoves(voicings[i - 1], v).forEach(function (m) { if (m.from !== null && m.to !== null) { sum += Math.abs(m.to - m.from); n++; } });
  });
  return n ? sum / n : 0;
}
function shellNotes(c) {
  var rp = rootPosition(c), lo = Q[c.q].lo;
  var middle = lo.indexOf(2);
  if (middle < 0) middle = lo.indexOf(1);
  if (middle < 0) middle = lo.indexOf(3);
  if (middle < 0) middle = lo.indexOf(10);
  var top = lo.indexOf(6);
  if (top < 0) top = lo.indexOf(5);
  if (top < 0) top = lo.indexOf(4);
  return rp.filter(function (_, i) { return i === 0 || i === middle || i === top; });
}
// Conservative keyboard register policy, not a universal orchestral LIL chart:
// keep seconds at F3 or above and thirds at C3 or above. The bass is separate.
function clearLowIntervals(notes) {
  for (var i = 0; i < notes.length; i++) for (var j = i + 1; j < notes.length; j++) {
    var gap = notes[j] - notes[i];
    if (gap > 0 && ((gap <= 2 && notes[i] < 53) || (gap <= 4 && notes[i] < 48))) return false;
  }
  return true;
}
function raisePianoRegister(notes) {
  while (notes[0] < 55 || !clearLowIntervals(notes)) notes = notes.map(function (m) { return m + 12; });
  return notes;
}
function clearPianoSpacing(notes, c) {
  if (!clearLowIntervals(notes)) return false;
  var rootPC = mod(NAT[c.root.l] + c.root.a, 12), iv = Q[c.q].iv;
  for (var i = 0; i < notes.length; i++) for (var j = i + 1; j < notes.length; j++) {
    var gap = notes[j] - notes[i];
    if (gap >= 13 && mod(gap, 12) === 1) {
      // An explicitly requested b9 is intentional; an inversion that puts
      // a root a minor ninth above a major seventh is avoidable.
      if (!(mod(notes[i], 12) === rootPC && mod(notes[j] - rootPC, 12) === 1 && iv.indexOf(13) >= 0)) return false;
    }
  }
  return true;
}
function offCenter(notes) { return Math.abs(notes.reduce(function (a, b) { return a + b; }, 0) / notes.length - 62) * .12; }
// Ready-made shapes, given in half steps above the root, in every octave the piano's lane allows.
function placeForms(c, forms) {
  var root = 48 + mod(NAT[c.root.l] + c.root.a, 12), out = [];
  forms.forEach(function (form) {
    for (var o = -12; o <= 36; o += 12) {
      var notes = form.map(function (n) { return root + n + o; });
      if (notes[0] >= 55 && notes[notes.length - 1] <= 81 && clearPianoSpacing(notes, c)) out.push({ notes: notes, register: offCenter(notes) });
    }
  });
  return out;
}
// Five fingers, five notes. A bigger chord leaves out what a pianist would: the plain 5th, then the plain 9th, then the
// root, which the bass is playing. Never the 3rd, the 7th or an altered tone.
function forOneHand(c, notes) {
  var iv = Q[c.q].iv, out = notes.map(function (m, i) { return { m: m, iv: iv[i] }; });
  [7, 14, 0].forEach(function (drop) { if (out.length > 5) out = out.filter(function (t) { return t.iv !== drop; }); });
  return out.map(function (t) { return t.m; });
}
// ctx: { key, next, over } lets rootless and stacked-4th chords choose added notes that suit the key and the tune.
function voiceCandidates(c, mode, ctx) {
  var forms = mode === 'rootless' ? rootlessForms(c, ctx) : mode === 'quartal' ? quartalForms(c, ctx) : null;
  if (forms) {
    var placed = placeForms(c, forms);
    if (placed.length) return placed;
  }
  var rp = rootPosition(c);
  if (mode === 'shellSmooth') rp = shellNotes(c);
  else rp = forOneHand(c, rp);
  // Mechanical drop voicings start from close position, including extended
  // chords whose symbol formula spans more than an octave.
  rp = rp.map(function (m) { return rp[0] + mod(m - rp[0], 12); }).sort(function (a, b) { return a - b; });
  var candidates = [], seen = {};
  for (var k = 0; k < rp.length; k++) for (var o = -24; o <= 24; o += 12) {
    var notes = rotate(rp, k).map(function (x) { return x + o; }).sort(function (a, b) { return a - b; });
    if ((mode === 'open' || mode === 'drop3') && notes.length >= 2) {
      notes[notes.length - (mode === 'drop3' && notes.length > 3 ? 3 : 2)] -= 12;
      notes.sort(function (a, b) { return a - b; });
    }
    // Bass runs C2–G3. A G3 piano floor also prevents low clusters
    // between the two lanes, including chromatic walking approaches.
    if (notes[0] < 55 || notes[notes.length - 1] > 84 || !clearPianoSpacing(notes, c)) continue;
    var key = notes.join(',');
    if (seen[key]) continue;
    seen[key] = true;
    // A half step between the two highest notes blurs the line on top.
    var blur = notes.length > 2 && notes[notes.length - 1] - notes[notes.length - 2] === 1 ? COST.blur : 0;
    candidates.push({ notes: notes, register: offCenter(notes) + blur });
  }
  if (!candidates.length) throw new Error('No clear piano voicing for ' + c.q);
  return candidates;
}
// Keep the exact melody pitch, including passing tones. The separate bass
// part supplies the root when a close shell needs to omit it.
function beneathMelody(c, top) {
  if (top == null) return voiceCandidates(c,'smooth');
  const pcs = [...new Set(rootPosition(c).map(m=>mod(m,12)))];
  const required = shellNotes(c).map(m=>mod(m,12));
  const available = [];
  for (let m=Math.max(21,top-16);m<=top-2;m++) {
    if (pcs.includes(m%12) && m%12!==top%12) available.push(m);
  }
  const choices=[];
  function add(lower) {
    const notes=[...lower,top];
    if (!clearPianoSpacing(notes,c)) return;
    const missing=required.reduce((sum,pc,i)=>sum+(notes.some(m=>m%12===pc)?0:i===0?4:9),0);
    const size=Math.min(4,pcs.length+(pcs.includes(top%12)?0:1));
    const width=top-notes[0];
    choices.push({notes,register:missing+Math.abs(size-notes.length)*3+Math.max(0,width-12)*1.25+Math.max(0,48-notes[0])*.35});
  }
  for (let i=0;i<available.length;i++) {
    const a=available[i];
    add([a]);
    for(let j=i+1;j<available.length && available[j]-a<=12;j++){
      const b=available[j];
      if (b-a===12) continue;
      add([a,b]);
      for(let k=j+1;k<available.length && available[k]-a<12;k++) add([a,b,available[k]]);
    }
  }
  return choices.length ? choices : [{notes:[top],register:0}];
}

// Plan a new grip at every melody attack and every change under a held note.
export function pianoFollow(chords,events) {
  const attacks=[], melody=events.filter(e=>e.p);
  let i=0;
  chords.forEach((c,ci)=>{
    const end=c.start+c.dur;
    while(i<melody.length && melody[i].start+melody[i].dur<=c.start+1e-6) i++;
    const first=attacks.length;
    for(let j=i;j<melody.length && melody[j].start<end-1e-6;j++){
      const e=melody[j], start=Math.max(e.start,c.start);
      attacks.push({ci,start,end:Math.min(end,e.start+e.dur),event:e,top:e.p.midi});
    }
    if (attacks.length===first) attacks.push({ci,start:c.start,end,top:null});
  });
  const grips=voiceChords(attacks.map(a=>chords[a.ci]),'melodyTop',attacks.map(a=>a.top));
  const voicings=[], byNote=new Map();
  attacks.forEach((a,j)=>{
    a.notes=grips[j];
    voicings[a.ci] ??= a.notes;
    if(a.event && !byNote.has(a.event)) byNote.set(a.event,a.notes);
  });
  return {attacks,voicings,byNote};
}
/* ---- what the planner weighs. Every number is in half steps of movement: an unresolved 7th costs as much as moving a
   voice that far. They were set by measuring all 225 tunes (tests/fake-book-voice-leading.test.mjs holds the results). */
var LED = ['smooth', 'common', 'shellSmooth', 'open', 'drop3', 'rootless', 'quartal'];
// Whole piano parts built around the tune (piano-arrange.mjs). Asked only for chords, they play the smooth progression.
var SOLO = ['melodyTop', 'block', 'spread', 'stride', 'evans'];
var COST = { unresolved: 5, blur: 3, above: .7, rub: 6, seam: .5 };
// Notes that want to go somewhere: a 7th, a sus 4 and a flat 9th fall by step, and the 3rd of a V chord rises to the new
// root. Each is { pc, to: [half steps] }, listed only when the next chord has the note it wants and not the note itself.
function tendencies(c, next) {
  var root = mod(NAT[c.root.l] + c.root.a, 12), lo = Q[c.q].lo, iv = Q[c.q].iv;
  var nextRoot = mod(NAT[next.root.l] + next.root.a, 12), tones = Q[next.q].iv.map(function (x) { return mod(nextRoot + x, 12); });
  var at = function (d) { var i = lo.indexOf(d - 1); return i < 0 ? null : iv[i]; };
  var out = [], want = function (semis, to) {
    var pc = mod(root + semis, 12);
    to = to.filter(function (o) { return tones.indexOf(mod(pc + o, 12)) >= 0; });
    if (to.length && tones.indexOf(pc) < 0) out.push({ pc: pc, to: to });
  };
  if (at(7) !== null) want(at(7), [-1, -2]);
  if (at(3) === 4 && at(7) === 10 && mod(nextRoot - root, 12) === 5) want(4, [1]);
  if (at(3) === null && at(4) === 5) want(5, [-1, -2]);
  if (at(9) === 13) want(13, [-1]);
  return out;
}
function unresolved(tends, a, b) {
  return tends.filter(function (t) {
    var from = a.filter(function (m) { return mod(m, 12) === t.pc; });
    return from.length && !from.some(function (m) { return t.to.some(function (o) { return b.indexOf(m + o) >= 0; }); });
  }).length;
}
// The tune belongs on top: chords pay for sitting above it, and for a note a half step from it, by how long that lasts.
function againstMelody(c, notes, melody) {
  var top = notes[notes.length - 1], cost = 0;
  melody.forEach(function (e) {
    var share = (Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start)) / c.dur;
    cost += share * (Math.min(12, Math.max(0, top - e.p.midi)) * COST.above + (notes.some(function (m) { return Math.abs(m - e.p.midi) === 1; }) ? COST.rub : 0));
  });
  return cost;
}
// What it costs to go from one voicing to the next.
function transition(mode, tends, a, b) {
  return voiceMotion(a, b, mode === 'common') + unresolved(tends, a, b) * COST.unresolved;
}
// The cheapest route through every chord of the tune, including the way back to the first chord for the next chorus.
// Planning it whole is what stops a good first move from forcing a bad leap four bars later.
function leadVoices(chords, mode, melody, fixed, key) {
  var notes = (melody || []).filter(function (e) { return e.p; }), at = 0;
  var layers = chords.map(function (c, ci) {
    if (fixed[ci]) return [{ notes: fixed[ci], own: 0 }];
    var over = [];
    if (notes.length && c.dur > 0) {
      while (at < notes.length && notes[at].start + notes[at].dur <= c.start + 1e-6) at++;
      for (var j = at; j < notes.length && notes[j].start < c.start + c.dur - 1e-6; j++) over.push(notes[j]);
    }
    return voiceCandidates(c, mode, { key: key, next: chords[(ci + 1) % chords.length], over: over }).map(function (v) { return { notes: v.notes, own: v.register + againstMelody(c, v.notes, over) }; });
  });
  return cheapest(layers, function (p, i) {
    var tends = tendencies(chords[p], chords[i]);
    return function (u, v) { return transition(mode, tends, u.notes, v.notes) * (i ? 1 : COST.seam); };
  }).map(function (v) { return v.notes; });
}
// One choice from each layer, at the lowest total: each choice's `own` cost plus stepCost(from, to)(a, b) between neighbours,
// including the step from the last layer back to the first.
function cheapest(layers, stepCost) {
  var steps = layers.map(function (layer, i) {
    var p = (i || layers.length) - 1, step = stepCost(p, i);
    return layer.map(function (v) { return layers[p].map(function (u) { return step(u, v); }); });
  });
  var best = { cost: Infinity };
  layers[0].forEach(function (first, start) {
    var costs = layers[0].map(function (v, i) { return i === start ? v.own : Infinity; }), back = [];
    for (var i = 1; i < layers.length; i++) {
      var came = [];
      costs = layers[i].map(function (v, vi) {
        var low = Infinity;
        costs.forEach(function (sum, ui) { if (sum + steps[i][vi][ui] < low) { low = sum + steps[i][vi][ui]; came[vi] = ui; } });
        return low + v.own;
      });
      back[i] = came;
    }
    costs.forEach(function (sum, vi) {
      var cost = sum + (layers.length > 1 ? steps[0][start][vi] : 0);
      if (cost < best.cost) best = { cost: cost, end: vi, back: back };
    });
  });
  var out = [];
  for (var i = layers.length - 1, k = best.end; i >= 0; i--) { out[i] = layers[i][k]; if (i) k = best.back[i][k]; }
  return out;
}
// `melody` (the tune's events, concert pitch) lets the connected styles keep out of its way. `fixed[i]` is a shape the
// student chose for chord i: it stays, and the chords around it lead into and out of it.
function voiceChords(chords, mode, tops = [], { melody, fixed = [], key } = {}) {
  if (!chords.length) return [];
  if (SOLO.indexOf(mode) >= 0 && !tops.length) mode = 'smooth';
  if (LED.indexOf(mode) >= 0) return leadVoices(chords, mode, melody, fixed, key);
  if (mode === 'melodyTop') {
    var layers = chords.map(function (c,i) { return beneathMelody(c,tops[i]); });
    layers.forEach(function (layer, index) {
      layer.forEach(function (candidate) {
        candidate.cost = index ? Infinity : candidate.register;
        candidate.previous = -1;
        if (!index) return;
        layers[index - 1].forEach(function (prev, pi) {
          var cost = prev.cost + voiceMotion(prev.notes.slice(0,-1),candidate.notes.slice(0,-1),true) + candidate.register;
          if (cost < candidate.cost) { candidate.cost = cost; candidate.previous = pi; }
        });
      });
    });
    var last = layers[layers.length - 1], best = 0;
    last.forEach(function (candidate, i) { if (candidate.cost < last[best].cost) best = i; });
    var result = [];
    for (var i = layers.length - 1; i >= 0; i--) {
      result[i] = layers[i][best].notes;
      best = layers[i][best].previous;
    }
    return result;
  }
  return chords.map(function (c, ci) {
    if (fixed[ci]) return fixed[ci];
    if (mode === 'shell') return raisePianoRegister(shellNotes(c));
    return raisePianoRegister(recenter(invert(c, (VOICING[mode] && VOICING[mode].k) || 0), 61));
  });
}
// Named by interval, not position: a sus chord's second tone is a 2nd or 4th, not a 3rd; dim7's 9 semitones is its 7th.
var BOTTOM_NAMES = { 0: 'root', 2: '2nd', 3: '3rd', 4: '3rd', 5: '4th', 6: '5th', 7: '5th', 8: '5th', 9: '6th', 10: '7th', 11: '7th', 14: '9th' };
function describeVoicing(c, notes) {
  var tones = chordTones(c), low = mod(notes[0], 12);
  var idx = tones.findIndex(function (t) { return t.pc === low; }), iv = Q[c.q].iv[idx];
  var degree = idx >= 0 ? Q[c.q].lo[idx] + 1 : 0;
  var name = degree ? (degree === 1 ? 'root' : degree === 2 ? '2nd' : degree === 3 ? '3rd' : degree + 'th') : BOTTOM_NAMES[iv] || '';
  if (c.bass) {
    var bName = LETTERS[c.bass.l] + ACC[c.bass.a];
    name = bName + ' in the bass';
  }
  return { bottom: name, spelled: notes.map(function (m) { var p = chordPitch(c, m); return noteName(p) + p.o; }) };
}

// Rebuild suggestions from the source progression on every refresh; never accumulate changes.
// `accept(chord, was)` says whether a chord suits the melody above it (reharm.mjs passes its `fits`). A new root must suit
// it, or the old chord stays; an added tone only has to leave the melody no worse off than before.
// Which 9th a dominant takes. On its way to a minor chord, the flat one. On its way to a major chord, the plain one. Anywhere
// else (E7 held for two bars, or E7 going to F in C) it takes whichever the key has.
function wantsFlatNine(c, next, key) {
  var root = mod(NAT[c.root.l] + c.root.a, 12), degree = mod(root - keyPc(key), 12);
  if (next && mod(root - NAT[next.root.l] - next.root.a, 12) === 7) return Q[next.q].iv.indexOf(3) >= 0;
  var scale = key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], inKey = function (n) { return scale.indexOf(mod(degree + n, 12)) >= 0; };
  return inKey(0) && !inKey(2) && inKey(1);
}
function permuteChords(chords, key, settings, accept = () => true) {
  var tonic = keyPc(key);
  var rootPc = function (c) { return mod(NAT[c.root.l] + c.root.a, 12); };
  var rootOver = function (next, letters, semis) {
    var from = next.root.was || next.root;
    return plainRoot(spellAt(from.l + letters, NAT[from.l] + from.a + 12 + semis));     // E𝄫7 reads better as D7
  };
  var out = [], led = false;                       // led: the last two chords out are a ii–V aimed at this one
  chords.forEach(function (original, i) {
    var c = Object.assign({}, original), next = chords[i + 1];
    var pc = rootPc(c), opensHome = i === 0 && pc === tonic;
    var falls = next && mod(pc - rootPc(next), 12) === 7, arriving = led;
    led = false;
    function addTone(q) {
      var richer = Object.assign({}, c, { q: q, display: null });
      if (accept(richer, c)) c = richer;
    }
    if (settings.theorySevenths) {
      if (c.q === '') {
        // V is dominant in both modes; a major bVII in minor also takes a minor seventh. A major home chord keeps
        // its own major seventh even before IV: I7 is a secondary dominant, which has its own setting.
        // Any other major chord takes the seventh its key has. II, III and VI in major and IV in minor (D in A minor) only have
        // the minor one: their major seventh would be a note from outside the key.
        var degree = mod(pc - tonic, 12), scale = key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
        var resolvesFifth = falls && ['', 'maj7', 'm', 'm7'].indexOf(next.q) >= 0 && (key.minor || degree !== 0);
        var outside = degree !== 0 && scale.indexOf(mod(degree + 11, 12)) < 0;
        addTone(degree === 7 || resolvesFifth || outside || (key.minor && degree === 10) ? '7' : 'maj7');
      }
      else if (c.q === 'm') addTone('m7');
      // vii in major and ii in minor are half-diminished. The leading-tone chord in minor and passing chords are fully diminished.
      else if (c.q === 'dim') addTone(mod(pc - tonic, 12) === (key.minor ? 2 : 11) ? 'm7b5' : 'dim7');
    }
    // A dominant falling a fifth may be replaced by a dominant a tritone away. The tune's opening home chord stays.
    if (settings.theoryTritone && falls && (c.q === '7' || c.q === '9') && !c.bass && !opensHome) {
      var sub = Object.assign({}, c, { root: rootOver(next, 1, 1), display: null });
      if (accept(sub)) c = sub;
    }
    if (settings.theoryNinths && c.q === '7') {
      addTone(wantsFlatNine(c, next, key) ? mapQuality('7b9') : '9');
    }
    // Split the preceding chord's time into ii–V, resolving at the next original onset. A home chord that opens the
    // tune keeps its first half, so the key is heard before anything leaves it. So does a chord the last ii–V leads
    // to, or that ii–V would never resolve (unless the new ii has the same root).
    var holds = opensHome || (arriving && next && pc !== mod(rootPc(next) + 2, 12));
    var room = holds ? c.dur / 2 : c.dur;
    if (settings.theoryApproach && next && room >= 2 && !c.bass &&
        (next.q === '' || next.q === 'maj7' || next.q === 'm' || next.q === 'm7') &&
        (c.root.l !== next.root.l || c.root.a !== next.root.a)) {
      var minor = next.q === 'm' || next.q === 'm7', half = room / 2, start = c.start + c.dur - room;
      var make = function (j, root, q) {
        return Object.assign({}, c, { start: start + j * half, dur: half, root: root, q: q, display: null, bass: null });
      };
      var two = make(0, rootOver(next, 1, 2), minor ? 'm7b5' : 'm7');
      // A natural ninth over V in minor raises the target's sixth degree, so use the conventional b9 there;
      // a tritone substitute retains its own natural 9.
      var fives = [];
      if (settings.theoryTritone) {
        if (settings.theoryNinths) fives.push(make(1, rootOver(next, 1, 1), '9'));
        fives.push(make(1, rootOver(next, 1, 1), '7'));
      }
      if (settings.theoryNinths) fives.push(make(1, rootOver(next, 4, 7), minor ? mapQuality('7b9') : '9'));
      fives.push(make(1, rootOver(next, 4, 7), '7'));
      var five = fives.find(function (x) { return accept(x); });
      if (five && accept(two)) {
        if (holds) out.push(Object.assign({}, c, { dur: c.dur - room }));
        out.push(two, five);
        led = true;
        return;
      }
    }
    out.push(c);
  });
  return out;
}
// A second line two or five scale steps under the melody. Given the chords, it listens to them: a note a half step
// above a chord tone moves to the nearest chord tone that stays under the melody. One exception, as in any tune: a
// short note off the beat may pass through while the chord itself belongs to the key.
function intervalVoice(events, key, interval, chords = []) {
  var steps = interval === 'thirds' ? -2 : -5, sig = keySig(key);
  var heard = chords.map(function (c) {
    var tones = chordTones(c), pcs = tones.map(function (t) { return t.pc; });
    if (c.bass) pcs.push(mod(NAT[c.bass.l] + c.bass.a, 12));
    return { c: c, start: c.start, end: c.start + c.dur, pcs: pcs,
      inKey: tones.every(function (t) { return keyAcc(sig, t.l) === t.a; }) };
  });
  var rubs = function (h, midi) { return !h.pcs.includes(mod(midi, 12)) && h.pcs.includes(mod(midi - 1, 12)); };
  function settle(e, p) {
    var passing = e.dur < 1 - 1e-6 && Math.abs(e.start - Math.round(e.start)) > 1e-6;
    var under = heard.map(function (h) {
      return { h: h, beats: Math.min(h.end, e.start + e.dur) - Math.max(h.start, e.start) };
    }).filter(function (u) { return u.beats > 1e-6; });
    var clash = function (midi) {
      return under.reduce(function (n, u) { return n + (rubs(u.h, midi) ? u.beats : 0); }, 0);
    };
    // A replacement must also not sit a half step under a tone of a chord it isn't in (G♭ under Aø7's G).
    var grates = function (midi) {
      return under.reduce(function (n, u) {
        return n + (!u.h.pcs.includes(mod(midi, 12)) && u.h.pcs.includes(mod(midi + 1, 12)) ? u.beats : 0);
      }, clash(midi));
    };
    var outside = function (midi) {                // beats spent over a chord that doesn't contain the note
      return under.reduce(function (n, u) { return n + (u.h.pcs.includes(mod(midi, 12)) ? 0 : u.beats); }, 0);
    };
    if (!clash(p.midi) || passing && under.every(function (u) { return u.h.inKey; })) return p;
    var best = null;
    for (var midi = e.p.midi - 2; midi >= e.p.midi - 12; midi--) {
      var home = under.find(function (u) { return u.h.pcs.includes(mod(midi, 12)); });
      if (!home) continue;
      // Clearing the clash comes first, then suiting every chord, then staying close; a bare second under the melody is a last choice.
      var cost = grates(midi) * 100 + outside(midi) * 3 + Math.abs(midi - p.midi) + (e.p.midi - midi === 2 ? 1.5 : 0);
      if (!best || cost < best.cost - 1e-6) best = { cost: cost, midi: midi, chord: home.h.c };
    }
    return best && best.cost < grates(p.midi) * 100 ? chordPitch(best.chord, best.midi) : p;
  }
  return events.map(function (e) {
    var p = e.p ? settle(e, pitch(e.p.dia + steps, keyAcc(sig, mod(e.p.l + steps, 7)))) : null;
    return { start: e.start, dur: e.dur, p: p, ps: p ? [p] : [] };
  });
}

export {
  voiceCandidates, voiceMotion, voiceMoves, averageMove, againstMelody, tendencies, transition, cheapest, COST, LED, SOLO, clearLowIntervals, clearPianoSpacing, VOICING,
  rootPosition, rotate, voiceChords, describeVoicing, permuteChords, wantsFlatNine, intervalVoice,
};
