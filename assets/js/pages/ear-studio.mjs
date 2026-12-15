export const scale = [0,2,4,5,7,9,11];
export const names = ['Do','Re','Mi','Fa','Sol','La','Ti'];
export const performed = ['match','missing','dictation','tap'];
export const prompts = {
  match:'Hear Do (C), then match the second note on the keys, by voice or on MIDI. Any octave works.',
  missing:'Hear the whole phrase, then hear it again with a gap. Sing the missing note in your head and enter it.',
  dictation:'Listen, sing back the phrase and enter the notes in order. Do is C.',
  tap:'After four clicks, listen to the rhythm. Once it ends, tap it back at the same speed. Your first tap starts the clock.',
  progression:'Listen for home (I). Does the last chord return home or leave you waiting?',
  timbre:'Same pitch, different voices. Listen to the attack and the way the sound continues.'
};
export function phrase(mode,level,random=Math.random) {
  const length = mode==='match' ? 1 : Math.min(6,level+1);
  const pool = scale.slice(0,Math.min(7,level+1));
  const notes = Array.from({length},()=>pool[Math.floor(random()*pool.length)]);
  if (length>1) notes[0]=0;
  const gap = length===1 ? 0 : 1+Math.floor(random()*(length-1));
  return {notes,gap,answer:mode==='missing' ? [notes[gap]] : notes};
}

// Anchor to the first tap so input latency does not penalize the student.
export function rhythmError(taps,beats,step) {
  if (taps.length!==beats.length) return Infinity;
  return Math.max(...beats.map((beat,i)=>Math.abs(taps[i]-taps[0]-beat*step)));
}

// First strong autocorrelation peak, restricted to a single sustained voice.
export function pitchClass(samples,rate) {
  const size = Math.floor(samples.length/2);
  let energy=0;
  for(let i=0;i<size;i++) energy+=samples[i]**2;
  if(energy/size<0.0001) return null;
  let previous=0;
  for(let lag=Math.floor(rate/1100);lag<Math.min(size,rate/75);lag++) {
    let cross=0, delayed=0;
    for(let i=0;i<size;i++) {
      cross+=samples[i]*samples[i+lag];
      delayed+=samples[i+lag]**2;
    }
    const value=cross/Math.sqrt(energy*delayed);
    if(previous>.9 && previous>value)
      return Math.round(69+12*Math.log2(rate/(lag-1)/440))%12;
    previous=value;
  }
  return null;
}

export function inputs(get,context,enter) {
  let generation=0, stream, midi, timer, source;
  const status = text=>get('device').textContent=text;
  function stop() {
    generation++;
    clearInterval(timer);
    source?.disconnect();
    source=null;
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;
    if(midi) for(const input of midi.inputs.values()) input.onmidimessage=null;
    midi=null;
    get('mic').textContent='Sing one note';
    get('midi').textContent='Connect MIDI';
    status('');
  }
  get('midi').hidden=!navigator.requestMIDIAccess;
  get('mic').hidden=!navigator.mediaDevices?.getUserMedia;
  get('midi').onclick=async()=>{
    const active=!!midi;
    stop();
    if(active) return;
    const token=generation;
    try {
      const access=await navigator.requestMIDIAccess();
      if(token!==generation) return;
      if(!access.inputs.size) return status('Connect a keyboard and try again.');
      midi=access;
      for(const input of midi.inputs.values()) input.onmidimessage=({data})=>{
        if(token===generation && (data[0]&240)===144 && data[2]) enter(data[1]%12);
      };
      get('midi').textContent='Disconnect MIDI';
      status('Play the white keys in any octave.');
    } catch { if(token===generation) status('MIDI unavailable. Use the keys above.'); }
  };
  get('mic').onclick=async()=>{
    const active=!!stream;
    stop();
    if(active) return;
    const token=generation;
    try {
      const audio=context();
      const capture=await navigator.mediaDevices.getUserMedia({audio:true});
      if(token!==generation) return capture.getTracks().forEach(track=>track.stop());
      stream=capture;
      source=audio.createMediaStreamSource(stream);
      const analyser=audio.createAnalyser();
      analyser.fftSize=4096;
      source.connect(analyser);
      const samples=new Float32Array(analyser.fftSize);
      get('mic').textContent='Stop listening';
      status('Hold one steady note. Audio stays on this device.');
      let last,stable=0,frames=0;
      timer=setInterval(()=>{
        analyser.getFloatTimeDomainData(samples);
        const note=pitchClass(samples,audio.sampleRate);
        stable=note!==null && last===note ? stable+1 : 0;
        last=note;
        if(stable>=3) { stop(); enter(note); }
        else if(++frames>=60) { stop(); status('No steady pitch detected. Try humming closer or use the keys.'); }
      },85);
    } catch { if(token===generation) { stop(); status('Microphone unavailable. Use the keys above.'); } }
  };
  return stop;
}
