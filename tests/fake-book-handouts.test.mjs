import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {paginate,fitLabels,installHandouts,handoutHeader,shortCredit,printFooter} from '../src/fake-book/handouts.mjs';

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

test('the printed credit is one short line, not the whole editorial note',()=>{
  const jeanie='Transcribed from the first edition, Foster’s Melodies No. 26 (New York: Firth, Pond & Co., 1854, plate 2796), scanned by the Library of Congress: https://imslp.org/wiki/Jeanie_with_the_Light_Brown_Hair_(Foster,_Stephen) (IMSLP #108933). Melody and all three verses follow the vocal line bar for bar. Chords are read from Foster’s piano part.';
  assert.equal(shortCredit(jeanie),'Transcribed from the first edition, Foster’s Melodies No. 26, scanned by the Library of Congress · IMSLP #108933');
  assert.deepEqual(printFooter({source:jeanie,lyrics:'Words and music by Stephen C. Foster (1854, public domain)',date:'1/2/2027'}),
    ['Source: IMSLP #108933 · Words and music by Stephen C. Foster','ClassroomOS Fake Book · 1/2/2027']);
  // A note name ending a sentence is not an initial; a link removed mid-sentence leaves no dangling "at".
  assert.equal(shortCredit('Read from a lead sheet in D, transposed to G. Chords simplified.'),'Read from a lead sheet in D, transposed to G');
  assert.equal(shortCredit('Checked against the flute line at https://www.8notes.com/x and lowered an octave.'),'Checked against the flute line and lowered an octave · 8notes.com');
  assert.equal(shortCredit('Melody from the 1930 New World Music Corp. score. More notes.'),'Melody from the 1930 New World Music Corp. score');
  assert.equal(printFooter({})[0],'');
  const bank=JSON.parse(readFileSync(new URL('../data/fake-book.json',import.meta.url)));
  for(const tune of Array.isArray(bank.tunes)?bank.tunes:Object.values(bank.tunes||bank)){
    const [credit]=printFooter({source:tune.source,lyrics:tune.lyrics?.credit});
    assert.ok(credit.length<=120,tune.id+': '+credit);
    assert.doesNotMatch(credit,/https?:|[()]/,tune.id);
  }
});
