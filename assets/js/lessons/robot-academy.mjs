import { classroom } from './robot-classroom.mjs';
import { missions, actions, position, missionRun } from '../robot-missions.mjs';
import { clearance } from '../robot-drive.mjs';
import { roverView } from './rover-view.mjs';

const $=id=>document.getElementById(id);
const updateKit=classroom();
const draw=roverView($('field'),$('view'));
const symbols={forward:'↑',back:'↓',left:'↶',right:'↷',slow:'⇡',scan:'◎',pick:'⬆',drop:'⬇'};
const routes=missions.map(()=>[]);
const best=missions.map((_,i)=>{
  try { return Number(localStorage.getItem('rover.academy.v1.'+i)) || 0; }
  catch { return 0; }
});
let mission,route,run,index,running=false,paused=false;
function text(id,value){
  if($(id).textContent!==value) $(id).textContent=value;
}
missions.forEach((m,i)=>$('mission').add(new Option((i+1)+' · '+m.name,i)));
function record(){
  text('record',best.filter(Boolean).length+'/10 complete · Best '+(best[index]||'—')+' · Target '+mission.par+' steps');
}
function queue(){
  $('queue').replaceChildren();
  route.forEach((key,i)=>{
    const button=document.createElement('button');
    button.textContent=symbols[key];
    button.title='Remove step '+(i+1)+' · '+actions[key];
    button.setAttribute('aria-label',button.title);
    button.onclick=()=>{route.splice(i,1);reset();};
    $('queue').append(button);
  });
  if(!route.length) text('queue','Choose commands to build a route.');
  $('trial').disabled=$('undo').disabled=$('clear').disabled=!route.length;
  for(const button of $('commands').children) button.disabled=route.length>=20;
}
function reset(){
  running=paused=false;
  run=missionRun(mission,route);
  $('editor').disabled=false;
  $('next').hidden=true;
  $('pause').disabled=true;
  text('pause','Pause');
  text('trial','Run route');
  text('feedback',route.length===20?'20 steps reached. Select a step to delete it.':'');
  queue();
  updateKit(mission,route,run);
  render(0);
}
function choose(){
  index=Number($('mission').value);
  mission=missions[index];
  route=routes[index];
  text('brief',mission.brief);
  text('floor',mission.floor);
  $('commands').replaceChildren();
  const keys=new Set(['forward','left','right','back']);
  if(mission.quiet) keys.add('slow');
  for(const stop of mission.stops) if(stop[2]!=='park') keys.add(stop[2]);
  for(const key of keys){
    const button=document.createElement('button');
    button.textContent=symbols[key]+' '+actions[key];
    button.onclick=()=>{route.push(key);reset();};
    $('commands').append(button);
  }
  record();
  reset();
}
function render(dt){
  const {bot,boxes,step}=run;
  const stop=mission.stops[Math.min(run.index,mission.stops.length-1)];
  const goal=position(stop);
  draw(bot,boxes,clearance(bot,boxes),paused?0:dt,goal);
  const gap=Math.round(Math.hypot(bot.x-goal[0],bot.z-goal[1])*100);
  text('goal',run.passed?'All stations reached':stop[3]+' · '+(actions[stop[2]]||'Park')+' · '+gap+' cm away');
  const progress=run.index+'/'+mission.stops.length+' stations';
  const label=paused?'Paused':run.done?(run.passed?'Complete':'Retry'):!running?'Ready':run.waiting?'Signal delay':'Step '+(step+1)+' · '+actions[route[step]];
  text('status',label+' · '+progress+(mission.budget?' · '+Math.max(0,mission.budget-step-(run.done?1:0))+' energy':''));
  if(running){
    const active=$('queue').children[step];
    if(active && !active.classList.contains('active')){
      $('queue').querySelector('.active')?.classList.remove('active');
      active.classList.add('active');
    }
    if(run.log.length) text('feedback',run.log.join(' · '));
  }
}
function finish(){
  updateKit(mission,route,run);
  running=false;
  $('editor').disabled=false;
  $('pause').disabled=true;
  text('trial','Retry');
  const readings=run.log.filter(item=>item.includes('%'));
  text('feedback',[run.score+'/100 · '+run.message,...readings].join(' · '));
  if(run.passed){
    text('feedback', $('feedback').textContent+' Open Classroom kit below for the tested route.');
    best[index]=Math.max(best[index],run.score);
    try {localStorage.setItem('rover.academy.v1.'+index,String(best[index]));} catch {}
    record();
    $('next').hidden=index===missions.length-1;
  }
}
$('mission').onchange=choose;
$('reset').onclick=reset;
$('clear').onclick=()=>{route.length=0;reset();};
$('undo').onclick=()=>{route.pop();reset();};
$('trial').onclick=()=>{
  reset();
  running=true;
  $('editor').disabled=true;
  $('pause').disabled=false;
  $('pause').focus({preventScroll:true});
};
$('pause').onclick=()=>{
  paused=!paused;
  text('pause',paused?'Resume':'Pause');
};
$('next').onclick=()=>{
  $('mission').selectedIndex=index+1;
  choose();
  $('mission').focus({preventScroll:true});
};
choose();
SimKit.loop(dt=>{
  if(running&&!paused) run.update(dt);
  render(dt);
  if(running&&run.done) finish();
},{el:$('field'),maxDt:.05});
