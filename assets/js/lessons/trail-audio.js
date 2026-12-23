// Original music and field sounds. The exported game serializes both functions.
// Render at a fixed sample rate so timing and pitch do not depend on frame rate.
function TrailScore(route) {
  const rate=24000, tau=2*Math.PI;
  // Tonic, tempo, scale, two-bar motif (negative = rest), attack character.
  const themes={
    oregon:[50,76,[0,2,4,7,9,12],[0,2,3,-1,4,3,1,-1,2,-1,1,0,3,-1,2,-1],'strings'],
    gold:[55,96,[0,2,4,7,9,12],[3,1,0,2,-1,3,4,3,1,2,-1,0,1,-1,3,-1],'pluck'],
    rome:[50,84,[0,1,3,5,7,8,10],[4,3,1,0,-1,2,3,1,4,-1,5,4,2,1,0,-1],'pluck'],
    silk:[57,72,[0,2,3,7,8,12],[0,-1,1,2,3,4,3,-1,5,3,-1,2,1,0,-1,-1],'lute'],
    corps:[53,70,[0,2,5,7,9,12],[0,-1,2,3,4,-1,3,2,1,-1,3,1,0,-1,-1,-1],'wind'],
    zambezi:[53,88,[0,2,4,7,9,12],[2,-1,4,3,-1,1,3,0,2,3,-1,4,2,-1,1,0],'wood'],
    magellan:[50,66,[0,2,3,5,7,9,10],[0,2,4,-1,3,2,1,-1,4,-1,5,4,3,1,0,-1],'wind'],
    earhart:[53,82,[0,2,4,5,7,9,11],[4,-1,5,6,4,2,-1,1,0,-1,2,4,5,-1,2,-1],'keys'],
    mars:[48,56,[0,2,4,6,7,11,12],[0,-1,-1,3,4,-1,5,-1,6,-1,2,-1,1,-1,-1,-1],'glass'],
    sub:[45,52,[0,2,3,5,7,10,12],[4,-1,5,-1,1,-1,-1,0,2,-1,-1,3,1,-1,0,-1],'glass']
  };
  const [root,bpm,scale,motif,voice]=themes[route]||themes.oregon;
  const dry=['oregon','gold','rome','silk'].includes(route);
  const water=['magellan','zambezi','corps'].includes(route);
  const air=route==='earhart', deep=route==='sub', space=route==='mars';
  const sin=Math.sin, hz=n=>440*2**((n-69)/12);
  // Local PRNG keeps the soundtrack independent of expedition event rolls.
  let seed=217;
  function noise(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1; }
  const voices=[], levels=[0,0,0];
  let time=0,next=0,step=0,foot=0,detail=0,lastMiles=0,until=0,wind=0,surf=0,rain=0,wet=0,drone=0;
  function note(bus,kind,freq,seconds,gain,pan=0,delay=0) {
    if(voices.length>=42) return;
    const attack=({strings:.14,wind:.085,pad:.32,glass:.035})[kind]||.006;
    const tail=kind==='pad'?1.4:kind==='wind'||kind==='strings'?2.2:5;
    voices.push({bus,kind,freq,life:Math.round(rate*seconds),age:-Math.round(delay*rate),gain,
      attack:rate*attack,decay:Math.exp(-tail/(rate*seconds)),env:1,phase:0,pan,filter:0});
  }
  function cue(name) {
    const play=(n,at,d=.65)=>note(2,'keys',hz(root+n),d,.115,0,at);
    if(name==='paper'||name==='letter'){
      note(2,'brush',0,.28,.11,-.3);note(2,'brush',0,.22,.09,.3,.21);
    }else if(name==='telegram'){
      for(let j=0;j<6;j++)note(2,'tone',680,j%3 ? .055:.12,.075,0,j*.15);
    }else if(name==='rider'){
      for(let j=0;j<6;j++)note(2,'tap',105,.12,.18,j/7-.5,j*.15+j%2*.026);
    }else if(name==='radio'||name==='transmission'){
      note(2,'brush',0,.55,.075);play(12,.18);play(19,.38);
    }else if(name==='repair'){
      note(2,'tap',195,.26,.19);note(2,'tap',144,.26,.14,.2,.18);
    }else if(name==='loss'||name==='danger'){
      play(7,0,1);play(3,.25,1);play(0,.6,1.6);
    }else if(name==='arrival'||name==='win'){
      [0,7,12,16,19].slice(0,name==='win'?5:3).forEach((n,i)=>play(n,i*.21,1.7));
    }else{play(7,0);play(12,.23);}
  }
  function phrase(s,risk) {
    const beat=30/bpm*(s.resting?1.28:risk ? .87:1);
    const pulse=step%16, bar=Math.floor(step/8)%8;
    const bass=root-12+(risk?[0,0,-2,-2][bar%4]:[0,0,5,5,-5,-5,0,0][bar]);
    if(!s.over){
      if(pulse%8===0){
        note(0,'pad',hz(bass),beat*10,.115,-.2);
        note(0,'pad',hz(bass+7),beat*9,.07,.26,.12);
      }
      const i=motif[pulse];
      if(i>=0 && bar!==7 && (!s.resting||pulse%2===0) && (!s.night||pulse%4!==3)){
        const degree=risk?[0,2,3,5,7,8,10][i]:scale[i];
        const pitch=root+degree+(bar>=4&&pulse<8?7:0);
        note(0,voice,hz(pitch),beat*(voice==='glass'?6:3.2),.115,pulse%3===0?-.27:.23);
        if(pulse%4===0)note(0,'tone',hz(pitch+12),beat*2,.025,-.36,beat*.74);
      }
      if(risk&&pulse%2===0)note(0,'tap',hz(root-12),.31,.13);
    }
    next+=beat;step++;
  }
  function field(s) {
    if(time>=foot && time<until && !s.resting&&!s.over){
      if(dry){
        const f=route==='rome'?168:route==='silk'?72:109;
        note(2,'tap',f+noise()*9,.14,.17,-.24);
        note(2,'tap',f*.84,.11,.12,.22,.104);
        note(2,'brush',0,.23,.05,-.15,.035);
      }else if(water){
        note(2,'wash',0,.53,.26,noise()*.6);
      }else if(deep)note(2,'bubble',280,.37,.065,.35);
      else note(2,'wash',0,.58,.085);
      foot=time+(water ? .81:.42)/(1+.18*s.pace);
    }
    if(time<detail||s.over)return;
    detail=time+2.3+noise()*1.3;
    if(s.resting&&dry){
      for(let j=0;j<7;j++)note(1,'brush',0,.05,.095,noise()*.5,j*.17+noise()*.04+.04);
    }else if(deep){
      note(1,'glass',430,.95,.045,.45);
      note(1,'tone',430,.85,.016,-.6,.33);detail+=5;
    }else if(!space&&!air&&route!=='magellan'&&s.weather==='Clear'){
      const pitch=s.night?2850:1420+noise()*260;
      for(let j=0;j<3;j++)note(1,s.night?'tone':'bird',pitch+j*45,.12,.024,.58,j*.155);
      detail+=2;
    }else if(s.weather==='Rain')note(1,'wash',0,1.6,.22,-.42);
  }
  function render(left,right,s,targets) {
    if(s.miles!==lastMiles){
      if(!s.resting)until=time+1.8;
      lastMiles=s.miles;
    }
    const risk=s.danger||s.weather==='Rain'||s.weather==='Snow'||s.weather==='Dust';
    const gains=[targets[0]*(s.modal ? .38:1),targets[1]*(s.modal ? .62:1),targets[2]];
    const weather=s.weather==='Rain'?1:s.weather==='Dust' ? .55:s.weather==='Snow' ? .26:0;
    for(let i=0;i<left.length;i++){
      if(time>=next)phrase(s,risk);
      field(s);
      for(let k=0;k<3;k++)levels[k]+=(gains[k]-levels[k])*.001;
      wet+=(weather-wet)*.00008;
      wind+=.028*(noise()-wind);surf+=.009*(noise()-surf);rain+=.37*(noise()-rain);
      const swell=.7+.3*sin(time*.91+sin(time*.38));
      const hum=air?(.042*sin(time*tau*75)+.033*sin(time*tau*77)):
        space||deep ? .019*(sin(time*tau*60)+sin(time*tau*90)):route==='zambezi' ? .028*sin(time*tau*64):0;
      drone+=(hum-drone)*.16;
      const bed=levels[1]*(drone+wind*(.23+wet*.34)*swell+surf*(water ? .91:.22)+rain*wet*.13);
      let l=bed+levels[1]*surf*.12,r=bed-levels[1]*surf*.12;
      for(let j=voices.length-1;j>=0;j--){
        const v=voices[j];
        if(v.age++<0)continue;
        if(v.age>v.life){voices.splice(j,1);continue;}
        const f=v.age/v.life, kind=v.kind;
        const glide=kind==='bird'?1+.46*f:kind==='bubble'?1+f:kind==='tap'?1.7-.93*f:1;
        v.phase+=tau*v.freq*glide/rate;
        const p=v.phase;
        let sample=sin(p);
        if(kind==='brush'||kind==='wash'){
          v.filter+=(noise()-v.filter)*(kind==='wash' ? .12:.65);sample=v.filter;
        }else if(kind==='tap')sample+=noise()*.23*(1-f);
        else if(kind==='glass'||kind==='wood')sample+=.36*sin(p*(kind==='glass'?2.01:3.97))*v.env;
        else if(kind==='pluck'||kind==='lute'||kind==='keys')sample+=v.env*(.45*sin(2*p)+.21*sin(p*(kind==='lute'?4:3)));
        else if(kind==='wind'||kind==='strings'||kind==='pad')sample=.6*sample+.38*sin(p*1.004)+.16*sin(p*(kind==='wind'?2:3));
        const amp=v.gain*v.env*levels[v.bus]*Math.min(1,v.age/v.attack,(v.life-v.age)/420);
        v.env*=v.decay;
        l+=sample*amp*(1-v.pan);r+=sample*amp*(1+v.pan);
      }
      left[i]=Math.tanh(l);right[i]=Math.tanh(r);
      time+=1/rate;
    }
  }
  return {render,cue,rate};
}

