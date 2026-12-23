import {harmonize,HARMONY_FLAGS} from './reharm.mjs';
import {chordName,shiftChord} from './chords.mjs';
import {noteName} from './pitches.mjs';
import {intervalVoice} from './voicing.mjs';

export const short={
  theorySevenths:'Add a seventh to each eligible triad.',
  theoryNinths:'Add a ninth to V7 (flat before minor).',
  theoryColor:'Try 6/9, maj9, m9 or 13 where the melody fits.',
  theoryFlatNine:'Lower the ninth for a stronger pull home.',
  theoryApproach:'Split one chord into ii and V before the target.',
  theorySecondary:'Lead into the next chord with its own dominant.',
  theoryTritone:'Swap V7 for one a half step above home.',
  theoryBorrow:'Borrow minor iv; the bass holds scale degree 5.',
  theoryWalk:'Climb from I to ii7 and sometimes iii7.',
  theoryPassing:'Bridge a whole step with a diminished seventh.',
  theorySlide:'Slide down a half step into the next chord.',
  theoryInterval:'Double the melody a third or sixth lower.'
};

const explanations={
  theorySevenths:'Add a fourth chord tone above a triad. C can become Cmaj7, Dm becomes Dm7, and a dominant G becomes G7. The roots and change times stay put.',
  theoryNinths:'Extend a dominant seventh by one more third. G7 gains A to make G9. Before Cm, A♭ can replace A to pull down to G. No extra beat is needed.',
  theoryColor:'Try 6/9 or maj9 on major chords, m9 on minor chords and 13 or 7♭9 on dominants. The key and held melody notes guide which colors fit. The rhythm stays put.',
  theoryFlatNine:'Lower the ninth on a resolving dominant or the dominant of the key. In G7♭9, listen for A♭ falling to G. The chord still arrives on the same beat.',
  theoryApproach:'Split the preceding chord’s time in half. Play ii7 then V7 into a major target, or iiø7 then V7 into minor. The target arrives on time. An opening home chord keeps its first half.',
  theorySecondary:'Use the last part of a chord to make the next chord sound briefly like home. D7 leads to Gm because F♯ rises to G. In C, the home chord can become C7 just before F.',
  theoryTritone:'Replace a resolving dominant with one six semitones away. G7 and D♭7 share the pitches B and F. The bass can slide D♭–C instead of jumping G–C. It is skipped where it would clash with the tune.',
  theoryBorrow:'In a major key, borrow the minor iv chord over the dominant bass just before home. In F, C7 can move to B♭m/C, then F. Listen for D♭ falling to C.',
  theoryWalk:'In major, split a full bar of the home chord into I and ii7. A second home bar can continue to iii7 and sometimes VI7♭9. More chords fit into the same phrase.',
  theoryPassing:'When roots rise a whole step, spend the end of the first chord on a diminished seventh. F–F♯°7–Gm gives the bass two half steps. Try it with Walk-up.',
  theorySlide:'Approach a minor or dominant chord from one semitone above. E♭9 can slide into D7. The slide uses the end of the preceding chord, so the next bar stays on time.',
  theoryInterval:'Add a second line two or five scale steps below the melody. The lower notes follow the key and the melody’s rhythm, and move to a chord tone where they would clash with the chord.'
};

// The first bar a setting changes: its chords without and with it. null when the tune has no match.
export function theoryChange(flag,{tune,opts,view}){
  if(!view || !tune)return null;
  function bars(on){
    const result=new Map();
    for(const c of harmonize(tune,{...opts,[flag]:on},view.around)){
      if(view.editedBars.has(c.bar))continue;
      if(!result.has(c.bar))result.set(c.bar,[]);
      result.get(c.bar).push(chordName(shiftChord(c,tune.key,view.writtenKey)));
    }
    return result;
  }
  const off=bars(false),on=bars(true);
  const changed=[...off.keys()].filter(i=>off.get(i).join(' ')!==on.get(i)?.join(' '));
  if(!changed.length)return null;
  const bar=changed[0];
  return {bar,off:off.get(bar),on:on.get(bar)||[],count:changed.length};
}

