import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, createCharacter } from '../assets/js/rosetta3d/controller.mjs';
import { addPiece, emptyScene, toFile, fromFile, patch } from '../assets/js/rosetta3d/scene-edit.mjs';

function road({grip=1.2, wall=false, height=0, speed=8}={}) {
  const made=addPiece(emptyScene('Practice track',100),'rover',[0,height,0]);
  const rover=made.scene.objects.at(-1);
  const scene=patch(made.scene,made.ids,{ physics:{...rover.physics,grip,drive:{...rover.physics.drive,speed}} });
  const world=createWorld(fromFile(toFile(wall?addPiece(scene,'wall',[0,0,6]).scene:scene)));
  const player=createCharacter(world),body=world.physics.bodies[0];
  const tick=(steps,input={})=>{for(let i=0;i<steps;i++){world.step(1/60);player.step(1/60,input);}};
  function board(){
    player.moveTo([0,.31,0]);tick(30);
    assert.ok(player.toggleDrive());
  }
  return {world,player,body,tick,board};
}
test('board from the floor, accelerate, turn, brake, reverse and exit',()=>{
  const {player,body,tick}=road();
  tick(15);assert.equal(player.toggleDrive(),false);
  for(let i=0;i<160 && !player.rover;i++) tick(1,{z:-1});
  assert.ok(player.rover);
  tick(10,{z:-1});tick(20);
  assert.ok(player.toggleDrive());
  tick(100,{throttle:1});
  assert.ok(body.v[2]>5 && player.driving);
  tick(45,{throttle:1,side:1});
  assert.ok(body.v[0]<-2 && player.driving);
  tick(80,{crouch:true});
  assert.ok(Math.hypot(body.v[0],body.v[2])<.1);
  tick(55,{throttle:-1});assert.ok(body.v[0]>1);
  assert.equal(player.toggleDrive(),false);
});
test('serialized motor speed limits propulsion and grip changes stopping distance',()=>{
  const coast=grip=>{
    const {board,body,tick}=road({speed:3,grip});board();tick(200,{throttle:1});
    assert.ok(Math.abs(body.v[2]-3)<.1);
    const before=body.p[2];tick(120,{crouch:true});return body.p[2]-before;
  };
  assert.ok(coast(.08)>coast(1.2)*1.5);
});
test('no traction in midair or on a frictionless surface',()=>{
  const air=road({height:5});
  for(let i=0;i<25;i++){air.body.controls={throttle:1,steer:1};air.tick(1);}
  assert.equal(air.body.v[2],0);assert.equal(air.body.w[1],0);
  const ice=road({grip:0});ice.board();ice.tick(60,{throttle:1});
  assert.ok(Math.abs(ice.body.p[2])<.001);
});
test('wall stops the rover and reset or jumping releases the driver',()=>{
  const {board,world,player,body,tick}=road({wall:true});board();tick(180,{throttle:1});
  assert.ok(body.p[2]>4 && body.p[2]<5);
  world.reset();player.respawn();assert.equal(player.driving,false);
  board();tick(1,{jump:true});assert.equal(player.driving,false);
  assert.ok(player.vel[1]>0);
});

test('Rover course can be completed by driving through both gates and reversing',async()=>{
  const {LEVELS}=await import('../assets/js/rosetta3d/starter-levels.mjs');
  const {createGame}=await import('../assets/js/rosetta3d/game.mjs');
  const world=createWorld(LEVELS.rover.scene), player=createCharacter(world), game=createGame(world,player);
  const tick=(n,input={})=>{ for(let i=0;i<n;i++){world.step(1/60);player.step(1/60,input);game.step(1/60);} };
  tick(30);assert.ok(player.toggleDrive());
  tick(123,{throttle:1});tick(65,{crouch:true});assert.equal(game.finished.size,1);
  tick(54,{side:1});tick(20);
  tick(130,{throttle:1});tick(65,{crouch:true});assert.equal(game.finished.size,2);
  tick(195,{throttle:-1});assert.ok(game.complete,player.pos.join(','));
});
