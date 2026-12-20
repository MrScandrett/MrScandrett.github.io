// Can a listener make out the words? Pronunciation of the catalog, and the level of each sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { interpret, planVerse } from '../src/fake-book/pronunciation.mjs';
import { languages } from '../src/fake-book/foreign-diction.mjs';

const { forTune } = createRequire(import.meta.url)('../assets/js/lessons/fake-book-lyrics.js');
globalThis.window = {};
await import('../assets/js/lessons/daisy-bell.js');
const engine = window.DaisyBell;
const { tunes } = JSON.parse(readFileSync(new URL('../data/fake-book.json', import.meta.url)));
const sung = (id, verse = 0) => Object.values(planVerse(forTune(tunes.find(t => t.id === id)).verses[verse].bySrc)).join(' ');
const rms = (a, from, to) => Math.sqrt(a.slice(from, to).reduce((s, v) => s + v * v, 0) / (to - from));
const voice = { articulation: 1, natural: .75, slope: .9, deEss: .7, balance: .75 };
const render = (phones, midi, extra) => engine.render(60, true, [{ start: 0, end: .6, midi, phones: [...phones] }], 0, { ...voice, ...extra });

test('words are sung as words, not as letters or the wrong homograph', () => {
  assert.equal(interpret('Baa'), 'ba');
  assert.equal(interpret('wind'), 'wInd');
  assert.equal(interpret('live'), 'lIv');
  assert.match(sung('baa-baa-black-sheep'), /^ba ba blak Sip/);
  assert.equal(interpret('quilt'), 'kwIlt');
});

test('two syllables tied on one note keep the dictionary word', () => {
  assert.deepEqual(planVerse({ 0: { text: 'e‿lev', hyphen: true }, 1: { text: 'enth' } }), { 0: 'Ile', 1: 'vUnT' });
});

test('lyrics in other languages do not use English spelling', () => {
  assert.match(sung('sakura-sakura'), /^sA ku rA/);
  assert.match(sung('hava-nagila'), /^hA vA nA gi lA/);
  assert.match(sung('au-clair-de-la-lune'), /^o kler dU lA lu nU/);
  assert.match(sung('frere-jacques', 1), /^Ar yu sli pIN/);
  for (const t of tunes) for (const v of t.lyrics?.verses || [])
    assert.ok(v.lang === undefined || languages.includes(v.lang), t.id + ' ' + v.lang);
});

test('vowels stay within 7 dB of each other at every pitch', () => {
  for (const midi of [48, 55, 60, 64, 67, 72, 76]) {
    const levels = [...'iIeaAOoWuUVR'].map(p => 20 * Math.log10(rms(render(p, midi).tracks[1], 3000, 9000)));
    assert.ok(Math.max(...levels) - Math.min(...levels) < 7, midi + ': ' + levels.map(v => v.toFixed(1)));
  }
});

test('the de-esser softens s much more than t, k, p, f and th', () => {
  const change = p => {
    const level = deEss => { const { tracks, cues, rate } = render(p + 'A', 60, { deEss }); return rms(tracks[2], 0, Math.round(cues[1].beat * rate)); };
    return 20 * Math.log10(level(.7) / level(0));
  };
  assert.ok(change('s') < -8);
  for (const p of 'tkpfT') assert.ok(change(p) > -5, p + ' ' + change(p));
});

import {singers,vocalRange} from '../src/fake-book/singer.mjs';
import {arrangeVocals} from '../src/fake-book/vocal-ensemble.mjs';

test('all voice profiles preserve the melody and shift by exact octaves',()=>{
  const view={concert:[60,64,60].map((midi,start)=>({p:{midi},start,dur:1})),concertChords:[]};
  const original=structuredClone(view);
  for(const singerVoice of Object.keys(singers)){
    for(const singerOctave of ['-2','-1','0','1','2','auto']){
      const opts={singerVoice,singerOctave,singerGroup:'solo'};
      const pitches=arrangeVocals(view,opts).flat();
      assert.equal(pitches[2],pitches[0]);
      assert.equal(pitches[1]-pitches[0],4);
      if(singerOctave!=='auto'){
        assert.equal(2**((pitches[0]-60)/12),2**Number(singerOctave));
        const oct=4+Number(singerOctave);
        assert.equal(vocalRange(view.concert,opts),'C'+oct+'–E'+oct);
      }
    }
  }
  assert.deepEqual(view,original);
});

import {planPhrases,breathWindow} from '../src/fake-book/vocal-phrases.mjs';
import {swingBeat} from '../src/fake-book/performance.mjs';

