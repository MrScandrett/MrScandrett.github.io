import { LETTERS, NAT, ACC, mod, pitch, spellAt, respell, noteName, keyPc, keySig, keyAcc } from "./pitches.mjs";
import { Q, chordTones, mapQuality } from "./chords.mjs";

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
function permuteChords(chords, key, settings) {
  var tonic = keyPc(key);
  var out = [];
  chords.forEach(function (original, i) {
    var c = Object.assign({}, original), next = chords[i + 1];
    var pc = mod(NAT[c.root.l] + c.root.a, 12);
    if (settings.theorySevenths) {
      if (c.q === '') {
        // V is dominant in both modes; a major bVII in minor also takes a minor seventh.
        var degree = mod(pc - tonic, 12);
        var resolvesFifth = next && ['', 'maj7', 'm', 'm7'].indexOf(next.q) >= 0 &&
          mod(pc - NAT[next.root.l] - next.root.a, 12) === 7;
        c.q = degree === 7 || resolvesFifth || (key.minor && degree === 10) ? '7' : 'maj7';
      }
      else if (c.q === 'm') c.q = 'm7';
      else if (c.q === 'dim') c.q = 'm7b5';
    }
    // A dominant falling a fifth may be replaced by a dominant a tritone away.
    if (settings.theoryTritone && next && (c.q === '7' || c.q === '9') &&
        mod(pc - NAT[next.root.l] - next.root.a, 12) === 7 && !c.bass) {
      var sub = spellAt(next.root.l + 1, NAT[next.root.l] + next.root.a + 13);
      c.root = { l: sub.l, a: sub.a };
    }
    if (settings.theoryNinths && c.q === '7') {
      var minorTarget = next && (next.q === 'm' || next.q === 'm7') &&
        mod(NAT[c.root.l] + c.root.a - NAT[next.root.l] - next.root.a, 12) === 7;
      c.q = minorTarget ? mapQuality('7b9') : '9';
    }
    if (c.q !== original.q || c.root !== original.root) c.display = null;
    // Split the preceding chord's time into ii–V, resolving at the next original onset.
    if (settings.theoryApproach && next && c.dur >= 2 && !c.bass &&
        (next.q === '' || next.q === 'maj7' || next.q === 'm' || next.q === 'm7') &&
        (c.root.l !== next.root.l || c.root.a !== next.root.a)) {
      var minor = next.q === 'm' || next.q === 'm7';
      [ [2, minor ? 'm7b5' : 'm7'], [7, settings.theoryNinths ? '9' : '7'] ].forEach(function (spec, j) {
        var r = spellAt(next.root.l + (j ? 4 : 1), NAT[next.root.l] + next.root.a + 12 + spec[0]);
        if (j && settings.theoryTritone) r = spellAt(next.root.l + 1, NAT[next.root.l] + next.root.a + 13);
        // A natural ninth over V in minor raises the target's sixth degree.
        // Use the conventional b9 here; a tritone substitute retains its own natural 9.
        var quality = j && minor && settings.theoryNinths && !settings.theoryTritone ? mapQuality('7b9') : spec[1];
        out.push(Object.assign({}, c, { start: c.start + j * c.dur / 2, dur: c.dur / 2,
          root: { l: r.l, a: r.a }, q: quality, display: null, bass: null }));
      });
    } else out.push(c);
  });
  return out;
}
function intervalVoice(events, key, interval) {
  var steps = interval === 'thirds' ? -2 : -5;
  return events.map(function (e) {
    var p = e.p ? pitch(e.p.dia + steps, keyAcc(keySig(key), mod(e.p.l + steps, 7))) : null;
    return { start: e.start, dur: e.dur, p: p, ps: p ? [p] : [] };
  });
}

export {
  voiceCandidates, voiceMotion, clearLowIntervals, clearPianoSpacing, VOICING,
  rootPosition, rotate, voiceChords, describeVoicing, permuteChords, intervalVoice,
};
