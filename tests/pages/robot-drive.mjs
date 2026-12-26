import assert from 'node:assert/strict';
import {advance,clearance,courses,spawn} from '../../assets/js/robot-drive.mjs';

function near(a,b,tolerance=.001){
  assert.ok(Math.abs(a-b)<tolerance, `${a} should be near ${b}`);
}
for(const fps of [20,30,60,120]){
  const bot=spawn();
  near(clearance(bot, courses.open),3.3);
  for(let i=0;i<fps*2;i++) advance(bot,[],.6,.6,1/fps);
  advance(bot,[],0,0,.5);
  near(bot.distance,1.2);
  near(bot.z,.3);
  near(bot.x,0);
  advance(bot,[],.6,-.6,1);
  near(bot.distance,1.2);
  assert.ok(bot.yaw>0);
}
for(const [key,expected] of Object.entries({open:3.3,slalom:.625,depot:1})){
  const bot=spawn(), boxes=courses[key];
  near(clearance(bot,boxes),expected);
  advance(bot,boxes,1,1,6);
  assert.ok(bot.contact);
  near(bot.distance,expected,.01);
  near(clearance(bot,boxes),0,.01);
  advance(bot,boxes,-1,-1,1);
  assert.ok(!bot.contact && clearance(bot,boxes)>.5);
}
const turning=spawn();
advance(turning,[],.6,.3,1);
assert.ok(turning.x>0 && turning.yaw>0 && turning.z<1.5);
console.log('Rover motion, steering, range, contacts and reverse passed.');

import { experiment } from '../../assets/js/robot-experiments.mjs';
function run(kind,settings){
  const state=experiment(kind,settings);
  for(let frame=0;frame<1800 && !state.done;frame++) state.update(1/30);
  assert.ok(state.done);
  return state;
}
for(const [speed,time] of [[60,5],[100,3]]){
  near(run('movement',{speed,time}).bot.z,-1.5);
}
near(run('motors',{rpm:120,ratio:2}).bot.distance,1.131);
const turn=run('steering',{left:25,right:-25}).bot;
near(turn.yaw,Math.PI/2,.02);
near(turn.distance,0);
for(const [speed,limit] of [[50,25],[100,35]]){
  const stop=run('sensors',{speed,limit});
  assert.ok(stop.trigger!==null && !stop.hit);
  near(clearance(stop.bot,stop.boxes),.2,.02);
}
assert.ok(run('sensors',{speed:100,limit:5}).hit);
const square=run('programming',{program:['forward','right'],repeats:4});
near(square.bot.distance,2);
near(square.bot.x,0);
near(square.bot.z,1.5);
near(square.bot.yaw,2*Math.PI);
assert.equal(square.step,7);
console.log('Five rover experiments passed.');
