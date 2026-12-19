let live = null;

// Original, quiet room ambience. Created only on explicit user activation.
export function setupAudio(button) {
  let audio;
  const off = () => {
    if (!audio) return;
    const {context,volume} = audio;
    audio = null;
    live = null;
    volume.gain.setTargetAtTime(0,context.currentTime,0.035);
    setTimeout(()=>context.close().catch(()=>{}),200);
    button.textContent = 'Sound off';
    button.setAttribute('aria-pressed','false');
  };
  button.onclick = async () => {
    if (audio) return off();
    try {
      const context = new AudioContext();
      const volume = context.createGain();
      audio = {context,volume};
      volume.gain.value = 0;
      volume.connect(context.destination);
      const noise = context.createBuffer(1,context.sampleRate*4,context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      const air = context.createBufferSource();
      air.buffer = noise;
      air.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      air.connect(filter).connect(volume);
      air.start();
      for (const frequency of [110,164.82,220.13]) {
        const fan = context.createOscillator();
        fan.frequency.value = frequency;
        const level = context.createGain();
        level.gain.value = 0.055;
        fan.connect(level).connect(volume);
        fan.start();
      }
      await context.resume();
      if (context !== audio?.context) return;
      live = audio;
      volume.gain.setTargetAtTime(0.085,context.currentTime,0.35);
      button.textContent = 'Sound on';
      button.setAttribute('aria-pressed','true');
    } catch {
      off();
      button.textContent = 'Audio unavailable';
      button.disabled = true;
    }
  };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) off(); });
  window.addEventListener('pagehide',off);
}

const SFX_PATTERNS = {
  tick:  ['sine',     0.06, [900]],
  coin:  ['square',   0.08, [880, 1320]],
  alarm: ['square',   0.14, [660, 440, 660, 440]],
  win:   ['triangle', 0.12, [523, 659, 784, 1047]],
  lose:  ['triangle', 0.2,  [392, 330, 262]]
};

export function sfx(kind) {
  if (!live) return;
  const pattern = SFX_PATTERNS[kind];
  if (!pattern) return;
  try {
    const {context} = live;
    const [type, noteDur, freqs] = pattern;
    let t = context.currentTime;
    for (const freq of freqs) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.07, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + noteDur);
      osc.connect(gain).connect(context.destination);
      osc.start(t);
      osc.stop(t + noteDur + 0.01);
      t += noteDur;
    }
  } catch {
    // Ignore audio scheduling errors in restricted environments.
  }
}

// Use the same dated samples as the log table. Include zero for temperature.
export function trends(history) {
  if (history.length<2) return '<p>Advance time to compare temperature and CO₂ with your first reading.</p>';
  return '<div class="obs-trends">'+[[1,'Temperature change','°C'],[2,'CO₂',' ppm']].map(([index,title,unit])=>{
    const series = history.map(row=>Number(row[index]));
    const lo = Math.min(...series,index===1?0:Infinity);
    const hi = Math.max(...series,index===1?0:-Infinity);
    const y = n=>hi===lo?32:57-50*(n-lo)/(hi-lo);
    const points = series.map((n,i)=>(4+292*i/(series.length-1))+','+y(n)).join(' ');
    return `<div><strong>${title}</strong> ${series[0]}${unit} → ${series.at(-1)}${unit}
      <svg viewBox="0 0 300 64" aria-hidden="true">
        <path d="M4 7H296 M4 32H296 M4 57H296" stroke="#263f4d"/>
        ${index===1?`<path d="M4 ${y(0)}H296" stroke="#8096a4" stroke-dasharray="4 4"/>`:''}
        <polyline points="${points}" stroke="${index===1?'#f0af71':'#68c9da'}" stroke-width="2.5" stroke-linejoin="round" fill="none"/>
      </svg><small>Year ${history[0][0]} – ${history.at(-1)[0]} · Range ${lo} to ${hi}${unit}</small></div>`;
  }).join('')+'</div>';
}
