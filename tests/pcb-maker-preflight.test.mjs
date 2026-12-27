import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clonePreset, fabricationReview, generateManufacturingFiles, runDRC, getAllPads } from '../assets/js/lessons/pcb-maker-engine.js';

test('preflight distinguishes explicit ground copper from the visual pour without editing drafts', () => {
  const p = clonePreset('led_badge');
  assert.equal(fabricationReview(p).errors,0);
  p.traces = p.traces.filter(t=>t.net!=='GND');
  const before = JSON.stringify(p);
  assert.equal(runDRC(p).errors,0);
  const {review,files,slug} = generateManufacturingFiles(p);
  assert.equal(review.open.length,2);
  assert.ok(review.open.every(w=>w.net==='GND'));
  assert.match(files[slug+'-Preflight.txt'],/ERROR \[OPEN\] GND/);
  assert.equal(JSON.stringify(p),before);
});

test('drill tables separate mounting holes and plated pins and vias', () => {
  const p = clonePreset('led_badge');
  p.vias.push({id:'v1',x:9,y:9,outer:.7,drill:.35,net:'SIGNAL'});
  const {files,slug} = generateManufacturingFiles(p);
  const plated = files[slug+'-PTH.drl'], mount = files[slug+'-NPTH.drl'];
  assert.equal(plated.match(/^X/gm).length,15);
  assert.equal(mount.match(/^X/gm).length,1);
  assert.match(mount,/C3\.200/);
  assert.doesNotMatch(plated,/C3\.200/);
  assert.match(plated,/C0\.350/);
  p.components = p.components.filter(c=>c.type!=='mount_m3');
  assert.ok(!Object.keys(generateManufacturingFiles(p).files).some(f=>f.endsWith('NPTH.drl')));
});

test('fabrication limits catch narrow rings, near-edge copper, drill collisions and conflicting references', () => {
  const p = clonePreset('blank');
  p.components[1].ref = 'h1';
  p.vias.push({id:'v1',x:4,y:4,outer:.4,drill:.25,net:'GND'});
  p.traces.push({id:'t',points:[{x:.25,y:1},{x:4,y:4}],width:.1,net:'SIG',layer:'F.Cu'});
  const codes = fabricationReview(p).issues.map(i=>i.code);
  for (const code of ['REFERENCE','DRILL_OVERLAP','RING','VIA_SIZE','DRILL','EDGE_GAP','TRACE_SIZE','TRACE_GAP']) assert.ok(codes.includes(code),code);
});

test('rotated rectangular apertures match copper and mask, and square corners stay square', () => {
  const p = clonePreset('blank');
  p.board.cornerRadius = 0;
  p.components = [{id:'r',ref:'R1',type:'r_0805',x:20,y:20,side:'F',rot:90,padNets:{}}];
  const pad = getAllPads(p)[0];
  const {files,slug}=generateManufacturingFiles(p);
  for (const [ext,extra] of [['Cu.gtl',0],['Mask.gts',.1]]) {
    assert.ok(files[slug+'-F_'+ext].includes('R,'+(pad.h+extra).toFixed(4)+'X'+(pad.w+extra).toFixed(4)));
  }
  assert.equal(files[slug+'-Edge_Cuts.gm1'].match(/D01\*/g).length,4);
});

test('the editor snap tolerance cannot bridge a real gap in a Gerber trace', () => {
  const p = clonePreset('blank');
  p.components = [10,30].map((x,i)=>({id:'d'+i,ref:'D'+i,type:'led_5mm',x,y:14,rot:0,side:'F',padNets:{1:'TEST',2:''}}));
  const [a,b] = getAllPads(p).filter(pin=>pin.net==='TEST');
  p.traces = [{id:'t',layer:'F.Cu',net:'TEST',width:.3,points:[a,{x:19.5,y:a.y}]},
              {id:'u',layer:'F.Cu',net:'TEST',width:.3,points:[{x:19.85,y:a.y},b]}];
  assert.equal(runDRC(p).connectivity.unroutedCount,0);
  assert.equal(fabricationReview(p).open.length,1);
});
