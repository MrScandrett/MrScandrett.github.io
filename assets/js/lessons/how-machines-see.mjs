import weights from './vision-weights.mjs';

const $ = id => document.getElementById(id);
const labels = ['Circle','Square','Triangle'];
const stages = [
  ['Pixels','Inspect the center pixel of the white box. The model averages its three color channels into one brightness value.'],
  ['Convolution','Move the box across an edge. Each weight multiplies one pixel. Their nine products add up to one map value.'],
  ['Feature maps','Select a map to inspect its learned filter. Try changing the center weight to zero. Watch the scores on the right.'],
  ['ReLU','Compare with Feature maps. Negative responses disappear. Positive responses keep their value.'],
  ['Max pool','Each group of four responses becomes one maximum. Notice how much smaller the map gets.'],
  ['Deep layer','These twelve filters combine patterns from all eight earlier maps. Disable the selected first-layer filter and look for changes.'],
  ['Softmax','The final 192 values feed three scores. Softmax turns the scores into percentages. Try Stripes. Is the winning label true?']
];
let stage=0, selected=0, x=11, y=3, baseline, rgb, input;
const filters=weights[0].slice(), enabled=Array(8).fill(true);
const buffer=document.createElement('canvas');
buffer.width=buffer.height=24;
const ctx=buffer.getContext('2d',{willReadFrequently:true});

