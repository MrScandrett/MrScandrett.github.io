// A repeatable phrase contour keeps practice loops predictable. The click,
// written parts and score cursor never pass through this function.
export function perform(events, style, meter, amount, pass, ghosts) {
  const depth = Math.max(0, Math.min(1, amount / 100));
  if (!depth) return events;
  const result = [];
  for (const e of events) {
    const bar = Math.floor(e.t / meter), beat = e.t - bar * meter;
    const part = e.name || e.kind;
    const wave = Math.sin((bar + 1) * 2.37 + beat * 3.71 + pass * 1.63 + part.charCodeAt(0));
    const off = beat % 1 !== 0;
    const backbeat = beat === 1 || beat === 3;
    const accent = beat === 0 ? .08 : off ? -.12 : backbeat && ['snare','hat','ride'].includes(part) ? .11 : 0;
    const delay = {snare:10, pno:8, bass:-3, ride:-2, hat:2}[part] || 0;
    const performed = {...e, vel: Math.min(1, e.vel * (1 + depth * (accent + wave * .075))),
      // Keep every downbeat together. Swing offbeats breathe around the shared clock.
      offset: beat === 0 ? 0 : depth * (delay + wave * (off && style === 'swing' ? 10 : 4)) / 1000};
    if (e.dur) performed.dur *= 1 - depth * (e.kind === 'bass' ? .055 : .10) * (1 - wave);
    result.push(performed);
    if (ghosts && depth >= .2 && meter === 4 && part === 'kick' && beat === 0 &&
        (style === 'rock' || style === 'swing') && (bar + pass) % 2 === 1) {
      result.push({kind:'drum',name:'snare',t:e.t + (style === 'swing' ? 2.5 : 2.75),vel:.16 * depth});
    }
  }
  return result;
}

export function swingBeat(b, origin, ratio, inverse=false) {
  const local=b-origin, i=Math.floor(local), f=local-i;
  const split=inverse ? ratio : .5, target=inverse ? .5 : ratio;
  return origin+i+(f<split ? f*target/split : target+(f-split)*(1-target)/(1-split));
}

// A slow or missing recording must never block the transport indefinitely.
export async function readyForAttack(load, timeout=450) {
  let timer;
  try {
    await Promise.race([load, new Promise(resolve => { timer=setTimeout(resolve,timeout); })]);
  } catch { /* Unavailable roots use the synthesized voice. */ }
  finally { clearTimeout(timer); }
}
