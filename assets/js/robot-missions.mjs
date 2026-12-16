import { advance, spawn } from './robot-drive.mjs';
import { commands } from './robot-experiments.mjs';

// Coordinates count half-metre squares east and north of the launch pad.
export const missions = [
  {name:'Special Delivery', brief:'Bring the library books straight to the classroom. Park on the green ring.', par:3,
    stops:[[0,3,'park','Classroom']], walls:[],
    floor:'Tape three squares in a line. Test whether your robot stops on the third mark.'},
  {name:'Lunar Rover', brief:'A one-second radio delay follows every command. Turn east around the crater and scan the sample.', par:5, delay:1,
    stops:[[2,1,'scan','Rock sample']], walls:[[0,2],[1,2]],
    floor:'Give a partner a route. Count one silent second before they follow each instruction.'},
  {name:'Smart Greenhouse', brief:'Scan each growing bed in order. Compare the two simulated soil readings.', par:7,
    stops:[[0,2,'scan','West bed','Soil moisture 28%'],[2,2,'scan','East bed','Soil moisture 61%']], walls:[[1,1],[-1,2]],
    floor:'Place two cards with different moisture readings at the beds. Which would you water first?'},
  {name:'Factory Floor', brief:'Use the gripper to collect a part, then release it at the assembly station.', par:7,
    stops:[[0,2,'pick','Parts bin'],[-2,2,'drop','Assembly']], walls:[[-1,1],[1,2]],
    floor:'Move a foam block between two taped zones. Try a scoop or have a teammate load it.'},
  {name:'Wildlife Research', brief:'Approach the nest quietly. Use Slow for the last square, then scan.', par:4, quiet:true,
    stops:[[0,3,'scan','Nest']], walls:[[-1,3],[1,3]],
    floor:'Measure stopping distance at two speeds. Which approach disturbs a paper nest less?'},
  {name:'Cave Explorer', brief:'Map the passage. Scan the first landmark to reveal the next one.', par:11,
    stops:[[0,2,'scan','Entrance'],[2,2,'scan','Chamber'],[2,4,'scan','Crystal']], walls:[[0,3],[1,3],[1,1],[3,2]],
    floor:'Hide the second landmark until the first scan. Draw the route on graph paper.'},
  {name:'Recycling Center', brief:'Collect the aluminum can and deliver it to metal recycling. Avoid the glass bins.', par:9,
    stops:[[0,1,'pick','Can'],[2,3,'drop','Metal bin']], walls:[[0,2],[1,2]],
    floor:'Sort clean paper and metal props into separate tubs. Change the route for a different material.'},
  {name:'Hospital Courier', brief:'Bypass the closed corridor and park at the pharmacy. A collision ends the run.', par:12,
    stops:[[0,5,'park','Pharmacy']], walls:[[-1,2],[0,2],[1,2],[-1,3],[0,3],[1,3]],
    floor:'Block a taped corridor. Compare two detours by total distance and number of turns.'},
  {name:'Return to Base', brief:'Scan the beacon and return to the launch pad. Each command costs one energy unit.', par:7, budget:8,
    stops:[[0,3,'scan','Beacon'],[0,0,'park','Charger']], walls:[[1,2],[-1,2]],
    floor:'Give your team eight tokens. Spend one per command, including turns and scans.'},
  {name:'Robotics Championship', brief:'Collect the payload, scan the checkpoint, then deliver it beyond the barrier in 15 commands or fewer.', par:13, budget:15,
    stops:[[0,2,'pick','Payload'],[-2,2,'scan','Checkpoint'],[-2,6,'drop','Finish']], walls:[[0,3],[-1,3],[1,3],[-3,4]],
    floor:'Trade programs with a second team. Can they repeat the delivery without coaching?'}
];
export const actions={forward:'Forward',back:'Reverse',left:'Left',right:'Right',slow:'Slow',scan:'Scan',pick:'Pick',drop:'Drop'};
export const position=([x,y])=>[x*.5,1.5-y*.5];
export function missionRun(mission,program){
  const bot=spawn();
  const boxes=mission.walls.map(w=>[...position(w),.42,.42]);
  const run={bot,boxes,index:0,step:0,done:false,passed:false,score:0,log:[],message:'',waiting:false};
  let ticks=0,credit=0;
  function finish(message,passed=false){
    run.done=true;
    run.passed=passed;
    run.message=message;
    bot.left=bot.right=0;
    run.score=passed ? Math.max(70,100-5*Math.max(0,run.step+1-mission.par)) : Math.floor(60*run.index/mission.stops.length);
  }
  function check(action){
    const stop=mission.stops[run.index];
    const [x,z]=position(stop);
    const near=Math.hypot(bot.x-x,bot.z-z)<.1;
    const tool=['scan','pick','drop'].includes(action);
    if(tool && !near) return finish('Move onto the green ring before using '+actions[action]+'.');
    if(tool && stop[2]!==action) return finish('This station needs '+(actions[stop[2]] || 'parking')+'.');
    if(near && (stop[2]==='park' || tool)){
      run.log.push(stop[4] || stop[3]+' ✓');
      run.index++;
      if(run.index===mission.stops.length) return finish('Mission complete.',true);
    }
    if(run.step+1>=mission.budget) return finish('Energy depleted. Try reversing instead of turning around.');
    if(run.step+1>=program.length){
      const [tx,tz]=position(mission.stops[run.index]);
      return finish(near && !tool ? 'Add '+actions[stop[2]]+' at this station.' :
        'Route ended '+Math.round(Math.hypot(bot.x-tx,bot.z-tz)*100)+' cm from the next station.');
    }
    run.step++;
    ticks=0;
  }
  run.update=dt=>{
    if(!program.length) return finish('Add a command first.');
    credit+=dt*120;
    while(credit>=1 && !run.done){
      credit--;
      const action=program[run.step];
      const elapsed=ticks++-(mission.delay||0)*120;
      run.waiting=elapsed<0;
      if(run.waiting) continue;
      const slow=action==='slow';
      const [,left,right]=slow ? ['',.25,.25] : commands[action] || commands.wait;
      const braking=elapsed>=(slow?240:120);
      advance(bot,boxes,braking?0:left,braking?0:right,1/120);
      if(bot.contact) finish('Bumper contact. Turn or reverse before this step.');
      else if(mission.quiet && Math.hypot(bot.x,bot.z)<.49 && Math.abs(bot.left+bot.right)>.51)
        finish('The nest is too close for full speed. Use Slow for the last square.');
      else if(braking && !bot.left && !bot.right) check(action);
    }
  };
  return run;
}