// Channel-major storage matches the training script. Keep each intermediate for inspection.
function block(values,size,w,count){
  const n=size-2, side=n>>1, channels=values.length/(size*size);
  const raw=new Float64Array(count*n*n), pool=new Float64Array(count*side*side);
  for(let f=0;f<count;f++){
    if(count===8&&!enabled[f])continue;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let sum=0;
      for(let c=0;c<channels;c++)for(let v=0;v<3;v++)for(let u=0;u<3;u++)
        sum+=values[(c*size+j+v)*size+i+u]*w[(f*channels+c)*9+v*3+u];
      raw[(f*n+j)*n+i]=sum;
      if(j<side*2&&i<side*2){
        const k=(f*side+(j>>1))*side+(i>>1);
        pool[k]=Math.max(pool[k],sum);
      }
    }
  }
  return {raw,relu:raw.map(z=>Math.max(0,z)),pool};
}
function predict(){
  const first=block(input,24,filters,8), second=block(first.pool,11,weights[1],12);
  const scores=labels.map((_,i)=>second.pool.reduce((s,z,j)=>s+z*weights[2][192*i+j],0));
  const exp=scores.map(z=>Math.exp(z-Math.max(...scores)));
  return {first,second,scores,p:exp.map(z=>100*z/exp.reduce((a,b)=>a+b))};
}
function setInput(){
  rgb=ctx.getImageData(0,0,24,24).data;
  input=Float64Array.from({length:576},(_,i)=>(rgb[i*4]+rgb[i*4+1]+rgb[i*4+2])/765);
  reset();
}
function sample(){
  const choice=$('sample').selectedIndex;
  ctx.fillStyle='#071221';ctx.fillRect(0,0,24,24);
  ctx.fillStyle='#7bf5da';
  ctx.beginPath();
  if(choice===0)ctx.arc(12,12,8,0,Math.PI*2);
  if(choice===1)ctx.rect(4,4,16,16);
  if(choice===2){ctx.moveTo(12,3);ctx.lineTo(21,21);ctx.lineTo(3,21)}
  if(choice===3)for(let i=0;i<24;i+=4)ctx.rect(i,0,2,24);
  ctx.fill();setInput();
}
function inspect(){
  const c=$('source').getContext('2d');
  c.imageSmoothingEnabled=false;c.drawImage(buffer,0,0,240,240);
  c.strokeStyle='#071221';c.lineWidth=4;c.strokeRect(x*10,y*10,30,30);
  c.strokeStyle='white';c.lineWidth=2;c.strokeRect(x*10,y*10,30,30);
  c.lineWidth=1;
  for(let j=0;j<3;j++)for(let u=0;u<3;u++)c.strokeRect((x+u)*10+.5,(y+j)*10+.5,9,9);
  const i=(y+1)*24+x+1;
  $('rgb').textContent='RGB '+rgb.slice(i*4,i*4+3).join(' · ')+' → '+input[i].toFixed(2);
  const z=result.first.raw[selected*484+y*22+x];
  const k=selected*121+(y>>1)*11+(x>>1);
  const tile = $('maps').children[selected]?.firstChild;
  if(stage<5 && tile){
    const data=stage===4?result.first.pool:stage===3?result.first.relu:result.first.raw;
    const size=stage===4?11:22;
    paint(tile,data,size,selected,Math.max(.00001,...data.map(Math.abs)));
    const pen=tile.getContext('2d');
    pen.fillStyle='#ffdf63';
    pen.fillRect(stage===4?x>>1:x,stage===4?y>>1:y,1,1);
  }
  $('math').textContent=enabled[selected]?'Sum '+z.toFixed(3)+' → ReLU '+Math.max(0,z).toFixed(3)+' → block max '+result.first.pool[k].toFixed(3):'Map set to zero';
}
let result;
function paint(canvas,data,n,f,scale){
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d'), image=c.createImageData(n,n);
  for(let i=0;i<n*n;i++){
    const v=data[f*n*n+i]/scale, t=Math.sqrt(Math.abs(v));
    image.data.set(v<0?[20+226*t,16+87*t,40+67*t,255]:[10+95*t,19+230*t,38+186*t,255],4*i);
  }
  c.putImageData(image,0,0);
}
function render(){
  result=predict();
  baseline??=result.p;
  const {first,second,p,scores}=result;
  const deep=stage>=5, n=[22,22,22,22,11,9,4][stage];
  const data=[first.raw,first.raw,first.raw,first.relu,first.pool,second.relu,second.pool][stage];
  const scale=Math.max(.00001,...data.map(Math.abs));
  $('layer').textContent=(deep?'Layer 2':'Layer 1')+' · '+(deep?12:8)+' maps · '+n+' × '+n;
  const maps=$('maps');
  if(maps.childElementCount!==(deep?12:8)){
    maps.replaceChildren();
    for(let f=0;f<(deep?12:8);f++){
      const el=document.createElement(deep?'div':'button');
      el.innerHTML='<canvas aria-label="Map '+(f+1)+'"></canvas>';
      if(!deep){
        el.innerHTML+='<span>'+(f+1)+'</span>';
        el.onclick=()=>{selected=f;sync();render()};
      }
      maps.append(el);
    }
  }
  Array.from(maps.children).forEach((el,f)=>{
    if(!deep)el.setAttribute('aria-pressed',f===selected);
    paint(el.firstChild,data,n,f,scale);
  });
  $('legend').textContent=(stage<3?'Coral − · ':'')+'Mint + · Dark 0 · Scale ±'+scale.toFixed(2)+(deep?'':' · Gold marks your patch');
  $('scores').innerHTML=labels.map((name,i)=> {
    const delta=p[i]-baseline[i];
    return '<div>'+name+' <b>'+p[i].toFixed(1)+'%</b><progress aria-label="'+name+'" max="100" value="'+p[i]+'"></progress><small>'+
      (stage===6?'Score '+scores[i].toFixed(2)+' · ':'')+(delta>=0?'+':'')+delta.toFixed(1)+' pts</small></div>';
  }).join('')+'<small>Change from original</small>';
  inspect();
}
function sync(){
  $('filter').textContent='Layer 1 · Filter '+(selected+1);
  $('enabled').checked=enabled[selected];
  Array.from($('kernel').children).forEach((el,i)=>el.value=filters[9*selected+i]);
}
function reset(){
  enabled.fill(true);filters.splice(0,72,...weights[0]);baseline=null;sync();render();
}
for(let i=0;i<9;i++){
  const el=document.createElement('input');
  el.type='number';el.step='any';el.min=-5;el.max=5;
  el.setAttribute('aria-label','Weight '+(i+1)+' from −5 to 5');
  el.onchange=()=>{
    if(el.value!==''&&el.validity.valid)filters[selected*9+i]=el.valueAsNumber;
    sync();render();
  };
  $('kernel').append(el);
}
function go(i){
  const animatePool=i===4&&stage===3&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  stage=i;
  Array.from($('steps').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===i));
  $('hint').textContent=stages[i][1];$('back').disabled=!i;
  $('next').textContent=i===6?'Start over':'Next →';render();
  if(animatePool){
    for(const tile of $('maps').querySelectorAll('canvas')){
      tile.animate?.([{transform:'scale(1)'},{transform:'scale(.5)',offset:.55},{transform:'scale(1)'}],{duration:650});
    }
  }
}
stages.forEach(([name],i)=>{
  const b=document.createElement('button');b.textContent=(i+1)+' '+name;b.onclick=()=>go(i);$('steps').append(b);
});
$('next').onclick=()=>go((stage+1)%7);
$('back').onclick=()=>go(stage-1);
$('enabled').onchange=e=>{enabled[selected]=e.target.checked;render()};
$('reset').onclick=reset;
$('sample').onchange=()=>{stop();$('notice').textContent='';sample()};
const clamp=v=>Math.max(0,Math.min(21,v));
const source=$('source');
function move(e){
  const r=source.getBoundingClientRect();
  x=clamp(Math.floor((e.clientX-r.left)*24/r.width)-1);
  y=clamp(Math.floor((e.clientY-r.top)*24/r.height)-1);inspect();
}
source.onpointerdown=e=>{source.setPointerCapture(e.pointerId);move(e)};
source.onpointermove=e=>{if(source.hasPointerCapture(e.pointerId))move(e)};
source.onkeydown=e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){e.preventDefault();x=clamp(x+d[0]);y=clamp(y+d[1]);inspect()}
};
function photo(img,w,h){
  const s=Math.min(w,h);
  ctx.fillStyle='black';ctx.fillRect(0,0,24,24);
  ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,24,24);
  $('sample').selectedIndex=4;$('notice').textContent='Photo · Predictions compare only three shapes.';setInput();
}
$('upload').onclick=()=>{stop();$('file').click()};
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const img=await createImageBitmap(file);photo(img,img.width,img.height);img.close();
  }catch{$('notice').textContent='Could not read this image. Try a JPEG or PNG.'}
  e.target.value='';
};
const video=document.createElement('video');
video.muted=true;video.playsInline=true;video.style.cssText='width:100%;aspect-ratio:1;object-fit:cover';
source.before(video);video.hidden=true;
function stop(){
  video.srcObject?.getTracks().forEach(track=>track.stop());
  video.srcObject=null;video.hidden=true;source.hidden=false;$('camera').textContent='Camera';
}
$('camera').onclick=async()=>{
  if(video.srcObject){
    if(video.videoWidth)photo(video,video.videoWidth,video.videoHeight);
    stop();return;
  }
  $('camera').disabled=true;
  try{
    video.srcObject=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
    video.hidden=false;source.hidden=true;await video.play();
    $('camera').textContent='Take photo';$('notice').textContent='Live preview · Take a photo to run the network.';
  }catch{stop();$('notice').textContent='Camera unavailable. Open a photo or choose a sample.'}
  finally{$('camera').disabled=false}
};
window.addEventListener('pagehide',stop);
sample();go(0);
