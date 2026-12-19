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

test('each mode stacks 1, 3, 5, 7 and sends the parent key to the progression builder',()=>{
  const w=openLesson('chords-and-extended-harmony',['harmony','chord-progressions']);
  const $=id=>w.document.getElementById(id);
  try {
    assert.equal($('symbol').textContent,'Am7');
    for(const key of w.HarmonyMap.keys){
      $('key').value=key;
      $('key').onchange();
      $('to-loop').click();
      assert.equal($('cp-loop-key').value,key.replace('♯','#').replace('♭','b'));
      for(let i=0;i<7;i++){
        $('mode').selectedIndex=i;
        $('mode').onchange();
        const scale=w.HarmonyMap.scale(key,i);
        assert.deepEqual([...$('tones').children].map(el=>el.lastChild.textContent),[0,2,4,6].map(d=>scale[d]));
      }
    }
  } finally {w.close();}
});
