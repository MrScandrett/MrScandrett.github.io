import {NAT, mod, EPS, near} from './pitches.mjs';

function bassPitch(chord, previous) {
  const note = chord.bass || chord.root;
  const pc = mod(NAT[note.l] + note.a, 12);
  let pitch = pc + 12 * Math.round((previous - pc) / 12);
  if (pitch < 35) pitch += 12;
  if (pitch > 52) pitch -= 12;
  return pitch;
}

// Work in score beats before the transport maps the selected bars to a pass.
// Only generated parts enter here. Authored bass and chord-melody replace them later.
export function arrange(events, {style, meter, from, to, bars, loop, pass, sections, melody, chords, voicings, pickup}) {
  if (!chords.length) return events;
  const grouped = new Map(), attacks = new Map(), result = [];
  function collect(map, bar, event) {
    if (!map.has(bar)) map.set(bar, []);
    map.get(bar).push(event);
  }
  for (const e of events) collect(grouped, 1 + Math.floor((e.t + EPS) / meter), e);
  for (const n of melody) if (n.p) collect(attacks, 1 + Math.floor((n.start + EPS) / meter), n.start);
  const jazz = ['swing','jazzwaltz'].includes(style);
  let ci = 0;
  for (let bar = from; bar <= to; bar++) {
    const start = (bar-1)*meter, end = start+meter;
    const notes = attacks.get(bar) || [];
    const busy = t => notes.some(at => Math.abs(at-t) < .35);
    const nextSection = sections?.[bar+1];
    const phrase = !!nextSection || bar%4 === 0;
    const final = !loop && bar === bars && bar === to;
    const transition = bar < to && phrase;
    let row = grouped.get(bar) || [];
    while (ci+1 < chords.length && chords[ci+1].start < end-EPS) ci++;
    const last = chords[ci], landing = Math.max(start,last.start);
    const root = bassPitch(last,43);
    const bass = row.filter(e=>e.kind==='bass').sort((a,b)=>a.t-b.t);

    if (final) {
      // Hold the last written harmony, including inversions. No turnaround to bar one.
      row = row.filter(e=>e.t < landing-EPS);
      const dur = end-landing;
      const resolve = bassPitch(last,bass.find(e=>near(e.t,landing))?.m ?? root);
      row.push({kind:'bass',t:landing,m:resolve,dur,vel:.78},
        {kind:'pno',t:landing,ms:voicings[ci],ci,dur,vel:.62},
        {kind:'drum',name:'kick',t:landing,vel:.44},
        {kind:'drum',name:style==='rock'?'crash':'ride',t:landing,vel:.36});
    }

    // Thin repeated chord stabs beneath busy lines. Keep every harmonic change.
    row = row.filter(e=>e.kind!=='pno' || near(e.t,start) || near(e.t,chords[e.ci].start) ||
      !(notes.length>=3 && busy(e.t)));
    if (!final && (jazz || style==='rock') && notes.length && notes.at(-1) <= end-1.5 && !transition) {
      const reply = end-(pass%2 ? .5 : 1);
      if (reply >= landing && !row.some(e=>e.kind==='pno' && e.t<=reply+EPS && e.t+e.dur>reply-.1)) {
        row.push({kind:'pno',ci,ms:voicings[ci],t:reply,dur:.38,vel:.42,reply:true});
      }
    }

    if (transition && (jazz || ['rock','twobeat','bossa'].includes(style))) {
      const next = chords[ci+1];
      const tail = bass.at(-1);
      if (tail && next && near(next.start,end) && tail.t > landing+EPS) {
        // Aim at the octave the bassist will actually play on the downbeat.
        const arrival = grouped.get(bar+1)?.find(e=>e.kind==='bass' && near(e.t,end));
        const target = arrival?.m ?? bassPitch(next,tail.m);
        if (mod(target-root,12)!==0) {
          const direction = (bass.at(-2)?.m ?? root) > target ? 1 : -1;
          const step = jazz || style==='twobeat' ? 1 : 2;
          const approach = target+direction*step;
          if (approach>=33 && approach<=53) {
            const at = Math.max(tail.t,end-(jazz?1:.5));
            if (near(at,tail.t)) row = row.filter(e=>e!==tail);
            else row = row.map(e=>e===tail ? {...e,dur:Math.min(e.dur,(at-e.t)*.94)} : e);
            row.push({kind:'bass',m:approach,t:at,dur:(end-at)*.88,vel:.61});
          }
        }
      }
      // Leave room for a melodic pickup into the next phrase.
      if (!notes.some(at=>at>=end-1-EPS)) {
        const fill = style==='rock' ? ['snare',pass%2?'tomMid':'tomHi','tomLo']
          : style==='bossa' ? ['rim'] : ['snare','snare'];
        fill.forEach((name,i)=>{
          const t=end-(fill.length-i)*(style==='rock'?.25:.5);
          if (!row.some(e=>e.kind==='drum' && e.name===name && near(e.t,t)))
            row.push({kind:'drum',name,t,vel:.24+i*.11,fill:true});
        });
      }
    }
    // No improvised response over the returning anacrusis.
    if (loop && bar===to && pickup && from===1) {
      row=row.filter(e=>e.kind!=='pno' || e.t<end-pickup || near(e.t,chords[e.ci].start));
    }
    result.push(...row);
  }
  return result;
}
