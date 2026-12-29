import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';

for (const sampleRate of [44100,48000]) test('Choir targets three simultaneous frequencies at '+sampleRate,()=>{
  let unit;
  const messages=[];
  vm.runInNewContext(fs.readFileSync('assets/js/choir-processor.js','utf8'),{
    sampleRate, AudioWorkletProcessor:class {port={postMessage:m=>messages.push(m)}},
    registerProcessor(name,Processor){unit=new Processor()}
  });
  unit.port.onmessage({data:{notes:[60,64,67],mix:1,glide:.02}});
  unit.port.onmessage({data:{record:true}});
  const output=[];
  for(let t=0;t<sampleRate;t+=128){
    const input=Float32Array.from({length:128},(_,i)=>Math.sin(2*Math.PI*220*(t+i)/sampleRate));
    const block=new Float32Array(128);
    unit.process([[input]],[[block]]);
    output.push(...block);
  }
  unit.port.onmessage({data:{finish:true}});
  assert.equal(messages.pop().take.length,output.length/128);
  assert.ok(Math.abs(messages.at(-1).hz-220)<1);
  function magnitude(hz){
    let x=0,y=0;
    for(let i=sampleRate/2;i<sampleRate;i++){
      const phase=2*Math.PI*i*hz/sampleRate;
      x+=Math.cos(phase)*output[i];
      y+=Math.sin(phase)*output[i];
    }
    return Math.hypot(x,y)*4/sampleRate;
  }
  for(const hz of [261.63,329.63,392]) assert.ok(magnitude(hz)>.28);
  assert.ok(magnitude(220)<.02);
});

test('Lesson mounts, changes chord, clears and limits polyphony',()=>{
  const dom=new JSDOM(fs.readFileSync('lessons/technical-elements/audio-engineering/live-choir.html','utf8'),{url:'https://localhost/',runScripts:'outside-only'});
  const doc=dom.window.document;
  Object.defineProperty(doc,'currentScript',{value:{src:'https://localhost/assets/js/live-choir.js'}});
  dom.window.eval(fs.readFileSync('assets/js/live-choir.js','utf8'));
  const chord=()=>doc.querySelector('#lc-out').textContent;
  assert.equal(chord(),'C4 · E4 · G4');
  doc.querySelector('#lc-presets button:nth-child(2)').click();
  assert.equal(chord(),'C4 · D♯4 · G4');
  doc.querySelector('#lc-presets button:last-child').click();
  assert.equal(chord(),'Dry voice');
  const [throat,preserve]=['[aria-label^="Throat"]','#lc-formants'].map(q=>doc.querySelector(q));
  throat.value=130;
  throat.dispatchEvent(new dom.window.Event('input'));
  assert.ok(preserve.checked,'throat length needs separate formants');
  preserve.click();
  assert.equal(throat.value,'100');
  doc.querySelectorAll('[data-note]').forEach(k=>k.click());
  assert.equal(doc.querySelectorAll('.lc-beam').length,6);
  assert.equal(doc.querySelectorAll('[data-note][aria-pressed=true]').length,6);
  dom.window.close();
});

