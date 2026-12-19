// Plan only the sung events in this pass. Never connect across a loop or a student's turn.
export function planPhrases(events, notes, lyrics, secondsPerBeat) {
  const phrases=new Map();
  let group=[];
  function finish(inhale) {
    if(!group.length) return;
    const start=group[0].start;
    const last=group.at(-1);
    const span=last.start+last.dur-start;
    for(const [i,note] of group.entries()) {
      phrases.set(note.idx,{
        joinIn:note!==group[0], joinOut:note!==last,
        nextSrc:notes[group[i+1]?.idx]?.src,
        inhale:note===last && inhale,
        elapsed:(note.start-start)*secondsPerBeat,
        position:(note.start-start)/span, fraction:note.dur/span
      });
    }
    group=[];
  }
  for(const {idx,dur} of events) {
    const {start,src}=notes[idx];
    const syllable=lyrics[src];
    if(!syllable) { finish(false); continue; }
    const origin=syllable.extend ? lyrics[syllable.from] : syllable;
    const prev=group.at(-1);
    if(prev) {
      const gap=start-prev.start-prev.dur;
      const longPhrase=(start-group[0].start)*secondsPerBeat>=5.5;
      const boundary=!syllable.extend && !prev.origin?.hyphen &&
        (/[,.!?;:…][”’"')]*$/.test(prev.origin?.text) || longPhrase);
      if(Math.abs(gap)>.0001 || boundary) finish(!syllable.extend && (gap>0 || boundary));
    }
    group.push({idx,start,dur,origin});
  }
  finish(false);
  return phrases;
}

// A short filtered noise swell after the release, inside the original note slot.
export function inhaleInto(data,from,to,amount,seed) {
  let fast=0,slow=0;
  for(let i=from;i<to;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    fast+=.64*(seed/2147483648-1-fast);
    slow+=.24*(fast-slow);
    const envelope=Math.sin(Math.PI*(i-from)/(to-from));
    data[i]+=(fast-slow)*envelope*envelope*amount*.09;
  }
}
