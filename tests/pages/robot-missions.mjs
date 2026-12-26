import assert from 'node:assert/strict';
import {missions,missionRun} from '../../assets/js/robot-missions.mjs';
const keys={F:'forward',L:'left',R:'right',B:'back',S:'scan',P:'pick',D:'drop',Q:'slow'};
const routes=['FFF','FRFFS','FFSRFFS','FFPLFFD','FFQS','FFSRFFSLFFS','FPRFFLFFD','RFFLFFFFFLFF','FFFSBBB','FFPLFFSRFFFFD'];
function tryRoute(index,code){
  const state=missionRun(missions[index],[...code].map(k=>keys[k]));
  for(let i=0;i<1200&&!state.done;i++) state.update(1/30);
  assert.ok(state.done);
  return state;
}
assert.equal(routes.length,missions.length);
routes.forEach((code,index)=>{
  const state=tryRoute(index,code);
  assert.equal(state.score,100,missions[index].name+' '+state.message);
  assert.equal(state.index,missions[index].stops.length);
  assert.ok(!tryRoute(index,code.slice(0,-1)).passed);
});
assert.equal(tryRoute(0,'LRFFF').score,90);
assert.match(tryRoute(1,'FF').message,/contact/);
assert.match(tryRoute(4,'FFFS').message,/Slow/);
assert.match(tryRoute(8,'LRFFFSBBB').message,/depleted/);
assert.match(tryRoute(3,'FFD').message,/Pick/);
assert.equal(tryRoute(2,'FFS').score,30);
console.log('All ten routes, partial credit, wrong actions, noise, energy and collisions passed.');

import {transfer} from '../../assets/js/robot-transfer.mjs';
import {checkProgram} from '../../assets/js/nxt/program.mjs';
import car from '../../assets/js/elegoo-program.js';
const cal={wheel:56,turn:193,drive:1,spin:.55,slow:2};
for(const kit of ['dash','nxt','car']) for(const cell of [20,30,50]){
  routes.forEach((code,i)=>{
    const route=[...code].map(k=>keys[k]);
    const parts=transfer(route,kit,cell,cal,missions[i].delay);
    assert.equal(parts.filter(p=>p.manual).length,code.match(/[SPD]/g)?.length||0);
    for(const {program} of parts){
      if(!program) continue;
      if(kit==='nxt'){
        checkProgram(program);
        for(const step of program.steps) if(step.type==='drive') assert.ok(step.degrees.value<=720);
      } else if(kit==='car') car.checkProgram(program);
      else {
        assert.ok(program.steps.length<=32);
        for(const step of program.steps) if(['forward','reverse','slow'].includes(step.type)) assert.ok(step.value>=3&&step.value<=24);
      }
    }
    if(kit==='dash'){
      const cm=parts.flatMap(p=>p.program?.steps||[]).reduce((total,s)=>total+(['forward','reverse','slow'].includes(s.type)?s.value:0),0);
      assert.equal(cm,cell*code.match(/[FBQ]/g).length);
    }
  });
}
assert.throws(()=>transfer(['forward'],'car',30,{}));
assert.throws(()=>transfer(['forward'],'nxt',30,{wheel:0,turn:193}));
assert.equal(transfer(['left'],'nxt',30,cal)[0].program.steps[0].left.value,-35);
console.log('90 mission / robot / grid combinations passed.');
