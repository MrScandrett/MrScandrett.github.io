import {Q, chordName, chordPitch, functionName, mapQuality} from './chords.mjs';
import {NAT, keySig, keyPc, respell, noteName, mod} from './pitches.mjs';

export const strings = [40,45,50,55,59,64];
export const pc = p => mod(NAT[p.l]+p.a,12);
export const interval = n => ['1','♭2','2','♭3','3','4','♯4','5','♭6','6','♭7','7'][mod(n,12)];
export function sounding(values,guitar) {
  return values.flatMap((v,i)=>Number.isInteger(v)?[v+(guitar?strings[i]:0)]:[]).sort((a,b)=>a-b);
}

// Compare pitch classes, retaining register for the bass. Prefer the chart's root
// for ambiguous sets (C6 vs Am7), then bass and diatonic roots.
export function identify(notes,source,key) {
  const pcs = [...new Set(notes.map(n=>mod(n,12)))];
  const root = pc(source.root), bass = pcs[0], flat = keySig(key)<0;
  const spell = n => n===root ? source.root : respell(60+n,flat);
  const scale = key.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
  const candidates = [];
  const qualities = new Set([source.q,'','m','7','maj7','m7','dim','dim7','m7b5','6','m6','aug','sus4','sus2','7sus4','mmaj7','9',
    ...['add9','madd9','maj9','m9','7b9','7#9','11','m11','13','maj13','m13','6add9','7#11'].map(mapQuality)]);
  for (const r of new Set([root,...pcs])) for (const q of qualities) {
    if (!Q[q]) continue;
    const tones = Q[q].iv.map(i=>mod(i,12));
    const actual = pcs.map(n=>mod(n-r,12));
    if (actual.some(n=>!tones.includes(n))) continue;
    const missing = tones.filter(n=>!actual.includes(n));
    const original = r===root && q===source.q;
    if (missing.length && !(original || (r===root && missing.length===1 && missing[0]===7 && actual.length>=3))) continue;
    const chord = {root:spell(r),q};
    chord.bass = bass===r ? null : chordPitch(chord,60+bass,flat);   // the bass is spelled as the chord spells it: A/C♯, not A/D♭
    const score = (r===root?8:0)+(original?2:0)+(r===bass?3:0)+Number(scale.includes(mod(r-keyPc(key),12)))-missing.length*12;
    const suffix = missing.length?' (no '+missing.map(interval).join(', ')+')':'';
    candidates.push({score,chord,name:chordName(chord)+suffix,roman:functionName(chord,key,'roman')});
  }
  return candidates.sort((a,b)=>b.score-a.score)[0] || {name:pcs.map(n=>noteName(spell(n))).join(' · '),roman:'Custom tones'};
}
