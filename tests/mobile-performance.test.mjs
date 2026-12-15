import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

for (const first of ['lesson-layout','nav-mobile']) {
  test(first + ' batches slider changes without layout reads while dragging', async () => {
    const {window:w} = new JSDOM(readFileSync('lessons/humanities/roads-to-rome.html','utf8'), {
      url:'https://example.org/lessons/humanities/roads-to-rome.html',runScripts:'outside-only',pretendToBeVisual:true
    });
    try {
      w.matchMedia = () => ({matches:false,addEventListener(){}});
      const d=w.document;
      const slider=d.createElement('input');
      slider.type='range';
      d.body.append(slider);
      const computed=w.getComputedStyle.bind(w);
      let reads=0;
      w.getComputedStyle=(node,...args)=>{
        if (node===slider) reads++;
        return computed(node,...args);
      };
      for(const file of [first,first==='nav-mobile'?'lesson-layout':'nav-mobile'])
        w.eval(readFileSync('assets/js/'+file+'.js','utf8'));
      assert.equal(reads,1);
      slider.min='0';
      slider.max='200';
      slider.setAttribute('value','50');
      await Promise.resolve();
      assert.equal(reads,2);
      assert.equal(slider.style.getPropertyValue('--cos-range-progress'),'25.000%');
      for(let i=0;i<=100;i++) {
        slider.value=String(i);
        slider.dispatchEvent(new w.Event('input'));
      }
      assert.equal(reads,2);
      assert.equal(slider.style.getPropertyValue('--cos-range-progress'),'50.000%');
      const box=d.createElement('div');
      box.innerHTML='<table></table>';
      d.querySelector('main').append(box);
      const table=box.firstChild;
      let width=300;
      Object.defineProperty(box,'clientWidth',{get:()=>width});
      Object.defineProperty(table,'offsetWidth',{value:500});
      w.dispatchEvent(new w.Event('load'));
      assert.ok(table.classList.contains('cos-table-scroll'));
      width=600;
      w.dispatchEvent(new w.Event('resize'));
      await new Promise(resolve=>setTimeout(resolve,300));
      assert.ok(!table.classList.contains('cos-table-scroll'));
    } finally {w.close();}
  });
}
