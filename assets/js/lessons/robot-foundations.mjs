import { roverView } from './rover-view.mjs';
import { commands, experiment, goals, assess } from '../robot-experiments.mjs';
import { clearance } from '../robot-drive.mjs';

const $=id=>document.getElementById(id);
const kind=$('rover').dataset.experiment;
const draw=roverView($('field'),$('view'));
const sliders=[...$('settings').querySelectorAll('input')];
const rows=()=>[...$('settings').querySelectorAll('select')];
let state, running=false, paused=false, previous='',settings;

const earned=new Set();
const challenges=document.createElement('div');
challenges.className='rover-goals';
const historyPanel=document.createElement('details');
historyPanel.className='rover-history';
historyPanel.innerHTML='<summary>Run log &amp; floor tests · last 5</summary><a href="robot-mission-academy.html#hardware" target="_blank" rel="noopener">Calibrate a classroom robot ↗</a><p>Recreate the run at the same scale in your kit lab. Enter your measurement here to compare.</p><ol></ol><button type="button">Clear log and goals</button>';
historyPanel.querySelector('button').onclick=()=>{
  earned.clear();
  showGoals();
  historyPanel.querySelector('ol').replaceChildren();
  previous='';
  update('result','Log and goals cleared.');
};
$('result').after(challenges,historyPanel);
function showGoals(){
  challenges.replaceChildren(...goals[kind].map((goal,i)=>{
    const line=document.createElement('div');
    line.textContent=(earned.has(i)?'✓ Done':i+1)+' · '+goal;
    line.classList.toggle('earned',earned.has(i));
    return line;
  }));
}
showGoals();

function measurement(state){
  const turn=kind==='steering';
  const gap=kind==='sensors';
  const expected=turn?state.bot.yaw*180/Math.PI:gap?clearance(state.bot,state.boxes)*100:state.bot.distance*100;
  const label=document.createElement('label');
  label.textContent=turn?'Floor turn (°, right positive)':gap?'Final gap (cm)':'Total path on floor (cm)';
  const input=document.createElement('input');
  input.type='number';
  input.step='any';
  if(!turn) input.min='0';
  const output=document.createElement('span');
  output.setAttribute('role','status');
  input.oninput=()=>{
    const value=input.valueAsNumber;
    if(!input.validity.valid || !Number.isFinite(value)){
      output.textContent=input.validity.valid?'':'Check your measurement.';
      return;
    }
    const delta=value-expected;
    output.textContent='Floor − simulation = '+(delta>0?'+':'')+delta.toFixed(1)+(turn?'°':' cm')+
      (Math.abs(expected)>.01?' · '+(100*Math.abs(delta/expected)).toFixed(1)+'% absolute error':'');
  };
  label.append(input);
  const block=document.createElement('div');
  block.className='floor-compare';
  block.append(label,output);
  return block;
}

function logRun(summary,score){
  const saved=settings;
  const item=document.createElement('li');
  const load=document.createElement('button');
  load.textContent='Load settings';
  load.onclick=()=>{
    if(kind==='programming'){
      $('program').replaceChildren();
      saved.program.forEach(addStep);
    }
    sliders.forEach(input=>input.value=saved[input.id]);
    reset();
    historyPanel.open=false;
    $('trial').focus();
  };
  const inputs=sliders.map(input=>input.id+' '+saved[input.id]+input.dataset.unit);
  if(saved.program.length) inputs.unshift(saved.program.join(' → '));
  item.append(inputs.join(' · '),document.createElement('br'),summary,
    score>=0?' ✓ Goal '+(score+1):state.hit?' · Contact':'',document.createElement('br'),load);
  if(!state.hit) item.append(measurement(state));
  const list=historyPanel.querySelector('ol');
  list.prepend(item);
  if(list.children.length>5) list.lastChild.remove();
}