test('Stereo takes isolate voices, preserve-mode tracks pitch and hard tune corrects a flat A',()=>{
  const sampleRate=48000;
  let unit;
  const messages=[];
  vm.runInNewContext(fs.readFileSync('assets/js/choir-processor.js','utf8'),{
    sampleRate, AudioWorkletProcessor:class {port={postMessage:m=>messages.push(m)}},
    registerProcessor(name,Processor){unit=new Processor()}
  });
  function render(settings){
    const send=data=>unit.port.onmessage({data});
    send({mix:1,glide:.001,record:true,...settings});
    for(let t=0;t<sampleRate;t+=128){
      const x=Float32Array.from({length:128},(_,i)=>Math.sin(2*Math.PI*215*(i+t)/sampleRate));
      unit.process([[x]],[[new Float32Array(128),new Float32Array(128)]]);
    }
    send({finish:true});
    const blocks=messages.pop().take;
    return [0,1].map(ch=>{
      const samples=blocks.flatMap(pair=>Array.from(pair[ch])).slice(-24000);
      return hz=>{
        let x=0,y=0;
        samples.forEach((v,i)=>{
          const angle=2*Math.PI*hz*i/sampleRate;
          x+=v*Math.sin(angle); y+=v*Math.cos(angle);
        });
        return 2*Math.hypot(x,y)/samples.length;
      };
    });
  }
  const [l,r]=render({notes:[60,64],preserve:true,strips:[{pan:-1},{pan:1,level:.5,cents:20}]});
  assert.ok(l(261.63)>.2 && r(261.63)<.03);
  assert.ok(r(333.46)>.09 && l(333.46)<.03);
  const [lead]=render({notes:[],hard:true});
  assert.ok(lead(220)>.9 && lead(215)<.2);
});

test('Project normalization preserves valid Mac choir settings only',async()=>{
  const {default:project}=await import('../assets/js/music-daw-project.js');
  for (const choirMode of [1,2,3,4]) assert.equal(project.normalizeStrip({choirMode}).choirMode,choirMode);
  for (const choirMode of [-1,0,2.5,5,'3']) assert.equal(project.normalizeStrip({choirMode}).choirMode,undefined);
});

// ── Phase 3: throat, humanize, breath, clean releases
const RATE=48000;
function choir(){
  let unit;
  vm.runInNewContext(fs.readFileSync('assets/js/choir-processor.js','utf8'),{
    sampleRate:RATE, AudioWorkletProcessor:class {port={postMessage(){}}},
    registerProcessor(name,Processor){unit=new Processor()}
  });
  return {
    send:data=>unit.port.onmessage({data:{mix:1,glide:.001,...data}}),
    run(input){
      const left=new Float32Array(input.length), right=new Float32Array(input.length);
      for(let t=0;t+128<=input.length;t+=128) unit.process([[input.subarray(t,t+128)]],[[left.subarray(t,t+128),right.subarray(t,t+128)]]);
      return left;
    }
  };
}
/** Glottal clicks ringing one resonance: a voice whose formant is known. */
function vowel(f0,formant,seconds=1){
  const out=new Float32Array(RATE*seconds), r=Math.exp(-Math.PI*160/RATE), w=2*Math.PI*formant/RATE;
  let y1=0,y2=0,phase=0;
  for(let i=0;i<out.length;i++){
    phase+=f0/RATE;
    const click=phase>=1 ? (phase-=1,1) : 0;
    const y=click+2*r*Math.cos(w)*y1-r*r*y2;
    y2=y1; y1=y; out[i]=y*.12;
  }
  return out;
}
function level(x,hz){
  let re=0,im=0;
  const from=x.length>>1, n=x.length-from;
  for(let i=0;i<n;i++){
    const w=.5-.5*Math.cos(2*Math.PI*i/n), a=2*Math.PI*hz*i/RATE;
    re+=x[from+i]*w*Math.cos(a); im+=x[from+i]*w*Math.sin(a);
  }
  return 4*Math.hypot(re,im)/n;
}
const rms=x=>Math.sqrt(x.reduce((sum,v)=>sum+v*v,0)/x.length);
function hiss(n){
  let seed=7;
  return Float32Array.from({length:n},()=>((seed=seed*16807%2147483647)/1073741824-1)*.3);
}
/** Center of the strongest group of harmonics. */
function resonance(x,f0){
  let top=0,sum=0;
  for(let n=1;n*f0<2400;n++){const p=level(x,n*f0)**2;top+=p*n*f0;sum+=p;}
  return top/sum;
}

