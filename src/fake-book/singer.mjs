import {singerIdentity} from './singer-identity.mjs';
import {consonantLayer} from './consonants.mjs';
import {vowelLayer} from './vowel-samples.mjs';
import {vocalStyle} from './vocal-styles.mjs';
import {breathWindow,inhaleInto} from './vocal-phrases.mjs';
import {planVerse,linkedPhones} from './pronunciation.mjs';
export {interpret} from './pronunciation.mjs';

// Target MIDI center, vocal tract resonance, harmonic slope, breath, vibrato.
export const singers = {
  classic: ['Original',60,1,.9,0,1],
  bass: ['Man · Bass',45,.79,1.08,.06,.7],
  baritone: ['Man · Baritone',51,.9,.98,.08,.85],
  tenor: ['Man · Tenor',57,.98,.78,.05,1.1],
  alto: ['Woman · Alto',60,1.07,1,.15,.87],
  mezzo: ['Woman · Mezzo',65,1.14,.92,.11,1.05],
  soprano: ['Woman · Soprano',71,1.22,.83,.08,1.25],
  child: ['Child',69,1.34,1.18,.19,.18],
  robot: ['Robot',60,1,.53,0,0],
  chipmunk: ['Chipmunk',78,1.67,.73,.04,.65],
  alien: ['Alien',54,.69,.67,.12,3],
  vintage: ['Vintage Computer',51,1,.72,0,0],
  choir: ['Choir',63,1.06,.91,.18,.9]
};

// Artistic register targets relative to each profile's center, in semitones.
// Smoothstep keeps the slope continuous at every crossover.
const registerModes=['chest','mix','head','falsetto'];
export function registerPosition(midi,id,mode='auto'){
  if(id==='robot' || id==='vintage' || mode==='original') return null;
  const fixed=registerModes.indexOf(mode);
  if(fixed>=0) return fixed;
  const offset=midi-(singers[id] || singers.classic)[1];
  const x=Math.max(0,Math.min(3,(offset+5)/8));
  const i=Math.floor(x), f=x-i;
  return i+f*f*(3-2*f);
}

export function singerShift(notes,opts) {
  if(opts.singerOctave !== 'auto') return 12*(Number(opts.singerOctave)||0);
  let lo=Infinity, hi=-Infinity;
  for(const {p} of notes) if(p) {
    lo=Math.min(lo,p.midi);
    hi=Math.max(hi,p.midi);
  }
  const center=opts.singerGroup==='satb' ? singers.soprano[1] : (singers[opts.singerVoice] || singers.classic)[1];
  return lo>hi ? 0 : 12*Math.max(-2,Math.min(2,Math.round((center-(lo+hi)/2)/12)));
}

// Each playback lane owns its vocal tract state. Auditions, choir layers and
// harmony parts must never borrow another singer's pulse or resonances.
const vocalMemory=new WeakMap();

