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
  // Band-limited glottal excitation table per pitch; three or five parallel 2-pole
  // resonators interpolate formant center frequencies smoothly across phones.
  const partial=(n,pitch,slope,natural)=>1/(Math.pow(n,slope)*Math.sqrt(1+natural*(n*pitch/3300)**2));
  const BW=[75,100,145,210,280];
  // Level of a phone's resonators at this pitch, before its own gain. Harmonics
  // that miss a formant can make one vowel 10 dB weaker than the next.
  function phoneLevel({peaks,weights},pitch,slope,natural,formant,amps){
    let power=0,total=0;
    const filters=peaks.map((peak,j)=>{
      const r=Math.exp(-Math.PI*BW[j]/rate), w0=tau*Math.min(rate*.45,peak*formant)/rate;
      const b=(1-r)*Math.sqrt(Math.max(.01,1-2*r*Math.cos(2*w0)+r*r))*weights[j]*(j%2?-1:1);
      return [b,2*r*Math.cos(w0),-r*r];
    });
    for(let n=1;n*pitch<5400;n++){
      if(amps && n>=amps.length) break;
      const amp=amps ? amps[n] : partial(n,pitch,slope,natural), w=tau*n*pitch/rate;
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
    return total ? Math.sqrt(power/total) : 1;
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

  // Liljencrants–Fant flow derivative, one period normalized to 1.
  // Set the negative peak to -1 at Te. Solve for the opening exponent
  // so that integrated airflow returns to zero at the end of the cycle.
  const spectra=new Map();
  function lfSpectrum(closure){
    const key=Math.round(Math.max(0,Math.min(1,closure))*20);
    if(spectra.has(key)) return spectra.get(key);
    const firm=key/20, te=.69-.16*firm, tp=te/(1.18+.21*firm);
    const omega=Math.PI/tp, epsilon=12+38*firm;
    const q=Math.exp(-epsilon*(1-te)), scale=-1/Math.sin(omega*te);
    const returnArea=1/epsilon-(1-te)*q/(1-q);
    let lo=0,hi=64;
    for(let i=0;i<32;i++){
      const a=(lo+hi)/2;
      const area=scale*(a*Math.sin(omega*te)-omega*Math.cos(omega*te)+
        omega*Math.exp(-a*te))/(a*a+omega*omega);
      if(area>returnArea) lo=a;
      else hi=a;
    }
    const alpha=(lo+hi)/2;
    const pulse=Float64Array.from({length:1024},(_,i)=>{
      const t=i/1024;
      return t<te ? scale*Math.exp(alpha*(t-te))*Math.sin(omega*t)
        : -(Math.exp(-epsilon*(t-te))-q)/(1-q);
    });
    const spectrum=[null];
    spectra.set(key,spectrum);
    // Compute each harmonic once per closure setting, on demand.
    spectrum.pulse=pulse;
    return spectrum;
  }
  function lfTable(pitch,slope=.9,natural,closure){
    const spectrum=lfSpectrum(closure);
    const table=new Float32Array(512), amps=[0];
    let power=0;
    for(let n=1;n<256 && n*pitch<5400;n++){
      if(!spectrum[n]){
        const w=tau*n/spectrum.pulse.length, c=Math.cos(w), s=Math.sin(w);
        let x=1,y=0,re=0,im=0;
        for(const v of spectrum.pulse){
          re+=v*x; im+=v*y;
          const next=x*c-y*s;
          y=y*c+x*s; x=next;
        }
        spectrum[n]=[re,im];
      }
      const [re,im]=spectrum[n];
      const tilt=partial(n,pitch,slope-.9,natural);
      const amp=Math.hypot(re,im)*tilt;
      amps.push(amp);
      power+=amp*amp;
      const c=Math.cos(tau*n/512),s=Math.sin(tau*n/512);
      let x=re*tilt,y=im*tilt;
      for(let i=0;i<512;i++){
        table[i]+=x;
        const next=x*c+y*s;
        y=y*c-x*s; x=next;
      }
    }
    const scale=1/Math.sqrt(power||1);
    for(let i=0;i<table.length;i++) table[i]*=scale;
    return {table,amps};
  }

  function phoneSpec(phone) {
    const peaks = vowels[phone] || consonants[phone] || null;
    if (vowels[phone]) return { peaks, weights: [1, 0.60, 0.28], gain: 1.0, isVowel: true };
    if ('mnN'.includes(phone)) return { peaks, weights: [1, 0.10, 0.05], gain: 0.55, isVowel: false };
    if ('wylr'.includes(phone)) return { peaks, weights: [1, 0.55, 0.25], gain: 0.78, isVowel: false };
    if (peaks) return { peaks, weights: [1, 0.45, 0.20], gain: 0.32, isVowel: false };
    return { peaks: null, weights: [1, 0.5, 0.2], gain: 0, isVowel: false };
  }

  // Approximate F4/F5 targets in Hz before the singer's tract-length scale.
  // Rounded vowels lower the upper resonances. Keep nasal and obstruent
  // excitation subdued, leaving the separate frication path untouched.
  const upperTargets={
    i:[3650,4750], I:[3510,4550], e:[3580,4620], a:[3420,4510],
    A:[3380,4400], O:[3210,4180], o:[3150,4100], u:[3060,3990],
    W:[3160,4120], U:[3400,4480], V:[3370,4370], R:[3280,4320]
  };
  function tractSpec(phone,params){
    const spec=phoneSpec(phone);
    const profile=params.identity;
    if(profile && spec.isVowel){
      // Open vowels respond more to jaw travel. Rounded vowels lengthen
      // the effective tract. Leave pitch and consonant noise targets alone.
      const [f1,f2,f3]=spec.peaks;
      const round='uWoO'.includes(phone) ? profile.rounding : 0;
      spec.peaks=[
        f1*(1+profile.jaw*(.4+.6*f1/770)-.35*round),
        f2*(1+profile.tongue*(.5+.5*f2/2360)-round),
        f3*(1+.18*profile.ring-.52*round)
      ];
      spec.weights[2]*=1+profile.ring;
    }
    if(params.tract!=='five') return spec;
    const upper=upperTargets[phone] || upperTargets[phone==='w'?'u':phone==='y'?'i':phone==='r'?'R':'U'];
    if(spec.peaks) spec.peaks=[...spec.peaks,...upper];
    const tone=spec.isVowel ? 1 : 'wylr'.includes(phone) ? .55 : 'mnN'.includes(phone) ? .08 : 0;
    spec.weights.push(.38*tone*(params.f4 ?? .5),.24*tone*(params.f5 ?? .5));
    if(profile && spec.isVowel){
      spec.weights[3]*=1+profile.ring;
      spec.weights[4]*=1+.65*profile.ring;
    }
    return spec;
  }

  // Allocate only vowel time. Consonant slots and the score clock stay fixed.
  function vowelSlots(phones,sustain,release,amount){
    const groups=[];
    for(const [i,p] of phones.entries()){
      if(!vowels[p]) continue;
      const pair=phones[i-1]+p;
      if(groups.at(-1)?.index===i-1 && !groups.at(-1).pair &&
          ['AI','eI','OI','Au','ou'].includes(pair)) groups.at(-1).pair=pair;
      else groups.push({index:i});
    }
    const share=sustain/groups.length;
    const slots=[];
    for(const {pair} of groups){
      if(!pair) slots.push(share);
      else {
        const tail=Math.min(share*.28,rate*({AI:.096,eI:.072,OI:.09,Au:.11,ou:.075})[pair]);
        slots.push(share-tail,tail);
      }
    }
    return slots.map((target,i)=>{
      const original=slots.length>2 ? sustain/slots.length : i ? release : sustain-release;
      return original+amount*(target-original);
    });
  }

  // Approximate nasal murmur and oral-cavity cancellation targets (Hz).
  // Parallel band-pass + notch, both driven by the voiced signal only.
  const nasalTargets={m:[260,850],n:[290,1550],N:[310,2350]};
  function nasalBranch(phone,scale){
    const [pole,zero]=nasalTargets[phone];
    const wp=tau*pole*scale/rate, wz=tau*zero*scale/rate;
    const ap=Math.sin(wp)/3.2, az=Math.sin(wz)/4.6;
    const cp=2*Math.cos(wp), cz=2*Math.cos(wz);
    let x1=0,x2=0,p1=0,p2=0,z1=0,z2=0;
    return x=>{
      const p=(ap*(x-x2)+cp*p1-(1-ap)*p2)/(1+ap);
      const z=(x-cz*x1+x2+cz*z1-(1-az)*z2)/(1+az);
      x2=x1; x1=x; p2=p1; p1=p; z2=z1; z1=z;
      return .79*z+.46*p;
    };
  }
  // Closure fraction, burst decay and relative burst level. Voiced stops
  // keep more low-frequency energy through closure than voiceless stops.
  const stops={
    p:[.50,4.2,.82],t:[.46,5.5,.78],k:[.38,3.9,.76],
    b:[.56,5.1,.84],d:[.52,5.8,.78],g:[.48,4.8,.82]
  };

  // Three complementary bands. Follow relative energy in the recorded
  // phoneme and the carrier independently so sample level cannot drive gain.
  function spectralTransfer(noisy){
    const low=1-Math.exp(-tau*(noisy?1100:550)/rate);
    const high=1-Math.exp(-tau*(noisy?2600:2200)/rate);
    const follow=1-Math.exp(-1/(rate*(noisy?.004:.012)));
    const power=new Float64Array(6), gains=new Float64Array([1,1,1]);
    let a=0,b=0,c=0,d=0,frame=0;
    return (x,recording,depth)=>{
      a+=low*(x-a); b+=high*(x-b);
      c+=low*(recording-c); d+=high*(recording-d);
      const middle=b-a,top=x-b;
      power[0]+=follow*(a*a-power[0]);
      power[1]+=follow*(middle*middle-power[1]);
      power[2]+=follow*(top*top-power[2]);
      power[3]+=follow*(c*c-power[3]);
      power[4]+=follow*((d-c)**2-power[4]);
      power[5]+=follow*((recording-d)**2-power[5]);
      if(++frame%16===0){
        const synth=power[0]+power[1]+power[2], ref=power[3]+power[4]+power[5];
        for(let i=0;i<3;i++){
          const ratio=(power[i+3]+.025*ref)/(ref+1e-9)*(synth+1e-9)/(power[i]+.025*synth+1e-9);
          const limit=noisy ? (i===2?1:1.12) : 1.45;
          const target=Math.max(.58,Math.min(limit,Math.sqrt(ratio)));
          gains[i]+=.16*(target-gains[i]);
        }
      }
      const shaped=gains[0]*a+gains[1]*middle+gains[2]*top;
      return x+depth*(shaped-x);
    };
  }

  function render(bpm,modern,score,vibratoDepth=1,voiceParams={}) {
    const {formant=1,slope,airiness=0,speed=5.4,drift=0,previous,glideTime=0}=voiceParams;
    const {joinIn=0,joinOut=0,phraseTime=0,style}=voiceParams;
    const {natural=0,character=0}=voiceParams;
    // A phrase break resets phase and sample history along with breath pressure.
    const carry=natural && joinIn ? voiceParams.carry : null;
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
    const morph=Math.max(0,Math.min(1,voiceParams.spectralMorph ?? 0));
    const shapeVowel=morph && samples ? spectralTransfer(false) : null;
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
    let identitySeed=noiseSeed^0x91af12, identityAir=0;
    const count=voiceParams.tract==='five' ? 5 : 3;
    const z1=new Float64Array(count), z2=new Float64Array(count);
    const a1=new Float64Array(count), a2=new Float64Array(count), b0=new Float64Array(count), w=new Float64Array(count);
    if(link){
      z1.set(carry.z1.subarray(0,count));
      z2.set(carry.z2.subarray(0,count));
    }
    // Update at vocal-fold closures, not at the audio sample rate. Each
    // layer owns a repeatable noise stream separate from breaths and hiss.
    const jitter=natural*Math.min(1,Math.max(0,voiceParams.jitter ?? 0));
    const shimmer=natural*Math.min(1,Math.max(0,voiceParams.shimmer ?? 0));
    // Dimensionless pressure model for the Fake Book singer. Effort sets
    // the target and attack speed. Support slows depletion across the phrase.
    const drive=voiceParams.breathDrive;
    const register=voiceParams.register;
    // Keep the same pulse phase while the spectral tilt and breath mix move
    // from chest through mixed/head voice into a softer falsetto.
    const color=r=>r<=1 ? -.16*(1-r) : .16*(r-1)+.22*Math.max(0,r-2);
    let position=link && carry.register!=null ? carry.register : register;
    const follow=1-Math.exp(-1/(.028*rate));
    let registerLow=link ? carry.registerLow ?? 0 : 0;
    const effort=drive?.effort ?? 0;
    const rise=drive ? 1-Math.exp(-1/(rate*(.021-.012*effort))) : 0;
    const loss=drive ? Math.exp(-(.045+.30*(1-drive.support))*(1+.22*effort)/rate) : 1;
    let reserve=link && carry.breath ? carry.breath.reserve : Math.pow(loss,rate*phraseTime);
    let supply=link && carry.breath ? carry.breath.supply : joinIn ? (1+.26*effort)*(.62+.38*reserve) : .48;
    let body=link && carry.breath ? carry.breath.body : 0;
    const moving=jitter>0 || shimmer>0;
    const motion=moving ? {...(link && carry?.motion || {
      seed:(noiseSeed^Math.imul(1+Math.round(character*1000),0x9e3779b1))>>>0,
      period:0,level:0,previous:0,wander:0
    })} : null;
    function variation(){
      motion.seed=(Math.imul(motion.seed,1664525)+1013904223)>>>0;
      return motion.seed/2147483648-1;
    }
    const coart=Math.min(1,Math.max(0,voiceParams.coarticulation ?? 0));
    let outgoing=null;
    let lastPeaks=[500,1500,2500,3400,4480], lastGain=0;
    const sample=b=>Math.round(b*beat*rate);
    sequence.forEach(({start,end,midi,phones},index)=>{
      const pitch=hz(midi), first=sample(start), size=sample(end)-first;
      // A slow pitch correction has the same time constant in every register.
      const recovery=moving ? Math.exp(-1/(pitch*.09)) : 0;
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
      if((style || voiceParams.syllableAge!=null) && vowelCount){
        for(let j=0;lengths[j];j++) onset+=lengths[j]*scale;
        for(let j=lengths.length-1;lengths[j];j--) offset-=lengths[j]*scale;
      }
      const span=Math.max(1,offset-onset);
      const expressive=voiceParams.syllableAge!=null ? natural : 0;
      const held=voiceParams.syllableAge || 0;
      const bendFrames=Math.min(span*.4,rate*.12);
      const bendScale=Math.min(1,span/(rate*.25));
      const scoop=style?.scoop ? (2**(-style.scoop/1200)-1)*bendScale : 0;
      const fall=style?.fall ? (2**(-style.fall/1200)-1)*bendScale : 0;
      const swell=(style?.swell ?? 0)*Math.min(1,span/(rate*.55));
      const release=vowelCount>1 ? Math.min(.3*sustain,articulation?.105*rate:Infinity) : 0;
      const slots=coart && vowelCount>1 ? vowelSlots(phones,sustain,release,coart) : null;
      let cursor=0, vowelIndex=0;
      const tiltSlope=(slope ?? .9)+(register==null ? 0 : color(register));
      const sourceAt=tilt=>voiceParams.source==='lf'
        ? lfTable(pitch,tilt,natural,voiceParams.closure ?? .5)
        : {table:glottalTable(pitch,tilt,natural)};
      const {table,amps}=sourceAt(tiltSlope);
      const priorPosition=position;
      const priorTable=register!=null && Math.abs(position-register)>.001
        ? sourceAt((slope ?? .9)+color(position)).table : null;
      const approach=previous == null ? 0 : hz(previous)-pitch;
      const specs=phones.map(phone=>tractSpec(phone,voiceParams));
      // Even out the words without flattening every natural difference.
      if(voiceParams.balance) for(const spec of specs) if(spec.peaks){
        const level=phoneLevel(spec,pitch,tiltSlope,natural,formant,amps);
        spec.gain*=Math.max(.35,Math.min(3.5,(.32/level)**voiceParams.balance));
      }
      lastGain=specs.at(-1).gain;
      const nasalMix=voiceParams.nasality ?? 0;
      const stopMix=voiceParams.stopDetail ?? 0;
      let incoming=link && carry.outgoing?.length===count ? carry.outgoing : null;
      phones.forEach((phone,j)=>{
        const currSpec=specs[j], prevSpec=j ? specs[j-1] : link ? {...tractSpec(carry.phone,voiceParams),gain:carry.gain} : currSpec;
        const vowel=currSpec.isVowel, wasVowel=prevSpec.isVowel;
        const from=Math.round(cursor);
        if(!vowel) cursor+=lengths[j]*scale;
        else if(slots) cursor+=slots[vowelIndex++];
        else if(vowelCount>2) cursor+=sustain/vowelCount;
        else cursor+=vowelIndex++===0?sustain-release:release;
        const to=Math.round(cursor);
        cues.push({beat:(first+from)/(rate*beat),index,phone});
        const startPeaks=incoming || prevSpec.peaks || currSpec.peaks || lastPeaks;
        incoming=null;
        const endPeaks=currSpec.peaks || startPeaks;
        lastPeaks=endPeaks;
        // Move the vowel toward the next tract shape before its onset.
        // Only resonances move early, never the next consonant's noise.
        const final=j===phones.length-1;
        const next=final ? voiceParams.nextPhone : phones[j+1];
        const target=coart && vowel && next && next!==phone
          ? (final ? tractSpec(next,voiceParams) : specs[j+1]).peaks : null;
        const lead=Math.min((to-from)*.35,rate*(vowels[next]?.065:.036));
        const reach=coart*(vowels[next]?.42:.23)*(final ? joinOut : 1);
        if(target && reach && lead>0){
          incoming=endPeaks.map((f,i)=>f+reach*(target[i]-f));
          if(final && voiceParams.carryOut) outgoing=incoming;
        }
        const baseGlide=articulation && !vowel ? .012 : modern?(vowel && wasVowel?.09:.062):.016;
        const transition=link && !j ? .012+.054*link : baseGlide;
        const glide=Math.max(1,Math.min((to-from)*.75,rate*transition));
        const isStop='ptdkgb'.includes(phone), isAffricate=phone==='J';
        const stop=isStop && stopMix ? stops[phone] : null;
        const closureEnd=isStop ? .42+stopMix*(stops[phone][0]-.42) : isAffricate ? .22 : 0;
        const nasal=nasalMix && nasalTargets[phone] ? nasalBranch(phone,formant) : null;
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
        const shapeEdge=morph && take ? spectralTransfer(true) : null;
        const burstStart=Math.round(closureEnd*segLen);
        const speechStep=8000/rate;
        const speechStart=take&&!isStop?Math.max(0,(take.length-speechStep*segLen)*.5):0;
        let hissPower=0,smoothNoise=0,flutter=0,pressure=1,vibratoOffset=0;
        const bridgeIn=link && !j ? link : 0;
        const bridgeOut=voiceParams.carryOut && vowel && j===phones.length-1 ? Math.min(1,natural*joinOut*1.8) : 0;
        const attack=attackFrames*(1-.82*bridgeIn)*(vowel ? voiceParams.identity?.attack ?? 1 : 1);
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
            const u=incoming ? Math.max(0,1-(to-k)/lead) : 0;
            const anticipate=u*u*(3-2*u);
            for(let jRes=0;jRes<count;jRes++){
              let fc=startPeaks[jRes]+(endPeaks[jRes]-startPeaks[jRes])*s;
              if(anticipate) fc+=(incoming[jRes]-fc)*anticipate;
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
          // New words start straight. A continuing vowel keeps its vibrato
          // across pitch changes, including its phase on the phrase clock.
          let depth=Math.max(0,Math.min(1,age*4));
          if(expressive){
            const voicedAge=held+(k-onset)/rate;
            const x=Math.max(0,Math.min(1,(voicedAge-.09-(style?.delay ?? 0))/.32));
            depth+=expressive*(x*x*(3-2*x)-depth);
          }
          const vibrato=modern ? .009*vibratoDepth*Math.sin(tau*speed*(t+phraseTime)+vibratoOffset)*depth : 0;
          const slide=modern && index ? (hz(sequence[index-1].midi)-pitch)*Math.max(0,1-t/.065):0;
          let increment=(pitch*(1+bend+vibrato+flutter+drift*Math.sin(17*t+midi))+slide+(glideTime ? approach*Math.max(0,1-t/glideTime)**2 : 0))/rate;
          if(moving){
            // Convex updates keep period deviation within 0.8% even at full depth.
            increment/=1+jitter*(.006*motion.period+.002*motion.wander);
            if(phase+increment>=1){
              motion.period=.48*motion.period+.52*variation();
              motion.previous=motion.level;
              motion.level=.62*motion.level+.38*variation();
              motion.wander=recovery*motion.wander+(1-recovery)*variation();
            }
          }
          phase=(phase+increment)%1;
          if(samples) cycles+=increment;
          const u=phase*512, a=Math.floor(u), b=(a+1)&511;
          let exc=table[a]+(table[b]-table[a])*(u-a);
          if(register!=null){
            position+=follow*(register-position);
            if(priorTable && k<rate*.18){
              const old=priorTable[a]+(priorTable[b]-priorTable[a])*(u-a);
              exc+=(old-exc)*(position-register)/(priorPosition-register);
            }
          }
          // A separate stream keeps the consonant noise identical when
          // a profile adds a little air to an otherwise clean source.
          if(vowel && voiceParams.identity?.air){
            identitySeed=(Math.imul(identitySeed,1664525)+1013904223)>>>0;
            identityAir+=.33*(identitySeed/2147483648-1-identityAir);
            exc+=voiceParams.identity.air*identityAir;
          }
          if(airiness){
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            const airSample=seed/2147483648-1;
            breathLow+=.52*(airSample-breathLow);
            const air=register==null ? 1 : .82+.18*position+.60*Math.max(0,position-2);
            exc+=airiness*air*(airSample+deEss*(breathLow-airSample));
          }
          const y0=b0[0]*exc+a1[0]*z1[0]+a2[0]*z2[0]; z2[0]=z1[0]; z1[0]=y0;
          const yR1=b0[1]*exc+a1[1]*z1[1]+a2[1]*z2[1]; z2[1]=z1[1]; z1[1]=yR1;
          const yR2=b0[2]*exc+a1[2]*z1[2]+a2[2]*z2[2]; z2[2]=z1[2]; z1[2]=yR2;
          let sum=w[0]*y0-w[1]*yR1+w[2]*yR2;
          if(count===5){
            const y4=b0[3]*exc+a1[3]*z1[3]+a2[3]*z2[3];
            const y5=b0[4]*exc+a1[4]*z1[4]+a2[4]*z2[4];
            z2[3]=z1[3]; z1[3]=y4;
            z2[4]=z1[4]; z1[4]=y5;
            sum+=w[4]*y5-w[3]*y4;
          }
          const envelope=weight*pressure*Math.min(1,k/attack,(size-k)/releaseTime);
          const progress=local/segLen;
          let closureScale=closureEnd>0
            ?(progress<closureEnd?('dbgJ'.includes(phone)?0.24:0.03):Math.min(1,0.24+(progress-closureEnd)*14))
            :1;
          if(nasal){
            // Ease the branch in and out to avoid steps at phoneme boundaries.
            const fade=Math.min(1,local/(rate*.008),(segLen-local)/(rate*.012));
            sum+=nasalMix*fade*fade*(3-2*fade)*(nasal(sum)-sum);
          }
          if(stop){
            const voicedStop='bdg'.includes(phone);
            const floor=voicedStop?.30:.025;
            const seal=Math.min(1,progress/Math.min(.18,closureEnd));
            const open=Math.max(0,Math.min(1,(progress-closureEnd)/.20));
            const shape=1-(1-floor)*seal*(1-open*open*(3-2*open));
            closureScale+=stopMix*(shape-closureScale);
          }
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
            // The shared pressure stage below already shapes the combined vowel.
            const intensity=drive ? 0 : Math.max(-1,Math.min(1,2*human.strength-1+
              human.dynamics*.55*(Math.sin(Math.PI*position)-.5)));
            sampleLow+=.26*(pcm-sampleLow);
            // Apply effort to the combined vowel so phase cancellation between
            // the recording and resonators cannot invert the volume contour.
            pcm+=.38*intensity*(pcm-sampleLow);
            if(shapeVowel) voiced[pos]=shapeVowel(voiced[pos],pcm,wet*morph);
            voiced[pos]+=wet*(1-.42*morph)*(pcm*envelope*vowelShare-.55*voiced[pos]);
            voiced[pos]*=1+.32*wet*intensity;
          }else if(blend){
            // Both sources follow exactly the same pitch bends and vibrato.
            const data=clip.data;
            const read=(cycles*step)%data.length;
            const i=Math.floor(read), next=i+1===data.length?0:i+1;
            const pcm=data[i]+(data[next]-data[i])*(read-i);
            const ramp=Math.min(1,local/fadeFrames,(segLen-local)/fadeFrames);
            const wet=blend*ramp*ramp*(3-2*ramp);
            if(shapeVowel) voiced[pos]=shapeVowel(voiced[pos],pcm,wet*morph);
            voiced[pos]+=wet*(1-.42*morph)*(pcm*envelope*vowelShare-.55*voiced[pos]);
          }
          if(drive){
            reserve*=loss;
            const target=(1+.26*effort)*(.62+.38*reserve);
            if(vowelShare>0) supply+=rise*(target-supply);
            // Shape harmonic brightness on the vowel bus only. Do not amplify
            // frication or alter the oscillator and score clocks.
            body+=.26*(voiced[pos]-body);
            const tilt=.72*(supply-1)+.10*effort;
            voiced[pos]=supply*(voiced[pos]+tilt*(voiced[pos]-body));
          }
          if(register!=null){
            // Apply register shading to the recorded vowel share as well.
            registerLow+=.22*(voiced[pos]-registerLow);
            voiced[pos]=(voiced[pos]-.52*color(position)*(voiced[pos]-registerLow))*
              (1-.045*(position-1)-.065*Math.max(0,position-2));
          }
          if(shimmer){
            // Smooth the gain over one pulse after mixing in sampled vowels.
            const t=phase*phase*(3-2*phase);
            voiced[pos]*=1+.085*shimmer*(motion.previous+t*(motion.level-motion.previous));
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
              if(stop){
                const burst=stop[2]*Math.exp(-rel*stop[1])*ramp*(1-amount*rel);
                air+=stopMix*(burst-air);
              }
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
              if(shapeEdge) burst=shapeEdge(burst,sample,speech.amount*morph);
              // Retain part of the real attack, then hand back to the
              // spectrally shaped source before the sung vowel begins.
              const handoff=next && vowels[next] ? Math.max(0,1-(to-k)/(.016*rate)) : 0;
              burst+=(sample*.88-burst)*speech.amount*(1-morph*(.36+.38*handoff));
            }
            smoothNoise+=(1-.52*amount)*(burst-smoothNoise);
            // Catch sustained and stacked hiss without rounding off a T attack.
            // Measure after the recorded/synthetic blend, before user gain.
            let edge=(amount?smoothNoise:burst)*air;
            if(sibilant && amount){
              const power=edge*edge;
              hissPower+=(power > hissPower ? .025 : .002)*(power-hissPower);
              edge/=Math.sqrt(1+amount*hissPower*.85);
            }
            edges[pos]+=edge*noiseLevel*envelope;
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
    const state=natural ? {register:position,registerLow,breath:drive?{reserve,supply,body}:null,motion,outgoing,phase,cycles,sampleLow,bank:human,z1,z2,gain:lastGain,phone:sequence.at(-1).phones.at(-1)} : null;
    return {tracks,cues,rate,beat,state};
  }
  return {notes,beats,render,hz,formants:p=>vowels[p]||consonants[p]||null,hissFreq:p=>hiss[p]||0,isVowel:p=>!!vowels[p]};
})();
