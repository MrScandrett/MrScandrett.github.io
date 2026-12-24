// Usage: node scripts/build/build-fake-book-diction.mjs cmudict.dict path/to/FSDD/recordings
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [dict,folder]=process.argv.slice(2);
const root=new URL('../../',import.meta.url);
const {tunes}=JSON.parse(readFileSync(new URL('data/fake-book.json',root)));
const words=new Set();
for(const t of tunes) for(const v of t.lyrics?.verses||[]){
  const text=v.text.replace(/-\s*(?:[|_]\s*)*/g,'').toLowerCase().replaceAll('’',"'");
  for(const w of text.match(/[a-z']+/g)||[]) words.add(w);
}
const phones={AA:'A',AE:'a',AH:'V',AO:'O',AW:'Au',AY:'AI',EH:'e',ER:'R',EY:'eI',IH:'I',
  IY:'i',OW:'o',OY:'OI',UH:'W',UW:'u',SH:'S',CH:'tS',JH:'J',ZH:'Z',TH:'T',DH:'D',NG:'N',HH:'h'};
const starts=new Set('bl br dr fl fr gl gr kl kr pl pr sk sl sm sn sp st sw tr tw skr spr str tr dr kw'.split(' '));
const out={};
for(const line of readFileSync(dict,'utf8').split(/\r?\n/)){
  const [word,...tokens]=line.split('#')[0].trim().split(/\s+/);
  if(!words.has(word)) continue;
  const parts=[];
  let pending='';
  for(const token of tokens){
    const code=token.replace(/\d/,'');
    const sound=token==='AH0'?'U':phones[code]||code.toLowerCase();
    if(!/\d/.test(token)){pending+=sound;continue;}
    if(parts.length){
      let cut=pending==='N'?1:Math.max(0,pending.length-1);
      while(cut && starts.has(pending.slice(cut-1))) cut--;
      parts[parts.length-1]+=pending.slice(0,cut);
      pending=pending.slice(cut);
    }
    parts.push(pending+sound);
    pending='';
  }
  if(parts.length) out[word]=parts.join(' ')+pending;
}
const license=readFileSync(new URL('assets/audio/instruments/consonants/CMUdict-LICENSE.txt',root),'utf8');
writeFileSync(new URL('src/fake-book/english-diction.mjs',root),
  '/* CMUdict subset from https://github.com/cmusphinx/cmudict\n'+license+'*/\nexport default '+JSON.stringify(out,null,2)+';\n');

// Millisecond windows of frication or release only. The vowels remain pitched by the singer.
const windows={s:[[6,'jackson',160,260],[6,'jackson',585,685]],t:[[2,'jackson',0,50],[8,'yweweler',248,292]],
  f:[[4,'jackson',0,39],[5,'yweweler',0,42]],T:[[3,'yweweler',0,59],[3,'nicolas',0,42]]};
const clips={};
for(const [phone,rows] of Object.entries(windows)){
  clips[phone]=rows.map(([digit,speaker,start,end])=>{
    const source=digit+'_'+speaker+'_0.wav';
    const file=readFileSync(join(folder,source)), offset=file.indexOf('data')+8;
    if(offset<8 || file.readUInt32LE(24)!==8000 || file.readUInt16LE(34)!==16) throw Error(source);
    const data=Array.from({length:(end-start)*8},(_,i)=>file.readInt16LE(offset+2*(8*start+i)));
    let low=0;
    const filtered=data.map(v=>{low+=.48*(v-low);return v-low;});
    const rms=Math.sqrt(filtered.reduce((a,v)=>a+v*v,0)/data.length);
    return {source,start,end,pcm:filtered.map(v=>Math.round(32*Math.max(-3,Math.min(3,v/rms))))};
  });
}
writeFileSync(new URL('assets/audio/instruments/consonants/edges.json',root),JSON.stringify({
  credit:'Free Spoken Digit Dataset contributors (Jakobovski/FSDD), jackson, nicolas and yweweler. Excerpted, filtered and normalized, CC BY-SA 4.0. https://github.com/Jakobovski/free-spoken-digit-dataset https://creativecommons.org/licenses/by-sa/4.0/',
  rate:8000,clips})+'\n');
console.log(Object.keys(out).length,'CMUdict words');
