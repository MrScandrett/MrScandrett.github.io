import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../assets/vendor/three-bundle.min.js';
import { createRig, createPointer } from '../assets/js/xr-kit.mjs';

// Just enough renderer/canvas for createPointer to run headless.
function harness() {
  const xr = new THREE.EventDispatcher();
  const controllers = [new THREE.Group(), new THREE.Group()];
  xr.isPresenting = false;
  xr.getController = i => controllers[i];
  xr.getCamera = () => camera;
  const renderer = { xr };
  const canvas = {
    style: {},
    tabIndex: 0,
    addEventListener() {},
    hasAttribute: () => true,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 })
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 100);
  const rig = createRig(THREE, scene, camera);
  const wall = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
  panel.position.z = -3;
  wall.add(panel);
  scene.add(wall);
  const hovers = [];
  const pointer = createPointer(THREE, renderer, { rig, camera, canvas, targets: () => [wall], onHover: o => hovers.push(o) });
  function enterVR() {
    xr.isPresenting = true;
    controllers[0].dispatchEvent({ type: 'connected', data: { targetRayMode: 'tracked-pointer', gamepad: null } });
    scene.updateMatrixWorld(true);
  }
  return { xr, scene, wall, panel, pointer, hovers, enterVR };
}

test('laser hover follows the controller and is cleared when VR ends', () => {
  const h = harness();
  h.enterVR();
  h.pointer.update();
  assert.equal(h.hovers.at(-1), h.wall, 'pointing at the wall hovers it');
  const dot = h.scene.children.find(o => o.geometry?.type === 'SphereGeometry');
  assert.ok(dot.visible, 'hit dot shows while presenting');

  h.xr.isPresenting = false;
  h.xr.dispatchEvent({ type: 'sessionend' });
  assert.equal(h.hovers.at(-1), null, 'hover highlight is cleared on exit');
  assert.equal(dot.visible, false, 'hit dot is hidden on exit');
});

test('a hidden parent hides its children from the laser', () => {
  const h = harness();
  h.enterVR();
  h.wall.visible = false;
  h.pointer.update();
  assert.equal(h.hovers.at(-1) ?? null, null);
  h.wall.visible = true;
  h.pointer.update();
  assert.equal(h.hovers.at(-1), h.wall);
});

import { createInspector } from '../assets/js/vr/xr-inspect.mjs';

test('study copy follows both hands, clamps scale and releases without jumping', () => {
  const scene = new THREE.Scene();
  const inspector = createInspector(THREE, scene);
  const a = new THREE.Group(), b = new THREE.Group(), original = new THREE.Group();
  original.userData.inspect = () => new THREE.Group();
  b.position.x = 0.2;
  assert.ok(inspector.grab(a, original, 'select'));
  const copy = inspector.model;
  a.rotation.y = Math.PI / 2;
  inspector.update();
  assert.ok(Math.abs(copy.position.x + 0.42) < 1e-6);
  inspector.grab(b, copy, 'select');
  b.position.x = 0.4;
  inspector.update();
  assert.equal(copy.scale.x, 2);
  b.position.x = 1;
  inspector.update();
  assert.equal(copy.scale.x, 3);
  const before = copy.position.clone();
  inspector.release(a);
  inspector.update();
  assert.ok(copy.position.distanceTo(before) < 1e-6);
  inspector.release(b);
  assert.equal(inspector.held, false);
  assert.equal(original.scale.x, 1);
  inspector.clear();
  assert.equal(copy.parent, null);
});

test('tracked pinch creates one copy, releases it and removes it on exit', () => {
  const h = harness();
  h.enterVR();
  const controller = h.xr.getController(0);
  let pulses = 0;
  controller.dispatchEvent({ type: 'connected', data: {
    hand: {}, targetRayMode: 'tracked-pointer',
    gamepad: { hapticActuators: [{ pulse() { pulses++; } }] }
  } });
  h.wall.userData.inspect = () => new THREE.Group();
  h.pointer.update();
  controller.dispatchEvent({ type: 'selectstart' });
  const copy = h.scene.children.at(-1);
  assert.equal(copy.position.z, -0.42);
  controller.dispatchEvent({ type: 'select' });
  controller.dispatchEvent({ type: 'selectend' });
  controller.position.x = 1;
  h.pointer.update();
  assert.equal(copy.position.x, 0);
  assert.equal(pulses, 1);
  h.xr.isPresenting = false;
  h.xr.dispatchEvent({ type: 'sessionend' });
  assert.equal(copy.parent, null);
});

test('wrist menu calibrates seated height and restores preview on exit', t => {
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({
    getContext: () => ({ fillRect() {}, fillText() {} })
  }) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
  const h = harness();
  h.enterVR();
  const c = h.xr.getController(0);
  const pad = { buttons: [{}, {}, {}, {}, { pressed: true }] };
  c.dispatchEvent({ type: 'connected', data: { targetRayMode: 'tracked-pointer', gamepad: pad } });
  h.xr.getCamera().position.y = 1.15;
  h.pointer.update();
  const buttons = h.scene.children.filter(o => o.visible && o.userData.xrAction);
  assert.equal(buttons.length, 10);
  buttons[1].userData.xrAction();
  assert.ok(Math.abs(c.parent.position.y - 0.45) < 1e-6);
  assert.ok(buttons.every(o => !o.visible));
  h.xr.isPresenting = false;
  h.xr.dispatchEvent({ type: 'sessionend' });
  assert.equal(c.parent.position.y, 0);
});
