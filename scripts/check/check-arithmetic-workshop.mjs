import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(path,"utf8");
function open(name,hash="") {
  const html=read("lessons/mathematics/foundations/"+name+".html");
  assert(html.includes("arithmetic-workshop.js") && html.includes("arithmetic-workshop.css"));
  const {window}=new JSDOM(html,{url:"https://example.org/"+name+".html"+hash,runScripts:"outside-only"});
  if (html.includes("math-bridge.js")) window.eval(read("assets/js/lessons/math-bridge.js"));
  window.eval(read("assets/js/lessons/arithmetic-workshop.js"));
  const root=window.document.getElementById("arithmetic-workshop");
  const get=selector=>root.querySelector(selector);
  const answer=value=>{
    assert(!get("form").hidden);
    get("input").value=String(value);
    get("button[type=submit]").click();
  };
  return {window,root,get,answer};
}
const lab=open("math-foundations-lab","#counting");
for(let i=0;i<6;i++) lab.get('[data-side="1"]').click();
lab.answer(4);
assert.match(lab.get(".aw-msg").textContent,/6 \+ 4 = 10/);
lab.window.location.hash="place-value";
await new Promise(resolve=>lab.window.setTimeout(resolve,10));
for (const mode of ["add","subtract"]) {
  const add=mode==="add";
  lab.get("select").value=mode;
  lab.get("select").dispatchEvent(new lab.window.Event("change"));
  for(let i=0;i<30;i++) {
    lab.get(".aw-new").click();
    const [a,b]=lab.get(".aw-title").textContent.match(/\d+/g).map(Number);
    const result=add?a+b:a-b;
    const blocks=()=>lab.root.querySelectorAll(".aw-tens").length*10+lab.root.querySelectorAll(".aw-ones").length;
    const before=blocks();
    const tools=lab.get(".aw-tools").children;
    tools[Number(add)].click();
    assert(lab.get("form").hidden);
    tools[Number(!add)].click();
    assert.equal(blocks(),before);
    lab.answer(result%10);
    lab.answer(Math.floor(result/10));
    assert.equal(blocks(),result);
    lab.answer(result);
    assert(lab.get("form").hidden);
  }
}
lab.window.close();
for (const name of ["division","multiplication"]) {
  const {window,get,answer}=open(name);
  for(let i=0;i<40;i++) {
    if (i) get(".aw-new").click();
    const [a,b]=get(".aw-title").textContent.match(/\d+/g).map(Number);
    const first=get(".aw-prompt").textContent;
    answer(999999);
    assert.equal(get(".aw-prompt").textContent,first);
    if (name==="division") {
      let partial=0, started=false;
      for(const digit of String(a)) {
        partial=partial*10+Number(digit);
        if (!started && partial<b) continue;
        if (started) answer(partial);
        started=true;
        const q=Math.floor(partial/b);
        answer(q);
        answer(q*b);
        partial%=b;
        answer(partial);
      }
      answer(Math.floor(a/b));
      assert(get(".aw-msg").textContent.includes(Math.floor(a/b)+" R"+a%b));
    } else {
      for (const factor of [b%10,b-b%10]) {
        const digit=factor>=10?factor/10:factor;
        answer(a%10*digit);
        answer(Math.floor(a*digit/10));
        answer(a*factor);
      }
      answer(a*b);
      assert(get(".aw-msg").textContent.includes(String(a*b)));
    }
    assert(get("form").hidden);
  }
  window.close();
}
console.log("Arithmetic workshop passed: bonds, 60 regrouping problems and 80 written calculations.");

const values = text => text.match(/-?\d+(?:\.\d+)?/g).map(Number);
const evaluate = (a,op,b) => ({"+":a+b,"−":a-b,"×":a*b,"÷":a/b})[op];
for (const [name,path,mode] of [
  ["fractions-decimals-percents","?workshop=1&activity=dadd","dadd"],
  ["proportional-reasoning","?workshop=1","ratio"],
  ["math-foundations-lab","#fractions","fadd"],
  ["math-foundations-lab","#integers","integers"],
  ["math-foundations-lab","#equations","equation"]
]) {
  const {window,get,answer,root} = open(name,path);
  assert(!root.hidden);
  assert.equal(get("select").value,mode);
  const {names,build}=window.MathBridge;
  if (mode==="fadd") {
    for (const id of Object.keys(names)) {
      for(let i=0;i<100;i++) {
        const task=build(id,false,(min,max)=>min+Math.floor(Math.random()*(max-min+1)));
        const [a,b,c,d]=id==="ratio"?[]:values(task.title.replaceAll("−","-").replace(" - "," + "));
        const op=task.title.split(" ")[1];
        const [num,den=1]=values(String(task.answer));
        if(id.startsWith("f")) assert(Math.abs(num/den-evaluate(a/b,op,c/d))<1e-10);
        else if(id.startsWith("d")) assert(Math.abs(num-evaluate(a,op,b))<1e-10);
        else if(id==="percent") assert(Math.abs(num-a*(1+(task.title.includes("discount")?-1:1)*b/100))<1e-10);
        else if(id==="ratio") {
          const [blue,newBlue,white]=values(task.visual.replace(/<[^>]*>/g," "));
          assert.equal(num*blue,newBlue*white);
        } else if(id==="integers") assert.equal(num,evaluate(a,op,b));
        else {
          assert.equal(a*num+b,c);
          if (id==="inequality") {
            const testX=num+1;
            const holds=task.title.includes("<") ? a*testX+b<c : a*testX+b>c;
            assert.equal(task.answer.includes(">"),holds);
          }
        }
      }
      get("select").value=id;
      const original=window.MathBridge.build;
      let current;
      window.MathBridge.build=(...args)=>current=original(...args);
      get("select").dispatchEvent(new window.Event("change"));
      for (const step of current.steps) {
        answer("wrong");
        assert.match(get(".aw-msg").textContent,/Try again/);
        answer(step.answer);
      }
      assert(get("form").hidden,id);
      window.MathBridge.build=original;
    }
  }
  window.close();
}
console.log("Phase 4 passed: 13 activities, 1,300 calculations, form retries and lesson entry points.");
