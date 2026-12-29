import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {assignments,evaluate,assignmentDesk} from '../assets/js/office/writer-assignments.mjs';
import {cleanHtml} from '../assets/js/office/sanitize.mjs';

const drafts = [
  '<ul><li>Paper</li></ul><ol><li>Fold in <b>half</b></li><li>Make wings</li><li>Test flight</li></ol>',
  '<p>Which design goes farther?</p><ol><li>Fold paper</li><li>Launch plane</li><li>Measure distance</li></ol>'+
  '<table><tr><th>Trial</th><th>Wing</th><th>cm</th></tr>'+[1,2,3].map(n=>'<tr><td>'+n+'</td><td>Wide</td><td>12.5</td></tr>').join('')+'</table><p>All three planes with wide wings flew exactly 12.5 centimeters.</p>',
  '<p>Our school needs a reliable space to keep the tools we use in our robotics projects.</p>'+
  '<p>A cabinet costs $45 and would fit in the empty space next to our classroom door.</p>'+
  '<p>We would lose some space for posters but gain an organized place for the class tools.</p>'+
  '<p><a href="https://example.org">Cabinet price</a></p>'
];
for(const [i,task] of assignments.entries()){
  test(task.name+' checks actual document structure after sanitizing',()=>{
    const w=new JSDOM().window;
    const page=w.document.body;
    assert.ok(evaluate(page,task).every(c=>!c.pass));
    page.innerHTML=cleanHtml(task.html,w);
    assert.equal(evaluate(page,task).filter(c=>c.pass).length,1);
    page.innerHTML=cleanHtml('<p class="of-title">My design</p><h1>Goal</h1><h1>Plan</h1>'+drafts[i],w);
    assert.deepEqual(evaluate(page,task).filter(c=>!c.pass),[]);
    page.querySelector(['b','td:last-child','a'][i]).remove();
    assert.ok(evaluate(page,task).some(c=>!c.pass));
    w.close();
  });
}
test('selecting a rubric preserves the page and exports its checks',t=>{
  const w=new JSDOM(readFileSync('lessons/computer-science/office/writer.html','utf8')).window;
  globalThis.document=w.document;
  globalThis.Option=w.Option;
  t.after(()=>{delete globalThis.document;delete globalThis.Option;w.close();});
  const get=id=>document.getElementById('assignment'+id);
  const page=document.querySelector('#page');
  page.textContent='Original draft';
  let report,started;
  const panel=assignmentDesk(page,task=>started=task,value=>report=value);
  get('Dialog').showModal=()=>get('Dialog').open=true;
  get('Dialog').close=()=>get('Dialog').open=false;
  panel.load('lab');
  get('Open').click();
  assert.equal(get('Choice').value,'lab');
  get('Choice').value='proposal';
  get('Choice').onchange();
  get('Save').click();
  assert.match(report,/Maker space proposal/);
  assert.equal(page.textContent,'Original draft');
  assert.equal(started,undefined);
  get('Start').click();
  assert.equal(started.id,'proposal');
});
