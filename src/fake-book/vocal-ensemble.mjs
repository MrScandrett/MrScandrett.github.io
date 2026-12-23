import {chordTones} from './chords.mjs';
import {sing,singerShift} from './singer.mjs';
import {NAT} from './pitches.mjs';

// Keep the lead intact. Score candidate chord tones for register, spacing,
// chord coverage and stepwise motion from each singer's preceding note.
function harmony(lead, chord, previous, mode, above) {
  const tones=chordTones(chord).map(t=>t.pc);
  const bass=chord.bass ? (NAT[chord.bass.l]+chord.bass.a+12)%12 : tones[0];
  const duet=mode==='duet', count=duet?1:mode==='backing'?2:3;
  const ranges=[[53,74],[48,67],[36,60]];
  const pitches=[lead];
  let best=Infinity, result=[];
  function search(part,cost) {
    const last=pitches.at(-1), isBass=part===3;
    const [lo,hi]=ranges[part-1];
    const direction=duet && above ? 1 : -1;
    const min=isBass?4:2, max=isBass?19:12;
    for(let gap=min;gap<=max;gap++){
      const pitch=last+direction*gap, pc=((pitch%12)+12)%12;
      if(pitch<24 || (isBass ? pc!==bass : !tones.includes(pc))) continue;
      const movement=previous ? Math.abs(previous[part]-pitch) : 0;
      const outside=duet?0:Math.max(0,lo-pitch,pitch-hi);
      const score=cost+outside*3+Math.abs(gap-(isBass?10:4))*.65+
        movement*.64+Math.max(0,movement-5)*1.4+(gap===2?3:0);
      if(score>=best) continue;
      pitches.push(pitch);
      if(part<count) search(part+1,score);
      else {
        const pcs=new Set(pitches.map(m=>m%12));
        const missed=tones.slice(0,4).reduce((n,t,i)=>n+(pcs.has(t)?0:[6,9,3,7][i]),0);
        const total=score+(duet?(pcs.size===1?6:0):missed);
        if(total<best){best=total;result=pitches.slice();}
      }
      pitches.pop();
    }
  }
  search(1,0);
  return result.length?result:[lead];
}

export function arrangeVocals(view,opts){
  const {concert,concertChords}=view;
  const shift=singerShift(concert,opts);
  let ci=0,previous=null;
  return concert.map(note=>{
    if(!note.p){previous=null;return null;}
    while(ci+1<concertChords.length && concertChords[ci+1].start<=note.start+1e-6) ci++;
    const lead=note.p.midi+shift;
    if(!concertChords.length || opts.singerGroup==='solo') return [lead];
    const line=harmony(lead,concertChords[ci],previous,opts.singerGroup,opts.singerDirection==='above');
    previous=line.length>1?line:null;
    return line;
  });
}

const arrangements=new WeakMap();
// What each singer sings under every note of the tune, worked out once for each arrangement.
export function vocalLines(view,opts){
  const key=[opts.singerGroup || 'solo',opts.singerDirection,opts.singerVoice,opts.singerOctave].join('/');
  let cached=arrangements.get(view);
  if(cached?.key!==key){
    cached={key,lines:arrangeVocals(view,opts)};
    arrangements.set(view,cached);
  }
  return cached.lines;
}
export function singGroup(ctx,lane,start,seconds,view,idx,lyrics,opts,track,schedule,phrase){
  const group=opts.singerGroup || 'solo';
  const lines=vocalLines(view,opts), {src}=view.concert[idx], line=lines[idx];
  if(!line || !lyrics[src]) return false;
  const voices=[opts.singerVoice,group==='duet'?opts.singerPartner:'alto','tenor','bass'];
  const focus=group==='satb' && view.concertChords.length ? Number(opts.singerFocus ?? -1) : -1;
  // An extreme low octave can leave no room for lower voices. Keep isolated parts silent.
  if(focus>=line.length) return true;
  const blend=(opts.singerBlend ?? 60)/100;
  const scale=focus>=0?1:1/Math.sqrt(1+(line.length-1)*blend**2);
  let handled=false;
  for(const [part,midi] of line.entries()){
    if(focus>=0 && focus!==part) continue;
    const settings=line.length===1?opts:{
      ...opts,singerVoice:voices[part],singerPart:part,
      singerLevel:opts.singerLevel*scale*(part && focus<0?blend:1),
      // Let the lead carry the consonants when several parts sing in unison.
      singerDeEss:part && focus<0 ? Math.min(100,(opts.singerDeEss ?? 70)*1.2) : opts.singerDeEss,
      singerBreathing:part && focus<0?0:opts.singerBreathing,
      singerDiction:part && focus<0?opts.singerDiction*.68:opts.singerDiction,
      singerVowel:part && group==='backing'?opts.singerBacking:null
    };
    const played=sing(ctx,lane,start,seconds,midi,lyrics,src,settings,track,0,
      lines[idx-1]?.[part],schedule,phrase);
    handled=handled || played;
  }
  return handled;
}
