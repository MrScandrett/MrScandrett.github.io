import assert from 'node:assert/strict';
import * as T from 'three';
import {createSlimeBody} from '../../assets/js/lessons/slime-body.mjs';

for(const fps of [30,60,120]){
  const directions=new Float32Array([.8,.6,0, -.8,.6,0, 0,1,0, 0,-1,0]);
  const body=createSlimeBody(T,directions);
  body.configure(1,1,1,0);
  function run(seconds,held=false,lift=0){
    for(let i=0;i<fps*seconds;i++)body.advance(1/fps,held,0,lift,0,0,0);
    const skin=directions.slice();
    for(let i=1;i<skin.length;i+=3)skin[i]++;
    body.deform(skin);
    assert(skin.every(Number.isFinite));
    assert(skin[10]>=0);
    return skin;
  }
  const rest=run(2);
  body.grab(new T.Vector3(rest[0],rest[1],rest[2]));
  const lifted=run(1,true,.85);
  assert(lifted[1]-rest[1]>lifted[4]-rest[4]+.15,'grab should favor the selected side');
  const released=run(3);
  assert(Math.abs(released[7]-rest[7])<.08,'gravity should return the sample to the tray');
  assert(run(5,true,-.9)[7]<rest[7]-.25);
  assert(Math.abs(run(3)[7]-rest[7])<.08,'deep press should recover');
  console.log(fps,'fps passed');
}
