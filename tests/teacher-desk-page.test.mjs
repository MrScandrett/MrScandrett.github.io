import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const lessons=[
 {id:"garden",title:"My First Computer",primaryModule:"Computer Science",grades:["K-2"],keywords:["mouse","drag"],url:"lessons/garden.html"},
 {id:"cells",title:"Cells",primaryModule:"Life Science",grades:["6-8"],keywords:["smart membrane"],url:"lessons/cells.html"},
 {id:"mouse-genes",title:"Mouse Genes",primaryModule:"Life Science",grades:["9-12"],keywords:[],url:"lessons/genes.html"}];
const link=(slug,ids)=>({slug,title:slug,lessons:JSON.stringify(ids),published:1,starts_at:null,expires_at:null,revision:1});

async function open(t,answer={}){
 const w=new JSDOM(readFileSync("workers/teacher/index.html","utf8"),{url:"https://teacher.mrscandrett.fun",runScripts:"outside-only"}).window;
 t.after(()=>w.close());
 const page={w,answer,asked:[],agree:true,$:id=>w.document.getElementById(id)};
 page.rows=[link("good",["garden","cells"]),link("mixed",["garden","retired"]),link("gone",["retired"])];
 w.confirm=text=>{page.asked.push(text);return page.agree};
 w.fetch=async(path,options)=>{
  if(options.method==="POST"&&page.answer.post)return page.answer.post();
  return Response.json(path==="/lessons"?lessons:path==="/links"&&options.method!=="POST"?page.rows:{ok:true});
 };
 w.eval(readFileSync("workers/teacher/app.txt","utf8"));
 page.settle=()=>new Promise(r=>setTimeout(r,20));
 page.type=(id,value)=>{page.$(id).value=value;page.$(id).dispatchEvent(new w.Event("input",{bubbles:true}))};
 page.pick=i=>page.$("list").querySelectorAll("button")[i].click();
 page.found=()=>[...page.$("results").querySelectorAll("button")].map(b=>b.firstChild.textContent.slice(2));
 await page.settle();
 return page;
}

test("search covers keywords, subjects and grades, with title matches first",async t=>{
 const {$,type,found,w}=await open(t);
 type("search","mouse");
 assert.deepEqual(found(),["Mouse Genes","My First Computer"]);
 type("search","k-2");
 assert.deepEqual(found(),["My First Computer"]);
 type("search","life membrane");
 assert.deepEqual(found(),["Cells"]);
 type("search","art");
 assert.deepEqual(found(),[]);
 type("search","");
 $("grade").value="9-12";$("grade").dispatchEvent(new w.Event("change"));
 assert.deepEqual(found(),["Mouse Genes"]);
 assert.equal($("results").querySelector("a").href,"https://mrscandrett.fun/lessons/genes.html");
 assert.equal($("found").textContent,"1 lesson");
});

test("links with retired lessons are marked, and an empty one can't be shared",async t=>{
 const {$,pick}=await open(t);
 const labels=[...$("list").children].map(b=>b.textContent);
 assert.doesNotMatch(labels[0],/⚠/);
 assert.match(labels[1],/1 lesson is no longer available/);
 assert.match(labels[2],/No lessons left/);
 pick(1);
 assert.match($("status").textContent,/students skip them/);
 assert.equal($("share").disabled,false);
 pick(2);
 assert.equal($("share").disabled,true);
});

test("switching links asks before clearing assignment text; saving keeps it",async t=>{
 const page=await open(t);
 const {$,type,pick,asked}=page;
 type("task","Build a bridge");
 page.agree=false;pick(1);
 assert.match(asked[0],/assignment text/);
 assert.equal($("heading").textContent,"Edit class link");
 assert.equal($("slug").value,"good");
 assert.equal($("task").value,"Build a bridge");
 $("editor").onsubmit(new page.w.Event("submit",{cancelable:true}));
 await page.settle();
 assert.equal($("status").textContent,"Saved.");
 assert.equal($("task").value,"Build a bridge");
 page.agree=true;pick(1);
 assert.equal($("task").value,"");
});

test("an ended sign-in keeps the edit and can be retried",async t=>{
 const page=await open(t,{post:()=>({type:"opaqueredirect",ok:false,status:0})});
 const {$,type}=page;
 const submit=async()=>{$("editor").onsubmit(new page.w.Event("submit",{cancelable:true}));await page.settle()};
 type("title","Renamed");
 await submit();
 assert.equal($("signin").hidden,false);
 assert.equal($("title").value,"Renamed");
 page.answer.post=()=>{throw new TypeError("Failed to fetch")};
 await submit();
 assert.match($("status").textContent,/Could not reach the desk/);
 page.answer.post=()=>Response.json({error:"That link exists or changed."},{status:409});
 await submit();
 assert.equal($("signin").hidden,true);
 assert.match($("status").textContent,/exists or changed/);
 page.answer.post=null;
 await submit();
 assert.equal($("status").textContent,"Saved.");
});

test("opening another hand-in asks before discarding feedback",async t=>{
 const page=await open(t);
 const {$,type,asked}=page;
 const hand=async answer=>{
  const r={kind:"class-response-v1",id:crypto.randomUUID(),attempt:crypto.randomUUID(),title:"Lab",code:"fox",answer,zip:""};
  Object.defineProperty($("handin"),"files",{configurable:true,value:[{size:10,text:async()=>JSON.stringify(r)}]});
  await $("handin").onchange();
 };
 await hand("first");
 type("comments","Great start");
 page.agree=false;await hand("second");
 assert.equal(asked.length,1);
 assert.match($("submissionText").textContent,/first/);
 assert.equal($("comments").value,"Great start");
 page.agree=true;await hand("second");
 assert.match($("submissionText").textContent,/second/);
 assert.equal($("comments").value,"");
});
