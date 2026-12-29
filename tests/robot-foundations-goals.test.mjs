import test from 'node:test';
import assert from 'node:assert/strict';
import {experiment, assess} from '../assets/js/robot-experiments.mjs';

const solutions={
  movement:[{speed:60,time:5},{speed:100,time:3}],
  motors:[{rpm:60,ratio:1},{rpm:120,ratio:2}],
  steering:[{left:25,right:-25},{left:55,right:5}],
  sensors:[{speed:50,limit:25},{speed:90,limit:35}],
  programming:[{program:['forward','right'],repeats:4},{program:['forward','forward','left'],repeats:4}]
};
for(const [kind,pair] of Object.entries(solutions)){
  test(kind+' goals work at both frame rates',()=>{
    for(const fps of [24,60]) pair.forEach((settings,index)=>{
      const state=experiment(kind,settings);
      assert.equal(assess(kind,state,settings),-1);
      for(let frame=0;frame<fps*30 && !state.done;frame++) state.update(1/fps);
      assert.equal(assess(kind,state,settings),index);
    });
  });
}
test('spins, retracing, contact and idle loops earn no credit',()=>{
  for(const program of [['right'],['forward','back'],['forward'],['wait']]){
    const settings={program,repeats:4};
    const state=experiment('programming',settings);
    state.update(30);
    assert.equal(assess('programming',state,settings),-1);
  }
});
