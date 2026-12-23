// Sung syllables for lyrics that are not English. A verse names its language with
// "lang" in data/fake-book.json. Phones are the Daisy Bell set, so sounds English
// lacks use the nearest neighbor (Hebrew and Ukrainian "kh" become h).
const spellings={
  he:{ch:'h',kh:'h',tz:'ts',sh:'S',ei:'eI',ai:'AI',kk:'k'},
  ja:{sh:'S',ch:'tS',ts:'ts'},
  uk:{shch:'StS',ch:'tS',sh:'S',kh:'h',zh:'Z',oj:'OI',ej:'eI',yj:'I',ia:'yA',iu:'yu'}
};
const letters={a:'A',e:'e',i:'i',o:'o',u:'u',c:'k',q:'k',x:'ks',j:'J'};
const french={
  au:'o',clair:'kler',de:'dU',la:'lA',lune:'lu nU',mon:'mOn',ami:'A mi',pierrot:'pye ro',
  pretemoi:'pre tU mwA',ta:'tA',plume:'plu mU',pour:'pur',ecrire:'e krir',un:'Un',mot:'mo',
  ma:'mA',chandelle:'SAn del',est:'e',morte:'mOr tU',je:'ZU',nai:'ne',plus:'plu',feu:'fU',
  ouvremoi:'u vrU mwA',porte:'pOr tU',lamour:'lA mur',dieu:'dyU',frere:'fre rU',jacques:'ZA kU',
  dormezvous:'dOr me vu',sonnez:'sO ne',les:'le',matines:'mA ti nU',din:'dan',dan:'dAn',don:'dOn'
};

export const languages=['fr',...Object.keys(spellings)];
// A whole word, already split into sung syllables, or '' when it is not listed.
export function foreignWord(word,lang){
  return lang==='fr' && Object.hasOwn(french,word) ? french[word] : '';
}
// One romanized syllable. These spellings give each vowel letter a single sound.
export function foreignSyllable(text,lang){
  const map=spellings[lang];
  if(!map) return '';
  let out='';
  for(let i=0;i<text.length;){
    const key=[4,2].map(n=>text.slice(i,i+n)).find(k=>Object.hasOwn(map,k));
    if(key){out+=map[key];i+=key.length;continue;}
    const c=text[i++];
    // Ukrainian y is a vowel unless another vowel follows. A final h is silent.
    if(c==='y' && lang==='uk' && !/[aeiou]/.test(text[i]||'')) out+='I';
    else if(c==='h' && i===text.length && out) continue;
    else out+=letters[c]||c;
  }
  // The Japanese syllabic n still needs a pitched nucleus.
  return /[iIeaAOouWUVR]/.test(out) ? out : 'U'+out;
}
