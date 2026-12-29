// Track-local insert. Preload each offline worklet before the render graph starts.
(() => {
  const type='browser-live-choir';
  const url=new URL('choir-processor.js',document.currentScript.src);
  const contexts=new WeakMap();
  const modes=['Custom','Hard tune','C major','C minor','Cmaj7'];
  const notes=[[],[],[60,64,67],[60,63,67],[60,64,67,71]];
  const controls=[];
  function control(key,min,max,value) {
    controls.push({key,label:key,min,max,value,step:1,unit:''});
  }
  control('mode',0,4,2);
  control('mix',0,100,100);
  control('glide',1,400,20);
  control('width',0,100,50);
  control('hard',0,1,0);
  control('preserve',0,1,0);
  control('throat',70,140,100);
  control('human',0,100,0);
  control('breath',0,100,100);
  for(let i=0;i<6;i++){
    control('note'+i,-1,127,-1);
    control('level'+i,0,100,100);
    control('pan'+i,-100,100,0);
    control('cents'+i,-50,50,0);
  }
  function prepare(c) {
    if (!contexts.has(c)) {
      const state={ready:false};
      state.promise=c.audioWorklet.addModule(url).then(()=>{state.ready=true;});
      contexts.set(c,state);
    }
    return contexts.get(c).promise;
  }
  function settings(p) {
    const mode=Math.round(p.mode);
    const chord=mode ? notes[mode] : Array.from({length:6},(_,i)=>p['note'+i]).filter(n=>n>=0);
    const strips=chord.map((_,i)=>{
      const pan=p['pan'+i]+(chord.length>1 ? p.width*(2*i/(chord.length-1)-1) : 0);
      return {pan:Math.max(-1,Math.min(1,pan/100)),level:p['level'+i]/100,cents:p['cents'+i]};
    });
    return {notes:chord,mix:p.mix/100,glide:p.glide/1000,hard:mode===1||!!p.hard,preserve:!!p.preserve,
      throat:p.throat/100,human:p.human/100,breath:p.breath/100,strips};
  }
  function create(c,params) {
    const input=c.createGain(), output=c.createGain();
    let node,disposed=false;
    function connect(){
      if(disposed) return;
      node=new AudioWorkletNode(c,'live-choir',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[2]});
      node.port.postMessage(settings(params));
      input.disconnect();
      input.connect(node).connect(output);
    }
    if(contexts.get(c)?.ready) connect();
    else {
      input.connect(output);
      prepare(c).then(connect).catch(error=>console.warn('Live Choir bypassed',error));
    }
    return {input,output,update(next){params=next;node?.port.postMessage(settings(params));},
      dispose(){disposed=true;node?.port.postMessage({dispose:true});node?.disconnect();input.disconnect();output.disconnect();}};
  }
  window.AudioEffects.register(type,{name:'Live Choir',description:'Harmonize one vocal track',format:'browser',
    vendor:'ClassroomOS',locallyHosted:true,offlineSupported:true,controls,create});
  window.MusicLabChoir={prepare,settings,
    face(effect,index){
      if(effect.type!==type) return '';
      const mode=Math.round(window.AudioEffects.parameters(type,effect.params).mode);
      return `<div class="daw-group">${modes.slice(1).map((name,i)=>`<button type="button" class="daw-btn" aria-pressed="${mode===i+1}" data-choir-slot="${index}" data-choir-mode="${i+1}">${name}</button>`).join('')}
      <button type="button" class="daw-btn" data-choir-slot="${index}">Edit voices / Record</button>
      <small>${mode===0?'Custom · web only':'Single vocal input'} · <a href="lessons/technical-elements/audio-engineering/live-choir.html" target="_blank" rel="noopener">Lesson ↗</a></small></div>`;
    },
    handle(button,track,commit,preview){
      if(!button.hasAttribute('data-choir-slot')) return false;
      const fx=track.effects[Number(button.dataset.choirSlot)];
      if(fx?.type!==type) return true;
      if(button.dataset.choirMode){
        fx.params=window.AudioEffects.parameters(type,{mode:Number(button.dataset.choirMode)});
        commit();
      }else{
        const p=window.AudioEffects.parameters(type,fx.params);
        this.edit(p,settings(p),next=>{fx.params=next;preview(track);},commit);
      }
      return true;
    }};
})();
