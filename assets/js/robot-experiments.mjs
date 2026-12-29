import { advance, clearance, courses, spawn, track, wheelRadius } from './robot-drive.mjs';

export const commands = {
  forward: ['↑ Forward 50 cm', .5, .5],
  back: ['↓ Reverse 50 cm', -.5, -.5],
  right: ['↷ Right 90°', Math.PI*track/4, -Math.PI*track/4],
  left: ['↶ Left 90°', -Math.PI*track/4, Math.PI*track/4],
  wait: ['Wait 1 second', 0, 0]
};

// Each step drives for its stated duration, then brakes to rest before the next.
export function experiment(kind, settings) {
  const bot=spawn();
  let boxes=courses.open, steps;
  const {speed,time,rpm,ratio,left,right,limit,program,repeats}=settings;
  switch(kind){
    case 'movement': steps=[[speed/100,speed/100,time]]; break;
    case 'motors': {
      const v=rpm/ratio*2*Math.PI*wheelRadius/60;
      steps=[[v,v,2]];
      break;
    }
    case 'steering': steps=[[left/100,right/100,1]];break;
    case 'sensors':
      boxes=courses.depot;
      steps=[[speed/100,speed/100,15]];
      break;
    case 'programming':
      steps=Array.from({length:repeats},()=>program.map(id=>[...commands[id].slice(1),1])).flat();
      break;
    default: throw new Error('Unknown experiment');
  }
  const state={bot,boxes,points:[{x:bot.x,z:bot.z}],step:0,done:false,hit:false,trigger:null};
  let ticks=0,accumulator=0;
  state.update=seconds=>{
    accumulator+=seconds*120;
    while(accumulator>=1 && !state.done){
      accumulator--;
      const [l,r,duration]=steps[state.step];
      if(kind==='sensors' && state.trigger===null && clearance(bot,boxes)*100<=limit+1e-8){
        state.trigger=clearance(bot,boxes)*100;
      }
      const braking=ticks++>=Math.round(duration*120) || state.trigger!==null;
      advance(bot,boxes,braking?0:l,braking?0:r,1/120);
      if(bot.contact){
        state.hit=state.done=true;
        bot.left=bot.right=0;
      } else if(braking && !bot.left && !bot.right){
        state.points.push({x:bot.x,z:bot.z});
        ticks=0;
        if(state.step+1===steps.length) state.done=true;
        else state.step++;
      }
    }
  };
  return state;
}

// Remove stationary turns and merge consecutive moves along the same side.
function squareSide(points) {
  const sides=[];
  for(let i=1;i<points.length;i++){
    const dx=Math.round((points[i].x-points[i-1].x)*100);
    const dz=Math.round((points[i].z-points[i-1].z)*100);
    if(!dx && !dz) continue;
    const direction=Math.atan2(dz,dx);
    const length=Math.hypot(dx,dz);
    if(sides.at(-1)?.direction===direction) sides.at(-1).length+=length;
    else sides.push({direction,length});
  }
  if(sides.length!==4 || !sides.every(s=>s.length===sides[0].length)) return 0;
  const turns=sides.map((s,i)=>Math.sin(sides[(i+1)%4].direction-s.direction));
  return turns.every(t=>Math.abs(t)>.99 && t===turns[0]) ? sides[0].length : 0;
}

export const goals={
  movement:['Center within 2 cm at 60 cm/s','Center within 2 cm at 100 cm/s'],
  sensors:['Stop 20 ± 2 cm away at 50 cm/s','Repeat at 90 cm/s'],
  steering:['Pivot right 90° ± 2° in place','Turn right 90° ± 2° while moving forward'],
  motors:['Travel 113 ± 1 cm with 1:1 gearing','Match that distance with 2:1 gearing'],
  programming:['Close a 50 cm square facing forward','Close a 100 cm square facing forward']
};

export function assess(kind,state,settings){
  const {bot,boxes,done,hit,points}=state;
  if(!done || hit) return -1;
  const cm=bot.distance*100;
  const angle=bot.yaw*180/Math.PI;
  switch(kind){
    case 'movement': return Math.abs(cm-300)<=2 ? [60,100].indexOf(settings.speed) : -1;
    case 'motors': return Math.abs(cm-113)<=1 ? [1,2].indexOf(settings.ratio) : -1;
    case 'sensors': return Math.abs(clearance(bot,boxes)*100-20)<=2 ? [50,90].indexOf(settings.speed) : -1;
    case 'steering':
      if(Math.abs(angle-90)>2) return -1;
      return cm<.01 ? 0 : settings.left+settings.right>0 ? 1 : -1;
    case 'programming':
      if(Math.hypot(bot.x,bot.z-1.5)>.02 || Math.cos(bot.yaw)<.9999) return -1;
      return [50,100].indexOf(squareSide(points));
    default: return -1;
  }
}
