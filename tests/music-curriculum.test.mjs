import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { goals, skills, pathway, recommend, contextGoal } from '../assets/js/music-curriculum.mjs';

test('all skills have a route, ordered prerequisites and a reachable activity',()=>{
  const covered = new Set();
  for (const goal of Object.keys(goals)) {
    const ratings = {};
    for (const id of pathway(goal)) {
      covered.add(id);
      const skill = skills[id];
      assert.ok(existsSync(skill.page.split('#')[0]),skill.page);
      assert.ok(skill.requires.every(key=>ratings[key]==='independent'));
      assert.equal(recommend(goal,ratings),id);
      ratings[id] = 'help';
      assert.equal(recommend(goal,ratings),id);
      ratings[id] = 'independent';
      assert.ok(skill.task && skill.check && skill.area);
    }
    assert.equal(recommend(goal,ratings),undefined);
  }
  assert.equal(covered.size,Object.keys(skills).length);
});

test('pages suggest relevant goals while preserving a compatible path',()=>{
  assert.equal(contextGoal('/lessons/music/pioneers/bach.html','','bad'),'form');
  assert.equal(contextGoal('/lessons/music/theory/fake-book.html','','drums-piece'),'drums-piece');
  assert.equal(contextGoal('/practice-room.html','#start=sax','drums-piece'),'sax-piece');
  assert.equal(contextGoal('/lessons/music/instruments/violin-fingerboard.html','','song'),'violin-piece');
  assert.equal(contextGoal('/steam-lessons.html','','constructor'),'piano-piece');
});

test('skill map shares pulse, isolates technique, recalls progress and opens the right drill',async()=>{
  const html = readFileSync('steam-lessons.html','utf8');
  const { window } = new JSDOM(html.slice(html.indexOf('<div id="music-room">'),html.indexOf('<div class="module-tile-grid">',html.indexOf('<div id="music-room">'))),
    {url:'https://example.org'+new URL('../steam-lessons.html',import.meta.url).pathname});
  for (const key of ['window','document','localStorage','location','Option','Event']) globalThis[key]=window[key];
  window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  window.HTMLDialogElement.prototype.close=function(){this.open=false;};
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  await import('../assets/js/music-progress.mjs');
  const button = document.querySelector('[data-music-progress]');
  button.click();
  const get = id=>document.querySelector('[data-music-map]').shadowRoot.getElementById(id);
  const set = (id,value)=>{get(id).value=value;get(id).dispatchEvent(new Event('change'));};
  assert.equal(get('step').value,'pulse');
  set('rating','independent');
  get('next').click();
  assert.equal(get('step').value,'piano');
  set('rating','independent');
  set('goal','guitar-piece');
  assert.equal(get('step').value,'guitar');
  get('close').click();
  button.click();
  assert.equal(get('goal').value,'guitar-piece');
  assert.match(get('count').textContent,/^1 of/);
  set('step','echo');
  get('lesson').dispatchEvent(new window.MouseEvent('click',{cancelable:true}));
  assert.equal(document.querySelector('#mr-mode').value,'rhythm');
  const review=document.querySelector('#mr-review');
  review.hidden=false;
  for(const option of document.querySelector('#mr-mode').options) {
    review.dataset.reviewDrill=option.value;
    review.click();
    assert.equal(get('step').value,({rhythm:'echo',chord:'quality'})[option.value] || option.value);
    get('close').click();
  }
  window.history.replaceState({},'', '/lessons/music/instruments/piano.html');
  button.click();
  set('step','echo');
  const url = new URL(get('lesson').href);
  assert.equal(url.searchParams.get('musicSkill'),'echo');
  assert.equal(url.hash,'#module-music');
  window.history.replaceState({},'',url.pathname+url.search+url.hash);
  document.querySelector('#mr-mode').value='direction';
  await import('../assets/js/music-progress.mjs?arrival');
  window.dispatchEvent(new Event('load'));
  assert.equal(document.querySelector('#mr-mode').value,'rhythm');
  window.close();
});
