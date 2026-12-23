import { actions } from './robot-missions.mjs';

// Separate physical interventions from motor commands. Each file ends before
// the next intervention and the operator starts the next leg explicitly.
export function transfer(route,kit,cell,cal,delay=0){
  if(!['dash','nxt','car'].includes(kit) || ![20,30,50].includes(cell)) throw Error('Choose a kit and grid spacing.');
  if(kit==='nxt' && !(cal.wheel>=30 && cal.wheel<=120 && cal.turn>=30 && cal.turn<=720)) throw Error('Check wheel diameter and turn degrees.');
  if(kit==='car' && ![cal.drive,cal.spin,cal.slow].every(t=>t>=.1 && t<=8)) throw Error('Enter measured drive times between 0.1 and 8 seconds.');
  const parts=[];
  const n=value=>({kind:kit==='car'?'num':'number',value});
  let steps=[];
  function close(){
    if(!steps.length) return;
    const program=kit==='nxt'?{version:2,steps}:kit==='car'?{version:1,name:'Academy route',steps}:{version:1,model:'dash',repeat:1,steps};
    parts.push({program});
    steps=[];
  }
  for(const key of route){
    if(!Object.hasOwn(actions,key)) throw Error('Unknown command.');
    if(['scan','pick','drop'].includes(key)){
      close();
      parts.push({manual:actions[key]});
      continue;
    }
    const turn=key==='left'||key==='right';
    const slow=key==='slow';
    const dir=key==='back'?'backward':slow?'forward':key;
    const group=[];
    if(delay) group.push(kit==='nxt'?{type:'wait',ms:n(1000)}:kit==='car'?{type:'wait',secs:n(1)}:{type:'wait',value:1});
    if(kit==='dash'){
      if(turn) group.push({type:key,value:90});
      else {
        const chunks=Math.ceil(cell/24);
        for(let i=0;i<chunks;i++) group.push({type:key==='back'?'reverse':key,value:Math.floor((i+1)*cell/chunks)-Math.floor(i*cell/chunks)});
      }
    } else if(kit==='nxt'){
      const power=slow?18:35;
      const degrees=turn?Math.round(cal.turn):Math.round(cell*10*360/(Math.PI*cal.wheel));
      const count=Math.ceil(degrees/720);
      for(let i=0;i<count;i++) group.push({type:'drive',
        left:n(['left','backward'].includes(dir)?-power:power),
        right:n(['right','backward'].includes(dir)?-power:power),
        degrees:n(Math.floor((i+1)*degrees/count)-Math.floor(i*degrees/count))});
    } else {
      group.push({type:'drive',dir,speed:n(slow?90:150),secs:n(turn?cal.spin:slow?cal.slow:cal.drive)});
    }
    if(kit==='dash' && steps.length+group.length>32) close();
    steps.push(...group);
  }
  close();
  return parts;
}