test('breaths respect rests, word divisions, ties and short pickups at 70 and 140 BPM',()=>{
  const notes=[-.5,0,1,3,4,5].map((start,src)=>({src,start}));
  const lyrics=[{text:'Oh,'},{text:'sun',hyphen:true},{text:'shine,'},
    {text:'me',extendsTo:[4]},{extend:true,from:3},{text:'now'}];
  const events=notes.map(({src})=>({idx:src,dur:src===0?.5:src===1?.75:1}));
  for(const bpm of [70,140]){
    const beat=60/bpm;
    const plan=planPhrases(events,notes,lyrics,beat,b=>swingBeat(b,0,2/3));
    assert.equal(plan.get(1).inhale,false);
    assert.equal(plan.get(3).inhale,false);
    assert.equal(plan.get(4).syllableAge,beat);
    assert.equal(plan.get(5).syllableAge,0);
    const breath=breathWindow(plan.get(2),beat,.7,2);
    assert.equal(breath.end,beat);
    assert.ok(breath.from>=beat && breath.to<2*beat);
    assert.equal(breathWindow(plan.get(2),beat,0,2),null);
    if(bpm===140) assert.equal(breathWindow(plan.get(0),beat/3,1,0),null);
  }
});

test('a long line takes one breath at the first complete word after the phrase limit',()=>{
  const notes=Array.from({length:9},(_,src)=>({src,start:src}));
  const lyrics=notes.map(({src})=>({text:'la',hyphen:src===5}));
  const plan=planPhrases(notes.map(({src})=>({idx:src,dur:1})),notes,lyrics,1);
  assert.deepEqual([...plan].filter(([,p])=>p.inhale).map(([i])=>i),[6]);
  assert.equal(plan.get(7).joinIn,false);
});

test('vibrato blooms on a sustained vowel and carries through a tied onset',()=>{
  const audio=(age,depth)=>engine.render(60,true,[{start:0,end:.6,midi:60,phones:['A']}],
    depth,{...voice,natural:1,syllableAge:age,phraseTime:.6,joinIn:1}).tracks[1];
  const straight=audio(0,0), fresh=audio(0,1), tied=audio(.6,1);
  assert.deepEqual(fresh.slice(0,1800),straight.slice(0,1800));
  assert.notDeepEqual(fresh.slice(-1800),straight.slice(-1800));
  assert.notDeepEqual(tied.slice(0,1800),straight.slice(0,1800));
});

test('LF closure preserves the 220 Hz period and changes the spectrum without a level jump',()=>{
  const sample=extra=>render('A',57,{natural:0,...extra}).tracks[1].slice(3000,11820);
  const legacy=sample({});
  assert.deepEqual(sample({source:'legacy',closure:1}),legacy);
  const brightness=a=>{
    let delta=0,energy=0;
    for(let i=1;i<a.length;i++){
      delta+=(a[i]-a[i-1])**2;
      energy+=a[i]**2;
    }
    return delta/energy;
  };
  for(let step=0;step<=20;step++){
    const a=sample({source:'lf',closure:step/20});
    assert.ok(a.every(Number.isFinite));
    assert.notDeepEqual(a,legacy);
    let best=0,error=Infinity;
    for(let lag=88;lag<=112;lag++){
      let diff=0;
      for(let i=lag;i<a.length;i++) diff+=(a[i]-a[i-lag])**2;
      if(diff<error){error=diff;best=lag;}
    }
    assert.equal(best,100);
    const db=20*Math.log10(rms(a,0,a.length)/rms(legacy,0,legacy.length));
    assert.ok(Math.abs(db)<3,db);
  }
  assert.ok(brightness(sample({source:'lf',closure:1}))>brightness(sample({source:'lf',closure:0})));
});

test('LF vowel compensation tracks the pulse spectrum across registers',()=>{
  for(const closure of [0,.5,1]) for(const midi of [48,55,60,64,67,72,76]){
    const levels=[...'iIeaAOoWuUVR'].map(p=>20*Math.log10(rms(render(p,midi,{source:'lf',closure}).tracks[1],3000,9000)));
    assert.ok(Math.max(...levels)-Math.min(...levels)<7,closure+' '+midi);
  }
});

