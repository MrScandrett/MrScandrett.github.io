import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';

test('rhythm course budgets, packets and matching keys', async () => {
  const dom = new JSDOM(readFileSync('lessons/music/theory/rhythm-values.html','utf8'),
    {runScripts:'outside-only',url:'http://localhost',pretendToBeVisual:true});
  const w = dom.window;
  try {
    for (const file of ['music-paper','rhythm-notation','lessons/rhythm-values-model','lessons/qr','lessons/rhythm-ink','lessons/rhythm-fun','lessons/rhythm-home','lessons/rhythm-course',
      'lessons/rhythm-coloring','lessons/rhythm-worksheets','rhythm-values']) {
      runInContext(readFileSync('assets/js/'+file+'.js','utf8'),dom.getInternalVMContext());
    }
    for(let level=1;level<=10;level++) {
      for(let j=0;j<500;j++) {
        for(const bar of w.rhythmCourse.create(level).bars) {
          const used=bar.notes.reduce((a,n)=>a+n.span,bar.missing);
          assert.ok(Math.abs(used-(bar.meter==='6/8'?3:Number(bar.meter[0])))<.001,'Level '+level);
        }
      }
    }
    const el=id=>w.document.getElementById(id);
    const book=el('ws-settings').elements.book;
    const html=()=>el('ws-preview').srcdoc;
    el('tab-sheets').click();
    for(const option of Array.from(book.options).slice(1).filter(o=>!o.hidden)){
      book.value=option.value;
      book.dispatchEvent(new w.Event('change',{bubbles:true}));
      el('ws-vary').click();
      const before=html();
      el('ws-key').click();
      const game=book.value.startsWith('game-');
      const pages=book.value==='course-all'?10:book.value==='all'?8:book.value==='game-all'?4:1;
      assert.equal(html().match(/<section>/g).length,pages*2);
      // Decoration is <svg class="art">, so what is left is the exercises themselves.
      if(!game) assert.equal(html().match(/<svg(?! class="art")/g)?.length,pages*2*(book.value.startsWith('course-')?8:16));
      assert.doesNotMatch(html(),/undefined|NaN/);
      assert.notEqual(before,html());
      el('ws-key').click();
      assert.equal(before,html());
    }
    for(let i=0;i<200;i++){
      const {open,path,notes,decoys,W,H}=w.rhythmFun.game(0).data;
      assert.equal(path[0],0);
      assert.equal(path.at(-1),W*H-1);
      path.slice(1).forEach((c,j)=>assert.ok(open[path[j]].includes(c),'the maze trail walks through a wall'));
      assert.ok(notes.every(n=>path.includes(n.cell)) && decoys.every(n=>!path.includes(n.cell)));
      assert.equal(new Set(notes.map(n=>n.cell)).size,5);
      assert.equal([...w.rhythmFun.game(1).data].sort().join(''),'0123456');
    }
    // Path data is written as short relative steps; every drawing must still close on its canvas.
    for(const draw of [...Object.values(w.rhythmInk.fruits),...Object.values(w.rhythmInk.voices)]){
      for(const [,d] of draw().matchAll(/ d="(M[^"]+)"/g)){
        let x=0,y=0;
        for(const [,op,dx,dy] of d.matchAll(/([Ml])(-?[\d.]+) ?(-?[\d.]+)/g)){
          if(op==='M'&&!d.startsWith('M-900')){x+=Number(dx);y+=Number(dy);}
          else if(op==='l'){x+=Number(dx);y+=Number(dy);}
          if(d.startsWith('M-900'))break;
          if(/Z/.test(d.slice(0,-1)))break;
          assert.ok(Math.abs(x)<130&&Math.abs(y)<130,'a stroke runs off its drawing');
        }
      }
    }
    for(const tool of ['fruit','pyramid','meter','dots','grooves','echo']){
      el('tab-'+tool).click();
      el('ws-studio').click();
      assert.equal(book.value,'studio',tool);
      assert.match(html(),/class="studio"/);
      assert.doesNotMatch(html(),/undefined|NaN/);
      el('ws-key').click();
      assert.match(html(),/TEACHER KEY/);
    }
    el('ws-key').click();
    el('ws-current').click();
    assert.match(html(),/<article>/);
    book.value='course-all';
    book.dispatchEvent(new w.Event('change',{bubbles:true}));
    el('ws-home').click();
    const links=Array.from(html().matchAll(/href="([^"]+)"/g),m=>new URL(m[1]));
    assert.equal(links.length,20);
    for(const url of links){
      const exercise=w.rhythmHome.decode(url.hash);
      assert.equal(exercise.bpm,60);
      assert.equal(exercise.bars.length,4);
      assert.equal(w.rhythmHome.link(exercise.bars,60),url.href);
    }
    el('ws-key').click();
    for(const url of links) assert.ok(html().includes(url.href));
    const change=control=>control.dispatchEvent(new w.Event('change',{bubbles:true}));
    const paper=el('ws-paper').querySelector('select');
    paper.value='A4';
    change(paper);
    el('ws-size').value='Large';
    change(el('ws-size'));
    assert.match(html(),/size:A4 portrait/);
    assert.equal(html().match(/<section>/g).length,40);
    assert.equal(html().match(/<article>/g).length,80);
    el('ws-name').value='Large course';
    el('ws-save').click();
    el('ws-size').value='Standard';
    change(el('ws-size'));
    change(el('ws-saved'));
    assert.equal(el('ws-size').value,'Large');
    assert.equal(html().match(/<section>/g).length,40);
    el('ws-toggle').click();
    assert.ok(el('ws-settings').hidden);
    el('ws-toggle').click();
    const custom=[{meter:'4/4',notes:[{value:4,dot:true},{value:8,rest:true},{value:4,tieToNext:true},{value:4}]},
      {meter:'6/8',notes:[{value:4,dot:true},{value:4,dot:true}]}];
    w.location.hash=new URL(w.rhythmHome.link(custom,72)).hash;
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
    const calls=[];
    w.rhythmHome.open({begin:async bpm=>({ctx:{},token:bpm}),stop(){},scheduleClick(){},
      scheduleNote(ctx,at,duration){calls.push([at,duration]);},animate(ctx,token,end){assert.equal(token,72);assert.equal(end,10);}});
    await el('rhythm-home').querySelectorAll('button')[1].onclick();
    assert.deepEqual(calls,[[4,1.5],[6,2],[8,1],[9,1]]);
  } finally { dom.window.close(); }
});
