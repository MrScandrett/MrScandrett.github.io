import { roverView } from './rover-view.mjs';
import { commands, experiment } from '../robot-experiments.mjs';
import { clearance } from '../robot-drive.mjs';

const $=id=>document.getElementById(id);
const kind=$('rover').dataset.experiment;
const draw=roverView($('field'),$('view'));
const sliders=[...$('settings').querySelectorAll('input')];
const rows=()=>[...$('settings').querySelectorAll('select')];
let state, running=false, paused=false, previous='',settings;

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
    note=home?'Back at start. Does the trail show four equal sides?':'Check the trail and adjust the loop.';
  }
  const summary=$('reading').textContent;
  update('result',note+(previous?' Previous · '+previous:''));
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
