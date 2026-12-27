import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOTPRINTS, clonePreset } from '../assets/js/lessons/pcb-maker-engine.js';
import {
  BOARD_THICKNESS, MAX_SHELL_PARTS, PART_HEIGHTS, addShells, checkFit, importShell, openProjectFile, placeShell, projectFile, triangleHitsBox,
} from '../assets/js/lessons/pcb-maker-shell.mjs';

/** A box as 12 triangles; `inside` turns it into the walls of a hollow. */
function box([x0, y0, z0], [x1, y1, z1], inside = false) {
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const faces = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  return faces.map((f) => (inside ? [...f].reverse() : f).map((i) => c[i]));
}
/** A closed case: outer size, with an air space 2 mm in from every side. */
const caseOf = (w, d, h) => [...box([0, 0, 0], [w, d, h]), ...box([2, 2, 2], [w - 2, d - 2, h - 2], true)];

function stl(tris) {
  const view = new DataView(new ArrayBuffer(84 + tris.length * 50));
  view.setUint32(80, tris.length, true);
  tris.forEach((t, i) => t.flat().forEach((v, k) => view.setFloat32(84 + i * 50 + 12 + k * 4, v, true)));
  return new Uint8Array(view.buffer);
}

async function boardWith(tris, preset = 'blank', name = 'case.stl') {
  const project = clonePreset(preset);
  const models = new Map();
  const parts = addShells(project, await importShell(stl(tris), name), models);
  return { project, models, parts };
}

test('every footprint has a height for the fit check', () => {
  assert.deepEqual(Object.keys(PART_HEIGHTS).sort(), Object.keys(FOOTPRINTS).sort());
});

test('a triangle and a box: apart, touching, through, and past a corner', () => {
  const lo = [0, 0, 0], hi = [2, 2, 2];
  assert.equal(triangleHitsBox([5, 0, 0], [6, 0, 0], [5, 1, 0], lo, hi), false);
  assert.equal(triangleHitsBox([-9, 1, 1], [9, 1, 1], [9, 1.5, 1], lo, hi), true);       // no corner inside the box
  assert.equal(triangleHitsBox([1, 1, 1], [1.1, 1, 1], [1, 1.1, 1], lo, hi), true);      // wholly inside
  assert.equal(triangleHitsBox([3.5, 1, 1], [1, 3.5, 1], [3.5, 3.5, 1], lo, hi), false); // boxes overlap, shapes don't
});

test('a shell is centered on the board and turned the way it looks from above', async () => {
  // An L: a long bar to the right along the front, and a short one going away from you at the left.
  const { project, models, parts } = await boardWith([...box([0, 0, 0], [30, 4, 3]), ...box([0, 4, 0], [4, 20, 3])]);
  const placed = placeShell(models.get(parts[0].asset), parts[0], project.board);
  assert.deepEqual(placed.size.map(Math.round), [30, 20, 3]);
  assert.ok(Math.abs((placed.min[0] + placed.max[0]) / 2 - project.board.width / 2) < 1e-4);
  const farRight = Array.from(placed.vertices).filter((_, i) => i % 3 === 0).map((x, i) => [x, placed.vertices[i * 3 + 1]]).filter(([x]) => x > placed.max[0] - 1);
  assert.ok(farRight.every(([, y]) => y > project.board.height / 2), 'the front of the model is the bottom of the drawing');
  parts[0].rx = 90;
  assert.deepEqual(placeShell(models.get(parts[0].asset), parts[0], project.board).size.map(Math.round), [30, 3, 20]);
  parts[0].unit = 'cm';
  assert.deepEqual(placeShell(models.get(parts[0].asset), parts[0], project.board).size.map(Math.round), [300, 30, 200]);
});

test('a roomy case is clear, a tight one hits the board, a solid block buries it', async () => {
  const { width: w, height: h } = clonePreset('smart_plant').board;
  const roomy = await boardWith(caseOf(w + 20, h + 20, 40), 'smart_plant');
  assert.deepEqual(checkFit(roomy.project, roomy.models).hits, []);
  assert.equal(checkFit(roomy.project, roomy.models).outside, false);

  const tight = await boardWith(caseOf(w + 2, h + 2, 40), 'smart_plant');
  assert.ok(checkFit(tight.project, tight.models).hits.some((x) => x.board));

  const block = await boardWith(box([0, 0, 0], [w + 40, h + 40, 60]), 'smart_plant');
  block.parts[0].z = -20;
  assert.ok(checkFit(block.project, block.models).hits.some((x) => x.board), 'no surface touches the board, but it is inside the plastic');

  const small = await boardWith(box([0, 0, 0], [10, 10, 2]), 'smart_plant');
  small.parts[0].z = -10;
  assert.equal(checkFit(small.project, small.models).outside, true);
  small.parts[0].hidden = true;
  assert.equal(checkFit(small.project, small.models).size, null);
});

