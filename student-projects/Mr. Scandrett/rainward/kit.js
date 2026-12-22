// The ranger's field kit: title page, compass, dials, ID cards, orders and sounds.
// script.js and director.js report what happened; this file decides how it looks.
// Nothing here changes the reserve.
;(()=>{
const $=s=>document.querySelector(s),Model=window.RainwardKitModel,Sound=window.RainwardSound,Icons=window.RainwardIcons
const still=matchMedia('(prefers-reduced-motion: reduce)')
const put=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text}
const play=name=>Sound.play(name)

// ---------- Compass ----------
let card=0,facing=''
function heading(radians){
  card=Model.turnTo(card,-radians)
  $('#rose').style.transform='rotate('+card.toFixed(3)+'rad)'
  const point=Model.compassPoint(radians)
  if(point===facing)return
  facing=point
  const label='Compass, facing '+point+'. Turn the view'
  $('#rotate').setAttribute('aria-label',label);$('#rotate').title=label
}

// ---------- Readouts ----------
let ledger=null,shownMonth=null,noteTimer=0,noteFrom=null
function sync({days,months,rain,cash,fuel,quality}){
  const log=Model.logDate(days,months,rain),month=Math.floor(days/30)
  $('.raingauge i').style.height=Math.round(100*rain[month%12])+'%'
  if(shownMonth!==null&&month===shownMonth+1){play('month');flash($('.slip-date'),'turned')}
  shownMonth=month
  $('.gauge-needle').style.transform='rotate('+Model.needleAngle(quality).toFixed(1)+'deg)'
  put($('#ratingWord'),Model.conditionWord(quality))
  $('#rating').classList.toggle('low',quality<50)
  $('#rating').setAttribute('aria-label','Reserve condition '+quality+'%, '+Model.conditionWord(quality).toLowerCase())
  const tank=Model.fuelLevel(fuel)
  $('.jerrycan i').style.height=Math.round(tank.fill*100)+'%'
  $('.slip-fuel').classList.toggle('low',tank.low)
  $('.slip-cash').classList.toggle('low',cash<0)
  const changed=ledger!==null&&Model.ledgerNote(ledger,cash)
  // One long stroke spends many times over, so the note adds up until it fades.
  if(changed)noteFrom??=ledger
  const note=changed&&Model.ledgerNote(noteFrom,cash)
  ledger=cash
  if(note){
    const el=$('#cashNote')
    put(el,note);el.classList.toggle('spent',note[0]==='−');flash(el,'fresh')
    clearTimeout(noteTimer);noteTimer=setTimeout(()=>{el.textContent='';noteFrom=null},2600)
    play('pencil')
  }
  put($('#exposure'),log.season)
}
// Restart a one-shot CSS animation.
function flash(el,name){el.classList.remove(name);void el.offsetWidth;el.classList.add(name)}
// A new or loaded reserve starts a fresh ledger instead of pencilling in the difference.
function newLedger(){ledger=shownMonth=noteFrom=null}

// ---------- Messages ----------
let refusal=0
function refuse(){
  flash($('#hint'),'refused');play('refuse')
  clearTimeout(refusal);refusal=setTimeout(()=>$('#hint').classList.remove('refused'),2500)
}
function result(ok){
  if(!ok)return refuse()
  $('#hint').classList.remove('refused');play('stamp')
}

// ---------- The animal being followed ----------
function animalCard({k,name,facts,mode,needs}){
  const box=$('#portrait')
  if(box.dataset.k!==String(k)){box.dataset.k=k;hang(box)}
  put($('#cardName'),name);put($('#cardFacts'),facts);put($('#cardMode'),mode)
  const list=$('#needs')
  list.hidden=!needs
  if(!needs)return
  for(const need of Model.needs(needs)){
    let row=[...list.children].find(r=>r.dataset.need===need.name)
    if(!row){
      row=document.createElement('span');row.dataset.need=need.name;row.className='need';row.setAttribute('role','img')
      row.innerHTML='<span class="need-name"></span><span class="need-track"><i></i></span>'
      row.firstChild.textContent=need.name;list.append(row)
    }
    const label=need.name+' '+need.value+'%'
    if(row.getAttribute('aria-label')===label)continue
    row.setAttribute('aria-label',label);row.title=label
    row.classList.toggle('worry',need.worry)
    row.querySelector('i').style.width=need.value+'%'
  }
}

// ---------- ID portraits, taken from the game's own animals ----------
const portraits=[]
function hang(box){
  const photo=portraits[box.dataset.k]
  if(!photo){
    // No photo yet (or no WebGL to take one): borrow the emoji from the tray's card.
    const mark=document.querySelector('#tray .portrait[data-k="'+box.dataset.k+'"]:not(.has-photo)')
    if(mark&&mark!==box){box.textContent=mark.textContent;box.classList.remove('has-photo')}
    return
  }
  const copy=document.createElement('canvas');copy.width=photo.width;copy.height=photo.height
  copy.getContext('2d').drawImage(photo,0,0)
  box.replaceChildren(copy);box.classList.add('has-photo')
}
// One species per quiet moment, so the first seconds stay smooth.
function photograph(count,take,done){
  const idle=window.requestIdleCallback||(fn=>setTimeout(fn,60))
  let k=0
  const next=()=>{
    if(k>=count)return done()
    try{
      const photo=take(k)
      if(photo){portraits[k]=photo;document.querySelectorAll('.portrait[data-k="'+k+'"]').forEach(hang)}
    }catch(error){console.warn('No portrait for species '+k,error)}
    k++;idle(next,{timeout:400})
  }
  idle(next,{timeout:400})
}

// ---------- Safari camera ----------
function framing({lens,taken}){put($('#frames'),lens+' mm · '+taken+(taken===1?' photo':' photos'))}
function shutter(){
  play('shutter');setTimeout(()=>play('wind'),260)
  if(!still.matches)flash($('#viewfinder'),'blink')
}
function verdict(right){
  const stamp=Model.verdict(right),el=$('#verdict')
  put(el,stamp.text);el.classList.toggle('wrong',!right);el.hidden=false
  flash(el,'stamped');play(right?'right':'wrong')
}

// ---------- Orders (in place of the browser's own confirm box) ----------
let onSign=null
function ask(text,sign,{yes='Sign the order'}={}){
  onSign=sign
  put($('#orderText'),text);put($('#orderYes'),yes)
  $('#order').showModal();$('#orderNo').focus();play('paper')
}
$('#orderNo').onclick=()=>$('#order').close()
$('#orderYes').onclick=()=>{const sign=onSign;onSign=null;$('#order').close();play('stamp');sign?.()}

// ---------- Field guide chapters ----------
function openChapter(id,focus){
  for(const page of document.querySelectorAll('.chapter'))page.hidden=page.id!=='chapter-'+id
  for(const tab of $('#chapters').children)tab.setAttribute('aria-current',String(tab.dataset.chapter===id))
  $('#chapter-pages').scrollTop=0
  if(focus){$('#chapter-'+id+' h3').focus({preventScroll:true});play('page')}
}
$('#chapters').onclick=e=>{const id=e.target.dataset.chapter;if(id)openChapter(id,true)}
openChapter('start')

// ---------- Sound switch ----------
const soundButtons=[$('#soundBtn'),$('#coverSound')]
function showSound(){
  for(const b of soundButtons){
    b.innerHTML=Icons.icon(Sound.enabled?'sound':'mute')+'<span>'+(Sound.enabled?'Sound on':'Sound off')+'</span>'
    b.setAttribute('aria-pressed',String(Sound.enabled))
  }
}
function toggleSound(){Sound.setEnabled(!Sound.enabled);showSound();play('stud')}
for(const b of soundButtons)b.onclick=toggleSound
showSound()

// ---------- Shortcut keys ----------
const SHORTCUTS={r:'#regionToggle',c:'#film',j:'#journal',g:'#guide'}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input:not([type=range],[type=checkbox]),select,textarea'))return
  const key=e.key.toLowerCase()
  if(key==='m'){toggleSound();return}
  if(!document.querySelector('dialog[open]')&&SHORTCUTS[key])$(SHORTCUTS[key])?.click()
})