// One context per running game, opened only after a player gesture.
function TrailAudio(root,route,state,onOpen) {
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  let score=TrailScore(route), ctx, master, timer, scheduled=0, enabled=false, visible=true, blocked=false, disposed=false;
  const levels=[.58,.6,.69];
  const mixer=document.createElement('dialog');
  mixer.className='tr-mixer';
  mixer.setAttribute('aria-label','Expedition sound');
  mixer.innerHTML='<form method="dialog"><button aria-label="Close audio mixer">Close</button></form><h4>Expedition sound</h4><button type="button" class="tr-power"></button><div class="tr-levels"></div><small role="status"></small>';
  root.appendChild(mixer);
  const power=mixer.querySelector('.tr-power'), info=mixer.querySelector('small');
  function paint(){
    power.textContent=enabled?'Mute all':'Enable sound';
    power.setAttribute('aria-pressed',String(enabled));
    root.querySelectorAll('.tr-audio-open').forEach(b=>b.textContent=enabled?'♫ Sound on':'♫ Sound off');
    info.textContent=enabled?'Music responds to weather, supplies and crew health.':'Audio is off. Your levels are saved for this journey.';
  }
  function fail(){
    enabled=false;clearInterval(timer);timer=null;
    if(ctx && !disposed)ctx.suspend().catch(()=>{});
    paint();info.textContent='Audio unavailable. Try enabling sound again.';
  }
  function pump(){
    if(disposed||!enabled||document.hidden||!visible||blocked)return;
    const start=ctx.currentTime;
    if(scheduled<=start)scheduled=start+.025;
    // Stay ahead of frame spikes without tying audio to animation or game turns.
    while(scheduled<start+.22){
      const buffer=ctx.createBuffer(2,2880,score.rate);
      score.render(buffer.getChannelData(0),buffer.getChannelData(1),state(),levels);
      const src=ctx.createBufferSource();
      src.buffer=buffer;src.connect(master);src.start(scheduled);
      scheduled+=buffer.duration;
    }
  }
  function sync(){
    clearInterval(timer);timer=null;
    if(!ctx||disposed)return;
    if(!enabled||document.hidden||!visible||blocked){
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.value=0;
      ctx.suspend().catch(()=>{});
      return;
    }
    ctx.resume().catch(fail);
    master.gain.setTargetAtTime(.78,ctx.currentTime,.025);
    pump();timer=setInterval(pump,60);
  }
  power.onclick=()=>{
    try{
      if(!ctx){
        ctx=new Context();
        master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
      }
      enabled=!enabled;
      paint();sync();
    }catch{fail();}
  };
  ['Music','Ambience','Effects & news'].forEach((name,i)=>{
    const row=document.createElement('label'), slider=document.createElement('input'), value=document.createElement('output');
    slider.type='range';slider.min='0';slider.max='100';slider.value=String(Math.round(levels[i]*100));
    slider.setAttribute('aria-label',name);
    slider.oninput=()=>{levels[i]=Number(slider.value)/100;value.textContent=slider.value+'%';};
    slider.oninput();row.append(name,slider,value);mixer.querySelector('.tr-levels').appendChild(row);
  });
  function button(){
    const b=document.createElement('button');
    b.className='tr-audio-open';b.type='button';b.setAttribute('aria-haspopup','dialog');
    b.textContent=enabled?'♫ Sound on':'♫ Sound off';
    b.onclick=()=>{if(!mixer.open){onOpen();mixer.showModal();}};
    return b;
  }
  const observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;sync();
  });
  if(observer)observer.observe(root);
  document.addEventListener('visibilitychange',sync);
  paint();
  return {
    button,
    cue(name){if(enabled&&!blocked)score.cue(name);},
    block(value){blocked=value;sync();},
    reset(){score=TrailScore(route);},
    destroy(){
      disposed=true;clearInterval(timer);observer?.disconnect();
      document.removeEventListener('visibilitychange',sync);
      if(ctx)ctx.close().catch(()=>{});
      mixer.remove();
    }
  };
}
