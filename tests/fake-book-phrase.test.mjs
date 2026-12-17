import test from 'node:test';
import assert from 'node:assert/strict';
import {attempt,installPhrase} from '../src/fake-book/phrase.mjs';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';

const notes=[{midi:60,time:0,bar:1},{midi:60,time:.5,bar:1},{midi:64,time:1,bar:2}];
test('wait mode requires distinct correct attacks, including repeated pitches',()=>{
  const g=attempt(notes,false,.5);
  assert.equal(g.press(72,2),'pitch');
  assert.equal(g.index,0);
  for(const n of notes) assert.equal(g.press(n.midi,10),'hit');
  assert.deepEqual(g.result(),{hits:3,errors:1,accuracy:75,worst:1});
});
test('follow mode rejects early attacks, counts silence and recovers in time',()=>{
  const g=attempt(notes,true,.5);
  assert.equal(g.press(60,-.4),'early');
  assert.equal(g.press(60,.03),'hit');
  assert.equal(g.press(64,.97),'hit');
  g.expire(Infinity);
  assert.deepEqual(g.result(),{hits:2,errors:2,accuracy:50,worst:1});
});

test('follow isolates repeated errors, reset restores range and three clean passes raise tempo',async t=>{
  const html=readFileSync('lessons/music/theory/fake-book.html','utf8');
  const dom=new JSDOM(html.match(/<details class="fb-coach" data-phrase>[\s\S]*?<\/details>/)[0]);
  t.after(()=>dom.window.close());
  const root=dom.window.document.body;
  let tick, raised=0, selected, marks=[];
  const ctx={currentTime:0,createGain:()=>({disconnect(){}})};
  for(const [key,val] of Object.entries({document:dom.window.document,requestAnimationFrame:fn=>{tick=fn;},cancelAnimationFrame:()=>{tick=null;}})){
    const old=globalThis[key]; globalThis[key]=val;
    t.after(()=>{if(old===undefined) delete globalThis[key]; else globalThis[key]=old;});
  }
  const get=id=>root.querySelector('[data-phrase-'+id+']');
  installPhrase(root,{phrase:bar=>{selected=bar;return {notes,beat:.5,length:1.5,range:{from:1,to:2},id:'test'};},
    stop(){},audio:()=>ctx,connect(){},tone(){},click(){},mark:n=>marks.push(n),raise:()=>{raised++;return 84;}});
  get('mode').value='follow';
  function pass(play){
    const zero=ctx.currentTime+2.08;
    get('start').click();
    for(const n of notes){
      ctx.currentTime=zero+n.time+.001; tick();
      if(play) root.querySelector('[data-pitch="'+n.midi+'"]').click();
    }
    ctx.currentTime=zero+1.7; tick();
  }
  pass(false);pass(false);
  assert.equal(get('review').hidden,false);
  get('review').click();assert.equal(selected,1);
  get('full').click();
  pass(true);pass(true);assert.equal(raised,0);
  pass(true);assert.equal(raised,1);
  assert.equal(marks.at(-1),null);
  get('mode').value='echo';get('mode').onchange();
  get('start').click();ctx.currentTime+=2;tick();
  assert.ok(root.classList.contains('phrase-blind'));
  get('stop').click();assert.ok(!root.classList.contains('phrase-blind'));
});
