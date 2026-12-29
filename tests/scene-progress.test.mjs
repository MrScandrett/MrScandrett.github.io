import test from 'node:test';
import assert from 'node:assert/strict';
import { keys, anglesFor, resumePlanet, restorePicks } from '../assets/js/vr/scene-progress.mjs';
import { toolForKey, toolsForPage, toolById } from '../assets/js/drive-sync/tools.mjs';

test('My Work owns all three progress records and resume routes', () => {
  for (const [id,key] of Object.entries(keys)) {
    assert.equal(toolForKey(key)?.id,id);
    assert.ok(toolsForPage(toolById(id).href).includes(id));
    assert.notEqual(toolForKey(key+'-settings')?.id,id);
  }
  assert.ok(toolsForPage('apps/bark-park/').includes('bark-park'));
});
test('expedition skips completed planets and discards malformed views', () => {
  const data = {views:[[0,1,2],[2,2,3,-1,null],{},[1]]};
  const logs = data.views.map((_,i)=>anglesFor(data,i));
  assert.deepEqual([...logs[1]],[2]);
  assert.equal(logs[2].size,0);
  assert.equal(resumePlanet(logs,3),3);
  assert.equal(resumePlanet(logs,0),1);
  assert.equal(resumePlanet(logs,NaN),1);
  assert.equal(resumePlanet([logs[0]],0),0);
});
test('curator restores the live manifest object once per wing and skips removed works', () => {
  const wings = [{works:[{slug:'a'},{slug:'b'}]},{works:[{slug:'c'}]}];
  const picks = restorePicks(wings,{picks:['gone','a','a','b']});
  assert.equal(picks.size,1);
  assert.equal(picks.get(wings[0]),wings[0].works[0]);
  assert.equal(restorePicks(wings,{picks:'abc'}).size,0);
});
