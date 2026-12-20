// Plan only the sung events in this pass. Never connect across a loop or a student's turn.
export function planPhrases(events, notes, lyrics, secondsPerBeat, clock=b=>b) {
  const phrases=new Map();
  let group=[];
  function finish(inhale,gap=0) {
    if(!group.length) return;
    const start=group[0].start;
    const last=group.at(-1);
    const span=last.start+last.dur-start;
    let syllableStart=start;
    for(const [i,note] of group.entries()) {
      if(!note.extend) syllableStart=note.start;
      phrases.set(note.idx,{
        syllableAge:(note.start-syllableStart)*secondsPerBeat,
        restRatio:note===last && note.dur>0 ? Math.max(0,gap)/note.dur : 0,
        phraseSeconds:span*secondsPerBeat,
        joinIn:note!==group[0], joinOut:note!==last,
        nextSrc:notes[group[i+1]?.idx]?.src,
        inhale:note===last && inhale,
        elapsed:(note.start-start)*secondsPerBeat,
        position:(note.start-start)/span, fraction:note.dur/span
      });
    }
    group=[];
  }
  for(const {idx,dur:written,b} of events) {
    const {src}=notes[idx];
    const beat=b ?? notes[idx].start;
    const start=clock(beat), dur=clock(beat+written)-start;
    const syllable=lyrics[src];
    if(!syllable) { finish(false); continue; }
    const origin=syllable.extend ? lyrics[syllable.from] : syllable;
    const prev=group.at(-1);
    if(prev) {
      const gap=start-prev.start-prev.dur;
      const longPhrase=(start-group[0].start)*secondsPerBeat>=5.5;
      const wordBreak=!syllable.extend && !prev.origin?.hyphen;
      const boundary=wordBreak &&
        (/[,.!?;:…][”’"')]*$/.test(prev.origin?.text) || longPhrase);
      if(Math.abs(gap)>.0001 || boundary) finish(wordBreak && (gap>0 || boundary),gap);
    }
    group.push({idx,start,dur,origin,extend:syllable.extend});
  }
  finish(false);
  return phrases;
}

// A written rest is preferable to cutting a vowel short. Scale the rest
// with the actual note duration so a tempo change keeps the next attack clear.
export function breathWindow(phrase,slot,amount,index) {
  if(!phrase.inhale || !amount) return null;
  const rest=slot*(phrase.restRatio || 0);
  const effort=Math.min(1,(phrase.phraseSeconds ?? 3)/5);
  const variation=.92+.08*Math.sin(index*2.4);
  const target=(.075+.065*amount+.05*effort)*variation;
  const pause=Math.min(.05,rest*.2);
  const available=rest>0 ? rest-pause-.015 : Math.min(slot*.22,slot-.18);
  const length=Math.min(target,available);
  if(length<.055) return null;
  const end=rest>0 ? slot : slot-length;
  return {end,from:end+pause,to:end+pause+length,level:amount*(.6+.4*effort)*variation};
}

// Soft onset with a quicker release, using a different noise trace per syllable.
export function inhaleInto(data,from,to,amount,seed) {
  let fast=0,slow=0;
  for(let i=from;i<to;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    fast+=.64*(seed/2147483648-1-fast);
    slow+=.24*(fast-slow);
    const x=(i-from)/Math.max(1,to-from-1);
    const envelope=Math.sin(Math.PI*x**1.25);
    data[i]+=(fast-slow)*envelope*envelope*amount*.09;
  }
}
