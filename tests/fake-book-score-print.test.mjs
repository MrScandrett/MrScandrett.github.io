import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {scoreBands,scorePages} from '../src/fake-book/score-print.mjs';

const paper={width:694,first:815,next:885,footer:40};

// systems: [top, bottom] of each one, drawn as a staff and a lyric below it.
function score(systems,width=1100) {
  const height=systems.at(-1)[1]+20;
  const parts=systems.map(([top,bottom],i)=>`<g class="staffline" data-system="${i}" data-box="${top},${bottom-20}"></g><g class="lyric" data-system="${i}" data-box="${bottom-20},${bottom}"></g>`);
  const svg=new JSDOM(`<svg width="${width}" height="${height}">${parts.join('')}</svg>`).window.document.querySelector('svg');
  Object.defineProperty(svg,'viewBox',{value:{baseVal:{width,height}}});
  for(const node of svg.children) node.getBBox=()=>{
    const [y,end]=node.dataset.box.split(',').map(Number);
    return {x:10,y,width:width-20,height:end-y};
  };
  return svg;
}
const box=page=>page.getAttribute('viewBox').split(' ').map(Number);

test('a long score is dealt out over pages at full width, every system whole and used once',()=>{
  const systems=Array.from({length:15},(_,i)=>[i*290+5,i*290+280]);
  const pages=scorePages(score(systems),paper), seen=[];
  assert.ok(pages.length>=4);
  pages.forEach((page,i)=>{
    const [x,y,w,h]=box(page), ids=[...new Set([...page.children].map(n=>+n.dataset.system))];
    assert.equal(x,0); assert.equal(w,1100);
    for(const id of ids) assert.ok(systems[id][0]>=y && systems[id][1]<=y+h,`system ${id} is inside page ${i+1}`);
    assert.equal(page.children.length,ids.length*2,'a system keeps all of its parts');
    assert.ok(h*694/1100<=(i?paper.next:paper.first)+.1,'the page is not shrunk to fit its height');
    seen.push(...ids);
  });
  assert.deepEqual(seen,systems.map((_,i)=>i));
});

test('systems that nearly touch or overlap are never clipped',()=>{
  const systems=Array.from({length:12},(_,i)=>[i*290,i*290+298]);
  for(const page of scorePages(score(systems),paper)) {
    const [,y,,h]=box(page);
    for(const node of page.children) assert.ok(systems[node.dataset.system][0]>=y && systems[node.dataset.system][1]<=y+h);
  }
});

test('a short score is one page, and a drawing with no systems marked stays whole',()=>{
  assert.equal(scorePages(score([[0,250],[290,540]]),paper).length,1);
  const plain=score([[0,250],[290,3000]]);
  for(const node of plain.children) delete node.dataset.system;
  assert.deepEqual(scoreBands(plain),[]);
  const [page,...rest]=scorePages(plain,paper);
  assert.equal(rest.length,0); assert.equal(page.children.length,4);
});
