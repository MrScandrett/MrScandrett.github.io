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

async function pickupPage(t) {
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
