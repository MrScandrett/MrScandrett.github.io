// Canvas, paper and leather, woven from noise at start-up. Each is a small seamless
// tile of light and shade with no colour of its own, laid over whatever colour the
// stylesheet picks. Without them the plain colours still stand.
;(()=>{
const SIZE=128
function hash(x,y,seed){
  let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1274126177)
  h=Math.imul(h^(h>>>13),1274126177)
  return ((h^(h>>>16))>>>0)/4294967295
}
// Value noise that repeats every SIZE pixels; `cells` must divide SIZE.
function noise(x,y,cells,seed){
  const gx=x/SIZE*cells,gy=y/SIZE*cells,x0=Math.floor(gx),y0=Math.floor(gy)
  const ease=t=>t*t*(3-2*t),u=ease(gx-x0),v=ease(gy-y0)
  const at=(i,j)=>hash((x0+i)%cells,(y0+j)%cells,seed)
  const top=at(0,0)+(at(1,0)-at(0,0))*u,low=at(0,1)+(at(1,1)-at(0,1))*u
  return top+(low-top)*v
}
// `shade` returns −1 (dark) to 1 (light).
function tile(shade){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=SIZE
  const g=canvas.getContext('2d'),image=g.createImageData(SIZE,SIZE)
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const s=shade(x,y),i=(y*SIZE+x)*4,tone=s>0?255:0
    image.data[i]=image.data[i+1]=tone;image.data[i+2]=s>0?225:0
    image.data[i+3]=Math.min(1,Math.abs(s))*255
  }
  g.putImageData(image,0,0)
  return 'url("'+canvas.toDataURL('image/png')+'")'
}
// Cotton duck: threads two pixels wide, over and under, each a little uneven.
const weave=(x,y)=>{
  const across=x>>1,down=y>>1,over=(across+down)&1
  const thread=over?hash(across,0,3):hash(0,down,4)
  return (over?.1:-.12)+(thread-.5)*.16+(noise(x,y,4,9)-.5)*.16
}
// Laid paper: faint ribs, speckled fibre and an old damp stain.
const paper=(x,y)=>(hash(x,y,21)-.5)*.05+(y%4===0?-.018:0)+(hash(x>>2,y,22)>.985?-.09:0)-Math.max(0,noise(x,y,4,23)-.62)*.2
// Leather: pebbles, with dark creases between them.
const leather=(x,y)=>{
  const pebble=noise(x,y,32,31)*.6+noise(x,y,64,32)*.4
  return (pebble-.52)*.5-(Math.abs(noise(x,y,16,33)-.5)<.035?.16:0)
}
try{
  const root=document.documentElement.style
  for(const [name,shade] of Object.entries({weave,paper,leather}))root.setProperty('--'+name,tile(shade))
}catch{}
})()