test('upper formants are independent and zero levels reproduce the classic tract',()=>{
  for(const source of ['lf','legacy']){
    const sample=extra=>render('sAiu',57,{source,...extra}).tracks[1];
    const original=sample({});
    assert.deepEqual(sample({tract:'five',f4:0,f5:0}),original);
    const fourth=sample({tract:'five',f4:1,f5:0});
    const fifth=sample({tract:'five',f4:0,f5:1});
    assert.notDeepEqual(fourth,original);
    assert.notDeepEqual(fifth,original);
    assert.notDeepEqual(fifth,fourth);
    const sung=render('A',57,{source,tract:'five',natural:0}).tracks[1];
    let best,err=Infinity;
    for(let lag=88;lag<=112;lag++){
      let diff=0;
      for(let i=3000;i<9000;i++) diff+=(sung[i]-sung[i-lag])**2;
      if(diff<err){err=diff;best=lag;}
    }
    assert.equal(best,100);
  }
});

test('expanded tract balances vowels and can switch size during a linked phrase',()=>{
  for(const source of ['legacy','lf']){
    for(const midi of [48,55,60,64,67,72,76]){
      const levels=[...'iIeaAOoWuUVR'].map(p=>20*Math.log10(rms(render(p,midi,{source,tract:'five'}).tracks[1],3000,9000)));
      assert.ok(Math.max(...levels)-Math.min(...levels)<7);
    }
    let carry;
    for(const tract of ['three','five','three']){
      const result=render('Aiu',60,{source,tract,carry,joinIn:.8,joinOut:.8,carryOut:true});
      assert.ok(result.tracks[1].every(Number.isFinite));
      assert.equal(result.state.z1.length,tract==='five'?5:3);
      carry=result.state;
    }
  }
});

test('coarticulation leads into the next vowel only near the boundary',()=>{
  for(const tract of ['three','five']) for(const source of ['legacy','lf']){
    const opts={tract,source,joinOut:.8,carryOut:true,coarticulation:1};
    const plain=render('A',60,opts);
    const linked=render('A',60,{...opts,nextPhone:'i'});
    assert.deepEqual(plain.tracks[1].slice(0,11025),linked.tracks[1].slice(0,11025));
    assert.notDeepEqual(plain.tracks[1].slice(-900),linked.tracks[1].slice(-900));
    assert.equal(linked.state.outgoing.length,linked.state.z1.length);
    assert.deepEqual(render('A',60,{...opts,nextPhone:'i',joinOut:0}).tracks,
      render('A',60,{...opts,joinOut:0}).tracks);
    assert.deepEqual(render('A',60,{...opts,nextPhone:'i',coarticulation:0}).tracks,plain.tracks);
  }
});

test('vowel timing distinguishes two syllables from a diphthong and preserves final stops',()=>{
  const full={coarticulation:1};
  assert.ok(Math.abs(render('elev',60,full).cues[2].beat-.3)<.05);
  for(const word of ['lAIt','deI','bOI','Aut']){
    const result=render(word,60,full);
    assert.equal(result.tracks[1].length,13230);
    assert.ok(result.tracks[1].every(Number.isFinite));
    assert.ok(result.cues.find(c=>['I','u'].includes(c.phone)).beat>.4);
    if(word.endsWith('t')) assert.equal(result.cues.at(-1).beat,render(word,60,{}).cues.at(-1).beat);
  }
  const demo=planVerse([{text:'My'},{text:'own'},{text:'light',extendsTo:[3,4]},
    {extend:true,from:2},{extend:true,from:2}]);
  assert.deepEqual([demo[2],demo[3],demo[4]],['lA','A','AIt']);
});

test('pulse motion is repeatable, independent of frication, and isolated per layer',()=>{
  const base={source:'lf',tract:'five',jitter:1,shimmer:1};
  const take=extra=>render('sA',57,{...base,...extra});
  const full=take({}), steady=take({jitter:0,shimmer:0});
  assert.deepEqual(full.tracks,take({}).tracks);
  assert.notDeepEqual(full.tracks[1],take({character:2.31}).tracks[1]);
  assert.notDeepEqual(full.tracks[1],steady.tracks[1]);
  // After the vowel starts, the edge track also contains crossfaded voicing.
  const onset=Math.round(full.cues[1].beat*full.rate);
  assert.ok(onset>0);
  assert.deepEqual(full.tracks[2].slice(0,onset),steady.tracks[2].slice(0,onset));
  assert.deepEqual(render('s',57,base).tracks[2],render('s',57,{}).tracks[2]);
  assert.deepEqual(take({jitter:0}).tracks[0],steady.tracks[0]);
  assert.notDeepEqual(take({jitter:0}).tracks[1],steady.tracks[1]);
  assert.deepEqual(take({natural:0}).tracks,take({natural:0,jitter:0,shimmer:0}).tracks);
  const saved={...full.state.motion};
  const linked=take({carry:full.state,joinIn:1,noiseSeed:42});
  assert.deepEqual(full.state.motion,saved);
  assert.notDeepEqual(linked.state.motion,take({noiseSeed:42}).state.motion);
});

