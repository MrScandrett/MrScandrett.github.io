export const strings = ['G','D','A','E'];
const roman = ['','I','II','III','IV','V','VI','VII'];
export function fingerText(n) {
  return n ? strings[n.s] + n.finger + (n.place === 'low' ? '↓' : n.place === 'high' ? '↑' : '') : '–';
}
export function explain(n) {
  if (!n) return 'Outside positions I–VII. Try another octave.';
  return strings[n.s] + ' string · ' + (n.finger ? (n.place ? n.place+' ' : '')+'finger '+n.finger : 'open') +
    ' · position ' + roman[n.pos] + (n.shift ? ' · shift' : '') + (n.cross ? ' · cross strings' : '');
}

// Keep the exact score octave. When a requested position cannot sound a note,
// allow a local exception, then return to the requested position.
// stops[index]: fingerings (keys) that leave room for a double stop there, used where there are any.
export function violinGuide(events, mv, position, preference, pins = {}, stops = []) {
  const target = Number(position);
  const steps = [], byIndex = [], layers = [];
  for (const [index,e] of events.entries()) {
    if (!e.p) continue;
    const choices = [];
    for (let p=1; p<=7; p++) for (let s=0; s<4; s++) {
      const n = mv.violinInPosition(e.p.midi,p,s);
      if (n) choices.push({...n,key:p+'-'+s});
    }
    const id = e.start.toFixed(4)+'/'+e.p.midi;
    const pinned = choices.find(n=>n.key===pins[id]);
    let available = pinned ? [pinned] : choices;
    if (!pinned && stops[index] && available.some(n=>stops[index].includes(n.key))) available=available.filter(n=>stops[index].includes(n.key));
    if (target && available.some(n=>n.pos===target)) available=available.filter(n=>n.pos===target);
    if (preference==='stopped' && available.some(n=>n.off)) available=available.filter(n=>n.off);
    if (preference==='open' && available.some(n=>!n.off)) available=available.filter(n=>!n.off);
    const previous = layers.at(-1);
    const layer = (available.length ? available : [null]).map(n=>{
      let cost = 0, from = 0;
      if (previous) {
        cost = Infinity;
        previous.forEach(({spot:a,total},i)=>{
          const transition = !a || !n ? 0 : (a.pos===n.pos ? 0 : 3+.35*Math.abs(a.pos-n.pos)) + .18*Math.abs(a.s-n.s);
          if (total+transition < cost) { cost=total+transition; from=i; }
        });
      }
      return {spot:n,from,total:cost+(n ? n.cost+.04*n.pos : 0)};
    });
    layers.push(layer);
    const step = {number:steps.length,id,index,choices,pinned:!!pinned};
    steps.push(step); byIndex[index]=step;
  }
  if (!steps.length) return {steps,byIndex};
  let k=layers.at(-1).reduce((best,n,i,a)=>n.total<a[best].total?i:best,0);
  for(let i=steps.length-1;i>=0;i--){
    const item=layers[i][k];
    steps[i].spot=item.spot; k=item.from;
  }
  steps.forEach((step,i)=>{
    const a=steps[i-1]?.spot,n=step.spot;
    if (!n) { step.tricky=true; return; }
    n.shift=!!a && n.pos!==a.pos;
    n.cross=!!a && n.s!==a.s;
    n.outside=!!target && n.pos!==target;
    step.tricky=n.shift || n.outside || (!!a && Math.abs(a.s-n.s)>1);
  });
  return {steps,byIndex};
}

// Fingerboard distances shrink by a factor of two over each octave.
export function violinBoard(now,next,lower) {
  const x=off=>off ? 42+330*(1-2**(-off/12)) : 27;
  const y=s=>15+(3-s)*20;
  const parts=strings.map((name,s)=>`<text x="10" y="${y(s)+4}">${name}</text><path d="M42 ${y(s)}H270" stroke="#c7bc9b" stroke-width="${2-s*.35}"/>`);
  for(const [n,current] of [[next,false],[lower,true],[now,true]]) if(n) {
    const cx=x(n.off),cy=y(n.s);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${current?8:10}" fill="${current?'#a3f8dc':'none'}" stroke="${current?'none':'#ffd58a'}" stroke-width="2"/>`);
    if(current) parts.push(`<text x="${cx}" y="${cy+4}" fill="#132d30">${n.finger}</text>`);
  }
  return `<svg viewBox="0 0 276 90" aria-hidden="true" fill="white" text-anchor="middle"><path d="M42 5V85" stroke="#f9e7bf" stroke-width="3"/>${parts.join('')}</svg>`;
}
