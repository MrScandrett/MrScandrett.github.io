import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import data from '../data/fake-book.json' with { type: 'json' };

const note = (step, octave) => `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>`;
const XML = `<?xml version="1.0"?><score-partwise version="3.1"><work><work-title>Pickup score</work-title></work>
<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">
<measure number="0" implicit="yes"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${note('G', 4)}</measure>
<measure number="1">${note('C', 5)}${note('D', 5)}${note('E', 5)}${note('F', 5)}</measure>
<measure number="2">${note('G', 5)}${note('E', 5)}${note('D', 5)}${note('C', 5)}</measure></part></score-partwise>`;

const plain = x => JSON.parse(JSON.stringify(x));   // the page has its own Array

async function pickupPage(t,withSinger=false) {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=o-come-o-come-emmanuel', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const w = dom.window, d = w.document;
  t.after(() => w.close());
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.fetch = async () => ({ json: async () => ({ tunes: data.tunes.filter(x => ['twinkle', 'o-come-o-come-emmanuel'].includes(x.id)) }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  w.HTMLAnchorElement.prototype.click = () => {};
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (withSinger && file.endsWith("/daisy-bell.js")) w.eval(readFileSync(file,"utf8"));
    if (!/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
    if (file.endsWith('/fake-book.js')) break;
  }
  await new Promise(resolve => setImmediate(resolve));
  return {w,d};
}

test('MIDI export keeps the pickup and starts bar 1 on a bar line', async t => {
  const {w,d} = await pickupPage(t);
  let queue, song;
  const { fromQueue, buildMidi } = w.FakeBookExport;
  w.FakeBookExport.fromQueue = (q, o) => { queue = q.slice(); return fromQueue(q, o); };
  w.FakeBookExport.buildMidi = s => { song = s; return buildMidi(s); };
  const save = () => d.querySelector('[data-fb-export-midi]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

  save();
  const { tune, view } = w.FakeBook.state();
  assert.equal(tune.raw.id, 'o-come-o-come-emmanuel');
  assert.ok(tune.pickup > 0);
  const melody = queue.filter(e => e.kind === 'mel');
  assert.deepEqual(plain(melody.map(e => [e.b, e.m])), plain(view.concert.filter(e => e.p).map(e => [e.start + tune.M, e.p.midi])));
  assert.equal(song.markers[0].b, view.concertChords[0].start + tune.M, 'chord names move with the music');

  await w.FakeBook.importText(XML);
  await new Promise(resolve => setTimeout(resolve, 50));
  const imported = w.FakeBook.state();
  assert.ok(imported.tune.raw.score, 'the score is open');
  assert.equal(imported.tune.pickup, 1);
  imported.opts.mode = 'score';
  save();
  assert.deepEqual(plain(queue.filter(e => e.kind === 'score').slice(0, 2).map(e => [e.b, e.m])), [[3, 67], [4, 72]]);
});

test('slow sample decode and rapid Stop–Play schedule exactly one pickup from the new clock', async t => {
  const {w,d}=await pickupPage(t);
  let now=0, finish;
  const loaded=new Promise(resolve=>{finish=resolve;});
  const attacks=[];
  const param=()=>({setTargetAtTime(){}});
  const node=()=>({connect(){},disconnect(){},gain:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});
  w.AudioContext=class {
    state='running'; sampleRate=44100;
    get currentTime(){return now;}
    addEventListener(){}
    createGain=node; createConvolver=node; createDynamicsCompressor=node; createWaveShaper=node;
    createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)};}
  };
  w.MusicSampler={
    prepare:()=>loaded,
    startVoice(ctx,out,bank,m,vel,at){
      attacks.push([m,at]);
      return {env:node(),sources:[{}],release(){},kill(){}};
    }
  };
  const {opts,view}=w.FakeBook.state();
  Object.assign(opts,{mode:'melody',click:'none',tempo:60,loop:false,lead:'piano',from:1});
  const play=()=>d.querySelector('[data-fb-play]').click();
  play(); w.FakeBook.stop(); play();
  assert.equal(attacks.length,0);
  now=.33; finish();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks,[[view.concert[0].p.midi,now+.12]]);
  const venue=d.querySelector('[data-fb-venue]');
  const mix=d.querySelector('[data-fb-space="roomMix"]');
  assert.equal(venue.options.length,5);
  for (const id of ['dry','hall']) {
    venue.value=id;
    venue.dispatchEvent(new w.Event('change',{bubbles:true}));
    assert.equal(opts.venue,id);
    assert.equal(mix.disabled,id==='dry');
  }
  mix.value='45';
  mix.dispatchEvent(new w.Event('input',{bubbles:true}));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(opts.roomMix,45);
  assert.ok(w.FakeBook.state().playing);
  assert.equal(attacks.length,1,'changing rooms does not replay the pickup');
  w.FakeBook.stop();
});

