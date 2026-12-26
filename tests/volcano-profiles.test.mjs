// Every eruption profile in the volcano lesson: reservoirs fit, stages match the timeline, every number names its source.
// The live diagnostics are tested in volcano-physics.test.mjs.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const context={window:{}};
vm.runInNewContext(readFileSync(new URL('../assets/js/volcano-history.js', import.meta.url), 'utf8'),context);
for(const [id,record] of Object.entries(context.window.VolcanoHistory)) {
 test(`${id}: reservoirs, stages and provenance`,()=>{
  const p=record.conduit;
  for(const r of p.reservoirs){assert.ok(r.depthKm-r.ryKm>=0);assert.ok(r.depthKm+r.ryKm<=p.maxDepthKm);assert.ok(r.meltFraction>0&&r.meltFraction<=1);}
  assert.deepEqual(Array.from(p.stages,s=>s.at),Array.from(record.timeline,s=>s.at));
  assert.deepEqual(Array.from(p.stages,s=>s.key),Array.from(record.timeline,s=>s.label));
  const walk=(value,meta,path)=>{
   if(Array.isArray(value))return value.forEach((v,i)=>walk(v,meta?.[i],`${path}.${i}`));
   if(value && typeof value==='object')return Object.entries(value).filter(([k])=>!['sources','evidence','provenance'].includes(k)).forEach(([k,v])=>walk(v,meta?.[k],`${path}.${k}`));
   assert.ok(meta?.src && p.sources[meta.src],path); assert.ok(['measured','inferred','debated','illustrative'].includes(meta.confidence),path);
  };walk(p,p.provenance,id);
  for(const r of p.reservoirs)for(const e of Object.values(r.evidence)){assert.ok(p.sources[e.src]);assert.ok(['measured','inferred','debated','illustrative'].includes(e.confidence));}
  // Each sheet endpoint must touch a reservoir, another sheet or the edifice.
  const attached=(x,y,d)=>p.reservoirs.some(r=>((x-r.x)/r.rxKm)**2+((y-r.depthKm)/r.ryKm)**2<=1.2) || p.dikes.some(o=>o!==d&&[[o.x1,o.y1],[o.x2,o.y2]].some(([ox,oy])=>Math.hypot(x-ox,y-oy)<.3)) || y<=0;
  for(const d of p.dikes){assert.ok(attached(d.x1,d.y1,d),`${id} feeder origin`);assert.ok(attached(d.x2,d.y2,d),`${id} feeder end`);}
  if(id==='yellowstone')assert.equal(p.dikes.length,0);
 });
}
