// The field kit's arithmetic: what the dials, cards and labels should say.
// Plain functions with no page, checked by tests/rainward-kit.test.mjs.
;(()=>{
const clamp=(n,low,high)=>Math.max(low,Math.min(n,high))
const TURN=Math.PI*2
const POINTS=['north','north-east','east','south-east','south','south-west','west','north-west']

/** Heading in radians, clockwise from north → the nearest of eight compass points. */
function compassPoint(heading){
  return POINTS[(Math.round(heading/(TURN/8))%8+8)%8]
}

/** Turn a card from `current` to `target` the short way round, so it never spins back through a whole circle. */
function turnTo(current,target){
  const gap=((target-current)%TURN+TURN*1.5)%TURN-TURN/2
  return current+gap
}

/** 0–100 on a gauge whose needle sweeps from −120° to +120°. */
const needleAngle=value=>-120+240*clamp(value,0,100)/100

/** 75% is the reserve's yearly target and 50% is where a site stops feeding animals. */
function conditionWord(percent){
  if(percent>=75)return 'Thriving'
  if(percent>=50)return 'Worn'
  return percent>=30?'Failing':'Critical'
}

const FUEL_TANK=800            // what the reserve starts with, so a full gauge
const FUEL_JOB=12              // one dispatch
function fuelLevel(litres){
  return {fill:clamp(litres/FUEL_TANK,0,1),low:litres<FUEL_JOB*8,empty:litres<FUEL_JOB}
}

/** The date label: {year, day, season} from the running day count. */
function logDate(days,months,rain){
  const month=Math.floor(days/30)%12
  return {year:1+Math.floor(days/360),month:months[month],day:days%30+1,
    season:rain[month]<=.2?'Dry':month<2?'Short rains':month<4?'Rain lull':'Long rains'}
}

/** Four needs, ready to draw. Energy is the only one where a low number is the worry. */
function needs({thirst,energy,heat,fear}){
  return [['Thirst',thirst],['Energy',energy],['Heat',heat],['Fear',fear]].map(([name,raw])=>{
    const value=Math.round(clamp(raw,0,100))
    return {name,value,worry:name==='Energy'?value<30:value>=65}
  })
}

/** "+$1,200" or "−$450", or '' when nothing worth pencilling in has changed. */
function ledgerNote(before,after){
  const change=Math.round(after)-Math.round(before)
  if(!Number.isFinite(change)||!change)return ''
  return (change<0?'−':'+')+'$'+Math.abs(change).toLocaleString('en-US')
}

/** The rubber stamp on an identification card. */
const verdict=right=>right?{text:'Confirmed',right:true}:{text:'Look again',right:false}

/** Two fingers before and after → how far to zoom and where. */
function pinch(before,after){
  const span=([a,b])=>Math.hypot(a.x-b.x,a.y-b.y)
  const old=span(before)
  return {factor:old>0?clamp(span(after)/old,.5,2):1,
    centre:{x:(after[0].x+after[1].x)/2,y:(after[0].y+after[1].y)/2}}
}

/** How much to enlarge map lettering when the 960-unit sheet is shown only `width` pixels wide. */
const lettering=width=>width>0?clamp(960/width,1,2.2):1

window.RainwardKitModel={lettering,compassPoint,turnTo,needleAngle,conditionWord,fuelLevel,logDate,needs,ledgerNote,verdict,pinch}
})()
