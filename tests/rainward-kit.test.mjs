// Rainward's field-kit interface: what the dials, cards and labels say, and that the
// page, scripts, icons, sounds and stylesheet agree with each other.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'

const dir=new URL('../student-projects/Mr. Scandrett/rainward/',import.meta.url)
const read=name=>fs.readFileSync(new URL(name,dir),'utf8')
const load=(name,win={})=>{new Function('window',read(name))(win);return win}
const Kit=load('kit-model.js').RainwardKitModel
const near=(a,b,message)=>assert(Math.abs(a-b)<1e-9,`${message??''} ${a} ≈ ${b}`)
const scripts=['script.js','kit.js',...fs.readdirSync(dir).filter(f=>/^director.*\.js$/.test(f))]

test('the compass names the nearest of eight points, whichever way it was turned',()=>{
  const deg=d=>Kit.compassPoint(d*Math.PI/180)
  assert.equal(deg(0),'north');assert.equal(deg(90),'east');assert.equal(deg(-90),'west')
  assert.equal(deg(22),'north');assert.equal(deg(23),'north-east')
  assert.equal(deg(359),'north');assert.equal(deg(720+180),'south')
})

test('the compass card turns the short way and still lands on its heading',()=>{
  near(Kit.turnTo(0,Math.PI*2-.1),-.1)
  for(let from=-20;from<20;from+=1.3)for(let to=-20;to<20;to+=1.7){
    const end=Kit.turnTo(from,to)
    assert(Math.abs(end-from)<=Math.PI+1e-9,'never more than half a turn')
    near(Math.cos(end),Math.cos(to));near(Math.sin(end),Math.sin(to))
  }
})

test('the condition gauge stays on its dial and its words follow the game’s thresholds',()=>{
  assert.equal(Kit.needleAngle(0),-120);assert.equal(Kit.needleAngle(50),0);assert.equal(Kit.needleAngle(100),120)
  assert.equal(Kit.needleAngle(-40),-120);assert.equal(Kit.needleAngle(400),120)
  assert.deepEqual([100,75,74,50,49,30,29,0].map(Kit.conditionWord),
    ['Thriving','Thriving','Worn','Worn','Failing','Failing','Critical','Critical'])
})

test('the fuel can warns before a team is stranded',()=>{
  assert.deepEqual(Kit.fuelLevel(800),{fill:1,low:false,empty:false})
  assert.equal(Kit.fuelLevel(2000).fill,1)
  assert.equal(Kit.fuelLevel(90).low,true);assert.equal(Kit.fuelLevel(90).empty,false)
  assert.equal(Kit.fuelLevel(11).empty,true)
  assert.equal(Kit.fuelLevel(-5).fill,0)
})

test('the log date counts from 1 and names the season',()=>{
  const months=['November','December','January','February','March','April','May','June','July','August','September','October']
  const rain=[.8,.7,.3,.3,.6,.9,.8,.2,.1,.1,.2,.4]
  assert.deepEqual(Kit.logDate(0,months,rain),{year:1,month:'November',day:1,season:'Short rains'})
  assert.deepEqual(Kit.logDate(359,months,rain),{year:1,month:'October',day:30,season:'Long rains'})
  assert.equal(Kit.logDate(360,months,rain).year,2)
  assert.equal(Kit.logDate(240,months,rain).season,'Dry')
})

test('low energy worries a ranger, and so do high thirst, heat and fear',()=>{
  const list=o=>Object.fromEntries(Kit.needs({thirst:0,energy:100,heat:0,fear:0,...o}).map(n=>[n.name,n]))
  assert(Object.values(list({})).every(n=>!n.worry))
  assert(list({energy:10}).Energy.worry);assert(list({thirst:80}).Thirst.worry)
  assert.equal(list({heat:140}).Heat.value,100);assert.equal(list({fear:-3}).Fear.value,0)
})

