import {parseTune} from './melody.mjs';
import {profile, focuses} from './repertoire.mjs';
import {NOTE_RE, REST_RE} from './chords.mjs';
import {DUR} from './pitches.mjs';

const cache = new WeakMap();
export function facts(raw) {
  if (cache.has(raw)) return cache.get(raw);
  const chart = parseTune(raw);
  const notes = chart.events.filter(e=>e.p).map(e=>e.p).sort((a,b)=>a.midi-b.midi);
  const seconds = Math.max(1,Math.round((chart.len + chart.pickup)*60/raw.tempo));
  const result = {
    low:notes[0], high:notes.at(-1), count:new Set(notes.map(p=>p.midi)).size,
    duration:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),
    bars:chart.bars
  };
  cache.set(raw,result);
  return result;
}

export const collections = {
  first: t => t.level==='Beginner' && t.category!=='Instrument warm-ups' && !t.chordsOnly &&
    facts(t).count>0 && facts(t).count<=5,
  children: t => t.id==='twinkle' || /Nursery|Round|French folk|Counting|Sing-along|children/i.test(t.style),
  folk: t => t.category==='Traditional & folk',
  hymns: t => t.category==='Hymns & spirituals',
  classical: t => t.category==='Classical themes',
  jazz: t => /^Jazz/.test(t.category) || /blues/i.test(t.style),
  early: t => t.category==='Early popular & ragtime',
  warmup: t => t.category==='Instrument warm-ups'
};

// Show up to eight written values, preserving pickup boundaries and spelling.
// Use explicit accidentals instead of a key signature in this short excerpt.
function opening(raw,mn) {
  if (raw.chordsOnly) return '<p class="fb-opening">'+mn.escape(raw.chords.split('|').slice(0,4).join(' | '))+'</p>';
  let x=42, min=-6, max=76, previous=null, marks=mn.clef('treble',3,54,4);
  let remaining=8;
  for (const bar of raw.melody.split('|').filter(s=>s.trim())) {
    if (!remaining) break;
    if (x>42) marks+='<path d="M'+(x-17)+' 22v32" stroke="currentColor"/>';
    const altered=new Map();
    for (const token of bar.trim().split(/\s+/)) {
      if (!remaining) break;
      remaining--;
      const note=NOTE_RE.exec(token), rest=REST_RE.exec(token);
      const value=note?note[4]:rest[1], dotted=note?note[6]:rest[3], triple=note?note[5]:rest[2];
      if (note) {
        const p=mn.parsePitch(note[1]+(note[2]||'')+note[3]);
        const step=p.o*7+p.l-30, y=54-step*4;
        min=Math.min(min,y-36); max=Math.max(max,y+36);
        for (const line of mn.ledgerSteps(step)) marks+='<path d="M'+(x-8)+' '+(54-line*4)+'h16" stroke="currentColor"/>';
        if ((altered.get(step)||0)!==p.a) marks+=mn.accidental(p.a,x-15,y,8);
        altered.set(step,p.a);
        marks+=mn.note(x,y,8,DUR[value]*(dotted?1.5:1),!!dotted,step<4,'',step%2===0);
        if(previous) marks+='<path d="M'+(x-27)+' '+(y+6)+'q11 9 22 0" fill="none" stroke="currentColor"/>';
        previous=note[7];
      } else {
        const glyph={w:'restWhole',h:'restHalf',q:'restQuarter',e:'rest8',s:'rest16'}[value];
        marks+=mn.glyph(glyph,x-4,value==='w'?30:38,8);
        if(dotted) marks+='<circle cx="'+(x+9)+'" cy="34" r="1.5"/>';
      }
      if(triple) marks+='<text x="'+(x-3)+'" y="7" font-size="11">3</text>';
      x+=32;
    }
  }
  const staff=Array.from({length:5},(_,i)=>'<path d="M0 '+(22+i*8)+'H'+(x-10)+'" stroke="currentColor" stroke-width=".7"/>').join('');
  return '<svg role="img" aria-label="Opening melody in treble clef" viewBox="0 '+min+' '+(x-8)+' '+(max-min)+'">'+staff+marks+'</svg>';
}

export function previewMarkup(raw,mn) {
  const f=facts(raw), p=profile(raw), esc=mn.escape;
  const range=raw.chordsOnly?'Chords only':mn.pitchNameWithOctave(f.low)+' – '+mn.pitchNameWithOctave(f.high);
  return '<p>'+esc([raw.level,'Grade '+p.grade,raw.key+' '+(raw.mode||'major'),raw.meter.join('/'),raw.tempo+' BPM'].join(' · '))+'</p>'+
    opening(raw,mn)+'<p><b>'+esc(range)+'</b> · '+f.bars+' bars · ≈ '+f.duration+' for one pass</p>'+
    '<p>'+esc(p.tags.map(id=>focuses[id]).join(' · '))+'</p><p>'+esc(p.task)+'</p>';
}
