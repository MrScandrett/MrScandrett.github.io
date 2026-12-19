import english from './english-diction.mjs';
import {foreignWord,foreignSyllable} from './foreign-diction.mjs';
// Daisy Bell phones. Spaces mark sung syllables, independent of printed hyphen position.
const lexicon = {
  a:'U',the:'DU',and:'and',to:'tu',you:'yu',i:'AI',me:'mi',in:'In',of:'Vv',my:'mAI',
  on:'On',for:'fOr',is:'Iz',be:'bi',love:'lVv',all:'Ol',oh:'o',with:'wID',go:'go',
  that:'Dat',it:'It',day:'deI',la:'lA',sweet:'swit',your:'yOr',down:'dAun',way:'weI',
  im:'AIm',we:'wi',was:'wVz',come:'kVm',when:'wen',one:'wVn',up:'Vp',o:'o',what:'wVt',
  they:'DeI',home:'hom',are:'Ar',so:'so',no:'no',she:'Si',lord:'lOrd',just:'JVst',
  two:'tu',here:'hir',but:'bVt',by:'bAI',dont:'dont',he:'hi',true:'tru',this:'DIs',
  out:'Aut',where:'wer',will:'wIl',three:'Tri',now:'nAu',who:'hu',old:'old',there:'Der',
  pear:'per',good:'gWd',do:'du',as:'az',our:'Aur',born:'bOrn',aint:'eInt',its:'Its',
  her:'hR',doves:'dVvz',birds:'bRdz',from:'frVm',dear:'dir',youll:'yul',like:'lAIk',
  sky:'skAI',his:'hIz',through:'Tru',five:'fAIv',have:'hav',blue:'blu',how:'hAu',
  bells:'belz',four:'fOr',theres:'Derz',hear:'hir',gone:'gOn',new:'nu',could:'kWd',
  would:'wWd',should:'SWd',or:'Or',world:'wRld',life:'lAIf',ive:'AIv',heart:'hArt',
  know:'no',why:'wAI',more:'mOr',tis:'tIz',while:'wAIl',shall:'Sal',say:'seI',
  fair:'fer',cant:'kant',youve:'yuv',ill:'AIl',youre:'yOr',thee:'Di',christ:'krAIst',
  eight:'eIt',each:'itS',soul:'sol',eyes:'AIz',time:'tAIm',bye:'bAI',row:'ro',
  snow:'sno',find:'fAInd',ride:'rAId',sleigh:'sleI',ye:'yi',once:'wVns',give:'gIv',
  some:'sVm',lamb:'lam',oer:'Or',climbed:'klAImd',wheels:'wilz',bus:'bVs',star:'stAr',
  stars:'stArz',little:'lI tUl',twinkle:'twIN kUl',wonder:'wVn dR',above:'U bVv',
  diamond:'dAI mUnd',mary:'me ri',spider:'spAI dR',itsy:'It si',bitsy:'bIt si',
  water:'wO tR',gently:'Jen tli',merrily:'me rI li',merry:'me ri',happy:'ha pi',
  birthday:'bRT deI',joyful:'JOI fUl',glory:'glO ri',holy:'ho li',baby:'beI bi',
  christmas:'krIs mUs',georgia:'JOr JU',jingle:'JIN gUl',turtle:'tR tUl',
  partridge:'pAr trIJ',over:'o vR',morning:'mOr nIN',calling:'kO lIN',away:'U weI',
  early:'R li',only:'on li',open:'o pUn',jesus:'Ji zUs',every:'ev ri',evry:'ev ri',
  mulberry:'mVl be ri',donald:'dOn Uld',macdonald:'mak dOn Uld',frere:'fre rU',
  jacques:'ZA kU',dormez:'dOr me',matines:'mA ti nU',sonnez:'sO ne',
  tle:'tUl',kle:'kUl',ly:'li',ry:'ri',sy:'si',ing:'IN',er:'R',der:'dR',ful:'fUl',
  // CMUdict lists these as initials, or gives the wrong one of two pronunciations.
  baa:'ba',ach:'Ak',wind:'wInd',live:'lIv',read:'rid',
  // Contractions, dialect and compounds that CMUdict does not list.
  blow:'blo',seven:'se vUn',eleven:'I le vUn',eleventh:'I le vUnT',flowrs:'flAurz',opning:'op nIN',
  gladness:'glad nUs',oink:'OINk',waterspout:'wO tR spAut',bobtails:'bOb teIlz',
  aswimming:'U swI mIN',aleaping:'U li pIN',funs:'fVnz',dollies:'dO liz',fa:'fA',
  creations:'kri eI SUnz',messiahs:'mU sAI Uz',saviour:'seI vyR',saviours:'seI vyRz',
  evrywhere:'ev ri wer',evrybodys:'ev ri bO diz',rejoices:'rI JOI sIz',wenceslas:'wen sUs lUs',
  gathring:'gaD rIN',horah:'hO rU',dreidels:'dreI dUlz',latkes:'lAt kUz',turelu:'tu rU lu',fum:'fum',
  discourteously:'dIs kR tes li',greensleeves:'grin slivz',syne:'zAIn',eer:'er',evnin:'iv nIn',
  sycamores:'sI kU mOrz',newmown:'nu mon',misbehavin:'mIs bi heI vIn',savin:'seI vIn',
  flirtin:'flR tIn',wondring:'wVn drIN',hiho:'hAI ho',confessin:'kUn fe sIn',whisperin:'wIs pR In',
  lovin:'lV vIn',quarrelin:'kwO rUl In',guessin:'ge sIn',dreamin:'dri mIn',ablowin:'U blo In',
  welladay:'wel U deI',wayfaring:'weI fe rIN',southren:'sVD rUn',daydawn:'deI dOn',
  nightienight:'nAI ti nAIt',sunbeams:'sVn bimz',tunesful:'tunz fUl',oppressd:'U prest',pharoh:'fe ro',
  quietlike:'kwAI Ut lAIk',ourselves:'Aur selvz',remembering:'rI mem brIN',desires:'dI zAIRz',
  orleans:'Or linz',radiant:'reI dyUnt',blessed:'ble sId',israel:'Iz rel'
};
const clusters={sh:'S',ch:'tS',th:'T',ng:'N',ph:'f',ck:'k',qu:'kw',wh:'w',wr:'r',kn:'n',c:'k',q:'k',x:'ks',j:'J'};
const consonants=s=>(s.replace(/(.)\1+/g,'$1').match(/sh|ch|th|ng|ph|ck|qu|wh|wr|kn|[bcdfghjklmnpqrstvwxyz]/g)||[])
  .map(c=>clusters[c]||c).join('');