function addStep(value){
  const row=document.createElement('select');
  row.setAttribute('aria-label','Step '+(rows().length+1));
  for(const [key,[label]] of Object.entries(commands)) row.add(new Option(label,key));
  row.value=value;
  $('program').append(row);
}
if(kind==='programming'){
  addStep('forward');
  addStep('right');
  $('add').onclick=()=>{addStep('forward');reset();rows().at(-1).focus();};
  $('remove').onclick=()=>{rows().at(-1).remove();reset();};
}
function update(id,text){
  if($(id).textContent!==text) $(id).textContent=text;
}
function reset(){
  running=paused=false;
  $('settings').disabled=false;
  $('pause').disabled=true;
  update('pause','Pause');
  update('trial','Run from start');
  settings={program:rows().map(row=>row.value)};
  for(const slider of sliders){
    settings[slider.id]=Number(slider.value);
    update(slider.id+'Value',slider.value+slider.dataset.unit);
  }
  if(kind==='programming'){
    $('add').disabled=rows().length>=6;
    $('remove').disabled=rows().length<=1;
  }
  state=experiment(kind,settings);
  update('result',previous ? 'Last run · '+previous : 'Predict the result, then press Run.');
  render(0);
}
function finish(){
  running=false;
  $('pause').disabled=true;
  $('settings').disabled=false;
  update('trial','Run again');
  const {bot,boxes,hit,trigger}=state;
  const score=assess(kind,state,settings);
  const cm=Math.round(bot.distance*100);
  const angle=Math.round(bot.yaw*180/Math.PI);
  const gap=clearance(bot,boxes)*100;
  let note;
  if(hit) note='Bumper contact. Try '+(kind==='sensors'?'braking earlier.':kind==='programming'?'changing the highlighted step.':'a lower speed.');
  else if(kind==='movement'){
    note=Math.abs(cm-300)<=32?'Parked on green!':Math.abs(300-cm)+' cm '+(cm<300?'short of':'past')+' center.';
  } else if(kind==='motors'){
    note=Math.abs(cm-113)<=1?'On target!':(cm<113?'Increase':'Decrease')+' wheel rpm to reach 113 cm.';
  } else if(kind==='steering'){
    note=Math.abs(angle-90)<=2 && cm===0?'Quarter turn in place!':cm?'Try equal and opposite speeds.':angle<0?'Swap wheel directions.':'Tune the speed for 90°.';
  } else if(kind==='sensors'){
    note='Braked at '+Math.round(trigger)+' cm. '+(Math.abs(gap-20)<=2?'On target!':gap<20?'Brake earlier.':'Brake later.');
  } else {
    const home=Math.hypot(bot.x,bot.z-1.5)<.02 && angle%360===0;
    note=home?'Check for four equal sides and four matching turns. Try repeating one side and one turn four times.':'Check the trail and adjust the loop.';
  }
  const summary=$('reading').textContent;
  if(score>=0){
    earned.add(score);
    showGoals();
    note='Goal '+(score+1)+' met! '+(earned.size===2?'Both complete. Compare the two settings in your run log.':'Try the other goal.');
  } else if(!hit && kind==='movement' && Math.abs(cm-300)<=32){
    note='On green · '+Math.abs(cm-300)+' cm from center. Check the goal speed and fine-tune time.';
  } else if(!hit && kind==='sensors'){
    note+=' Coasted '+(trigger-gap).toFixed(1)+' cm after triggering.';
  }
  logRun(summary,score);
  update('result',note);
  previous=summary;
}
function render(dt){
  const {bot,boxes,step,done}=state;
  const gap=clearance(bot,boxes);
  draw(bot,boxes,gap,paused?0:dt);
  const path=Math.round(bot.distance*100)+' cm';
  const angle=Math.round(bot.yaw*180/Math.PI)+'°';
  const readings={
    movement:'Travel '+path+' · '+(settings.speed*settings.time)+' cm planned',
    motors:'Travel '+path+' · '+(settings.rpm/settings.ratio).toFixed(1)+' wheel rpm',
    sensors:'Gap '+(gap*100).toFixed(1)+' cm · Speed '+Math.round(bot.left*100)+' cm/s',
    steering:'Turn '+angle+' · Travel '+path,
    programming:'Travel '+path+' · Net turn '+angle
  };
  update('reading',readings[kind]);
  let label=state.trigger===null?'Driving':'Braking';
  if(kind==='programming'){
    const n=settings.program.length;
    label='Loop '+(Math.floor(step/n)+1)+' · Step '+(step%n+1);
    rows().forEach((row,i)=>row.classList.toggle('active',(running||state.hit)&&i===step%n));
  }
  update('status',done?'Complete':paused?'Paused':running?label:'Ready');
}
$('settings').oninput=reset;
$('trial').onclick=()=>{
  reset();
  historyPanel.open=false;
  running=true;
  $('settings').disabled=true;
  $('pause').disabled=false;
  update('trial','Restart');
};
$('reset').onclick=()=>{previous='';reset();};
$('pause').onclick=()=>{
  paused=!paused;
  update('pause',paused?'Resume':'Pause');
  render(0);
};
reset();
SimKit.loop(dt=>{
  if(running && !paused) state.update(dt);
  render(dt);
  if(running && state.done) finish();
},{el:$('field'),maxDt:.05});
