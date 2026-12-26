import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTune} from '../../src/fake-book/melody.mjs';
import {chordTones,chordAt} from '../../src/fake-book/chords.mjs';
import {NAT} from '../../src/fake-book/pitches.mjs';
import {arrangeVocals} from '../../src/fake-book/vocal-ensemble.mjs';
const {tunes}=JSON.parse(readFileSync(new URL('../../data/fake-book.json',import.meta.url)));
let songs=0,checked=0;
for(const raw of tunes.filter(t=>t.lyrics)){
  const {events:concert,chords:concertChords}=parseTune(raw);
  const view={concert,concertChords};
  songs++;
  for(const [singerGroup,count,singerDirection] of [
    ['solo',1],['duet',2,'above'],['duet',2,'below'],['backing',3],['satb',4]
  ]){
    const lines=arrangeVocals(view,{singerGroup,singerOctave:'0',singerDirection});
    lines.forEach((line,i)=>{
      const note=concert[i];
      if(!note.p) return assert.equal(line,null);
      const chord=chordAt(concertChords,note.start);
      assert.equal(line[0],note.p.midi);
      assert.equal(line.length,chord?count:1,raw.id+' '+line);
      if(!chord) return;
      const tones=chordTones(chord).map(t=>t.pc);
      const bass=chord.bass?(NAT[chord.bass.l]+chord.bass.a+12)%12:tones[0];
      for(let j=1;j<line.length;j++){
        assert.ok(singerDirection==='above'?line[j]>line[j-1]:line[j]<line[j-1]);
        if(j===3) assert.equal(line[j]%12,bass);
        else assert.ok(tones.includes(line[j]%12));
      }
      checked++;
    });
  }
}
assert.ok(checked>0);
console.log({songs,checked});
