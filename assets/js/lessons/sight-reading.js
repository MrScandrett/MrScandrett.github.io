(() => {
  const N = window.MusicNotation, prefs = PracticeSettings.read();
  const panel = document.createElement('dialog');
  panel.id = 'sr-panel';
  panel.setAttribute('aria-label','Sight-reading');
  panel.innerHTML = `
    <div class="sr-row"><strong>Sight-reading</strong><button id="sr-close">Close</button></div>
    <div class="sr-row">
      <select id="sr-clef" aria-label="Clef"><option value="treble">Treble</option><option value="bass">Bass</option></select>
      <select id="sr-key" aria-label="Major key"></select>
      <select id="sr-level" aria-label="Difficulty"><option>Five notes</option><option>Octave</option><option>Mixed rhythm</option></select>
      <label><input id="sr-bpm" type="number" min="40" max="180"> BPM</label>
      <button id="sr-new">New phrase</button>
    </div>
    <svg viewBox="0 0 620 164" role="img" aria-label="Two bars in four-four time"></svg>
    <div class="sr-row"><button id="sr-play">Hear phrase</button><button id="sr-again">Retry</button>
      <button id="sr-mic">Microphone</button><button id="sr-midi">MIDI</button></div>
    <output id="sr-result" aria-live="polite"></output>
    <div class="sr-row" id="sr-keys"></div>
    <small>Play one concert pitch at a time or tap a note above. Follow the gold marker. Only pitch is scored. Microphone audio stays on this device.</small>
    <div class="sr-row"><a id="sr-send" href="fake-book.html#handoff=1" target="_blank" rel="noopener">Play with band in Fake Book ↗</a></div>`;
  document.body.append(panel);
  const el = name => document.getElementById('sr-'+name);
  const names = ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const fifths = [0,-5,2,-3,4,-1,6,1,-4,3,-2,5];
  names.forEach((name,i) => el('key').add(new Option(name.replace('b','♭').replace('#','♯')+' major', i)));
  el('key').value = prefs.tonic || 0;
  el('bpm').value = prefs.tempo || 80;
  el('clef').value = prefs.clef === 'bass' ? 'bass' : 'treble';
  el('level').selectedIndex = prefs.level || 0;
  let notes, index, errors, scale, audio, stream, frame, access, generation = 0;
  const voices = new Set();
  const msg = text => el('result').textContent = text;
  const bpm = () => Math.max(40,Math.min(180,Math.round(+el('bpm').value || 80)));
  const label = n => n.replace('b','♭').replace('#','♯');
  function draw() {
    const clef = el('clef').value, c = N.clefs[clef], sig = fifths[+el('key').value];
    const y = step => 106 - step * 6;
    let svg = '';
    for(let i=0;i<5;i++) svg += '<path stroke="#887e71" d="M8 '+y(i*2)+'H612"/>';
    svg += N.clef(clef,14,106,6);
    for(let i=0;i<Math.abs(sig);i++) svg += N.accidental(Math.sign(sig),52+i*12,y((sig>0?c.sharp:c.flat)[i]),12);
    const start = 82 + Math.abs(sig)*12, beat = (604-start)/8;
    svg += `<text x="${start-19}" y="81" font-size="26" font-weight="bold" fill="#34271d">4<tspan x="${start-19}" dy="24">4</tspan></text>
      <path d="M${start+4*beat} 58v48 M606 58v48 M611 58v48" stroke="#34271d" stroke-width="2"/>`;
    notes.forEach(({pitch,at,len,name},i) => {
      const step = pitch.diatonic-c.bottom, x = start+(at+.4)*beat;
      if(i===index) svg += `<rect x="${x-14}" y="19" width="28" height="120" rx="9" fill="#efbf4666"/>`;
      svg += '<g style="color:'+(i<index?'#14755d':'#271f19')+'">';
      for(const line of N.ledgerSteps(step)) svg += `<path stroke="currentColor" d="M${x-12} ${y(line)}h24"/>`;
      svg += N.note(x,y(step),12,len,false,step<4)+'</g>';
      if(i<index) svg += `<text x="${x}" y="155" text-anchor="middle" fill="#165247" font-size="16">${label(name)}</text>`;
    });
    panel.querySelector('svg').innerHTML = svg;
  }
  function silence() {
    voices.forEach(v=>v.stop());
    voices.clear();
  }
  function retry() {
    silence();
    index = errors = 0;
    msg('Read from left to right. Count four beats per bar.');
    draw();
  }
  function generate() {
    const key = +el('key').value, level = el('level').selectedIndex;
    const bass = el('clef').value === 'bass';
    const octave = (bass ? 3 : 4) - (key >= (bass ? 5 : 8) ? 1 : 0);
    scale = N.spellPattern(names[key]+octave,[0,2,4,5,7,9,11,12],[0,1,2,3,4,5,6,7]).slice(0,level ? 8 : 5);
    notes = [];
    let degree = Math.floor(Math.random()*scale.length);
    for(let at=0;at<8;) {
      const len = level===2 && at%4<=2 && Math.random()<.36 ? 2 : 1;
      const name = scale[degree];
      notes.push({at,len,name,pitch:N.parsePitch(name)});
      const steps = level ? [-3,-2,-1,1,2,3] : [-1,1];
      const choices = steps.map(s=>degree+s).filter(d=>scale[d]);
      degree = choices[Math.floor(Math.random()*choices.length)];
      at += len;
    }
    el('keys').replaceChildren(...scale.map(name=>{
      const button = document.createElement('button');
      button.textContent = label(name);
      button.onclick = () => {
        const midi = N.parsePitch(name).midi;
        check(midi);
        if(!stream) sound(midi,0,.45);
      };
      return button;
    }));
    retry();
  }
  function check(midi) {
    if(index>=notes.length) return;
    const target = notes[index];
    if(midi!==target.pitch.midi) {
      errors++;
      msg('Try '+(midi<target.pitch.midi?'higher':'lower')+'. Aim for '+label(target.name)+'.');
      return;
    }
    index++;
    draw();
    msg(index===notes.length ? 'Complete · '+index+' notes · '+errors+' retries.' : label(target.name)+' ✓   '+index+' of '+notes.length);
  }
  function context() {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(()=>msg('Allow audio playback and try again.'));
    return audio;
  }
  function sound(midi,delay,length) {
    const ctx = context(), t = ctx.currentTime+delay+.03;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = 440*2**((midi-69)/12);
    osc.type = 'triangle';
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.13,t+.01);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain).connect(ctx.destination);
    voices.add(osc);
    osc.onended = ()=>voices.delete(osc);
    osc.start(t);
    osc.stop(t+length);
  }
  // Normalized autocorrelation. Use the first strong peak, then refine its lag.
  function detect(samples,rate) {
    let energy=0;
    const size = samples.length/2;
    for(let i=0;i<size;i++) energy+=samples[i]**2;
    if(energy/size<.000025) return null;
    let prev=NaN, prior=NaN;
    for(let lag=Math.floor(rate/1200);lag<Math.min(size,rate/65);lag++) {
      let dot=0, power=0;
      for(let i=0;i<size;i++) {
        dot+=samples[i]*samples[i+lag];
        power+=samples[i+lag]**2;
      }
      const r=dot/Math.sqrt(energy*power);
      if(prev>.88 && prev>prior && prev>=r) {
        const period=lag-1+.5*(prior-r)/(prior-2*prev+r);
        return Math.round(69+12*Math.log2(rate/period/440));
      }
      prior=prev;
      prev=r;
    }
    return null;
  }
  function disconnect() {
    generation++;
    clearTimeout(frame);
    stream?.getTracks().forEach(t=>t.stop());
    stream=null;
    if(access) {
      access.onstatechange=null;
      for(const input of access.inputs.values()) input.onmidimessage=null;
      access=null;
    }
    for(const id of ['mic','midi']) el(id).setAttribute('aria-pressed','false');
    silence();
  }
  async function connect(id) {
    const active=el(id).getAttribute('aria-pressed')==='true';
    disconnect();
    if(active) return msg('Input off. Tap the notes to continue.');
    const token=generation;
    el(id).setAttribute('aria-pressed','true');
    msg('Waiting for permission…');
    try {
      if(id==='midi') {
        const devices=await navigator.requestMIDIAccess();
        if(token!==generation) return;
        access=devices;
        access.onstatechange=()=>{
          for(const input of devices.inputs.values()) input.onmidimessage=({data})=>{
            if(token===generation && (data[0]&240)===144 && data[2]>0) check(data[1]);
          };
          msg(devices.inputs.size?'MIDI ready. Play the marked note.':'Connect a MIDI keyboard or tap the notes.');
        };
        access.onstatechange();
        return;
      }
      const ctx=context();
      const source=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}});
      if(token!==generation) return source.getTracks().forEach(t=>t.stop());
      stream=source;
      const analyser=ctx.createAnalyser();
      analyser.fftSize=ctx.sampleRate>64000?8192:4096;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data=new Float32Array(analyser.fftSize);
      let last=null,count=0;
      msg('Listening. Hold each note briefly, then release.');
      function poll() {
        analyser.getFloatTimeDomainData(data);
        const note=detect(data,ctx.sampleRate);
        count=note===last?count+1:1;
        last=note;
        if(note!==null && count===3) check(note);
        frame=setTimeout(poll,55);
      }
      poll();
    } catch {
      if(token!==generation) return;
      disconnect();
      msg('Input unavailable. Check device permissions or use the note buttons.');
    }
  }
  el('mic').onclick=()=>connect('mic');
  el('midi').onclick=()=>connect('midi');
  el('play').onclick=()=>{
    disconnect();
    const step=60/bpm();
    notes.forEach(n=>sound(n.pitch.midi,n.at*step,n.len*step*.95));
    msg('Listen, then play it back. Device input is off during playback.');
  };
  el('new').onclick=generate;
  el('again').onclick=retry;
  for(const id of ['key','clef','level','bpm']) el(id).onchange=()=>{
    el('bpm').value=bpm();
    PracticeSettings.write({tempo:bpm(),tonic:+el('key').value,clef:el('clef').value,level:el('level').selectedIndex});
    if(id!=='bpm') generate();
  };
  el('send').onclick=event=>{
    const key=names[+el('key').value];
    const melody=[0,4].map(start=>notes.filter(n=>n.at>=start && n.at<start+4)
      .map(n=>n.name.replace('♭','b').replace('♯','#')+(n.len===2?'h':'q')).join(' '));
    try {
      localStorage.setItem('classroomos:song-handoff:v1',JSON.stringify({
        title:'Sight-reading in '+key,from:'Sight-reading',bars:2,meter:[4,4],key,tempo:bpm(),melody,chords:[key,key]
      }));
      disconnect();
    } catch { event.preventDefault(); msg('Allow local storage to send this phrase.'); }
  };
  el('open').onclick=()=>{generate();panel.showModal();};
  el('close').onclick=()=>panel.close();
  panel.onclose=disconnect;
  window.addEventListener('pagehide',disconnect);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) disconnect();});
  if(location.hash==='#sight-reading') el('open').click();
})();
