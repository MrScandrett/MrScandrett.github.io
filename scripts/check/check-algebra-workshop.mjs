import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";
const read=file=>readFileSync(file,"utf8");
let seed=242;
const random=(min,max)=>min+((seed=seed*16807%2147483647)%(max-min+1));
const numeric=s=>Number(s.replaceAll("−","-").replaceAll(" ",""));
function evaluate(poly,x) {
  return poly.replaceAll(" ","").match(/[+−]?\d*x²|[+−]?\d*x|[+−]?\d+/g).reduce((sum,t)=>{
    if(!t.includes("x")) return sum+numeric(t);
    const k=t.split("x")[0];
    return sum+(k==="−"?-1:k==="+"||!k?1:numeric(k))*x**(t.endsWith("²")?2:1);
  },0);
}
const factors=(expr,x)=>[...expr.matchAll(/\(([^)]+)\)/g)].reduce((v,m)=>v*evaluate(m[1],x),1) + 0;
const types=new Set();
let count=0, halves=0;
for(const [page,modes] of Object.entries({
  "linear-equations-slope":["balance","distribute"],
  "algebra-tiles-factoring":["sum","difference","product","factor"],
  "completing-the-square":["roots","discriminant","transform"]
})){
  for(const mode of modes){
    const html=read("lessons/mathematics/algebra/"+page+".html");
    const {window}=new JSDOM(html,{url:"https://example.org/?activity="+mode,runScripts:"outside-only"});
    for(const file of ["algebra-workshop","arithmetic-workshop"]){
      assert(html.includes("/"+file+".js"));
      window.eval(read("assets/js/lessons/"+file+".js"));
    }
    const build=window.AlgebraWorkshop.build;
    const get=s=>window.document.querySelector("#arithmetic-workshop "+s);
    assert.equal(get("select").value,mode);
    const first=build(mode,true,random);
    for(const step of first.steps){
      get("input").value="1/0";
      get("button[type=submit]").click();
      assert.match(get(".aw-msg").textContent,/Try again/);
      get("input").value=(step.answer*2)+"/2";
      get("button[type=submit]").click();
    }
    assert(get("form").hidden);
    get(".aw-new").click();
    assert(!get("form").hidden);
    for(let i=0;i<200;i++){
      const {title,steps,answer}=build(mode,false,random);
      const values=steps.map(s=>s.answer);
      assert(values.every(Number.isFinite));
      const [left,right]=title.split(" = ");
      if(mode==="balance"||mode==="distribute"){
        const x=values.at(-2);
        const lhs=mode==="balance"?evaluate(left,x):Number(left.split("(")[0])*factors(left,x);
        assert.equal(lhs,evaluate(right,x));
        assert.equal(lhs,values.at(-1));
      }else if(mode==="roots"||mode==="discriminant"){
        const c=evaluate(left,0),b=(evaluate(left,1)-evaluate(left,-1))/2,a=evaluate(left,1)-b-c;
        const delta=b*b-4*a*c;
        assert.equal(values[0],delta);
        assert.equal(values[1],Math.sign(delta)+1);
        types.add(values[1]);
        if(mode==="roots") for(const x of values.slice(-2)){
          assert.equal(evaluate(left,x),0);
          if(!Number.isInteger(x)) halves++;
        }
      }else if(mode==="transform"){
        const [,a,h,k]=title.match(/^y = (−?\d*)\(x ([+−] \d+)\)² ([+−] \d+)$/);
        assert.deepEqual([...values],[-numeric(h),numeric(k),numeric(k)+(a==="−"?-1:a?numeric(a):1)]);
      }else for(const x of [-3,0,2]){
        if(mode==="product") assert.equal(factors(title,x),evaluate(answer,x));
        else if(mode==="factor") assert.equal(evaluate(title,x),factors(answer,x));
        else {
          const [,p,q]=title.match(/^\((.+)\) . \((.+)\)$/);
          assert.equal(evaluate(p,x)+(mode==="sum"?1:-1)*evaluate(q,x),evaluate(answer,x));
        }
      }
      count++;
    }
    window.close();
  }
}
assert.equal(types.size,3);
assert(halves>0);
console.log("Algebra passed: nine activities, retries, fractions and "+count+" generated problems.");
