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
    m:[250,1100,2150], n:[280,1650,2600], z:[320,1710,2700], v:[310,1030,2310],
    D:[340,1470,2460], J:[350,1780,2530], d:[300,1760,2600], b:[250,800,2150], g:[300,1900,2320]
  };
  const hiss = {s:5500,z:4800,S:3000,J:2600,t:4400,d:3500,k:2100,g:1800,f:3600,v:2700,h:1250,D:3900,b:900};
  const chords = {C:[36,52,55,60],F:[41,53,57,60],G:[31,50,53,59],D:[38,54,57,60]};
  const bars = 'C C C C F F C C G G C C D D G G F G C C C F C G C G C G F C G C'.split(' ');
  const hz = midi => 440*2**((midi-69)/12);
  const rate = 22050, tau = 2*Math.PI;
  // Band-limited glottal excitation table per pitch; three parallel 2-pole
  // resonators interpolate formant center frequencies smoothly across phones.
  function glottalTable(pitch) {
    const table = new Float32Array(512);
    let power = 0;
    for (let n = 1; n * pitch < 5400; n++) {
      const amp = 1 / Math.pow(n, 0.9);
      power += amp * amp;
      for (let i = 0; i < 512; i++) table[i] += amp * Math.sin(tau * n * i / 512);
    }
    const scale = 1 / Math.sqrt(power || 1);
    for (let i = 0; i < 512; i++) table[i] *= scale;
    return table;
  }

  function phoneSpec(phone) {
    const peaks = vowels[phone] || consonants[phone] || null;
    if (vowels[phone]) return { peaks, weights: [1, 0.60, 0.28], gain: 1.0, isVowel: true };
    if ('mn'.includes(phone)) return { peaks, weights: [1, 0.10, 0.05], gain: 0.55, isVowel: false };
    if ('wylr'.includes(phone)) return { peaks, weights: [1, 0.55, 0.25], gain: 0.78, isVowel: false };
    if (peaks) return { peaks, weights: [1, 0.45, 0.20], gain: 0.32, isVowel: false };
    return { peaks: null, weights: [1, 0.5, 0.2], gain: 0, isVowel: false };
  }

  function render(bpm,modern) {
    const beat=60/bpm, length=Math.ceil(beats*beat*rate);
    const tracks=Array.from({length:4},()=>new Float32Array(length));
    const [tone,voiced,edges,music]=tracks, cues=[];
    let phase=0, seed=1961;
    const BW=[75,100,145];
    const z1=new Float64Array(3), z2=new Float64Array(3);
    const a1=new Float64Array(3), a2=new Float64Array(3), b0=new Float64Array(3), w=new Float64Array(3);
    let lastPeaks=[500,1500,2500];
    const sample=b=>Math.round(b*beat*rate);
    notes.forEach(({start,end,midi,phones},index)=>{
      const pitch=hz(midi), first=sample(start), size=sample(end)-first;
      const vowelCount=phones.filter(p=>vowels[p]).length;
      const edge=Math.min(.078*rate,size*.52/Math.max(1,phones.length-vowelCount));
      const sustain=size-edge*(phones.length-vowelCount);
      let cursor=0, vowelIndex=0;
      const table=glottalTable(pitch);
      const specs=phones.map(phoneSpec);
      phones.forEach((phone,j)=>{
        const currSpec=specs[j], prevSpec=specs[Math.max(0,j-1)];
        const vowel=currSpec.isVowel, wasVowel=prevSpec.isVowel;
        const from=Math.round(cursor);
        cursor+=vowel?sustain*(vowelCount===1?1:vowelIndex++===0?.7:.3):edge;
        const to=Math.round(cursor);
        cues.push({beat:(first+from)/(rate*beat),index,phone});
        const startPeaks=prevSpec.peaks || currSpec.peaks || lastPeaks;
        const endPeaks=currSpec.peaks || startPeaks;
        lastPeaks=endPeaks;
        const baseGlide=modern?(vowel && wasVowel?.09:.062):.016;
        const glide=Math.max(1,Math.min((to-from)*.75,rate*baseGlide));
        const isStop='tdkgb'.includes(phone), isAffricate=phone==='J';
        const closureEnd=isStop?0.42:isAffricate?0.22:0;
        const segLen=Math.max(1,to-from);
        let y1=0,y2=0, voiceGain=currSpec.gain;
        const coeff=1.56*Math.cos(tau*(hiss[phone]||0)/rate);
        for(let k=from;k<to;k++){
          const t=k/rate, pos=first+k, local=k-from;
          const mix=Math.min(1,local/glide);
          if((local&31)===0){
            const s=modern?mix*mix*(3-2*mix):mix;
            voiceGain=prevSpec.gain+(currSpec.gain-prevSpec.gain)*s;
            for(let jRes=0;jRes<3;jRes++){
              const fc=startPeaks[jRes]+(endPeaks[jRes]-startPeaks[jRes])*s;
              const r=Math.exp(-Math.PI*BW[jRes]/rate);
              const w0=tau*fc/rate;
              a1[jRes]=2*r*Math.cos(w0);
              a2[jRes]=-r*r;
              b0[jRes]=(1-r)*Math.sqrt(Math.max(0.01,1-2*r*Math.cos(2*w0)+r*r));
              w[jRes]=prevSpec.weights[jRes]+(currSpec.weights[jRes]-prevSpec.weights[jRes])*s;
            }
          }
          const vibrato=modern?.009*Math.sin(tau*5.4*t)*Math.min(1,t*4):0;
          const slide=modern && index ? (hz(notes[index-1].midi)-pitch)*Math.max(0,1-t/.065):0;
          phase=(phase+(pitch*(1+vibrato)+slide)/rate)%1;
          const u=phase*512, a=Math.floor(u), b=(a+1)&511;
          const exc=table[a]+(table[b]-table[a])*(u-a);
          const y0=b0[0]*exc+a1[0]*z1[0]+a2[0]*z2[0]; z2[0]=z1[0]; z1[0]=y0;
          const yR1=b0[1]*exc+a1[1]*z1[1]+a2[1]*z2[1]; z2[1]=z1[1]; z1[1]=yR1;
          const yR2=b0[2]*exc+a1[2]*z1[2]+a2[2]*z2[2]; z2[2]=z1[2]; z1[2]=yR2;
          const sum=w[0]*y0-w[1]*yR1+w[2]*yR2;
          const envelope=Math.min(1,k/150,(size-k)/(modern?340:550));
          const progress=local/segLen;
          const closureScale=closureEnd>0
            ?(progress<closureEnd?('dbgJ'.includes(phone)?0.24:0.03):Math.min(1,0.24+(progress-closureEnd)*14))
            :1;
          const voice=.175*envelope*voiceGain*closureScale*sum;
          tone[pos]=.14*envelope*Math.sin(tau*phase);
          // Crossfade at phone boundaries so soloing either stem avoids clicks.
          const vowelShare=(wasVowel?1-mix:0)+(vowel?mix:0);
          voiced[pos]=voice*vowelShare;
          edges[pos]=voice*(1-vowelShare);
          if(hiss[phone]){
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            const noise=seed/2147483648-1;
            const value=noise+coeff*y1-.6084*y2;
            let air;
            if(progress<closureEnd) air=0;
            else if(isStop){
              const rel=(progress-closureEnd)/(1-closureEnd);
              air=Math.exp(-rel*4.5)*Math.min(1,rel*20);
            } else if(isAffricate){
              const rel=(progress-closureEnd)/(1-closureEnd);
              air=Math.sin(Math.PI*rel);
            } else {
              air=Math.sin(Math.PI*progress);
            }
            edges[pos]+=(value-y2)*air*('szStkJ'.includes(phone)?.062:.032)*envelope;
            y2=y1; y1=value;
          }
        }
      });
    });
    // Bass on beat one, two short chord pulses on beats two and three.
    for(let beatIndex=0;beatIndex<beats;beatIndex++) {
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
    return {tracks,cues,rate,beat};
  }
  return {notes,beats,render,hz,formants:p=>vowels[p]||consonants[p]||null,hissFreq:p=>hiss[p]||0,isVowel:p=>!!vowels[p]};
})();
