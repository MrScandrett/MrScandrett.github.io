// Small sounds from the kit bag: press studs, paper, a shutter, a radio. All
// synthesised, all quiet, off for good once switched off.
;(()=>{
const KEY='rainward.sound',LEVEL=.22
const Context=window.AudioContext||window.webkitAudioContext
let enabled=true,context,master,hiss
try{enabled=localStorage.getItem(KEY)!=='off'}catch{}
// Seconds before the same sound may repeat; at 10× a month passes every three seconds.
const REST={month:9,alert:6,pencil:.5,compass:.08,refuse:.3,lens:.05}
const last={}

// Browsers only allow audio after a key press or a tap.
function unlock(){
  if(!enabled||!Context)return
  try{
    if(!context){
      context=new Context()
      master=context.createGain();master.gain.value=LEVEL;master.connect(context.destination)
      hiss=context.createBuffer(1,context.sampleRate,context.sampleRate)
      const data=hiss.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }catch{}
}
function envelope(at,length,volume,attack){
  const gain=context.createGain()
  gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(volume,at+attack)
  gain.gain.exponentialRampToValueAtTime(.0001,at+attack+length)
  gain.connect(master)
  return gain
}
function tone(from,to,length,volume,{delay=0,type='sine',attack=.004}={}){
  const at=context.currentTime+delay,osc=context.createOscillator()
  osc.type=type
  osc.frequency.setValueAtTime(from,at);osc.frequency.exponentialRampToValueAtTime(to,at+length)
  osc.connect(envelope(at,length,volume,attack));osc.start(at);osc.stop(at+attack+length+.02)
}
function brush(frequency,length,volume,{delay=0,q=.8,attack=.004,to=frequency}={}){
  const at=context.currentTime+delay,source=context.createBufferSource(),filter=context.createBiquadFilter()
  source.buffer=hiss;filter.type='bandpass';filter.Q.value=q
  filter.frequency.setValueAtTime(frequency,at);filter.frequency.exponentialRampToValueAtTime(to,at+attack+length)
  source.connect(filter).connect(envelope(at,length,volume,attack))
  source.start(at,Math.random()*.4);source.stop(at+attack+length+.02)
}
const VOICES={
  stud(){tone(2100,900,.03,.3);brush(3200,.025,.35,{q:2});tone(300,190,.05,.3,{delay:.012})},
  paper(){brush(2600,.16,.4,{attack:.05,to:4600,q:.6})},
  page(){brush(1900,.2,.35,{attack:.09,to:5200,q:.6});brush(900,.05,.3,{delay:.27})},
  month(){VOICES.page()},
  pencil(){for(const delay of [0,.07,.12])brush(3600,.045,.3,{delay,q:1.6,attack:.01})},
  stamp(){tone(130,58,.13,.9);brush(700,.05,.5)},
  compass(){tone(3100,2700,.035,.12);brush(5200,.015,.2,{q:3})},
  lens(){brush(2400,.018,.25,{q:4})},
  shutter(){brush(3000,.02,.8,{q:1});brush(1700,.03,.7,{delay:.075,q:1});tone(420,240,.04,.25,{delay:.075})},
  wind(){for(let i=0;i<6;i++)brush(2300+i*90,.014,.3,{delay:.05*i,q:3})},
  radio(){brush(1900,.09,.35,{q:3,attack:.01});tone(980,980,.07,.12,{delay:.13,type:'square'});brush(1700,.12,.25,{delay:.22,q:3,attack:.01})},
  alert(){for(const delay of [0,.2])tone(2250,2480,.12,.2,{delay,type:'triangle',attack:.02})},
  refuse(){tone(165,120,.09,.55,{type:'triangle'});tone(150,105,.1,.5,{delay:.11,type:'triangle'})},
  right(){VOICES.stamp();tone(784,784,.18,.16,{delay:.16});tone(1047,1047,.3,.16,{delay:.27})},
  wrong(){VOICES.stamp()},
  // Two soft notes, like a dove a long way off.
  begin(){VOICES.page();tone(520,440,.3,.14,{delay:.45,attack:.06});tone(440,415,.5,.14,{delay:.85,attack:.08})},
}
function play(name){
  if(!enabled||!context||context.state!=='running'||document.hidden)return
  const now=context.currentTime
  if(now-(last[name]??-1e9)<(REST[name]||0))return
  last[name]=now
  VOICES[name]?.()
}
function setEnabled(on){
  enabled=on
  try{localStorage.setItem(KEY,on?'on':'off')}catch{}
  if(on)unlock()
  if(master)master.gain.value=on?LEVEL:0
}
for(const type of ['pointerdown','keydown'])document.addEventListener(type,unlock,{capture:true,passive:true})
window.RainwardSound={play,setEnabled,get enabled(){return enabled},names:Object.keys(VOICES)}
})()
