(() => {
  const moduleURL = new URL('choir-processor.js', document.currentScript.src);
  const lesson = '/lessons/technical-elements/audio-engineering/live-choir.html';
  const studio = document.querySelector('#trackStudio');
  const panel = studio ? document.createElement('dialog') : document.querySelector('#choir');
  let preview=null;
  if (studio) {
    document.body.append(panel);
    window.MusicLabChoir.edit=(p,state,change,commit)=>{
      for (const k in knobs) knobs[k].value=p[k];
      hard.checked=state.hard;
      preserve.checked=state.preserve;
      strips.forEach(({controls},i)=>controls.forEach((k,j)=>k.value=p[['level','pan','cents'][j]+i]));
      update(state.notes);
      preview=change;
      panel.onclose=()=>{preview=null;stop();commit();};
      panel.showModal();
    };
  }
  panel.classList.add('live-choir');
  panel.setAttribute('aria-label','Live Choir');
  const knob=(key,title,min,max,value,hint)=>`<label class="lc-knob" title="${hint}">${title} <output></output>
    <input data-knob="${key}" aria-label="${title}" type="range" min="${min}" max="${max}" value="${value}"><i></i></label>`;
  panel.innerHTML = `
    <div class="lc-row"><strong>Live Choir</strong>
      <small role="status">Ready · Start low, with headphones · Audio stays on this device.</small>
      <a href="${studio ? lesson : '/music-lab.html'}" target="_blank" rel="noopener">${studio ? 'Engineering lesson' : 'Music Lab ↗'}</a>
      ${studio ? '<button id="lc-close">Close</button>' : ''}
    </div>
    ${studio ? '<p>Changes affect this insert and save on close. Custom voices play in the web studio. The sources below audition separately.</p>' : ''}
    <div class="lc-row">
      <button id="lc-demo">Demo vowel</button><button id="lc-mic">Microphone</button>
      <button id="lc-open">Loop audio</button><input type="file" aria-label="Loop audio file" accept="audio/*" hidden>
      <button id="lc-stop">Stop</button>
      <button id="lc-midi">Connect MIDI</button>
      <button id="lc-rec" disabled>Record take</button><a hidden id="lc-save" download="Live Choir.wav">Save WAV</a>
      ${studio ? '<button hidden id="lc-add">Add to tracks</button>' : ''}
    </div>
    <div class="lc-display">
      <div>INPUT <b id="lc-in">—</b></div>
      <svg viewBox="0 0 600 110" aria-hidden="true"><path id="lc-ray"/><g id="lc-beams"></g><path class="lc-prism" d="M300 22 338 88H262Z"/></svg>
      <div>TARGETS <b id="lc-out"></b></div>
    </div>
    <div class="lc-row lc-knobs">
      ${knob('mix','Harmony',0,100,85,'Balance of your own voice and the choir')}
      ${knob('glide','Glide',1,400,20,'How slowly each voice slides to its next note')}
      ${knob('throat','Throat',70,140,100,'Singer size: longer sounds larger, shorter sounds smaller')}
      ${knob('human','Humanize',0,100,0,'Late entries and drifting pitch, like separate people')}
      ${knob('breath','Breath',0,100,100,'Consonants and air that pass around the pitch shifter')}
      ${knob('width','Width',0,100,65,'How far apart the voices stand')}
      <div class="lc-switches">
        <label><input type="checkbox" id="lc-hard"> Hard-tune lead</label>
        <label><input type="checkbox" id="lc-formants"> Preserve formants</label>
      </div>
    </div>
    <div class="lc-row"><span>Character</span><div class="lc-set" id="lc-characters"></div></div>
    <div class="lc-row"><span>Chord</span><div class="lc-set" id="lc-presets"></div></div>
    <div class="lc-keys"></div>
    <details><summary>Voice mixer · low to high</summary>
      <div id="lc-strips"></div><button id="lc-reset">Reset mixer</button>
    </details>`;
  const find = s => panel.querySelector(s);
  const status = find('[role=status]'), file = find('input[type=file]');
  const knobs = Object.fromEntries([...panel.querySelectorAll('[data-knob]')].map(k=>[k.dataset.knob,k]));
  const {mix,glide,width,throat,human,breath} = knobs;
  const record = find('#lc-rec'), save = find('#lc-save');
  let ctx, node, source, stream, midi, take, recording=false, version=0;
  let notes=[60,64,67];
  const name = n => 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[n%12]+(Math.floor(n/12)-1);
  const hard=find('#lc-hard'), preserve=find('#lc-formants');
  const strips=Array.from({length:6},(_,i)=>{
    const row=document.createElement('div');
    row.className='lc-strip';
    row.innerHTML='<b></b>';
    find('#lc-strips').append(row);
    const controls=[['Level',0,100,100],['Pan',-100,100,0],['Cents',-50,50,0]].map(([label,min,max,value])=>{
      const cell=document.createElement('label');
      cell.innerHTML=`${label} <output></output><input aria-label="Voice ${i+1} ${label}" type="range" min="${min}" max="${max}" value="${value}">`;
      row.append(cell);
      const input=cell.querySelector('input');
      input.oninput=()=>update();
      return input;
    });
    return {row,controls};
  });
  // Where a pitch sits in the display, G2 at the bottom to F5 at the top.
  const height = n => Math.round(102-94*Math.max(0,Math.min(1,(n-43)/34)));
  function hear(hz) {
    const n=69+12*Math.log2(hz/440);
    find('#lc-in').textContent=hz ? name(Math.round(n))+' · '+Math.round(hz)+' Hz' : node ? 'Listening…' : '—';
    find('#lc-ray').setAttribute('d',`M0 ${hz ? height(n) : 55} 282 55`);
    find('#lc-ray').classList.toggle('on',!!hz);
  }
  function update(next=notes) {
    notes=[...new Set(next)].slice(-6);
    find('#lc-out').textContent=notes.map(name).join(' · ') || (hard.checked ? 'Tuned lead' : 'Dry voice');
    for (const key of panel.querySelectorAll('[data-note]')) key.setAttribute('aria-pressed',notes.includes(+key.dataset.note));
    for (const k of Object.values(knobs)) {
      k.previousElementSibling.value=k.value+(k===glide ? ' ms' : '%');
      k.parentNode.style.setProperty('--turn',(k.value-k.min)/(k.max-k.min));
    }
    const sorted=[...notes].sort((a,b)=>a-b);
    const settings=strips.map(({row,controls},i)=>{
      row.hidden=i>=sorted.length;
      if (row.hidden) return null;
      row.firstChild.textContent=name(sorted[i]);
      const [level,offset,cents]=controls.map(k=>Number(k.value));
      const spread=sorted.length>1 ? (2*i/(sorted.length-1)-1)*width.value : 0;
      const pan=Math.round(Math.max(-100,Math.min(100,offset+spread)));
      controls[0].previousElementSibling.value=level+'%';
      controls[1].previousElementSibling.value=pan===0?'C':Math.abs(pan)+(pan<0?'L':'R');
      controls[2].previousElementSibling.value=cents;
      return {level:level/100,pan:pan/100,cents};
    });
    // One ray in, one out per voice: height is pitch, strength is level. Close notes are nudged apart to stay readable.
    const ends=sorted.map(height), n=ends.length;
    for (let i=1;i<n;i++) ends[i]=Math.min(ends[i],ends[i-1]-15);
    for (let i=n-1,top=10;i>=0;i--,top+=15) ends[i]=Math.max(ends[i],top);
    find('#lc-beams').innerHTML=sorted.map((note,i)=>`<path class="lc-beam" d="M318 55 552 ${ends[i]}" stroke="hsl(${i*52+5} 90% 66%)" opacity="${.15+.85*settings[i].level*mix.value/100}"/><text x="560" y="${ends[i]+4}">${name(note)}</text>`).join('');
    if (preview) {
      const params={mode:0,...Object.fromEntries(Object.entries(knobs).map(([k,input])=>[k,+input.value])),hard:+hard.checked,preserve:+preserve.checked};
      strips.forEach(({controls},i)=>{
        params['note'+i]=sorted[i]??-1;
        controls.forEach((k,j)=>params[['level','pan','cents'][j]+i]=+k.value);
      });
      preview(params);
    }
    node?.port.postMessage({notes:sorted,mix:mix.value/100,glide:glide.value/1000,
      throat:throat.value/100,human:human.value/100,breath:breath.value/100,
      strips:settings.filter(Boolean),hard:hard.checked,preserve:preserve.checked});
  }
  function button(container,label,fn) {
    const b=document.createElement('button');
    b.textContent=label;
    b.onclick=fn;
    find(container).append(b);
    return b;
  }
  for (const [label,chord] of Object.entries({'C major':[60,64,67],'C minor':[60,63,67],'Cmaj7':[60,64,67,71],'Open fifth':[57,64],'Clear':[]})) {
    button('#lc-presets',label,()=>update(chord));
  }
  for (let n=48;n<=72;n++) {
    const key=button('.lc-keys',name(n),()=>update(notes.includes(n)?notes.filter(x=>x!==n):[...notes,n]));
    key.dataset.note=n;
    if (name(n).includes('♯')) key.className='sharp';
  }
  // Sound only: a character keeps the chord you are holding.
  for (const [label,[m,g,t,h,b,w,tune,keep]] of Object.entries({
    'Natural choir':[85,60,100,70,100,70,false,true],
    'Crystal':[100,1,100,0,40,80,true,false],
    'Giants':[90,80,135,50,60,60,false,true],
    'Small voices':[90,20,75,30,60,80,false,true]
  })) button('#lc-characters',label,()=>{
    Object.entries({mix:m,glide:g,throat:t,human:h,breath:b,width:w}).forEach(([k,v])=>knobs[k].value=v);
    hard.checked=tune;
    preserve.checked=keep;
    update();
  });
  for (const input of Object.values(knobs)) {
    input.oninput=()=>{
      if (input===throat && +throat.value!==100) preserve.checked=true;
      update();
    };
    const dial=input.nextElementSibling, turn=v=>{input.value=v;input.oninput();};
    // Drag up or right to turn. The range input underneath keeps the keyboard and screen readers.
    dial.onpointerdown=e=>{
      e.preventDefault();
      input.focus();
      dial.setPointerCapture(e.pointerId);
      const from=+input.value, start=e.clientX-e.clientY;
      dial.onpointermove=m=>turn(from+(m.clientX-m.clientY-start)*(input.max-input.min)/180);
    };
    dial.onpointerup=dial.onpointercancel=()=>{dial.onpointermove=null;};
    dial.ondblclick=()=>turn(input.defaultValue);
  }
  hard.onchange=()=>update();
  preserve.onchange=()=>{
    if (!preserve.checked) throat.value=100;
    update();
  };
  find('#lc-reset').onclick=()=>{
    for (const {controls} of strips) for (const input of controls) input.value=input.defaultValue;
    width.value=width.defaultValue;
    update();
  };
  update();
  hear(0);

  function stop(keepMidi=false) {
    version++;
    if (recording) record.click();
    stream?.getTracks().forEach(t=>t.stop());
    source?.stop?.();
    source?.disconnect();
    stream=source=null;
    // Let the render thread flush a pending take before closing its context.
    if (node?.saving) {
      const previous=ctx;
      setTimeout(()=>{ if(previous.state!=='closed') previous.close(); },2000);
    } else {
      node?.disconnect();
      ctx?.close();
    }
    node=null;
    ctx=null;
    record.disabled=true;
    hear(0);
    status.textContent='Stopped';
    if (midi && keepMidi!==true) {
      midi.inputs.forEach(input=>input.onmidimessage=null);
      midi.onstatechange=null;
      midi=null;
      update([]);
      find('#lc-midi').textContent='Connect MIDI';
    }
  }

  async function start(kind,clip) {
    stop(true);
    const id=version;
    try {
      const c=ctx=new AudioContext({latencyHint:'interactive'});
      await c.resume();
      await c.audioWorklet.addModule(moduleURL);
      if (id!==version) return;
      if (kind==='Microphone') {
        const mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,autoGainControl:false,noiseSuppression:false}});
        if (id!==version) return mic.getTracks().forEach(t=>t.stop());
        stream=mic;
        source=c.createMediaStreamSource(mic);
      } else if (clip) {
        const buffer=await c.decodeAudioData(await clip.arrayBuffer());
        if (id!==version) return;
        source=c.createBufferSource();
        source.buffer=buffer;
        source.loop=true;
      } else {
        source=c.createOscillator();
        source.frequency.value=220;
        source.setPeriodicWave(c.createPeriodicWave(new Float32Array(11),new Float32Array([0,.24,.18,.33,.19,.05,.11,.07,.02,.01,.02]),{disableNormalization:true}));
      }
      node=new AudioWorkletNode(c,'live-choir',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[2]});
      const processor=node;
      node.port.onmessage=({data})=>{
        if (data.take) {
          processor.saving=false;
          if (id!==version) c.close();
          else record.disabled=false;
          return finish(data.take,c.sampleRate,id===version);
        }
        if (id!==version) return;
        hear(data.hz);
      };
      update();
      const monitor=c.createGain();
      monitor.gain.value=.32;
      source.connect(node).connect(monitor).connect(c.destination);
      source.start?.();
      record.disabled=false;
      const delay=Math.round(((c.baseLatency||0)+(c.outputLatency||0))*1000);
      status.textContent=kind+' · Playing'+(delay ? ` · about ${delay} ms of output buffering` : '');
    } catch(e) {
      if (id!==version) return;
      stop();
      status.textContent='Could not start '+kind+'. Check browser permissions and audio support. '+e.message;
    }
  }
  find('#lc-demo').onclick=()=>start('Demo vowel');
  find('#lc-mic').onclick=()=>start('Microphone');
  find('#lc-open').onclick=()=>file.click();
  file.onchange=()=>{if(file.files[0]) start('Audio loop',file.files[0]); file.value='';};
  find('#lc-stop').onclick=stop;
  if (studio) find('#lc-close').onclick=()=>panel.close();
  window.addEventListener('pagehide',stop);

  find('#lc-midi').onclick=async()=>{
    if (midi) {
      midi.inputs.forEach(input=>input.onmidimessage=null);
      midi.onstatechange=null;
      midi=null;
      update([]);
      find('#lc-midi').textContent='Connect MIDI';
      return;
    }
    try {
      const access=await navigator.requestMIDIAccess();
      if (studio && !panel.open) return;
      midi=access;
      const bind=()=>{
        update([]);
        midi.inputs.forEach(input=>input.onmidimessage=({data:[cmd,n,v]})=>{
          if ((cmd>>4)===9 && v) update([...notes,n]);
          else if ([8,9].includes(cmd>>4)) update(notes.filter(x=>x!==n));
          else if ((cmd>>4)===11 && [120,123].includes(n)) update([]);
        });
        status.textContent=midi.inputs.size ? 'Hold MIDI keys to sing a chord.' : 'Waiting for a MIDI keyboard…';
      };
      midi.onstatechange=bind;
      bind();
      find('#lc-midi').textContent='Disconnect MIDI';
    } catch {status.textContent='MIDI unavailable. Use the on-screen keys or allow MIDI in a supported browser.';}
  };
  record.onclick=()=>{
    recording=!recording;
    node.saving=!recording;
    record.disabled=!recording;
    if (studio) find('#lc-add').hidden=true;
    node.port.postMessage({record:recording,finish:!recording});
    record.textContent=recording?'Finish take':'Record take';
    status.textContent=recording?'Recording · 60 second limit':'Preparing WAV…';
  };
  function finish(blocks,rate,current) {
    if (!current && recording) return;
    recording=false;
    record.textContent='Record take';
    if (!blocks.length) return;
    const channels=blocks[0].map((block,ch)=>{
      const samples=new Float32Array(blocks.length*block.length);
      blocks.forEach((pair,i)=>samples.set(pair[ch],i*block.length));
      return samples;
    });
    take=new File([DawIO.encodeWav(channels,rate,16)],'Live Choir.wav',{type:'audio/wav'});
    if (save.href) URL.revokeObjectURL(save.href);
    save.href=URL.createObjectURL(take);
    save.hidden=false;
    if (studio) find('#lc-add').hidden=false;
    status.textContent='Take ready · '+(channels[0].length/rate).toFixed(1)+' s';
  }
  if (studio) find('#lc-add').onclick=()=>{
    const transfer=new DataTransfer();
    transfer.items.add(take);
    const importer=studio.querySelector('[data-ref=file]');
    importer.files=transfer.files;
    importer.dispatchEvent(new Event('change'));
    panel.close();
  };
})();
