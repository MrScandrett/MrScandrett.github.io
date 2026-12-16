(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const vowels = [
    ['EE','see', 300,2300,3000], ['EH','bed', 530,1850,2500],
    ['AH','father', 750,1150,2500], ['AW','saw', 570,850,2400],
    ['OO','moon', 320,800,2200]
  ];
  const settings = [
    ['pitch','Pitch · F0',80,360,140], ['count','Harmonics',1,40,32],
    ['f1','F1 · openness',220,950,750], ['f2','F2 · frontness',650,2650,1150],
    ['f3','F3 · upper resonance',1900,3600,2500], ['air','Breath',0,100,4]
  ];
  const MAX_HZ = 6000, RAIL_L = 40, RAIL_R = 28;
  const NOTE_NAMES = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const pitchNote = hz => {
    const midi = Math.round(12 * Math.log2(hz / 440) + 69);
    return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  };
  const state = {};
  let bypass = false, history = false, playing = false, hasSpectrogram = false;
  let whisper = false, vibrato = false, draggingFormant = null, hoveredFormant = null;
  let audio, master, analyzer, noise, bins, partials, weights;
  let breathFormants = [], breathBypassGain, vibratoDepth;
  const canvas = document.querySelector('#voice canvas');
  const padCanvas = el('vowelPad');
  function updateModeLabel() {
    el('mode').textContent = !history ? 'Spectrum' : (!playing && hasSpectrogram) ? 'Spectrogram · paused' : 'Spectrogram · time →';
  }
  const scope = SimKit.canvas2d(canvas, {
    onResize: () => {
      hasSpectrogram = false;
      updateModeLabel();
      if (weights) draw();
    }
  });
  const ctx = scope.ctx;
  const padScope = SimKit.canvas2d(padCanvas, {
    onResize: () => {
      if (weights) drawPad();
    }
  });
  const padCtx = padScope.ctx;
  const formants = () => [state.f1,state.f2,state.f3];

  function tractGain(hz) {
    const peaks = formants();
    let gain = 0.025;
    peaks.forEach((center, j) => {
      const d = (hz - center) / [75, 100, 145][j];
      gain += [1, 0.55, 0.26][j] / (1 + d * d);
    });
    return gain;
  }

  // Sample three resonance curves at harmonic frequencies, then match RMS.
  function spectrum() {
    const amplitudes = Array.from({length:40}, (_, i) => {
      const n = i + 1, hz = n * state.pitch;
      if (n > state.count || hz >= (audio?.sampleRate || 44100)/2) return 0;
      if (bypass) return 1/n;
      return tractGain(hz) / Math.sqrt(n);
    });
    const norm = Math.hypot(...amplitudes);
    return amplitudes.map(a => a/norm);
  }

  function buildAudio() {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    master = audio.createGain();
    master.gain.value = 0;
    analyzer = audio.createAnalyser();
    analyzer.fftSize = 4096;
    analyzer.smoothingTimeConstant = 0.55;
    analyzer.minDecibels = -85;
    analyzer.maxDecibels = -16;
    bins = new Uint8Array(analyzer.frequencyBinCount);
    master.connect(analyzer).connect(audio.destination);
    const lfo = audio.createOscillator();
    lfo.frequency.value = 5.4;
    vibratoDepth = audio.createGain();
    vibratoDepth.gain.value = 0;
    lfo.connect(vibratoDepth);
    lfo.start();
    partials = weights.map((_,i) => {
      const osc = audio.createOscillator(), amp = audio.createGain();
      amp.gain.value = 0;
      osc.frequency.value = (i+1)*state.pitch;
      vibratoDepth.connect(osc.detune);
      osc.connect(amp).connect(master);
      osc.start();
      return {osc,amp};
    });
    const source = audio.createBufferSource();
    source.buffer = audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
    const samples = source.buffer.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
    source.loop = true;
    noise = audio.createGain();
    noise.gain.value = 0;
    noise.connect(master);
    const peaks = formants();
    breathFormants = [0, 1, 2].map(j => {
      const f = audio.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = peaks[j];
      f.Q.value = Math.max(3.5, Math.min(20, peaks[j] / [85, 110, 155][j]));
      const g = audio.createGain();
      g.gain.value = [3.2, 4.2, 3.6][j];
      source.connect(f).connect(g).connect(noise);
      return { f, g };
    });
    const rawBand = audio.createBiquadFilter();
    rawBand.type = 'bandpass';
    rawBand.frequency.value = 2400;
    rawBand.Q.value = 0.9;
    breathBypassGain = audio.createGain();
    breathBypassGain.gain.value = 0;
    source.connect(rawBand).connect(breathBypassGain).connect(noise);
    source.start();
  }

  function update() {
    weights = spectrum();
    const peaks = formants();
    if (audio) {
      const t = audio.currentTime;
      partials.forEach(({osc,amp},i) => {
        osc.frequency.setTargetAtTime((i+1)*state.pitch,t,0.018);
        amp.gain.setTargetAtTime(whisper ? 0 : weights[i],t,0.018);
      });
      breathFormants.forEach(({ f, g }, j) => {
        f.frequency.setTargetAtTime(peaks[j], t, 0.018);
        f.Q.setTargetAtTime(Math.max(3.5, Math.min(20, peaks[j] / [85, 110, 155][j])), t, 0.018);
        g.gain.setTargetAtTime(bypass ? 0 : [3.2, 4.2, 3.6][j], t, 0.018);
      });
      breathBypassGain.gain.setTargetAtTime(bypass ? 1.2 : 0, t, 0.018);
      noise.gain.setTargetAtTime(whisper ? Math.max(0.75, state.air / 100) : state.air / 100, t, 0.018);
      vibratoDepth.gain.setTargetAtTime(vibrato && !whisper ? 22 : 0, t, 0.04);
    }
    for (const [id] of settings) {
      el(id).value = state[id];
      el(id+'Val').textContent = id==='pitch'
        ? state[id]+' Hz · '+pitchNote(state[id])
        : state[id]+(id==='count'?'':id==='air'?'%':' Hz');
    }
    el('raw').setAttribute('aria-pressed',bypass);
    el('whisper').setAttribute('aria-pressed',whisper);
    el('vibrato').setAttribute('aria-pressed',vibrato);
    el('octDown').disabled = state.pitch <= 80;
    el('octUp').disabled = state.pitch >= 360;
    vowels.forEach(([name,word,...values]) => {
      el(name).setAttribute('aria-pressed',!bypass && peaks.every((v,i)=>v===values[i]));
    });
    el('readout').textContent = whisper
      ? (playing?'Live FFT':'Whisper preview')+' · Formant-filtered breath · '+(bypass?'Raw noise':'F1 / F2 / F3  '+peaks.join(' / ')+' Hz')
      : (playing?'Live FFT':'Harmonic preview')+' · '+state.pitch+' Hz ('+pitchNote(state.pitch)+') spacing · '+(bypass?'Raw source':'F1 / F2 / F3  '+peaks.join(' / ')+' Hz');
    drawPad();
    drawTract();
    if (!playing) draw();
  }

  const song = window.DaisyBell;
  const initialTip = el('tip').textContent;
  const symbols = {I:'ɪ',A:'ɑ',a:'æ',V:'ʌ',U:'ə',O:'ɔ',R:'ɚ',W:'ʊ',D:'ð',J:'dʒ',S:'ʃ',y:'j',r:'ɹ'};
  const PHONE_INFO = {
    i:'ee as in see (vowel)', I:'ih as in bit (vowel)', e:'ay as in day (vowel)',
    a:'a as in cat (vowel)', A:'ah as in father (vowel)', O:'aw as in saw (vowel)',
    o:'oh as in go (vowel)', u:'oo as in moon (vowel)', W:'oo as in look (vowel)',
    U:'uh as in sofa (vowel)', V:'uh as in love (vowel)', R:'er as in her (vowel)',
    r:'r glide', w:'w glide', y:'y glide', l:'l glide',
    m:'m hum (nasal)', n:'n hum (nasal)',
    s:'s hiss (voiceless fricative)', z:'z buzz (voiced fricative)',
    S:'sh hiss (voiceless fricative)', f:'f breath (voiceless fricative)',
    v:'v buzz (voiced fricative)', h:'h breath',
    D:'th as in the (voiced fricative)', J:'j as in judge (affricate)',
    t:'t burst (voiceless stop)', d:'d burst (voiced stop)',
    k:'k burst (voiceless stop)', g:'g burst (voiced stop)', b:'b burst (voiced stop)'
  };
  const layers = {mix:[1,2,3],voice:[1,2],tone:[0],vowels:[1],edges:[2],music:[3]};
  let activeStems = [false, true, true, true], songPhone = null;
  let singing=false, offset=0, startTime=0, loopNote=null, sources=[], buffers, score, key;
  let currentRow=-1, currentCue, request=0;
  const stemButtons = Array.from(document.querySelectorAll('#songPanel [data-stem]'));
  const syncStemButtons = () => stemButtons.forEach(btn => btn.setAttribute('aria-pressed', activeStems[+btn.dataset.stem]));
  function applyLayerPreset(presetName) {
    const set = layers[presetName];
    if (!set) return;
    activeStems = [0,1,2,3].map(i => set.includes(i));
    syncStemButtons();
    mixTracks();
  }
  const trace=new Uint8Array(4096);
  const noteAt=beat=>song.notes.find(n=>beat<n.end) || song.notes.at(-1);
  function position() {
    if (!sources.length) return offset;
    const beat=offset+Math.max(0,audio.currentTime-startTime)/score.beat;
    if (!loopNote) return Math.min(beat,song.beats);
    return loopNote.start+(beat-loopNote.start)%(loopNote.end-loopNote.start);
  }
  function showSong(beat) {
    const note=noteAt(beat);
    const index=song.notes.indexOf(note);
    const seconds=Math.floor(beat*60/+el('tempo').value);
    el('position').textContent=Math.floor(seconds/60)+'∶'+String(seconds%60).padStart(2,'0');
    el('seek').value=beat;
    el('counter').textContent='3/4 · BAR '+Math.min(32,1+Math.floor(beat/3))+' / 32';
    if(currentRow!==note.row){
      currentRow=note.row;
      el('lyrics').replaceChildren();
      song.notes.forEach((part,i)=>{
        if(part.row!==note.row) return;
        if(!part.text.startsWith('_')) el('lyrics').append(' ');
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='syllable';
        btn.id='syllable'+i;
        btn.textContent=part.text.replace('_','');
        btn.title='Click to jump to this syllable';
        btn.onclick=()=>seek(part.start);
        el('lyrics').append(btn);
      });
    }
    const cue=score?.cues.findLast(c=>c.beat<=beat+0.00005 && c.index===index);
    const phone=cue?.phone || note.phones[0];
    if(currentCue===index+phone) return;
    currentCue=index+phone;
    const prevActive=el('lyrics').querySelector('.active');
    if(prevActive){
      prevActive.classList.remove('active');
      prevActive.removeAttribute('aria-current');
    }
    const activeBtn=el('syllable'+index);
    if(activeBtn){
      activeBtn.classList.add('active');
      activeBtn.setAttribute('aria-current','true');
    }
    songPhone = phone;
    const pitch=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][note.midi%12]+(Math.floor(note.midi/12)-1);
    const activePeaks=song.formants?.(phone);
    const activeHiss=song.hissFreq?.(phone) || 0;
    const phoneDetail=activeHiss>0
      ?'/'+(symbols[phone]||phone)+'/ '+(activeHiss/1000).toFixed(1)+' kHz'
      :activePeaks
        ?'F1/F2 '+activePeaks[0]+'/'+activePeaks[1]+' Hz'
        :'/'+(symbols[phone]||phone)+'/';
    el('readout').textContent='Melody · '+pitch+' · '+Math.round(song.hz(note.midi))+' Hz · '+phoneDetail+' · '+(playing?'Live audio':'Paused');
    el('phones').replaceChildren('Sounds  ');
    note.phones.forEach(p=>{
      const span=document.createElement('span');
      span.textContent=symbols[p]||p;
      span.title=PHONE_INFO[p]||p;
      span.classList.toggle('active',p===phone);
      el('phones').append(span);
    });
    el('phoneHint').textContent='/'+(symbols[phone]||phone)+'/ · '+(PHONE_INFO[phone]||phone)+(activeHiss>0?' · '+(activeHiss/1000).toFixed(1)+' kHz':'');
  }
  function mixTracks() {
    if (!audio) return;
    sources.forEach(({gain},i)=>gain.gain.setTargetAtTime(
      activeStems[i]?1:0,audio.currentTime,.006));
  }
  function stopTracks(){
    for(const {source,gain} of sources){
      source.onended=null;
      gain.gain.setTargetAtTime(0,audio.currentTime,.004);
      source.stop(audio.currentTime+.025);
    }
    sources=[];
  }
  function startTracks(){
    stopTracks();
    const nextKey=el('tempo').value+(el('singer').value==='modern'?'modern':'classic');
    if(key!==nextKey){
      score=song.render(+el('tempo').value,el('singer').value==='modern');
      buffers=score.tracks.map(samples=>{
        const buffer=audio.createBuffer(1,samples.length,score.rate);
        buffer.getChannelData(0).set(samples);
        return buffer;
      });
      score.tracks=null;
      key=nextKey;
    }
    startTime=audio.currentTime+.025;
    sources=buffers.map(buffer=>{
      const source=audio.createBufferSource(), gain=audio.createGain();
      gain.gain.value=0;
      source.buffer=buffer;
      if(loopNote){
        source.loop=true;
        source.loopStart=loopNote.start*score.beat;
        source.loopEnd=loopNote.end*score.beat;
      }
      source.connect(gain).connect(analyzer);
      source.start(startTime,offset*score.beat);
      return {source,gain};
    });
    mixTracks();
    sources[0].source.onended=()=>{ transport(false); seek(0); };
  }
  function seek(beat) {
    beat = Math.max(0, Math.min(song.beats - 0.05, beat));
    offset=beat;
    currentCue=null;
    if(loopNote) loopNote=noteAt(beat);
    if(playing) startTracks();
    showSong(offset);
  }
  function drawTrace(w,h){
    analyzer.getByteTimeDomainData(trace);
    ctx.strokeStyle='#ffd097';
    ctx.beginPath();
    for(let i=0;i<w;i++){
      const sample=trace[Math.floor(i/w*audio.sampleRate*.018)];
      ctx.lineTo(i,h*.18+(sample-128)*h/360);
    }
    ctx.stroke();
  }
  el('songSwitch').onclick=()=>{
    scrubbing=false;
    draggingFormant=null;
    hoveredFormant=null;
    canvas.style.cursor='';
    transport(false);
    singing=!singing;
    hasSpectrogram=false;
    if(history) ctx.clearRect(0,0,scope.width,scope.height);
    for(const id of ['songPanel','songStrip']) el(id).hidden=!singing;
    for(const id of ['vowelPanel','vowels','visualDeck']) el(id).hidden=singing;
    el('songSwitch').setAttribute('aria-pressed',singing);
    el('songSwitch').textContent=singing?'← Vowel lab':'♫ Make the computer sing';
    el('tip').textContent=singing?'Click any syllable to jump or loop it. Try Deconstructed to separate the tune, vowels and consonants.':initialTip;
    updateModeLabel();
    if(singing){
      currentCue=null;
      showSong(offset);
      el('play').textContent='▶ Play song';
      el('play').click();
    } else {
      el('play').textContent='▶ Play voice';
      padScope.resize();
      update();
    }
  };
  el('tempo').oninput=()=>el('speed').textContent=el('tempo').value+' BPM';
  el('tempo').oninput();
  el('tempo').onchange=()=>seek(position());
  el('singer').onchange=()=>{
    const preset=el('singer').value==='parts'?'tone':'mix';
    el('layer').value=preset;
    applyLayerPreset(preset);
    seek(position());
  };
  el('layer').onchange=()=>{
    if (layers[el('layer').value]) {
      applyLayerPreset(el('layer').value);
      if (!playing) draw();
    }
  };
  stemButtons.forEach(btn=>{
    btn.onclick=()=>{
      const idx=+btn.dataset.stem;
      activeStems[idx]=!activeStems[idx];
      syncStemButtons();
      const match=Object.entries(layers).find(([,set])=>[0,1,2,3].every(i=>set.includes(i)===activeStems[i]));
      el('layer').value=match?match[0]:'custom';
      mixTracks();
      if (!playing) draw();
    };
  });
  syncStemButtons();
  let scrubbing=false;
  el('seek').oninput=()=>{
    scrubbing=true;
    offset=+el('seek').value;
    stopTracks();
    showSong(offset);
  };
  function finishScrub(){
    if(!scrubbing || !singing){ scrubbing=false; return; }
    scrubbing=false;
    seek(+el('seek').value);
  }
  el('seek').addEventListener('change',finishScrub);
  el('seek').addEventListener('pointerup',finishScrub);
  el('seek').addEventListener('pointercancel',finishScrub);
  el('seek').addEventListener('keyup',finishScrub);
  el('seek').addEventListener('blur',finishScrub);
  window.addEventListener('pointerup',finishScrub);
  el('repeat').onclick=()=>{
    const beat=position();
    loopNote=loopNote?null:noteAt(beat);
    el('repeat').setAttribute('aria-pressed',!!loopNote);
    seek(loopNote?loopNote.start:beat);
  };
  el('rewind').onclick=()=>{
    loopNote=null;
    el('repeat').setAttribute('aria-pressed',false);
    seek(0);
    if(!playing) el('play').click();
  };

  function transport(on) {
    request++;
    if(singing){
      offset=position();
      if(on) startTracks();
      else stopTracks();
    }
    playing = on;
    updateModeLabel();
    el('play').textContent = singing?(on?'Ⅱ Pause':'▶ Play song'):(on?'■ Stop':'▶ Play voice');
    el('play').classList.toggle('playing',on);
    if (audio) master.gain.setTargetAtTime(on && !singing?0.115:0,audio.currentTime,0.012);
    if(singing){
      currentCue=null;
      showSong(offset);
      if(!on) draw();
    } else update();
    drawTract();
    if (on) frame = SimKit.frame(canvas,animate);
    else {
      SimKit.frame.cancel(canvas,frame);
      setTimeout(()=>{ if (!playing && audio) audio.suspend(); },120);
    }
  }
  let frame, last = 0;
  function animate(t) {
    if (!playing) return;
    if (t-last>32) { if(singing) showSong(position()); draw(); last=t; }
    frame = SimKit.frame(canvas,animate);
  }

  const xOfHz = (hz, w) => 12 + (w - 52) * hz / MAX_HZ;
  const hzOfX = (px, w) => Math.max(0, Math.min(MAX_HZ, (px - 12) / (w - 52) * MAX_HZ));
  const yOfHz = (hz, h) => h - 8 - (hz / MAX_HZ) * (h - 16);

  const songFormants = () => (singing && (activeStems[1] || activeStems[2])) ? song.formants?.(songPhone) : null;
  const songHiss = () => (singing && activeStems[2]) ? (song.hissFreq?.(songPhone) || 0) : 0;

  function drawSpectrogramRails(w, h) {
    ctx.fillStyle='#06141f';
    ctx.fillRect(0,0,RAIL_L,h);
    ctx.fillRect(w-RAIL_R,0,RAIL_R,h);
    ctx.font='12px monospace';
    ctx.textBaseline='middle';
    for(let k=0;k<=6;k++) {
      const y=yOfHz(k*1000,h);
      ctx.fillStyle='#244052';
      ctx.fillRect(RAIL_L-4,y,4,1);
      ctx.fillStyle='#c5dbe8';
      ctx.fillText(k+'kHz',3,y);
    }
    const activePeaks = singing ? songFormants() : (bypass ? null : formants());
    if(activePeaks) {
      activePeaks.forEach((hz,i)=>{
        const y=yOfHz(hz,h);
        const labelY=Math.max(8,Math.min(h-8,y));
        ctx.fillStyle='#ffbc79';
        ctx.fillRect(w-RAIL_R,y,5,2);
        ctx.fillText('F'+(i+1),w-RAIL_R+7,labelY);
      });
    }
    const hissHz = songHiss();
    if(hissHz>0 && hissHz<=MAX_HZ) {
      const y=yOfHz(hissHz,h);
      const labelY=Math.max(8,Math.min(h-8,y));
      ctx.fillStyle='#7ce8ff';
      ctx.fillRect(w-RAIL_R,y,5,2);
      ctx.fillText('H',w-RAIL_R+7,labelY);
    }
    ctx.textBaseline='alphabetic';
  }

  function draw() {
    const w=scope.width, h=scope.height;
    if (!w || !h) return;
    ctx.font='12px monospace';
    if (playing) analyzer.getByteFrequencyData(bins);
    if (history && !playing) {
      if (hasSpectrogram) {
        drawSpectrogramRails(w, h);
      } else {
        ctx.clearRect(0,0,w,h);
        ctx.fillStyle='#bfd4e1';
        ctx.fillText(singing?'Play to trace Daisy Bell over time':'Play to trace frequency over time',12,h/2);
      }
      return;
    }
    if (!history && singing && !playing) {
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle='#bfd4e1';
      ctx.fillText('Play to hear Daisy Bell',12,h/2);
      return;
    }
    if (history && playing) {
      const scaleX = canvas.width / w;
      const leftPx = Math.round(RAIL_L * scaleX);
      const rightPx = Math.round((w - RAIL_R) * scaleX);
      const shiftPx = Math.max(1, Math.round(2 * scaleX));
      const plotPx = rightPx - leftPx;
      if (plotPx > shiftPx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(canvas, leftPx + shiftPx, 0, plotPx - shiftPx, canvas.height, leftPx, 0, plotPx - shiftPx, canvas.height);
        ctx.restore();
      }
      const sliceX = (rightPx - shiftPx) / scaleX;
      const sliceW = shiftPx / scaleX + 0.5;
      for (let y=0;y<h;y++) {
        const hz = Math.max(0, Math.min(MAX_HZ, ((h - 8 - y) / (h - 16)) * MAX_HZ));
        const bin = Math.min(bins.length - 1, Math.max(0, Math.round(hz * analyzer.fftSize / audio.sampleRate)));
        const level = bins[bin]/255;
        ctx.fillStyle = 'hsl('+(200-155*level)+' 85% '+(6+62*level)+'%)';
        ctx.fillRect(sliceX,y,sliceW,1.1);
      }
      drawSpectrogramRails(w, h);
      hasSpectrogram = true;
      return;
    }
    ctx.clearRect(0,0,w,h);
    const narrow = w < 380;
    for(let k=0;k<=6;k++) {
      ctx.fillStyle='#244052';
      ctx.fillRect(xOfHz(k*1000,w),22,1,h-42);
      ctx.fillStyle='#bfd4e1';
      const label = narrow ? (k===0?'0':k===6?'6kHz':k+'k') : (k+'kHz');
      ctx.fillText(label,xOfHz(k*1000,w)-(k===0?4:7),h-5);
    }
    ctx.fillStyle='#78ebd3';
    function bar(hz,value,width) {
      if(hz>MAX_HZ) return;
      const height=(h-48)*value;
      ctx.fillRect(xOfHz(hz,w),h-24-height,width,height);
    }
    if(playing) {
      const step=audio.sampleRate/analyzer.fftSize;
      for(let i=0;i*step<=MAX_HZ && i<bins.length;i++) bar(i*step,bins[i]/255,Math.max(1,w*step/MAX_HZ));
    } else if(!whisper) {
      weights.forEach((a,i)=>bar((i+1)*state.pitch,Math.sqrt(a),4));
    }
    if(singing) {
      drawTrace(w,h);
      const activePeaks=songFormants();
      if(activePeaks) activePeaks.forEach((hz,i)=>{
        const fx=xOfHz(hz,w);
        ctx.fillStyle='#ffbc79';
        ctx.fillRect(fx,20,1,h-44);
        ctx.fillText('F'+(i+1),fx-7,15);
      });
      const hissHz=songHiss();
      if(hissHz>0 && hissHz<=MAX_HZ) {
        const hx=xOfHz(hissHz,w);
        ctx.fillStyle='#7ce8ff';
        ctx.fillRect(hx,20,1,h-44);
        ctx.fillText(symbols[songPhone]||songPhone,hx-5,15);
      }
    }
    if(!singing && !bypass) {
      const base=h-24, span=h-48;
      const envY=hz=>base-span*Math.min(1,Math.sqrt(tractGain(hz)/1.15));
      const xStart=12, xEnd=w-40;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xStart,base);
      for(let px=xStart;px<=xEnd;px+=3) ctx.lineTo(px,envY(hzOfX(px,w)));
      ctx.lineTo(xEnd,envY(MAX_HZ));
      ctx.lineTo(xEnd,base);
      ctx.closePath();
      ctx.fillStyle='rgba(255, 188, 121, 0.13)';
      ctx.fill();
      ctx.beginPath();
      for(let px=xStart;px<=xEnd;px+=3) {
        const py=envY(hzOfX(px,w));
        if(px===xStart) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
      ctx.lineTo(xEnd,envY(MAX_HZ));
      ctx.strokeStyle='#ffbc79';
      ctx.lineWidth=1.8;
      ctx.stroke();
      ctx.restore();
      formants().forEach((hz,i)=>{
        const fx=xOfHz(hz,w), fy=envY(hz);
        ctx.fillStyle='#ffbc79';
        ctx.fillRect(fx,20,1,h-44);
        ctx.fillText('F'+(i+1),fx-7,15);
        ctx.beginPath();
        ctx.arc(fx,fy,(draggingFormant===i||hoveredFormant===i)?6.5:4.5,0,Math.PI*2);
        ctx.fillStyle='#ffbc79';
        ctx.fill();
        ctx.strokeStyle='#102332';
        ctx.lineWidth=1.5;
        ctx.stroke();
      });
    }
  }

  function drawPad() {
    const w=padScope.width, h=padScope.height;
    if(w<10 || h<10) return;
    const PAD_L=22, PAD_R=12, PAD_T=14, PAD_B=16;
    const padX=f2=>PAD_L+((2650-f2)/2000)*(w-PAD_L-PAD_R);
    const padY=f1=>PAD_T+((f1-220)/730)*(h-PAD_T-PAD_B);
    padCtx.clearRect(0,0,w,h);
    padCtx.strokeStyle='#1d384a';
    padCtx.lineWidth=1;
    padCtx.strokeRect(PAD_L,PAD_T,w-PAD_L-PAD_R,h-PAD_T-PAD_B);
    padCtx.fillStyle='#8eb0c4';
    padCtx.font='10px monospace';
    padCtx.fillText('Front',PAD_L,10);
    padCtx.fillText('Back',w-PAD_R-24,10);
    padCtx.fillText('Open',PAD_L,h-4);
    padCtx.beginPath();
    vowels.forEach(([,,f1,f2],i)=>{
      const x=padX(f2), y=padY(f1);
      if(i===0) padCtx.moveTo(x,y); else padCtx.lineTo(x,y);
    });
    padCtx.closePath();
    padCtx.fillStyle='rgba(128, 239, 211, 0.09)';
    padCtx.fill();
    padCtx.strokeStyle='rgba(128, 239, 211, 0.35)';
    padCtx.stroke();
    const offsets={EE:[5,3],EH:[5,3],AH:[5,-3],AW:[-19,3],OO:[-19,3]};
    vowels.forEach(([name,,f1,f2])=>{
      const x=padX(f2), y=padY(f1), [dx,dy]=offsets[name]||[5,3];
      padCtx.beginPath();
      padCtx.arc(x,y,3,0,Math.PI*2);
      padCtx.fillStyle='#80efd3';
      padCtx.fill();
      padCtx.fillStyle='#bfd4e1';
      padCtx.fillText(name,x+dx,y+dy);
    });
    const cx=padX(state.f2), cy=padY(state.f1);
    padCtx.beginPath();
    padCtx.arc(cx,cy,5.5,0,Math.PI*2);
    if(bypass) {
      padCtx.strokeStyle='#ffbc79';
      padCtx.lineWidth=1.5;
      padCtx.setLineDash([2,2]);
      padCtx.stroke();
      padCtx.setLineDash([]);
    } else {
      padCtx.fillStyle='rgba(255, 188, 121, 0.25)';
      padCtx.beginPath();
      padCtx.arc(cx,cy,9,0,Math.PI*2);
      padCtx.fill();
      padCtx.beginPath();
      padCtx.arc(cx,cy,5,0,Math.PI*2);
      padCtx.fillStyle='#ffbc79';
      padCtx.fill();
      padCtx.strokeStyle='#06141f';
      padCtx.lineWidth=1.5;
      padCtx.stroke();
    }
  }

  function drawTract() {
    const open=Math.max(0,Math.min(1,(state.f1-220)/730));
    const front=Math.max(0,Math.min(1,(state.f2-650)/2000));
    const round=Math.max(0,Math.min(1,(1-front)*(1-open*0.65)+(2600-state.f3)/2400*0.25));
    const lipOut=round*10;
    const jawY=58+open*18-round*5;
    const tx=134-front*66, ty=40+open*30;
    el('tractUpper').setAttribute('d',`M ${(32-lipOut).toFixed(1)} 44 Q 44 36, 62 34 C 95 16, 146 18, 166 44 L 176 106 L 194 106 L 194 8 L ${(24-lipOut).toFixed(1)} 8 L ${(24-lipOut).toFixed(1)} 44 Z`);
    el('tractTongue').setAttribute('d',`M ${(32-lipOut).toFixed(1)} ${jawY.toFixed(1)} Q 46 ${(jawY+4).toFixed(1)}, 58 ${(jawY-2).toFixed(1)} Q ${tx.toFixed(1)} ${ty.toFixed(1)}, 144 74 Q 152 90, 150 112 L 42 112 L ${(28-lipOut).toFixed(1)} ${(jawY+12).toFixed(1)} Z`);
    el('tractAir').setAttribute('d',`M 162 98 Q 160 56, ${((tx+120)/2).toFixed(1)} ${((ty+30)/2).toFixed(1)} T ${(26-lipOut).toFixed(1)} ${((44+jawY)/2).toFixed(1)}`);
    el('tractAir').setAttribute('opacity',playing?(whisper?0.9:Math.max(0.18,state.air/100)):(whisper?0.45:0.14));
    el('tractAir').classList.toggle('flowing',playing);
    el('glottisGlow').setAttribute('opacity',playing&&!whisper?0.75:(!whisper?0.2:0.04));
    el('glottisGlow').classList.toggle('pulsing',playing&&!whisper);
    el('tractState').textContent=bypass?'Bypassed':whisper?'Whisper':vibrato?'Vibrato':'Voiced';
  }

  function findFormantHit(clientX) {
    if(history || singing || bypass) return null;
    const px=clientX-canvas.getBoundingClientRect().left;
    let best=null, bestDist=24;
    formants().forEach((hz,i)=>{
      const dist=Math.abs(px-xOfHz(hz,scope.width));
      if(dist<bestDist){ bestDist=dist; best=i; }
    });
    return best;
  }

  function setFormant(index, hz) {
    bypass=false;
    const limits=[[220,Math.min(950,state.f2-120)],[Math.max(650,state.f1+120),Math.min(2650,state.f3-120)],[Math.max(1900,state.f2+120),3600]][index];
    state['f'+(index+1)]=Math.round(Math.max(limits[0],Math.min(limits[1],hz)));
    update();
  }

  canvas.addEventListener('pointerdown',e=>{
    const hit=findFormantHit(e.clientX);
    if(hit===null) return;
    e.preventDefault();
    draggingFormant=hit;
    canvas.setPointerCapture(e.pointerId);
    const px=e.clientX-canvas.getBoundingClientRect().left;
    setFormant(hit,hzOfX(px,scope.width));
  });
  canvas.addEventListener('pointermove',e=>{
    const px=e.clientX-canvas.getBoundingClientRect().left;
    if(draggingFormant!==null){
      setFormant(draggingFormant,hzOfX(px,scope.width));
      return;
    }
    const nextHover=findFormantHit(e.clientX);
    if(nextHover!==hoveredFormant){
      hoveredFormant=nextHover;
      canvas.style.cursor=hoveredFormant!==null?'ew-resize':'';
      if(!playing) draw();
    }
  });
  const endCanvasDrag=()=>{ if(draggingFormant!==null){ draggingFormant=null; if(!playing) draw(); } };
  canvas.addEventListener('pointerup',endCanvasDrag);
  canvas.addEventListener('pointercancel',endCanvasDrag);
  canvas.addEventListener('pointerleave',()=>{
    if(hoveredFormant!==null){ hoveredFormant=null; canvas.style.cursor=''; if(!playing) draw(); }
  });

  function applyPadFormants(f1, f2) {
    bypass=false;
    f1=Math.max(220,Math.min(950,Math.round(f1)));
    f2=Math.max(650,Math.min(2650,Math.round(f2)));
    if(f2<f1+120){
      f2=Math.min(2650,f1+120);
      f1=Math.min(f1,f2-120);
    }
    if(f2>state.f3-120) state.f3=Math.min(3600,f2+120);
    state.f1=f1;
    state.f2=f2;
    update();
  }

  let padDragging=false;
  function padFormantsFromEvent(e) {
    const rect=padCanvas.getBoundingClientRect();
    const PAD_L=22, PAD_R=12, PAD_T=14, PAD_B=16;
    const w=Math.max(1,rect.width-PAD_L-PAD_R), h=Math.max(1,rect.height-PAD_T-PAD_B);
    const nx=(e.clientX-rect.left-PAD_L)/w;
    const ny=(e.clientY-rect.top-PAD_T)/h;
    applyPadFormants(220+ny*730,2650-nx*2000);
  }
  padCanvas.addEventListener('pointerdown',e=>{
    e.preventDefault();
    padDragging=true;
    padCanvas.setPointerCapture(e.pointerId);
    padFormantsFromEvent(e);
  });
  padCanvas.addEventListener('pointermove',e=>{
    if(padDragging) padFormantsFromEvent(e);
  });
  const endPadDrag=()=>{ padDragging=false; };
  padCanvas.addEventListener('pointerup',endPadDrag);
  padCanvas.addEventListener('pointercancel',endPadDrag);
  padCanvas.addEventListener('keydown',e=>{
    const moves={ArrowLeft:[0,40],ArrowRight:[0,-40],ArrowUp:[-25,0],ArrowDown:[25,0]}[e.key];
    if(!moves) return;
    e.preventDefault();
    applyPadFormants(state.f1+moves[0],state.f2+moves[1]);
  });

  settings.forEach(([id,label,min,max,value])=>{
    state[id]=value;
    el('knobs').insertAdjacentHTML('beforeend','<label for="'+id+'"><output id="'+id+'Val"></output>'+label+'</label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'">');
    el(id).oninput=()=>{
      state[id]=Number(el(id).value);
      if(id.startsWith('f')) {
        bypass=false;
        state[id]=Math.max(id==='f2'?state.f1+120:id==='f3'?state.f2+120:min,
          Math.min(id==='f1'?state.f2-120:id==='f2'?state.f3-120:max,state[id]));
      }
      update();
    };
  });
  vowels.forEach(([name,word,a,b,c])=>{
    const button=document.createElement('button');
    button.type='button';
    button.id=name;
    button.innerHTML=name+' <small>'+word+'</small>';
    button.onclick=()=>{
      Object.assign(state,{f1:a,f2:b,f3:c});
      bypass=false;
      update();
    };
    el('vowels').append(button);
  });
  el('play').onclick=async()=>{
    if(playing) return transport(false);
    try {
      if(!audio) buildAudio();
      const ticket=++request;
      await audio.resume();
      if(ticket!==request) return;
      if(!document.hidden) transport(true);
    } catch (error) {
      console.error(error);
      transport(false);
      el('tip').textContent='Audio could not start. Check browser playback permissions and reload.';
    }
  };
  el('octDown').onclick=()=>{ state.pitch=Math.max(80,Math.round(state.pitch/2)); update(); };
  el('octUp').onclick=()=>{ state.pitch=Math.min(360,Math.round(state.pitch*2)); update(); };
  el('whisper').onclick=()=>{ whisper=!whisper; update(); };
  el('vibrato').onclick=()=>{ vibrato=!vibrato; update(); };
  el('raw').onclick=()=>{ bypass=!bypass; update(); };
  el('view').onclick=()=>{
    history=!history;
    hasSpectrogram=false;
    draggingFormant=null;
    hoveredFormant=null;
    canvas.style.cursor='';
    ctx.clearRect(0,0,scope.width,scope.height);
    el('view').textContent=history?'Show spectrum':'Show spectrogram';
    updateModeLabel();
    if (!playing) draw();
  };
  el('reset').onclick=()=>{
    settings.forEach(([id,,,,value])=>state[id]=value);
    bypass=false;
    whisper=false;
    vibrato=false;
    hasSpectrogram=false;
    if(history) el('view').click();
    update();
  };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) transport(false); });
  window.addEventListener('pagehide',()=>transport(false));
  updateModeLabel();
  update();
})();