test('full jitter stays within one cent on average across sustained registers',()=>{
  for(const midi of [40,48,57,69,76,84]){
    const duration=3;
    const {tracks,rate}=engine.render(60,true,[{start:0,end:duration,midi,phones:['A']}],0,
      {...voice,natural:1,jitter:1,shimmer:1,source:'lf',tract:'five'});
    const tone=tracks[0],cross=[];
    for(let i=1;i<tone.length;i++){
      if(tone[i-1]<0 && tone[i]>=0) cross.push(i-tone[i]/(tone[i]-tone[i-1]));
    }
    const hz=(cross.length-1)*rate/(cross.at(-1)-cross[0]);
    assert.ok(Math.abs(1200*Math.log2(hz/engine.hz(midi)))<1,midi+' '+hz);
    assert.ok(tracks[1].every(Number.isFinite));
  }
});

test('breath support steadies sustained vowels, effort shapes attacks and both leave pitch intact',()=>{
  for(const source of ['legacy','lf']){
    const take=(effort,support,extra={})=>engine.render(60,true,
      [{start:0,end:3,midi:60,phones:['A']}],0,
      {...voice,source,tract:'five',breathDrive:{effort,support},...extra});
    const soft=take(-1,.65),firm=take(1,.65);
    assert.deepEqual(soft.tracks[0],firm.tracks[0]);
    assert.ok(rms(firm.tracks[1],100,700)>rms(soft.tracks[1],100,700));
    const low=take(0,0),high=take(0,1);
    assert.ok(rms(high.tracks[1],53000,63000)>1.15*rms(low.tracks[1],53000,63000));
    const linked=take(0,1,{carry:high.state,joinIn:1});
    assert.ok(linked.state.breath.reserve<high.state.breath.reserve);
    assert.deepEqual(take(0,1,{carry:high.state,joinIn:0}).state.breath,high.state.breath);
    const hiss=effort=>render('s',60,{source,breathDrive:{effort,support:.5}}).tracks[2];
    assert.deepEqual(hiss(-1),hiss(1));
  }
});

import {registerPosition} from '../src/fake-book/singer.mjs';

test('auto register follows the voice center continuously, with manual and mechanical bypasses',()=>{
  for(const [id,[,center]] of Object.entries(singers)){
    if(['robot','vintage'].includes(id)){
      assert.equal(registerPosition(center,id,'chest'),null);
      continue;
    }
    assert.equal(registerPosition(center,id,'original'),null);
    for(const [i,mode] of ['chest','mix','head','falsetto'].entries()){
      assert.equal(registerPosition(center-5+i*8,id),i);
      assert.equal(registerPosition(center+20,id,mode),i);
    }
    let previous=0;
    for(let m=center-12;m<=center+24;m+=.125){
      const next=registerPosition(m,id);
      assert.ok(next>=previous && next-previous<.024);
      previous=next;
    }
  }
  assert.ok(registerPosition(60,'bass')>registerPosition(60,'soprano'));
});

test('four register colors preserve fundamental, timing and consonants on both sources',()=>{
  for(const source of ['legacy','lf']){
    const options={source,tract:'five',airiness:.08};
    const original=render('A',60,options);
    const takes=[0,1,2,3].map(register=>render('A',60,{...options,register}));
    assert.deepEqual(takes[1].tracks,original.tracks);
    for(const [i,take] of takes.entries()){
      assert.deepEqual(take.tracks[0],original.tracks[0]);
      assert.ok(take.tracks[1].every(Number.isFinite));
      assert.deepEqual(render('s',60,{...options,register:i}).tracks[2],render('s',60,options).tracks[2]);
      if(i) assert.notDeepEqual(take.tracks[1],takes[i-1].tracks[1]);
    }
    const follow=engine.render(60,true,[{start:0,end:.02,midi:65,phones:['A']}],0,
      {...voice,...options,register:3,carry:takes[0].state,joinIn:1});
    assert.ok(follow.state.register>0 && follow.state.register<3);
    assert.equal(takes[0].state.register,0);
  }
});

