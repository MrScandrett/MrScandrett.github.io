import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SPEC,motorModel,touchModel,lightModel,soundModel,ultrasonicModel,linkModel,lcdLines,toneModel,turnDegrees,travelMm} from '../assets/js/nxt/hardware.mjs';
import {hasGlyph,drawLcdText,drawLcdHeader} from '../assets/js/nxt/lcd-font.mjs';
import {COURSES,getCourse,setCourse,worldReading,sensorGeometry,predictSequencePath} from '../assets/js/nxt/world.mjs';

test('motor model: rated no-load speed, slows with load and low batteries, stalls at its limit',()=>{
 assert.equal(motorModel({power:100,volts:9}).rpm,SPEC.motorNoLoadRpm);
 assert.ok(motorModel({power:60,volts:9,loadNcm:10}).rpm<motorModel({power:60,volts:9}).rpm);
 assert.ok(motorModel({power:60,volts:7}).rpm<motorModel({power:60,volts:9}).rpm);
 const stalled=motorModel({power:30,volts:9,loadNcm:40});assert.equal(stalled.stalled,true);assert.equal(stalled.rpm,0);
 assert.equal(motorModel({power:80}).labLimited,true);assert.equal(motorModel({power:60}).labLimited,false);
});
test('touch sensor is binary',()=>{assert.deepEqual(touchModel(true),{pressed:true,raw:183,value:1});assert.equal(touchModel(false).value,0);});
test('light sensor: black reads darker than white, red looks like white, no floodlight means ambient only',()=>{
 const black=lightModel({surface:'black'}).percent,white=lightModel({surface:'white'}).percent,red=lightModel({surface:'red'}).percent;
 assert.ok(white-black>=25,`white ${white} vs black ${black}`);assert.ok(Math.abs(red-white)<=3,'red is indistinguishable from white');
 assert.ok(lightModel({surface:'white',heightMm:40}).percent<white,'a high sensor sees less');
 const dark=lightModel({surface:'white',floodlight:false,ambient:0}).percent;assert.ok(dark<white);
 for(const s of ['white','black','blue'])for(const a of [0,100])assert.ok(lightModel({surface:s,ambient:a}).percent<=100);
});
test('sound sensor: inverse-square distance, dBA ignores low rumble, ceiling at 100%',()=>{
 const near=soundModel({sourceDb:70,distanceM:.3}),far=soundModel({sourceDb:70,distanceM:.6});
 assert.equal(near.db-far.db,6);
 assert.ok(soundModel({sourceDb:70,hz:100,weighting:'dBA'}).percent<soundModel({sourceDb:70,hz:100,weighting:'dB'}).percent);
 assert.equal(soundModel({sourceDb:110}).percent,100);assert.equal(soundModel({sourceDb:110}).saturated,true);
});
test('ultrasonic: 0–255 cm, 255 means no echo, ±3 cm scatter',()=>{
 assert.deepEqual(ultrasonicModel({distanceCm:50}).reading,50);
 assert.equal(ultrasonicModel({distanceCm:50,jitter:1}).reading,53);
 assert.equal(ultrasonicModel({distanceCm:300}).reading,255);
 assert.equal(ultrasonicModel({distanceCm:50,offAxisDeg:30}).reading,255);
 assert.equal(ultrasonicModel({distanceCm:60,target:'fabric'}).reading,255);
 assert.equal(ultrasonicModel({distanceCm:3}).reading,255);
 assert.equal(ultrasonicModel({distanceCm:80,tiltDeg:60}).echo,false);
});
test('link timing: Bluetooth decisions are slower than USB or on-brick programs',()=>{
 const bt=linkModel({link:'bluetooth',commandsPerCycle:2,speedMmS:150}),usb=linkModel({link:'usb',commandsPerCycle:2,speedMmS:150});
 assert.equal(bt.cycleMs,120);assert.equal(bt.mmPerDecision,18);assert.ok(usb.decisionsPerSec>bt.decisionsPerSec*10);
});
test('LCD holds 8 lines of 16 printable characters; tones respect brick and lab ranges',()=>{
 const lines=lcdLines('0123456789abcdefXYZ\n2\n3\n4\n5\n6\n7\n8\n9\né');assert.equal(lines.length,8);assert.equal(lines[0],'0123456789abcdef');
 assert.equal(lcdLines('é')[0],'?');
 assert.deepEqual(toneModel(5000),{hz:5000,brickCanPlay:true,labAllows:false});assert.equal(toneModel(100).brickCanPlay,false);
});
test('lab geometry matches the lesson: 90° turn = 193° motor, 360° motor ≈ 176 mm',()=>{assert.equal(turnDegrees(90),193);assert.equal(travelMm(360),176);assert.equal(turnDegrees(45),96);});

test('LCD bitmap font covers printable ASCII and draws crisp integer pixels',()=>{
 for(let c=32;c<=126;c++)assert.equal(hasGlyph(String.fromCharCode(c)),true,`missing glyph for ${c}`);
 const rects=[];const ctx={fillStyle:'',fillRect:(x,y,w,h)=>rects.push([x,y,w,h])};
 drawLcdHeader(ctx,'MOTOR B','9.0V');
 drawLcdText(ctx,'Pwr 35%',2,11);
 assert.ok(rects.length>20);
 assert.ok(rects.every(([x,y,w,h])=>Number.isInteger(x)&&Number.isInteger(y)&&w>=1&&h>=1));
});

test('world predictor & mat courses compute kinematics and sensor geometry accurately',()=>{
 const fwd=predictSequencePath({repeat:1,steps:[{type:'forward',value:360}]});
 assert.equal(Math.round(-fwd.endPose.y),travelMm(360));
 const sq=predictSequencePath({repeat:4,steps:[{type:'forward',value:360},{type:'right',value:193}]});
 assert.ok(Math.hypot(sq.endPose.x,sq.endPose.y)<5,`square returns near origin (${sq.endPose.x}, ${sq.endPose.y})`);
 assert.equal(getCourse(),'default');
 const geo=sensorGeometry({x:0,y:0,a:-Math.PI/2},'default');
 assert.equal(geo.light,24);assert.equal(geo.onLine,true);assert.equal(geo.ultrasonicCm,255);
 const echoGeo=sensorGeometry({x:-50,y:0,a:-Math.PI/2},'default');
 assert.equal(echoGeo.hasEcho,true);assert.ok(echoGeo.ultrasonicCm<20);
 const offGeo=sensorGeometry({x:80,y:0,a:-Math.PI/2},'default');
 assert.equal(offGeo.light,76);assert.equal(offGeo.onLine,false);
 setCourse('fll');assert.equal(worldReading('light',{x:0,y:0,a:-Math.PI/2}),24);
 setCourse('oval');assert.equal(worldReading('light',{x:0,y:0,a:-Math.PI/2}),24);
 assert.ok(COURSES.slalom.obstacles.length>=4);
 setCourse('default');
});
