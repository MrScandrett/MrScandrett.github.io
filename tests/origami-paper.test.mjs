import test from 'node:test';
import assert from 'node:assert/strict';
import {sheet,area,foldPanels,commit,rotate,validFold,flipPanels,creasePanels,extractCreasePattern} from '../assets/js/lessons/origami/paper.mjs';
const fold={a:[0,-7.5],b:[0,7.5],side:1,direction:'valley'};
test('straight folds conserve paper area through repeated folds',()=>{let p=sheet();for(const f of [fold,{...fold,a:[-7.5,0],b:[7.5,0]},{...fold,a:[3.75,-7.5],b:[3.75,7.5]}]){p=commit(p,f);assert.ok(Math.abs(p.reduce((s,p)=>s+area(p.points),0)-225)<1e-8);}});
test('half-fold lifts moving paper without stretching or moving hinge',()=>{const p=[-7.5,2];const q=rotate(p,fold,90);assert.ok(Math.abs(q[2]-7.5)<1e-8);assert.ok(Math.abs(q[0])<1e-8);assert.deepEqual(rotate([0,2],fold,90),[0,2,0]);assert.ok(Math.abs(Math.hypot(...q)-Math.hypot(...p))<1e-8);});
test('mountain direction and moving side are independent',()=>{assert.ok(rotate([-2,0],fold,90)[2]>0);assert.ok(rotate([-2,0],{...fold,direction:'mountain'},90)[2]<0);assert.ok(rotate([2,0],{...fold,side:-1},90)[2]>0);});
test('reject hinges outside paper and degenerate hinges',()=>{assert.ok(validFold(sheet(),fold));assert.equal(validFold(sheet(),{...fold,a:[10,-10],b:[10,10]}),false);assert.equal(validFold(sheet(),{...fold,b:fold.a}),false);});
test('flat folded faces switch and produce two half panels',()=>{const p=commit(sheet(),fold);assert.equal(p.length,2);assert.equal(p[1].face,1);assert.ok(p.flatMap(p=>p.points).every(p=>p[0]>=-1e-8));assert.equal(foldPanels(sheet(),fold,90).length,2);});

test('committed panels stay counter-clockwise so a turned-over flap shows its other side',()=>{
  const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
  let panels=commit(sheet(),fold);
  assert.ok(panels.every(p=>signed(p.points)>0));
  panels=commit(panels,{a:[0,-7.5],b:[0,7.5],side:-1,direction:'valley'});
  assert.ok(panels.every(p=>signed(p.points)>0));
});

test('mountain folds place moving layers underneath fixed layers while conserving area',()=>{
  const valley=commit(sheet(),fold);
  assert.equal(valley.length,2);
  assert.equal(valley[0].face,0);
  assert.equal(valley[1].face,1);

  const mountain=commit(sheet(),{...fold,direction:'mountain'});
  assert.equal(mountain.length,2);
  assert.equal(mountain[0].face,1);
  assert.equal(mountain[1].face,0);
  assert.ok(Math.abs(mountain.reduce((s,p)=>s+area(p.points),0)-225)<1e-8);
});

test('flipPanels twice restores original coordinates, faces, and CCW winding',()=>{
  const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
  const once=flipPanels(commit(sheet(),fold));
  assert.ok(once.every(p=>signed(p.points)>0));
  assert.equal(once[0].face,0);
  assert.equal(once[1].face,1);
  const twice=flipPanels(once);
  assert.ok(twice.every(p=>signed(p.points)>0));
  assert.equal(twice[0].face,0);
  assert.equal(twice[1].face,1);
  assert.ok(Math.abs(twice.reduce((s,p)=>s+area(p.points),0)-225)<1e-8);
});

test('creasePanels marks interior guide crease without moving panels or changing area',()=>{
  const creased=creasePanels(sheet(),fold);
  assert.equal(creased.length,1);
  assert.equal(creased[0].creases.length,1);
  assert.equal(creased[0].face,0);
  assert.ok(Math.abs(area(creased[0].points)-225)<1e-8);
});

test('extractCreasePattern reconstructs full unfolded segments and M/V parity',()=>{
  const steps=[
    {a:[0,-7.5],b:[0,7.5],side:1,direction:'valley'},
    {a:[-7.5,0],b:[7.5,0],side:1,direction:'valley'}
  ];
  const cp=extractCreasePattern(steps);
  assert.equal(cp.segments.length,3);
  assert.equal(cp.valleys.length,2);
  assert.equal(cp.mountains.length,1);
  const xs=cp.segments.flatMap(s=>[s.a[0],s.b[0]]);
  const ys=cp.segments.flatMap(s=>[s.a[1],s.b[1]]);
  assert.ok(Math.min(...xs)<=-7.49 && Math.max(...xs)>=7.49);
  assert.ok(Math.min(...ys)<=-7.49 && Math.max(...ys)>=7.49);
});

test('guided bookmark and fox recipes pass validFold at every step and conserve area',()=>{
  const bookmark=[
    {a:[-7.5,7.5],b:[7.5,-7.5],side:-1,direction:'valley',layers:'all'},
    {a:[0,7.5],b:[7.5,0],side:1,direction:'valley',layers:'top'},
    {a:[0,-7.5],b:[0,7.5],side:1,direction:'valley',layers:'all'},
    {a:[-7.5,0],b:[7.5,0],side:-1,direction:'valley',layers:'all'}
  ];
  const fox=[
    {a:[-7.5,7.5],b:[7.5,-7.5],side:-1,direction:'valley',layers:'all'},
    {a:[0,0],b:[-1.5,7.5],side:-1,direction:'valley',layers:'all'},
    {a:[0,0],b:[7.5,-1.5],side:-1,direction:'valley',layers:'all'},
    {type:'flip'}
  ];
  for (const recipe of [bookmark,fox]) {
    let p=sheet();
    for (const step of recipe) {
      if (step.type==='flip') { p=flipPanels(p); }
      else {
        const src=step.layers==='top'?p.slice(-1):p;
        assert.ok(validFold(src,step),`validFold failed on ${JSON.stringify(step)}`);
        p=step.layers==='top'?[...p.slice(0,-1),...commit(p.slice(-1),step)]:commit(p,step);
      }
      assert.ok(Math.abs(p.reduce((s,panel)=>s+area(panel.points),0)-225)<1e-6);
    }
  }
});
