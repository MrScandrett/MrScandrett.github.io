import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {generateCode,MOORE_10_MACHINE} from '../assets/js/lessons/state-machines-engine.js';

const read=file=>readFileSync(file,'utf8');
const bundle=read('assets/js/script-explainer.js');
const games='computer-science/graphics-and-games/';
const board='engineering/arduino-and-electronics/';
function openLesson(path) {
  const {window:w}=new JSDOM(read('lessons/'+path+'.html'),{url:'https://test.local/lessons/'+path+'.html',runScripts:'outside-only'});
  const $=s=>w.document.querySelector(s);
  const tokens=()=>[...w.document.querySelectorAll('.syntax-token')];
  const token=word=>tokens().find(t=>t.textContent===word);
  const source=()=>Array.from(w.document.querySelectorAll('[data-explain]'),n=>n.textContent);
  assert.equal($('script[src$="/script-explainer.js"]')!==null,true);
  return {w,$,tokens,token,source};
}
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
for(const [path,word] of [
  ['web-design/web-html','href'],['web-design/web-css','padding'],['web-design/web-javascript','addEventListener'],
  [board+'arduino-robot-brain','setup'],[board+'arduino-programming-foundations','analogRead'],
  [games+'from-scratch-browser-game','fillRect'],[games+'pygame-game-loop','tick']
]) test(path,async()=>{
  const {w,$,token,source}=openLesson(path);
  if (path.endsWith('pygame-game-loop')) {
    const code=read('assets/js/lessons/pygame-game-loop.js');
    const start=code.indexOf('const CODE = ['),end=code.indexOf("document.getElementById('copy-btn')");
    assert.ok(start>0&&end>start);
    w.eval(code.slice(start,end));
  }
  const before=source();
  w.eval(bundle);
  assert.deepEqual(source(),before);
  assert.ok(token(word),word);
  token(word).click();
  assert.equal($('#syntax-tip strong').textContent,word);
  if (path.startsWith(games)) {
    token('+=').click();
    $('#syntax-tip button:last-child').click();
    const choices=$('.syntax-choices').children;
    assert.equal(choices.length,5);
    for (const [i,end] of [66,82,34,4,50].entries()) {
      choices[i].click();
      const step=path.endsWith('pygame-game-loop')?5:4;
      const x=step===5?[70,90,30,5,50][i]:end;
      assert.ok($('#syntax-tip output').textContent.endsWith('('+x+', '+(i===4?50+4*step:50)+')'));
    }
  }
  $('[data-code-hints]').click();
  assert.equal(token(word).getAttribute('role'),'presentation');
  assert.deepEqual(source(),before);
  w.close();
});
test('Snake switches languages and preserves the downloaded file text',async()=>{
  const {w,$,token}=openLesson(games+'inside-classic-snake');
  w.HTMLElement.prototype.scrollTo=()=>{};
  const file=url=>read('assets/examples/classic-snake/'+String(url).split('/').pop());
  w.fetch=async url=>({ok:true,text:()=>file(url),json:()=>JSON.parse(file(url))});
  w.eval(bundle);
  w.eval(read('assets/js/game-starter-viewer.js'));
  for (const [i,word] of ['canvas','--board','tickMs'].entries()) {
    const button=$('.file-list').querySelectorAll('button')[i];
    button.click();
    await flush();
    assert.equal($('#source').textContent,file(button.textContent));
    token(word).click();
    assert.ok($('#line-tip').hidden);
    assert.equal($('#syntax-tip strong').textContent,word);
  }
  w.close();
});
test('State machine exports replace hints without nesting or changing source',async()=>{
  const {w,$,token}=openLesson('computer-science/algorithms-and-ai/state-machines');
  w.eval(bundle);
  const el=$('#sm-code-out');
  for (const [language,word] of [['js','?.'],['python','global'],['arduino','switch']]) {
    el.dataset.language=language;
    const text=generateCode(MOORE_10_MACHINE,language);
    el.textContent=text;
    await flush();
    assert.equal(el.textContent,text);
    assert.ok(token(word));
    assert.equal($('.syntax-token .syntax-token'),null);
    token(word).click();
  }
  w.close();
});
