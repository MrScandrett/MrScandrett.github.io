import test from 'node:test';
import assert from 'node:assert/strict';
import {
  solveTriangle, pointsFromSides, coneSectorAngle, circleMetrics, polygonArea, isSimplePolygon
} from '../assets/js/lessons/geometry-engine.mjs';

const near = (x, y, eps = 1e-9) => assert.ok(Math.abs(x - y) < eps, `${x} vs ${y}`);
const S = 25;

test('3-4-5 right triangle', () => {
  const t = solveTriangle({ x: 0, y: 0 }, { x: 4 * S, y: 0 }, { x: 0, y: 3 * S }, S);
  assert.ok(t.valid);
  near(t.a, 5); near(t.b, 3); near(t.c, 4);
  near(t.area, 6); near(t.perim, 12); near(t.h, 3);
  near(t.angA, 90, 1e-9);
  near(t.angB, Math.atan2(3, 4) * 180 / Math.PI, 1e-9);
});

test('angles always sum to 180 and match law of sines', () => {
  const t = solveTriangle({ x: 10, y: 200 }, { x: 330, y: 240 }, { x: 90, y: 20 }, S);
  near(t.angA + t.angB + t.angC, 180, 1e-9);
  near(Math.sin(t.angA * Math.PI / 180) / t.a, Math.sin(t.angB * Math.PI / 180) / t.b, 1e-9);
  near(Math.sin(t.angB * Math.PI / 180) / t.b, Math.sin(t.angC * Math.PI / 180) / t.c, 1e-9);
});

test('obtuse triangle: foot outside base, c = |d1 - d2|, B reported obtuse', () => {
  const t = solveTriangle({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 160, y: -50 }, S);
  assert.equal(t.footInside, false);
  near(t.c, Math.abs(t.d1 - t.d2), 1e-9);
  assert.ok(t.angB > 90);
});

test('degenerate triangles are flagged, never NaN', () => {
  const collinear = solveTriangle({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }, S);
  assert.equal(collinear.valid, false);
  const stacked = solveTriangle({ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 200, y: 90 }, S);
  assert.equal(stacked.valid, false);
  for (const t of [collinear, stacked]) {
    for (const k of ['a', 'b', 'c', 'angA', 'angB', 'angC', 'area', 'h', 'd1', 'd2']) {
      assert.ok(Number.isFinite(t[k]), k);
    }
  }
});

test('pointsFromSides round-trips through solveTriangle', () => {
  const pts = pointsFromSides(5, 3, 4, { x: 100, y: 300 }, S, 1);
  const t = solveTriangle(pts[0], pts[1], pts[2], S);
  near(t.a, 5, 1e-9); near(t.b, 3, 1e-9); near(t.c, 4, 1e-9);
  assert.ok(pts[2].y < pts[0].y, 'C is above AB for flip=+1');
  assert.equal(pointsFromSides(1, 1, 5, { x: 0, y: 0 }, S, 1), null);
});

test('circle, cone and polygon helpers', () => {
  const m = circleMetrics(2);
  near(m.area, 4 * Math.PI); near(m.circumference, 4 * Math.PI); near(m.d, 4);
  near(coneSectorAngle(3, 5), 216);
  near(polygonArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }]), 12);
  assert.ok(isSimplePolygon([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }]));
  assert.ok(!isSimplePolygon([{ x: 0, y: 0 }, { x: 4, y: 3 }, { x: 4, y: 0 }, { x: 0, y: 3 }]));
});

test('sphere volume and cylinder surface identities', () => {
  const R = 3;
  near(4 / 3 * Math.PI * R ** 3, 36 * Math.PI);
  const r = 2, h = 5;
  near(2 * Math.PI * r * h + 2 * Math.PI * r * r, 2 * Math.PI * r * (h + r));
});

import { compassPair, transformPoint, boxMeasures } from '../assets/js/lessons/geometry-engine.mjs';
import { initGeometryLabs } from '../assets/js/lessons/geometry-labs.mjs';
import { JSDOM } from 'jsdom';