test('Band Settings save voice, octave and guitar without moving the written pickup',async t=>{
  const {w,d}=await pickupPage(t);
  const notes=()=>plain(w.FakeBook.state().view.concert.map(n=>[n.start,n.p?.midi]));
  const before=notes();
  function choose(selector,value){
    const control=d.querySelector(selector);
    control.value=value;
    control.dispatchEvent(new w.Event('change',{bubbles:true}));
  }
  choose('[data-singer-voice]','child');
  choose('[data-singer-octave]','0');
  const range=d.querySelector('[data-singer-range]');
  const original=range.textContent;
  choose('[data-singer-octave]','1');
  assert.notEqual(range.textContent,original);
  choose('[data-fb-comp-tone]','guitar');
  const saved=JSON.parse(w.localStorage.getItem('fakebook:v1'));
  assert.equal(saved.singerVoice,'child');
  assert.equal(saved.singerOctave,'1');
  assert.equal(saved.compTone,'guitar');
  assert.deepEqual(notes(),before);
});

test('LF is opt-in and mechanical voices retain the saved source for the next human singer',async t=>{
  const {w,d}=await pickupPage(t);
  const source=d.querySelector('[data-singer-setting="singerSource"]');
  const closure=d.querySelector('[data-singer-closure]');
  const voice=d.querySelector('[data-singer-voice]');
  const change=(control,value,type='change')=>{
    control.value=value;
    control.dispatchEvent(new w.Event(type,{bubbles:true}));
  };
  assert.equal(source.value,'legacy');
  assert.ok(closure.hidden);
  change(source,'lf');
  assert.ok(!closure.hidden);
  change(closure.querySelector('input'),'75','input');
  change(voice,'robot');
  assert.ok(source.disabled && closure.hidden);
  change(voice,'tenor');
  assert.ok(!source.disabled && !closure.hidden);
  const saved=JSON.parse(w.localStorage.getItem('fakebook:v1'));
  assert.equal(saved.singerSource,'lf');
  assert.equal(saved.singerClosure,75);
});

test('expanded tract controls save independently of the glottal source',async t=>{
  const {w,d}=await pickupPage(t);
  const tract=d.querySelector('[data-singer-setting="singerTract"]');
  const fields=[...d.querySelectorAll('[data-upper-formant]')];
  assert.equal(fields.length,2);
  assert.ok(fields.every(f=>f.hidden));
  tract.value='five';
  tract.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.ok(fields.every(f=>!f.hidden));
  fields.forEach((field,i)=>{
    const knob=field.querySelector('input');
    knob.value=String(30+40*i);
    knob.dispatchEvent(new w.Event('input',{bubbles:true}));
  });
  const saved=JSON.parse(w.localStorage.getItem('fakebook:v1'));
  assert.deepEqual([saved.singerTract,saved.singerF4,saved.singerF5,saved.singerSource],['five',30,70,'legacy']);
});

