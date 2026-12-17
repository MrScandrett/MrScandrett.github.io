// Times are seconds on the audio clock. A note-on can satisfy only one target.
export function attempt(notes, timed, beat) {
  let index=0, hits=0, errors=0;
  const misses=new Map();
  function miss(i) {
    errors++;
    const bar=notes[i].bar;
    misses.set(bar,(misses.get(bar)||0)+1);
  }
  function expire(time) {
    while(timed && index<notes.length && time>notes[index].time+windowAt(index)) miss(index++);
  }
  function windowAt(i) {
    const gap=notes[i+1] ? notes[i+1].time-notes[i].time : beat;
    return Math.min(.22,beat*.36,gap*.48);
  }
  return {
    expire,
    get index(){return index;},
    press(midi,time) {
      expire(time);
      if(index>=notes.length) return 'done';
      if(timed && time<notes[index].time-windowAt(index)) { miss(index); return 'early'; }
      if(midi!==notes[index].midi) { miss(index); return 'pitch'; }
      hits++; index++; return 'hit';
    },
    result() {
      return {hits,errors,accuracy:Math.round(100*hits/Math.max(notes.length,hits+errors)),
        worst:[...misses].sort((a,b)=>b[1]-a[1])[0]?.[0]};
    }
  };
}

export function installPhrase(root, host) {
  const panel=root.querySelector('[data-phrase]');
  const get=id=>panel.querySelector('[data-phrase-'+id+']');
  const mode=get('mode'), status=get('status'), keys=get('keys');
  const name=m=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][m%12]+(Math.floor(m/12)-1);
  let run, frame, access, previous='', streak=0, memory=0, review, misses=new Map();
  function clear() {
    if(!run) return;
    cancelAnimationFrame(frame);
    run.out.disconnect();
    run=null;
    root.classList.remove('phrase-blind','phrase-fade');
    host.mark(null);
    keys.replaceChildren();
    get('stop').hidden=true;
    get('start').textContent='Start';
    get('reveal').hidden=true;
  }
  function cancel() {
    if(run) { clear(); status.textContent='Stopped. Start again when ready.'; }
  }
  function reset() {
    cancel(); previous=''; review=null; get('review').hidden=true;
    status.textContent='Select a starting bar or loop, then press Start.';
  }
  function finish() {
    const {grade,notes,kind,range,helped}=run;
    clear();
    if(kind==='listen') { status.textContent='Now sing it back, or choose Echo.'; return; }
    if(kind==='follow') grade.expire(Infinity);
    const {hits,errors,worst,accuracy}=grade.result();
    const clean=!errors && !helped;
    streak=clean ? streak+1 : 0;
    let msg=accuracy+'% · '+hits+'/'+notes.length+' notes · '+errors+' errors. ';
    if(kind==='memory') {
      memory=clean ? Math.min(2,memory+1) : Math.max(0,memory-1);
      msg+=helped?'Score revealed. ':clean && memory===2?'Try it from memory. ':'';
    }
    if(worst!=null) {
      misses.set(worst,(misses.get(worst)||0)+1);
      msg+='Review bar '+worst+'. ';
      if(misses.get(worst)>=2 && range.from!==range.to) {
        review=worst; get('review').hidden=false; get('review').textContent='Repeat bar '+worst;
        msg+='Next start isolates this bar.';
      }
    } else if(clean) {
      if(kind==='follow' && get('raise').checked && streak===3) {
        msg+='Next tempo '+host.raise()+' BPM.'; streak=0;
      } else msg+='Clean passes · '+streak;
    }
    status.textContent=msg;
  }
  function target() {
    const {notes,grade,kind,range,blind}=run;
    const n=notes[grade.index];
    if(!n) return finish();
    if(!blind) host.mark(n);
    status.textContent='Bars '+range.from+'–'+range.to+' · '+(grade.index+1)+'/'+notes.length+
      (kind==='memory'||blind?' · Play from memory':' · Play '+name(n.midi));
  }
  function press(midi) {
    if(!run || !run.ready) return;
    const r=run;
    host.tone(r.out,r.ctx.currentTime,.28,midi);
    const result=r.grade.press(midi,r.ctx.currentTime-r.zero);
    if(result==='hit' && r.kind!=='follow') {
      if(r.grade.index===r.notes.length) {
        r.ready=false;
        setTimeout(()=>{ if(run===r) finish(); },280);
      } else target();
    }
    else if(result==='pitch') status.textContent='Heard '+name(midi)+'. '+(r.kind==='memory'||r.blind?'Try again.':'Aim for '+name(r.notes[r.grade.index].midi)+'.');
    else if(result==='early') status.textContent='A little early. Listen for the beat.';
  }
  function tick() {
    const r=run;
    if(!r) return;
    const now=r.ctx.currentTime-r.zero;
    while(r.queue.length && r.queue[0].time<=now+.1) {
      const e=r.queue.shift(), at=Math.max(r.ctx.currentTime,r.zero+e.time);
      if(e.click) host.click(r.out,at,e.accent);
      else host.tone(r.out,at,e.dur,e.midi);
    }
    if(now<0) {
      const count=Math.ceil(-now/r.beat);
      if(r.count!==count) { r.count=count; status.textContent='Count in · '+count; }
    } else {
      if(r.kind==='follow') { r.ready=true; r.grade.expire(now); }
      while(r.cursor<r.notes.length && r.notes[r.cursor].time<=now) {
        const n=r.notes[r.cursor++];
        host.mark(n);
        status.textContent=(r.ready?'Play':'Listen')+' · Bar '+n.bar+' · '+r.cursor+'/'+r.notes.length;
      }
      if(now>=Math.max(r.length,r.notes.at(-1).time+.23)) {
        if(r.kind==='listen'||r.kind==='follow') return finish();
        r.ready=true;
        if(r.kind==='echo') { r.blind=true; root.classList.add('phrase-blind'); get('reveal').hidden=false; }
        return target();
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function start() {
    clear();
    host.stop();
    const phrase=host.phrase(review);
    if(!phrase) { status.textContent='Choose a lead sheet with melody notes in these bars.'; return; }
    const {notes,range,beat,length,id}=phrase, kind=mode.value;
    const signature=JSON.stringify([id,range,kind,beat,notes.map(n=>[n.midi,n.time])]);
    if(signature!==previous) { previous=signature; streak=memory=0; misses.clear(); }
    const ctx=host.audio();
    if(!ctx) { status.textContent='Audio unavailable. Try another browser.'; return; }
    const out=ctx.createGain(); host.connect(out);
    const timed=kind==='follow', queue=timed?[]:notes.slice();
    const blind=kind==='memory' && memory===2;
    if(timed) for(let i=-4;i*beat<length-.001;i++) queue.push({time:i*beat,click:true,accent:i===0?2:1});
    run={...phrase,ctx,out,kind,queue,blind,cursor:0,zero:ctx.currentTime+.08+(timed?4*beat:0),
      grade:attempt(notes,timed,beat),ready:kind==='wait'||kind==='memory'};
    get('stop').hidden=false; get('start').textContent='Restart';
    get('reveal').hidden=kind!=='memory';
    root.classList.toggle('phrase-blind',blind);
    root.classList.toggle('phrase-fade',kind==='memory' && memory===1);
    if(kind!=='listen') {
      const pitches=new Set(notes.map(n=>n.midi));
      const low=Math.min(...pitches), high=Math.max(...pitches);
      for(let m=Math.max(0,low-1);m<=Math.min(127,high+1);m++) {
        if(high-low>18 && !pitches.has(m)) continue;
        const b=document.createElement('button'); b.type='button'; b.textContent=name(m);
        b.dataset.pitch=m; b.classList.toggle('black',b.textContent.includes('♯')); keys.append(b);
      }
    }
    if(run.ready) target(); else tick();
  }
  keys.onclick=e=>{if(e.target.dataset.pitch) press(Number(e.target.dataset.pitch));};
  get('start').onclick=start;
  get('review').onclick=start;
  get('stop').onclick=cancel;
  get('reveal').onclick=()=>{
    if(!run || !run.ready) return;
    run.helped=true; run.blind=false; root.classList.remove('phrase-blind','phrase-fade');
    get('reveal').hidden=true; target();
  };
  mode.onchange=reset;
  get('full').onclick=reset;
  panel.addEventListener('toggle',()=>{if(!panel.open) cancel();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) cancel();});
  root.addEventListener('click',e=>{if(e.target.closest('[data-desk]')) cancel();});
  get('midi').onclick=async()=>{
    const label=get('device');
    if(!navigator.requestMIDIAccess) { label.textContent='MIDI unavailable. Use the note buttons.'; return; }
    try {
      access=await navigator.requestMIDIAccess();
      function connect() {
        const ports=[...access.inputs.values()].filter(p=>p.state!=='disconnected');
        label.textContent=ports.length?ports.map(p=>p.name).join(', '):'Plug in a MIDI keyboard.';
        for(const port of ports) port.onmidimessage=({data})=>{
          if((data[0]&240)===144 && data[2]>0) press(data[1]);
        };
      }
      access.onstatechange=connect; connect();
    } catch { label.textContent='MIDI permission unavailable. Use the note buttons.'; }
  };
  return {cancel,reset};
}