test('the pencilled sum shows real changes only',()=>{
  assert.equal(Kit.ledgerNote(1000,2200),'+$1,200')
  assert.equal(Kit.ledgerNote(1000,550),'−$450')
  assert.equal(Kit.ledgerNote(1000,1000.2),'');assert.equal(Kit.ledgerNote(null,NaN),'')
})

test('a pinch zooms about the fingers and cannot jump',()=>{
  const at=(...x)=>x.map(v=>({x:v,y:10}))
  const step=Kit.pinch(at(100,200),at(90,210))
  near(step.factor,1.2);assert.deepEqual(step.centre,{x:150,y:10})
  assert.equal(Kit.pinch(at(100,101),at(0,400)).factor,2)
  assert.equal(Kit.pinch(at(5,5),at(0,9)).factor,1)
})

test('map lettering stays readable on a phone and normal on a desk',()=>{
  assert.equal(Kit.lettering(1440),1);assert.equal(Kit.lettering(0),1)
  assert(14*Kit.lettering(390)*390/960>=12,'a 14-unit label is at least 12px on a 390px phone')
  assert(Kit.lettering(100)<=2.2)
})

test('sound is on at first, and the choice is remembered',()=>{
  const store=new Map()
  const boot=()=>{
    const win={},localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}
    new Function('window','localStorage','document','addEventListener',read('kit-sound.js'))(win,localStorage,{addEventListener(){}},()=>{})
    return win.RainwardSound
  }
  const first=boot()
  assert.equal(first.enabled,true)
  first.setEnabled(false);assert.equal(first.enabled,false)
  assert.doesNotThrow(()=>first.play('stamp'),'a muted kit makes no audio context')
  assert.equal(boot().enabled,false,'still off after a reload')
  boot().setEnabled(true);assert.equal(boot().enabled,true)
})

test('every element the scripts look up is on the page or made by a script',()=>{
  const html=read('index.html'),code=scripts.map(read).join('\n')
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length,'ids are unique')
  const made=new Set([...ids,...[...code.matchAll(/\bid[:=] ?['"]([\w-]+)['"]/g)].map(m=>m[1])])
  const missing=[...code.matchAll(/\$\('#([\w-]+)/g)].map(m=>m[1]).filter(id=>!made.has(id)&&!/-$/.test(id))
  assert.deepEqual([...new Set(missing)],[])
})

test('every sound asked for exists',()=>{
  const win={}
  new Function('window','localStorage','document','addEventListener',read('kit-sound.js'))(win,{getItem:()=>null},{addEventListener(){}},()=>{})
  const asked=scripts.flatMap(f=>[...read(f).matchAll(/\bplay\('(\w+)'\)/g)].map(m=>m[1]))
  assert(asked.length>10)
  assert.deepEqual([...new Set(asked)].filter(n=>!win.RainwardSound.names.includes(n)),[])
})

test('no script falls back to the browser’s own confirm, alert or prompt box',()=>{
  for(const f of scripts)assert.doesNotMatch(read(f),/(?<![\w.])(confirm|alert|prompt)\([^)]*\)(?!\{)/,f)
})

test('the fonts are local and licensed, and motion can be turned off',()=>{
  const css=read('style.css')
  const urls=[...css.matchAll(/url\('?([^')]+)/g)].map(m=>m[1])
  assert(urls.length>=6)
  for(const u of urls){assert.match(u,/^ui\//);assert(fs.existsSync(new URL(u,dir)),u)}
  assert(fs.readdirSync(new URL('ui/',dir)).filter(f=>/(OFL|LICENSE)\.txt$/.test(f)).length>=3)
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/)
})

test('the minified stylesheet keeps every layout',async()=>{
  // clean-css has dropped whole @media blocks from this file without failing the build.
  const CleanCSS=createRequire(import.meta.url)('clean-css'),css=read('style.css')
  const out=new CleanCSS({level:2}).minify(css)
  assert.deepEqual(out.warnings,[])
  assert.equal(out.styles.match(/@media/g).length,css.match(/@media/g).length)
})
