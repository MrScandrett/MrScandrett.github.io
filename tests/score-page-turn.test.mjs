import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { bindPageTurns } from '../src/score-engine/page-turn.mjs';

test('turn a fitted score only on deliberate single-finger horizontal swipes', () => {
  const {window:w} = new JSDOM('<main></main>');
  const paper = w.document.querySelector('main');
  const pager = {hidden:false};
  let page = 2;
  bindPageTurns(paper,pager,{click(){page--;}},{click(){page++;}});
  const send = (name, touches=[], changedTouches=[]) =>
    paper.dispatchEvent(Object.assign(new w.Event('touch'+name,{cancelable:true}),{touches,changedTouches}));
  const start = {clientX:150,clientY:140};
  function swipe(x,y=140,cancel=false) {
    send('start',[start]);
    if (cancel) send('cancel');
    send('end',[],[{clientX:x,clientY:y}]);
  }
  swipe(50);
  assert.equal(page,3);
  swipe(250);
  assert.equal(page,2);
  swipe(100);
  swipe(40,250);
  swipe(20,140,true);
  send('start',[start,start]);
  send('end',[],[{clientX:30,clientY:140}]);
  assert.equal(page,2);
  w.visualViewport = {scale:2};
  swipe(50);
  w.visualViewport.scale = 1;
  Object.defineProperty(paper,'scrollWidth',{value:500});
  swipe(50);
  assert.equal(page,2);
  w.close();
});
