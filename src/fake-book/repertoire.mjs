// Local teaching sequence, not exam grades. The catalog level sets the band.
// Split each band by the demands of the original chart, before transposition.
export const grades = ['First phrases','Developing fluency','Coordination','Longer forms','Advanced reading','Performance'];
export const focuses = {
  steps:'Stepwise motion', repeats:'Repeated notes', leaps:'Skips and leaps',
  pickup:'Pickup notes', subdivision:'Beat subdivision', silence:'Rests',
  sustain:'Ties and dotted notes', changes:'Chord changes', form:'Musical form'
};
const coached = {
  'hot-cross-buns':[1,'steps','Sing E–D–C. Keep the same pulse when the repeated notes move twice as fast.'],
  'mary-had-a-little-lamb':[1,'repeats','Sing the three repeated Es. Give each a clear start without speeding up.'],
  'lightly-row':[1,'leaps','Compare the opening G–E skip with the C–D–E–F steps that follow.'],
  twinkle:[1,'leaps','Sing the opening fifth from C to G. Listen for the opening phrase to return after the middle section.'],
  'ode-to-joy':[2,'steps','Connect the scale steps. Shape the phrase toward its highest note and soften the ending.'],
  saints:[2,'pickup','Count the three opening notes into the held G. Keep counting through the rest before the next entry.'],
  'amazing-grace':[3,'pickup','Count three beats to a bar. Sing the pickup into the downbeat and let the longer note settle.'],
  'frere-jacques':[2,'form','Sing each phrase once and have a partner echo it. Try entering two bars apart.']
};
const cache=new WeakMap();
export function profile(raw) {
  if(cache.has(raw)) return cache.get(raw);
  const notes=Array.from(raw.melody.matchAll(/([A-G])([#b]*)(\d)[whqes]/g),m=>
    7*Number(m[3])+'CDEFGAB'.indexOf(m[1]));
  const jumps=notes.slice(1).map((n,i)=>Math.abs(n-notes[i]));
  const bars=raw.chords.split('|');
  const chords=new Set(raw.chords.split(/[|\s]+/).filter(Boolean).map(c=>c.split(':')[0]));
  const tags=[];
  const add=(test,id)=>{if(test) tags.push(id);};
  if(!raw.chordsOnly) {
    add(raw.pickup,'pickup');
    add(/~|\./.test(raw.melody),'sustain');
    add(/r\d?[whqes]/.test(raw.melody),'silence');
    add(/[es]/.test(raw.melody),'subdivision');
    add(jumps.includes(0),'repeats');
    add(jumps.includes(1),'steps');
    add(jumps.some(n=>n>=2),'leaps');
  }
  add(chords.size>1,'changes');
  tags.push('form');
  const band=['Beginner','Intermediate','Advanced'].indexOf(raw.level);
  const complexRhythms=(raw.melody.match(/s|[qe]3|~/g)||[]).length;
  const difficult=raw.chordsOnly ? chords.size>[7,12,18][band] :
    bars.length>[12,20,32][band] || complexRhythms>[0,14,16][band] ||
    (band===0 && jumps.some(n=>n>=5));
  const grade=({Beginner:1,Intermediate:3,Advanced:5})[raw.level]+Number(difficult);
  const tasks={
    steps:'Sing two neighboring notes and trace their direction before playing.',
    repeats:'Find two identical notes in a row. Give each one its own attack.',
    leaps:'Find the largest leap. Sing the landing pitch before you play it.',
    pickup:'Count a full bar aloud, then place the pickup just before beat one.',
    subdivision:'Tap the beat while speaking the fastest notes. Keep the pulse steady.',
    silence:'Count through a rest and re-enter without pausing the beat.',
    sustain:'Count the full length of the held sound before moving on.',
    changes:'Play just the roots. Land on each change with the backing track.',
    form:'Divide the chart into phrases. Name the starting sound of each phrase.'
  };
  const [rank,focus,task]=coached[raw.id] || [grade,tags[0],tasks[tags[0]]];
  const result={grade:rank,focus,task,tags:[...new Set([focus,...tags])],bars:bars.length,chords:chords.size};
  cache.set(raw,result);
  return result;
}

const listen=['Listen','Press Play. Look away and hum the first phrase back.','all','cover'];
const memory=['From memory','Start on your own. Play twice without the chart, then reveal it to check.','click','cover'];
const transfer=['New key','Use the key arrows to move the chart. Find the new starting pitch and play the opening again.','band'];
export const melodySteps=[
  listen,
  ['Follow','Track the moving highlight. Point to the next note before it sounds.','all'],
  ['Names + colors','Play along using the letter names and colored notes.','all','names'],
  ['Colors only','Say the note names yourself as you play.','all','colors'],
  ['Read the staff','Read the plain score. Keep going through the end of the phrase.','all'],
  ['Backing only','You supply the melody. Stay with the band across a phrase boundary.','band'],
  memory,transfer
];
export const chordSteps=[
  ['Listen','Press Play. Tap when you hear a chord change.','band','cover'],
  ['Follow roots','Track the chord symbols and sing or play each root.','band'],
  ['Build chords','Add the third and fifth where they fit. Keep common tones in place.','band'],
  ['Count alone','Play the changes with only the click. Keep a steady pulse.','click'],
  memory,
  ['New key','Move the chart with the key arrows. Play the new roots, then the chords.','click']
];

export function preset(step) {
  return {practiceColors:step[3]==='colors',mode:step[2],sheetView:'lead',names:step[3]==='names',nameStyle:'notes',
    melody:'original',rhythm:'written',showTab:false,showPos:false,showFingers:false,
    showLyrics:false,showTrebleChords:false,measureShapes:false,beatCounts:'off',
    click:step[2]==='click'?'all':'off',follow:true};
}

// Temporary teaching settings never replace the player's saved preferences.
export function createCoach(root,opts,apply,loadSong) {
  const box=root.querySelector('[data-rep]');
  const ui=id=>root.querySelector('[data-rep-'+id+']');
  const select=ui('step');
  let backup=null, active=null, raw, steps, next, completed, temporary=false;
  const memory=new Map();
  const key=id=> 'steam.music.repertoire.v1.'+id;
  function progress(song) {
    let saved=memory.get(song.id);
    try {saved??=JSON.parse(localStorage.getItem(key(song.id)));} catch {temporary=true;}
    const sequence=song.chordsOnly?chordSteps:melodySteps;
    return new Set(sequence.map((_,i)=>i).filter(i=>Array.isArray(saved)&&saved.includes(i)));
  }
  function cover(on) {
    root.classList.toggle('rep-covered',on);
    ui('reveal').hidden=!on;
    root.querySelectorAll('[data-fb-sheet],[data-fb-melody-view]').forEach(node=>node.inert=on);
  }
  function restore() {
    if(!backup) return;
    Object.assign(opts,backup);
    backup=active=null;
    cover(false);
  }
  function display() {
    const i=select.selectedIndex;
    const info=profile(raw);
    ui('label').textContent='Grade '+info.grade+' · '+focuses[info.focus]+' · '+completed.size+'/'+steps.length;
    ui('task').textContent=info.task+'  ·  '+info.bars+' bars · '+raw.meter.join('/')+' · '+info.chords+' chord symbols';
    ui('prompt').textContent=steps[i][1]+(temporary?' Storage unavailable. Progress lasts for this visit.':'');
    ui('apply').textContent=active?'Reapply step':'Start step';
    ui('next').hidden=ui('exit').hidden=!active;
    ui('next').textContent=completed.has(i)?'Mark for review':'I can do this';
    steps.forEach(([title],j)=>select.options[j].textContent=(completed.has(j)?'✓ ':'')+(j+1)+' · '+title);
  }
  function start() {
    active=steps[select.selectedIndex];
    const changes=preset(active);
    if(!backup) backup=Object.fromEntries(Object.keys(changes).map(k=>[k,opts[k]]));
    Object.assign(opts,changes);
    cover(active[3]==='cover');
    apply();
    display();
  }
  function exit() {
    restore();
    apply();
    display();
  }
  ui('apply').onclick=start;
  ui('exit').onclick=exit;
  ui('reveal').onclick=()=>cover(false);
  select.onchange=()=>active?start():display();
  ui('song').onclick=()=>loadSong(next.id);
  ui('next').onclick=()=>{
    const i=select.selectedIndex;
    const review=completed.has(i);
    if(review) completed.delete(i); else completed.add(i);
    memory.set(raw.id,[...completed]);
    try { localStorage.setItem(key(raw.id),JSON.stringify([...completed])); } catch { temporary=true; }
    if(review) return display();
    if(completed.size===steps.length) {
      exit();
      ui('prompt').textContent='All steps checked. Try the opening from memory tomorrow.';
      return;
    }
    select.selectedIndex=steps.findIndex((_,j)=>j>i&&!completed.has(j));
    if(select.selectedIndex<0) select.selectedIndex=steps.findIndex((_,j)=>!completed.has(j));
    start();
  };
  function show(song,library) {
    box.hidden=!library.includes(song);
    if(box.hidden) {box.open=false;return;}
    raw=song;
    steps=raw.chordsOnly?chordSteps:melodySteps;
    completed=progress(raw);
    ui('review').dataset.reviewDrill=raw.chordsOnly?'progression':'song';
    select.replaceChildren(...steps.map(([title])=>new Option(title)));
    select.selectedIndex=Math.max(0,steps.findIndex((_,i)=>!completed.has(i)));
    const info=profile(raw);
    const candidates=library.filter(t=>t!==raw && !!t.chordsOnly===!!raw.chordsOnly &&
      profile(t).grade>=info.grade && profile(t).grade<=info.grade+1);
    const unfinished=candidates.filter(t=>progress(t).size<steps.length);
    const pool=unfinished.length?unfinished:candidates;
    next=pool.find(t=>profile(t).focus===info.focus) ||
      pool.find(t=>profile(t).tags.includes(info.focus)) || pool[0];
    ui('song').hidden=!next;
    if(next) ui('song').textContent='Try next · '+next.title;
    display();
  }
  return {show,restore,persist:()=>backup?{...opts,...backup}:opts};
}
