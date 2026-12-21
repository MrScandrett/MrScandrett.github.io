import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/js/atmosphere-engine.js';
const E = globalThis.AtmosphereEngine;

test('layer probe covers every schematic band and exact boundaries',()=>{
  assert.equal(E.altitudeAt(0),0);
  assert.equal(E.altitudeAt(100),12);
  assert.equal(E.altitudeAt(500),10000);
  E.layers.forEach((l,i)=>{
    assert.equal(E.layerAt(E.altitudeAt(i*100+50)),l);
    if(i>0)assert.equal(E.layerAt(l.low),l);
  });
});
test('standard atmosphere pressure decreases continuously through 80 km',()=>{
  assert.equal(E.profile(0).pressure,1013.25);
  assert.ok(Math.abs(E.profile(0).temperature-15)<1e-9);
  assert.ok(Math.abs(E.profile(11).pressure-226.32)<.2);
  assert.ok(Math.abs(E.profile(11).temperature+56.5)<1e-9);
  assert.ok(E.profile(50).temperature>E.profile(20).temperature);
  assert.ok(E.profile(80).temperature<E.profile(50).temperature);
  for(let z=.1;z<=80;z+=.1)assert.ok(E.profile(z).pressure<E.profile(z-.1).pressure);
  assert.equal(E.profile(100),null);
});
test('dry parcel cools, expands and can lose buoyancy in an inversion',()=>{
  const atGround=E.parcel(0,12,false), lifted=E.parcel(1,12,false);
  assert.ok(Math.abs(atGround.temp-lifted.temp-9.8)<1e-9);
  assert.ok(lifted.expansion>1);
  assert.ok(lifted.delta>0);
  assert.ok(E.parcel(1,12,true).delta<0);
  assert.ok(E.environment(1,true)>E.environment(0,true));
  assert.ok(E.environment(1,false)<E.environment(0,false));
});
test('idealized wind belts and convergence are symmetric',()=>{
  for(const lat of [-90,-30,30,90])assert.equal(E.belt(lat).vertical,'Sinking');
  for(const lat of [-60,0,60])assert.equal(E.belt(lat).vertical,'Rising');
  assert.equal(E.belt(15).cell,'Hadley');
  assert.equal(E.belt(-45).cell,'Ferrel');
  assert.equal(E.belt(75).cell,'Polar');
});
test('Coriolis path is mirrored by hemisphere, vanishes at equator and with rotation off',()=>{
  const north=E.coriolis(45,3600),south=E.coriolis(-45,3600);
  assert.ok(north.x>0);
  assert.equal(north.x,-south.x);assert.equal(north.y,south.y);
  assert.equal(E.coriolis(0,3600).x,0);
  assert.deepEqual(E.coriolis(45,3600,false),{x:0,y:72000,f:0});
  assert.ok(E.coriolis(80,3600).x>north.x);
  assert.deepEqual(E.coriolis(45,0),{x:0,y:0,f:north.f});
});
