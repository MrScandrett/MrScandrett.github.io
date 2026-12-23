import { roverView } from './rover-view.mjs';
import { advance, clearance, courses, spawn } from '../robot-drive.mjs';

const $ = id => document.getElementById(id);
let bot=spawn(), boxes=courses.open, paused=false, remaining=0;
const keys=new Set(), pointers=new Map();
const canvas=$('field');
const draw=roverView(canvas,$('view'));

function stop(){
  keys.clear(); pointers.clear(); remaining=0;
  bot.left=bot.right=0;
}
function pause(value){
  paused=value;
  $('pause').textContent=paused?'Resume':'Pause';
}
$('pause').onclick=()=>pause(!paused);
$('stop').onclick=stop;
$('reset').onclick=$('course').onchange=()=>{
  stop(); pause(false); bot=spawn(); boxes=courses[$('course').value];
};
$('trial').onclick=()=>{stop();pause(false);remaining=2;};
for(const id of ['left','right','speed']){
  $(id).oninput=()=>$(id+'Value').textContent=$(id).value+(id==='speed'?' cm/s':'%');
}
for(const button of document.querySelectorAll('[data-move]')){
  button.onpointerdown=e=>{
    if(paused) return;
    button.setPointerCapture(e.pointerId);
    remaining=0; pointers.set(e.pointerId,button.dataset.move);
  };
  button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>pointers.delete(e.pointerId);
  button.onclick=e=>{
    if(e.detail===0 && !paused){
      const token=Symbol();
      remaining=0;pointers.set(token,button.dataset.move);
      setTimeout(()=>pointers.delete(token),220);
    }
  };
}
const mapping={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
window.addEventListener('keydown',e=>{
  if(!mapping[e.code] || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input,select,textarea')) return;
  e.preventDefault();
  if(!paused){remaining=0;keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});

function display(id,value){
  if($(id).textContent!==value) $(id).textContent=value;
}
let previous='';
SimKit.loop(dt=>{
  const speed=Number($('speed').value)/100;
  if(!paused){
    const run=Math.min(dt,remaining);
    if(run){
      advance(bot,boxes,speed*$('left').value/100,speed*$('right').value/100,run);
      remaining-=run;
    }
    const held=new Set([...pointers.values(),...[...keys].map(code=>mapping[code])]);
    const forward=held.has('up')-held.has('down');
    const turn=held.has('right')-held.has('left');
    const unit=speed/(Math.abs(forward)+Math.abs(turn)*.5 || 1);
    const power=Math.min(speed,unit);
    advance(bot,boxes,power*(forward+turn*.5),power*(forward-turn*.5),dt-run);
  }
  const range=clearance(bot,boxes);
  draw(bot,boxes,range,paused?0:dt);
  const parked=Math.hypot(bot.x,bot.z+1.5)<=.32 && !bot.left && !bot.right;
  const status=paused?'Paused':bot.contact?'Bumper contact · Reverse or turn':remaining?'Timed run':parked?'Parked on green!':'Drive from blue to green';
  if(status!==previous){$('status').textContent=status;previous=status;}
  display('distance',Math.round(bot.distance*100)+' cm');
  display('heading',((Math.round(bot.yaw*180/Math.PI)%360+360)%360)+'°');
  display('range',Math.round(range*100)+' cm');
},{el:canvas,maxDt:.05});
