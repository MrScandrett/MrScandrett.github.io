// Supply the source/vocalset directory from mblackman/vocalset-vowel-voicebanks.
// Source: VocalSet, Wilkins et al. (2018), CC BY 4.0. See the output credits.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {analyzeVowel} from '../../src/fake-book/vowel-samples.mjs';
const root=process.argv[2];
if(!root) throw Error('Provide the directory of long straight WAVs.');
const out=new URL('../../assets/audio/instruments/vocalset/',import.meta.url);
mkdirSync(out,{recursive:true});
const bank={credit:'VocalSet, Wilkins, Seetharaman, Wahl & Pardo (2018), CC BY 4.0. Excerpted, downsampled, normalized and looped. https://zenodo.org/records/1442513',voices:{}};
for(const id of ['m8','m1','m2','f8','f5','f1']){
  const vowels=bank.voices[id]={};
  for(const vowel of 'aeiou'){
    const name=id+'_long_straight_'+vowel+'.wav';
    const wav=readFileSync(join(root,name));
    const offset=wav.indexOf('data')+8;
    if(offset<8 || wav.readUInt32LE(24)!==44100 || wav.readUInt16LE(22)!==1 || wav.readUInt16LE(34)!==16) throw Error(name);
    const frames=wav.readUInt32LE(offset-4)/2;
    const start=offset+2*Math.floor((frames-17640)/2)-(id==='m2' && vowel==='i'?6000:0);
    const x=Float32Array.from({length:17640},(_,i)=>wav.readInt16LE(start+i*2)/32768);
    const {data,rate,hz}=analyzeVowel({sampleRate:44100,duration:.4,getChannelData:()=>x});
    // Align the first harmonic for register and vowel crossfades.
    let re=0,im=0;
    for(let i=0;i<data.length;i++){
      const angle=2*Math.PI*hz*i/rate;
      re+=data[i]*Math.cos(angle); im+=data[i]*Math.sin(angle);
    }
    const shift=Math.round(Math.atan2(im,re)*rate/(2*Math.PI*hz));
    const pcm=Buffer.alloc(data.length*2);
    for(let i=0;i<data.length;i++){
      pcm.writeInt16LE(Math.round(data[(i+shift+data.length)%data.length]*32767),i*2);
    }
    vowels[vowel]={hz,rate,pcm:pcm.toString('base64')};
  }
}
writeFileSync(new URL('vowels.json',out),JSON.stringify(bank)+'\n');
