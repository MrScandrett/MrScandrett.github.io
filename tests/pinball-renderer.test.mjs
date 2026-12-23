import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinballRenderer } from '../assets/js/pinball/pinball-renderer.mjs';
import { defaultTable, createGame, exportTable, advance, W, H, BALL_R, makePart, PART_TYPES } from '../assets/js/pinball/pinball-core.mjs';

// Recording Canvas contract: validates all geometry and gradient arguments and
// catches accidental path/cache regressions independently of browser startup.
function recordingContext() {
  const calls = [];
  const record = (name, ...args) => {
    for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${name}: non-finite coordinate`);
    calls.push([name, ...args]);
  };
  const color = (c) => assert.match(c, /^#[0-9a-f]{3,8}$/i, `literal Canvas color: ${c}`);
  const grad = (name, args) => {
    record(name, ...args);
    return { addColorStop: (pos, c) => { assert.ok(pos >= 0 && pos <= 1); color(c); } };
  };
  let depth = 0;
  const ctx = { calls, get depth() { return depth; }, save() { depth++; }, restore() { assert.ok(depth > 0); depth--; },
    createLinearGradient: (...args) => grad('linear', args), createRadialGradient: (...args) => grad('radial', args),
    arc(x, y, r, ...rest) { assert.ok(r >= 0); record('arc', x, y, r, ...rest); },
    ellipse(x, y, rx, ry, ...rest) { assert.ok(rx >= 0 && ry >= 0); record('ellipse', x, y, rx, ry, ...rest); },
  };
  for (const op of ['beginPath', 'closePath', 'moveTo', 'lineTo', 'bezierCurveTo', 'stroke', 'fill', 'clip', 'fillRect', 'setTransform', 'translate', 'drawImage']) {
    ctx[op] = (...args) => record(op, ...args);
  }
  return ctx;
}
function fixture() {
  const main = recordingContext(), back = recordingContext();
  let allocations = 0;
  const canvas = { width: 0, height: 0, getContext: () => back };
  const renderer = createPinballRenderer(main, () => { allocations++; return canvas; });
  return { main, back, canvas, renderer, allocations: () => allocations };
}

test('cabinet cache is reused until mode, scale, or appearance changes', () => {
  const { renderer, canvas, back, main, allocations } = fixture();
  renderer.drawBoard(true, .5);
  assert.equal(canvas.width, W / 2); assert.equal(canvas.height, H / 2);
  const baseline = back.calls.length;
  renderer.drawBoard(true, .5); assert.equal(back.calls.length, baseline);
  renderer.setAppearance('#4ca5b8', 'glass'); renderer.drawBoard(true, .5); assert.equal(back.calls.length, baseline);
  renderer.drawBoard(false, .5); assert.ok(back.calls.length > baseline);
  const modeChange = back.calls.length;
  renderer.setAppearance('#ff69b4', 'notebook'); renderer.drawBoard(false, .5); assert.ok(back.calls.length > modeChange);
  renderer.drawBoard(false, 1); assert.equal(canvas.width, W); assert.equal(canvas.height, H);
  assert.equal(allocations(), 1); assert.equal(main.calls.filter(c => c[0] === 'drawImage').length, 6);
  assert.equal(back.depth, 0); assert.equal(main.depth, 0);
});

test('all seven part types render without changing table data or simulation state', () => {
  const { renderer, main } = fixture();
  const table = defaultTable(), original = exportTable(table), game = createGame(table);
  for (const type of Object.keys(PART_TYPES)) table.parts.push(makePart(type, 280, 420));
  const expanded = exportTable(table);
  renderer.drawParts(table.parts, null);
  assert.equal(exportTable(table), expanded);
  for (let i = 0; i < 60; i++) advance(game, 1 / 60, { plunge: i < 40, left: true });
  for (const p of game.parts) { game.flash[p.id] = .2; game.lit[p.id] = true; }
  const before = JSON.stringify(game);
  renderer.drawParts(game.parts, game);
  renderer.drawPlunger(1); if (game.ball) renderer.drawBall(game.ball);
  assert.equal(JSON.stringify(game), before);
  assert.equal(exportTable({ ...table, parts: table.parts.slice(0, -Object.keys(PART_TYPES).length) }), original);
  assert.equal(main.depth, 0);
});

test('ball and raised round parts preserve their physical centers and radii', () => {
  const { renderer, main } = fixture();
  const bumper = { ...makePart('bumper', 103, 218), r: 23 };
  renderer.drawParts([bumper], null); renderer.drawBall({ x: 211, y: 340 });
  assert.ok(main.calls.some(c => c[0] === 'arc' && c[1] === bumper.x && c[2] === bumper.y && c[3] === bumper.r));
  assert.ok(main.calls.some(c => c[0] === 'arc' && c[1] === 211 && c[2] === 340 && c[3] === BALL_R));
  assert.ok(main.calls.some(c => c[0] === 'ellipse' && c[1] > bumper.x && c[2] > bumper.y));
});

test('every mechanism has a magnified preview with balanced canvas transforms', () => {
  const { renderer, main } = fixture();
  for (const type of Object.keys(PART_TYPES)) {
    const preview = recordingContext();
    renderer.drawMechanismPreview(preview, type, 480, 204);
    assert.equal(preview.depth, 0, type);
    const transform = preview.calls.find(c => c[0] === 'setTransform');
    assert.ok(transform && transform[1] > 0 && transform[4] > 0, `${type}: positive preview zoom`);
    assert.ok(preview.calls.some(c => c[0] === 'fill' || c[0] === 'stroke'), `${type}: painted hardware`);
  }
  assert.equal(main.calls.length, 0, 'inspector previews must not touch the active table');
});

test('mechanical art handles minimum, maximum and overlapping part dimensions', () => {
  const { renderer, main } = fixture();
  const table = defaultTable();
  for (const [type, def] of Object.entries(PART_TYPES)) {
    for (const extreme of [0, 1]) {
      const p = makePart(type, 300, 400);
      if (def.kind === 'circle') p.r = extreme ? 60 : 4;
      if (def.kind === 'flipper') { p.len = extreme ? 140 : 40; p.side = extreme ? 'right' : 'left'; }
      if (def.kind === 'segment') { p.x2 = p.x + (extreme ? 200 : 4); p.y2 = p.y + (extreme ? 200 : 0); }
      table.parts.push(p);
    }
  }
  const before = exportTable(table);
  renderer.drawParts(table.parts, null);
  assert.equal(exportTable(table), before);
  assert.equal(main.depth, 0);
});

test('magnified plunger coil changes shape with the same normalized charge', () => {
  const { renderer, main } = fixture();
  const relaxed = recordingContext(), loaded = recordingContext(), bounded = recordingContext();
  renderer.drawPlungerPreview(relaxed, 0, 440, 116);
  renderer.drawPlungerPreview(loaded, 1, 440, 116);
  renderer.drawPlungerPreview(bounded, 2, 440, 116);
  assert.notDeepEqual(loaded.calls, relaxed.calls, 'the coil compresses and head moves back');
  assert.deepEqual(bounded.calls, loaded.calls, 'charge is visually clamped to full compression');
  assert.equal(relaxed.depth, 0); assert.equal(loaded.depth, 0); assert.equal(main.calls.length, 0);
  renderer.drawPlunger(0); const a = main.calls.slice(); main.calls.length = 0;
  renderer.drawPlunger(1); assert.notDeepEqual(main.calls, a, 'the on-board shaft also retracts');
});
