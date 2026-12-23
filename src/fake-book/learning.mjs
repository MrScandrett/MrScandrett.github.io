import {mod, keyPc, noteName, NAT} from './pitches.mjs';
import {chordTones, chordPitch} from './chords.mjs';
import {profileOf} from './instruments.mjs';

export const profileKeys = ('zoom names nameStyle beatCounts chordScale lyricScale highContrast octave showLyrics showFingers showBass showTab showPos measureShapes saxFingers voicing tabStyle tabSpan tabPick tabSize tabNames tabColors tabBoard tabPos tabPosKey tabLock tabAvoid tabSpace tabPaper vPos vOpen vBoard vColors vFingers vSize vStyle vPaper bassStudy pianoStudy solfege breathHints noteRange fitNotes articulation').split(' ');
export function snapshot(options) {
  return Object.fromEntries(profileKeys.map(key=>[key,options[key]]));
}
export function studyPreset(player, level) {
  const easy=level==='beginner', guided=level!=='advanced';
  const p={zoom:easy?1.5:guided?1.2:1,names:easy,nameStyle:'under',beatCounts:easy?'quarter':'off',
    chordScale:easy?1.25:1,lyricScale:easy?1.25:1,showFingers:false,measureShapes:false,
    saxFingers:guided && !!profileOf(player)?.chart,showPos:false,breathHints:guided,
    solfege:false,voicing:'smooth',showTab:false};
  if(player==='piano') Object.assign(p,{showFingers:guided,showBass:!easy,
    voicing:easy?'shellSmooth':guided?'smooth':'melodyTop',measureShapes:guided,pianoStudy:'both'});
  if(player==='guitar') Object.assign(p,{showTab:true,tabStyle:easy?'melody':guided?'doubles':'chord',
    tabSize:easy?1.4:guided?1.2:1,tabSpan:easy?3:guided?4:0,tabBoard:guided,tabNames:easy,
    tabColors:guided,tabPick:guided,tabAvoid:false,tabLock:false,tabPos:'auto',tabPaper:guided?'student':'plain'});
  if(player==='violin') Object.assign(p,{showPos:guided,vPos:easy?'1':'auto',vStyle:'melody',
    vBoard:guided,vColors:guided,vFingers:guided,vSize:easy?1.5:guided?1.25:1,vPaper:guided?'student':'plain'});
  if(player==='voice') Object.assign(p,{showLyrics:true,names:guided,solfege:guided});
  if(player==='bass') Object.assign(p,{bassStudy:easy?'roots':guided?'walk':'score',showBass:true});
  return p;
}

export function syllable(p,key) {
  return ['Do','Di','Re','Ri','Mi','Fa','Fi','Sol','Si','La','Li','Ti'][mod(p.midi-keyPc(key),12)];
}
export function bassStudy(chords, style) {
  const events=[];
  let last=40;
  for(const c of chords) {
    const tones=chordTones(c).map(t=>t.pc);
    const first=c.bass?mod(NAT[c.bass.l]+c.bass.a,12):tones[0];
    for(let i=0;i<c.dur-1e-6;i++) {
      const pc=i?tones[i%tones.length]:first;
      const above=last+mod(pc-last,12);
      last=above>52 || (above-last>6 && above>=40)?above-12:above;
      const p=chordPitch(c,last);
      events.push({start:c.start+i,dur:style==='roots'?c.dur:Math.min(1,c.dur-i),p,ps:[p]});
      if(style==='roots') break;
    }
  }
  return events;
}
export function drumHand(name,style) {
  return name!=='kick' && (name!=='hat'||['rock','twobeat','bossa'].includes(style));
}
export function drumAllowed(part,name,style,beat) {
  if(part==='basic') return ['kick','snare','rim'].includes(name) && Math.abs(beat-Math.round(beat))<1e-6;
  if(part==='hands'||part==='feet') return drumHand(name,style)===(part==='hands');
  return true;
}
export function studyHint(player,view) {
  const notes=view.written.filter(e=>e.p);
  if(!notes.length) return 'Chord chart only. Practice one change at a time.';
  const low=notes.reduce((a,b)=>a.p.midi<b.p.midi?a:b).p;
  const high=notes.reduce((a,b)=>a.p.midi>b.p.midi?a:b).p;
  const name=p=>noteName(p)+p.o;
  const range=profileOf(player)?.full;
  let hint='Written melody '+name(low)+'–'+name(high)+'. ';
  if(view.notesMoved) hint+=view.notesMoved+(view.notesMoved===1?' note was':' notes were')+' moved an octave to fit. ';
  if(range&&(low.midi<range[0]||high.midi>range[1])) hint+='Outside the suggested practice range. Try another octave or key. ';
  return hint+({piano:'Play the melody alone, then add the lower notes. Keep shared notes down.',
    guitar:'Start with single notes to avoid barres. Tap a TAB number to compare fingerings with picking enabled.',
    violin:'Try one bow per note. Reverse direction on the next attack, keeping tied notes together.',
    bass:'The lower staff shows your line. Start on the bass note of each chord. Slash chords use the indicated bass.',
    voice:'Choose a comfortable octave. Movable Do starts on the tonic. Breathe at rests.',
    alto:'Turn on Fingerings to see which keys to press.',tenor:'Turn on Fingerings to see which keys to press.',
    trombone:'Turn on Fingerings to see slide positions that keep the slide close.',
    cello:'Turn on Fingerings to see the string and finger for each note.'
  }[player]||'Count the rests and practice one phrase at a time.');
}
