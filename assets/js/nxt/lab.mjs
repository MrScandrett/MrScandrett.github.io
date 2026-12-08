import {motor,u16,validateProject} from './protocol.mjs';
import {Connection} from './connection.mjs';
import {drawRover} from './art.mjs';
import {setupAdvanced} from './studio.mjs';
import {drawWorld,predictSequencePath,sensorGeometry,setCourse,getCourse} from './world.mjs';
import {setupExtras} from './extras.mjs';
import {travelMm} from './hardware.mjs';
import {BLOCK_META,blockIconSvg,categoryIconSvg,startBlockSvg,loopIconSvg} from './nxt-g-icons.mjs';
const $=id=>document.getElementById(id);
const names={forward:'Drive forward',backward:'Drive backward',left:'Spin left',right:'Spin right',motorA:'Motor A',tone:'Play tone',wait:'Wait',touch:'Wait for touch'};
const starters={
  hello:{version:1,repeat:1,steps:[{type:'forward',value:180},{type:'tone',value:440},{type:'backward',value:180}]},
  square:{version:1,repeat:4,steps:[{type:'forward',value:360},{type:'right',value:193}]},
  touch:{version:1,repeat:1,steps:[{type:'touch',value:10},{type:'forward',value:180},{type:'tone',value:660}]},
  delivery:{version:1,repeat:1,steps:[{type:'forward',value:360},{type:'tone',value:523},{type:'right',value:193},{type:'forward',value:180},{type:'tone',value:659}]},
  zigzag:{version:1,repeat:2,steps:[{type:'forward',value:180},{type:'left',value:96},{type:'forward',value:180},{type:'right',value:96}]},
  lift:{version:1,repeat:1,steps:[{type:'forward',value:180},{type:'motorA',value:90},{type:'backward',value:180},{type:'motorA',value:90},{type:'tone',value:440}]},
};
const starterTabs={
  hello:'Hello, robot.rbt',
  square:'Square experiment.rbt',
  touch:'Touch to go.rbt',
  delivery:'Delivery & horn.rbt',
  zigzag:'Zigzag patrol.rbt',
  lift:'Attach & lift.rbt',
};
let project=structuredClone(starters.hello),connection=null,running=false,connecting=false,stopping=false,generation=0,trail=[],pose={x:0,y:0,a:-Math.PI/2},motion=null;
let studio,extras,selectedIndex=0,activeCategory='all',currentTab=starterTabs.hello;
const undoStack=[],redoStack=[];
const defaultValue=type=>type==='tone'?440:type==='touch'?10:type==='wait'?1:180;
const encoders=[0,0,0];
const NOTE_NAMES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
function noteName(hz){
  const midi=Math.round(69+12*Math.log2(Math.max(50,hz)/440));
  return NOTE_NAMES[((midi%12)+12)%12]+(Math.floor(midi/12)-1);
}
function calcMathLabel(s,power){
  if(s.type==='forward'||s.type==='backward')return `≈ ${travelMm(s.value)} mm · ${(s.value/(power*8)).toFixed(1)} s`;
  if(s.type==='left'||s.type==='right')return `≈ ${Math.round(s.value*56/120)}° turn · ${(s.value/(power*8)).toFixed(1)} s`;
  if(s.type==='motorA')return `${(s.value/360).toFixed(2)} rev · ${(s.value/(power*8)).toFixed(1)} s`;
  if(s.type==='tone')return `≈ ${noteName(s.value)} · 0.3 s`;
  if(s.type==='wait')return `Delay ${s.value}.0 s`;
  return `Max wait ${s.value}.0 s`;
}
function snapshot(){return {project:structuredClone(project),selectedIndex,currentTab};}
function pushHistory(){
  undoStack.push(snapshot());
  if(undoStack.length>40)undoStack.shift();
  redoStack.length=0;
}
function applySnapshot(snap){
  project=validateProject(structuredClone(snap.project));
  selectedIndex=Math.max(0,Math.min(project.steps.length-1,snap.selectedIndex));
  currentTab=snap.currentTab;
  persist();render();
}
try {const saved=localStorage.getItem('nxt-lab-v1');if(saved){project=validateProject(JSON.parse(saved));currentTab='Saved project.rbt';}}catch{$('save-note').textContent='Could not restore a saved project. Use Save project to keep a file copy.';}
const logLines=[];
function log(bytes){logLines.push(Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(' '));$('log').textContent=logLines.slice(-18).join('\n');}
function status(s){$('status').textContent=s;}
function persist(){try{localStorage.setItem('nxt-lab-v1',JSON.stringify(project));}catch{$('save-note').textContent='Browser storage unavailable. Use Save project to keep a file copy.';}}
function code(){ $('code').textContent=`repeat ${project.repeat} times:\n`+project.steps.map((s,i)=>`  ${i+1}. ${names[s.type]} ${s.value}${['wait','touch'].includes(s.type)?' seconds':s.type==='tone'?' Hz (0.3 s)':' motor degrees'}`).join('\n'); }
function clearDropMarkers(){document.querySelectorAll('#steps .drop-before').forEach(el=>el.classList.remove('drop-before'));$('steps').classList.remove('drop-ready');}

const SAVE_NOTES={
  sequence:'Tap a palette block or drag onto the beam to insert. Drag blocks on the beam to reorder; drag the rover on the mat (Shift+drag to aim).',
  blocks:'Connect blocks beneath “when Run is pressed.” Use the sensor strip above to test Touch, Sound, Light and Distance without hardware.',
  drive:'Tap or hold arrows / W A S D to drive. Toggle Record moves to capture a route and send it to the Sequence Beam.',
  hardware:'Adjust sliders to test real 2006 NXT sensor & motor limits on the 100 × 64 pixel LCD.',
  arcade:'Pick a challenge and press Start game. Dragging the rover on the mat is disabled during active games.',
};
function syncModeUi(){
  const ex=extras?.mode();
  const blk=studio?.isBlocks();
  const active=ex||(blk?'blocks':'sequence');
  const note=$('save-note');
  if(note&&SAVE_NOTES[active]&&!note.textContent.startsWith('Browser storage')&&!note.textContent.startsWith('Could not restore'))note.textContent=SAVE_NOTES[active];
  const prevToggle=document.querySelector('.nxt-preview-toggle');
  const matCourse=document.querySelector('.nxt-mat-course');
  if(prevToggle)prevToggle.hidden=active!=='sequence';
  if(matCourse)matCourse.hidden=!(active==='blocks'||active==='drive');
}

