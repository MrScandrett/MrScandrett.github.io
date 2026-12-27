import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {dashboard,origin} from "../workers/teacher/dashboard.mjs";
import {lookup} from "../workers/site/class-links.mjs";
import QR from "../assets/js/lessons/qr.js";
const db=new DatabaseSync(":memory:");
for (const name of ["0001_class_links","0002_schedule"]) db.exec(readFileSync("workers/site/migrations/"+name+".sql","utf8"));
const env={ACCESS_ISSUER:"https://demo.cloudflareaccess.com",ACCESS_AUD:"desk",OWNER_EMAIL:"owner@example.org",
  CLASS_LINKS:{prepare(sql){const stmt=db.prepare(sql);return {all:()=>({results:stmt.all()}),bind:(...args)=>({run:()=>({meta:stmt.run(...args)})})}}}};
const keys=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
const jwk=await crypto.subtle.exportKey("jwk",keys.publicKey);
const now=Math.floor(Date.now()/1000);
const encode=data=>Buffer.from(JSON.stringify(data)).toString("base64url");
async function token(extra={}){
 const body=encode({alg:"RS256",kid:"test"})+"."+encode({type:"app",sub:"owner",iat:now,exp:now+120,iss:env.ACCESS_ISSUER,aud:["desk"],email:env.OWNER_EMAIL,...extra});
 return body+"."+Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",keys.privateKey,Buffer.from(body))).toString("base64url");
}
const owner=await token();
const resources={html:"private",js:"private",lessons:[{id:"robot-motors"}],qr:url=>QR.toSvg(QR.encode(url,"M"))};
// Workers' fetch throws on redirect:"error", which Node accepts. That once locked the owner out.
async function keyServer(url,{redirect="follow"}={}){
 if(!["follow","manual"].includes(redirect))throw new TypeError("Invalid redirect value");
 return Response.json({keys:[{...jwk,kid:"test"}]});
}
function ask(path,jwt=owner,data,source=origin,bindings=env){
 const headers={"Cf-Access-Jwt-Assertion":jwt,"Origin":source,"X-Teacher":"1","Content-Type":"application/json"};
 const body=JSON.stringify(data);
 if(body)headers["Content-Length"]=String(Buffer.byteLength(body));
 return dashboard(new Request(origin+path,{headers,body,method:body?"POST":"GET"}),bindings,resources,keyServer);
}
test("all resources fail closed, including direct write requests",async()=>{
 for(const path of ["/","/app.js","/links","/lessons","/qr/test"])assert.equal((await ask(path,"")).status,403);
 for(const extra of [{email:"student@example.org"},{aud:["different"]},{iss:"https://other.cloudflareaccess.com"},{exp:now-1},{nbf:now+120},{type:"org"}])
   assert.equal((await ask("/links",await token(extra),{})).status,403);
 assert.equal((await ask("/",owner.slice(0,-8)+"abcdefgh")).status,403);
 assert.equal((await ask("/",owner,undefined,origin,{})).status,403);
 assert.equal((await ask("/links",owner,{},"https://mrscandrett.fun")).status,403);
 assert.equal(await (await ask("/")).text(),"private");
 assert.match(await (await ask("/qr/robots")).text(),/^<svg/);
});
test("create, schedule, conflict detection, close and delete",async()=>{
 const data={action:"save",title:"Motion",slug:"motion",lessons:["robot-motors"],revision:0,published:true,starts_at:now+60,expires_at:now+120};
 const save=async changes=>(await ask("/links",owner,{...data,...changes})).status;
 assert.equal(await save({lessons:["hidden"]}),400);
 assert.equal(await save({}),200);
 assert.equal(await save({}),409);
 assert.equal((await (await ask("/links")).json()).length,1);
 assert.equal(db.prepare(lookup).get("motion",now),undefined);
 assert.equal(db.prepare(lookup).get("motion",now+60).title,"Motion");
 assert.equal(db.prepare(lookup).get("motion",now+120),undefined);
 assert.equal(await save({revision:1,published:false}),200);
 assert.equal(db.prepare(lookup).get("motion",now+60),undefined);
 assert.equal(await save({revision:1,action:"delete"}),409);
 assert.equal(await save({revision:2,action:"delete"}),200);
});

test("diagnostics are opt-in, redact credentials and keep the same public error", async t => {
  const log = t.mock.method(console, "warn", () => {});
  const wrong = await token({email:"other@example.org"});
  const rejected = await ask("/", wrong);
  assert.equal(log.mock.callCount(), 0);
  const debug = {...env, AUTH_DIAGNOSTICS:"on"};
  for (const [jwt, stage] of [["","assertion"],[wrong,"identity"],[await token({aud:["other"]}),"audience"],[await token({exp:now-1}),"time"],[owner.slice(0,-8)+"abcdefgh","signature"]]) {
    const response = await ask("/",jwt,undefined,origin,debug);
    assert.equal(response.status,403);
    assert.deepEqual(await response.json(),{error:"Access denied"});
    assert.deepEqual(log.mock.calls.at(-1).arguments,["Teacher authentication denied",stage]);
  }
  assert.equal(rejected.status,403);
});
