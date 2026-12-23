import {diffuse,shapes,pitches,compose,tones,wave,wav} from './generative-core.mjs';
const $=id=>document.getElementById(id);
const presets=['C D E G E D C E G A G E D E D C','A C E D C A G A C D E C B A','C D E G A G E D G E C D E G'];
let seed=42, frames, timer, melody, notes, selected=0, audio, url;
function paint(id,pixels) {
  const bins=Array(32).fill('');
  pixels.forEach((p,i)=>{
    const level=Math.min(31,Math.max(0,Math.round((p+1)*15.5)));
    bins[level]+='M'+i%16+' '+Math.floor(i/16)+'h1v1h-1Z';
  });
  $(id).innerHTML=bins.map((d,i)=>`<path fill="rgb(${9+4*i},${24+7*i},${38+6*i})" d="${d}"/>`).join('');
}
function pause(){
  clearInterval(timer);
  timer=null;
  $('run').textContent='▶ Denoise';
}
function show(step){
  $('scrub').value=step;
  $('progress').textContent=step+' / 32';
  const frame=frames[step];
  paint('current',frame.pixels);
  paint('estimate',frame.estimate);
  $('weights-list').innerHTML=frame.probs.map((p,i)=>
    `<span style="--p:${100*p}%">${shapes[i]} <b>${(100*p).toFixed(1)}%</b></span>`).join('');
  $('step').disabled=step===32;
  if(step===32) pause();
  const index=$('shape').selectedIndex;
  const best=shapes[frame.probs.indexOf(Math.max(...frame.probs))];
  $('image-note').textContent=step===32?'Result · '+best+(index===4?' — the heart was absent from the model.':''):
    'Drag the step slider to compare the noisy frame with the model’s clean estimate.';
}
function rewind(){
  pause();
  const index=$('shape').selectedIndex;
  $('noise').disabled=index===5;
  const level=index===5?100:Number($('noise').value);
  $('amount').textContent=level+'%';
  frames=diffuse(index,level/100,seed);
  paint('start',frames[0].pixels);
  $('original').textContent=level===100?'Pure Gaussian noise · no original signal':shapes[index]+' mixed with Gaussian noise';
  show(0);
}
$('noise').oninput=$('shape').onchange=$('reset').onclick=rewind;
$('scrub').oninput=()=>{pause();show(+$('scrub').value);};
$('step').onclick=()=>{pause();show(+$('scrub').value+1);};
$('run').onclick=()=>{
  if(timer) return pause();
  if($('step').disabled) show(0);
  $('run').textContent='Pause';
  timer=setInterval(()=>show(+$('scrub').value+1),140);
};

function stop(){
  if(audio){audio.pause();audio.onended=null;audio=null;}
  if(url) URL.revokeObjectURL(url);
  url=null;
  $('play').textContent='▶ Play';
  $('listen').textContent='Hear example';
}
function inspect(i){
  selected=i;
  [...$('roll').children].forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
  $('odds').textContent='After '+melody[i].note+' → '+melody[i].options.map(o=>o.pitch+' '+(100*o.p).toFixed(1)+'%').join(' · ');
}
function timbre(){
  stop();
  const tone=$('tone').selectedIndex;
  const points=Array.from({length:301},(_,i)=>i+','+(27-26*wave(i*Math.PI/75,tone)));
  $('wave').innerHTML='<polyline fill="none" stroke="#88f2d4" stroke-width="2" points="'+points.join(' ')+'"/>';
  $('partials').textContent=tones[tone].map((v,i)=>(i+1)+'× '+Math.round(v*100)+'%').join(' · ');
}
function rebuild(){
  stop();
  $('temperature').textContent=Number($('heat').value).toFixed(1);
  notes=[...$('notes').value.toUpperCase().replace(/\s/g,'')];
  const invalid=notes.length<2||notes.some(n=>!pitches.includes(n));
  for(const id of ['play','listen','download']) $(id).disabled=invalid;
  $('roll').replaceChildren();
  $('odds').textContent='';
  $('music-note').textContent=invalid?'Enter at least two note letters A through G.':'16 eighth notes · Select a note to inspect its possible successors.';
  if(invalid) return;
  melody=compose(notes,Number($('heat').value),seed);
  melody.forEach(({note},i)=>{
    const el=document.createElement('button');
    el.style.setProperty('--row',6-pitches.indexOf(note));
    el.setAttribute('aria-label','Note '+(i+1)+' · '+note+'4');
    el.innerHTML='<span>'+note+'</span>';
    el.onclick=()=>inspect(i);
    $('roll').append(el);
  });
  inspect(selected);
}
function renderAudio(target) {
  if(!$('tempo').reportValidity()) return;
  const example=target==='listen';
  const toggle=audio && audio.dataset.target===target;
  stop();
  if(toggle) return;
  const bytes=wav(example?notes:melody.map(m=>m.note),Number($('tempo').value),$('tone').selectedIndex);
  const src=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
  if(target==='download'){
    const a=document.createElement('a');
    a.href=src;
    a.download='melody-'+seed+'.wav';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(src),30000);
    return;
  }
  url=src;
  const player=audio=new Audio(src);
  player.dataset.target=target;
  player.onended=stop;
  $(target).textContent='Stop';
  player.play().catch(()=>{
    if(audio!==player) return;
    stop();
    $('music-note').textContent='Playback unavailable. Save the melody as WAV to hear it.';
  });
}
for(const id of ['play','listen','download']) $(id).onclick=()=>renderAudio(id);
$('tempo').oninput=stop;
$('tone').onchange=timbre;
$('heat').oninput=$('notes').oninput=rebuild;
$('style').onchange=()=>{selected=0;$('notes').value=presets[$('style').selectedIndex];rebuild();};
function switchMode(music){
  pause();stop();
  $('sound').hidden=!music;
  $('visual').hidden=music;
  $('music').setAttribute('aria-pressed',music);
  $('images').setAttribute('aria-pressed',!music);
}
$('music').onclick=()=>switchMode(true);
$('images').onclick=()=>switchMode(false);
$('reroll').onclick=()=>{
  seed=seed%99999+1;
  $('seed').textContent='Seed '+seed;
  rewind();rebuild();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stop();}});
window.addEventListener('pagehide',()=>{pause();stop();});
$('seed').textContent='Seed '+seed;
$('style').onchange();
timbre();
rewind();
