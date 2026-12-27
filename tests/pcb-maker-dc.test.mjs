import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clonePreset } from '../assets/js/lessons/pcb-maker-engine.js';
import { resistance, simulateDC } from '../assets/js/lessons/pcb-maker-dc.mjs';

const setup = { supply:'VBAT', ground:'GND', volts:3.7 };
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a + ' ≠ ' + b);

test('badge switch, LED thresholds, conservation of current and no project mutation', () => {
  const board = clonePreset('led_badge');
  const original = JSON.stringify(board);
  const off = simulateDC(board, setup);
  assert.equal(off.amps,0);
  assert.equal(off.voltages.get('SW_OUT'),null);
  const closed = new Set(['sw1']);
  const on = simulateDC(board, {...setup,closed});
  close(on.amps, (3.7*2-1.9-3)/(220+10+.05*2));
  close(on.amps,on.branches.filter(t=>t.vf).reduce((sum,t)=>sum+t.amps,0));
  const low = simulateDC(board,{...setup,closed,volts:2.5});
  const leds = low.branches.filter(t=>t.vf);
  assert.ok(leds[0].amps>0);
  assert.equal(leds[1].amps,0);
  assert.equal(JSON.stringify(board), original);
});

test('resistor notation, variable divider and unsupported parts', () => {
  assert.equal(resistance('4k7'),4700);
  assert.equal(resistance('10kΩ PITCH'),10000);
  assert.equal(resistance('2.2M'),2200000);
  assert.ok(Number.isNaN(resistance('100µF')));
  const board = clonePreset('macro_synth');
  const pot = board.components.find(c=>c.type==='pot_9mm');
  const result = simulateDC(board, {...setup,supply:'+3V3',volts:3.3,positions:new Map([[pot.id,25]])});
  close(result.voltages.get('POT'),.825);
  assert.ok(result.notes.some(s=>s.includes('not simulated')));
  assert.ok(simulateDC(board,{...setup,supply:'GND'}).error);
});

test('reverse bias and excessive forward current', () => {
  const board = clonePreset('led_badge');
  const backwards = simulateDC(board,{...setup,supply:'GND',ground:'LED1_A'});
  close(backwards.amps,0);
  const forward = simulateDC(board,{...setup,supply:'LED1_A'});
  assert.ok(forward.notes.some(s=>s.includes('20 mA')));
});