// ---------- Touch: two fingers zoom ----------
// Runs ahead of the canvas's own handlers and keeps them out while both fingers are down.
function pinch(canvas,{allowed,start,zoom}){
  const fingers=new Map()
  let pinching=false
  const at=e=>({x:e.clientX,y:e.clientY})
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return
    fingers.set(e.pointerId,at(e))
    if(fingers.size===2&&allowed()){pinching=true;start()}
    if(pinching)e.stopImmediatePropagation()
  },true)
  canvas.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return
    const before=[...fingers.values()]
    fingers.set(e.pointerId,at(e))
    if(!pinching)return
    e.stopImmediatePropagation()
    if(before.length===2){const step=Model.pinch(before,[...fingers.values()]);zoom(step.factor,step.centre)}
  },true)
  // The lifted fingers must not count as a tap, so stay in charge until the last one is up.
  const lift=e=>{
    if(!fingers.delete(e.pointerId)||!pinching)return
    e.stopImmediatePropagation()
    if(!fingers.size)pinching=false
  }
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,lift,true)
}

// ---------- Title page ----------
function openCover({entry,saved,startNew}){
  put($('#coverEntry'),entry)
  put($('#coverBegin'),saved?'Return to post':'Take up the post')
  if(saved)put($('.cover-orders'),'The reserve is as you left it, ranger. The clock starts when you return.')
  const cover=$('#cover')
  $('#coverNew').hidden=!saved
  $('#coverBegin').onclick=()=>cover.close()
  $('#coverNew').onclick=()=>startNew(()=>cover.close())
  $('#coverGuide').onclick=()=>$('#guide').click()
  cover.onclose=()=>{play('begin');$('.board canvas:not(.world)').focus({preventScroll:true})}
  cover.showModal();$('#coverBegin').focus({preventScroll:true})
}

// The crosshair shows where Enter will land, so only while the keyboard is steering.
document.addEventListener('keydown',e=>{if(/^(Arrow|Enter|Tab)/.test(e.key))document.body.classList.add('by-keyboard')})
document.addEventListener('pointerdown',()=>document.body.classList.remove('by-keyboard'))

const lettering=canvas=>Model.lettering(canvas.clientWidth)

window.RainwardKit={lettering,play,heading,sync,newLedger,refuse,result,animalCard,hang,photograph,framing,shutter,verdict,ask,pinch,openCover}
})()
