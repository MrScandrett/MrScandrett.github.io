// The same pitch spelling, written ranges and inversions drive playback and worksheets.
import '../lessons/instrument-worksheet-core.js';
import { CARDS } from './cards.mjs';
export const music = (typeof window === 'undefined' ? globalThis : window).InstrumentWorksheetCore;
const W = music;
export const roots = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export const drumSets = { grooves:['d5','d6','d7'], rudiments:['d2','d3','d4'] };
const drumSheets = { d2:'single', d3:'double', d4:'paradiddle', d5:'rock', d6:'floor' };
export function worksheetItem(card) {
  if (card?.item) return card.item;
  if (drumSheets[card?.id]) return { t: card.stick ? 'rudiment' : 'groove', id: drumSheets[card.id] };
  return null;
}

export function conceptCard(id) {
  const match = /^cx-(piano|guitar|ukulele|sax|violin|kalimba)-(scale|chord)-(\d{1,2})-([\w-]{1,16})-([0-4])$/.exec(id);
  if (!match) return null;
  const [,inst,kind,pc,type,variation] = match;
  const profile = W.PROFILES[inst === 'sax' ? 'saxophone' : inst];
  const key = roots[pc], inv = +variation;
  const chord = kind === 'chord';
  const model = (chord ? W.CHORDS : W.SCALES).find(c => c.id === type);
  if (!model || !key || (!chord && inv > 1)) return null;
  const up = chord ? W.spellChord(key,type,inv,profile) : W.spellScale(key,type,1,profile);
  if (!up || up.some(n => Math.abs(n.a) > 1 || n.midi < profile.range[0] || n.midi > profile.range[1] ||
      (profile.naturalsOnly && (n.a || !W.KALIMBA.includes(n.midi))))) return null;
  const seq = chord || inv ? W.upAndDown(up) : up;
  const label = chord ? ['Root position','First inversion','Second inversion','Third inversion','Fourth inversion'][inv] : inv ? 'Up and down' : 'Ascending';
  const card = { id, inst, kind:'skill', move:'streak', min:3, tempo:60,
    title: key + ' ' + model.name + (chord ? ' arpeggio' : ' scale'),
    do: label + '. Play one note per beat. Start on ' + W.nameOf(up[0]) + '.',
    item: chord ? { t:'chord', key, quality:type, inv } : { t:'scale', key, scale:type, oct:1, dir:inv ? 'updown' : 'up', names:'show' } };
  const pitch = n => W.fullName(n).replace('♯','#').replace('♭','b');
  if (inst === 'piano') return { ...card, keys:seq.map(pitch), fingers:[] };
  if (inst === 'guitar' || inst === 'ukulele') {
    const pos = W.placeOnStrings(up.map(n => n.midi),profile);
    if (!pos) return null;
    const positions = seq.map(n => pos[up.indexOf(n)]);
    if (inst === 'guitar') return { ...card, tab:positions.map(p => [6-p.s,p.f]), fingers:[] };
    card.notes = seq.map((n,i) => ({ note:pitch(n), label:'String ' + (4-positions[i].s) + ' · fret ' + positions[i].f }));
  } else card.notes = seq.map(n => ({ note:pitch(n) }));
  return card;
}

export function focusCard(state,inst) {
  if (inst === 'drums') return CARDS.find(c => c.id === state.type && drumSets[state.mode]?.includes(c.id));
  return conceptCard(['cx',inst,state.mode,state.pc,state.type,state.variation].join('-'));
}
