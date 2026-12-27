import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOTPRINTS, clonePreset, matchesFootprint, parseProject, generateManufacturingFiles } from '../assets/js/lessons/pcb-maker-engine.js';
import { simulateDC } from '../assets/js/lessons/pcb-maker-dc.mjs';

test('new library entries survive save, placement and manufacturing review', () => {
  const parts = Object.values(FOOTPRINTS).filter(fp=>/0603|1206|hdr_1x[23568]|c_disc/.test(fp.type));
  assert.equal(parts.length,12);
  for (const fp of parts) {
    const p = clonePreset('blank');
    p.components = [{type:fp.type,id:'test',ref:fp.refPrefix+'1',value:fp.defaultValue,x:20,y:20,rot:90,side:'F',padNets:{}}];
    const board = parseProject(JSON.stringify(p));
    assert.equal(board.components[0].type,fp.type);
    assert.ok(fp.pads.every(pin=>!pin.defaultNet));
    const {review,files,slug} = generateManufacturingFiles(board);
    assert.equal(review.errors,0,fp.type);
    assert.equal(review.plated.length,fp.mount==='THT'?fp.pads.length:0);
    assert.ok(files[slug+'-BOM.csv'].includes(fp.defaultValue));
  }
});

test('search by pin, mount and package, DC models, and unsupported projects', () => {
  assert.ok(matchesFootprint(FOOTPRINTS.hdr_1x4,'SDA','All','THT'));
  assert.ok(matchesFootprint(FOOTPRINTS.hdr_1x8,'1x8','On board','All',new Set(['hdr_1x8'])));
  assert.ok(matchesFootprint(FOOTPRINTS.r_0603,'0603 resistor','DC models','SMD'));
  assert.ok(!matchesFootprint(FOOTPRINTS.c_disc,'','DC models','All'));
  const board=clonePreset('led_badge');
  board.components.find(c=>c.ref==='R1').type='r_1206';
  board.components.find(c=>c.ref==='D1').type='led_0603';
  const dc = simulateDC(board,{supply:'VBAT',ground:'GND',volts:3.7,closed:new Set(['sw1'])});
  assert.ok(dc.branches.find(t=>t.ref==='D1').amps>0);
  board.components[0].type='future_part';
  assert.throws(()=>parseProject(JSON.stringify(board)),/Unknown footprint/);
});
