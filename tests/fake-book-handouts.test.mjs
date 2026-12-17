import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {paginate,fitLabels,installHandouts,handoutHeader} from '../src/fake-book/handouts.mjs';

test('page breaks favor musical boundaries and avoid slicing systems',()=>{
  const bands=Array.from({length:7},(_,i)=>({top:i*100+5,bottom:i*100+95,turn:i===3?.45:0}));
  assert.deepEqual(paginate(bands,700,400,400,0),[[0,300],[300,700]]);
  assert.deepEqual(paginate(bands,700,400,400,25),[[0,400],[400,700]]);
  for(let n=1;n<=7;n++){
    const slices=paginate(bands.slice(0,n),n*100,260,350,15);
    assert.equal(slices.at(-1)[1],n*100);
    for(const b of bands.slice(0,n)) assert.ok(slices.some(([a,z])=>a<=b.top && z>=b.bottom));
  }
});
test('measured lyrics and chord symbols stay in their horizontal slots',()=>{
  const doc=new JSDOM('<svg><g class="fb-system"><text class="fb-chord" x="10" y="10">G7</text><text class="fb-chord" x="45" y="10">C</text><text class="fb-lyric" x="93" y="80" text-anchor="middle">sing</text></g></svg>').window.document;
  for(const text of doc.querySelectorAll('text')) text.getBBox=()=>({width:48});
  assert.ok(fitLabels(doc.querySelector('svg'),100));
  assert.equal(doc.querySelector('.fb-chord').getAttribute('textLength'),'32');
  assert.equal(doc.querySelector('.fb-lyric').getAttribute('textLength'),'11');
});
test('packet snapshots preserve individual assignments and allow removal',()=>{
  const html=readFileSync('lessons/music/theory/fake-book.html','utf8');
  const doc=new JSDOM(html.match(/<dialog class="fb-handouts"[\s\S]*?<\/dialog>/)[0]).window.document;
  const d=doc.querySelector('dialog'),field=k=>d.querySelector('[name="'+k+'"]');
  d.showModal=()=>{d.open=true;};d.close=()=>{d.open=false;};
  let result;
  const open=installHandouts(doc,s=>({title:s.task,count:1,html:handoutHeader(doc,s).outerHTML}),entries=>result=entries);
  open('lead');field('student').value='<A>';field('task').value='ABC';field('add').click();
  field('task').value='XYZ';field('add').click();
  assert.equal(d.querySelectorAll('li').length,2);
  d.querySelector('li button').click();field('packet').click();
  assert.equal(result.length,1);assert.match(result[0].html,/XYZ/);assert.match(result[0].html,/&lt;A&gt;/);
  open('arrangement');assert.ok(field('bars').disabled);
});