// Use the same source-note index as the lyric engraving, even with lyrics hidden.
export function sing(ctx, lane, start, seconds, midi, lyrics, index, opts, track, shift=0, previous=null, schedule=null, phrase={}) {
  const syllable = lyrics[index];
  const engine = window.DaisyBell;
  if (!engine || !syllable || seconds <= 0) return false;
  const plan=planVerse(lyrics);
  const pronunciation=plan[index];
  if (!pronunciation) return false;
  if (!opts.singerLevel) return true;
  const phones=opts.singerVowel ? [opts.singerVowel] : linkedPhones(plan,index,phrase);
  const style=vocalStyle(opts,phrase,syllable.extend);
  const slot=Math.min(seconds,12);
  const breaths=(opts.singerBreathing ?? 35)/100;
  const legato=Math.min(1,(opts.singerLegato ?? 65)/100*(1+(style?.legato ?? 0)));
  const dynamics=(opts.singerDynamics ?? 55)/100;
  const inhale=breathWindow(phrase,slot,breaths,index);
  const end=inhale?.end ?? slot;
  const id=opts.singerVoice;
  const natural=id==='vintage'||id==='robot' ? 0 : (opts.singerNatural ?? 75)/100;
  const part=opts.singerPart ?? 0;
  let memory=lane && vocalMemory.get(lane);
  if(lane && !memory) vocalMemory.set(lane,memory=new Map());
  const prior=memory?.get(part);
  const connected=natural && legato && phrase.joinIn && prior && prior.id===id &&
    prior.lyrics===lyrics && prior.midi===previous && Math.abs(prior.until-start)<.001 &&
    engine.isVowel(phones[0]);
  const nextPhone=opts.singerVowel || planVerse(lyrics)[phrase.nextSrc]?.[0];
  const carryOut=natural && legato && phrase.joinOut && engine.isVowel(phones.at(-1)) &&
    (phrase.nextSrc==null || engine.isVowel(nextPhone));
  const layers=[];
  if(memory){
    if(carryOut){
      memory.set(part,{id,lyrics,midi,until:start+end,layers});
    }else memory.delete(part);
  }
  const [,,resonance,slope,breath,vibrato]=singers[id] || singers.classic;
  const identity=singerIdentity(opts);
  const params={
    identity,
    nasality:(opts.singerNasality ?? 60)/100,
    stopDetail:(opts.singerStops ?? 65)/100,
    register:registerPosition(midi+shift,id,opts.singerRegister),
    source:id==='robot'||id==='vintage' ? 'legacy' : opts.singerSource,
    breathDrive:id==='robot'||id==='vintage' ? null : {
      effort:Math.max(-1,Math.min(1,((opts.singerStrength ?? 50)-50)/50)),
      support:Math.max(0,Math.min(1,(opts.singerSupport ?? 65)/100))
    },
    coarticulation:natural ? (opts.singerCoarticulation ?? 65)/100 : 0,
    nextPhone:phrase.joinOut && legato ? nextPhone : null,
    tract:opts.singerTract,
    f4:(opts.singerF4 ?? 50)/100, f5:(opts.singerF5 ?? 50)/100,
    closure:Math.max(0,Math.min(1,(opts.singerClosure ?? 50)/100+(identity?.closure ?? 0))),
    style,carryOut,balance:id==='vintage'?0:.75,
    spectralMorph:(opts.singerMorph ?? 50)/100,
    consonantAudio:consonantLayer(opts,index),
    linkVowel:phrase.joinOut && engine.isVowel(nextPhone),
    samples:vowelLayer(ctx,midi+shift,opts),
    phrasePosition:phrase.position ?? 0, phraseFraction:phrase.fraction ?? 1,
    deEss:(opts.singerDeEss ?? 70)/100,
    noiseSeed:1961+Math.imul(index,7919)+Math.imul(opts.singerPart ?? 0,104729),
    joinIn:phrase.joinIn ? legato : 0,
    joinOut:phrase.joinOut ? legato : 0,
    phraseTime:phrase.joinIn ? phrase.elapsed : 0,
    syllableAge:phrase.syllableAge ?? 0,
    articulation: (.55+(opts.singerArticulation ?? 50)*.009)*(style?.articulation ?? 1),
    formant: resonance * 2**(((opts.singerFormant ?? 50)-50)/150),
    slope:slope+(style?.slope ?? 0)+(identity?.tilt ?? 0),
    airiness:breath+(opts.singerBreath||0)/130+(style?.air ?? 0),
    jitter:(opts.singerJitter ?? 30)/100,
    shimmer:(opts.singerShimmer ?? 35)/100,
    drift:(opts.singerHumanize||0)*.00006,
    speed:(opts.singerSpeed ?? 5.4)*(style?.rate ?? 1)*(id==='alien'?1.65:1),
    previous:!phrase.joinIn || previous == null ? null : previous+shift,
    glideTime:Math.min(end*.4,Math.max((.032+(style?.glide ?? 0))*legato,(opts.singerGlide||0)*.0016))
  };
  function render(detune,scale){
    const layer=layers.length;
    const sound=engine.render(60,id!=='vintage',
      [{start:0,end,midi:midi+shift+detune,phones}],opts.singerVibrato/50*vibrato*(style?.depth ?? 1),
      {...params,formant:params.formant*scale,natural,
        character:part*1.73+layer*2.31, carry:connected?prior.layers[layer]:null});
    layers.push(sound.state);
    return sound;
  }
  const {tracks,rate}=render(0,1);
  const [,vowels,consonants]=tracks;
  if(id==='choir') {
    for(const direction of [-1,1]){
      const [,other]=render(direction*.09,1+direction*.105).tracks;
      for(let i=0;i<vowels.length;i++) vowels[i]+=other[i]*.65;
    }
    // The two detuned layers add vowels only. Keep consonants in proportion.
    for(let i=0;i<vowels.length;i++){ vowels[i]*=.56; consonants[i]*=.76; }
  }
  const diction=(opts.singerDiction ?? 50)/50*(style?.diction ?? 1);
  const drive=1+(style?.drive ?? 0);
  const makeup=1/Math.sqrt(drive);
  // Short, diffuse early reflections, with a separate tail after the dry note.
  const room = opts.singerRoom / 100;
  const frames=Math.ceil(Math.max(slot,inhale?.to ?? 0)*rate);
  const buffer = ctx.createBuffer(1,frames + (room ? 3500 : 0),rate);
  const data = buffer.getChannelData(0);
  const brightness = opts.singerTone / 50;
  let low = 0;
  for (let i=0; i<vowels.length; i++) {
    let dry = vowels[i] + consonants[i]*diction;
    if(id==='robot') dry*=.72+.65*Math.cos(2*Math.PI*83*i/rate);
    if(id==='vintage') dry=Math.round(dry*48)/48;
    if(dynamics && phrase.fraction) {
      const progress=i/vowels.length;
      const arc=Math.sin(Math.PI*(phrase.position+progress*phrase.fraction));
      // Taper the last fraction of a second, keeping short attacks clear.
      const remaining=(vowels.length-i)/rate;
      const tail=Math.min(.24,end*.45);
      const release=phrase.joinOut ? 0 : (.22+.13*natural)*Math.max(0,1-remaining/tail)**2;
      dry*=1+dynamics*(.44*arc-.23-release);
    }
    low += .27 * (dry-low);
    const sample = Math.tanh((low + (dry-low)*brightness)*drive)*makeup;
    data[i] += sample;
    if (room) {
      data[i+617] += sample*room*.29;
      data[i+1091] -= sample*room*.22;
      data[i+1889] += sample*room*.16;
      data[i+3473] -= sample*room*.09;
    }
  }
  if(inhale) inhaleInto(data,Math.ceil(inhale.from*rate),frames,inhale.level,index+1961);
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = opts.singerLevel / 100;
  source.connect(gain);
  gain.connect(lane);
  track(gain,[source],2);
  if(schedule) schedule(source,start);
  else source.start(start);
  return true;
}

export function vocalRange(notes,opts) {
  const shift=singerShift(notes,opts);
  let low=Infinity, high=-Infinity;
  for(const {p} of notes) if(p && Number.isFinite(p.midi)){
    low=Math.min(low,p.midi+shift);
    high=Math.max(high,p.midi+shift);
  }
  if(low>high) return '';
  const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const name=m=>names[(m%12+12)%12]+(Math.floor(m/12)-1);
  return low===high?name(low):name(low)+'–'+name(high);
}