test('Throat length moves the resonance and leaves the pitch alone',()=>{
  const f0=196, input=vowel(150,1000), at={}, loud={};
  for(const throat of [.8,1,1.25]){
    const c=choir();
    c.send({notes:[55],preserve:true,throat});
    const x=c.run(input);
    at[throat]=resonance(x,f0);
    loud[throat]=rms(x.subarray(RATE/2));
    let on=0,between=0;
    for(let n=1;n<12;n++){on+=level(x,n*f0)**2;between+=level(x,(n+.5)*f0)**2;}
    assert.ok(on>between*50,`throat ${throat} stays on pitch: ${on/between}`);
  }
  assert.ok(Math.max(...Object.values(loud))<Math.min(...Object.values(loud))*2.5,'throat length keeps the volume: '+JSON.stringify(loud));
  assert.ok(Math.abs(at[1]-1000)<130,JSON.stringify(at));
  assert.ok(at[1.25]<at[1]*.88 && at[.8]>at[1]*1.13,JSON.stringify(at));
});

test('A preserved voice can drop an octave and still sound the lower note',()=>{
  const c=choir();
  c.send({notes:[45],preserve:true});
  const x=c.run(vowel(220,900));
  let odd=0,even=0;
  for(let n=1;n<16;n++){if(n%2) odd+=level(x,n*110)**2; else even+=level(x,n*110)**2;}
  assert.ok(odd>even*.25,`the new in-between harmonics are missing: ${odd/even}`);
});

test('Breath decides whether consonants get through a full chord',()=>{
  const s=hiss(RATE), loud=breath=>{
    const c=choir();
    c.send({notes:[60,64,67],breath});
    return rms(c.run(s).subarray(RATE/2))/rms(s.subarray(RATE/2));
  };
  assert.ok(loud(1)>.9,'full breath passes the hiss');
  assert.ok(loud(0)<.05,'no breath removes it');
});

test('Breath adds the air inside a held note without the dry pitch',()=>{
  const tone=vowel(220,900), air=hiss(RATE), input=tone.map((v,i)=>v+air[i]*.05);
  const render=(x,breath)=>{const c=choir();c.send({notes:[64],breath});return c.run(x);};
  const difference=x=>{const a=render(x,1),b=render(x,0);return a.map((v,i)=>v-b[i]);};
  const added=rms(difference(input).subarray(RATE/2));
  assert.ok(added>rms(air)*.05*.4,`air kept: ${added}`);
  assert.ok(level(difference(tone),220)<level(tone,220)*.05,'the sung pitch stays out');
});

test('Humanize staggers entries, drifts gently and repeats exactly',()=>{
  const input=vowel(220,900,2);
  const render=human=>{const c=choir();c.send({notes:[]});c.run(input.subarray(0,RATE/2-RATE/2%128));
    c.send({notes:[60,64,67],human,breath:0,strips:[{level:0},{level:1},{level:0}]});return c.run(input);};
  // 20 to 30 ms in, the dry voice has faded and only a late entry is still silent.
  const early=x=>rms(x.subarray(RATE*.02,RATE*.03));
  const tight=render(0), loose=render(1);
  assert.ok(early(loose)<early(tight)*.2,`${early(tight)} then ${early(loose)}`);
  assert.deepEqual(loose,render(1));
  assert.ok(level(loose,329.63)<level(tight,329.63)*.97,'pitch wanders off the exact note');
});

test('Letting go of a chord does not click',()=>{
  const input=Float32Array.from({length:RATE},(_,i)=>.5*Math.sin(2*Math.PI*220*i/RATE));
  const c=choir();
  c.send({notes:[60,64,67]});
  c.run(input);
  let last=c.run(input.subarray(0,128))[127];
  c.send({notes:[]});
  const x=c.run(input.subarray(128,128+1280));
  let jump=0;
  for(const v of x){jump=Math.max(jump,Math.abs(v-last));last=v;}
  assert.ok(jump<.08,`largest step ${jump}`);
});
