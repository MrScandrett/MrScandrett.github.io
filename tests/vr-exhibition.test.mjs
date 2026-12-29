import test from 'node:test';
import assert from 'node:assert/strict';
import { finishes, hoop, torso } from '../assets/js/vr/exhibition-craft.mjs';

test('Stegosaurus trunk has outward normals and matching surface attributes', () => {
  const { position, normal, color, uv } = torso().attributes;
  for (const attribute of [normal, color, uv]) {
    assert.equal(attribute.count, position.count);
    assert.ok(attribute.array.every(Number.isFinite));
  }
  for (let i=0; i<position.count; i++) {
    if (position.getY(i)>2.3) assert.ok(normal.getY(i)>0);
  }
});

test('wheel tire has a flat tread and a clear central opening', () => {
  const points = hoop(1.13,1.19,.18).attributes.position;
  for (let i=0; i<points.count; i++) {
    const r = Math.hypot(points.getX(i),points.getY(i));
    assert.ok(Math.abs(r-1.13)<1e-6 || Math.abs(r-1.19)<1e-6);
    assert.ok(Math.abs(Math.abs(points.getZ(i))-.09)<1e-6);
  }
});

test('finishes reuse relief textures without sharing pigment', () => {
  const finish = finishes();
  for (const name of ['oak','marble','clay','scales']) {
    const a = finish('#ffffff',name,.02), b = finish('#333333',name,.02);
    assert.equal(a.map,b.bumpMap);
    assert.notEqual(a.color.getHex(),b.color.getHex());
    assert.ok(a.map.generateMipmaps);
  }
});
