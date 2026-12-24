// Run the actual game clock without rendering or requiring browser permissions.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'

const dir=new URL('../../student-projects/Mr.%20Scandrett/rainward/',import.meta.url)
const read=name=>readFileSync(new URL(name,dir),'utf8')
const {window}=new JSDOM(read('index.html'))
window.HTMLCanvasElement.prototype.getContext=()=>({scale(){}})
// The reserve model is a separate classic script in the page; load it the same way.
for(const file of ['reserve-core.js','reserve-ops.js','reserve-contracts.js','reserve-tourism.js','reserve-build.js','reserve-politics.js','reserve-crises.js','reserve-science.js','reserve-lineage.js','reserve-campaign.js'])new Function('window',read(file))(window)
assert(window.RainwardCore?.Ops&&window.RainwardCore.Contracts&&window.RainwardCore.Tourism&&window.RainwardCore.Crises&&window.RainwardCore.Lineage&&window.RainwardCore.Campaign,'reserve modules did not register')
const simulate=new Function('location','window','document','matchMedia','requestAnimationFrame','assert',read('script.js')+`
function paint(){}
const drank=new Set(),states=new Set()
let checks=0,mixedWarning=false
const effects=new Set()
let inspected=0
const reunited=new Set(),apart=new Set(),seasonal=[]
assert.equal(herds.length,8)
assert.equal(W*H/(units*units),5700)
assert.equal(new Set(census().map(a=>a.k)).size,13)
const visitorModes=new Set()
for(const h of herds){
  assert.equal(h.young.mother,h.mother)
  assert.equal(h.mother.offspring,h.young)
  assert(!h.mother.young&&!h.mother.male)
}
function verify(){
  assert(traces.steps.length<=trackLimit&&traces.rings.length<=ringLimit)
  while(inspected<traces.stepIndex){
    const last=traces.steps[inspected++%trackLimit]
    assert(Number.isFinite(last.x+last.y+last.time))
    assert.equal(last.duration,last.damp?8:4)
    effects.add(last.split?'cloven':'single')
    if(last.dust)effects.add('dust')
    if(last.damp)effects.add('mud')
  }
  if(traces.rings.length)effects.add('water')
  for(const v of visitors){
    assert(Number.isFinite(v.x+v.y+v.heading))
    if(v.k<9)assert(clearAt(v,v.x,v.y))
    visitorModes.add(v.mode)
  }
  for(const a of animals){
    assert(Number.isFinite(a.x+a.y+a.heat+a.thirst+a.energy))
    assert(clearAt(a,a.x,a.y),'Blocked footprint for animal '+a.id+' on day '+days)
    for(const b of barriers)assert(distance(a,b)+1e-9>=a.r+b.r, "Overlap on day "+days+" for animal "+a.id)
    for(const b of animals)if(b.id>a.id)assert(distance(a,b)+1e-9>=a.r+b.r, "Overlap on day "+days+" for animal "+a.id)
    if(a.mode==='Drinking')drank.add(a.id)
    if(a.alert&&a.signal.k!==a.k)mixedWarning=true
    if(a.young){
      const gap=distance(a,a.mother)
      if(gap>100)apart.add(a.id)
      if(gap<75&&apart.has(a.id))reunited.add(a.id)
    }
    states.add(a.mode)
    checks++
  }
}
verify()
for(let x=base.x;x>8;x-=12)protect({x,y:294})
for(let i=0;i<360;i++){
  for(let j=0;j<20;j++){move(.05);verify()}
  if(i===59||i===359){
    const grazers=animals.filter(isGrazer)
    seasonal.push(Math.round(grazers.reduce((sum,a)=>sum+permanent(a),0)/grazers.length))
  }
  for(const h of herds)assert(h.members.includes(h.leader)&&!h.leader.young)
  advance()
  if(i===60||i===120)for(let j=0;j<270;j+=12)protect({x:700,y:294+(i===60?1:-1)*j})
  if(i%5===0){
    const p=protectedLand().find(p=>p.issue&&!assigned(p))
    if(p)dispatch(p)
  }
  verify()
}
assert.equal(drank.size,animals.length)
assert.equal(reunited.size,herds.length)
assert(mixedWarning,'No warning crossed species')
assert(seasonal[1]<seasonal[0],'Grazers did not shift toward the river')
for(const state of ['Following mother','Returning to young','On watch','Following leader','Leading herd'])assert(states.has(state),state)
for(const state of ['Cooling','Fleeing','Rejoining herd','Investigating','Seeking shade'])assert(states.has(state),state)
assert.equal(effects.size,5)
assert(traces.stepIndex>trackLimit&&traces.ringIndex>ringLimit)
const stem=tufts.find(b=>Number.isFinite(b.pressed))
assert(stem)
stem.pressed=traces.time
const flattened=growth(stem)
traces.time+=3
assert(growth(stem)>flattened)
const recovered=growth(stem)
stem.p.food=0
assert(growth(stem)<recovered)
assert.equal(reserve.day,days,'Region clock drifted from the live clock')
assert.equal(reserve.finance.statements.length,12)
assert(reserve.finance.statements.every(st=>Number.isFinite(st.net)))
assert(reserve.finance.cash<Core.START.cash,'A year of salaries should cost more than the allocation')
assert(reserve.ops.staff.length>=4&&reserve.contracts.list.length>0,'Staff and contracts missing from the reserve')
assert(reserve.finance.statements[0].expense.Salaries>0,'Salaries come from the staff list')
console.log({visitorModes:[...visitorModes],effects:[...effects],hoofStrikes:traces.stepIndex,waterContacts:traces.ringIndex,reunions:reunited.size,mixedWarning,seasonal,states:[...states],checks,drinkers:drank.size,maxThirst:animals.filter(a=>a.thirst===100).length,review})
start()
assert(!traces.time&&!traces.steps.length&&!traces.rings.length)
assert(animals.every(a=>!a.mud&&!a.wet))
`)
simulate(window.location,window,window.document,()=>({matches:false}),()=>{},assert)
