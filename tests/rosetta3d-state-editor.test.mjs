import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createStateEditor } from '../assets/js/rosetta3d/state-editor.mjs';
import { ANIM_DEFAULTS, createGraph, transitionSettings } from '../assets/js/rosetta3d/animation-graph.mjs';
import { packProject, unpackProject } from '../assets/js/rosetta3d/project.mjs';
import { emptyScene } from '../assets/js/rosetta3d/scene-edit.mjs';

const clips = Object.fromEntries(['idle','jump','fall','land','crouch','crouchWalk'].map(k => [k,{duration:1}]));
const actor = { state:'idle', grounded:true, speed:0, vel:[0,0,0], landings:0,
  config:{height:1.7, gravity:9.81, jumpHeight:1.2, walkSpeed:2, runSpeed:5} };
const air = y => ({ ...actor, state:y>0?'jump':'fall', grounded:false, vel:[0,y,0] });
test('directional blends and fall trigger change poses without changing the player', () => {
  const transitions = transitionSettings({fallSpeed:2, fades:{'ground-jump':0,'jump-fall':.4}});
  const graph = createGraph(clips,{...ANIM_DEFAULTS,transitions});
  graph.step(.01,air(3));
  assert.equal(graph.weights.jump,1);
  graph.step(.01,air(-1));
  assert.equal(graph.layer,'jump');
  graph.step(.1,air(-3));
  assert.equal(graph.weights.fall,.25);
  assert.deepEqual(graph.lastTransition,['jump','fall']);
  graph.step(.01,{...actor,landings:1});
  assert.equal(graph.layer,'land');
  assert.ok(Math.abs(Object.values(graph.weights).reduce((a,b)=>a+b,0)-1)<1e-6);
});
test('landing and crouch speed settings respect thresholds and missing clips', () => {
  const settings={...ANIM_DEFAULTS,fade:0,transitions:transitionSettings({impact:5,landSpeed:1,creep:1})};
  const g=createGraph(clips,settings);
  g.step(.05,air(-4)); g.step(.05,{...actor,landings:1});
  assert.equal(g.layer,'ground');
  g.step(.05,{...air(-6),landings:1}); g.step(.05,{...actor,landings:2,speed:1.5});
  assert.equal(g.layer,'ground');
  g.step(.05,{...actor,landings:2,crouched:true,speed:.8});
  assert.equal(g.weights.crouch,1);
  g.step(.05,{...actor,landings:2,crouched:true,speed:1.2});
  assert.equal(g.weights.crouchWalk,1);
  const sparse=createGraph({idle:clips.idle,jump:clips.jump},settings);
  sparse.step(.05,air(-8)); assert.equal(sparse.layer,'jump');
});
test('project round trip preserves valid overrides and rejects unknown edges',async()=>{
  const transitions=transitionSettings({fallSpeed:99,impact:NaN,fades:{'jump-fall':.22,'bad-edge':.3,'fall-land':-1}});
  assert.deepEqual(transitions.fades,{'jump-fall':.22,'fall-land':0});
  assert.equal(transitions.fallSpeed,5); assert.equal(transitions.impact,2.5);
  const bytes=new Uint8Array(readFileSync(new URL('../assets/models/animation-studio/quaternius-human.glb',import.meta.url)));
  const file=packProject(emptyScene(),{bytes,filename:'hero.glb',height:1.7},{anim:{transitions}});
  assert.deepEqual((await unpackProject(file)).settings.anim.transitions,transitions);
});
test('live editor tracks the last edge, edits its fade and resets without changing global blend', t=>{
  const {window}=new JSDOM(readFileSync(new URL('../game-studio.html',import.meta.url),'utf8'));
  globalThis.document=window.document; globalThis.Option=window.Option;
  t.after(()=>{window.close(); delete globalThis.document; delete globalThis.Option;});
  const anim={...ANIM_DEFAULTS,transitions:transitionSettings()};
  let saves=0;
  const editor=createStateEditor(anim,()=>saves++),g=createGraph(clips,anim);
  const el=id=>document.getElementById('gs-'+id);
  g.step(.1,air(3)); g.step(.1,air(-2)); editor.update(g);
  el('last-edge').click();
  assert.equal(el('from').value,'jump'); assert.equal(el('to').value,'fall');
  el('edge-time').value='.32'; el('edge-time').dispatchEvent(new window.Event('input'));
  assert.equal(anim.transitions.fades['jump-fall'],.32);
  el('machine-reset').click();
  assert.deepEqual(anim.transitions,transitionSettings());
  assert.equal(saves,2); assert.equal(anim.fade,.15);
});