test('nasal and stop controls affect only their phones and preserve vowel timing',()=>{
  for(const source of ['legacy','lf']) for(const tract of ['three','five']){
    for(const p of 'mnNptkbdg'){
      const take=(nasality,stopDetail)=>render(p+'A',60,{source,tract,nasality,stopDetail});
      const original=take(0,0), full=take(1,1);
      const nasal='mnN'.includes(p);
      assert.deepEqual(full.cues,original.cues);
      assert.deepEqual(full.tracks[0],original.tracks[0]);
      assert.deepEqual(full.tracks,nasal?take(1,0).tracks:take(0,1).tracks);
      const end=Math.round(full.cues[1].beat*full.rate);
      assert.notDeepEqual(full.tracks[2].slice(0,end),original.tracks[2].slice(0,end));
      assert.deepEqual(full.tracks[1].slice(-2000),original.tracks[1].slice(-2000));
      const delta=20*Math.log10(rms(full.tracks[2],0,end)/rms(original.tracks[2],0,end));
      assert.ok(Math.abs(delta)<6,p+' '+delta);
      if(p==='t') assert.ok(delta<0);
    }
    assert.deepEqual(render('sAS',60,{source,tract,nasality:1,stopDetail:1}).tracks,
      render('sAS',60,{source,tract}).tracks);
  }
});

test('rapid consonant clusters remain finite across extreme vocal tract scales',()=>{
  for(const formant of [.65,1,2.1]) for(const phones of ['strIN','plAnt','bANk','mInd','gUd']){
    const result=engine.render(60,true,[{start:0,end:.085,midi:76,phones:[...phones]}],0,
      {...voice,formant,tract:'five',nasality:1,stopDetail:1,source:'lf',coarticulation:1});
    assert.ok(result.tracks.every(track=>track.length===Math.ceil(.085*result.rate) && track.every(Number.isFinite)));
    assert.ok(result.cues.every(c=>c.beat<.085));
  }
});

test('spectral morph preserves timing, bypasses absent clips and keeps the de-esser effective',()=>{
  const bank=JSON.parse(readFileSync('assets/audio/instruments/consonants/edges.json'));
  const clips=Object.fromEntries(Object.entries(bank.clips).map(([phone,list])=>
    [phone,list.map(({pcm})=>Float32Array.from(pcm,x=>x/32))]));
  const power=track=>track.reduce((sum,x)=>sum+x*x,0);
  for(const phone of 'stfT') for(const variant of [0,1]){
    const take=(spectralMorph,deEss=.7)=>render(phone+'i',60,
      {spectralMorph,deEss,consonantAudio:{clips,variant,amount:1}});
    const dry=take(0),morph=take(1);
    assert.deepEqual(dry.cues,morph.cues);
    assert.deepEqual(dry.tracks[0],morph.tracks[0]);
    assert.notDeepEqual(dry.tracks[2],morph.tracks[2]);
    assert.ok(Math.abs(10*Math.log10(power(morph.tracks[2])/power(dry.tracks[2])))<3);
    if(phone==='s') assert.ok(power(take(1,1).tracks[2])<power(take(1,0).tracks[2])*.2);
  }
  assert.deepEqual(render('si',60,{spectralMorph:1}).tracks,render('si',60,{}).tracks);
});

import {singerIdentity,identities} from '../src/fake-book/singer-identity.mjs';

test('singer identities preserve note and consonant timing across both sources and tracts',()=>{
  for(const source of ['lf','legacy']) for(const tract of ['three','five']){
    const base=render('sAit',60,{source,tract});
    const colors=new Set();
    for(const singerIdentityName of Object.keys(identities)){
      const opts={singerIdentity:singerIdentityName,singerIdentityAmount:100};
      const identity=singerIdentity(opts);
      const result=render('sAit',60,{source,tract,identity});
      assert.deepEqual(result.cues,base.cues);
      assert.deepEqual(result.tracks[0],base.tracks[0]);
      const onset=Math.round(base.cues[1].beat*base.rate);
      assert.deepEqual(result.tracks[2].slice(0,onset),base.tracks[2].slice(0,onset));
      assert.ok(result.tracks[1].every(Number.isFinite));
      colors.add(rms(result.tracks[1],3000,8000));
      assert.equal(singerIdentity({...opts,singerIdentityAmount:0}),null);
      assert.equal(singerIdentity({...opts,singerVoice:'robot'}),null);
      assert.equal(singerIdentity({...opts,singerVoice:'vintage'}),null);
    }
    assert.equal(colors.size,4);
  }
});
