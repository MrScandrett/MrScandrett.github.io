import {NAT,mod,pitch,spellAt,parseKey,noteName,respell,keySig} from './pitches.mjs';
import {Q,mapQuality,chordName,chordTones,functionName} from './chords.mjs';
import {sounding,identify} from './diagram-voices.mjs';
import {handoutHeader} from './handouts.mjs';

const marks = s=>s.replaceAll('b','♭').replaceAll('#','♯');
const qualities = n => (n===3 ? ['','m','dim','aug'] :
  ['maj7','7','m7','mmaj7','m7b5','dim7','maj7#5','7#5','mmaj7b5']).map(mapQuality);

export function scaleModel(tonic,formula) {
  const base=pitch(28+tonic.l,tonic.a);
  const steps=formula.split(' ').map(token=>{
    const degree=Number(token.at(-1))-1;
    const offset=NAT[degree]+token.slice(0,-1).split('').reduce((a,c)=>a+(c==='#'?1:-1),0);
    return {degree,offset,label:marks(token)};
  });
  const seven=steps.length===7;
  const notes=steps.map(({degree,offset},i)=>{
    const p=spellAt(base.dia+(seven?i:degree),base.midi+offset);
    return Math.abs(p.a)>2?respell(p.midi,keySig(tonic)<0):p;
  });
  function harmonize(n) {
    const types=qualities(n);
    return notes.flatMap((root,i)=>{
      const tones=Array.from({length:n},(_,j)=>notes[(i+2*j)%notes.length]);
      const stack=tones.map(p=>mod(p.midi-root.midi,12));
      const matches=types.filter(q=>Q[q].iv.every((v,j)=>seven?v===stack[j]:notes.some(p=>mod(p.midi-root.midi,12)===v)));
      if(seven && !matches.length) return [{root,tones,iv:stack,degree:i+1}];
      return matches.map(q=>({root,q,degree:i+1,iv:Q[q].iv,tones:seven?tones:Q[q].iv.map(v=>notes.find(p=>mod(p.midi-root.midi,12)===v))}));
    });
  }
  return {notes,steps,seven,harmonize};
}

function formulaOf(iv,lo) {
  return iv.map((v,i)=>{
    const d=lo[i], delta=v-NAT[d%7]-12*Math.floor(d/7);
    return (delta<0?'♭':'♯').repeat(Math.abs(delta))+(d+1);
  }).join(' ');
}
export function chartEntry(doc,s,ctx) {
  const {key,title,chords,scales,edit,diagram}=ctx;
  const tonic=s.tonic?parseKey(s.tonic,false):key;
  const scale=scales.find(x=>x.name===s.scale)||scales[key.minor?5:0];
  const model=scaleModel(tonic,scale.formula);
  const chart=doc.createElement('section');
  chart.className='fb-chart fb-chart-'+s.size;
  function add(parent,tag,text,cls){
    const node=doc.createElement(tag);node.textContent=text;
    if(cls)node.className=cls;
    parent.append(node);return node;
  }
  const scaleTitle=noteName(tonic)+' '+scale.name;
  const heading=s.song?title:scaleTitle;
  add(chart,'h2',heading);
  if(s.song)add(chart,'p','Concert key · '+noteName(key)+(key.minor?' minor':' major'));
  chart.append(handoutHeader(doc,s));
  function section(label){
    add(chart,'h3',label);
    return add(chart,'div','','fb-chart-grid');
  }
  function card(grid,c,ci,caption,change){
    const node=add(grid,'div','','fb-chart-card');
    const known=c.q!==undefined;
    const notes=change?sounding(change,s.instrument==='guitar'):null;
    const detected=notes?identify(notes,c,key):null;
    const tones=c.tones||chordTones(c);
    const name=known?chordName(c):tones.map(noteName).join('–');
    add(node,'strong',name);
    if(caption)add(node,'small',caption);
    if(detected)add(node,'small','Edited · '+detected.name);
    if(s.degrees){
      let roman=known?functionName(c,ci==null?{...tonic,minor:false}:key,'roman'):'Degree '+c.degree;
      if(known && ci==null && model.seven){
        const accidental=mod(c.root.midi-model.notes[0].midi,12)-NAT[c.degree-1];
        const numeral=['I','II','III','IV','V','VI','VII'][c.degree-1];
        const prefix=(accidental<0?'♭':'♯').repeat(Math.abs(accidental));
        roman=roman.replace(/^[♭♯]*[IViv]+/,prefix+(c.iv[1]===3?numeral.toLowerCase():numeral));
      }
      add(node,'small',roman);
    }
    if(s.tones){
      const names=tones.map(noteName);
      if(c.bass && !names.includes(noteName(c.bass)))names.unshift(noteName(c.bass));
      add(node,'div',names.join('  '));
    }
    if(s.intervals)add(node,'small',formulaOf(c.iv||Q[c.q].iv,known?Q[c.q].lo:[0,2,4,6]));
    if(s.instrument!=='none'){
      const art=diagram(c,ci,s.instrument,notes,change);
      if(art)add(node,'div','','fb-chart-art').innerHTML=art;
      else add(node,'small','Use '+tones.map(noteName).join(' '));
    }
  }
  if(s.song){
    if(!chords.length)throw Error('This tune has no chord symbols. Choose a scale or harmony section.');
    const groups=new Map();
    chords.forEach((c,ci)=>{
      if(s.selected && !s.selected.includes(chordName(c)))return;
      const change=edit(ci,s.instrument);
      const id=s.order==='changes'?ci:JSON.stringify([chordName(c),change]);
      if(!groups.has(id))groups.set(id,{c,ci,change,bars:new Set()});
      groups.get(id).bars.add(c.bar);
    });
    if(!groups.size)throw Error('Choose at least one song chord or turn off Song chords.');
    const grid=section(s.order==='changes'?'Chord changes':'Song chords · first appearance');
    for(const {c,ci,bars,change} of groups.values()){
      const caption=s.order==='changes'||s.barsUsed?'Bar'+(bars.size>1?'s ':' ')+[...bars].join(', '):'';
      card(grid,c,ci,caption,change);
    }
  }
  if(s.scaleNotes){
    const grid=section(scaleTitle);
    model.notes.forEach((p,i)=>{
      const item=add(grid,'div','','fb-scale-cell');
      add(item,'strong',noteName(p));add(item,'small',model.steps[i].label);
    });
    grid.className='fb-scale-strip';
  }
  for(const n of [3,4]){
    if(!(n===3?s.triads:s.sevenths))continue;
    const grid=section(scaleTitle+' · '+(model.seven?'Diatonic ':'Compatible ')+(n===3?'triads':'sevenths'));
    const rows=model.harmonize(n);
    for(const c of rows)card(grid,c,null,'',null);
    if(!rows.length)add(grid,'p','No complete chords of this type fit these notes.');
  }
  if(!s.song&&!s.scaleNotes&&!s.triads&&!s.sevenths)throw Error('Select at least one chart section.');
  return {title:heading+' · chart',html:chart.outerHTML,chart:true};
}
