(() => {
  const H=window.HarmonyMap;
  const $=id=>document.getElementById(id);
  const catalog=[
    ['','Major','1 3 5'],['m','Minor','1 ♭3 5'],['dim','Diminished','1 ♭3 ♭5'],['aug','Augmented','1 3 ♯5'],
    ['sus2','Suspended second','1 2 5'],['sus4','Suspended fourth','1 4 5'],
    ['6','Major sixth','1 3 5 6'],['m6','Minor sixth','1 ♭3 5 6'],
    ['maj7','Major seventh','1 3 5 7'],['7','Dominant seventh','1 3 5 ♭7'],['m7','Minor seventh','1 ♭3 5 ♭7'],
    ['m7♭5','Half diminished','1 ♭3 ♭5 ♭7'],['dim7','Diminished seventh','1 ♭3 ♭5 ♭♭7'],['mMaj7','Minor major seventh','1 ♭3 5 7'],
    ['add9','Added ninth','1 3 5 9'],['6/9','Six nine','1 3 5 6 9'],['maj9','Major ninth','1 3 5 7 9'],
    ['9','Dominant ninth','1 3 5 ♭7 9'],['m9','Minor ninth','1 ♭3 5 ♭7 9'],['7♭9','Dominant flat nine','1 3 5 ♭7 ♭9'],
    ['7♯9','Dominant sharp nine','1 3 5 ♭7 ♯9'],['11','Dominant eleventh','1 3 5 ♭7 9 11'],['m11','Minor eleventh','1 ♭3 5 ♭7 9 11'],
    ['maj9♯11','Major ninth sharp eleven','1 3 5 7 9 ♯11'],['13','Dominant thirteenth','1 3 5 ♭7 9 11 13'],
    ['maj13','Major thirteenth','1 3 5 7 9 11 13'],['m13','Minor thirteenth','1 ♭3 5 ♭7 9 11 13']
  ];
  const options=(id,items)=>$(id).replaceChildren(...items.map(([value,label])=>new Option(label,value)));
  options('key',H.keys.map(k=>[k,k]));
  options('mode',H.modes.map((m,i)=>[i,m]));
  options('quality',catalog.map(([s,label])=>[s,label+(s?' · '+s:'')]));
  $('key').value=H.key;
  $('mode').value=H.mode;
  let degree=0, audio, output, notes, scale, parent;
  const midi=n=>48+H.pc(n);
  function stop(){
    output?.disconnect();
    output=null;
  }
  async function play(events,label){
    stop();
    try {
      audio ||= new AudioContext();
      const bus=output=audio.createGain();
      bus.connect(audio.destination);
      await audio.resume();
      if(bus!==output)return;
      const start=audio.currentTime+.02;
      for(const [pitch,delay,length] of events){
        const osc=audio.createOscillator(),gain=audio.createGain(),t=start+delay;
        osc.frequency.value=440*2**((pitch-69)/12);
        osc.type='triangle';
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.084,t+.018);
        gain.gain.exponentialRampToValueAtTime(.0001,t+length);
        osc.connect(gain).connect(bus);
        osc.start(t);osc.stop(t+length);
      }
      $('status').textContent=label;
    } catch { $('status').textContent='Audio unavailable. Check browser sound settings.'; }
  }
  function render(reset=true,keepBass=false){
    stop();
    const key=$('key').value,mode=Number($('mode').value);
    parent=H.scale(key,0);
    scale=H.scale(key,mode);
    const root=scale[degree],index=(mode+degree)%7;
    if(reset)$('quality').value=H.sevenths[index];
    const [suffix,title,formula]=catalog[$('quality').selectedIndex];
    $('prompt').textContent=scale[0]+' '+H.modes[mode]+' · Pick a degree to stack every other note.';
    scale.forEach((note,i)=>{
      const button=$('degrees').children[i];
      button.innerHTML='<small>'+(i+1)+' · '+note+'</small>'+note+H.sevenths[(mode+i)%7];
      button.setAttribute('aria-pressed',String(i===degree));
    });
    notes=formula.split(' ').map(token=>{
      const d=parseInt(token.replace(/[♭♯]/g,''),10);
      const distance=[0,2,4,5,7,9,11][(d-1)%7]+(d>7?12:0)+(token.startsWith('♭♭')?-2:token.startsWith('♭')?-1:token.startsWith('♯')?1:0);
      return {token,d,name:H.spell(root,d,distance),pitch:midi(root)+distance};
    });
    const bass=keepBass?$('bass').selectedIndex:0;
    options('bass',notes.map((n,i)=>[i,i?n.name+' in bass':'Root position']));
    $('bass').selectedIndex=bass;
    // Rotate a close-position stack, lifting each displaced voice above the top.
    for(let i=0;i<bass;i++){
      const low=notes.shift();
      while(low.pitch<=notes.at(-1).pitch)low.pitch+=12;
      notes.push(low);
    }
    while(notes[0].pitch>=60)notes.forEach(n=>n.pitch-=12);
    $('symbol').textContent=root+suffix+(bass?'/'+notes[0].name:'');
    const outside=notes.filter(n=>!scale.includes(n.name)).map(n=>n.name);
    $('description').textContent=title+' · '+(outside.length?'Outside the scale — '+outside.join(', '):'All tones in the scale');
    $('tones').replaceChildren(...notes.map(n=>{
      const button=document.createElement('button');
      button.innerHTML='<small>'+n.token+'</small>'+n.name;
      if(n.d>7)button.className='extension';
      button.onclick=()=>play([[n.pitch,0,1.6]],n.name+' · '+n.token);
      return button;
    }));
    $('status').textContent='Tap a note to hear it. Numbers count from '+root+' against its major scale.';
    $('circle').href='circle-of-fifths.html'+H.query(key,mode)+'#fifths-circle';
    $('scales').href='scales-and-modes.html'+H.query(key,mode)+'#scale-library';
    if(window.HarmonyDeck){
      window.HarmonyDeck.update({key,mode,degree,root,suffix,bass,notes,symbol:$('symbol').textContent});
    }
  }
  for(let i=0;i<7;i++){
    const button=document.createElement('button');
    button.onclick=()=>{degree=i;render();};
    $('degrees').append(button);
  }
  $('key').onchange=()=>render(false,true);
  $('mode').onchange=()=>{degree=0;render();};
  $('quality').onchange=()=>render(false);
  $('bass').onchange=()=>render(false,true);
  const block=delay=>notes.map(n=>[n.pitch,delay,2.6]);
  $('block').onclick=()=>play(block(0),$('symbol').textContent);
  $('roll').onclick=()=>play(notes.map((n,i)=>[n.pitch,i*.32,1.7]),notes.map(n=>n.name).join(' → '));
  $('compare').onclick=()=>{
    const line=scale.map((n,i)=>[midi(scale[0])+(H.pc(n)-H.pc(scale[0])+12)%12,i*.29,.56]);
    play([...line,[midi(scale[0])+12,2.03,.6],...block(2.6)],scale.join(' ')+' → '+$('symbol').textContent);
  };
  $('cadence').onclick=()=>{
    const shapes=[[2,5,9,12],[ -5,5,7,11],[0,4,7,11]];
    play(shapes.flatMap((shape,i)=>shape.map(n=>[midi(parent[0])+n,i*1.35,2.1])),
      parent[0]+' major · '+parent[1]+'m7 → '+parent[4]+'7 → '+parent[0]+'maj7');
  };
  $('stop').onclick=()=>{stop();$('status').textContent='Stopped';};
  document.querySelectorAll('[data-example]').forEach(button=>button.onclick=()=>{
    $('key').value='C';$('mode').value='0';degree=0;
    $('quality').value=button.dataset.example;render(false);
    $('block').focus();$('block').click();
  });
  $('to-loop').onclick=()=>{
    const loop=$('cp-loop-key');
    loop.value=$('key').value.replace('♯','#').replace('♭','b');
    loop.dispatchEvent(new Event('change'));
    location.hash='playground';
    loop.focus({preventScroll:true});
  };
  document.querySelector('.cp-shell').addEventListener('click',stop);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  window.addEventListener('pagehide',stop);
  render();
})();