// Why a setting changes nothing: the name of the switched-on setting that covers it, 'several' when it takes more than
// one, or null when the tune has no place for it at all.
export function coveredBy(flag,{tune,opts,view}){
  const others=HARMONY_FLAGS.filter(f=>f!==flag && opts[f]);
  if(!others.length)return null;
  const plain={...opts,...Object.fromEntries(HARMONY_FLAGS.map(f=>[f,false]))};
  const works=on=>!!theoryChange(flag,{tune,view,opts:{...plain,...on}});
  if(!works({}))return null;
  return others.find(f=>!works({[f]:true})) || 'several';
}

export function intervalExample({tune,view}){
  if(!view || !tune)return '';
  if(view.pianoLine)return 'Choose a voicing outside “Solo piano with the tune” to hear the second line.';
  const note=view.written.find(e=>e.p);
  if(!note)return 'Choose a tune with a melody to hear this setting.';
  const lower=kind=>noteName(intervalVoice([note],view.writtenKey,kind,view.writtenChords)[0].p);
  return 'Under '+noteName(note.p)+' · 3rd '+lower('thirds')+' · 6th '+lower('sixths');
}

// Each setting is a card: what it does, and the first bar of this tune it would change.
export function installTheoryGuide(root,state){
  const panel=root.querySelector('[data-theory-guide]');
  const doc=root.ownerDocument;
  const cards=[];
  let expanded=null;
  function collapse(){
    if(!expanded)return;
    expanded.setAttribute('aria-expanded','false');
    expanded.parentElement.querySelector('.fb-theory-detail').hidden=true;
    expanded=null;
  }
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape' && expanded){event.stopPropagation();collapse();}
  });
  function add(parent,tag,cls,text){
    const node=doc.createElement(tag);
    if(cls)node.className=cls;
    if(text)node.textContent=text;
    parent.append(node);return node;
  }
  for(const input of panel.querySelectorAll('[data-fb-theory]:not([data-fb-theory="reharm"])')){   // reharm-panel.mjs draws that one
    const flag=input.dataset.fbTheory;
    const label=input.closest('label'),name=(input.type==='checkbox'?label.textContent:label.firstChild.textContent).trim();
    const row=doc.createElement('div');
    row.className='fb-theory-row';
    label.before(row);row.append(label);
    const hint=add(row,'button','','ⓘ');
    add(row,'p','fb-theory-short',short[flag]);
    const live=add(row,'p','fb-theory-live');
    const detail=add(row,'p','fb-theory-detail',explanations[flag]);
    detail.id='fb-help-'+flag;
    detail.hidden=true;
    hint.type='button';
    hint.setAttribute('aria-controls',detail.id);
    hint.setAttribute('aria-expanded','false');
    input.setAttribute('aria-describedby',detail.id);
    hint.setAttribute('aria-label','Explain '+name);
    hint.addEventListener('click',()=>{
      const closing=expanded===hint;
      collapse();
      if(!closing){
        expanded=hint;
        detail.hidden=false;
        hint.setAttribute('aria-expanded','true');
      }
    });
    input.addEventListener('change',()=>queueMicrotask(()=>{
      const change=flag==='theoryInterval'?null:theoryChange(flag,state());
      if(change)root.dispatchEvent(new CustomEvent('fakebook:preview-bar',{detail:change.bar}));
    }));
    cards.push({flag,name,input,row,live});
  }
  // Redraw the examples for the tune, key and settings now in use.
  return function update(){
    for(const {flag,row,live} of cards){
      live.textContent='';
      if(flag==='theoryInterval'){live.textContent=intervalExample(state());continue;}
      const change=theoryChange(flag,state());
      row.classList.toggle('is-unused',!change);
      if(!change){
        const cover=coveredBy(flag,state());
        live.textContent=!cover?'No matching bars in this tune':
          'Covered by '+(cards.find(card=>card.flag===cover)?.name || 'your other settings');
        continue;
      }
      add(live,'small','','Bar '+change.bar);
      const before=add(live,'span','fb-chord-before');
      change.off.forEach(c=>add(before,'b','',c));
      add(live,'span','fb-chord-arrow','→');
      const after=add(live,'span','fb-chord-after');
      change.on.forEach(c=>add(after,'b',change.off.includes(c)?'':'is-new',c));
      if(change.count>1)add(live,'small','fb-chord-more','+'+(change.count-1)+(change.count===2?' more bar':' more bars'));
    }
  };
}
