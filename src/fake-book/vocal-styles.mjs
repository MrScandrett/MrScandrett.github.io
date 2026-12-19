// Relative adjustments keep the singer's timbre and the student's controls intact.
// Pitch gestures are in cents and apply only within the sung vowel.
export const vocalStyles={
  neutral:{label:'Neutral',hint:''},
  jazz:{label:'Jazz',hint:'Listen for soft entrances, a small scoop and a falling phrase ending.',
    slope:.13,air:.08,attack:1.9,depth:.7,delay:.18,scoop:48,fall:65,diction:.88,glide:.058},
  gospel:{label:'Gospel',hint:'Listen for a strong entrance, rising pitch and a swell on sustained vowels.',
    slope:-.14,attack:.7,depth:1.4,delay:.08,scoop:85,swell:.3,glide:.078},
  opera:{label:'Opera',hint:'Listen for connected vowels, broad vibrato and a gradual crescendo.',
    slope:-.08,attack:1.55,depth:1.75,rate:1.08,swell:.24,glide:.09,legato:.28,articulation:.83},
  folk:{label:'Folk',hint:'Listen for a straighter pitch and clearly separated consonants.',
    slope:.07,attack:.78,depth:.22,legato:-.42,articulation:1.18,diction:1.17},
  pop:{label:'Pop',hint:'Listen for a bright, airy tone and late vibrato on longer notes.',
    slope:-.1,air:.14,attack:.68,depth:.75,delay:.25,scoop:22,articulation:.86,drive:.47}
};

export function vocalStyle(opts,phrase,extended){
  const profile=vocalStyles[opts.singerStyle];
  if(!profile || profile===vocalStyles.neutral || opts.singerStyleAmount===0) return null;
  const amount=(opts.singerStyleAmount ?? 75)/100;
  const mix=(key,base=1)=>base+((profile[key] ?? base)-base)*amount;
  const bends=opts.singerVoice==='robot'||opts.singerVoice==='vintage'?0:1;
  return {
    slope:mix('slope',0),air:mix('air',0),attack:mix('attack'),
    depth:mix('depth'),rate:mix('rate'),delay:mix('delay',0),
    scoop:extended?0:mix('scoop',0)*bends*(phrase.joinIn?.35:1),
    fall:phrase.joinOut?0:mix('fall',0)*bends,
    swell:mix('swell',0),glide:mix('glide',0),legato:mix('legato',0),
    articulation:mix('articulation'),diction:mix('diction'),drive:mix('drive',0)
  };
}