test('equal compass circles require two crossings and bisect tilted segments',()=>{
  const a=[0,0], b=[3,4];
  assert.equal(compassPair(a,b,2.5),null);
  assert.equal(compassPair(a,b,1),null);
  const {p,q,m}=compassPair(a,b,4);
  assert.deepEqual(m,[1.5,2]);
  for(const [x,y] of [p,q]){
    near(Math.hypot(x,y),4);
    near(Math.hypot(x-3,y-4),4);
  }
  near(3*(p[0]-q[0])+4*(p[1]-q[1]),0);
});

test('rigid motions preserve area, dilation multiplies it by k squared',()=>{
  const points=[[2,3],[1,0],[4,0]];
  for(const kind of ['translate','rotate','reflect','scale']){
    const [a,b,c]=points.map(p=>transformPoint(p,kind,2,3));
    near(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2,kind==='scale'?18:4.5);
  }
});

test('geometry labs, both proof paths, six-face net and answer check',()=>{
  const dom=new JSDOM('<main><div id="blackboard-stage"><div class="bb-board-frame"><h1></h1></div></div></main>',{url:'https://example.org/?lab=construct'});
  const {document}=dom.window;
  globalThis.document=document;
  globalThis.location=dom.window.location;
  try {
    const get=s=>document.querySelector(s);
    initGeometryLabs(get("main"));
    const menu=get(".geo-bar select");
    const choose=mode=>{menu.value=mode;menu.onchange();};
    const change=(selector,value)=>{
      const field=get(selector);
      field.value=value;
      field.dispatchEvent(new dom.window.Event("input",{bubbles:true}));
    };
    const next=get(".geo-controls button");
    next.click();next.click();
    change("#geo-radius",3);
    assert(next.disabled);
    change("#geo-radius",4);
    next.click();
    assert.match(get(".geo-read").textContent,/AM = MB/);
    next.click();
    for(const path of [[0,1,2,0],[1,2,0]]){
      for(const i of path) document.querySelectorAll(".geo-reasons button")[i].click();
      assert.match(get("[role=status]").textContent,/90°|180°/);
      get(".geo-reasons button").click();
    }
    choose("triangle");
    const guesses=document.querySelectorAll(".geo-reasons button");
    guesses[0].click();
    assert.equal(document.querySelectorAll("polygon").length,0);
    guesses[2].click();
    assert.equal(document.querySelectorAll("polygon").length,2);
    for(const [base,right,expected] of [[7,4,1],[1,4,1],[8,4,0],[1,6,0]]) {
      change("#geo-base",base);
      change("#geo-right",right);
      guesses[expected].click();
      assert.match(get("[role=status]").textContent,/Correct/);
      assert.equal(document.querySelectorAll("polygon").length,0);
    }
    choose("motion");
    change(".geo-controls select","scale");
    change("#geo-factor",2);
    assert.match(get(".geo-read").textContent,/4.5 → 18/);
    get("input[type=checkbox]").click();
    assert.equal(document.querySelectorAll("polygon").length,1);
    const [px,py]=document.querySelectorAll("form input");
    px.value="4";py.value="5";
    get("form button").click();
    assert.match(get("[role=status]").textContent,/Recheck y/);
    py.value="6";
    get("form button").click();
    assert.equal(document.querySelectorAll("polygon").length,2);
    change("#geo-x",3);
    assert.equal(document.querySelectorAll("polygon").length,1);
    assert.equal(px.value,"");
    choose("box");
    assert.equal(document.querySelectorAll("polygon").length,3);
    get("input[type=checkbox]").click();
    assert.equal(document.querySelectorAll("polygon").length,6);
    const [area,volume]=document.querySelectorAll("form input");
    area.value="108";volume.value="72";
    get("form button").click();
    assert.match(get("[role=status]").textContent,/Correct/);
    change("#geo-h",5);
    assert.equal(area.value,"");
    get(".geo-bar button").click();
    assert(get("#geometry-labs").hidden);
    assert(!get(".bb-board-frame").inert);
    assert.deepEqual(boxMeasures(6,3,4),{pairs:[18,12,24],area:108,volume:72});
  } finally { dom.window.close();delete globalThis.document;delete globalThis.location; }
});
