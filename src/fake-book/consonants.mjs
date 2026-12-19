// Separate, locally hosted CC BY-SA recordings. Keep synthesis available offline.
let clips,pending;
export function prepareConsonants(){
  if(clips) return;
  if(!pending){
    const url=new URL('../../../assets/audio/instruments/consonants/edges.json',document.baseURI);
    pending=fetch(url).then(r=>r.json()).then(bank=>{
      if(bank.rate!==8000) throw Error('Unexpected speech sample rate');
      const decoded={};
      for(const key of 'stfT'){
        decoded[key]=bank.clips[key].map(({pcm})=>Float32Array.from(pcm,x=>x/32));
      }
      clips=decoded;
    }).catch(()=>{}).finally(()=>{pending=null;});
  }
  return pending;
}
export function consonantLayer(opts,index){
  if(!clips || !opts.singerConsonants || ['robot','vintage'].includes(opts.singerVoice)) return null;
  const part=opts.singerPart || 0;
  return {clips,variant:(index+part)&1,amount:opts.singerConsonants/100*(part?.55:1)};
}
