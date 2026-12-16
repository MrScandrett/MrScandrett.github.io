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
  const state={bot,boxes,step:0,done:false,hit:false,trigger:null};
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
        ticks=0;
        if(state.step+1===steps.length) state.done=true;
        else state.step++;
      }
    }
  };
  return state;
}
