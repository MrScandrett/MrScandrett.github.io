// A classroom arrangement of Harry Dacre's 1892 chorus in C, 3/4.
// Each entry is a lyric fragment, MIDI note, quarter-note count and phone sequence.
// An underscore attaches a syllable to the previous word.
window.DaisyBell = (() => {
  const lines = [
    'Dai:55:3:d.e.I _sy,:52:3:z.i Dai:48:3:d.e.I _sy,:43:3:z.i',
    'give:45:1:g.I.v me:47:1:m.i your:48:1:y.o.r an:45:2:a.n _swer,:48:1:s.R do!:43:6:d.u',
    "I’m:50:3:A.I.m half:55:3:h.a.f cra:52:3:k.r.e.I _zy,:48:3:z.i",
    'all:45:1:O.l for:47:1:f.o.r the:48:1:D.U love:50:2:V.v of:52:1:U.v you.:50:5:y.u',
    'It:52:1:I.t won’t:53:2:w.o.n.t be:52:0.5:b.i a:50:0.5:U sty:55:2:s.t.A.I _lish:52:1:l.I.S mar:50:3:m.a.r _riage,:48:2:I.J',
    'I:50:1:A.I can’t:52:2:k.a.n.t af:48:1:U.f _ford:45:2:f.O.r.d a:48:1:U car:45:3:k.a.r _riage.:43:2:I.J',
    'But:43:1:b.V.t you’ll:48:2:y.u.l look:52:1:l.W.k sweet:50:2:s.w.i.t',
    'up:43:1:U _on:48:2:A.n the:52:1:D.U seat:50:2:s.i.t',
    'of:52:1:U.v a:53:1:U bi:55:2:b.A.I _cy:52:1:s.I _cle:48:2:k.U.l built:50:2:b.I.l.t for:43:1:f.o.r two!:48:3:t.u'
  ];
  let beats = 0;
  const notes = lines.flatMap((line,row) => line.split(' ').map(token => {
    const [text,midi,length,phones] = token.split(':');
    const start = beats;
    beats += +length;
    return {text,row,start,end:beats,midi:+midi,phones:phones.split('.')};
  }));
  const vowels = {
    i:[290,2360,3080], I:[410,1990,2590], e:[490,2080,2690], a:[700,1730,2450],
    A:[770,1160,2500], O:[570,870,2400], o:[470,850,2460], u:[300,790,2240],
    W:[450,1040,2240], U:[490,1470,2500], V:[650,1220,2570], R:[480,1340,1690]
  };
  const consonants = {
    r:[375,1190,1580], w:[260,640,2150], y:[260,2320,3020], l:[350,1020,2700],
    N:[260,2050,2760], Z:[340,1820,2550], m:[250,1100,2150], n:[280,1650,2600], z:[320,1710,2700], v:[310,1030,2310],
    D:[340,1470,2460], J:[350,1780,2530], d:[300,1760,2600], b:[250,800,2150], g:[300,1900,2320]
  };
  const hiss = {p:1150,T:5300,Z:2800,s:5500,z:4800,S:3000,J:2600,t:4400,d:3500,k:2100,g:1800,f:3600,v:2700,h:1250,D:3900,b:900};
  const chords = {C:[36,52,55,60],F:[41,53,57,60],G:[31,50,53,59],D:[38,54,57,60]};
  const bars = 'C C C C F F C C G G C C D D G G F G C C C F C G C G C G F C G C'.split(' ');
  const hz = midi => 440*2**((midi-69)/12);
  const rate = 22050, tau = 2*Math.PI;
  // Band-limited glottal excitation table per pitch; three parallel 2-pole
  // resonators interpolate formant center frequencies smoothly across phones.
  const partial=(n,pitch,slope,natural)=>1/(Math.pow(n,slope)*Math.sqrt(1+natural*(n*pitch/3300)**2));
  const BW=[75,100,145];
  // Level of a phone's resonators at this pitch, before its own gain. Harmonics
  // that miss a formant can make one vowel 10 dB weaker than the next.
  function phoneLevel({peaks,weights},pitch,slope,natural,formant){
    let power=0,total=0;
    const filters=peaks.map((peak,j)=>{
      const r=Math.exp(-Math.PI*BW[j]/rate), w0=tau*Math.min(rate*.45,peak*formant)/rate;
      const b=(1-r)*Math.sqrt(Math.max(.01,1-2*r*Math.cos(2*w0)+r*r))*weights[j]*(j===1?-1:1);
      return [b,2*r*Math.cos(w0),-r*r];
    });
    for(let n=1;n*pitch<5400;n++){
      const amp=partial(n,pitch,slope,natural), w=tau*n*pitch/rate;
      let re=0,im=0;
      for(const [b,a1,a2] of filters){
        const x=1-a1*Math.cos(w)-a2*Math.cos(2*w), y=a1*Math.sin(w)+a2*Math.sin(2*w);
        const d=x*x+y*y;
        re+=b*x/d;
        im-=b*y/d;
      }
      total+=amp*amp;
      power+=amp*amp*(re*re+im*im);
    }
    return Math.sqrt(power/total);
  }
  function glottalTable(pitch,slope=.9,natural=0) {
    const table = new Float32Array(512);
    let power = 0;
    for (let n = 1; n * pitch < 5400; n++) {
      // Ease the upper partials down as the glottis closes. The phase lag
      // keeps the harmonics from all peaking together on the same sample.
      const ratio=n*pitch/3300;
      const amp=partial(n,pitch,slope,natural);
      const lag=natural*Math.atan(ratio);
      power += amp * amp;
      for (let i = 0; i < 512; i++) table[i] += amp * Math.sin(tau * n * i / 512 - lag);
    }
    const scale = 1 / Math.sqrt(power || 1);
    for (let i = 0; i < 512; i++) table[i] *= scale;
    return table;
  }

  function phoneSpec(phone) {
    const peaks = vowels[phone] || consonants[phone] || null;
    if (vowels[phone]) return { peaks, weights: [1, 0.60, 0.28], gain: 1.0, isVowel: true };
    if ('mnN'.includes(phone)) return { peaks, weights: [1, 0.10, 0.05], gain: 0.55, isVowel: false };
    if ('wylr'.includes(phone)) return { peaks, weights: [1, 0.55, 0.25], gain: 0.78, isVowel: false };
    if (peaks) return { peaks, weights: [1, 0.45, 0.20], gain: 0.32, isVowel: false };
    return { peaks: null, weights: [1, 0.5, 0.2], gain: 0, isVowel: false };
  }

  function render(bpm,modern,score,vibratoDepth=1,voiceParams={}) {
    const {formant=1,slope,airiness=0,speed=5.4,drift=0,previous,glideTime=0}=voiceParams;
    const {joinIn=0,joinOut=0,phraseTime=0,style}=voiceParams;
    const {natural=0,character=0,carry}=voiceParams;
    const link=natural && carry ? Math.min(1,joinIn*natural*1.8) : 0;
    const attackFrames=150*(1-.88*joinIn)*(style?.attack ?? 1);
    const releaseFrames=(modern?340:550)*(1-.91*joinOut);
    const sequence = score || notes;
    const duration = sequence[sequence.length-1].end;
    const beat=60/bpm, length=Math.ceil(duration*beat*rate);
    const tracks=Array.from({length:4},()=>new Float32Array(length));
    const [tone,voiced,edges,music]=tracks, cues=[];
    // Fake Book supplies deEss. Leave the standalone demonstration unchanged.
    const {deEss=0,noiseSeed=1961}=voiceParams;
    const samples=voiceParams.samples;
    let cycles=carry?.cycles ?? 0;
    const human=samples?.keys ? samples : null;
    let sampleLow=carry?.sampleLow ?? 0;
    function vowelAt(bank,key){
      if(!bank.upper) return bank.read(bank.low[key],cycles);
      if(bank.upper===1) return bank.read(bank.high[key],cycles);
      const low=bank.read(bank.low[key],cycles);
      return low+(bank.read(bank.high[key],cycles)-low)*bank.upper;
    }
    let phase=carry?.phase ?? 0, seed=noiseSeed, breathLow=0;
    const z1=new Float64Array(3), z2=new Float64Array(3);
    const a1=new Float64Array(3), a2=new Float64Array(3), b0=new Float64Array(3), w=new Float64Array(3);
    if(link){
      z1.set(carry.z1);
      z2.set(carry.z2);
    }
    let lastPeaks=[500,1500,2500], lastGain=0;
    const sample=b=>Math.round(b*beat*rate);
    sequence.forEach(({start,end,midi,phones},index)=>{
      const pitch=hz(midi), first=sample(start), size=sample(end)-first;
      const vowelCount=phones.filter(p=>vowels[p]).length;
      // Reserve a vowel core at quick tempos. Stops are shorter than nasals and fricatives.
      const articulation=voiceParams.articulation;
      const lengths=phones.map((p,i)=>vowels[p]?0:rate*
        (voiceParams.linkVowel && i===phones.length-1 ? 1-.32*joinOut : 1)*(articulation
        ? articulation*('ptkdbg'.includes(p)?.044:'rlwmnNy'.includes(p)?.059:.074)
        : .078));
      const edgeTotal=lengths.reduce((sum,n)=>sum+n,0);
      const scale=Math.min(1,size*.52/Math.max(1,edgeTotal));
      const sustain=size-edgeTotal*scale;
      // Locate the voiced span after allocating consonants. Keep every gesture
      // inside the note, even at pickup speed or on a multi-note syllable.
      let onset=0,offset=size;
      if(style && vowelCount){
        for(let j=0;lengths[j];j++) onset+=lengths[j]*scale;
        for(let j=lengths.length-1;lengths[j];j--) offset-=lengths[j]*scale;
      }
      const span=Math.max(1,offset-onset);
      const bendFrames=Math.min(span*.4,rate*.12);
      const bendScale=Math.min(1,span/(rate*.25));
      const scoop=style?.scoop ? (2**(-style.scoop/1200)-1)*bendScale : 0;
      const fall=style?.fall ? (2**(-style.fall/1200)-1)*bendScale : 0;
      const swell=(style?.swell ?? 0)*Math.min(1,span/(rate*.55));
      const release=vowelCount>1 ? Math.min(.3*sustain,articulation?.105*rate:Infinity) : 0;
      let cursor=0, vowelIndex=0;
      const table=glottalTable(pitch,slope,natural);
      const approach=previous == null ? 0 : hz(previous)-pitch;
      const specs=phones.map(phoneSpec);
      // Even out the words without flattening every natural difference.
      if(voiceParams.balance) for(const spec of specs) if(spec.peaks){
        const level=phoneLevel(spec,pitch,slope,natural,formant);
        spec.gain*=Math.max(.35,Math.min(3.5,(.32/level)**voiceParams.balance));
      }
      lastGain=specs.at(-1).gain;
      phones.forEach((phone,j)=>{
        const currSpec=specs[j], prevSpec=j ? specs[j-1] : link ? {...phoneSpec(carry.phone),gain:carry.gain} : currSpec;
        const vowel=currSpec.isVowel, wasVowel=prevSpec.isVowel;
        const from=Math.round(cursor);
        if(!vowel) cursor+=lengths[j]*scale;
        else if(vowelCount>2) cursor+=sustain/vowelCount;
        else cursor+=vowelIndex++===0?sustain-release:release;
        const to=Math.round(cursor);
        cues.push({beat:(first+from)/(rate*beat),index,phone});
        const startPeaks=prevSpec.peaks || currSpec.peaks || lastPeaks;
        const endPeaks=currSpec.peaks || startPeaks;
        lastPeaks=endPeaks;
        const baseGlide=articulation && !vowel ? .012 : modern?(vowel && wasVowel?.09:.062):.016;
        const transition=link && !j ? .012+.054*link : baseGlide;
        const glide=Math.max(1,Math.min((to-from)*.75,rate*transition));
        const isStop='ptdkgb'.includes(phone), isAffricate=phone==='J';
        const closureEnd=isStop?0.42:isAffricate?0.22:0;
        const segLen=Math.max(1,to-from);
        // Keep the lyric resonators dominant for front vowels. Use a shorter
        // blend at extreme transpositions to avoid a sped-up choir sound.
        const key=human?.keys[phone];
        const priorBank=j?human:link?carry?.bank:null;
        const priorKey=priorBank?.keys[j?phones[j-1]:carry?.phone];
        const connectedOut=j+1<phones.length ? !!vowels[phones[j+1]] : voiceParams.carryOut;
        const clip=!human && samples && vowel ? ('uoOW'.includes(phone)?samples.oo:samples.ah) : null;
        const step=clip ? clip.rate/clip.hz : 0;
        const distance=clip ? Math.abs(12*Math.log2(pitch/clip.hz)) : 0;
        const blend=clip ? samples.mix*.72*('iIeR'.includes(phone)?.48:1)*
          Math.min(1,Math.max(0,(24-distance)/13)) : 0;
        const fadeFrames=Math.max(1,Math.min(segLen*.4,rate*.023));
        let y1=0,y2=0, voiceGain=currSpec.gain;
        // Tame the frication source before mixing so vowels retain their upper harmonics.
        // Stops, f, th and h are already quiet. Softening them hides the word.
        const sibilant='szSZJ'.includes(phone);
        const amount=deEss*(sibilant?1:isStop?.25:.15);
        const noiseLevel=('szStkJ'.includes(phone)?.062:.032)*10**(-12*amount/20);
        const coeff=1.56*Math.cos(tau*(hiss[phone]||0)*(1-.14*amount)/rate);
        // Consonants keep their original speech rate independently of sung pitch.
        const speech=voiceParams.consonantAudio;
        const take=speech?.clips[phone]?.[speech.variant];
        const burstStart=Math.round(closureEnd*segLen);
        const speechStep=8000/rate;
        const speechStart=take&&!isStop?Math.max(0,(take.length-speechStep*segLen)*.5):0;
        let smoothNoise=0,flutter=0,pressure=1,vibratoOffset=0;
        const bridgeIn=link && !j ? link : 0;
        const bridgeOut=voiceParams.carryOut && vowel && j===phones.length-1 ? Math.min(1,natural*joinOut*1.8) : 0;
        const attack=attackFrames*(1-.82*bridgeIn);
        const releaseTime=releaseFrames*(1-.86*bridgeOut);
        for(let k=from;k<to;k++){
          const t=k/rate, pos=first+k, local=k-from;
          const mix=Math.min(1,local/glide);
          const s=modern?mix*mix*(3-2*mix):mix;
          if(natural || (local&31)===0) voiceGain=prevSpec.gain+(currSpec.gain-prevSpec.gain)*s;
          if((local&31)===0){
            // Gentle, repeatable changes in breath pressure and vowel shape.
            // Use phrase time so the motion continues across pitches.
            let shape=0;
            if(natural){
              const clock=t+phraseTime;
              const slow=Math.sin(6.7*clock+character);
              const fast=Math.sin(14.3*clock+character*2.2);
              shape=natural*(.009*slow+.004*fast);
              pressure=1+natural*(.033*slow+.015*fast);
              flutter=natural*(.00092*fast+.0005*Math.sin(31*clock+character));
              vibratoOffset=natural*(.21*slow+.05*fast);
            }
            for(let jRes=0;jRes<3;jRes++){
              const fc=startPeaks[jRes]+(endPeaks[jRes]-startPeaks[jRes])*s;
              const r=Math.exp(-Math.PI*BW[jRes]/rate);
              const w0=tau*Math.min(rate*.45,fc*formant*(1+shape/(1+jRes)))/rate;
              a1[jRes]=2*r*Math.cos(w0);
              a2[jRes]=-r*r;
              b0[jRes]=(1-r)*Math.sqrt(Math.max(0.01,1-2*r*Math.cos(2*w0)+r*r));
              w[jRes]=prevSpec.weights[jRes]+(currSpec.weights[jRes]-prevSpec.weights[jRes])*s;
            }
          }
          let bend=0,weight=1;
          if(vowel && k>=onset && k<offset){
            if(scoop && k-onset<bendFrames) bend=scoop*(1-(k-onset)/bendFrames)**2;
            if(fall && offset-k<bendFrames) bend=fall*(1-(offset-k)/bendFrames)**2;
            if(swell) weight+=swell*Math.sin(Math.PI*(k-onset)/span);
          }
          const age=t+phraseTime*joinIn-(style?.delay ?? 0);
          const vibrato=modern ? .009*vibratoDepth*Math.sin(tau*speed*(t+phraseTime)+vibratoOffset)*Math.max(0,Math.min(1,age*4)) : 0;
          const slide=modern && index ? (hz(sequence[index-1].midi)-pitch)*Math.max(0,1-t/.065):0;
          const increment=(pitch*(1+bend+vibrato+flutter+drift*Math.sin(17*t+midi))+slide+(glideTime ? approach*Math.max(0,1-t/glideTime)**2 : 0))/rate;
          phase=(phase+increment)%1;
          if(samples) cycles+=increment;
          const u=phase*512, a=Math.floor(u), b=(a+1)&511;
          let exc=table[a]+(table[b]-table[a])*(u-a);
          if(airiness){
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            const airSample=seed/2147483648-1;
            breathLow+=.52*(airSample-breathLow);
            exc+=airiness*(airSample+deEss*(breathLow-airSample));
          }
          const y0=b0[0]*exc+a1[0]*z1[0]+a2[0]*z2[0]; z2[0]=z1[0]; z1[0]=y0;
          const yR1=b0[1]*exc+a1[1]*z1[1]+a2[1]*z2[1]; z2[1]=z1[1]; z1[1]=yR1;
          const yR2=b0[2]*exc+a1[2]*z1[2]+a2[2]*z2[2]; z2[2]=z1[2]; z1[2]=yR2;
          const sum=w[0]*y0-w[1]*yR1+w[2]*yR2;
          const envelope=weight*pressure*Math.min(1,k/attack,(size-k)/releaseTime);
          const progress=local/segLen;
          const closureScale=closureEnd>0
            ?(progress<closureEnd?('dbgJ'.includes(phone)?0.24:0.03):Math.min(1,0.24+(progress-closureEnd)*14))
            :1;
          const voice=.175*envelope*voiceGain*closureScale*sum;
          tone[pos]=.14*envelope*Math.sin(tau*phase);
          // Crossfade at phone boundaries so soloing either stem avoids clicks.
          const vowelShare=(wasVowel?1-mix:0)+(vowel?mix:0);
          voiced[pos]=voice*vowelShare;
          if(key && human.amount){
            // Match the formant glide instead of fading the recording to silence
            // between vowels. Keep the prior register through a connected attack.
            let pcm=vowelAt(human,key);
            if(priorKey && s<1){
              const previous=vowelAt(priorBank,priorKey);
              pcm=previous+(pcm-previous)*s;
            }
            const ramp=Math.min(1,priorKey?1:local/fadeFrames,connectedOut?1:(segLen-local)/fadeFrames);
            const wet=human.amount*ramp*ramp*(3-2*ramp);
            const position=(voiceParams.phrasePosition ?? 0)+(voiceParams.phraseFraction ?? 1)*k/size;
            const intensity=Math.max(-1,Math.min(1,2*human.strength-1+
              human.dynamics*.55*(Math.sin(Math.PI*position)-.5)));
            sampleLow+=.26*(pcm-sampleLow);
            // Apply effort to the combined vowel so phase cancellation between
            // the recording and resonators cannot invert the volume contour.
            pcm+=.38*intensity*(pcm-sampleLow);
            voiced[pos]+=wet*(pcm*envelope*vowelShare-.55*voiced[pos]);
            voiced[pos]*=1+.32*wet*intensity;
          }else if(blend){
            // Both sources follow exactly the same pitch bends and vibrato.
            const data=clip.data;
            const read=(cycles*step)%data.length;
            const i=Math.floor(read), next=i+1===data.length?0:i+1;
            const pcm=data[i]+(data[next]-data[i])*(read-i);
            const ramp=Math.min(1,local/fadeFrames,(segLen-local)/fadeFrames);
            const wet=blend*ramp*ramp*(3-2*ramp);
            voiced[pos]+=wet*(pcm*envelope*vowelShare-.55*voiced[pos]);
          }
          edges[pos]=voice*(1-vowelShare);
          if(hiss[phone]){
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            const noise=seed/2147483648-1;
            const value=noise+coeff*y1-.6084*y2;
            let air;
            if(progress<closureEnd) air=0;
            else if(isStop){
              const rel=(progress-closureEnd)/(1-closureEnd);
              const ramp=Math.min(1,rel*20/(1+3*amount));
              air=Math.exp(-rel*4.5)*ramp*(1-amount*rel);
            } else if(isAffricate){
              const rel=(progress-closureEnd)/(1-closureEnd);
              air=Math.sin(Math.PI*rel);
            } else {
              air=Math.sin(Math.PI*progress);
            }
            let burst=value-y2;
            if(take && local>=burstStart){
              const limit=take.length-1;
              const raw=(speechStart+(local-burstStart)*speechStep)%(2*limit);
              const cursor=raw<=limit?raw:2*limit-raw;
              const left=Math.min(take.length-1,Math.floor(cursor));
              const sample=take[left]+((take[left+1]??0)-take[left])*(cursor-left);
              burst+=(sample*.88-burst)*speech.amount;
            }
            smoothNoise+=(1-.52*amount)*(burst-smoothNoise);
            edges[pos]+=(amount?smoothNoise:burst)*air*noiseLevel*envelope;
            y2=y1; y1=value;
          }
        }
      });
    });
    // Bass on beat one, two short chord pulses on beats two and three.
    for(let beatIndex=0;!score && beatIndex<beats;beatIndex++) {
      const chord=chords[bars[Math.floor(beatIndex/3)]];
      const bass=beatIndex%3===0;
      for(const note of bass?chord.slice(0,1):chord.slice(1)){
        const start=sample(beatIndex), omega=tau*hz(note);
        for(let i=0;i<beat*rate && start+i<length;i++){
          const t=i/rate;
          const env=Math.min(1,t*120, (beat-t)*60)*Math.exp(-(bass?5:9)*t);
          music[start+i]+=(bass?.075:.03)*env*(Math.sin(omega*t)+.25*Math.sin(2*omega*t));
        }
      }
    }
    const state=natural ? {phase,cycles,sampleLow,bank:human,z1,z2,gain:lastGain,phone:sequence.at(-1).phones.at(-1)} : null;
    return {tracks,cues,rate,beat,state};
  }
  return {notes,beats,render,hz,formants:p=>vowels[p]||consonants[p]||null,hissFreq:p=>hiss[p]||0,isVowel:p=>!!vowels[p]};
})();