test('a lid that is too low names the part it hits', async () => {
  const project = clonePreset('blank');
  const { width: w, height: h } = project.board;
  project.components.push({ id: 'c99', ref: 'RV1', type: 'pot_9mm', value: '10k', x: w / 2, y: h / 2, rot: 0, side: 'F', padNets: {} });
  const models = new Map();
  const [lid] = addShells(project, await importShell(stl(box([0, 0, 0], [w, h, 2])), 'lid.stl'), models);
  lid.z = BOARD_THICKNESS + 10;
  assert.deepEqual(checkFit(project, models).hits, [{ shell: 'lid', what: 'RV1', board: false }]);
  lid.z = BOARD_THICKNESS + PART_HEIGHTS.pot_9mm;
  assert.deepEqual(checkFit(project, models).hits, []);
});

test('a base and lid side by side in one file come in as two parts, stacked', async () => {
  const base = caseOf(60, 40, 15), lid = box([80, 0, 0], [140, 40, 3]);
  const { project, parts, models } = await boardWith([...base, ...lid]);
  assert.equal(parts.length, 2);
  assert.equal(parts[1].z, parts[0].z + placeShell(models.get(parts[0].asset), parts[0], project.board).size[2]);
  assert.equal(parts[1].x, 0);
  const whole = await boardWith(base);
  assert.equal(whole.parts.length, 1, 'the hollow inside a case is not a second part');
});

test('a saved file carries its models and opens the same; a damaged one is refused', async () => {
  const { project, models, parts } = await boardWith(caseOf(90, 70, 30));
  Object.assign(parts[0], { x: 1.5, y: -2, z: -6, rz: 90, solid: 60 });
  const file = projectFile(project, models);
  const opened = new Map();
  const again = openProjectFile(file, opened);
  assert.deepEqual(again.shells, project.shells);
  assert.deepEqual(opened.get(parts[0].asset).triangles, models.get(parts[0].asset).triangles);
  assert.equal(projectFile(again, opened), file);

  const broken = JSON.parse(file);
  broken.models[parts[0].asset].vertices = broken.models[parts[0].asset].vertices.replace(/^..../, 'zzzz');
  assert.throws(() => openProjectFile(JSON.stringify(broken), new Map()), /damaged/);
  assert.equal(JSON.parse(projectFile(clonePreset('blank'), models)).models, undefined);
});

test('a file that is not a model, and a fifth part, say what is wrong', async () => {
  await assert.rejects(importShell(new TextEncoder().encode('hello'), 'notes.txt'), /STL, OBJ and 3MF/);
  const { project, models } = await boardWith(box([0, 0, 0], [5, 5, 5]));
  const more = await importShell(stl(box([0, 0, 0], [5, 5, 5])), 'x.stl');
  while (project.shells.length < MAX_SHELL_PARTS) addShells(project, more, models);
  assert.throws(() => addShells(project, more, models), /4 shell parts/);
});

test('classroom ZIP contents reopen with embedded case, sheet positions and new parts', async () => {
  const { classroomFiles } = await import('../assets/js/lessons/pcb-maker-share.mjs');
  const { project, models } = await boardWith(caseOf(80,60,20),'led_badge');
  project.components.push({id:'extra',ref:'J2',type:'hdr_1x8',value:'Outputs',x:23,y:6,side:'F',rot:0,padNets:{1:'GND'},sheet:{x:72,y:500}});
  const files = classroomFiles(project,models,'Check the header');
  assert.equal(Object.keys(files).length,5);
  assert.match(files['README.txt'],/Check the header/);
  const loaded = new Map();
  const reopened = openProjectFile(files['maker-badge.pcb.json'],loaded);
  assert.deepEqual(reopened.components.at(-1),project.components.at(-1));
  assert.deepEqual(reopened.traces,project.traces);
  assert.ok(loaded.has(reopened.shells[0].asset));
  assert.deepEqual(checkFit(reopened,loaded),checkFit(project,models));
  assert.throws(()=>classroomFiles(project,new Map()), /Missing enclosure model/);
});
