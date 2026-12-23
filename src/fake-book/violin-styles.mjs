import {pitch, keySig, keyAcc, mod, respell} from './pitches.mjs';
import {chordPitch, chordTones} from './chords.mjs';

export const violinStyles = {
  melody: ['Melody','Play the tune on one string at a time.'],
  both: ['Melody + bass line','Both staves on one treble staff. Bass notes fill the rests, or sit under the tune as double stops.'],
  drone: ['Open-string drone','Let the adjacent open string ring with the melody where it fits the chord.'],
  thirds: ['Thirds','Play a third below the tune. Balance the bow across both strings.'],
  sixths: ['Sixths','Play a sixth below the tune. Set both fingers before moving the bow.'],
  accents: ['Chord accents','Add a lower chord tone at each chord change. Keep the melody louder.']
};

export function arrangeViolin(guide, events, chords, key, style, mv) {
  if (!Object.hasOwn(violinStyles,style) || style==='melody' || style==='both') return;
  const sig=keySig(key);
  let ci=-1, lastAccent=-1;
  guide.style=style;
  guide.pairs=0;
  for (const step of guide.steps) {
    const {start,p}=events[step.index], lead=step.spot;
    while (ci+1<chords.length && chords[ci+1].start<=start+1e-6) ci++;
    const chord=chords[ci], active=chord && start<chord.start+chord.dur-1e-6;
    if (!lead || !lead.s) continue;
    const lower=lead.s-1, open=mv.V_OPEN[lower], pitches=[];
    if (style==='drone') {
      if (active && !chordTones(chord).some(t=>t.pc===open%12)) continue;
      pitches.push(active ? chordPitch(chord,open) : respell(open,sig<0));
    } else if (style==='accents') {
      if (!active || lastAccent===ci) continue;
      lastAccent=ci;
      const tones=chordTones(chord);
      for (const gap of [4,3,9,8,7,5,12]) {
        const m=p.midi-gap;
        if (tones.some(t=>t.pc===m%12)) pitches.push(chordPitch(chord,m));
      }
    } else {
      const dia=p.dia-(style==='thirds'?2:5);
      const tone=pitch(dia,keyAcc(sig,mod(dia,7)));
      if ((style==='thirds'?[3,4]:[8,9]).includes(p.midi-tone.midi)) pitches.push(tone);
    }
    for (const tone of pitches) {
      const n=mv.violinInPosition(tone.midi,lead.pos,lower);
      if (!n || tone.midi>=p.midi) continue;
      if (n.finger && n.finger===lead.finger && n.off!==lead.off) continue;
      step.lower={...n,p:tone};
      guide.pairs++;
      break;
    }
  }
}
