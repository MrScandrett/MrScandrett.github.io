// Drive, Hardware lab and Arcade modes for the NXT Robot Lab. Every action goes through the same
// interpreter as Blocks (finite encoder moves, power ≤ 60%, ≤ 720° per move, readiness check on a
// real brick), so these modes can't ask the NXT for anything a program couldn't.
import {num} from './program.mjs';
import {SPEC,motorModel,touchModel,lightModel,SURFACES,soundModel,A_WEIGHT,ultrasonicModel,TARGETS,linkModel,LINKS,lcdLines,toneModel,turnDegrees,travelMm} from './hardware.mjs';
const $=id=>document.getElementById(id);
const NO_SENSORS={touch:0,sound:0,light:0,ultrasonic:0,touch2:0};
const program=steps=>({version:2,sensors:{...NO_SENSORS},steps});
const typing=el=>el?.closest?.('input,select,textarea,[contenteditable],.blocklyWidgetDiv');
const KEYS={ArrowUp:'forward',w:'forward',ArrowDown:'backward',s:'backward',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
const LABEL={forward:'Drive forward',backward:'Drive backward',left:'Spin left',right:'Spin right'};

export function setupExtras(h){
 const app=document.querySelector('.nxt-app');
 const modes=['drive','hardware','arcade'];
 const kinds={drive:['Drive','REMOTE DRIVING'],hardware:['Hardware lab','SENSOR & MOTOR BENCH'],arcade:['Arcade','ROBOT GAMES']};
 let mode=null,held=null,driving=false;

 /* ---------- modes ---------- */
 function setMode(next){
  if(next&&h.getBusy())return;
  if(next)h.studio.useSequence();
  mode=next;held=null;
  for(const m of modes){$(m+'-controls').hidden=m!==next;$('mode-'+m).setAttribute('aria-pressed',String(m===next));}
  if(next){$('sequence-controls').hidden=true;$('blocks-controls').hidden=true;$('mode-sequence').setAttribute('aria-pressed','false');$('mode-blocks').setAttribute('aria-pressed','false');}
  app.dataset.nxtMode=next||'';
  const [title,kind]=next?kinds[next]:[ 'Program',app.classList.contains('nxt-block-mode')?'BLOCK EDITOR':'SEQUENCE EDITOR'];
  $('program-heading').textContent=title;$('editor-kind').textContent=kind;
  if(next!=='arcade')endGame();
  if(next==='hardware')renderInstrument();else stopTone();
 }
 for(const m of modes)$('mode-'+m).addEventListener('click',()=>setMode(m));
 for(const id of ['mode-sequence','mode-blocks'])$(id).addEventListener('click',()=>{if(!h.getBusy())setMode(null);});

 /* ---------- driving: one finite encoder move per press ---------- */
 function moveProgram(dir){
  const p=h.getPower(),size=Number($('drive-size').value),turn=Number($('drive-turn').value);
  if(dir==='motorA'||dir==='motorA-back')return program([{type:'motor',port:0,power:num(dir==='motorA'?p:-p),degrees:num(90)}]);
  const l=dir==='left'||dir==='backward'?-p:p,r=dir==='right'||dir==='backward'?-p:p;
  return program([{type:'drive',left:num(l),right:num(r),degrees:num(dir==='left'||dir==='right'?turn:size)}]);
 }
 function describe(dir){
  const size=Number($('drive-size').value),turn=Number($('drive-turn').value);
  if(dir.startsWith('motorA'))return `Motor A ${dir==='motorA'?'forward':'reverse'} 90°`;
  if(dir==='left'||dir==='right')return `${LABEL[dir]} ${turn}° motor ≈ ${Math.round(turn*56/120)}° robot turn`;
  return `${LABEL[dir]} ${size}° motor ≈ ${travelMm(size)} mm`;
 }
 async function drive(dir){
  if(driving||h.getBusy())return false;
  driving=true;
  try{
   const before=h.getToken();
   await h.run(moveProgram(dir));
   const ran=h.getToken()!==before&&/^Program complete/.test($('progress').textContent);
   if(ran){$('drive-last').textContent=`${h.getConnection()?'Real NXT':'Simulator'} · ${describe(dir)} · power ${h.getPower()}%`;moved(dir);}
   return ran;
  }finally{driving=false;}
 }
 async function hold(dir){
  held=dir;
  while(held===dir){if(!await drive(dir)){held=null;break;}}
 }
 const release=()=>{held=null;};
 function wirePad(root){
  for(const b of root.querySelectorAll('[data-drive]')){
   b.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button>0)return;e.preventDefault();h.studio.unlockAudio();hold(b.dataset.drive);});
   b.addEventListener('click',e=>{if(e.detail===0)drive(b.dataset.drive);}); // keyboard Enter / Space
   b.addEventListener('contextmenu',e=>e.preventDefault());
  }
 }
 wirePad($('drive-controls'));
 for(const ev of ['pointerup','pointercancel','blur'])window.addEventListener(ev,release);
 $('stop').addEventListener('click',release);
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){release();return;}
  const dir=KEYS[e.key.length===1?e.key.toLowerCase():e.key];
  if(!dir||e.ctrlKey||e.metaKey||e.altKey||typing(e.target))return;
  if(!(mode==='drive'||(mode==='arcade'&&game?.kind==='targets')))return;
  e.preventDefault();if(e.repeat)return;h.studio.unlockAudio();hold(dir);
 });
 window.addEventListener('keyup',e=>{if(KEYS[e.key.length===1?e.key.toLowerCase():e.key])release();});
 $('drive-controller').onchange=()=>{const swipe=$('drive-controller').value==='swipe';$('drive-swipe').hidden=!swipe;$('drive-pad').hidden=swipe;};
 let origin=null;
 const pad=$('drive-swipe');
 pad.onpointerdown=e=>{if(!e.isPrimary)return;origin=[e.clientX,e.clientY];pad.setPointerCapture(e.pointerId);};
 pad.onpointercancel=()=>{origin=null;};
 pad.onpointerup=e=>{if(!origin||!e.isPrimary)return;const dx=e.clientX-origin[0],dy=e.clientY-origin[1];origin=null;if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;h.studio.unlockAudio();drive(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'backward':'forward'));};
 function updateDriveHelp(){
  const size=Number($('drive-size').value),turn=Number($('drive-turn').value);
  $('drive-math').textContent=`Wheel travel = π × 56 mm × ${size}° ÷ 360° ≈ ${travelMm(size)} mm. A point turn needs robot angle × 120 ÷ 56 on each wheel: ${turnDegrees(Math.round(turn*56/120))}° motor for ${Math.round(turn*56/120)}°.`;
 }
 $('drive-size').onchange=$('drive-turn').onchange=updateDriveHelp;updateDriveHelp();
 $('drive-beep').onclick=()=>beep(880,250);

 /* ---------- tones on the brick, or this computer when no NXT is connected ---------- */
 async function beep(hz,ms){
  h.studio.unlockAudio();
  if(h.getConnection()&&!h.getBusy()){try{await h.studio.brick(h.getToken()).tone(hz,ms);return 'brick';}catch(e){h.status('Tone not confirmed by the brick: '+e.message);}}
  h.studio.playTone(hz,ms);return 'computer';
 }

 /* ---------- Hardware lab ---------- */
 const lcd=$('hw-lcd'),lc=lcd.getContext('2d');
 let screen={lines:[],bar:null,spin:0},angle=0,toneStop=null;
 function stopTone(){toneStop?.();toneStop=null;}
 function draw(dt=0){
  angle=(angle+screen.spin*dt)%360;
  lc.fillStyle='#b5c99a';lc.fillRect(0,0,100,64);
  lc.fillStyle='#1c2414';lc.font='8px monospace';lc.textBaseline='top';
  screen.lines.forEach((line,row)=>{for(let i=0;i<line.length;i++)lc.fillText(line[i],i*6+1,row*8);});
  // Threshold to 1-bit pixels, the way the NXT's monochrome LCD shows everything.
  const img=lc.getImageData(0,0,100,64),d=img.data;
  for(let i=0;i<d.length;i+=4){const on=d[i+1]<130;d[i]=on?28:181;d[i+1]=on?36:201;d[i+2]=on?20:154;}
  lc.putImageData(img,0,0);
  lc.fillStyle='#1c2414';
  if(screen.bar!=null){lc.strokeStyle='#1c2414';lc.lineWidth=1;lc.strokeRect(2.5,55.5,95,7);lc.fillRect(4,57,Math.round(92*Math.max(0,Math.min(1,screen.bar))),4);}
  if(screen.spin){const cx=86,cy=12,r=9;lc.beginPath();lc.arc(cx,cy,r,0,Math.PI*2);lc.strokeStyle='#1c2414';lc.stroke();const a=angle*Math.PI/180;lc.beginPath();lc.moveTo(cx,cy);lc.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);lc.stroke();}
 }
 SimKit.loop(dt=>{if(mode==='hardware')draw(dt);},{el:lcd,maxDt:.1});
 function show(lines,{bar=null,spin=0,readout}={}){screen={lines:lcdLines(lines.join('\n')),bar,spin};$('hw-readout').textContent=readout;draw();}
 const inputs=$('hw-inputs');
 function control(label,el,suffix=''){const wrap=document.createElement('label');const out=document.createElement('output');wrap.append(label+' ',out,el);inputs.append(wrap);const paint=()=>{out.textContent=el.type==='checkbox'||el.tagName==='SELECT'?'':el.value+suffix;};el.addEventListener('input',paint);paint();return el;}
 function range(label,min,max,step,value,suffix){const el=document.createElement('input');Object.assign(el,{type:'range',min,max,step,value});return control(label,el,suffix);}
 function select(label,options,value){const el=document.createElement('select');for(const [v,t] of options)el.add(new Option(t,v));el.value=value;return control(label,el);}
 function check(label,checked){const el=document.createElement('input');el.type='checkbox';el.checked=checked;const wrap=document.createElement('label');wrap.className='nxt-check-inline';wrap.append(el,' '+label);inputs.append(wrap);return el;}
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;inputs.append(b);return b;}
 const pad3=(n,w=4)=>String(n).padStart(w);
 const instruments={
  motor:{tip:'The NXT servo motor has a built-in rotation sensor that counts 1° steps (360 per turn). Speed depends on battery voltage and on the load the motor is pushing.',
   limit:`Real NXT: power ±${SPEC.firmwarePowerMax}%, about ${SPEC.motorNoLoadRpm} rpm with no load at 9 V, stalls near ${SPEC.motorStallNcm} N·cm. This lab caps programs at ±${SPEC.labPowerMax}% and ${SPEC.labMoveMax}° per move.`,
   build(){const power=range('Power',-100,100,5,35,'%'),volts=range('Battery',6,9.6,.1,9,' V'),load=range('Load',0,50,1,0,' N·cm');
    const go=()=>{const m=motorModel({power:+power.value,volts:+volts.value,loadNcm:+load.value}),dir=Math.sign(+power.value)||0;
     show(['MOTOR B',`Power ${pad3(power.value)}%`,`Batt  ${(+volts.value).toFixed(1)} V`,`Load  ${pad3(load.value,3)} Ncm`,`Speed ${pad3(m.rpm)} rpm`,`Count ${pad3(dir*m.degPerSec,5)}/s`],{bar:m.rpm/SPEC.motorNoLoadRpm,spin:dir*m.degPerSec,
      readout:m.stalled?`Stalled: ${load.value} N·cm is more than this motor can push at ${power.value}% on ${volts.value} V (stall ≈ ${m.stallNcm} N·cm). A stalled motor draws its highest current, so stop it quickly.`
       :`${m.rpm} rpm = ${m.degPerSec}° per second, so the encoder counts ${m.degPerSec} steps each second. The lab's longest move (720°) would take about ${m.longestMoveSec} s.${m.labLimited?` Above ${SPEC.labPowerMax}% is allowed by the brick but not by this lab.`:''} Weaker batteries mean a slower robot at the same power, which is why calibrated turns drift as batteries run down.`});};
    for(const el of [power,volts,load])el.addEventListener('input',go);go();}},
  touch:{tip:'The touch sensor is a switch. The brick reads a voltage (raw 0–1023) and turns it into pressed (1) or released (0).',
   limit:'Real NXT: one touch sensor per input port. It reports pressed or not pressed, never how hard.',
   build(){let pressed=false,count=0;const b=button('Press and hold the sensor',()=>{});b.className='nxt-touch-button';
    const set=p=>{if(p&&!pressed)count++;pressed=p;b.setAttribute('aria-pressed',String(p));const t=touchModel(p);show(['TOUCH  port 1',`Raw   ${pad3(t.raw)}`,`Value ${t.value}`,'',`Bumps ${count}`],{bar:p?1:0,readout:`${p?'Pressed':'Released'} · raw ${t.raw} → value ${t.value}. Counting a bump means waiting for released → pressed: holding the button down still counts once (${count} so far).`});};
    b.onpointerdown=e=>{e.preventDefault();set(true);};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>{if(pressed)set(false);};
    b.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();set(true);}};b.onkeyup=e=>{if(e.key===' '||e.key==='Enter')set(false);};
    button('Reset count',()=>{count=0;set(false);});set(false);}},
  light:{tip:'The light sensor shines a red LED (the floodlight) and measures how much comes back. It reads brightness, not color.',
   limit:'Real NXT: 0–100% brightness only. Red and yellow look as bright as white under the red floodlight. The NXT 2.0 color sensor is a different part.',
   build(){const surface=select('Surface',Object.entries(SURFACES).map(([k,v])=>[k,v.label]),'white'),flood=check('Floodlight on (reflected light)',true),ambient=range('Room light',0,100,5,30,'%'),height=range('Height above surface',1,40,1,8,' mm');
    const go=()=>{const opts={floodlight:flood.checked,ambient:+ambient.value,heightMm:+height.value},r=lightModel({...opts,surface:surface.value}),black=lightModel({...opts,surface:'black'}).percent,white=lightModel({...opts,surface:'white'}).percent,th=Math.round((black+white)/2);
     const colorTrap=['red','yellow'].includes(surface.value)?`${SURFACES[surface.value].label} reads almost like white: the sensor cannot tell colors apart.`:'';
     show(['LIGHT  port 3',flood.checked?'Reflected':'Ambient',`Value ${pad3(r.percent)}%`,'',`Black ${pad3(black)}%`,`White ${pad3(white)}%`,`Thres ${pad3(th)}%`],{bar:r.percent/100,
      readout:`${SURFACES[surface.value].label}: ${r.percent}%. With these settings black tape reads ${black}% and the white mat ${white}%, so a line follower's threshold is (${black} + ${white}) ÷ 2 = ${th}%. ${+height.value>12?'The sensor is high: readings bunch together, so lower it to 5–10 mm. ':''}${flood.checked?'':'With the floodlight off the sensor only measures room light. '}${colorTrap}`});};
    for(const el of [surface,flood,ambient,height])el.addEventListener('input',go);go();}},
  sound:{tip:'The sound sensor measures loudness up to about 90 dB. dBA mode weights frequencies the way human ears hear them. It cannot understand words.',
   limit:'Real NXT: loudness only (0–100%), no pitch and no recording. Quiet rooms read a few percent; shouting close by reaches 100%.',
   build(){const preset=select('Sound source',[['35','Whisper (35 dB)'],['60','Talking (60 dB)'],['75','Music (75 dB)'],['85','Clap (85 dB)'],['95','Shout (95 dB)']],'60'),
    level=range('Level 30 cm away',30,110,1,60,' dB'),dist=range('Distance',.1,5,.1,.3,' m'),hz=select('Pitch',Object.keys(A_WEIGHT).map(f=>[f,f+' Hz']),'1000'),w=select('Mode',[['dBA','dBA (like ears)'],['dB','dB (all sound)']],'dBA');
    preset.addEventListener('input',()=>{level.value=preset.value;level.dispatchEvent(new Event('input'));});
    const go=()=>{const s=soundModel({sourceDb:+level.value,distanceM:+dist.value,hz:+hz.value,weighting:w.value});
     show(['SOUND  port 2',w.value,`At sensor ${pad3(s.db,3)}dB`,`Value ${pad3(s.percent)}%`],{bar:s.percent/100,
      readout:`${s.db} dB reaches the sensor (every doubling of distance loses 6 dB)${w.value==='dBA'?`; A-weighting at ${hz.value} Hz makes it ${s.weightedDb} dBA`:''}. Reading: ${s.percent}%.${s.saturated?' The sensor is at its 90 dB ceiling: anything louder still reads 100%.':''} A clap trigger needs a threshold above the room's normal reading.`});};
    for(const el of [level,dist,hz,w])el.addEventListener('input',go);go();}},
  ultrasonic:{tip:'The ultrasonic sensor sends a click of sound and times the echo, like a bat. It reports the distance to the first thing that echoes back.',
   limit:`Real NXT: 0–${SPEC.ultrasonicMaxCm} cm, about ±${SPEC.ultrasonicAccuracyCm} cm, one object at a time. ${SPEC.ultrasonicMaxCm} means "no echo heard".`,
   build(){const target=select('Object',Object.entries(TARGETS).map(([k,v])=>[k,v.label]),'wall'),dist=range('Distance',1,300,1,50,' cm'),off=range('Off to the side',-45,45,1,0,'°'),tilt=range('Surface tilt',0,80,5,0,'°');
    let jitter=0;
    const go=()=>{const u=ultrasonicModel({distanceCm:+dist.value,offAxisDeg:+off.value,tiltDeg:+tilt.value,target:target.value,jitter});
     show(['ULTRASONIC port 4',`Dist ${pad3(u.reading)} cm`,u.echo?'Echo: yes':'Echo: none','',`True ${pad3(dist.value)} cm`],{bar:u.reading/255,
      readout:u.echo?`Reads ${u.reading} cm for an object really ${dist.value} cm away (${u.why}). Ping again: the reading wobbles by a few centimetres.`:`Reads 255: ${u.why}. Programs should treat 255 as "nothing seen", not as 2.5 metres of open floor.`});};
    for(const el of [target,dist,off,tilt])el.addEventListener('input',go);
    button('Ping again',()=>{jitter=Math.random()*2-1;go();});go();}},
  link:{tip:'Live control means the browser sends a command and waits for the brick to answer. Every round trip costs time, and the robot keeps moving meanwhile.',
   limit:'Real NXT: Bluetooth Classic adds about 30 ms each time the radio switches between sending and listening. A compiled .rxe program reads its sensors on the brick itself.',
   build(){const link=select('Connection',Object.entries(LINKS).map(([k,v])=>[k,v.label]),'bluetooth'),cmds=range('Commands per decision',1,4,1,2,''),speed=range('Robot speed',50,300,10,150,' mm/s');
    const go=()=>{const m=linkModel({link:link.value,commandsPerCycle:+cmds.value,speedMmS:+speed.value});
     show(['LINK TIMING',LINKS[link.value].label.slice(0,16),`Cycle ${pad3(m.cycleMs)} ms`,`Rate ${pad3(m.decisionsPerSec,5)}/s`,`Moves ${pad3(m.mmPerDecision,5)}mm`],{bar:Math.min(1,m.mmPerDecision/40),
      readout:`${m.decisionsPerSec} decisions per second. At ${speed.value} mm/s the robot rolls ${m.mmPerDecision} mm between decisions; the practice line is 18 mm wide, so ${m.mmPerDecision>=18?'it can cross the whole line before noticing. Slow down or compile an .rxe.':m.mmPerDecision>=9?'it only gets one or two looks at the line each time it crosses. Slowing down helps.':'it gets several looks at the line and can steer in time.'} (Read light + set motors = 2 commands.)`});};
    for(const el of [link,cmds,speed])el.addEventListener('input',go);go();}},
  brick:{tip:'Inside the brick: a 32-bit ARM7 processor at 48 MHz with 64 KB of RAM and 256 KB of flash, an 8-bit helper chip for the motors and sensors, a 100 × 64 pixel black-and-white screen, four buttons and a small speaker.',
   limit:`Real NXT: the screen fits 8 lines of 16 characters; the speaker plays tones from ${SPEC.toneMinHz} to ${SPEC.toneMaxHz} Hz. Programs in this lab keep tones at ${SPEC.labToneMaxHz} Hz or below.`,
   build(){const text=document.createElement('textarea');text.rows=4;text.value='HELLO, NXT!\nPress orange to\nstart.';text.setAttribute('aria-label','Text for the NXT screen');const tl=document.createElement('label');tl.append('Screen text',text);inputs.append(tl);
    const hz=range('Tone',200,14000,10,440,' Hz');
    const go=()=>{const lines=text.value.split('\n'),shown=lcdLines(text.value),cut=lines.length>8||lines.some(l=>l.length>16),t=toneModel(+hz.value);
     show(shown,{readout:`${shown.length} of 8 lines used.${cut?' Some text did not fit: each line holds 16 characters and the screen holds 8 lines.':''} Tone ${t.hz} Hz: ${t.labAllows?'fine for lab programs':'the brick can play it, but lab programs stop at 2000 Hz'}.`});};
    text.addEventListener('input',go);hz.addEventListener('input',go);
    button('Play tone',()=>{h.studio.unlockAudio();h.studio.playTone(+hz.value,400);});go();}},
 };
 function renderInstrument(){
  stopTone();inputs.replaceChildren();const ins=instruments[$('hw-instrument').value];
  $('hw-tip').textContent=ins.tip;$('hw-limit').textContent=ins.limit;ins.build();
 }
 $('hw-instrument').onchange=renderInstrument;

 /* ---------- Arcade ---------- */
 let game=null;
 const TARGET_SPOTS=[[0,-264],[-176,-264],[-176,-88]];
 const NOTES=[['left','◀',523,'Left arrow'],['enter','●',659,'Orange enter'],['right','▶',784,'Right arrow'],['back','■',392,'Dark grey back']];
 function rules(){
  $('arcade-rules').textContent=$('arcade-game').value==='targets'
   ?'Drive to the three numbered targets in order using medium moves and 90° turns (or your own sizes). Fewer moves is better. On a real NXT the mat shows the estimated position: check where the robot really is!'
   :'The brick plays a tune on its speaker. Press its buttons back in the same order. Five rounds. With an NXT connected, the tune plays on the real brick.';
 }
 function endGame(){if(game)game.version++;game=null;$('arcade-pad').replaceChildren();$('arcade-score').textContent='';$('arcade-start').textContent='Start game';rules();}
 $('arcade-game').onchange=()=>endGame();
 function moved(){if(game?.kind==='targets'){game.moves++;score();}}
 function score(){
  if(game?.kind!=='targets')return;
  const done=game.got;
  $('arcade-score').textContent=done===TARGET_SPOTS.length?`All three targets in ${game.moves} moves and ${((performance.now()-game.start)/1000).toFixed(0)} s. Can a teammate do it in fewer?`:`Targets ${done} / ${TARGET_SPOTS.length} · moves ${game.moves}`;
 }
 $('arcade-start').onclick=()=>{
  if(h.getBusy())return;
  h.studio.unlockAudio();const kind=$('arcade-game').value,version=(game?.version||0)+1;endGame();
  game={kind,version,moves:0,got:0,start:performance.now(),pattern:[],answer:0,listening:false};
  $('arcade-start').textContent='Restart game';
  if(kind==='targets'){h.resetMat();
   const box=document.createElement('div');box.className='nxt-dpad';box.innerHTML='<button type="button" data-drive="forward" aria-label="Drive forward">↑</button><button type="button" data-drive="left" aria-label="Spin left">↶</button><button type="button" data-drive="backward" aria-label="Drive backward">↓</button><button type="button" data-drive="right" aria-label="Spin right">↷</button>';
   $('arcade-pad').append(box);wirePad(box);score();
  }else{
   const brick=document.createElement('div');brick.className='nxt-brick-buttons';brick.setAttribute('role','group');brick.setAttribute('aria-label','NXT buttons');
   NOTES.forEach(([key,glyph,,label],i)=>{const b=document.createElement('button');b.type='button';b.dataset.key=key;b.textContent=glyph;b.setAttribute('aria-label',label);b.onclick=()=>answer(i);brick.append(b);});
   $('arcade-pad').append(brick);echoRound();
  }
 };
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function echoRound(){
  const g=game;g.pattern.push(Math.floor(Math.random()*NOTES.length));g.answer=0;g.listening=false;$('arcade-pad').inert=true;
  $('arcade-score').textContent='Listen…';await wait(500);
  let where='computer';
  for(const i of g.pattern){if(g!==game)return;const b=$('arcade-pad').querySelectorAll('button')[i];b.classList.add('lit');where=await beep(NOTES[i][2],350);await wait(450);b.classList.remove('lit');await wait(120);}
  if(g!==game)return;g.listening=true;$('arcade-pad').inert=false;$('arcade-pad').querySelector('button').focus();
  $('arcade-score').textContent=`Your turn · round ${g.pattern.length} of 5 (${where==='brick'?'played on the NXT':'played on this computer'})`;
 }
 function answer(i){
  const g=game;if(!g?.listening)return;beep(NOTES[i][2],180);
  if(g.pattern[g.answer++]!==i){g.listening=false;$('arcade-score').textContent=`Not quite: that was ${NOTES[g.pattern[g.answer-1]][3].toLowerCase()}. Rounds completed: ${g.pattern.length-1}. Press Restart game.`;return;}
  if(g.answer===g.pattern.length){g.listening=false;if(g.pattern.length<5)setTimeout(()=>echoRound(),400);else $('arcade-score').textContent='Perfect recall: all five rounds!';}
 }
 function drawMat(c,scale){
  if(game?.kind!=='targets')return;
  const pose=h.getPose();
  TARGET_SPOTS.forEach(([x,y],i)=>{
   if(i===game.got&&Math.hypot(pose.x-x,pose.y-y)<45){game.got++;beep(1047,150);score();}
   const got=i<game.got,next=i===game.got;
   c.save();c.translate(x,y);c.globalAlpha=got?.35:1;c.lineWidth=(next?5:3)/scale;c.strokeStyle=next?'#df681d':'#7a8b84';c.fillStyle=next?'#ffe3cc':'#eef2ef';
   c.beginPath();c.arc(0,0,40,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.arc(0,0,20,0,Math.PI*2);c.stroke();
   c.fillStyle=next?'#8a3a0c':'#4b5a53';c.font=`bold ${Math.round(Math.min(34,15/scale))}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(got?'✓':String(i+1),0,1);c.restore();
  });
 }
 rules();

 function sync(busy){
  // Pad buttons stay enabled: a disabled button would swallow the pointerup that ends a held move.
  for(const id of ['mode-drive','mode-hardware','mode-arcade','arcade-start','arcade-game','drive-size','drive-turn','drive-beep','drive-controller'])$(id).disabled=busy;
  $('drive-target').textContent=h.getConnection()?'Driving the real NXT. Each press is one finite encoder move and the brick brakes between moves. Tick the readiness check first.':'Driving the simulator. Connect an NXT to drive the real robot.';
 }
 return {sync,drawMat,mode:()=>mode};
}
