export function randomSource(seed) {
  return () => (seed=seed*16807%2147483647)/2147483647;
}
export const shapes=['Ring','Star','Diamond','Cross','Heart'];
const templates=shapes.map((_,index)=>Array.from({length:256},(_,i)=>{
  const x=i%16-7.5,y=Math.floor(i/16)-7.5,r=Math.hypot(x,y);
  const heart=(x/5.3)**2+(y/5.3)**2-1;
  const on=[
    r>4 && r<7,
    r<5+2.6*Math.cos(5*(Math.atan2(y,x)+Math.PI/2)),
    Math.abs(x)+Math.abs(y)<8,
    Math.min(Math.abs(x),Math.abs(y))<2 && r<7,
    heart**3+(x/5.3)**2*(y/5.3)**3<0
  ];
  return on[index]?1:-1;
}));
const known=templates.slice(0,4);

// A finite empirical prior gives an analytic conditional mean for Gaussian corruption.
export function diffuse(index,level,seed) {
  const random=randomSource(seed);
  const theta=index===5?Math.PI/2:Math.asin(level);
  const normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
  let pixels=Array.from({length:256},(_,i)=>Math.cos(theta)*(templates[index]?.[i]??0)+Math.sin(theta)*normal());
  const frames=[];
  for(let step=0;step<=32;step++){
    const angle=theta*(1-(step/32)**2);
    const a=angle===Math.PI/2?0:Math.cos(angle),s=Math.sin(angle);
    // Equal template norms cancel the quadratic term in the log likelihood.
    const logits=known.map(t=>t.reduce((sum,v,i)=>sum+v*pixels[i],0)*a/Math.max(1e-8,s*s));
    const weights=logits.map(z=>Math.exp(z-Math.max(...logits)));
    const sum=weights.reduce((x,y)=>x+y);
    const probs=weights.map(v=>v/sum);
    const estimate=pixels.map((_,i)=>known.reduce((v,t,j)=>v+t[i]*probs[j],0));
    frames.push({pixels,estimate,probs});

    if(step===32) break;
    const next=theta*(1-((step+1)/32)**2);
    pixels=estimate.map((v,i)=>Math.cos(next)*v+Math.sin(next)*(pixels[i]-a*v)/s);
  }
  return frames;
}

export const pitches='CDEFGAB';
export function compose(notes,temperature,seed) {
  const random=randomSource(seed);
  const transitions=new Map();
  for(let i=0;i<notes.length;i++){
    const next=notes[(i+1)%notes.length];
    if(!transitions.has(notes[i])) transitions.set(notes[i],new Map());
    const row=transitions.get(notes[i]);
    row.set(next,(row.get(next)||0)+1);
  }
  const result=[];
  let note=notes[0];
  for(let i=0;i<16;i++){
    const options=[...transitions.get(note)].map(([pitch,n])=>({pitch,p:n**(1/temperature)}));
    const total=options.reduce((sum,v)=>sum+v.p,0);
    for(const option of options) option.p/=total;
    result.push({note,options});
    let dart=random();
    note=(options.find(o=>(dart-=o.p)<=0)||options.at(-1)).pitch;
  }
  return result;
}
export const tones=[[1,.32,.16,.06],[1,.08,.04,.01],[1,.65,.42,.27]];
export function wave(phase,tone) {
  const h=tones[tone];
  return (Math.sin(phase)+h[1]*Math.sin(phase*2)+h[2]*Math.sin(phase*3)+h[3]*Math.sin(phase*4))/2.4;
}
export function wav(notes,bpm,tone) {
  const rate=24000, beat=30/bpm;
  const size=Math.ceil((notes.length*beat+.18)*rate);
  const samples=new Float32Array(size);
  notes.forEach((note,i)=>{
    const hz=440*2**(([-9,-7,-5,-4,-2,0,2][pitches.indexOf(note)])/12);
    const offset=Math.floor(i*beat*rate);
    for(let j=0;j<(beat+.17)*rate;j++){
      const t=j/rate;
      const env=Math.min(1,t/.012)*Math.exp(-[3,.8,8][tone]*t)*Math.max(0,1-Math.max(0,t-beat+.02)/.18)**2;
      samples[offset+j]+=.6*env*wave(2*Math.PI*hz*t,tone);
    }
  });
  const view=new DataView(new ArrayBuffer(44+2*size));
  const tag=(offset,text)=>[...text].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
  tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data');
  for(const [offset,value] of [[4,36+2*size],[16,16],[24,rate],[28,2*rate],[40,2*size]]) view.setUint32(offset,value,true);
  for(const [offset,value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(offset,value,true);
  samples.forEach((v,i)=>view.setInt16(44+2*i,Math.max(-1,Math.min(1,v))*32767,true));
  return view.buffer;
}
