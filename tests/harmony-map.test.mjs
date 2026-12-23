import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

function openLesson(page, scripts) {
  const {window:w}=new JSDOM(fs.readFileSync('lessons/music/theory/'+page+'.html','utf8'),{
    url:'https://example.org/'+page+'.html?key=G&mode=Dorian', runScripts:'outside-only'
  });
  w.MusicModes={Sound:{stopAll(){}},etFreq:n=>n};
  w.matchMedia=()=>({matches:false});
  for(const file of ['harmony-map',...scripts]) w.eval(fs.readFileSync('assets/js/lessons/'+file+'.js','utf8'));
  return w;
}

test('the circle and scale library agree on A Dorian in the G signature',()=>{
  const circle=openLesson('circle-of-fifths',['../music-notation','coltrane-circle','circle-of-fifths']);
  const scales=openLesson('scales-and-modes',['../music-notation','scale-library']);
  try {
    assert.match(circle.document.querySelector('#stack-mode').textContent,/Am7 · A C E G/);
    assert.match(scales.document.querySelector('#slStatus').textContent,/A Dorian/);
    assert.equal(scales.document.querySelector('#slStudy a').href,circle.document.querySelector('#open-chord').href);
  } finally { circle.close(); scales.close(); }
});

test('each mode stacks 1, 3, 5, 7, keeps its home note and sends the parent key to the studio',async()=>{
  const w=openLesson('chords-and-extended-harmony',['../harmony-deck','harmony']);
  const $=id=>w.document.getElementById(id), plain=key=>key.replace('♯','#').replace('♭','b');
  try {
    // A link that asks for a mode turns the lesson up to the level that shows modes.
    assert.equal($('main-content').dataset.chLevel,'3');
    assert.equal($('symbol').textContent,'Am7');
    // Each mode once, each in another key. harmony-engine.test.mjs checks every pair without the page.
    for(const [i,key] of ['G','D♭','E','A♭','B♭','F♯','F'].entries()){
      $('mode').value=String(i);
      $('mode').onchange();
      $('key').value=key;
      $('key').onchange();
      const scale=w.HarmonyMap.scale(key,i);
      $('degrees').children[0].click();
      assert.deepEqual([...$('tones').children].map(el=>el.lastChild.textContent),[0,2,4,6].map(d=>scale[d]),key+' '+i);
      $('to-loop').click();
      // Minor stays minor in the studio; the other modes go over as their parent major key.
      assert.equal($('cp-loop-key').value,plain(i===5?scale[0]:key));
      assert.equal($('cp-loop-mode').value,i===5?'minor':'major');
    }
    // C major to C Dorian: same home note, so the ear compares like with like.
    $('mode').value='0'; $('mode').onchange(); $('key').value='C'; $('key').onchange();
    $('mode').value='1'; $('mode').onchange();
    assert.equal($('degrees').children[0].lastChild.textContent,'Cm7');
    await new Promise(done=>setTimeout(done,20)); // jsdom has no audio: let those messages land
  } finally {w.close();}
});
