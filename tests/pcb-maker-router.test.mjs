import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clonePreset, computeConnectivity, getAllPads } from '../assets/js/lessons/pcb-maker-engine.js';
import { routeChecker, suggestRoute, checkPath } from '../assets/js/lessons/pcb-maker-router.mjs';

function fixture() {
  const board = clonePreset('blank');
  board.components = [10,40].map((x,i) => ({
    id:'r'+i, ref:'R'+i, type:'r_0805', x, y:15, rot: i ? 180 : 0,
    side:'F', padNets:{1:'', 2:'SIG'},
  }));
  return board;
}
const options = { net:'SIG', layer:'F.Cu', width:.4 };

test('suggestions detour around copper, leave board untouched and connect pad centers', () => {
  const board = fixture();
  board.traces.push({id:'t1',net:'other',layer:'F.Cu',width:.6,points:[{x:25,y:12},{x:25,y:18}]});
  const wire = computeConnectivity(board).ratsnest[0];
  const snapshot = JSON.stringify(board);
  const route = suggestRoute(board,wire,'F.Cu',.4);
  assert.equal(JSON.stringify(board),snapshot);
  assert.ok(route.points.length > 2);
  assert.equal(checkPath(routeChecker(board,options),route.points),'');
  assert.match(suggestRoute(board,wire,'B.Cu',.4).error,/Both pads/);
  board.traces.push({...route,id:'t2'});
  assert.equal(computeConnectivity(board).unroutedCount,0);
});

test('clearance protects edges, holes, SMD pads, vias and only same-layer foreign copper', () => {
  const b = fixture();
  const p = getAllPads(b)[0];
  b.components.push(...clonePreset('blank').components);
  b.traces.push({layer:'B.Cu',width:.5,net:'GND',points:[{x:24,y:7},{x:24,y:12}]});
  b.vias.push({x:15,y:9,outer:.8,net:'OTHER'});
  const check = routeChecker(b,options);
  const at = (x,y) => check({x,y},{x,y});
  assert.match(at(.1,15),/edge/);
  assert.match(at(4,4),/H1/);
  assert.match(at(p.x,p.y),/R0/);
  assert.match(at(15,9),/Via/);
  assert.equal(at(24,9),'');
  assert.match(routeChecker(b,{...options,layer:'B.Cu'})({x:23,y:9},{x:25,y:9}),/Trace/);
  assert.match(routeChecker(b,{...options,width:.1})(p,p),/minimum/);
});

test('a continuous copper barrier produces no suggestion', () => {
  const b = fixture();
  b.traces.push({layer:'F.Cu',width:1,net:'GND',points:[{x:25,y:0},{x:25,y:40}]});
  const result = suggestRoute(b,computeConnectivity(b).ratsnest[0],'F.Cu',.4);
  assert.match(result.error,/No clear path/);
});
