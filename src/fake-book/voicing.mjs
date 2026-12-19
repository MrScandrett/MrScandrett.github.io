import { LETTERS, NAT, ACC, mod, pitch, spellAt, respell, noteName, keyPc, keySig, keyAcc } from "./pitches.mjs";
import { Q, chordTones, chordPitch, mapQuality } from "./chords.mjs";

/* ================================================================ voicings */
var VOICING = {
  root: { label: 'Root position', tip: 'The root on the bottom, then the 3rd and 5th (and 7th) stacked above.' },
  inv1: { label: '1st inversion', tip: 'The root moves up an octave, so the 3rd is on the bottom.', k: 1 },
  inv2: { label: '2nd inversion', tip: 'The 5th is on the bottom.', k: 2 },
  inv3: { label: '3rd inversion', tip: 'For seventh chords, the 7th is on the bottom. Triads only have two inversions, so they wrap back to root position.', k: 3 },
  melodyTop: { label: 'Melody on top', term: 'voice leading', tip: 'Keep the tune as the highest note. Hold shared notes below it and move the remaining fingers by small steps. Play wider shapes with two hands. The bass part carries slash notes.' },
  smooth: { label: 'Smooth progression', term: 'voice leading', tip: 'Chooses inversions across the whole progression to reduce movement between voices in a middle keyboard register.' },
  common: { label: 'Hold common tones', term: 'voice leading', tip: 'Favors keeping shared notes in the same octave, then minimizes movement. Suggested piano voicings; slash-chord bass is played separately.' },
  shellSmooth: { label: 'Smooth shells', term: 'shell voicing', tip: 'Connects root, 3rd and the upper color tone (usually the 7th) with small steps. Triads keep all three tones.' },
  open: { label: 'Open / drop 2', tip: 'Lowers the second-highest tone an octave, then connects these wider piano voicings with small steps. Check the stretch before playing.' },
  shell: { label: 'Shell', term: 'shell voicing', tip: 'Root, 3rd and 7th for seventh chords; a 6th for sixth chords. Triads keep their tones, and suspended chords keep the suspension instead of a 3rd.' }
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
function voiceCandidates(c, mode) {
  var rp = rootPosition(c);
  if (mode === 'shellSmooth') rp = shellNotes(c);
  // Mechanical drop voicings start from close position, including extended
  // chords whose symbol formula spans more than an octave.
  rp = rp.map(function (m) { return rp[0] + mod(m - rp[0], 12); }).sort(function (a, b) { return a - b; });
  var candidates = [], seen = {};
  for (var k = 0; k < rp.length; k++) for (var o = -24; o <= 24; o += 12) {
    var notes = rotate(rp, k).map(function (x) { return x + o; }).sort(function (a, b) { return a - b; });
    if (mode === 'open' && notes.length >= 2) {
      notes[notes.length - 2] -= 12;
      notes.sort(function (a, b) { return a - b; });
    }
    // Bass runs C2–G3. A G3 piano floor also prevents low clusters
    // between the two lanes, including chromatic walking approaches.
    if (notes[0] < 55 || notes[notes.length - 1] > 84 || !clearPianoSpacing(notes, c)) continue;
    var key = notes.join(',');
    if (seen[key]) continue;
    seen[key] = true;
    var mean = notes.reduce(function (a, b) { return a + b; }, 0) / notes.length;
    candidates.push({ notes: notes, register: Math.abs(mean - 62) * .12 });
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
function voiceChords(chords, mode, tops = []) {
  if (!chords.length) return [];
  if (['melodyTop', 'smooth', 'common', 'shellSmooth', 'open'].indexOf(mode) >= 0) {
    // Dynamic programming: choose a connected path through all chord candidates,
    // rather than a locally good inversion that forces a large leap next time.
    var layers = chords.map(function (c,i) { return mode==='melodyTop' ? beneathMelody(c,tops[i]) : voiceCandidates(c, mode); });
    layers.forEach(function (layer, index) {
      layer.forEach(function (candidate) {
        candidate.cost = index ? Infinity : candidate.register;
        candidate.previous = -1;
        if (!index) return;
        layers[index - 1].forEach(function (prev, pi) {
          var cost = prev.cost + (mode==='melodyTop' ? voiceMotion(prev.notes.slice(0,-1),candidate.notes.slice(0,-1),true) : voiceMotion(prev.notes, candidate.notes, mode === 'common')) + candidate.register;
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
  return chords.map(function (c) {
    var rp = rootPosition(c);
    if (mode === 'shell') {
      return raisePianoRegister(shellNotes(c));
    }
    var kk = (VOICING[mode] && VOICING[mode].k) || 0;
    return raisePianoRegister(recenter(rotate(rp, kk % rp.length), 61));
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
    name = bName + ' in bass (' + name + ')';
  }
  return { bottom: name, spelled: notes.map(function (m) {
    var tn = tones.find(function (t) { return t.pc === mod(m, 12); }) || { l: respell(m).l, a: respell(m).a };
    var p = spellAt(Math.floor((m - NAT[tn.l] - tn.a) / 12 - 1) * 7 + tn.l, m);
    return noteName(p) + p.o;
  }) };
}

// Rebuild suggestions from the source progression on every refresh; never accumulate changes.
// `accept(chord, was)` says whether a chord suits the melody above it (reharm.mjs passes its `fits`). A new root must suit
// it, or the old chord stays; an added tone only has to leave the melody no worse off than before.
function permuteChords(chords, key, settings, accept = () => true) {
  var tonic = keyPc(key);
  var rootPc = function (c) { return mod(NAT[c.root.l] + c.root.a, 12); };
  var rootOver = function (next, letters, semis) {
    var p = spellAt(next.root.l + letters, NAT[next.root.l] + next.root.a + 12 + semis);
    return { l: p.l, a: p.a };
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
        var degree = mod(pc - tonic, 12);
        var resolvesFifth = falls && ['', 'maj7', 'm', 'm7'].indexOf(next.q) >= 0 && (key.minor || degree !== 0);
        addTone(degree === 7 || resolvesFifth || (key.minor && degree === 10) ? '7' : 'maj7');
      }
      else if (c.q === 'm') addTone('m7');
      else if (c.q === 'dim') addTone('m7b5');
    }
    // A dominant falling a fifth may be replaced by a dominant a tritone away. The tune's opening home chord stays.
    if (settings.theoryTritone && falls && (c.q === '7' || c.q === '9') && !c.bass && !opensHome) {
      var sub = Object.assign({}, c, { root: rootOver(next, 1, 1), display: null });
      if (accept(sub)) c = sub;
    }
    if (settings.theoryNinths && c.q === '7') {
      var minorTarget = next && (next.q === 'm' || next.q === 'm7') && mod(rootPc(c) - rootPc(next), 12) === 7;
      addTone(minorTarget ? mapQuality('7b9') : '9');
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
  voiceCandidates, voiceMotion, clearLowIntervals, clearPianoSpacing, VOICING,
  rootPosition, rotate, voiceChords, describeVoicing, permuteChords, intervalVoice,
};