const sounds={ee:'i',ea:'i',oo:'u',ai:'eI',ay:'eI',oa:'o',ow:'Au',ou:'Au',oy:'OI',oi:'OI',
  igh:'AI',ar:'Ar',or:'Or',er:'R',ir:'R',ur:'R',aw:'O',au:'O',a:'a',e:'e',i:'I',o:'O',u:'V',y:'i'};
const clean=s=>String(s).normalize('NFD').toLowerCase().replace(/[^a-z]/g,'');
function dictionary(text){
  const key=String(text).toLowerCase().replaceAll('’',"'").replace(/[^a-z']/g,'');
  return Object.hasOwn(english,key) ? english[key] : '';
}
export function interpret(text,lang){
  let word=clean(text);
  const foreign=lang && (foreignWord(word,lang).replaceAll(' ','') || foreignSyllable(word,lang));
  if(foreign) return foreign;
  if(Object.hasOwn(lexicon,word)) return lexicon[word].replaceAll(' ','');
  const entry=dictionary(text);
  if(entry) return entry.replaceAll(' ','');
  // Soft c, and qu as one consonant, before looking for the vowel.
  word=word.replace(/c(?=[eiy])/g,'s').replace(/qu(?=[aeiouy])/g,'kw');
  const m=word.match(/igh|ee|ea|oo|ai|ay|oa|ow|ou|oy|oi|ar|or|er|ir|ur|aw|au|[aeiou]|y(?![aeiou])/);
  if(!m) return consonants(word)+'U';
  const tail=word.slice(m.index+m[0].length);
  const long=/^[^aeiou]+e[s]?$/.test(tail)&&({a:'eI',i:'AI',o:'o',u:'yu'})[m[0]];
  return consonants(word.slice(0,m.index))+(long||sounds[m[0]])+consonants(tail.replace(/([bdglmnrv]e?)s$/,'$1z'));
}

const plans=new WeakMap();
export function planVerse(lyrics){
  if(plans.has(lyrics)) return plans.get(lyrics);
  const plan={}, entries=Object.entries(lyrics).filter(([,s])=>s?.text);
  for(let i=0;i<entries.length;){
    const start=i;
    do { i++; } while(i<entries.length && entries[i-1][1].hyphen);
    const group=entries.slice(start,i);
    const key=group.map(([,s])=>clean(s.text)).join('');
    const spelling=group.map(([,s])=>s.text).join('');
    const lang=group[0][1].lang;
    const entry=lang ? foreignWord(key,lang) : Object.hasOwn(lexicon,key)?lexicon[key]:dictionary(spelling);
    const parts=entry ? entry.split(' ') : [];
    // "e‿lev-enth" sings two syllables on its first note.
    const counts=group.map(([,s])=>s.text.split('‿').length);
    const tied=parts.length===counts.reduce((a,b)=>a+b,0);
    let used=0;
    group.forEach(([index,s],j)=>{
      const phones=entry && parts.length===group.length ? parts[j]
        : tied ? parts.slice(used,used+counts[j]).join('')
        : lang ? interpret(s.text,lang) : s.text.split('‿').map(t=>interpret(t)).join('');
      used+=counts[j];
      plan[index]=phones;
      if(!s.extendsTo?.length) return;
      // Carry the nucleus. Finish the diphthong and release only on the last note.
      const nucleus=phones.search(/[iIeaAOouWUVR]/);
      if(nucleus<0) return;
      plan[index]=phones.slice(0,nucleus+1);
      for(const next of s.extendsTo) plan[next]=next===s.extendsTo.at(-1)?phones.slice(nucleus):phones[nucleus];
    });
  }
  plans.set(lyrics,plan);
  return plan;
}

// Link adjacent sung syllables only inside the same phrase. A shared closing
// and opening consonant gets one release on the new note.
export function linkedPhones(plan,index,phrase){
  const current=plan[index];
  const next=phrase.joinOut && plan[phrase.nextSrc];
  const result=[...current];
  if(next && result.at(-1)===next[0] && 'stdfkgpbvzSmnlNr'.includes(next[0])) result.pop();
  return result;
}
