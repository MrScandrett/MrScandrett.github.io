// Equal-power overlaps between independent stereo noise blocks. Filters persist
// across block boundaries. No recorded calls, fixed intervals or repeating beds.
export function soundscape(ctx,out) {
  const rand = (a,b)=>a+(b-a)*Math.random();
  const layer = (frequency,q) => {
    const filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    filter.type='bandpass'; filter.frequency.value=frequency; filter.Q.value=q;
    gain.gain.value=0; filter.connect(gain).connect(out);
    return {filter,gain:gain.gain};
  };
  const leaves=layer(1100,0.65), brook=layer(460,1.3), rain=layer(3900,0.55);
  let at=ctx.currentTime, call=at+rand(2,9), drop=at+rand(1,5), gust=at;
  let weather={pondNear:-1,season:'spring',night:false,raining:false};
  const fade=Float32Array.from({length:65},(_,i)=>Math.sin(i*Math.PI/128));
  const down=fade.slice().reverse();
  function block(t) {
    const source=ctx.createBufferSource(), mix=ctx.createGain();
    source.buffer=ctx.createBuffer(2,ctx.sampleRate*7,ctx.sampleRate);
    for(let channel=0;channel<2;channel++) {
      const samples=source.buffer.getChannelData(channel);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }
    mix.gain.setValueCurveAtTime(fade,t,1);
    mix.gain.setValueCurveAtTime(down,t+6,1);
    source.connect(mix);
    for(const l of [leaves,brook,rain]) mix.connect(l.filter);
    source.start(t);
  }
  function chirp(t,hz,end,length,level,position) {
    const o=ctx.createOscillator(), g=ctx.createGain(), pan=ctx.createStereoPanner();
    pan.pan.value=position;
    o.frequency.setValueAtTime(hz,t); o.frequency.exponentialRampToValueAtTime(end,t+length);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(level,t+length*0.17);
    g.gain.exponentialRampToValueAtTime(0.00001,t+length);
    o.connect(g).connect(pan).connect(out); o.start(t); o.stop(t+length);
  }
  function pump() {
    const now=ctx.currentTime;
    at=Math.max(now,at);
    while(at<now+14) { block(at); at+=6; }
    const {pondNear,season,night,raining}=weather;
    if(now>=gust) {
      gust=now+rand(2,8);
      leaves.filter.frequency.setTargetAtTime(rand(520,1950),now,1.6);
      leaves.gain.setTargetAtTime(rand(0.011,0.037)*(night?0.65:1),now,1.9);
      brook.filter.frequency.setTargetAtTime(rand(350,760),now,1.3);
    }
    if(now>=drop) {
      drop=now+rand(1.4,8);
      if(pondNear>0.15 || raining) {
        const f=rand(450,1150);
        chirp(now+0.1,f,f*1.65,rand(0.08,0.21),rand(0.003,0.012),rand(-0.85,0.85));
      }
    }
    if(now>=call) {
      call=now+rand(8,32)+(raining?12:0);
      const insect=night || season==='autumn';
      if(season==='winter' || (raining && Math.random()<0.65)) return;
      const f=insect?rand(3250,4400):rand(1100,2100), pan=rand(-0.9,0.9);
      let t=now+0.08;
      const count=Math.floor(rand(2,insect?9:5));
      for(let i=0;i<count;i++) {
        const pitch=f*(insect?rand(0.99,1.01):rand(0.85,1.35));
        const length=insect?rand(0.04,0.09):rand(0.12,0.39);
        chirp(t,pitch,pitch*(insect?1.015:rand(0.7,1.46)),length,rand(0.004,0.014),pan);
        t+=length+rand(0.045,insect?0.17:0.44);
      }
    }
  }
  return {pump,update(w) {
    if(w.pondNear!==weather.pondNear) brook.gain.setTargetAtTime(0.008+0.039*w.pondNear,ctx.currentTime,0.65);
    if(w.raining!==weather.raining) rain.gain.setTargetAtTime(w.raining?0.032:0,ctx.currentTime,2.5);
    weather=w;
  }};
}
