// Sample IDs from the bundled SONiVOX GM bank, programs 32 and percussion 0/40.
// Read only the required PCM regions. No separate AudioContext or output bus.
const cache = new WeakMap(), pending = new WeakMap();
export function upright(opts) {
  return opts.bassTone === 'upright' || (opts.bassTone !== 'electric' && !!opts.style && opts.style !== 'rock');
}
export function percussion(name, opts) {
  const brushes = opts.kitTone === 'brushes' || (opts.kitTone !== 'sticks' && opts.style === 'ballad');
  if (brushes && name === 'ride') return 'sweep';
  if (brushes && ['rim','snare'].includes(name)) return 'tap';
  if (brushes && name === 'hat' && ['rock','bossa','jig'].includes(opts.style)) return 'sweep';
  return name;
}
// SONiVOX programs 52 (Choir Aahs) and 53 (Voice Oohs).
const rhythmIds=[6,7,18,23,30,33,100,181];
const vocalIds=[0,1,2,11,13];
export function vocalBank(ctx){ return cache.get(ctx); }
export function readBank(ctx, bytes, ids=rhythmIds) {
  const view = new DataView(bytes);
  const word = i => view.getUint32(i,true);
  function chunk(start,end,key) {
    for (let i=start;i+8<=end;) {
      const size=word(i+4), next=i+8+size;
      if(next>end) throw Error('Incomplete soundfont');
      if(view.getUint32(i)===key) return i+8;
      if(view.getUint32(i)===0x4c495354) {
        const found=chunk(i+12,next,key);
        if(found) return found;
      }
      i=next+(size%2);
    }
  }
  const pcm=chunk(12,bytes.byteLength,0x736d706c), headers=chunk(12,bytes.byteLength,0x73686472);
  if(!pcm || !headers || word(headers-4)!==183*46) throw Error('Unexpected SONiVOX bank');
  const bank = new Map();
  for(const id of ids) {
    const h=headers+46*id+20, start=word(h), rate=word(h+16);
    const length=Math.min(word(h+4)-start,rate);
    const buffer=ctx.createBuffer(1,length,rate), data=buffer.getChannelData(0);
    for(let i=0;i<length;i++) data[i]=view.getInt16(pcm+(start+i)*2,true)/32768;
    bank.set(id,{buffer,lo:(word(h+8)-start)/rate,hi:(word(h+12)-start)/rate,
      pitch:view.getUint8(h+20), correction:view.getInt8(h+21)});
  }
  return bank;
}
export function prepareRhythm(ctx) {
  if(cache.has(ctx)) return;
  if (pending.has(ctx)) return pending.get(ctx);
  const load = fetch(new URL('../../../assets/vendor/alphatab/soundfont/sonivox.sf2',document.baseURI))
    .then(r=>{if(!r.ok) throw Error('Soundfont unavailable'); return r.arrayBuffer();})
    .then(bytes=>cache.set(ctx,readBank(ctx,bytes,[...rhythmIds,...vocalIds]))).catch(()=>cache.delete(ctx)).finally(()=>pending.delete(ctx));
  pending.set(ctx,load);
  return load;
}

// Sample, semitone offset, peak trim, decay in seconds.
const hits = {
  kick:[100,-12,1,.08], rim:[23,2,.58,.06], snare:[18,2,.76,.10],
  ride:[6,0,.46,.42], hat:[7,0,.52,.045], tap:[181,0,.92,.065], sweep:[181,-2,.68,.20]
};
export function rhythmVoice(ctx,out,name,t,velocity,track,pitch,duration,stroke=0) {
  const bass=name==='upright', bank=cache.get(ctx);
  if(!bank || (!bass && !Object.hasOwn(hits,name))) return false;
  const [id,offset,trim,decay]=bass ? [pitch<=48?30:33,0,.94,.42] : hits[name];
  const sample=bank.get(id), source=ctx.createBufferSource(), gain=ctx.createGain();
  source.buffer=sample.buffer;
  source.playbackRate.value=2**((bass ? pitch-sample.pitch+sample.correction/100 : offset+stroke*.17)/12);
  if(bass || name==='ride') {
    source.loop=true; source.loopStart=sample.lo; source.loopEnd=sample.hi;
  }
  const attack=name==='sweep'?.045:name==='tap'?.009:.002;
  const peak=Math.max(.0001,velocity*trim), end=t+(bass?Math.max(.06,duration*.89):decay*4);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(peak,t+attack);
  gain.gain.setTargetAtTime(0,t+attack,decay);
  gain.gain.setTargetAtTime(0,end,.022);
  source.connect(gain); gain.connect(out);
  track(gain,[source],bass?1:0);
  source.start(t); source.stop(end+.12);
  return true;
}