function sync(){
  const busy=running||connecting||stopping;
  for(const el of document.querySelectorAll('#steps button,#steps input,#palette button,.nxt-g-cat-btn,#repeat,#repeat-dec,#repeat-inc,#nxt-config-fields button,#nxt-config-fields input,#load-starter,#open,#starter,#power,#reset,.nxt-g-controller button:not([data-nxt-ctrl="stop"]),#mat-course,#show-preview'))el.disabled=busy;
  $('run').disabled=busy;
  $('connect-usb').disabled=busy||!!connection;
  $('connect-bt').disabled=busy||!!connection;
  $('disconnect').disabled=busy||!connection;
  if($('seq-undo'))$('seq-undo').disabled=busy||undoStack.length===0;
  if($('seq-redo'))$('seq-redo').disabled=busy||redoStack.length===0;
  for(const b of document.querySelectorAll('[data-edge=true]'))b.disabled=true;
  if(!busy){
    $('repeat-dec').disabled=project.repeat<=1;
    $('repeat-inc').disabled=project.repeat>=8;
  }
  $('run').textContent=connection?'Run on real NXT':'Run in simulator';
  $('mode').textContent=connection?'REAL NXT':'SIMULATOR';
  studio?.sync(busy);
  extras?.sync(busy);
  syncModeUi();
}

function updateLoopChrome(){
  const wrap=$('nxt-loop-wrap');
  wrap.classList.toggle('is-looping',project.repeat>1);
  $('nxt-loop-badge').textContent=`×${project.repeat}`;
  $('nxt-minimap').classList.toggle('is-looping',project.repeat>1);
}

function selectStep(i){
  selectedIndex=Math.max(0,Math.min(project.steps.length-1,i));
  document.querySelectorAll('#steps li').forEach((li,idx)=>li.classList.toggle('selected',idx===selectedIndex));
  document.querySelectorAll('#nxt-minimap button').forEach((b,idx)=>b.classList.toggle('selected',idx===selectedIndex));
  renderConfig();
}

