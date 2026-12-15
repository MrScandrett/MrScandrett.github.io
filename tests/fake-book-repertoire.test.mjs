import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {profile,focuses} from '../src/fake-book/repertoire.mjs';
import data from '../data/fake-book.json' with {type:'json'};

test('every chart has a reachable grade and a practice task',()=>{
  const counts=new Set();
  for(const t of data.tunes) {
    const p=profile(t);
    counts.add(p.grade);
    assert.equal(['Beginner','Intermediate','Advanced'][Math.floor((p.grade-1)/2)],t.level);
    assert.ok(p.task && focuses[p.focus] && p.tags.includes(p.focus));
    if(t.chordsOnly) assert.ok(['form','changes'].includes(p.focus));
  }
  assert.equal(counts.size,6);
});

test('generated Fake Book player filters charts, fades support and preserves preferences',async t=>{
  const dom=new JSDOM(readFileSync('lessons/music/theory/fake-book.html','utf8'),{
    url:'https://example.org/lessons/music/theory/fake-book.html',runScripts:'outside-only',pretendToBeVisual:true
  });
  const w=dom.window;
  t.after(()=>w.close());
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  w.ResizeObserver=class{observe(){} disconnect(){}};
  const tunes=data.tunes.filter(t=>['twinkle','blue-bossa','hot-cross-buns','the-entertainer','lightly-row'].includes(t.id));
  w.fetch=async()=>({json:async()=>({tunes})});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  const get=s=>w.document.querySelector(s);
  const rep=id=>get('[data-rep-'+id+']');
  for(const script of w.document.querySelectorAll('script[src]')) {
    const file=new URL(script.src).pathname.slice(1);
    if(!/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(w.document,"currentScript",{value:script,configurable:true});
    w.eval(readFileSync(file,'utf8')+'\n//# sourceURL='+file);
    if(file.endsWith('/fake-book.js')) break;
  }
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(get('#fakebook.is-ready'),get('.fb-error')?.textContent);
  const opts=w.FakeBook.state().opts;
  const original=opts.mode;
  const set=(id,val)=>{rep(id).value=val;rep(id).dispatchEvent(new w.Event('change',{bubbles:true}));};
  set('grade','1');
  set('focus','steps');
  assert.ok(get('[data-tune="hot-cross-buns"]'));
  assert.equal(get('[data-tune="the-entertainer"]'),null);
  get('[data-fb-clear-filters]').click();
  assert.equal(rep('grade').value,'');
  rep('apply').click();
  assert.ok(get('#fakebook.rep-covered'));
  rep('next').click();
  assert.ok(!get('#fakebook.rep-covered'));
  rep('next').click();
  assert.ok(get('.fb-nhead-t'));
  rep('next').click();
  assert.equal(get('.fb-nhead-t'),null);
  assert.ok(get('[data-fb-sheet] g[style*="color"] > .fb-head'));
  rep('next').click();
  assert.equal(opts.practiceColors,false);
  rep('next').click();
  assert.equal(opts.mode,'band');
  assert.equal(JSON.parse(w.localStorage.getItem('fakebook:v1')).mode,original);
  rep('next').click();
  assert.equal(opts.mode,'click');
  assert.ok(get('#fakebook.rep-covered'));
  rep('reveal').click();
  assert.equal(get('#fakebook.rep-covered'),null);
  rep('next').click();
  assert.equal(opts.mode,'band');
  rep('next').click();
  assert.equal(opts.mode,original);
  assert.equal(rep('review').dataset.reviewDrill,'song');
  assert.match(rep('label').textContent,/8\/8/);
  rep('apply').click();
  get('[data-tune="blue-bossa"]').click();
  assert.equal(rep('step').options.length,6);
  assert.equal(rep('review').dataset.reviewDrill,'progression');
  assert.equal(opts.names,false);
  assert.equal(get('#fakebook.rep-covered'),null);
  get('[data-tune="twinkle"]').click();
  assert.match(rep('label').textContent,/8\/8/);
});
