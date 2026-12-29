import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../student-projects/Eason/interactive-virtual-fishtank/ecology.js',import.meta.url),'utf8');
const {step,tank,exchangeWater,risk} = await import('data:text/javascript,'+encodeURIComponent(source));
function run(w,light,air,temp=25,n=7){
  for(let i=0;i<1800;i++) step(w,1/60,n,light,air,temp);
  return w;
}
const start=tank();
test('darkness without aeration stresses the school and restoring both allows recovery',()=>{
  const w=run({...start},false,false);
  assert.ok(w.o2<5 && w.ph<start.ph-0.2 && w.health<1);
  run(w,true,true);
  assert.ok(w.o2>6 && w.ph>8 && w.health>.8);
});
test('warming and crowding lower oxygen',()=>{
  const normal=run({...start},true,true);
  assert.ok(run({...start},true,true,32).o2<normal.o2);
  assert.ok(run({...start},true,true,25,20).o2<normal.o2);
});
test('new filter produces sequential ammonia and nitrite peaks, then stabilizes',()=>{
  const w={...tank(),first:.025,second:.025};
  const peaks={ammonia:0,nitrite:0},times={};
  for(let i=0;i<7200;i++){
    step(w,1/60,7,true,true,25);
    for(const key in peaks) if(w[key]>peaks[key]){peaks[key]=w[key];times[key]=i}
  }
  assert.ok(times.ammonia<times.nitrite && peaks.ammonia>.1 && peaks.nitrite>.1);
  assert.ok(w.ammonia<.05 && w.nitrite<.05 && w.algae>start.algae);
});
test('overloaded filter stresses fish and recovers after intervention',()=>{
  const w=run({...tank(),first:.025,second:.025,waste:.8},true,true,25,20);
  assert.ok(risk(w) && w.health<.7);
  const before={...w};
  exchangeWater(w);
  for(const key of ['ammonia','nitrite','nitrate']) assert.equal(w[key],before[key]*.7);
  for(const key of ['first','second','algae']) assert.equal(w[key],before[key]);
  w.first=w.second=1;
  for(let i=0;i<5;i++) run(w,true,true);
  assert.ok(!risk(w) && w.health>.9);
});
test('light supports uptake and darkness suppresses it',()=>{
  const lit=run(tank(),true,true), dark=run(tank(),false,true);
  assert.ok(lit.algae>dark.algae && lit.nitrate<dark.nitrate);
});
