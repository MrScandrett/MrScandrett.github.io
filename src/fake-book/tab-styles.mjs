// Written guitar pitches, quarter-note time. Keep the original melody attacks
// separate from the accompaniment grid so pickups and syncopations survive.
export const styleTips = {
  solo: 'The tune and its chords on one guitar. Keep each chord held while the tune moves on the thinner strings, and pluck the tune a little louder.',
  doubles: 'Play the melody and one lower chord tone together.',
  triads: 'Use compact three-note grips. Keep the tune on the highest string.',
  fingerstyle: 'Play the bass with your thumb and answer on the offbeats with your fingers.',
  classical: 'Roll from bass to treble and let the strings ring under the tune.',
  jazz: 'Emphasize thirds and sevenths. Listen for the sixth or ninth on longer chords.',
  travis: 'Alternate bass notes with your thumb and pick the offbeats with your fingers.',
  wes: 'Wes Montgomery’s chord solos: a drop 2 chord under each note, brushed with the side of the thumb. Down on the beat, up off it. Adds 6ths, 7ths and 9ths, and leaves the roots to the bass.',
  wesOctaves: 'Wes Montgomery’s octaves: brush three strings with the thumb while the first finger mutes the middle one. Slide between notes that are close together.',
  wesArc: 'How Wes Montgomery built a solo: single notes, then octaves, then block chords.',
  evans: 'Bill Evans’s piano chords moved to the guitar. Let the tune sing a little louder than the chord. Adds 6ths, 7ths and 9ths, and leaves the roots to the bass.'
};

const mod = n => (n % 12 + 12) % 12;
const above = (pc, floor) => floor + mod(pc - floor);
const below = (pc, top) => top - mod(top - pc);

export function arrangeTab(style, melody, chords, position, meter) {
  const events = new Map();
  function at(start) {
    const key = start.toFixed(3);
    if (!events.has(key)) events.set(key, {start, mel:null, ms:[], extra:[], free:true, positioned:true});
    return events.get(key);
  }
  for (const {start, mel} of melody) {
    Object.assign(at(start), {mel, ms:[mel], free:false});
  }
  const floor = 52 + (Number(position) || 0);
  const pulse = meter[1] === 8 && meter[0] % 3 === 0 && meter[0] >= 6 ? 1.5 : 4 / meter[1];
  for (const chord of chords) {
    const {start, dur, rootPC:root, bassPC, type} = chord;
    const end = start + dur;
    const iv = type.intervals;
    const degree = (choices, fallback) => mod(root + (choices.find(i => iv.includes(i)) ?? fallback));
    const third = degree([4,3,5,2], 0), fifth = degree([7,6,8], 0);
    const seventh = degree([10,11,9], iv.includes(7) ? 9 : 0);
    const bass = bassPC ?? root;
    if (['doubles','triads','jazz'].includes(style)) {
      const attacks = melody.filter(m => m.start >= start - 1e-6 && m.start < end - 1e-6);
      if (!attacks.length && !melody.length) {
        const top = above(fifth, floor + 12);
        at(start).ms = [top];
        at(start).pickingVoice = "harmony";
        attacks.push({start, mel:top});
      }
      for (const note of attacks) {
        const o = at(note.start);
        if (style === 'jazz' && note.start > start + 1e-6 && note.start < end - pulse) continue;
        const tones = style === 'jazz' ? [third,seventh,degree([14,13,15],2),root] : [root,third,fifth];
        const lower = [...new Set(tones)].filter(pc => pc !== mod(note.mel))
          .map(pc => below(pc,note.mel - 3)).filter(m => m >= 52);
        if (style !== 'jazz') lower.sort((a,b) => b-a);
        o.extra = lower.slice(0, style === 'doubles' ? 1 : 2);
      }
      continue;
    }
    const steps = Math.round(pulse / .5);
    const pattern = style === 'classical' ? [bass,third,fifth,root,fifth,third] :
      style === 'travis' ? [bass,third,bass === fifth ? root : fifth,root] : [bass,third,null,fifth];
    for (let i=0; start + i*.5 < end - 1e-6; i++) {
      const time = start + i*.5;
      const beat = Math.floor(i / steps);
      const thumb = style !== 'classical' && i % steps === 0;
      const pc = thumb ? pattern[(beat%2)*2] : pattern[i%pattern.length];
      if (pc == null) continue;
      const o = at(time);
      const base = thumb || (style === 'classical' && i%6 === 0);
      o.pickingVoice = base ? "bass" : "harmony";
      let pitch = above(pc, floor + (base ? 0 : style === 'classical' && i%6 === 3 ? 13 : 7));
      if (o.mel !== null) {
        while (pitch > o.mel - 3) pitch -= 12;
        if (pitch >= 52) o.extra = [pitch];
      } else {
        o.ms = [pitch];
      }
    }
  }
  return [...events.values()].sort((a,b) => a.start-b.start);
}
