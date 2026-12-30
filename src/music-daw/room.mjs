// Lives outside the project and offline mixer. The browser may share its destination.
export function controlRoom(){
  const trims=[0,-12,-24];
  let bank=0, mono=false,dim=false,mute=false,updateAudio,refresh;
  function settings(){
    return {db:trims[bank],bank,mono,dim,mute,gain:mute?0:10**((trims[bank]-(dim?20:0))/20)};
  }
  function change(key,value){
    if(key==='bank' && [0,1,2].includes(value))bank=value;
    if(key==='db' && Number.isFinite(value))trims[bank]=Math.min(0,Math.max(-60,value));
    if(key==='mono')mono=!mono;
    if(key==='dim')dim=!dim;
    if(key==='mute')mute=!mute;
    updateAudio?.();refresh?.();
  }
  function connect(c,out){
    const input=c.createGain(),stereo=c.createGain(),fold=c.createGain(),volume=c.createGain();
    input.channelCount=2; input.channelCountMode='explicit';
    fold.channelCount=1;fold.channelCountMode='explicit';fold.channelInterpretation='speakers';
    input.connect(stereo);input.connect(fold);
    stereo.connect(volume);fold.connect(volume);volume.connect(out);
    updateAudio=(initial=false)=>{
      for(const [param,value] of [[stereo.gain,mono?0:1],[fold.gain,mono?1:0],[volume.gain,settings().gain]]){
        if(initial)param.value=value;
        else param.setTargetAtTime(value,c.currentTime,.005);
      }
    };
    updateAudio(true);
    return input;
  }
  function mount(host){
    const el=document.createElement('div');
    el.className='studio-room';
    el.innerHTML=`<label class="room-dial"><input type="range" min="-60" max="0" step=".5" aria-label="Monitor level in dB"></label>
      <div><strong>CONTROL ROOM</strong><br><output></output><br><small>Shared output</small></div>
      <div class="room-keys">${['A','B','Phones','Mono','Dim','Mute'].map(x=>'<button type="button">'+x+'</button>').join('')}</div>`;
    const range=el.querySelector('input'),keys=el.querySelectorAll('button');
    range.oninput=()=>change('db',Number(range.value));
    let drag=null;
    range.onpointerdown=e=>{
      if(e.button!==0 || drag)return;
      e.preventDefault();
      range.focus();
      range.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,y:e.clientY,db:trims[bank],bank};
    };
    range.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId || drag.bank!==bank)return;
      drag.db=Math.min(0,Math.max(-60,drag.db+(drag.y-e.clientY)*(e.shiftKey?.05:.4)));
      drag.y=e.clientY;
      change('db',Math.round(drag.db*2)/2);
    };
    range.onpointercancel=range.onpointerup=range.onlostpointercapture=e=>{
      if(drag?.id===e.pointerId)drag=null;
    };
    keys.forEach((key,i)=>{
      key.title=i<3?'Recall level on the same browser output':['Check mono compatibility','Reduce by 20 dB','Silence this monitor mix'][i-3];
      key.onclick=()=>change(i<3?'bank':['mono','dim','mute'][i-3],i);
    });
    refresh=()=>{
      range.value=trims[bank];
      range.setAttribute('aria-valuetext',trims[bank]+' dB');
      el.style.setProperty('--angle',(136+trims[bank]*272/60)+'deg');
      el.querySelector('output').textContent=mute?'MUTED':(trims[bank]-(dim?20:0)).toFixed(1)+' dB';
      keys.forEach((key,i)=>key.setAttribute('aria-pressed',String(i<3?bank===i:[mono,dim,mute][i-3])));
    };
    refresh();host.append(el);
  }
  return {settings,change,connect,mount};
}
