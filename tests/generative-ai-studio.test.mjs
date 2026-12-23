import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {diffuse,compose,wav} from '../assets/js/lessons/generative-core.mjs';

test('reconstruction, ambiguity and pure noise',()=>{
  for(let shape=0;shape<4;shape++){
    const frames=diffuse(shape,.74,42);
    assert.equal(frames.length,33);
    assert.equal(frames.at(-1).probs[shape],1);
    for(const f of frames){
      assert.ok(f.pixels.every(Number.isFinite));
      assert.ok(Math.abs(f.probs.reduce((a,b)=>a+b)-1)<1e-9);
    }
  }
  assert.equal(diffuse(0,.98,42).at(-1).probs[0],1);
  assert.equal(diffuse(0,.99,42).at(-1).probs[1],1);
  assert.deepEqual(diffuse(5,1,42)[0].probs,[.25,.25,.25,.25]);
  assert.notDeepEqual(diffuse(5,1,42).at(-1).pixels,diffuse(5,1,44).at(-1).pixels);
});

test('seeded note transitions and temperature',()=>{
  const notes='CDCDCE';
  const melody=compose(notes,1,42);
  assert.deepEqual(melody,compose(notes,1,42));
  assert.equal(melody.length,16);
  assert.equal(melody[0].options[0].p,2/3);
  assert.ok(compose(notes,.2,42)[0].options[0].p>2/3);
  assert.ok(melody.every((m,i)=>!i||(notes+notes[0]).includes(melody[i-1].note+m.note)));
});

test('WAV format, timing and level',()=>{
  for(const tone of [0,1,2]) for(const bpm of [50,108,180]){
    const bytes=Buffer.from(wav([... 'CDEFGABC'],bpm,tone));
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WAVE');
    assert.equal(bytes.readUInt32LE(24),24000);
    assert.equal(bytes.readUInt32LE(40),bytes.length-44);
    assert.ok(Math.abs((bytes.length-44)/48000-(240/bpm+.18))<.00005);
    let peak=0;
    for(let i=44;i<bytes.length;i+=2) peak=Math.max(peak,Math.abs(bytes.readInt16LE(i)));
    assert.ok(peak>1000 && peak<32767);
  }
});

test('studio controls, input validation and mode switching',async t=>{
  const dom=new JSDOM(readFileSync(new URL('../lessons/computer-science/artificial-intelligence/generative-ai-studio.html',import.meta.url),'utf8'));
  globalThis.document=dom.window.document;
  globalThis.window=dom.window;
  t.after(()=>{delete globalThis.document;delete globalThis.window;dom.window.close();});
  const get=id=>document.getElementById(id);
  await import('../assets/js/lessons/generative-ai-studio.mjs');
  get('step').click();
  assert.equal(get('scrub').value,'1');
  get('music').click();
  assert.ok(get('visual').hidden);
  assert.equal(get('roll').children.length,16);
  get('notes').value='C X';
  get('notes').oninput();
  assert.ok(get('play').disabled);
  get('notes').value='C D';
  get('notes').oninput();
  assert.equal(get('roll').textContent,'CD'.repeat(8));
  get('reroll').click();
  assert.equal(get('roll').textContent,'CD'.repeat(8));
});
