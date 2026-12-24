// Reproduce the classroom model with node scripts/bake/train-vision.mjs
import {writeFileSync} from 'node:fs';
let seed=733;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
const array=n=>new Float64Array(n);
function layer(size,channels,count){
  const width=size-2, side=width>>1, n=channels*9;
  const weights=array(count*n).map(()=> (random()-.5)*Math.sqrt(24/n));
  const output=array(side*side*count), winners=new Int32Array(output.length);
  const offsets=Array.from({length:n},(_,i)=>Math.floor(i/9)*size*size+Math.floor(i%9/3)*size+i%3);
  let input;
  function forward(x){
    input=x;
    output.fill(0);
    for(let f=0;f<count;f++)for(let y=0;y<side*2;y++)for(let u=0;u<side*2;u++){
      let sum=0, pos=y*size+u, j=(f*side+(y>>1))*side+(u>>1);
      for(let k=0;k<n;k++)sum+=x[pos+offsets[k]]*weights[f*n+k];
      if(sum>output[j]){output[j]=sum;winners[j]=pos}
    }
    return output;
  }
  function backward(d,rate){
    const dx=array(input.length),dw=array(weights.length);
    for(let j=0;j<d.length;j++)if(output[j]){
      const base=Math.floor(j/(side*side))*n;
      for(let k=0;k<n;k++){
        const i=winners[j]+offsets[k];
        dx[i]+=weights[base+k]*d[j];
        dw[base+k]+=input[i]*d[j];
      }
    }
    for(let k=0;k<dw.length;k++)weights[k]-=rate*dw[k];
    return dx;
  }
  return {forward,backward,weights};
}
const a=layer(24,1,8),b=layer(11,8,12),dense=array(192*3).map(()=>random()*.1-.05);
let hits=0;
for(let t=0;t<21000;t++){
  const label=t%3,r=6+random()*4,cx=12+random()*4-2,cy=12+random()*4-2;
  const x=array(576).map((_,i)=>{
    const u=Math.abs(i%24+.5-cx)/r,v=(Math.floor(i/24)+.5-cy)/r;
    const inside=[u*u+v*v<=1,Math.max(u,Math.abs(v))<=1, v<=1&&2*u<=v+1][label];
    return inside?.65+random()*.35:random()*.12;
  });
  const h=b.forward(a.forward(x)), p=array(3);
  for(let i=0;i<3;i++)for(let j=0;j<192;j++)p[i]+=h[j]*dense[i*192+j];
  if(t>=20000){hits+=p[label]===Math.max(...p);continue}
  const ex=p.map(z=>Math.exp(z-Math.max(...p))),sum=ex.reduce((a,b)=>a+b);
  const dh=array(192),rate=.003*(1-t/22000);
  for(let i=0;i<3;i++)for(let j=0;j<192;j++){
    const d=ex[i]/sum-(i===label?1:0);
    dh[j]+=dense[i*192+j]*d;
    dense[i*192+j]-=rate*d*h[j];
  }
  a.backward(b.backward(dh,rate),rate);
}
console.log(hits,'/ 1000');
writeFileSync('assets/js/lessons/vision-weights.mjs','export default '+JSON.stringify([a.weights,b.weights,dense].map(w=>Array.from(w,z=>+z.toFixed(6))))+';\n');