function renderMinimap(){
  const map=$('nxt-minimap');
  map.replaceChildren();
  project.steps.forEach((s,i)=>{
    const meta=BLOCK_META[s.type],b=document.createElement('button');
    b.type='button';
    b.className='nxt-g-mini-tile'+(i===selectedIndex?' selected':'');
    b.dataset.tone=meta.tone;
    b.setAttribute('aria-label',`Select step ${i+1}: ${names[s.type]}`);
    b.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span><b>${meta.port}</b>`;
    b.onclick=()=>{selectStep(i);$('steps').children[i]?.scrollIntoView({behavior:'smooth',inline:'nearest',block:'nearest'});};
    map.append(b);
  });
  updateLoopChrome();
}

function renderConfig(){
  const host=$('nxt-config-fields');
  host.replaceChildren();
  const s=project.steps[selectedIndex];
  if(!s)return;
  const meta=BLOCK_META[s.type];
  const badge=document.createElement('div');
  badge.className='nxt-g-cfg-badge';
  badge.dataset.tone=meta.tone;
  badge.innerHTML=`<span class="nxt-g-cfg-icon">${blockIconSvg(s.type)}</span><div><strong>${meta.panelTitle}</strong><span>Step ${selectedIndex+1} of ${project.steps.length}</span></div>`;

  const col1=document.createElement('div');
  col1.className='nxt-g-cfg-col';
  if(['forward','backward','left','right'].includes(s.type)){
    const portsRow=document.createElement('div');
    portsRow.className='nxt-g-cfg-row';
    portsRow.innerHTML='<span class="nxt-g-cfg-k">Port</span><span class="nxt-g-port-pills"><b>B</b><b>C</b></span>';
    const dirRow=document.createElement('div');
    dirRow.className='nxt-g-cfg-row';
    const dirLabel=document.createElement('span');dirLabel.className='nxt-g-cfg-k';dirLabel.textContent='Direction';
    const dirs=document.createElement('div');dirs.className='nxt-g-dir-group';
    for(const [dir,glyph,title] of [['forward','↑','Drive forward'],['backward','↓','Drive backward'],['left','↶','Spin left'],['right','↷','Spin right']]){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=glyph;btn.title=title;btn.setAttribute('aria-label',title);
      btn.setAttribute('aria-pressed',String(s.type===dir));
      btn.onclick=()=>{if(s.type!==dir){pushHistory();s.type=dir;persist();render();}};
      dirs.append(btn);
    }
    dirRow.append(dirLabel,dirs);
    col1.append(portsRow,dirRow);
  }else if(s.type==='motorA'){
    col1.innerHTML='<div class="nxt-g-cfg-row"><span class="nxt-g-cfg-k">Port</span><span class="nxt-g-port-pills"><b>A</b> Attachment</span></div><div class="nxt-g-cfg-row"><span class="nxt-g-cfg-k">Next</span><span class="nxt-g-cfg-pill">Brake</span></div>';
  }else if(s.type==='tone'){
    const r1=document.createElement('div');r1.className='nxt-g-cfg-row';
    r1.innerHTML='<span class="nxt-g-cfg-k">Action</span><span class="nxt-g-cfg-pill">Tone · 0.3 s</span>';
    const r2=document.createElement('div');r2.className='nxt-g-cfg-row';
    const playBtn=document.createElement('button');playBtn.type='button';playBtn.textContent='♪ Preview tone';
    playBtn.onclick=()=>{studio?.unlockAudio();studio?.playTone(s.value,280);};
    r2.append(playBtn);
    col1.append(r1,r2);
  }else if(s.type==='wait'){
    col1.innerHTML='<div class="nxt-g-cfg-row"><span class="nxt-g-cfg-k">Control</span><span class="nxt-g-cfg-pill">Time delay</span></div><div class="nxt-g-cfg-row"><span class="nxt-g-cfg-k">Limit</span><span>1–10 seconds</span></div>';
  }else if(s.type==='touch'){
    const r1=document.createElement('div');r1.className='nxt-g-cfg-row';
    r1.innerHTML='<span class="nxt-g-cfg-k">Port</span><span class="nxt-g-port-pills"><b>1</b> Touch</span>';
    const r2=document.createElement('label');r2.className='nxt-g-cfg-check';
    const cb=document.createElement('input');cb.type='checkbox';cb.dataset.cfgSimTouch='1';cb.checked=$('sim-touch').checked;
    cb.onchange=()=>{$('sim-touch').checked=cb.checked;};
    r2.append(cb,'Simulated touch pressed');
    col1.append(r1,r2);
  }

  const dupRow=document.createElement('div');dupRow.className='nxt-g-cfg-row';
  const dupBtn=document.createElement('button');dupBtn.type='button';dupBtn.className='nxt-g-cfg-dup';
  dupBtn.textContent='⧉ Duplicate';dupBtn.title='Duplicate selected step';
  dupBtn.disabled=project.steps.length>=40;
  dupBtn.onclick=()=>{
    if(project.steps.length>=40){status('Maximum 40 steps.');return;}
    pushHistory();
    project.steps.splice(selectedIndex+1,0,{...s});
    selectedIndex+=1;
    persist();render();
    $('progress').textContent=`Duplicated step ${selectedIndex}.`;
  };
  const mathPill=document.createElement('span');
  mathPill.className='nxt-g-cfg-math';
  mathPill.dataset.cfgMath='1';
  mathPill.textContent=calcMathLabel(s,Number($('power').value));
  dupRow.append(dupBtn,mathPill);
  col1.append(dupRow);

  const col2=document.createElement('div');
  col2.className='nxt-g-cfg-col';
  if(meta.unit==='°'){
    const pRow=document.createElement('label');pRow.className='nxt-g-cfg-row';
    const pk=document.createElement('span');pk.className='nxt-g-cfg-k';pk.textContent='Power';
    const pRange=document.createElement('input');pRange.type='range';pRange.min='15';pRange.max='60';pRange.value=$('power').value;pRange.dataset.cfgPower='1';pRange.setAttribute('aria-label','Motor power percentage');
    const pOut=document.createElement('output');pOut.dataset.cfgPowerOut='1';pOut.textContent=$('power').value+'%';
    pRange.oninput=()=>{
      $('power').value=pRange.value;$('power-out').value=pRange.value+'%';pOut.textContent=pRange.value+'%';
      mathPill.textContent=calcMathLabel(s,Number(pRange.value));
    };
    pRow.append(pk,pRange,pOut);
    col2.append(pRow);
  }

  const vRow=document.createElement('div');vRow.className='nxt-g-cfg-row';
  const vk=document.createElement('span');vk.className='nxt-g-cfg-k';vk.textContent=meta.unit==='Hz'?'Pitch':meta.unit==='s'?'Timeout':'Duration';
  const vRange=document.createElement('input');vRange.type='range';vRange.min=String(meta.min);vRange.max=String(meta.max);vRange.value=String(s.value);vRange.setAttribute('aria-label',`${meta.panelTitle} slider`);
  const vNum=document.createElement('input');vNum.type='number';vNum.min=String(meta.min);vNum.max=String(meta.max);vNum.value=String(s.value);vNum.setAttribute('aria-label',`${meta.panelTitle} value`);
  const vUnit=document.createElement('span');vUnit.textContent=meta.unit;
  const applyVal=(raw,record=false)=>{
    const n=Number(raw);
    if(!Number.isInteger(n)||n<meta.min||n>meta.max)return false;
    if(record&&s.value!==n)pushHistory();
    s.value=n;vRange.value=String(n);vNum.value=String(n);
    const stepInput=$('steps').children[selectedIndex]?.querySelector('input[type=number]');
    if(stepInput)stepInput.value=String(n);
    mathPill.textContent=calcMathLabel(s,Number($('power').value));
    persist();code();
    return true;
  };
  let sliderStart=null;
  vRange.addEventListener('pointerdown',()=>{sliderStart=s.value;});
  vRange.oninput=()=>applyVal(Math.round(Number(vRange.value)),false);
  vRange.addEventListener('change',()=>{
    if(sliderStart!==null&&sliderStart!==s.value){
      const cur=s.value;s.value=sliderStart;pushHistory();s.value=cur;persist();sync();
    }
    sliderStart=null;
  });
  vNum.onchange=()=>{if(!applyVal(Number(vNum.value),true)){vNum.value=String(s.value);status(`Use a whole number from ${meta.min} to ${meta.max}.`);}else sync();};
  vRow.append(vk,vRange,vNum,vUnit);
  col2.append(vRow);

  const presets=document.createElement('div');presets.className='nxt-g-cfg-presets';
  for(const item of meta.presets){
    const [val,label]=Array.isArray(item)?item:[item,`${item}${meta.unit}`];
    const chip=document.createElement('button');chip.type='button';chip.textContent=label;
    if(s.value===val)chip.classList.add('is-current');
    chip.onclick=()=>{applyVal(val,true);renderConfig();sync();};
    presets.append(chip);
  }
  col2.append(presets);

  host.append(badge,col1,col2);
}

function render(){
  selectedIndex=Math.max(0,Math.min(project.steps.length-1,selectedIndex));
  $('nxt-program-tab').textContent=currentTab;
  $('steps').replaceChildren();
  project.steps.forEach((s,i)=>{
    const meta=BLOCK_META[s.type],li=document.createElement('li');
    li.className='nxt-g-block'+(i===selectedIndex?' selected':'');
    li.dataset.type=s.type;
    li.dataset.tone=meta.tone;
    li.draggable=true;
    li.addEventListener('click',e=>{if(!e.target.closest('button,input'))selectStep(i);});

    const head=document.createElement('div');head.className='nxt-g-block-head';
    const num=document.createElement('span');num.className='nxt-g-step-num';num.textContent=String(i+1).padStart(2,'0');
    const port=document.createElement('span');port.className='nxt-g-port-badge';port.textContent=meta.port;
    head.append(num,port);

    const body=document.createElement('div');body.className='nxt-g-block-body';
    const icon=document.createElement('span');icon.className='nxt-g-block-icon';icon.innerHTML=blockIconSvg(s.type);
    const title=document.createElement('span');title.className='nxt-g-block-title';title.textContent=meta.label;
    body.append(icon,title);

    const valBar=document.createElement('div');valBar.className='nxt-g-block-val';
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='number';input.min=meta.min;input.max=meta.max;input.value=s.value;
    input.setAttribute('aria-label',`${names[s.type]} value, step ${i+1}`);
    input.addEventListener('focus',()=>{if(selectedIndex!==i)selectStep(i);});
    input.addEventListener('change',()=>{
      const n=Number(input.value);
      if(!Number.isInteger(n)||n<meta.min||n>meta.max){input.value=s.value;status(`Use a whole number from ${meta.min} to ${meta.max}.`);return;}
      if(s.value!==n)pushHistory();
      s.value=n;persist();code();if(selectedIndex===i)renderConfig();sync();
    });
    label.append(input,document.createTextNode(meta.unit));
    valBar.append(label);

    const actions=document.createElement('div');actions.className='nxt-g-block-actions';
    for(const [text,desc,fn,disabled] of [
      ['◀','Move up',()=>{pushHistory();[project.steps[i-1],project.steps[i]]=[s,project.steps[i-1]];selectedIndex=i-1;},i===0],
      ['▶','Move down',()=>{pushHistory();[project.steps[i+1],project.steps[i]]=[s,project.steps[i+1]];selectedIndex=i+1;},i===project.steps.length-1],
      ['×','Remove',()=>{pushHistory();project.steps.splice(i,1);selectedIndex=Math.min(i,project.steps.length-1);},project.steps.length===1]
    ]){
      const b=document.createElement('button');b.textContent=text;b.type='button';
      b.setAttribute('aria-label',`${desc} step ${i+1}`);b.title=`${desc} step ${i+1}`;
      b.dataset.edge=String(disabled);
      b.addEventListener('click',()=>{
        fn();render();persist();
        const rows=$('steps').children,j=Math.min(rows.length-1,Math.max(0,desc==='Move up'?i-1:desc==='Move down'?i+1:i));
        const again=rows[j]?.querySelector(`button[aria-label^="${desc}"]:not(:disabled)`)||rows[j]?.querySelector('button:not(:disabled)');
        again?.focus();
      });
      actions.append(b);
    }

    li.ondragstart=e=>{
      if(running||connecting||stopping||e.target.closest('button,input')){e.preventDefault();return;}
      e.dataTransfer.setData('application/x-nxt-reorder',String(i));
      e.dataTransfer.effectAllowed='move';
      li.classList.add('is-dragging');
    };
    li.ondragend=()=>{clearDropMarkers();li.classList.remove('is-dragging');};
    li.ondragover=e=>{
      if(e.dataTransfer.types.includes('application/x-nxt-step')||e.dataTransfer.types.includes('application/x-nxt-reorder')){
        e.preventDefault();clearDropMarkers();li.classList.add('drop-before');
      }
    };
    li.ondrop=e=>{
      const addType=e.dataTransfer.getData('application/x-nxt-step');
      const fromStr=e.dataTransfer.getData('application/x-nxt-reorder');
      clearDropMarkers();
      if(addType&&names[addType]){e.preventDefault();e.stopPropagation();insertStep(addType,i);return;}
      if(fromStr!==''){
        e.preventDefault();e.stopPropagation();
        const from=Number(fromStr);
        if(Number.isInteger(from)&&from>=0&&from<project.steps.length&&from!==i){
          pushHistory();
          const [moved]=project.steps.splice(from,1);
          const target=from<i?i-1:i;
          project.steps.splice(target,0,moved);
          selectedIndex=target;persist();render();
        }
      }
    };

    li.append(head,body,valBar,actions);
    $('steps').append(li);
  });
  $('repeat').value=project.repeat;
  code();renderMinimap();renderConfig();sync();
}

// Start block & loop container icons + category rail
$('nxt-start-icon').innerHTML=startBlockSvg();
$('nxt-loop-icon').innerHTML=loopIconSvg();
for(const btn of document.querySelectorAll('.nxt-g-cat-btn')){
  btn.innerHTML=categoryIconSvg(btn.dataset.cat);
  btn.onclick=()=>{
    activeCategory=btn.dataset.cat;
    document.querySelectorAll('.nxt-g-cat-btn').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    document.querySelectorAll('#palette .nxt-block').forEach(tile=>{
      tile.hidden=activeCategory!=='all'&&tile.dataset.category!==activeCategory;
    });
  };
}

// Block tray: tap a block to append it, or drag it onto a step to insert it before that step.
function insertStep(type,index=project.steps.length){
  if(running||connecting||stopping||!names[type])return;
  if(project.steps.length>=40){status('Maximum 40 steps.');return;}
  pushHistory();
  project.steps.splice(index,0,{type,value:defaultValue(type)});
  selectedIndex=index;
  persist();render();
  $('steps').children[index]?.scrollIntoView({behavior:'smooth',inline:'nearest',block:'nearest'});
  $('progress').textContent=`Added ${names[type]} as step ${index+1}.`;
}
for(const type of Object.keys(names)){
  const meta=BLOCK_META[type],b=document.createElement('button');
  b.type='button';b.className='nxt-block';b.dataset.type=type;b.dataset.category=meta.category;b.dataset.tone=meta.tone;b.draggable=true;
  b.setAttribute('aria-label','Add step: '+names[type]);
  b.innerHTML=`<span class="nxt-g-tile-icon">${blockIconSvg(type)}</span><span class="nxt-g-tile-label">${meta.label}</span>`;
  b.onclick=()=>insertStep(type);
  b.ondragstart=e=>{e.dataTransfer.setData('application/x-nxt-step',type);e.dataTransfer.effectAllowed='copy';};
  $('palette').append(b);
}
$('steps').addEventListener('dragover',e=>{
  if(e.dataTransfer.types.includes('application/x-nxt-step')||e.dataTransfer.types.includes('application/x-nxt-reorder')){
    e.preventDefault();$('steps').classList.add('drop-ready');
  }
});
$('steps').addEventListener('dragleave',e=>{if(!$('steps').contains(e.relatedTarget))clearDropMarkers();});
$('steps').addEventListener('drop',e=>{
  clearDropMarkers();
  const type=e.dataTransfer.getData('application/x-nxt-step');
  const fromStr=e.dataTransfer.getData('application/x-nxt-reorder');
  const li=e.target.closest('li');
  if(type&&names[type]){e.preventDefault();insertStep(type,li?[...$('steps').children].indexOf(li):undefined);return;}
  if(fromStr!==''){
    e.preventDefault();const from=Number(fromStr);
    if(Number.isInteger(from)&&from>=0&&from<project.steps.length){
      pushHistory();
      const [moved]=project.steps.splice(from,1);
      project.steps.push(moved);
      selectedIndex=project.steps.length-1;persist();render();
    }
  }
});

function setRepeat(n){
  if(!Number.isInteger(n)||n<1||n>8)return false;
  if(project.repeat!==n)pushHistory();
  project.repeat=n;$('repeat').value=n;persist();code();updateLoopChrome();sync();return true;
}
$('repeat').onchange=()=>{if(!setRepeat(Number($('repeat').value))){$('repeat').value=project.repeat;status('Repeat must be a whole number from 1 to 8.');}};
$('repeat-dec').onclick=()=>setRepeat(project.repeat-1);
$('repeat-inc').onclick=()=>setRepeat(project.repeat+1);
$('load-starter').onclick=()=>{
  const k=$('starter').value;
  if(!starters[k])return;
  pushHistory();
  project=structuredClone(starters[k]);currentTab=starterTabs[k];selectedIndex=0;persist();render();
  $('progress').textContent=`Loaded starter: ${starterTabs[k].replace(/\.rbt$/,'')}.`;
};
$('seq-undo')?.addEventListener('click',()=>{
  if(running||connecting||stopping||!undoStack.length)return;
  redoStack.push(snapshot());
  applySnapshot(undoStack.pop());
  $('progress').textContent='Undid last sequence edit.';
});
$('seq-redo')?.addEventListener('click',()=>{
  if(running||connecting||stopping||!redoStack.length)return;
  undoStack.push(snapshot());
  applySnapshot(redoStack.pop());
  $('progress').textContent='Redid sequence edit.';
});
window.addEventListener('keydown',e=>{
  if(running||connecting||stopping)return;
  if(studio?.isBlocks()||extras?.mode())return;
  if(e.target?.closest?.('input,select,textarea,[contenteditable]'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();
    if(e.shiftKey)$('seq-redo')?.click();else $('seq-undo')?.click();
    return;
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();$('seq-redo')?.click();return;}
  if(e.key==='ArrowLeft'){e.preventDefault();selectStep(selectedIndex-1);return;}
  if(e.key==='ArrowRight'){e.preventDefault();selectStep(selectedIndex+1);return;}
  if((e.key==='Delete'||e.key==='Backspace')&&project.steps.length>1){
    e.preventDefault();pushHistory();project.steps.splice(selectedIndex,1);
    selectedIndex=Math.min(selectedIndex,project.steps.length-1);persist();render();
    $('progress').textContent='Removed selected step.';
  }
});
$('power').oninput=()=>{
  $('power-out').value=$('power').value+'%';
  const r=document.querySelector('[data-cfg-power]'),o=document.querySelector('[data-cfg-power-out]'),m=document.querySelector('[data-cfg-math]');
  if(r)r.value=$('power').value;if(o)o.textContent=$('power').value+'%';
  if(m&&project.steps[selectedIndex])m.textContent=calcMathLabel(project.steps[selectedIndex],Number($('power').value));
};
$('sim-touch').addEventListener('change',()=>{const cb=document.querySelector('[data-cfg-sim-touch]');if(cb)cb.checked=$('sim-touch').checked;studio?.syncSensorStrip?.();});
$('save').onclick=()=>{if(studio?.isBlocks()){try{studio.save();}catch(e){status(e.message);}return;}const url=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='my-nxt-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('open').onchange=async()=>{const f=$('open').files[0];if(!f)return;try{if(f.size>150000)throw Error('Project is too large (maximum 150 KB).');const loaded=JSON.parse(await f.text());if(loaded?.version===2){studio.importProgram(loaded);status('Blocks project opened.');return;}pushHistory();project=validateProject(loaded);currentTab=f.name.replace(/\.json$/i,'.rbt');selectedIndex=0;studio?.useSequence();persist();render();status('Project opened.');}catch(e){status(`Could not open project: ${e.message}`);}finally{$('open').value='';}};
$('copy-code')?.addEventListener('click',async()=>{
  const text=$('code').textContent;
  try{await navigator.clipboard?.writeText(text);$('copy-code').textContent='Copied!';setTimeout(()=>{$('copy-code').textContent='Copy code';},1400);}
  catch{status('Copy unavailable in this browser; select the text in Program translation instead.');}
});

// Floating 5-button NXT Controller pad shortcuts
document.querySelector('[data-nxt-ctrl="run"]')?.addEventListener('click',()=>$('run').click());
document.querySelector('[data-nxt-ctrl="stop"]')?.addEventListener('click',()=>$('stop').click());
document.querySelector('[data-nxt-ctrl="reset"]')?.addEventListener('click',()=>$('reset').click());
document.querySelector('[data-nxt-ctrl="export"]')?.addEventListener('click',()=>$('export-nxc').click());
document.querySelector('[data-nxt-ctrl="brick"]')?.addEventListener('click',()=>{
  const details=$('sensor-ports')?.closest('details');
  if(details){details.open=true;details.scrollIntoView({behavior:'smooth',block:'nearest'});}
});

function activity(type=null){const active=type==='motorA'?['A']:['forward','backward','left','right'].includes(type)?['B','C']:type==='touch'?['1']:[];document.querySelectorAll('[data-port]').forEach(el=>el.classList.toggle('port-active',active.includes(el.dataset.port)));$('device-activity').textContent=type?`${names[type]} · ${active.length?'port '+active.join(' + '):type==='tone'?'brick speaker':'timer'}`:'Ready · no active outputs';}
function reset(){pose={x:0,y:0,a:-Math.PI/2};trail=[{...pose}];motion=null;}
$('reset').onclick=reset;
$('mat-course')?.addEventListener('change',()=>{setCourse($('mat-course').value);reset();status(`Practice mat switched to ${$('mat-course').selectedOptions[0]?.textContent||'course'}.`);});

const sim=SimKit.canvas2d($('arena'));
let viewTransform={w:320,h:180,scale:1};
let draggingRover=false;
const canvasEl=$('arena'),canvasBox=canvasEl.parentElement;
function toWorld(clientX,clientY){
  const rect=canvasEl.getBoundingClientRect();
  return {
    wx:(clientX-rect.left-viewTransform.w/2)/viewTransform.scale,
    wy:(clientY-rect.top-viewTransform.h/2)/viewTransform.scale,
  };
}
canvasEl.addEventListener('pointerdown',e=>{
  if(running||connecting||stopping||extras?.mode()==='arcade')return;
  const {wx,wy}=toWorld(e.clientX,e.clientY);
  if(Math.hypot(wx-pose.x,wy-pose.y)>65)return;
  draggingRover=true;
  canvasBox?.classList.add('is-dragging-rover');
  canvasEl.setPointerCapture(e.pointerId);
});
canvasEl.addEventListener('pointermove',e=>{
  if(!draggingRover)return;
  const {wx,wy}=toWorld(e.clientX,e.clientY);
  if(e.shiftKey){pose.a=Math.atan2(wy-pose.y,wx-pose.x);}
  else{pose.x=Math.max(-360,Math.min(360,wx));pose.y=Math.max(-360,Math.min(360,wy));trail=[{...pose}];}
});
const stopRoverDrag=()=>{if(!draggingRover)return;draggingRover=false;canvasBox?.classList.remove('is-dragging-rover');};
canvasEl.addEventListener('pointerup',stopRoverDrag);
canvasEl.addEventListener('pointercancel',stopRoverDrag);

function advance(dt){if(motion){const step=Math.min(dt,motion.remaining),dl=motion.left*step,dr=motion.right*step;pose.a+=(dl-dr)/120;const d=(dl+dr)/2;pose.x+=Math.cos(pose.a)*d;pose.y+=Math.sin(pose.a)*d;motion.remaining-=step;if(trail.length<12000)trail.push({...pose});if(motion.remaining<=0)motion=null;}}
SimKit.loop((dt,time)=>{
  advance(dt);
  const c=sim.ctx,w=sim.width,h=sim.height;
  RoboticsVisuals.floor(c,w,h,{light:true,step:0,frame:true});
  c.save();c.translate(w/2,h/2);const extent=Math.max(300,...trail.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))+110));const scale=Math.min(w,h)/(extent*2);c.scale(scale,scale);
  viewTransform={w,h,scale};
  c.strokeStyle='#63756c';c.globalAlpha=.25;c.lineWidth=1/scale;for(let n=-Math.ceil(extent/100)*100;n<=extent;n+=100){c.beginPath();c.moveTo(n,-extent);c.lineTo(n,extent);c.stroke();c.beginPath();c.moveTo(-extent,n);c.lineTo(extent,n);c.stroke();}c.globalAlpha=1;
  const showCourse=studio?.worldEnabled()||(extras?.mode()==='drive'&&getCourse()!=='default');
  if(showCourse)drawWorld(c);
  extras?.drawMat(c,scale);
  c.strokeStyle='#61736b';c.lineWidth=1/scale;c.beginPath();c.arc(0,0,18,0,Math.PI*2);c.moveTo(-28,0);c.lineTo(28,0);c.moveTo(0,-28);c.lineTo(0,28);c.stroke();

  // Predicted path preview in Sequence mode
  let geo=null;
  if(!studio?.isBlocks()&&!extras?.mode()&&$('show-preview')?.checked){
    const origin=trail.length<=1?pose:{x:0,y:0,a:-Math.PI/2};
    const {waypoints}=predictSequencePath(project,origin);
    if(waypoints.length>1){
      c.save();
      c.strokeStyle='#007ea0';c.lineWidth=2/scale;c.setLineDash([4/scale,4/scale]);c.globalAlpha=.7;
      c.beginPath();waypoints.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
      c.setLineDash([]);
      for(let i=1;i<waypoints.length;i++){
        const wp=waypoints[i];
        c.fillStyle=wp.stepIndex===selectedIndex?'#e06816':'#007ea0';
        c.beginPath();c.arc(wp.x,wp.y,3.5/scale,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
  }
  if(showCourse){
    geo=sensorGeometry(pose);
    c.save();
    // 30-degree ultrasonic sonar cone + echo ray
    c.fillStyle=geo.hasEcho?'rgba(0,158,195,0.10)':'rgba(130,145,155,0.08)';
    c.beginPath();c.moveTo(geo.sensorX,geo.sensorY);
    c.arc(geo.sensorX,geo.sensorY,Math.min(260,Math.hypot(geo.hitX-geo.sensorX,geo.hitY-geo.sensorY)),pose.a-Math.PI/12,pose.a+Math.PI/12);
    c.closePath();c.fill();
    c.strokeStyle=geo.hasEcho?'#008db0':'#8b9aa6';c.lineWidth=1.4/scale;c.setLineDash([4/scale,3/scale]);
    c.beginPath();c.moveTo(geo.sensorX,geo.sensorY);c.lineTo(geo.hitX,geo.hitY);c.stroke();c.setLineDash([]);
    if(geo.hasEcho){c.fillStyle='#008db0';c.beginPath();c.arc(geo.hitX,geo.hitY,4.5/scale,0,Math.PI*2);c.fill();}
    // Reflected light floodlight spot under forward sensor
    c.fillStyle=geo.onLine?'rgba(245,158,11,0.45)':'rgba(239,68,68,0.32)';
    c.beginPath();c.arc(geo.sensorX,geo.sensorY,13,0,Math.PI*2);c.fill();
    c.strokeStyle=geo.onLine?'#d97706':'#dc2626';c.lineWidth=1.5/scale;c.stroke();
    c.restore();
  }

  c.strokeStyle='#a6511f';c.lineWidth=2.5/scale;c.setLineDash([5/scale,4/scale]);c.beginPath();trail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.setLineDash([]);
  c.translate(pose.x,pose.y);c.rotate(pose.a);drawRover(c,{moving:!!motion,time});c.restore();

  c.fillStyle='#43574c';c.font='10px monospace';c.fillText('N ↑',14,22);c.fillText('NXT • DIFFERENTIAL DRIVE',14,h-14);
  const hud=geo?`L:${geo.light}%  US:${geo.ultrasonicCm}cm`:`B:${encoders[1]}° C:${encoders[2]}°`;
  c.font='bold 10px monospace';const tw=c.measureText(hud).width+12;
  c.fillStyle='rgba(255,255,255,0.86)';c.beginPath();c.roundRect(w-tw-10,8,tw,18,4);c.fill();
  c.strokeStyle='#8c98a5';c.lineWidth=1;c.stroke();
  c.fillStyle='#16202a';c.fillText(hud,w-tw-4,20);
  studio?.updateTelemetry?.(pose);
  $('pose').textContent=`${connection?'Estimated':'Simulated'} position: ${Math.round(pose.x)} mm, ${Math.round(-pose.y)} mm · heading ${Math.round((pose.a*180/Math.PI+450)%360)}° · grid 100 mm`;
},{el: $('arena'), maxDt:.05});

async function pause(ms,token){const end=performance.now()+ms;while(performance.now()<end){if(token!==generation)throw Error('Stopped.');await new Promise(r=>setTimeout(r,Math.min(40,Math.max(0,end-performance.now()))));}if(token!==generation)throw Error('Stopped.');}
async function stop(message='Stopped.'){generation++;motion=null;activity();studio?.clearHighlight();const wasRunning=running;running=false;stopping=true;sync();try{if(connection)await connection.stop();}catch(e){status(`Stop could not be confirmed: ${e.message} Turn the brick off if needed.`);}finally{stopping=false;$('progress').textContent=message;document.querySelectorAll('#steps li,#nxt-minimap button').forEach(el=>el.classList.remove('active'));sync();}return wasRunning;}
$('stop').onclick=()=>stop();
window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();stop();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||connection))stop('Stopped because the tab was hidden.');});
window.addEventListener('blur',()=>{if(running&&connection)stop('Stopped because the window lost focus.');});
window.addEventListener('pagehide',()=>{if(connection)stop('Page closed.');});
async function connect(kind){connecting=true;sync();let candidate;
  try{candidate=new Connection(log,async e=>{generation++;running=false;motion=null;activity();status(`Connection lost: ${e.message} Check the brick; turn it off if necessary.`);connection=null;$('ready').checked=false;sync();await candidate.close();});const volts=await candidate.connect(kind);await candidate.stop();connection=candidate;$('ready').checked=false;status(`NXT connected via ${kind==='usb'?'USB':'Bluetooth serial'} · battery ${volts} V. First test: tone, then wheels lifted.`);}
  catch(e){await candidate?.close();status(`Could not connect: ${e.message} See Connection help below.`);}finally{connecting=false;sync();}}
$('connect-usb').onclick=()=>connect('usb');$('connect-bt').onclick=()=>connect('serial');
$('disconnect').onclick=async()=>{await stop();const old=connection;connection=null;await old?.close();$('ready').checked=false;status('Disconnected. Simulator ready.');sync();};
async function execute(s,token){
  activity(s.type);
  const guard=()=>token===generation;const cmd=bytes=>connection.command(bytes,guard);
  if(s.type==='wait'){await pause(s.value*1000,token);return;}
  if(s.type==='tone'){if(connection)await cmd([0,3,...u16(s.value),...u16(300)]);else studio?.playTone(s.value,300);$('progress').textContent=`Tone: ${s.value} Hz${connection?' on the brick':' · simulated on this computer’s speaker'}`;await pause(350,token);return;}
  if(s.type==='touch'){
    if(connection){await cmd([0,5,0,1,32]);await pause(100,token);}
    const end=performance.now()+s.value*1000;let pressed=false;
    do{if(connection){const r=await cmd([0,7,0]);if(r.length<16||!r[4])throw Error('Touch input 1 is not ready. Check the sensor cable.');pressed=new DataView(r.buffer,r.byteOffset,r.byteLength).getInt16(12,true)!==0;}else pressed=$('sim-touch').checked;if(pressed)return;await pause(100,token);}while(performance.now()<end);
    throw Error('Touch input timed out. Press the port 1 sensor (or simulated touch) and try again.');
  }
  const power=Number($('power').value), sign=s.type==='backward'?-1:1;
  const ports=s.type==='motorA'?[[0,power]]:[[1,(s.type==='left'?-1:sign)*power],[2,(s.type==='right'?-1:sign)*power]];
  const duration=s.value/(power*8); // Ideal speed model; physical encoders govern real completion.
  if(s.type!=='motorA')motion={remaining:duration,left:ports[0][1]/power*s.value*Math.PI*56/360/duration,right:ports[1][1]/power*s.value*Math.PI*56/360/duration};
  if(connection){
    for(const [port,p] of ports)await cmd(motor(port,p,s.value));
    const deadline=performance.now()+10000;
    while(true){await pause(100,token);let done=true;for(const [port] of ports){const r=await cmd([0,6,port]);if(r.length!==25)throw Error('Invalid motor status reply.');if(r[8]!==0)done=false;}if(done)break;if(performance.now()>deadline)throw Error('Motor did not finish. Check for a jam; turn the brick off if needed.');}
    for(const [port] of ports)await cmd(motor(port,0));motion=null;
  }else {await pause(duration*1000,token);if(motion)advance(motion.remaining);for(const [port,p]of ports)encoders[port]+=Math.sign(p)*s.value;}
}
$('run').onclick=async()=>{
  studio?.unlockAudio();
  if(studio?.isBlocks()){try{await runAdvanced(studio.current());}catch(e){status('Cannot run: '+e.message);}return;}
  if(running||stopping||connecting)return;
  if(connection&&!$('ready').checked){status('Complete the real-robot readiness check before running.');$('ready').focus();return;}
  running=true;const token=++generation;sync();
  try{
    validateProject(project);
    for(let rep=0;rep<project.repeat;rep++)for(let i=0;i<project.steps.length;i++){
      if(token!==generation)throw Error('Stopped.');
      document.querySelectorAll('#steps li').forEach((li,j)=>li.classList.toggle('active',i===j));
      document.querySelectorAll('#nxt-minimap button').forEach((b,j)=>b.classList.toggle('active',i===j));
      $('steps').children[i]?.scrollIntoView({behavior:'smooth',inline:'nearest',block:'nearest'});
      $('progress').textContent=`Repeat ${rep+1}/${project.repeat} · step ${i+1}: ${names[project.steps[i].type]}`;
      await execute(project.steps[i],token);
    }
    if(token===generation)await stop('Program complete. Compare the result with your prediction.');
  }catch(e){if(token===generation)await stop(`Program stopped: ${e.message}`);}
};
reset();render();

// Help leaves the studio shell so the lesson below is reachable in either fullscreen mode.
for(const link of document.querySelectorAll('.nxt-app a[href^="#"]'))link.addEventListener('click',async e=>{
  const target=document.querySelector(link.getAttribute('href'));if(!target)return;e.preventDefault();
  if(running)await stop('Stopped to open the lesson guide.');
  const app=document.querySelector('[data-creation-app]');
  if(document.fullscreenElement===app)await document.exitFullscreen();
  else if(app.classList.contains('creation-app-expanded'))app.querySelector('.creation-app-fullscreen').click();
  target.scrollIntoView({behavior:'instant',block:'start'});
});

async function runAdvanced(program){
 studio?.unlockAudio();
 if(running||stopping||connecting)return;
 if(connection&&!$('ready').checked){status('Complete the real-robot readiness check before running.');$('ready').focus();return;}
 running=true;const token=++generation;sync();
 try{await studio.execute(program,token);if(token===generation)await stop('Program complete. Compare the result with your prediction.');}
 catch(e){if(token===generation)await stop('Program stopped: '+e.message);}
}
async function advancedMove(ports,degrees,token){
 const active=ports.filter(([,power])=>power!==0);const speed=Math.max(1,...ports.map(([,power])=>Math.abs(power)));const duration=active.length?degrees/(speed*8):0;
 const left=ports.find(([port])=>port===1)?.[1]||0,right=ports.find(([port])=>port===2)?.[1]||0;
 if(left||right)motion={remaining:duration,left:left/speed*degrees*Math.PI*56/360/duration,right:right/speed*degrees*Math.PI*56/360/duration};
 activity(ports.length===1&&ports[0][0]===0?'motorA':'forward');
 try{
  if(connection)await studio.brick(token).move(ports,degrees,ms=>pause(ms,token));
  else{await pause(duration*1000,token);if(motion)advance(motion.remaining);for(const [port,power]of active)encoders[port]+=Math.sign(power)*Math.max(1,Math.round(degrees*Math.abs(power)/speed));}
 }finally{motion=null;}
}
function loadSequence(steps,tabName='Recorded route.rbt'){
  pushHistory();
  project=validateProject({version:1,repeat:1,steps});
  currentTab=tabName;selectedIndex=0;persist();render();
}
studio=setupAdvanced({
 getConnection:()=>connection,getToken:()=>generation,getSequence:()=>project,getPower:()=>Number($('power').value),
 status,log,stop,run:runAdvanced,move:advancedMove,pause,encoders,getPose:()=>pose,
 check:token=>{if(token!==generation)throw Error('Stopped.');},getBusy:()=>running||stopping||connecting,
 setProgress:text=>$('progress').textContent=text,
 onSequenceMode:()=>{code();$('program-heading').textContent='Program';$('editor-kind').textContent='SEQUENCE BEAM';syncModeUi();},
 onModeChange:syncModeUi,
});
extras=setupExtras({studio,run:runAdvanced,getBusy:()=>running||stopping||connecting,getConnection:()=>connection,getToken:()=>generation,getPose:()=>pose,getPower:()=>Number($('power').value),resetMat:reset,status,loadSequence,onModeChange:syncModeUi});
sync();
