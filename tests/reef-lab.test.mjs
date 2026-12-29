import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../student-projects/Eason/interactive-virtual-fishtank/ecology.js',import.meta.url),'utf8');
const {step} = await import('data:text/javascript,'+encodeURIComponent(source));
function run(w,light,air,temp=25,n=7){
  for(let i=0;i<1800;i++) step(w,1/60,n,light,air,temp);
  return w;
}
const start={o2:7,ph:8.1,temp:25,waste:.12,health:1};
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
