import {JSDOM} from "jsdom";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
const script=read("assets/js/math-in-action.js");
const origin="https://example.org/school/";
const html='<main><div id="module-math"><nav class="math-progression-map"></nav></div></main>';
function load(body,path) {
  const {window:w}=new JSDOM(body,{url:origin+path,runScripts:"outside-only"});
  Object.defineProperty(w.document,"currentScript",{value:{src:origin+"assets/js/math-in-action.js"}});
  w.eval(script);
  return w;
}
const w=load(html,"steam-lessons.html");
const get=s=>w.document.querySelector(".math-action "+s);
const select=get("select");
const input=get("input");
const answer=n=>{input.value=String(n);get("button[type=submit]").click();};
const counts=[9,8,10,12,8,8];
let total=0;
w.Math.random=()=>0;
for (const [i,count] of counts.entries()){
  select.selectedIndex=i;
  select.onchange();
  const link=new URL(get("a").href);
  const target=read(link.href.split(origin)[1].split("#")[0]);
  if(link.hash)assert(target.includes('id="'+link.hash.slice(1)+'"'));
  const stories=new Set();
  for(let j=0;j<count;j++){
    const story=get(".ma-story").textContent;
    assert(!stories.has(story),story);
    stories.add(story);
    const [a,b]=story.match(/\d+(?:\.\d+)?/g).map(Number);
    let expected;
    if(i===0){const bpm=Number(story.match(/(\d+) BPM/)[1]);expected=[2*a,60*a/bpm,240*a/bpm];}
    if(i===1){const t=Number(story.match(/([\d.]+) seconds/)[1]);expected=[b*t,a-b*t,a/b];}
    if(i===2)expected=[a/b,a*1000/b,a*2000/b];
    if(i===3)expected=[a-b,100*(a-b)/a,6*b];
    if(i===4){const second=Math.round(a*b),third=Math.round(second*b);expected=[second,third,a+second+third];}
    if(i===5)expected=[a*a,100/(a*a),a*8.32];
    get("form button[type=button]").click();
    assert(get("[role=status]").textContent);
    answer("1/0");
    answer(-1);
    assert.equal(get("ol").children.length,0);
    expected.forEach((n,step)=>{
      answer(step===0&&Number.isInteger(n)?(2*n)+"/2":n);
      assert.equal(get("ol").children.length,step+1,story);
    });
    assert(!get(".ma-test").hidden && get("form").hidden);
    get(".ma-new").click();
    total++;
  }
}
assert.match(get("summary").textContent,/6 \/ 6/);
assert.equal(w.localStorage.length,1);
assert.equal(w.localStorage.getItem("classroomos:math-practice:v1"),null);
w.close();
const lab=load('<main><div class="math-practice"></div></main>',"lessons/mathematics/foundations/math-foundations-lab.html#fractions");
assert.equal(lab.document.querySelector(".math-action select").selectedIndex,0);
lab.location.hash="equations";
lab.dispatchEvent(new lab.Event("hashchange"));
assert.equal(lab.document.querySelector(".math-action select").selectedIndex,2);
lab.location.hash="place-value";
lab.dispatchEvent(new lab.Event("hashchange"));
assert.equal(lab.document.querySelector(".math-action"),null);
lab.close();
console.log("Math in Action passed: "+total+" scenarios, six lab destinations and station switching.");