test('lyric and effort auditions schedule the correct notes without changing singer settings',async t=>{
  const {w,d}=await pickupPage(t,true);
  const attacks=[],power=[],takes=[];
  const param=()=>({setTargetAtTime(){}});
  const node=()=>({connect(){},disconnect(){},gain:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});
  w.AudioContext=class {
    state='running'; sampleRate=44100; currentTime=0;
    addEventListener(){}
    createGain=node; createConvolver=node; createDynamicsCompressor=node; createWaveShaper=node;
    createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a};}
    createBufferSource(){return {...node(),start(t){
      const audio=this.buffer.getChannelData(0);
      assert.ok(audio.every(Number.isFinite) && audio.some(x=>x!==0));
      attacks.push(t);
      takes.push(audio);
      power.push(audio.reduce((sum,x)=>sum+x*x,0)/audio.length);
    }};}
  };
  d.querySelector('[data-fb-synth]').checked=true;
  d.querySelector('[data-singer-expand]').click();
  const button=d.querySelector('[data-singer-link-test]');
  button.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks,[.04,.54,1.04,1.54,2.04]);
  assert.equal(button.getAttribute('aria-pressed'),'true');
  button.click();
  assert.equal(button.getAttribute('aria-pressed'),'false');
  const support=d.querySelector('[data-singer-knob="singerSupport"]');
  support.value='85';
  support.dispatchEvent(new w.Event('input',{bubbles:true}));
  const preview=d.querySelector('[data-singer-effort-test]');
  preview.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks.slice(5),[.04,2.08]);
  assert.ok(power[6]>power[5]);
  preview.click();
  const mode=d.querySelector('[data-singer-setting="singerRegister"]');
  mode.value='head';
  mode.dispatchEvent(new w.Event('change',{bubbles:true}));
  const registers=d.querySelector('[data-singer-register-test]');
  registers.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks.slice(7).map(t=>Math.round(t*1000)),[40,1080,2120,3160]);
  assert.equal(new Set(power.slice(7)).size,4);
  registers.click();
  const consonants=d.querySelector('[data-singer-consonant-test]');
  for(const name of ['singerNasality','singerStops']){
    const knob=d.querySelector('[data-singer-knob="'+name+'"]');
    knob.value='80';
    knob.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal(JSON.parse(w.localStorage.getItem('fakebook:v1'))[name],80);
  }
  consonants.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks.slice(11),[.04,.54,1.04,1.54,2.04]);
  consonants.click();
  assert.equal(consonants.getAttribute('aria-pressed'),'false');
  const morph=d.querySelector('[data-singer-morph-test]');
  w.fetch=async url=>({ok:true,json:async()=>JSON.parse(readFileSync('.'+new URL(url).pathname))});
  const synth=d.querySelector('[data-fb-synth]');
  synth.checked=false;
  synth.dispatchEvent(new w.Event('change',{bubbles:true}));
  const knob=d.querySelector('[data-singer-knob="singerMorph"]');
  knob.value='45';
  knob.dispatchEvent(new w.Event('input',{bubbles:true}));
  morph.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks.slice(16).map(t=>Math.round(t*1000)),[40,540,1040,2080,2580,3080]);
  assert.notDeepEqual(power.slice(16,19),power.slice(19,22));
  assert.equal(JSON.parse(w.localStorage.getItem('fakebook:v1')).singerMorph,45);
  morph.click();
  synth.checked=true;
  synth.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.ok(morph.disabled && knob.disabled);
  const identity=d.querySelector('[data-singer-setting="singerIdentity"]');
  const amount=d.querySelector('[data-singer-knob="singerIdentityAmount"]');
  assert.equal(identity.value,'original');
  assert.ok(amount.disabled);
  identity.value='ellis';
  identity.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.ok(!amount.disabled);
  amount.value='40';
  amount.dispatchEvent(new w.Event('input',{bubbles:true}));
  const compare=d.querySelector('[data-singer-identity-test]');
  compare.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(attacks.slice(22).map(t=>Math.round(t*1000)),[40,1080,2120,3160]);
  const levels=power.slice(22);
  assert.ok(Math.max(...levels)/Math.min(...levels)<1.001);
  for(let i=23;i<26;i++) assert.notDeepEqual(takes[i],takes[i-1]);
  compare.click();
  assert.equal(identity.value,'ellis');
  assert.equal(amount.value,'40');
  d.querySelector('[data-singer-name]').value='Test singer';
  d.querySelector('[data-singer-save]').click();
  identity.value='june';
  identity.dispatchEvent(new w.Event('change',{bubbles:true}));
  const preset=d.querySelector('[data-singer-presets]');
  preset.value='Test singer';
  preset.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.equal(identity.value,'ellis');
  assert.equal(amount.value,'40');
  assert.equal(mode.value,'head');
  assert.equal(JSON.parse(w.localStorage.getItem('fakebook:v1')).singerRegister,'head');
  const saved=JSON.parse(w.localStorage.getItem('fakebook:v1'));
  assert.equal(saved.singerSupport,85);
  assert.equal(saved.singerStrength,50);
});

test('pulse controls persist and follow the singer and Naturalness switches',async t=>{
  const {w,d}=await pickupPage(t,true);
  const controls=[...d.querySelectorAll('[data-pulse-variation]')];
  assert.deepEqual(controls.map(c=>c.value),['30','35']);
  function adjust(control,value,type='input'){
    control.value=value;
    control.dispatchEvent(new w.Event(type,{bubbles:true}));
  }
  adjust(controls[0],'55');
  adjust(controls[1],'15');
  const natural=d.querySelector('[data-singer-knob="singerNatural"]');
  adjust(natural,'0');
  assert.ok(controls.every(c=>c.disabled));
  adjust(natural,'75');
  const voice=d.querySelector('[data-singer-voice]');
  adjust(voice,'robot','change');
  assert.ok(controls.every(c=>c.disabled));
  adjust(voice,'alto','change');
  assert.ok(controls.every(c=>!c.disabled));
  const saved=JSON.parse(w.localStorage.getItem('fakebook:v1'));
  assert.deepEqual([saved.singerJitter,saved.singerShimmer],[55,15]);
});
