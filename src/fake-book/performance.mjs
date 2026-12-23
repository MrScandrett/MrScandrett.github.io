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

// Work on generated accompaniment only. Preserve onset positions and score data.
export function articulate(events, amount, style, instrument) {
  const depth = Math.max(0,Math.min(1,amount/100));
  const next = new Map(), strokes = new Map();
  const result = events.map(e=>({...e})).sort((a,b)=>a.t-b.t);
  for (const e of result) {
    if (e.kind==='pno' && (e.player || instrument)==='guitar') {
      e.guitar=true;
      e.upstroke=e.t%1>=.5;
      e.muted=e.dur<=.45 || (style==='rock' && e.upstroke && e.vel<.7);
      e.spread=depth*(e.muted?.018:.036);
    }
    if (!depth) continue;
    if (e.kind==='drum' && e.name!=='kick') {
      const n=strokes.get(e.name)||0;
      strokes.set(e.name,n+1);
      e.stroke=(n%2?-1:1)*depth;
      e.vel*=1+.045*e.stroke;
    }
    if (e.kind!=='bass' && e.kind!=='pno') continue;
    const voice=e.kind+(e.player||'')+(e.hand||'')+(e.cover||'');      // piano, guitar and a left hand each keep their own line
    const prev=next.get(voice);
    if (prev && prev.t<e.t) {
      const gap=e.t-prev.t;
      // Lift before a repeated bass pitch or chord change. A ballad pedal
      // bridges only tiny gaps within a single harmony.
      if (prev.kind==='bass') {
        const lift=prev.m===e.m?.17:.06;
        prev.dur=Math.min(prev.dur,gap*(1-depth*lift));
      } else if (!prev.guitar && style==='ballad' && prev.ci===e.ci && gap-prev.dur<.18) {
        prev.dur+=depth*Math.max(0,gap-prev.dur);
      } else {
        prev.dur=Math.min(prev.dur,gap*(1-depth*.08));
      }
    }
    next.set(voice,e);
  }
  return result;
}

export function chordAttacks(event, seconds, style) {
  const {ms,guitar,upstroke,spread=0}=event;
  const notes=guitar ? [...ms].sort((a,b)=>upstroke?b-a:a-b) : ms;
  const width=guitar ? spread : style==='ballad' ? .025*(notes.length-1) : 0;
  const step=Math.min(width,Math.max(0,seconds)*.35)/Math.max(1,notes.length-1);
  return notes.map((m,i)=>({m,delay:i*step}));
}
