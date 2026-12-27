import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = readFileSync('assets/js/creation-app.js', 'utf8');
for (const [path, selector] of [
  ['forge.html','#forge-save'],
  ['workbench.html','#wb-save'],
  ['lessons/web-design/web-studio.html','[data-ws-save-file]'],
  ['lessons/2d-design/comics-and-manga.html','#cs-save'],
  ['lessons/2d-design/vector-drawing-studio.html','[data-command="save"]'],
  ['music-lab.html','.daw-menu [data-act="save"]'],
  ['lessons/2d-design/photo-editing-workshop.html',null]
]) test('File routes to the native editor in ' + path, t => {
  const {window:w} = new JSDOM(readFileSync(path,'utf8'), {url:'https://example.org/course/'+path, runScripts:'outside-only'});
  t.after(()=>w.close());
  const d=w.document;
  Object.defineProperty(d,'currentScript',{value:d.querySelector('script[src$="creation-app.js"]')});
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  w.ResizeObserver=class { observe(){} };
  w.requestAnimationFrame=()=>1;
  w.scrollTo=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){ this.open=true; };
  w.HTMLDialogElement.prototype.close=function(){ this.open=false; };
  const app=d.querySelector('[data-creation-app]');
  if (path==='music-lab.html') app.querySelector('#trackStudio').innerHTML='<div class="daw-menu"><button data-act="save"></button></div>';
  let clicks=0;
  if (selector) app.querySelector(selector).addEventListener('click',()=>clicks++);
  else app.addEventListener('creation:files',e=>e.detail.add('Save · Workshop Drive',()=>clicks++));
  w.eval(source);
  app.querySelector('.creation-app-fullscreen').click();
  app.querySelector('.creation-files-link').click();
  const dialog=app.querySelector('dialog.creation-files');
  assert.equal(dialog.querySelector('a').pathname,'/course/my-work.html');
  dialog.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.ok(app.classList.contains('creation-app-expanded'));
  [...dialog.querySelectorAll('button')].find(b=>b.textContent.startsWith('Save')).click();
  assert.equal(clicks,1);
  assert.equal(dialog.open,false);
});
