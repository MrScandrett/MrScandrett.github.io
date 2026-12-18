// Use the routed pitches, including octave edits. A missing bass must not
// turn a surviving inner voice into a bass note.
export function voiceMap(event, onset, tuning) {
  if (!onset?.arranged || !tuning) return {};
  const lead = onset.mel == null ? null : onset.ms[0];
  const bass = onset.pickingVoice === 'bass' ? (onset.free ? onset.ms : onset.extra)
    : onset.pickingVoice ? [] : onset.ms.slice(lead === null ? 0 : 1);
  return Object.fromEntries(event.f.map(([s,f]) => {
    const midi = tuning[s-1]+f;
    return [s, midi === lead ? 'melody' : bass.includes(midi) ? 'bass' : 'harmony'];
  }));
}

export function positionCues(hands) {
  const cues = [];
  let next = null;
  for (let i=hands.length-1; i>=0; i--) {
    const home = hands[i].home;
    cues[i] = {home, next};
    if (home && home !== hands[i-1]?.home) next = home;
  }
  return cues;
}

export function tabMetrics(opts) {
  const paper = opts.paperBars !== undefined;
  const names = opts.tabNames && !(paper && opts.tabPaper === 'plain');
  const scale = [1,1.2,1.4].includes(opts.tabSize) ? opts.tabSize : 1;
  const space = [1,1.25,1.5].includes(opts.tabSpace) ? opts.tabSpace : 1;
  return {
    names, scale, colors:opts.tabColors && (!paper || opts.tabPaper === 'color'),
    digits:paper ? opts.tabPaper !== 'plain' && opts.tabPick : opts.tabPick,
    gap:(1.3*scale + (names ? 1.12 : 0))*space,
    width:(2.45*scale + (opts.tabPick ? .85 : 0))*Math.sqrt(space)
  };
}
