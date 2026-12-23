// Strings run from high E (1) to low E (6). Group equal frets only when
// a barre would leave every sounding string between its endpoints intact.
export function suggestHand(pairs, previous, position) {
  const fingers = {};
  const notes = pairs.filter(([,f]) => f > 0).sort(([s,a],[t,b]) => a-b || t-s);
  const low = notes[0]?.[1], high = notes.at(-1)?.[1];
  const home = Math.max(1, high-3, Math.min(low, Number(position) || previous?.home || low));
  let best;
  function assign(i, last, groups, cost) {
    if (i === notes.length) {
      if (!best || cost < best.cost) best = {cost, groups};
      return;
    }
    const [s,f] = notes[i];
    for (let j=i; j<notes.length && notes[j][1] === f; j++) {
      const end = notes[j][0];
      if (pairs.some(([string, fret]) => string > end && string < s && fret < f)) break;
      for (let finger=last+1; finger<=4; finger++) {
        if (s !== end && s-end >= 3 && finger !== 1) continue;
        const group = notes.slice(i,j+1);
        const target = Math.min(4, Math.max(1, f-home+1));
        let penalty = Math.abs(finger-target);
        if (s !== end) penalty += finger === 1 ? .7 : 1.6;
        for (const [string] of group) {
          const old = previous?.fingers[string];
          if (old?.fret === f && old.finger === finger) penalty -= 2.5;
        }
        assign(j+1, finger, [...groups, {group, finger}], cost+penalty);
      }
    }
  }
  if (!notes.length) return {fingers, home:previous?.home, label:'Open strings', tip:'', tricky:false};
  if (high-low <= 4) assign(0,0,[],0);
  if (!best) return {fingers, label:'Check grip', tip:'Try another shape or leave out an inner voice.', tricky:true};
  const barres = [], held = [];
  for (const {group,finger} of best.groups) {
    const [s,f] = group[0], end = group.at(-1)[0];
    if (s !== end) barres.push((s-end === 5 ? 'Full' : 'Partial') + ' barre · finger ' + finger + ' on fret ' + f + ', strings ' + s + '–' + end);
    for (const [string] of group) {
      fingers[string] = {finger, fret:f};
      const old = previous?.fingers[string];
      if (old?.finger === finger && old.fret === f) held.push([finger,string]);
    }
  }
  const shift = previous?.home && Object.keys(previous.fingers).length ? home-previous.home : 0;
  const wide = high-low >= 4;
  const label = Object.entries(fingers).map(([s,n]) => 'S'+s+' → '+n.finger).join(' · ');
  const advice = [];
  if (held.length) advice.push('Keep finger '+held[0][0]+' on string '+held[0][1]+'.');
  if (Math.abs(shift) >= 3) advice.push('Shift '+Math.abs(shift)+' frets '+(shift>0?'up':'down')+'. Practice the two beats slowly.');
  if (barres.length) advice.push('Set the barre first, then check each string separately.');
  if (wide) advice.push('Five-fret reach. Try a closer shape if needed.');
  return {fingers, home, label:[label,...barres].join(' · '), barre:barres.length>0,
    tricky:!!barres.length || wide || Math.abs(shift)>=3, tip:advice.join(' ')};
}

// A grip that was planned with its fingers (solo guitar) keeps them; the advice is worked out the same way.
function plannedHand(e, previous) {
  const pairs = e.f.map(([s,f]) => [s, f, e.fingers[s]]).sort((a,b) => a[1]-b[1] || b[0]-a[0]);
  const pressed = pairs.filter(([,f,k]) => f && k);
  const fingers = Object.fromEntries(pressed.map(([s,f,k]) => [s, {finger:k, fret:f}]));
  const home = pressed.length ? Math.max(1, Math.min(...pressed.map(([,f,k]) => f-k+1))) : previous?.home;
  const shift = previous?.home && pressed.length && Object.keys(previous.fingers).length ? home-previous.home : 0;
  const barre = pressed.some(([s,f,k]) => pressed.some(([t,g,j]) => t !== s && g === f && j === k));
  const held = pressed.find(([s,f,k]) => previous?.fingers[s]?.fret === f && previous.fingers[s].finger === k);
  const advice = [];
  if (held) advice.push('Keep finger '+held[2]+' on string '+held[0]+'.');
  if (Math.abs(shift) >= 3) advice.push('Shift '+Math.abs(shift)+' frets '+(shift>0?'up':'down')+'. Practice the two beats slowly.');
  if (barre) advice.push('Set the barre first, then check each string separately.');
  return {fingers, home, barre, tricky:barre || Math.abs(shift) >= 3, tip:advice.join(' '),
    label:pressed.length ? pressed.map(([s,,k]) => 'S'+s+' → '+k).join(' · ')+(barre?' · Barre':'') : 'Open strings'};
}

export function planHands(events, position) {
  let prev;
  return events.map(e => {
    const hand = e.fingers ? plannedHand(e, prev) : suggestHand(e.f, prev, position);
    if (e.exception) {
      hand.tricky = true;
      hand.tip = e.exception + '. Try an alternate fingering. ' + hand.tip;
    }
    prev = hand;
    return hand;
  });
}
