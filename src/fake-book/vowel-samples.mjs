import {vocalBank} from './rhythm-sounds.mjs';

const loops=new WeakMap();
let personal=null;
export function useVowel(sample){ personal=sample; }
export function hasVowel(){ return !!personal; }

function normalize(data,rate,hz){
  const dc=data.reduce((sum,x)=>sum+x,0)/data.length;
  const rms=Math.sqrt(data.reduce((sum,x)=>sum+(x-dc)**2,0)/data.length);
  if(!(rms>.001)) throw Error('The vowel is too quiet.');
  for(let i=0;i<data.length;i++) data[i]=(data[i]-dc)*.048/rms;
  return {data,rate,hz};
}

// Find a stable pitch in the center of a single sung note. Work on a short
// downsampled excerpt, then crossfade matching cycles at the loop seam.
export function analyzeVowel(buffer){
  if(buffer.duration<.4 || buffer.duration>12) throw Error('Choose a sustained vowel lasting 0.4 to 12 seconds.');
  const source=buffer.getChannelData(0);
  const stride=Math.max(1,Math.floor(buffer.sampleRate/12000));
  const rate=buffer.sampleRate/stride;
  const length=Math.floor(.36*rate), start=Math.floor((source.length-length*stride)/2);
  const x=new Float32Array(length);
  for(let i=0;i<length;i++){
    for(let j=0;j<stride;j++) x[i]+=source[start+i*stride+j]/stride;
  }
  normalize(x,rate,1);
  const max=Math.ceil(rate/70), scores=[];
  for(let lag=0;lag<=max+1;lag++){
    let dot=0,power=0;
    for(let i=0;i<length-max-1;i++){
      const a=x[i],b=x[i+lag];
      dot+=a*b;
      power+=a*a+b*b;
    }
    scores.push(2*dot/power);
  }
  let best=0;
  for(let i=Math.floor(rate/950);i<=max;i++){
    if(scores[i]>=scores[i-1] && scores[i]>scores[i+1] &&
       (!best || scores[i]>scores[best]+.055)) best=i;
  }
  if(!best || scores[best]<.72) throw Error('No steady pitch found. Try one clear Ah or Ooh without accompaniment.');
  const [a,b,c]=scores.slice(best-1,best+2);
  const period=best+.5*(a-c)/(a-2*b+c);
  const cycles=Math.floor(.24*rate/period);
  const n=Math.round(cycles*period), fade=Math.round(.06*rate);
  const data=x.slice(0,n);
  for(let i=0;i<fade;i++){
    const weight=.5-.5*Math.cos(Math.PI*i/fade);
    data[i]=x[n+i]*(1-weight)+x[i]*weight;
  }
  return normalize(data,rate,cycles*rate/n);
}

function bankLoop(bank,id){
  const sample=bank.get(id);
  if(!sample) return null;
  if(!loops.has(sample)){
    const {buffer,lo,hi,pitch,correction}=sample;
    const rate=buffer.sampleRate;
    const data=buffer.getChannelData(0).slice(Math.round(lo*rate),Math.round(hi*rate));
    const hz=440*2**((pitch-69-correction/100)/12);
    loops.set(sample,normalize(data,rate,hz));
  }
  return loops.get(sample);
}

export function vowelLayer(ctx,midi,opts){
  const mix=(opts.singerSample ?? 35)/100;
  if(!mix || ['robot','vintage'].includes(opts.singerVoice)) return null;
  if(personal) return {ah:personal,oo:personal,mix};
  if(library && opts.singerBank!=='legacy') return humanLayer(midi,opts,mix);
  const bank=vocalBank(ctx);
  if(!bank) return null;
  const ah=bankLoop(bank,midi<69?2:midi<79?0:1);
  const oo=bankLoop(bank,midi<56?11:13);
  return ah && oo ? {ah,oo,mix} : null;
}

// VocalSet long straight tones. Each pair covers the lower and upper octave.
const pairs={warm:['m8','f8'],balanced:['m1','f5'],bright:['m2','f1']};
const profiles={bass:'warm',alto:'warm',tenor:'bright',soprano:'bright',child:'bright'};
export const vowelKeys={A:'a',a:'a',U:'a',V:'a',R:'e',e:'e',i:'i',I:'i',o:'o',O:'o',W:'u',u:'u'};
let library,loading;
export function libraryReady(){return !!library;}
export function decodeLibrary({voices}){
  const decoded={};
  for(const id of Object.values(pairs).flat()){
    const row=decoded[id]={};
    for(const key of 'aeiou'){
      const {hz,rate,pcm}=voices[id][key];
      const bytes=atob(pcm);
      if(!(hz>220 && hz<600 && rate===14700 && bytes.length>=6000 && bytes.length%2===0))
        throw Error('Invalid vowel recording');
      const data=new Float32Array(bytes.length/2);
      for(let i=0;i<data.length;i++){
        const n=bytes.charCodeAt(2*i)+256*bytes.charCodeAt(2*i+1);
        data[i]=(n>=32768?n-65536:n)/32768;
      }
      row[key]={data,rate,hz,step:rate/hz};
    }
  }
  return decoded;
}
export function prepareLibrary(){
  if(library) return;
  if(!loading){
    const url=new URL('../../../assets/audio/instruments/vocalset/vowels.json',document.baseURI);
    loading=fetch(url).then(r=>{
      if(!r.ok) throw Error('VocalSet unavailable');
      return r.json();
    }).then(json=>{library=decodeLibrary(json);}).catch(()=>{}).finally(()=>{loading=null;});
  }
  return loading;
}

function readLoop(clip,cycles){
  const data=clip.data, index=(cycles*clip.step)%data.length;
  const i=Math.floor(index);
  return data[i]+(data[i+1===data.length?0:i+1]-data[i])*(index-i);
}
function humanLayer(midi,opts,mix){
  const pair=pairs[opts.singerBank] || pairs[profiles[opts.singerVoice]] || pairs.balanced;
  const low=library[pair[0]],high=library[pair[1]];
  const f=Math.min(1,Math.max(0,(midi-61)/10));
  const upper=f*f*(3-2*f);
  const range=Math.max(60-midi,midi-72,0);
  const amount=mix*.72*Math.max(0,Math.min(1,(24-range)/13));
  return {mix,amount,low,high,upper,keys:vowelKeys,read:readLoop,
    dynamics:(opts.singerDynamics ?? 55)/100, strength:(opts.singerStrength ?? 50)/100};
}
