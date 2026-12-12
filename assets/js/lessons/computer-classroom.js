(() => {
  const panel = document.querySelector('#trip-panel');
  const note = document.querySelector('#trip-note');
  const game = document.querySelector('.game');
  const stations = document.querySelectorAll('[data-trip]');
  const pixels = Array(36).fill('white');
  let color = 'coral', angle = 80, left = 0, right = 0, lit = false;
  let sound, kit;
  const refresh=()=>document.dispatchEvent(new Event('classroom-model-change'));
  function button(parent, label, action) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
    return b;
  }
  function music(surface, drums) {
    const names = drums ? ['Kick','Snare','Hi-hat'] : ['Do','Re','Mi','Fa','Sol'];
    surface.classList.add(drums ? 'kit' : 'keys');
    names.forEach((name,i) => button(surface,name,async () => {
      surface.dataset.note=i;refresh();
      try {
        sound ??= new AudioContext();
        const ctx = sound;
        await ctx.resume();
        if (!surface.isConnected || ctx !== sound) return;
        if (drums) {
          kit ??= DrumEngine.create(ctx,ctx.destination);
          kit.hit(['kick','snare','hat'][i],ctx.currentTime,.65);
        } else {
          const tone=ctx.createOscillator(), gain=ctx.createGain(), t=ctx.currentTime;
          tone.frequency.value=[262,294,330,349,392][i];
          tone.type='triangle';
          gain.gain.setValueAtTime(.001,t);
          gain.gain.exponentialRampToValueAtTime(.18,t+.015);
          gain.gain.exponentialRampToValueAtTime(.001,t+.55);
          tone.connect(gain).connect(ctx.destination);
          tone.onended=()=>{tone.disconnect();gain.disconnect()};
          tone.start(t);tone.stop(t+.56);
        }
      } catch {if(surface.isConnected) note.textContent='Sound is unavailable on this device.'}
    }));
  }
  async function globe(surface) {
    surface.innerHTML='<div class="stand"><canvas width="288" height="288" aria-label="World globe"></canvas></div><div class="turns"></div><small>Land shapes from Natural Earth · 1:50 million · public domain</small>';
    const ball=surface.querySelector('canvas'), ctx=ball.getContext('2d');
    let world;
    function draw(){
      const projection=EarthEngine.projection('globe',{rotate:[angle,-12,-23],scale:143,translate:[144,144]});
      ctx.clearRect(0,0,288,288);
      ctx.beginPath();EarthEngine.path(projection,world.land,ctx);ctx.fillStyle='#91bd72';ctx.fill();
      const shading=ctx.createRadialGradient(95,80,30,150,130,162);
      shading.addColorStop(0,'#ffffff32');shading.addColorStop(.74,'#ffffff00');shading.addColorStop(1,'#092a4380');
      ctx.fillStyle=shading;ctx.fillRect(0,0,288,288);
    }
    try {world=await EarthEngine.load()} catch {if(surface.isConnected)note.textContent='The globe map could not load. Open the globe again to retry.';return}
    if(!surface.isConnected)return;
    draw();
    const turn=delta=>{angle=(angle+delta)%360;draw();refresh()};
    button(surface.querySelector('.turns'),'← Turn',()=>turn(-24));
    button(surface.querySelector('.turns'),'Turn →',()=>turn(24));
    let x;
    ball.onpointerdown=e=>{ball.setPointerCapture(e.pointerId);x=e.clientX};
    ball.onpointermove=e=>{if(ball.hasPointerCapture(e.pointerId)){turn((e.clientX-x)*.8);x=e.clientX}};
  }
  function art(surface){
    surface.innerHTML='<div class="paints"></div><div class="paper"></div>';
    const palette=surface.firstChild, paper=surface.lastChild;
    for(const ink of ['coral','gold','seagreen','steelblue','white']){
      const swatch=button(palette,ink==='white'?'Erase':({coral:'Red',gold:'Gold',seagreen:'Green',steelblue:'Blue'})[ink],()=>{
        color=ink;
        for(const b of palette.children)b.setAttribute('aria-pressed',String(b===swatch));
      });
      swatch.style.borderBottomColor=ink;
      swatch.setAttribute('aria-pressed',String(ink===color));
    }
    pixels.forEach((value,i)=>{
      const cell=button(paper,'',()=>{pixels[i]=color;paint()});
      function paint(){cell.style.background=pixels[i];cell.setAttribute('aria-label','Row '+(1+Math.floor(i/6))+', square '+(1+i%6)+', '+pixels[i])}
      paint();
    });
  }
  function scale(surface){
    surface.innerHTML='<div class="scale-beam"><b></b><b></b></div><div class="scale-foot">▲</div><output></output><div class="weights"></div>';
    const beam=surface.firstChild, controls=surface.lastChild;
    function update(){
      beam.style.transform='rotate('+Math.max(-14,Math.min(14,(right-left)*4))+'deg)';
      beam.firstChild.textContent='■'.repeat(left);beam.lastChild.textContent='■'.repeat(right);
      surface.querySelector('output').textContent=left+' and '+right+' · '+(left===right?'Level!':left>right?'Left is heavier':'Right is heavier');
      controls.children[0].disabled=left===6;controls.children[1].disabled=right===6;
    }
    button(controls,'Add left',()=>{left++;update()});button(controls,'Add right',()=>{right++;update()});
    button(controls,'Empty',()=>{left=right=0;update()});update();
  }
  function circuit(surface){
    surface.innerHTML='<div class="wire"><b aria-hidden="true">💡</b><span>− ▰ +</span><i></i></div>';
    const toggle=button(surface,'',()=>{lit=!lit;update()});
    function update(){surface.classList.toggle('lit',lit);toggle.textContent=lit?'Open switch':'Close switch';note.textContent=lit?'The loop is shut. The bulb is on!':'The loop has a gap. The bulb is off.'}
    update();
  }
  const activities={drum:s=>music(s,true),piano:s=>music(s,false),globe,easel:art,balance:scale,lamp:circuit};
  function select(selected){
    if(sound){sound.close().catch(()=>{});sound=null;kit=null}
    panel.replaceChildren();
    document.dispatchEvent(new Event('classroom-station-change'));
    stations.forEach(b=>b.setAttribute('aria-pressed',String(b===selected)));
    game.hidden=Boolean(selected);
    document.querySelector('.signal').hidden=game.hidden;
    document.dispatchEvent(new Event('garden-visibility'));
    note.textContent=selected?.dataset.hint || 'Back at the window.';
    if(!selected){
      game.scrollIntoView({block:'nearest'});
      return;
    }
    const surface=document.createElement('div');
    surface.className='worktable';
    surface.setAttribute('role','group');surface.setAttribute('aria-label',selected.textContent.trim());
    surface.dataset.station=selected.dataset.trip;
    panel.append(surface);activities[selected.dataset.trip](surface);
    document.dispatchEvent(new Event('classroom-station-change'));
    button(panel,'◀ Garden',()=>{select(null);selected.focus({preventScroll:true})});
    note.scrollIntoView({block:'nearest'});
  }
  window.classroomModelState=()=>({pixels,angle,left,right,lit});
  window.turnClassroomGlobe=delta=>{angle=(angle+delta)%360;refresh()};
  panel.addEventListener('click',refresh);
  stations.forEach(b=>b.onclick=()=>select(b.getAttribute('aria-pressed')==='true'?null:b));
})();
