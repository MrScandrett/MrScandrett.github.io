(() => {
  'use strict';
  // Spell scales by key, rather than substituting enharmonic pitch names.
  const keys = [
    ['C','A',0,'C D E F G A B',0], ['G','E',1,'G A B C D E F♯',7],
    ['D','B',2,'D E F♯ G A B C♯',2], ['A','F♯',3,'A B C♯ D E F♯ G♯',9],
    ['E','C♯',4,'E F♯ G♯ A B C♯ D♯',4], ['B','G♯',5,'B C♯ D♯ E F♯ G♯ A♯',11],
    ['F♯','D♯',6,'F♯ G♯ A♯ B C♯ D♯ E♯',6], ['D♭','B♭',-5,'D♭ E♭ F G♭ A♭ B♭ C',1],
    ['A♭','F',-4,'A♭ B♭ C D♭ E♭ F G',8], ['E♭','C',-3,'E♭ F G A♭ B♭ C D',3],
    ['B♭','G',-2,'B♭ C D E♭ F G A',10], ['F','D',-1,'F G A B♭ C D E',5]
  ];
  const flatSix = ['G♭','E♭',-6,'G♭ A♭ B♭ C♭ D♭ E♭ F',6];
  const colors = ['#dfe6c9','#d4e2c8','#cde0d5','#cddfe0','#d1dce4','#d9d8e6','#e3d5e2','#ead6dc','#ecd8cf','#eadfc9','#e6e2c7','#e1e5c8'];
  const major = [0,2,4,5,7,9,11,12];
  const patterns = { home:[0,3,4,0], pop:[0,4,5,3], turn:[1,4,0] };
  const hints = {home:'Home → wander → build tension → land.',pop:'A familiar loop: home → tension → minor → open space.',turn:'A minor chord → tension → home. A classic landing.'};
  const degrees = ['I','ii','iii','IV','V','vi','vii°'];
  const modes=[
    {name:'Ionian',formula:'1 2 3 4 5 6 7',detail:'Major: listen for the stable major third and major seventh.'},
    {name:'Dorian',formula:'1 2 ♭3 4 5 6 ♭7',detail:'Minor with a raised sixth compared with natural minor.'},
    {name:'Phrygian',formula:'1 ♭2 ♭3 4 5 ♭6 ♭7',detail:'Minor with a lowered second, only a semitone above home.'},
    {name:'Lydian',formula:'1 2 3 ♯4 5 6 7',detail:'Major with a raised fourth: listen for its lift above home.'},
    {name:'Mixolydian',formula:'1 2 3 4 5 6 ♭7',detail:'Major with a lowered seventh, softening the pull back to home.'},
    {name:'Aeolian',formula:'1 2 ♭3 4 5 ♭6 ♭7',detail:'Natural minor: a minor third, sixth, and seventh.'},
    {name:'Locrian',formula:'1 ♭2 ♭3 4 ♭5 ♭6 ♭7',detail:'The lowered fifth gives its tonic triad a diminished, unsettled quality.'}
  ];
  let activeMode=0;
  let diagramDegree=0;
  // The student's own journey survives a reload (up to MAX_STEPS chords, degrees 0-6).
  const JOURNEY_KEY='classroomos:circle-journey:v1',MAX_STEPS=16;
  let customJourney=[0,5,3,4];
  try{const saved=JSON.parse(localStorage.getItem(JOURNEY_KEY)||'null');if(Array.isArray(saved)&&saved.length<=MAX_STEPS&&saved.every(d=>Number.isInteger(d)&&d>=0&&d<7))customJourney=saved;}catch{/* storage unavailable */}
  function saveJourney(){try{localStorage.setItem(JOURNEY_KEY,JSON.stringify(customJourney));}catch{/* storage unavailable */}}
  const pattern=()=>document.getElementById('progression').value==='custom'?customJourney:patterns[document.getElementById('progression').value];
  const pitch=note=>({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[note[0]]+(note.includes('♯')?1:note.includes('♭')?-1:0)+12)%12;
  let selected=0, useFlatSix=false, context, voices=[], timers=[], generation=0, coltraneScheduler=null, activeDrumKit=null;
  const circle=document.getElementById('fifths-circle');
  const status=document.getElementById('audio-status');
  const current=()=>selected===6 && useFlatSix ? flatSix : keys[selected];
  const buttons=[];
  let modalWheel=false;
  const ringNodes=[];
  const defaultIntro=document.querySelector('.map-intro').textContent;
  const scaleOffset=step=>major[step%7]+12*Math.floor(step/7);
  const selectedTitle=()=>current()[3].split(' ')[activeMode]+' '+(modalWheel?modes[activeMode].name:activeMode===5?'minor':'major');
  const ns='http://www.w3.org/2000/svg';
  const diagram=circle.querySelector('svg');
  diagram.setAttribute('viewBox','0 0 600 600');diagram.replaceChildren();
  const wheelColors=['#ef8275','#f5aa65','#f4ce69','#e8dc77','#b7d878','#81c9a0','#79c8cf','#91b9e5','#b19bda','#cb9acb','#e5a3c0','#efb3cb'];
  const polar=(angle,r)=>{const a=(angle-90)*Math.PI/180;return [300+r*Math.cos(a),300+r*Math.sin(a)];};
  function svg(tag,attrs,parent=diagram){const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));parent.append(el);return el;}
  function sector(i,inner,outer){
    const start=i*30-15,end=i*30+15,a=polar(start,outer),b=polar(end,outer),c=polar(end,inner),d=polar(start,inner);
    return `M ${a} A ${outer} ${outer} 0 0 1 ${b} L ${c} A ${inner} ${inner} 0 0 0 ${d} Z`;
  }
  keys.forEach((key,i)=>{
    const group=svg('g',{'class':'wheel-sector','data-sector':i});
    ringNodes[i]=[];
    // Treble-clef signatures, with accidentals at their staff positions.
    const [cx,cy]=polar(i*30,261),staff=svg('g',{'class':'wheel-signature','transform':`translate(${cx-34},${cy-7})`});
    for(let line=0;line<5;line++)svg('line',{x1:0,x2:68,y1:line*3.4,y2:line*3.4},staff);
    const clef=svg('g',{},staff);clef.innerHTML=MusicNotation.clef('treble',1,13.6,1.7);
    const count=key[2];
    const accidentals=svg('g',{'class':'staff-accidentals'},staff);
    paintAccidentals(accidentals,count,18,6.5,13.6,1.7);
    const label=svg('text',{x:34,y:34,'class':'signature-count'},staff);label.textContent=count===0?'no ♯ or ♭':Math.abs(count)+(count>0?' ♯':' ♭');
  });
  function buildWheel(){
    const order=modalWheel?[0,1,2,3,4,5,6]:[0,5];
    keys.forEach((key,i)=>{
      const group=diagram.querySelector(`[data-sector="${i}"]`);
      group.replaceChildren();
      ringNodes[i]=[];
      order.forEach((degree,ring)=>{
        const outer=modalWheel?216-ring*24:ring===0?216:150;
        const inner=modalWheel?outer-24:ring===0?150:32;
        const button=svg('g',{class:degree===0?'wheel-tonic wheel-cell':'wheel-cell',role:'button',tabindex:0},group);
        svg('path',{d:sector(i,inner,outer),style:'fill:'+wheelColors[(i+ring*2)%12]},button);
        const [x,y]=polar(i*30,modalWheel?(outer+inner)/2:ring===0?177:114);
        const label=svg('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','font-size':modalWheel?17:ring===0?30:22},button);
        let marker;
        if(!modalWheel&&degree===0){
          const [mx,my]=polar(i*30,203);
          marker=svg('text',{x:mx,y:my,'text-anchor':'middle','dominant-baseline':'central','font-size':15,class:'wheel-role'},button);
        }
        const title=svg('title',{},button);
        function activate(){activeMode=degree;diagramDegree=degree;select(i,true);}
        button.addEventListener('click',activate);
        button.addEventListener('keydown',event=>{
          if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}
        });
        ringNodes[i][degree]={button,label,title,marker};
        if(degree===0)buttons[i]=button;
      });
    });
  }
  buildWheel();
  function paintAccidentals(host,count,x,gap,bottom,halfSpace){
    const positions=MusicNotation.clefs.treble[count>0?'sharp':'flat'];
    host.innerHTML=positions.slice(0,Math.abs(count)).map((step,i)=>MusicNotation.accidental(count>0?1:-1,x+i*gap,bottom-step*halfSpace,halfSpace*2)).join('');
  }
  function renderSignature(count,name){
    const staff=document.getElementById('signature-staff');staff.replaceChildren();
    const names=(count>0?'F C G D A E B':'B E A D G C F').split(' ').slice(0,Math.abs(count)).map(n=>n+(count>0?'♯':'♭'));
    const title=svg('title',{id:'signature-staff-title'},staff);
    title.textContent=name+': '+(count?names.join(', '):'no sharps or flats')+' in treble clef';
    for(let line=0;line<5;line++)svg('line',{x1:16,x2:404,y1:40+line*16,y2:40+line*16},staff);
    const clef=svg('g',{},staff);clef.innerHTML=MusicNotation.clef('treble',25,104,8);
    const marks=svg('g',{},staff);paintAccidentals(marks,count,100,38,104,8);
    document.getElementById('signature-reading').textContent=count?`${Math.abs(count)} ${count>0?'sharp':'flat'}${Math.abs(count)===1?': apply it':'s: apply these'} to every octave, unless an accidental changes a note.`:'No sharps or flats in the signature. All seven notes are natural.';
    const labels=document.getElementById('signature-note-names');labels.replaceChildren();
    names.forEach(note=>{const chip=document.createElement('span');chip.textContent=note;labels.append(chip);});
  }
  function stop(announce=true){
    generation++;
    if(coltraneScheduler){clearInterval(coltraneScheduler);coltraneScheduler=null;}
    timers.forEach(clearTimeout);timers=[];
    voices.forEach(v=>{try{v.kill(context.currentTime);}catch{}});voices=[];
    if(activeDrumKit&&activeDrumKit.stopAll&&context){try{activeDrumKit.stopAll(context.currentTime);}catch{}}
    document.querySelectorAll('.is-playing').forEach(el=>el.classList.remove('is-playing'));
    document.querySelectorAll('.is-chord-root').forEach(el=>el.classList.remove('is-chord-root'));
    document.querySelectorAll('.is-chord-tone').forEach(el=>el.classList.remove('is-chord-tone'));
    document.querySelectorAll('.is-active-step').forEach(el=>el.classList.remove('is-active-step'));
    const beacon=document.getElementById('coltrane-beacon');if(beacon)beacon.style.display='none';
    if(announce)status.textContent='Stopped. Pick a note or try another key.';
  }
  function chord(degree){
    const notes=current()[3].split(' '),root=60+current()[4];
    const semitones=degree===6?[0,3,6]:[0,degree===1||degree===2||degree===5?3:4,7];
    return {name:notes[degree]+(degree===6?'dim':degree===1||degree===2||degree===5?'m':''),midi:semitones.map(n=>root+major[degree]+n)};
  }
  // Frets run from low E to high e. Prefer familiar open shapes; otherwise
  // transpose E/A barre shapes, or the movable A-string diminished triad.
  const guitarTuning=[40,45,50,55,59,64];
  const openShapes={
    '0:major':[-1,3,2,0,1,0], '2:major':[-1,-1,0,2,3,2],
    '4:major':[0,2,2,1,0,0], '5:major':[1,3,3,2,1,1],
    '7:major':[3,2,0,0,0,3], '9:major':[-1,0,2,2,2,0],
    '2:minor':[-1,-1,0,2,3,1], '4:minor':[0,2,2,0,0,0],
    '9:minor':[-1,0,2,2,1,0]
  };
  function guitarShape(degree){
    const root=chord(degree).midi[0]%12,quality=degree===6?'dim':[1,2,5].includes(degree)?'minor':'major';
    if(openShapes[root+':'+quality])return openShapes[root+':'+quality];
    const a=(root-9+12)%12,e=(root-4+12)%12;
    if(quality==='dim')return [-1,a,a+1,a+2,a+1,-1];
    return e<=a?[e,e+2,e+2,e+(quality==='minor'?0:1),e,e]:[-1,a,a+2,a+2,a+(quality==='minor'?1:2),a];
  }
  function renderChordDiagrams(){
    const degree=diagramDegree,c=chord(degree),scale=current()[3].split(' '),names=[0,2,4].map(n=>scale[(degree+n)%7]);
    const chooser=document.getElementById('diagram-chord');chooser.replaceChildren();
    degrees.forEach((d,i)=>{const option=document.createElement('option');option.value=i;option.textContent=d+' · '+chord(i).name;chooser.append(option);});chooser.value=degree;
    document.getElementById('diagram-summary').textContent=`${c.name} · ${degrees[degree]} in ${current()[0]} major · ${names.join(' – ')}`;
    const piano=document.getElementById('chord-piano');piano.replaceChildren();
    const pianoTitle=svg('title',{},piano);pianoTitle.textContent=`${c.name} piano: ${names.join(', ')}; root position, colored keys sound together.`;
    const start=12*Math.floor(c.midi[0]/12),white=[0,2,4,5,7,9,11],whiteMidi=[];
    for(let midi=start;midi<=start+24;midi++)if(white.includes(midi%12))whiteMidi.push(midi);
    const width=420/whiteMidi.length;
    function key(midi,x,w,h,black){
      const index=c.midi.indexOf(midi),active=index>=0;
      svg('rect',{x,y:1,width:w,height:h,rx:2,fill:active?'#ceef9c':black?'#182c43':'#fffdf7',stroke:'#182c43','stroke-width':1},piano);
      if(active){
        const label=svg('text',{x:x+w/2,y:h-20,'text-anchor':'middle',fill:'#182c43','font-size':black?11:13,'font-weight':700},piano);label.textContent=names[index];
        const role=svg('text',{x:x+w/2,y:h-5,'text-anchor':'middle',fill:'#182c43','font-size':10},piano);role.textContent=index===0?'R':index===1?'3':'5';
      }
    }
    whiteMidi.forEach((m,i)=>key(m,i*width,width,156,false));
    whiteMidi.forEach((m,i)=>{if([0,2,5,7,9].includes(m%12)&&m<start+24)key(m+1,(i+1)*width-width*.31,width*.62,96,true);});
    // A grip that fits in the first four frets is drawn from the nut (Em, A, D, G…); only higher grips get a position label.
    const frets=guitarShape(degree),positive=frets.filter(f=>f>0),first=!positive.length||Math.max(...positive)<=4?1:Math.min(...positive);
    const guitar=document.getElementById('chord-guitar');guitar.replaceChildren();
    const fretText=frets.map(f=>f<0?'×':f).join(' · ');
    const guitarTitle=svg('title',{},guitar);guitarTitle.textContent=`${c.name} guitar, low E to high e: ${frets.map(f=>f<0?'muted':f===0?'open':'fret '+f).join(', ')}.`;
    for(let f=0;f<=4;f++)svg('line',{x1:45,x2:195,y1:50+f*36,y2:50+f*36,stroke:'#182c43','stroke-width':f===0&&first===1?5:1},guitar);
    if(first>1){const fretLabel=svg('text',{x:10,y:75,fill:'#182c43','font-size':13},guitar);fretLabel.textContent=first+'fr';}
    frets.forEach((f,i)=>{
      const x=45+i*30;
      svg('line',{x1:x,x2:x,y1:50,y2:194,stroke:'#182c43'},guitar);
      const marker=svg('text',{x,y:32,'text-anchor':'middle',fill:'#182c43','font-size':18},guitar);marker.textContent=f<0?'×':f===0?'○':'';
      if(f>0){
        svg('circle',{cx:x,cy:50+(f-first+.5)*36,r:11,fill:'#182c43'},guitar);
        const dot=svg('text',{x,y:54+(f-first+.5)*36,'text-anchor':'middle',fill:'#fffdf7','font-size':11},guitar);dot.textContent=(guitarTuning[i]+f)%12===c.midi[0]%12?'R':'';
      }
      const label=svg('text',{x,y:220,'text-anchor':'middle',fill:'#182c43','font-size':13},guitar);label.textContent=['E','A','D','G','B','e'][i];
    });
    document.getElementById('guitar-frets').textContent='Frets, low → high: '+fretText+'. R = root.';
  }
  function showChord(degree){diagramDegree=degree;renderChordDiagrams();}
  document.getElementById('diagram-chord').addEventListener('change',e=>{stop(false);showChord(Number(e.target.value));});
  document.getElementById('hear-piano-chord').addEventListener('click',()=>sound([[0,chord(diagramDegree).midi,1]],chord(diagramDegree).name+' on piano','piano'));
  document.getElementById('hear-guitar-chord').addEventListener('click',()=>sound([[0,guitarShape(diagramDegree).flatMap((f,i)=>f<0?[]:[guitarTuning[i]+f]),1.5]],chord(diagramDegree).name+' on guitar','pluck'));
  function renderChords(){
    const journey=pattern();
    const path=document.getElementById('chord-path');path.replaceChildren();
    journey.forEach((degree,i)=>{
      const c=chord(degree),button=document.createElement('button');button.type='button';button.className='chord-pad';button.dataset.degree=degree;
      button.style.setProperty('--pad-color',degree===0?'var(--home)':degree===3?'var(--away)':degree===4?'var(--pull)':'#e5d6f7');
      button.innerHTML=`<strong>${c.name}</strong><span>${degrees[degree]} · ${degree===0?'home':degree===3?'explore':degree===4?'pull':degree===6?'diminished':'minor'}</span>`;
      button.setAttribute('aria-label',`Play ${c.name}, chord ${i+1}`);
      button.addEventListener('click',()=>{showChord(degree);sound([[0,c.midi,.7,[button]]],`${c.name} chord`);});path.append(button);
    });
    document.getElementById('progression-hint').textContent=document.getElementById('progression').value==='custom'?'Your composition. Change keys to hear it transposed.':hints[document.getElementById('progression').value];
    if(!journey.length)path.textContent='Add chords in “Write your own” to start your journey.';
  }
  function select(index,audition=false){
    const old=current()[3].split(' '),oldName=current()[0],previous=selected;
    stop(false);selected=(index+12)%12;
    const [name,minor,count,scale]=current(),notes=scale.split(' ');
    document.getElementById('center-key').textContent=notes[activeMode]+(!modalWheel&&activeMode===5?'m':'');
    keys.forEach((original,i)=>{
      const spelled=i===6&&useFlatSix?flatSix:original;
      const tones=spelled[3].split(' ');
      ringNodes[i].forEach(({button,label,title,marker},degree)=>{
        if(marker)marker.textContent=activeMode!==0?'':i===selected?'I':i===(selected+11)%12?'IV':i===(selected+1)%12?'V':'';
        const suffix=modalWheel?modes[degree].name:degree===5?'minor':'major';
        title.textContent=tones[degree]+' '+suffix;
        label.textContent=tones[degree]+(!modalWheel&&degree===5?'m':'');
        button.setAttribute('aria-label',title.textContent);
        button.setAttribute('aria-pressed',String(i===selected&&degree===activeMode));
        // Colour the three chord partners like the legend and let the other keys recede.
        const role=degree!==0?'':i===selected?'home':i===(selected+11)%12?'away':i===(selected+1)%12?'pull':'';
        button.classList.remove('wheel-home','wheel-away','wheel-pull');
        if(role&&!modalWheel&&activeMode===0)button.classList.add('wheel-'+role);
      });
    });
    circle.classList.toggle('shows-partners',!modalWheel&&activeMode===0);
    const signature=diagram.querySelectorAll('.wheel-signature')[6];
    signature.querySelector('.signature-count').textContent=useFlatSix?'6 ♭':'6 ♯';
    paintAccidentals(signature.querySelector('.staff-accidentals'),useFlatSix?-6:6,18,6.5,13.6,1.7);
    renderSignature(count,selectedTitle());
    document.getElementById('wheel-selection').textContent=selectedTitle();
    const route=HarmonyMap.query(name,activeMode);
    document.getElementById('open-scale').href='scales-and-modes.html'+route+'#scale-library';
    document.getElementById('open-chord').href='chords-and-extended-harmony.html'+route;
    const stack=document.getElementById('stack-mode');
    const symbol=notes[activeMode]+HarmonyMap.sevenths[activeMode];
    const thirds=[0,2,4,6].map(i=>notes[(activeMode+i)%7]);
    stack.textContent='▶ Scale → '+symbol+' · '+thirds.join(' ');
    stack.onclick=()=>{
      const pitches=Array.from({length:8},(_,i)=>48+current()[4]+scaleOffset(activeMode+i));
      sound([...pitches.map((p,i)=>[i*.26,[p],.4]),[2.35,[0,2,4,6].map(i=>pitches[i]),2]],selectedTitle()+' → '+symbol);
    };
    document.getElementById('key-detail').innerHTML=`<div class="key-heading"><div><p class="eyebrow">YOUR MUSICAL HOME</p><h2>${selectedTitle()}</h2></div><div class="signature-badge"><strong>${count===0?'♮':Math.abs(count)+(count>0?' ♯':' ♭')}</strong>${count===0?'all natural':(count>0?'sharp':'flat')+(Math.abs(count)===1?'':'s')}</div></div><p>${count===0?'No sharps or flats. Start with these seven notes.':`Use ${(count>0?'F C G D A E B':'B E A D G C F').split(' ').slice(0,Math.abs(count)).map(n=>n+(count>0?'♯':'♭')).join(' · ')} in this key.`}${selected===6?' <button type="button" id="switch-spelling">Spell as '+(useFlatSix?'F♯':'G♭')+'</button>':''}</p>`;
    document.getElementById('switch-spelling')?.addEventListener('click',()=>{useFlatSix=!useFlatSix;select(6);document.getElementById('switch-spelling').focus();});
    document.getElementById('minor-title').textContent=minor+' minor';
    document.querySelector('.circle-legend').hidden=modalWheel||activeMode!==0;
    document.querySelector('.chord-panel h2').textContent=activeMode?'Chord journeys in '+name+' major':'Make a little music';
    const changed=previous!==selected?notes.filter(n=>!old.some(o=>pitch(o)===pitch(n))):[];
    const palette=document.getElementById('note-palette');palette.replaceChildren();
    Array.from({length:8},(_,i)=>notes[(activeMode+i)%7]).forEach((note,i)=>{
      if(i<7)document.querySelector('.step-strip').children[i].textContent=scaleOffset(activeMode+i+1)-scaleOffset(activeMode+i)===1?'half':'whole';
      const button=document.createElement('button');button.type='button';button.className=(i===0||i===7?'tonic ':'')+(/[♯♭]/.test(note)?'accidental':'');
      const isNew=changed.length===1&&changed.includes(note);
      if(isNew)button.classList.add('changed-note');
      button.innerHTML=`${note}<span>${isNew?'new':i===7?'home':i+1}</span>`;button.setAttribute('aria-label',`Play ${note}, ${i===7?'octave': 'degree '+(i+1)}`);
      button.addEventListener('click',()=>sound([[0,[60+current()[4]+scaleOffset(activeMode+i)],.45,[button]]],`${note} · ${i===0||i===7?'home note':'scale degree '+(i+1)}`));palette.append(button);
    });
    renderChords();renderComposer();renderModes();renderChordDiagrams();
    if(previous!==selected){const changes=notes.filter(n=>!old.some(o=>pitch(o)===pitch(n)));const removed=old.filter(n=>!notes.some(o=>pitch(o)===pitch(n)));document.getElementById('move-insight').textContent=`${oldName} → ${name}: ${changes.length===1?'six notes stay. '+removed[0]+' becomes '+changes[0]+'.': 'New palette: '+changes.join(', ')+'.'} Try the same chord journey here.`;}
    status.textContent=`${selectedTitle()} is ready. Tap a note or play a chord journey.`;
    if(audition&&document.getElementById('tap-sound').checked)sound([[0,chord(activeMode).midi,.6,[ringNodes[selected][activeMode].button]]],selectedTitle()+' · tonic chord');
  }
  async function sound(events,label,instrumentOverride){
    stop(false);const token=generation;
    try{
      context=AudioKit.context();if(!context)throw new Error('No audio');
      AudioKit.setVolume(Number(document.getElementById('fifths-volume').value)/100);await AudioKit.resume();
      const instrument=instrumentOverride||document.getElementById('fifths-instrument').value;
      status.textContent='Loading '+instrument+' samples…';
      await MusicSynth.prepare(context,[{instrument,pitches:[...new Set(events.flatMap(e=>e[1]))]}]);
      if(token!==generation)return;
      const startTime=context.currentTime+.06;
      events.forEach(([offset,notes,length,elements=[]])=>{
        notes.forEach((midi,n)=>{
          const voice=AudioKit.note({instrument,midi,velocity:notes.length>1?.62:.8,at:startTime+offset+(notes.length>1?n*.012:0),duration:length});
          if(voice)voices.push(voice);
        });
        timers.push(setTimeout(()=>{if(token===generation){const pad=elements.find(e=>e?.dataset.degree!==undefined);if(pad)showChord(Number(pad.dataset.degree));}if(token===generation)elements.forEach(e=>{e.classList.add('is-playing');if(e.classList.contains('wheel-tonic'))diagram.querySelector(`[data-sector="${buttons.indexOf(e)}"]`).classList.add('is-playing');});},(offset+.1)*1000));
        timers.push(setTimeout(()=>{if(token===generation)elements.forEach(e=>{e.classList.remove('is-playing');if(e.classList.contains('wheel-tonic'))diagram.querySelector(`[data-sector="${buttons.indexOf(e)}"]`).classList.remove('is-playing');});},(offset+length+.1)*1000));
      });
      const end=Math.max(...events.map(e=>e[0]+e[2]));timers.push(setTimeout(()=>{if(token===generation)status.textContent='Your turn. Change the key or try another sound.';},(end+.1)*1000));
      status.textContent='Playing: '+label;
    }catch(error){console.error('Circle audio:',error);stop(false);status.textContent='Audio is unavailable. Follow the colored notes and chord names instead.';}
  }
  function play(mode){
    const root=60+current()[4],tiles=[...document.querySelectorAll('#note-palette button')];
    if(mode==='chords'){
      const journey=pattern(),beat=60/Number(document.getElementById('fifths-tempo').value),pads=[...document.querySelectorAll('.chord-pad')];
      if(!journey.length){stop(false);status.textContent='Add a chord in the builder before playing.';return;}
      sound(journey.map((d,i)=>[i*beat,chord(d).midi,beat*.88,[pads[i],...(document.getElementById('progression').value==='custom'?[document.querySelectorAll('#custom-journey button')[i]]:[]),...(d===0?[buttons[selected]]:d===3?[buttons[(selected+11)%12]]:d===4?[buttons[(selected+1)%12]]:[])]]),current()[0]+' · '+journey.map(d=>chord(d).name).join(' → '));
    }else{
      const degree=mode==='minor'?5:mode==='fifth'?0:activeMode;
      const steps=mode==='fifth'?[0,4]:[0,1,2,3,4,5,6,7];
      sound(steps.map((step,i)=>{
        const tile=degree===activeMode?step:(degree+step-activeMode+7)%7;
        return [i*.38,[root+scaleOffset(degree+step)],.34,[tiles[tile]]];
      }),mode==='minor'?current()[1]+' natural minor':mode==='fifth'?current()[0]+' → perfect fifth':selectedTitle()+' scale');

    }
  }
  function renderModes(){
    const table=document.getElementById('modes-matrix');table.replaceChildren();
    const caption=document.createElement('caption');caption.textContent='Seven modes for every key signature';table.append(caption);
    const head=table.createTHead().insertRow();
    const corner=document.createElement('th');corner.scope='col';corner.textContent='Mode / signature';head.append(corner);
    keys.forEach((original,i)=>{
      const k=i===6&&useFlatSix?flatSix:original,th=document.createElement('th');th.scope='col';
      th.textContent=(k[2]===0?'0':Math.abs(k[2])+(k[2]>0?' ♯':' ♭'))+' · '+k[0];
      th.classList.toggle('active-signature',i===selected);head.append(th);
    });
    const body=table.createTBody();
    modes.forEach((mode,d)=>{
      const row=body.insertRow(),label=document.createElement('th');label.scope='row';label.textContent=mode.name;row.append(label);
      keys.forEach((original,i)=>{
        const k=i===6&&useFlatSix?flatSix:original,note=k[3].split(' ')[d],cell=row.insertCell(),button=document.createElement('button');button.type='button';button.textContent=note;
        button.setAttribute('aria-label',`${note} ${mode.name}, notes of ${k[0]} major`);
        button.setAttribute('aria-pressed',String(i===selected&&d===activeMode));
        cell.classList.toggle('active-signature',i===selected);
        button.addEventListener('click',()=>{if(!modalWheel)setModes(true);activeMode=d;diagramDegree=d;select(i);document.querySelectorAll('#modes-matrix tbody tr')[d].querySelectorAll('button')[i].focus({preventScroll:true});});cell.append(button);
      });
    });
    const notes=current()[3].split(' '),rotated=[...notes.slice(activeMode),...notes.slice(0,activeMode),notes[activeMode]],mode=modes[activeMode];
    document.getElementById('mode-name').textContent=notes[activeMode]+' '+mode.name;
    document.getElementById('mode-notes').textContent=rotated.join(' · ');
    document.getElementById('mode-formula').textContent='Formula from this tonic: '+mode.formula;
    document.getElementById('mode-context').textContent=mode.detail+' Shares all seven notes with '+current()[0]+' major.';
    const link=document.getElementById('mode-lesson-link'),tonic=60+pitch(notes[activeMode]);
    link.href='scales-and-modes.html?mode='+mode.name+'&tonic='+tonic+'&spelling='+encodeURIComponent(notes[activeMode])+'#modern';
  }
  function setModes(on){
    modalWheel=on;
    const toggle=document.getElementById('toggle-modes');
    toggle.setAttribute('aria-pressed',String(on));
    document.getElementById('mode-inspector').hidden=!on;
    if(on)document.getElementById('modes-details').open=true;
    document.querySelector('.map-intro').textContent=on?'Outside to inside: '+modes.map(mode=>mode.name).join(' → ')+'. Tap a tonic in any ring.':defaultIntro;
    if(!on&&activeMode!==5)activeMode=0;
    diagramDegree=activeMode;
    buildWheel();select(selected);
  }
  document.getElementById('toggle-modes').addEventListener('click',()=>setModes(!modalWheel));
  document.getElementById('hear-mode').addEventListener('click',()=>{
    const root=60+current()[4]+major[activeMode],intervals=Array.from({length:8},(_,i)=>{
      const step=i+activeMode;return major[step%7]+12*Math.floor(step/7)-major[activeMode];
    });
    sound([[0,[root-12],3.8],...intervals.map((n,i)=>[i*.45,[root+n],.4])],document.getElementById('mode-name').textContent+' over its tonic');
  });
  function renderComposer(){
    const bank=document.getElementById('chord-bank');bank.replaceChildren();
    degrees.forEach((degree,i)=>{
      const c=chord(i),button=document.createElement('button');button.type='button';
      button.innerHTML=`<strong>${c.name}</strong><span>${degree}</span>`;
      button.setAttribute('aria-label',`Add ${c.name}, ${degree}, to your journey`);
      button.disabled=customJourney.length>=MAX_STEPS;
      button.addEventListener('click',()=>{
        stop(false);showChord(i);customJourney.push(i);saveJourney();document.getElementById('progression').value='custom';renderChords();renderComposer();
        document.getElementById('composer-status').textContent=`Added ${c.name}. ${customJourney.length} of ${MAX_STEPS} steps.`;
        (customJourney.length===MAX_STEPS?document.getElementById('undo-chord'):document.querySelectorAll('#chord-bank button')[i]).focus();
        sound([[0,c.midi,.6]],`Added ${c.name}`);
      });bank.append(button);
    });
    const list=document.getElementById('custom-journey');list.replaceChildren();
    customJourney.forEach((d,i)=>{
      const item=document.createElement('li'),button=document.createElement('button');button.type='button';
      button.dataset.degree=d;
      button.innerHTML=`<small>${i+1}</small><strong>${chord(d).name}</strong><span>${degrees[d]}</span>`;
      button.setAttribute('aria-label',`Hear step ${i+1}: ${chord(d).name}`);
      button.addEventListener('click',()=>{showChord(d);sound([[0,chord(d).midi,.7,[button]]],`Step ${i+1}: ${chord(d).name}`);});item.append(button);list.append(item);
    });
    if(!customJourney.length){const item=document.createElement('li');item.className='journey-empty';item.textContent='Your next song starts with one chord. Choose one above.';list.append(item);}
    document.getElementById('undo-chord').disabled=!customJourney.length;
    document.getElementById('clear-chords').disabled=!customJourney.length;
    document.getElementById('play-custom').disabled=!customJourney.length;
  }
  document.getElementById('play-custom').addEventListener('click',()=>{document.getElementById('progression').value='custom';renderChords();play('chords');});
  ['undo-chord','clear-chords'].forEach(id=>document.getElementById(id).addEventListener('click',()=>{
    stop(false);if(id==='undo-chord')customJourney.pop();else customJourney=[];saveJourney();
    renderChords();renderComposer();if(!customJourney.length)document.querySelector('#chord-bank button').focus();document.getElementById('composer-status').textContent=customJourney.length?`${customJourney.length} of ${MAX_STEPS} steps. Ready to play.`:'Journey cleared. Choose a chord above.';
  }));
  document.getElementById('fifths-tempo').addEventListener('input',e=>{document.getElementById('tempo-value').value=e.target.value+' BPM';stop(false);status.textContent='Tempo changed. Press Play to hear the new speed.';});
  document.getElementById('fifths-volume').addEventListener('input',e=>AudioKit.setVolume(Number(e.target.value)/100));
  circle.addEventListener('keydown',e=>{
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
    const focused=e.target.closest('.wheel-cell');
    if(!focused)return;
    const keyIndex=Number(focused.parentNode.dataset.sector);
    activeMode=ringNodes[keyIndex].findIndex(cell=>cell?.button===focused);
    diagramDegree=activeMode;
    e.preventDefault();select(e.key==='Home'?0:e.key==='End'?11:keyIndex+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1),true);ringNodes[selected][activeMode].button.focus();
  });
  document.getElementById('previous-key').addEventListener('click',()=>select(selected-1,true));
  document.getElementById('next-key').addEventListener('click',()=>select(selected+1,true));
  document.getElementById('progression').addEventListener('change',()=>{stop();renderChords();});
  document.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>play(b.dataset.play)));
  document.getElementById('play-progression').addEventListener('click',()=>play('chords'));
  document.getElementById('stop-audio').addEventListener('click',()=>stop());
  // Three lesson steps share the space beside the wheel.
  const stageTabs=[...document.querySelectorAll('.stage-tabs [role=tab]')];
  function showStage(name,focus=false){
    stageTabs.forEach(tab=>{
      const on=tab.id==='tab-'+name;
      tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden=!on;
      if(on&&focus)tab.focus();
    });
  }
  stageTabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>showStage(tab.id.slice(4)));
    tab.addEventListener('keydown',e=>{
      const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:stageTabs.length-1}[e.key];
      if(next===undefined)return;
      e.preventDefault();showStage(stageTabs[(next+stageTabs.length)%stageTabs.length].id.slice(4),true);
    });
  });
  showStage('read');
  // On a phone the result of a prompt can be below the fold, so bring it into view.
  function reveal(selector){
    const el=document.querySelector(selector),box=el.getBoundingClientRect();
    if(box.top>=80&&box.bottom<=innerHeight-80)return;
    el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  document.getElementById('shuffle-key').addEventListener('click',()=>{select(selected+1+Math.floor(Math.random()*11),true);reveal('#key-detail');});
  document.getElementById('discover-neighbor').addEventListener('click',()=>{select(selected+1,true);showStage('read');reveal('#note-palette');});
  document.getElementById('discover-home').addEventListener('click',()=>{document.getElementById('progression').value='home';renderChords();showStage('hear');reveal('#chord-path');play('chords');});
  document.getElementById('discover-minor').addEventListener('click',()=>{activeMode=5;diagramDegree=5;select(selected);showStage('read');reveal('#note-palette');play('minor');});
  document.getElementById('transport-more').addEventListener('click',e=>{
    const open=e.currentTarget.getAttribute('aria-expanded')!=='true';
    e.currentTarget.setAttribute('aria-expanded',String(open));
    document.getElementById('transport-settings').classList.toggle('is-open',open);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',()=>stop(false));
  // Play along with the journey in the Fake Book (one bar per step).
  if(window.MusicSongBridge)window.MusicSongBridge.addButton(document.getElementById('clear-chords').parentNode,()=>customJourney.length?{title:`My chord journey in ${current()[0]}`,key:current()[0],tempo:Number(document.getElementById('fifths-tempo').value)||90,chords:customJourney.map(d=>chord(d).name),from:'Circle of Fifths'}:null);
  if(window.AudioKit&&window.AudioKit.onStop)window.AudioKit.onStop(()=>stop(false));
  function initColtraneCircle() {
    const map = document.getElementById('coltrane-map');
    const route = document.getElementById('coltrane-route');
    const backingToggle = document.getElementById('coltrane-backing');
    const swingToggle = document.getElementById('coltrane-swing');
    const loopToggle = document.getElementById('coltrane-loop');
    const voiceSelect = document.getElementById('coltrane-voice');
    const mathBadge = document.getElementById('coltrane-math');
    const hintEl = document.getElementById('coltrane-hint');
    const ribbonEl = document.getElementById('coltrane-notes');
    const rootReadout = document.getElementById('coltrane-root-readout');
    const chordReadout = document.getElementById('coltrane-chord-readout');
    const ringReadout = document.getElementById('coltrane-ring-readout');
    const chips = [...document.querySelectorAll('.coltrane-chip')];
    const C = window.ColtraneCircle;
    const nodes = [];
    // Sixty interleaved positions, six degrees apart. Each ring repeats five times.
    const point = i => polar(i * 6, i % 2 ? 206 : 251);
    const wrap = C.wrap;
    const points = indices => indices.map(i => point(i).join(',')).join(' ');
    let start = 0;
    let currentPhrase = null;
    let pillEls = [];

    for (const r of [206, 251]) svg('circle', {cx:300, cy:300, r, fill:'none', stroke:'#8a8270'}, map);
    for (let i = 0; i < 60; i += 2) {
      const [x, y] = point(i);
      svg('line', {x1:300, y1:300, x2:x, y2:y, stroke:'#e1daca'}, map);
    }
    const basePentagram = [0,24,48,12,36,0];
    svg('polyline', {points:points(basePentagram), fill:'none', stroke:'#d2c7b1', 'stroke-width':1.6}, map);

    const geometryLayer = svg('g', {class:'coltrane-geometry'}, map);
    const trace = svg('polyline', {fill:'none', stroke:'#a85731', 'stroke-width':3.6, 'stroke-linejoin':'round', 'stroke-linecap':'round'}, map);

    for (let i = 0; i < 60; i++) {
      const [x,y] = point(i);
      const anchor = i % 5 === 0;
      const name = C.LABELS[i % 12];
      const node = svg('g', {role:'button', tabindex:i === 0 ? 0 : -1,
        'aria-label':name + (i % 2 ? ', inner ring' : ', outer ring') + (anchor ? ', bold fourths anchor' : '')}, map);
      svg('circle', {cx:x,cy:y,r:anchor ? 20 : 16.5,fill:anchor ? '#ded5b8' : i % 2 ? '#e1eee9' : '#faf2dc',
        stroke:anchor ? '#4b4a3f' : '#b1aa99', 'stroke-width':anchor ? 2 : 1}, node);
      const txt = svg('text', {x,y, class:anchor ? 'coltrane-anchor-label' : 'coltrane-node-label'}, node);
      txt.textContent = name;
      nodes.push(node);
      node.addEventListener('click', () => {
        const meta = C.getPatternMeta(route.value);
        start = meta.snapBold ? wrap(5 * Math.round(i / 5)) : i;
        update();
        sound([[0, [60 + (i % 12)], 0.45, [node]]], name);
      });
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); node.dispatchEvent(new MouseEvent('click')); }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = nodes[wrap(i + (e.key === 'ArrowRight' ? 1 : -1))];
          node.setAttribute('tabindex', -1);
          next.setAttribute('tabindex', 0);
          next.focus();
        }
      });
    }

    for (let i = 0; i < 5; i++) {
      const [x,y] = polar(i * 72, 286);
      svg('rect', {x:x-11,y:y-11,width:22,height:22,rx:3,fill:'#f5efe1',stroke:'#978970'}, map);
      const boxText = svg('text', {x,y,class:'coltrane-box-label'}, map);
      boxText.textContent = i + 1;
    }

    const beacon = svg('circle', {id:'coltrane-beacon', cx:300, cy:49, r:23, style:'display:none'}, map);

    function applyHighlightNodes(chordRootNode, chordToneNodes) {
      nodes.forEach(n => n.classList.remove('is-chord-root', 'is-chord-tone'));
      if (Array.isArray(chordToneNodes)) {
        chordToneNodes.forEach(idx => nodes[wrap(idx)]?.classList.add('is-chord-tone'));
      }
      if (typeof chordRootNode === 'number') {
        nodes[wrap(chordRootNode)]?.classList.add('is-chord-root');
      }
    }

    function renderGeometry(geom) {
      geometryLayer.replaceChildren();
      if (!geom) return;
      (geom.highlightRings || []).forEach(ring => {
        svg('circle', {cx:300, cy:300, r:ring === 'inner' ? 206 : 251, class:'coltrane-ring-hi'}, geometryLayer);
      });
      (geom.polygons || []).forEach(poly => {
        if (poly.nodes && poly.nodes.length >= 2) {
          svg('polyline', {points:points(poly.nodes), class:poly.cls || 'coltrane-poly'}, geometryLayer);
        }
      });
      (geom.axes || []).forEach(([a, b]) => {
        const [x1, y1] = point(wrap(a));
        const [x2, y2] = point(wrap(b));
        svg('line', {x1, y1, x2, y2, class:'coltrane-axis'}, geometryLayer);
      });
    }

    function update() {
      currentPhrase = C.buildPattern(route.value, start, {
        swing: swingToggle.checked,
        backing: backingToggle.checked
      });
      start = currentPhrase.start;
      trace.setAttribute('points', points(currentPhrase.traceNodes));
      renderGeometry(currentPhrase.geometry);

      nodes.forEach((node, i) => {
        node.setAttribute('aria-pressed', String(i === start));
        node.setAttribute('tabindex', i === start ? 0 : -1);
      });
      applyHighlightNodes(currentPhrase.steps[0]?.chordRootNode, currentPhrase.geometry?.highlightNodes);

      mathBadge.textContent = currentPhrase.meta.mathBadge;
      hintEl.textContent = currentPhrase.meta.hint;
      rootReadout.textContent = C.labelOf(currentPhrase.rootPc);
      chordReadout.textContent = currentPhrase.steps[0]?.chordSymbol || C.labelOf(currentPhrase.rootPc);
      ringReadout.textContent = (start % 2 ? 'Inner ring' : 'Outer ring') + (start % 5 === 0 ? ' · bold anchor' : '');

      chips.forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.route === route.value)));

      ribbonEl.replaceChildren();
      pillEls = currentPhrase.ribbon.map(item => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'coltrane-step-pill';
        const strong = document.createElement('strong');
        strong.textContent = item.label;
        pill.append(strong);
        if (item.sub) {
          const small = document.createElement('small');
          small.textContent = item.sub;
          pill.append(small);
        }
        pill.addEventListener('click', () => {
          stop(false);
          applyHighlightNodes(item.chordRootNode, currentPhrase.geometry?.highlightNodes);
          chordReadout.textContent = item.label;
          const targetNode = nodes[wrap(item.chordRootNode ?? start)];
          sound([[0, item.midi || [60 + currentPhrase.rootPc], 0.75, [targetNode, pill]]], item.label);
        });
        ribbonEl.append(pill);
        return { pill, stepIndices: item.stepIndices || [] };
      });
    }

    async function playColtranePattern() {
      stop(false);
      const token = generation;
      const phrase = C.buildPattern(route.value, start, {
        swing: swingToggle.checked,
        backing: backingToggle.checked
      });
      currentPhrase = phrase;
      const voiceChoice = voiceSelect.value;
      const globalInst = document.getElementById('fifths-instrument').value;
      const leadInst = voiceChoice === 'match'
        ? globalInst
        : voiceChoice === 'auto'
          ? (phrase.meta.defaultVoice === 'auto' ? globalInst : phrase.meta.defaultVoice)
          : voiceChoice;

      try {
        context = AudioKit.context();
        if (!context) throw new Error('No audio');
        AudioKit.setVolume(Number(document.getElementById('fifths-volume').value) / 100);
        await AudioKit.resume();

        const requests = [{ instrument: leadInst, pitches: [...new Set(phrase.steps.map(s => s.midi))] }];
        if (phrase.compEvents.length) {
          requests.push({ instrument: 'piano', pitches: [...new Set(phrase.compEvents.flatMap(c => c.midi))] });
        }
        if (phrase.bassEvents.length) {
          requests.push({ instrument: 'contrabass', pitches: [...new Set(phrase.bassEvents.map(b => b.midi))] });
        }
        status.textContent = 'Loading ' + leadInst + ' ensemble…';
        await MusicSynth.prepare(context, requests);
        if (token !== generation) return;

        const drumKit = (phrase.drumEvents.length && window.DrumEngine) ? AudioKit.drums() : null;
        activeDrumKit = drumKit;

        const bpm = Number(document.getElementById('fifths-tempo').value) || 105;
        const beatSec = 60 / bpm;
        const loop = loopToggle.checked;
        const originTime = context.currentTime + 0.06;

        const queue = [
          ...phrase.steps.map((data, stepIndex) => ({ beat: data.beat, kind: 'step', stepIndex, data })),
          ...phrase.compEvents.map(data => ({ beat: data.beat, kind: 'comp', data })),
          ...phrase.bassEvents.map(data => ({ beat: data.beat, kind: 'bass', data })),
          ...phrase.drumEvents.map(data => ({ beat: data.beat, kind: 'drum', data }))
        ].sort((a, b) => a.beat - b.beat);

        let cycle = 0;
        let cursor = 0;

        function scheduleWindow() {
          if (token !== generation) {
            if (coltraneScheduler) { clearInterval(coltraneScheduler); coltraneScheduler = null; }
            return;
          }
          voices = voices.filter(v => !v.done);
          const horizon = context.currentTime + 0.24;
          while (true) {
            if (cursor >= queue.length) {
              if (!loopToggle.checked) break;
              cycle++;
              cursor = 0;
            }
            const ev = queue[cursor];
            const eventTime = originTime + (cycle * phrase.totalBeats + ev.beat) * beatSec;
            if (eventTime > horizon) break;

            if (ev.kind === 'step') {
              const s = ev.data;
              const v = AudioKit.note({
                instrument: leadInst,
                midi: s.midi,
                velocity: s.vel,
                at: eventTime,
                duration: s.dur * beatSec
              });
              if (v) voices.push(v);

              const delayMs = Math.max(0, (eventTime - context.currentTime) * 1000);
              const offMs = delayMs + Math.max(80, s.dur * beatSec * 920);
              const stepIdx = ev.stepIndex;

              timers.push(setTimeout(() => {
                if (token !== generation) return;
                nodes.forEach(n => n.classList.remove('is-playing'));
                const target = nodes[s.node];
                if (target) target.classList.add('is-playing');
                const [bx, by] = point(s.node);
                beacon.setAttribute('cx', bx);
                beacon.setAttribute('cy', by);
                beacon.style.display = '';
                applyHighlightNodes(s.chordRootNode, s.chordToneNodes);
                chordReadout.textContent = s.chordSymbol;
                pillEls.forEach(({ pill, stepIndices }) => {
                  pill.classList.toggle('is-active-step', stepIndices.includes(stepIdx));
                });
              }, delayMs));

              timers.push(setTimeout(() => {
                if (token !== generation) return;
                nodes[s.node]?.classList.remove('is-playing');
              }, offMs));
            } else if (ev.kind === 'comp') {
              ev.data.midi.forEach((m, idx) => {
                const v = AudioKit.note({
                  instrument: 'piano',
                  midi: m,
                  velocity: ev.data.vel,
                  at: eventTime + idx * 0.01,
                  duration: ev.data.dur * beatSec
                });
                if (v) voices.push(v);
              });
            } else if (ev.kind === 'bass') {
              const v = AudioKit.note({
                instrument: 'contrabass',
                midi: ev.data.midi,
                velocity: ev.data.vel,
                at: eventTime,
                duration: ev.data.dur * beatSec
              });
              if (v) voices.push(v);
            } else if (ev.kind === 'drum' && drumKit) {
              drumKit.hit(ev.data.drum, eventTime, ev.data.vel);
            }
            cursor++;
          }

          if (!loop && cursor >= queue.length) {
            if (coltraneScheduler) { clearInterval(coltraneScheduler); coltraneScheduler = null; }
            const finishMs = Math.max(50, (originTime + phrase.totalBeats * beatSec - context.currentTime) * 1000);
            timers.push(setTimeout(() => {
              if (token !== generation) return;
              beacon.style.display = 'none';
              pillEls.forEach(({ pill }) => pill.classList.remove('is-active-step'));
              applyHighlightNodes(phrase.steps[0]?.chordRootNode, phrase.geometry?.highlightNodes);
              chordReadout.textContent = phrase.steps[0]?.chordSymbol || C.labelOf(phrase.rootPc);
              status.textContent = 'Your turn. Tap a node to transpose, or try another pattern.';
            }, finishMs));
          }
        }

        status.textContent = 'Playing: ' + phrase.meta.name + ' (' + C.labelOf(phrase.rootPc) + ')';
        scheduleWindow();
        if (loop || cursor < queue.length) {
          coltraneScheduler = setInterval(scheduleWindow, 30);
        }
      } catch (error) {
        console.error('Coltrane circle audio:', error);
        stop(false);
        status.textContent = 'Audio is unavailable. Follow the glowing geometry and chord steps instead.';
      }
    }

    function selectRoute(routeId, autoSyncSwing = true) {
      stop(false);
      route.value = routeId;
      if (autoSyncSwing) {
        swingToggle.checked = Boolean(C.getPatternMeta(routeId).defaultSwing);
      }
      update();
    }

    route.addEventListener('change', () => selectRoute(route.value, true));
    chips.forEach(chip => chip.addEventListener('click', () => selectRoute(chip.dataset.route, true)));
    [backingToggle, swingToggle].forEach(el => el.addEventListener('change', () => {
      stop(false);
      update();
    }));
    document.getElementById('coltrane-play').addEventListener('click', () => playColtranePattern());
    selectRoute(route.value, true);
  }
  initColtraneCircle();
  useFlatSix=HarmonyMap.key==='G♭';
  selected=useFlatSix?6:keys.findIndex(k=>k[0]===HarmonyMap.key);
  activeMode=HarmonyMap.mode;
  diagramDegree=activeMode;
  if(activeMode && activeMode!==5)setModes(true);
  else select(selected);
})();
