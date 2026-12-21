import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../assets/vendor/three-bundle.min.js';
import { boardToWorld, worldToBoard, createPinballWorld, fitPinballCamera } from '../assets/js/pinball/pinball-3d.mjs';
import { W, H, BALL_R, PART_TYPES, createGame, defaultTable, makePart, exportTable, flipperGeom, advance } from '../assets/js/pinball/pinball-core.mjs';

test('the board/world transform is reversible; mesh height is visual only', () => {
  for (const [x,y] of [[0,0], [W,H], [W/2,H/2], [31.25, 775.5]]) {
    const p = boardToWorld(x, y, 19);
    assert.equal(p.y, 19);
    assert.deepEqual(worldToBoard(p.x, p.z), {x,y});
  }
});

test('both cameras fit the whole physical cabinet at narrow and wide aspects', () => {
  for (const aspect of [.6, .85, 1, 1.8]) {
    for (const camera of [new THREE.PerspectiveCamera(38, aspect, 2, 12000), new THREE.OrthographicCamera(-350,350,500,-500,2,12000)]) {
      fitPinballCamera(camera, aspect);
      for (const x of [-330, 330]) for (const y of [-65,48]) for (const z of [-475,475]) {
        const projected = new THREE.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(projected.x) <= .97 && Math.abs(projected.y) <= .97 && Math.abs(projected.z) < 1,
          `cabinet clipped at aspect ${aspect} (${camera.type})`);
      }
    }
  }
});

test('all mechanism types are modeled and 3D sync preserves table and game', () => {
  const table = defaultTable();
  table.parts = Object.keys(PART_TYPES).map((type,i) => makePart(type, 80 + i*65, 450));
  const game = createGame(table), world = createPinballWorld();
  const beforeTable = exportTable(table), beforeGame = JSON.stringify(game);
  try {
    world.sync(table.parts, game, table.parts[0].id, true);
    assert.equal(world.entries.size, Object.keys(PART_TYPES).length);
    assert.ok(world.selection.visible);
    for (const p of table.parts) {
      const entry = world.entries.get(p.id);
      assert.equal(entry.group.userData.partId, p.id);
      assert.ok(entry.group.children.length);
    }
    const b = boardToWorld(game.ball.x, game.ball.y, BALL_R);
    assert.deepEqual(world.ball.position.toArray(), [b.x,b.y,b.z]);
    world.sync(table.parts, game, null, false);
    assert.equal(world.selection.visible, false);
    assert.equal(exportTable(table), beforeTable);
    assert.equal(JSON.stringify(game), beforeGame);
  } finally { world.dispose(); }
});

test('geometry is reused for movement, rebuilt for size changes, and removed on delete', () => {
  const world = createPinballWorld(), p = makePart('bumper', 200,300);
  try {
    world.sync([p], null, null, true);
    const entry = world.entries.get(p.id);
    p.x += 25;
    world.sync([p], null, null, true);
    assert.equal(world.entries.get(p.id), entry);
    assert.equal(entry.group.position.x, p.x-W/2);
    p.r += 4;
    world.sync([p], null, null, true);
    assert.notEqual(world.entries.get(p.id), entry);
    world.sync([], null, null, true);
    assert.equal(world.entries.size, 0);
  } finally { world.dispose(); }
});

test('animated flipper angles and launch charge follow the live core game', () => {
  const table = defaultTable(), game = createGame(table), world = createPinballWorld();
  try {
    world.sync(table.parts, game, null, false);
    const initial = world.coil.scale.z;
    for (let i=0;i<35;i++) advance(game, 1/60, {left:true, right:true, plunge:true});
    world.sync(table.parts, game, null, false);
    assert.ok(world.coil.scale.z < initial);
    for (const f of game.flippers) {
      const p = table.parts.find(p => p.id === f.id);
      const g = flipperGeom(p,f.a);
      const angle = -Math.atan2(g.y2-g.y1,g.x2-g.x1);
      assert.equal(world.entries.get(f.id).group.rotation.y,angle);
    }
  } finally { world.dispose(); }
});
