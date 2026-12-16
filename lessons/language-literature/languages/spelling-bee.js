'use strict';
// Uppercase marks the spelling pattern. The underscore becomes the spoken word.
const decks = [
`cAt|A pet that meows|The _ chased a mouse.
mAp|A drawing of places|We used a _ to find the lake.
hEn|A female chicken|The _ laid an egg.
nEt|A mesh for catching things|I caught a fish in my _.
pIg|A farm animal that oinks|The _ rolled in mud.
lId|A cover for a jar|Twist the _ to open it.
fOx|A wild animal with a bushy tail|The red _ ran into its den.
pOt|A deep cooking container|Soup bubbled in the _.
sUn|Our nearest star|The _ shines during the day.
drUm|An instrument you hit|I tapped a beat on the _.`,
`SHip|A large boat|The _ sailed across the ocean.|Two letters make the first sound.
CHin|The part of your face below your mouth|He rested his _ on his hand.|Two letters make the first sound.
THumb|The shortest, thickest digit on a hand|I pressed the button with my _.|TH starts the word. The final B is silent.
rAIn|Water falling from clouds|The _ filled the puddles.|AI makes a long A.
trEE|A plant with a trunk|A bird nested in the _.|EE makes a long E.
bOAt|A small watercraft|We rowed the _ across the pond.|OA makes a long O.
mOOn|Earth’s natural satellite|We saw a full _ tonight.|OO sounds like the vowel in food.
beaCH|A sandy shore|We built a castle on the _.|CH makes the final sound.
duCK|A bird that quacks|The _ paddled past us.|CK follows a short vowel.
clOUd|A mass of tiny droplets in the sky|A gray _ hid the sun.|OU sounds like the vowel in cow.`,
`Knot|A fastening made by tying string|Tie the rope in a _.|K is silent before N.
Knee|The joint in the middle of your leg|I bent my _ to sit down.|K is silent before N.
Write|To put words on paper|Please _ your name.|W is silent before R.
Wrist|The joint between your hand and arm|I wear a watch on my _.|W is silent before R.
lamB|A young sheep|The _ followed its mother.|Final B is silent after M.
climB|To go upward|We can _ the hill.|Final B is silent after M.
niGHt|The dark part of a day|Stars shine at _.|GH is silent in IGH.
liGHt|What helps us see|Turn on the _ to read.|GH is silent in IGH.
lisTen|To pay attention to sound|Close your eyes and _ to the music.|The T is silent.
isLand|Land surrounded by water|We sailed around the _.|The S is silent.`,
`neCeSSary|Required or essential|Water is _ for life.|One C and two S letters.
rHYthm|A pattern of beats|Clap the _ of the song.|H follows R and Y acts as a vowel.
sePArate|To divide into groups|Please _ the colors.|Remember the A after P.
beAUtiful|Lovely to look at|The sunset was _.|EAU stays together as in beauty.
toMoRRow|The day after today|We will meet _ morning.|One M and two R letters.
scIEnce|The study of nature through evidence|We tested a prediction in _ class.|I comes before E here.
equiPMent|Tools needed for a task|Pack the camping _ before we leave.|Add ment to equip without doubling P.
suCCeSS|A good result|The concert was a _.|Double both C and S.
librARy|A place to borrow books|I returned my books to the _.|Keep both R letters in the word.
curiOsity|A desire to learn|The strange sound sparked my _.|Curious loses its second U before ity.`,
`aCCident|An unexpected mishap|The spill was an _.|Double C makes two sounds here.
calEndar|A chart of dates|Mark Friday on the _.|Remember E in the middle and AR at the end.
deSSert|A sweet course after dinner|We had peaches for _.|Save room for two S letters.
preSSure|Force per unit area|The tire lost air _.|Double S sounds like SH.
busiNEss|Work involving buying or selling|She runs a small _.|Busy changes Y to I before ness.
frIEndship|A bond between pals|Their _ lasted years.|Keep IE in friend.
muSCle|Tissue that contracts to move the body|Each _ pulled on a bone.|The C is silent.
paTIEnce|The ability to wait calmly|Fishing takes _.|Keep the T and IE from patient.
courAGE|Bravery|It took _ to speak up.|Keep the final E for soft G.
jourNEY|A trip|The _ took a week.|End with EY as in valley.`,
`aCCoMModation|A place to stay|The lodge provided _ for hikers.|Make room for two Cs and two Ms.
coMMiTTee|A group assigned a task|The _ chose a new logo.|Three pairs appear in order, MM, TT and EE.
exiSTEnce|The state of being real|Fossils show the _ of ancient species.|Add ence to exist.
priviLEGe|A special right|Voting was a rare _ there.|No D before the soft G.
conSCience|An inner sense of right and wrong|My _ told me to confess.|Find science after con.
temPERature|A measure of how hot something is|The _ fell overnight.|Keep the first E after P even in fast speech.
guARantee|A firm promise|The watch came with a _.|Begin with GUAR and end with EE.
pronUNciation|The way a word is spoken|We checked the _ in a dictionary.|Pronounce loses the O in OUN.
reCEIpt|A written record of payment|Keep the _ for returns.|EI follows C and P is silent.
parALLel|Running side by side at a constant distance|The tracks ran _ to the road.|Two Ls together and one at the end.`,
`mneMONic|A memory aid|The rhyme was a useful _.|Start with silent M and end with IC.
onomaTOPOEia|The use of words that imitate sounds|Buzz is an example of _.|Break it into onoma, topo and eia.
RHetoric|The art of persuasive language|The speech showed skill in _.|Start with RH and use one T.
misCELLaneous|Of various kinds|We sorted the _ items.|Keep SC and double L.
perseVERance|Steady effort despite difficulty|The long climb required _.|Drop the final E of persevere before ance.
equiLIBrium|A state of balance|The scale reached _.|Equi means equal. Follow it with librium.
hyPOThesis|An explanation that can be tested|The experiment tested our _.|Join hypo and thesis.
aRCHaeology|The study of past people through material remains|Pottery is important in _.|Remember CH followed by AE.
fluORescence|Light emitted during excitation|The mineral showed green _ under ultraviolet light.|Keep U before O and SC before ence.
sYMMetry|Balance between corresponding parts|The wings showed mirror _.|Join sym and metry, keeping both Ms.`,
`connoiSSeur|An expert judge of quality|The tea _ noticed a floral scent.|Remember double N, double S and French EUR.
entrePRENeur|Someone who starts a business|The young _ opened a bakery.|Split the French spelling into entre, pren and eur.
quiNTEssence|The purest example of a quality|The poem was the _ of simplicity.|Join quint and essence.
idiosynCRAsy|A distinctive personal habit|His habit of humming was an _.|End with crasy, with S before Y.
acquIEScence|Quiet acceptance without protest|Her nod signaled _.|Keep ACQU and the SC in the ending.
eupheMIsm|A milder expression for a harsh idea|Passed away is a common _.|Start with EU and use PH for F.
vicisSItude|A change in circumstances|The drought was one _ the farmers faced.|Remember CI, then double S.
aestheTIc|Concerned with beauty or taste|The architect made an _ choice.|Begin with AE and keep TH.
suBtlety|A fine distinction|I missed one _ in the joke.|Keep the silent B in subtle.
bureauCRAcy|A system of administration by officials|The permit went through layers of _.|Keep all of bureau before cracy.`,
`chiarOScuro|Contrast of light and shade in art|The portrait used _ to suggest depth.|Italian chiaro and scuro mean light and dark.
apPOGGiatura|A musical ornament that leans on a note before resolving|The pianist lingered on the _.|Italian spelling doubles both P and G.
scherZO|A playful musical movement|The quartet played a lively _.|Italian SCH sounds like SK here.
gneISS|A banded metamorphic rock|The cliff exposed layers of _.|The G is silent. Finish with EISS.
syZygy|An alignment of three celestial bodies|The eclipse occurred during _.|Three Ys surround Z and G.
psaMMite|A rock formed from sandy sediment|The geologist examined the _.|Start with silent P and double the M.
logorrHEa|Excessive wordiness|The editor cut pages of _.|Keep double R before HEA.
autoCHThonous|Native to the place where it occurs|The biologist studied _ plants.|After auto comes CHTH.
cymotriCHous|Having wavy hair|The portrait showed a _ child.|The hair root is trich.
bouiLLabaisse|A traditional fish stew from southern France|The chef served _ with bread.|Split the French spelling into bouill, a and baisse.`
].map(deck => deck.split('\n').map(line => {
  const [pattern, clue, sentence, tip] = line.split('|');
  return {pattern, word:pattern.toLowerCase(), clue, sentence, tip:tip || 'The highlighted letter makes a short vowel sound.'};
}));

const el = id => document.getElementById(id);
const speech = window.speechSynthesis;
const entry = el('entry');
const grade = el('level');
const mode = el('mode');
const themes = ['Short vowels','Letter teams','Silent letters','Double letters and vowels','Word endings','Unstressed syllables','Scientific roots','Borrowed words','Art, music and science'];
const bank = decks.flat();
const missed = new Set();
try {
  grade.selectedIndex = Math.max(0, Math.min(7, Number(localStorage.beeGrade) || 0));
  const saved = JSON.parse(localStorage.beeMisses || '[]');
  for (const item of bank) if (saved.includes(item.word)) missed.add(item.word);
} catch {}
function updateReview() {
  el('review').disabled = !missed.size;
  el('review').textContent = 'Review misses (' + missed.size + ')';
  try {
    localStorage.beeGrade = grade.selectedIndex;
    localStorage.beeMisses = JSON.stringify([...missed]);
  } catch {}
}
let words, attempts, current, voice, training;
const competition = () => training === 'mock' || training === 'final';
function stopVoice() {
  voice = null;
  speech?.cancel();
}
function speak(sentence) {
  announce(sentence ? current.sentence.replace('_',current.word) : current.word, 'sound');
}
function announce(text, target) {
  stopVoice();
  const fallback = () => { if (target === 'verdict') return; if (target === 'reply') {
      if (!el(target).textContent) el(target).textContent = 'Audio unavailable. Have the pronouncer read the card privately.';
      return;
    }
    el(target).textContent = 'Audio unavailable. Use the clues below.';
    if (competition()) el('clue').hidden = el('sentence').hidden = false; };
  if (!speech || !window.SpeechSynthesisUtterance) return fallback();
  const prompt = new SpeechSynthesisUtterance(text);
  prompt.lang = 'en-US';
  prompt.rate = 0.82;
  voice = prompt;
  prompt.onerror = () => { if (voice === prompt) fallback(); };
  prompt.onstart = () => { if (target === "sound" && voice === prompt) el('sound').textContent = ''; };
  speech.speak(prompt);
}
function progress() {
  const correct = attempts.filter(a => a.right).length;
  el('score').textContent = correct + ' correct';
  el('cells').replaceChildren(...words.map((_,i) => {
    const cell = document.createElement('i');
    if (i < attempts.length) {
      cell.className = attempts[i].right ? 'win' : 'miss';
      cell.textContent = attempts[i].right ? '✓' : '×';
    } else if (i === attempts.length) cell.className = 'active';
    return cell;
  }));
  return correct;
}
function showWord(focus = true) {
  stopVoice();
  current = words[attempts.length];
  if (competition() && attempts.length && !attempts.at(-1).right) current = null;
  delete el('feedback').dataset.outcome;
  el('drills').dataset.mode = training || mode.value;
  el('feedback').replaceChildren();
  el('next').hidden = true;
  el('finish').hidden = !!current;
  el('question').hidden = el('audio').hidden = !current;
  el('sound').textContent = '';
  const score = progress();
  el('flip').hidden = training !== 'reverse';
  if (!current) {
    el('count').textContent = 'Round complete';
    el('total').textContent = competition() && score < words.length ? 'Run ended · ' + score + ' in a row' : score + ' out of ' + words.length + (score === words.length ? ' · Perfect round!' : ' correct');
    el('retry').hidden = score === words.length;
    el('results').replaceChildren(...attempts.map(({item,answer,right}) => {
      const li = document.createElement('li');
      li.textContent = training === 'reverse' ? item.word + ' · ' + answer : right ? '✓ ' + item.word : answer + ' → ' + item.word;
      return li;
    }));
    el('total').focus();
    return;
  }
  el('count').textContent = 'Word ' + (attempts.length+1) + ' of ' + words.length;
  entry.setAttribute('aria-describedby', competition() ? 'goal' : 'clue sentence');
  const vocab = training === 'vocab';
  el('requests').hidden = !competition();
  el('clue').hidden = competition();
  el('clue').textContent = vocab ? 'What does “' + current.word + '” mean?' :
    current.clue + (competition() ? '' : ' · ' + current.word.length + ' letters');
  el('sentence').hidden = competition() || vocab;
  el('sentence').textContent = current.sentence.replace('_','_____');
  entry.form.hidden = vocab;
  entry.value = '';
  el('choices').replaceChildren();
  el('example').hidden = training === 'reverse';
  if (training === 'reverse') {
    entry.form.hidden = el('sentence').hidden = true;
    return reverseTurn(focus);
  }
  if (vocab) {
    const others = shuffle(decks[grade.selectedIndex].filter(item => item !== current)).slice(0,3);
    for (const item of shuffle([...others,current])) {
      const button = document.createElement('button');
      button.textContent = item.clue;
      button.onclick = () => check(item.clue, item === current);
      el('choices').append(button);
    }
  }
  if (focus) (vocab ? el('choices').firstChild : competition() ? el('hear') : entry).focus();
}
function shuffle(pool) {
  const shuffled = pool.slice();
  for (let i=shuffled.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
  }
  return shuffled;
}
function start(pool,focus = true,kind = mode.value) {
  training = kind;
  updateReview();
  el('goal').textContent = kind === 'reverse' ? 'Reverse bee · Get all three checks to earn a word. Judge your own sentence.' : kind === 'review' ? 'Review · Missed words from all grades' :
    themes[kind === 'final' ? 8 : grade.selectedIndex] + (competition() ? ' · Press Hear word. One miss ends the run.' : ' · Five words per round');
  words = shuffle(pool).slice(0,5);
  attempts = [];
  showWord(focus);
}
entry.form.onsubmit = event => {
  event.preventDefault();
  if (!current || entry.form.hidden) return;
  const answer = entry.value.toLowerCase();
  check(answer, answer === current.word);
};
function check(answer,right) {
  stopVoice();
  el('feedback').dataset.outcome = right ? 'right' : 'wrong';
  el('choices').replaceChildren();
  el('requests').hidden = true;
  el('clue').hidden = el('sentence').hidden = false;
  el('clue').textContent = current.clue;
  if (!right) missed.add(current.word);
  else if (!['vocab','reverse'].includes(training)) missed.delete(current.word);
  updateReview();
  attempts.push({item:current,answer,right});
  progress();
  entry.form.hidden = true;
  el('sentence').textContent = current.sentence.replace('_',current.word);
  const label = document.createElement('strong');
  label.append(training === 'reverse' ? answer + ' · ' : right ? 'Correct! ' : 'Your answer was '+answer+' → ');
  for (const part of current.pattern.split(/([A-Z]+)/)) {
    if (/[A-Z]/.test(part)) {
      const mark = document.createElement('mark');
      mark.textContent = part.toLowerCase();
      label.append(mark);
    } else label.append(part);
  }
  el('feedback').append(label,document.createElement('br'),current.tip);
  el('next').textContent = attempts.length === words.length || (competition() && !right) ? 'See results' : 'Next word →';
  el('next').hidden = false;
  el('next').focus();
}
el('next').onclick = () => showWord();
el('hear').onclick = () => speak(false);
el('example').onclick = () => speak(true);
el('define').onclick = () => { el('clue').hidden = false; };
el('context').onclick = () => { el('sentence').hidden = false; };
el('retry').onclick = () => start(attempts.filter(a => !a.right).map(a => a.item),true,'review');
el('review').onclick = () => start(bank.filter(item => missed.has(item.word)),true,'review');
function newRound(focus = true) {
  stopVoice();
  const live = mode.value === 'live';
  el('contest').hidden = !live;
  el('drills').hidden = live;
  el('restart').hidden = el('review').hidden = live;
  if (live) return setupBee();
  grade.disabled = mode.value === 'final';
  start(decks[grade.disabled ? 8 : grade.selectedIndex],focus);
}
el('restart').onclick = el('again').onclick = grade.onchange = mode.onchange = () => newRound(false);
window.addEventListener('pagehide',stopVoice);

// A round keeps its starting field until the championship decision is final.
const origins = {
  'Uncertain origin': 'beach',
  'Dutch or Low German influence': 'drum',
  'Old English': 'pot cat hen net pig lid fox sun ship chin thumb rain tree boat moon duck cloud knot knee write wrist lamb climb night light listen island tomorrow friendship',
  'French roots': 'beautiful equipment success curiosity accident dessert pressure courage journey committee guarantee receipt connoisseur entrepreneur subtlety bureaucracy bouillabaisse',
  'Latin roots': 'map separate necessary science library calendar muscle patience accommodation existence privilege conscience temperature pronunciation miscellaneous perseverance equilibrium quintessence acquiescence vicissitude',
  'Greek roots': 'rhythm parallel mnemonic onomatopoeia rhetoric hypothesis archaeology symmetry idiosyncrasy euphemism aesthetic syzygy psammite logorrhea autochthonous cymotrichous',
  Italian: 'chiaroscuro appoggiatura scherzo',
  German: 'gneiss',
  'English formation': 'business fluorescence'
};
function originOf(word) {
  return Object.keys(origins).find(key => origins[key].split(' ').includes(word));
}

el('flip').onclick = () => {
  mode.value = 'study';
  start(words);
};

function reverseTurn(focus) {
  const box = el('choices');
  const {word, clue, sentence} = current;
  const origin = originOf(word);
  const misses = [];
  function promptStep(step, question) {
    el('clue').textContent = word + ' · ' + step + '/3 · ' + question;
    box.replaceChildren();
  }
  function add(tag, text, action) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (action) node.onclick = action;
    box.append(node);
    return node;
  }
  function choose(options, key, skill, next) {
    for (const option of shuffle(options)) {
      add('button', option, () => {
        if (option !== key) misses.push(skill);
        next();
      });
    }
  }
  function historyStep() {
    promptStep(2, 'Which origin clue fits?');
    const alternatives = shuffle(Object.keys(origins).filter(o => o !== origin));
    choose([origin, ...alternatives.slice(0, 2)], origin, 'origin', writeStep);
    box.firstChild.focus();
  }
  function writeStep() {
    promptStep(3, 'Use “' + word + '” in a sentence that shows its meaning.');
    add('p', (misses.includes('meaning') ? 'Review' : '✓') + ' · ' + clue);
    add('p', (misses.includes('origin') ? 'Review' : '✓') + ' · ' + origin);
    const draft = add('textarea', '');
    draft.rows = 3;
    draft.setAttribute('aria-label', 'Your sentence using ' + word);
    const compare = add('button', 'Compare with a model', () => {
      const tokens = draft.value.toLowerCase().match(/[a-z]+/g) || [];
      if (!tokens.includes(word) || !tokens.some(t => t !== word)) {
        draft.setCustomValidity('Include “' + word + '” and some context.');
        draft.reportValidity();
        return;
      }
      compare.remove();
      draft.readOnly = true;
      add('p', 'Model · ' + sentence.replace('_', word));
      add('p', 'Would a partner understand “' + word + '” from your sentence?');
      function finish(used) {
        if (!used) misses.push('usage');
        check(misses.length ? 'Review ' + misses.join(', ') : '✓ All three', !misses.length);
      }
      add('button', 'Yes, my sentence shows the meaning', () => finish(true)).focus();
      add('button', 'I need more practice', () => finish(false));
    });
    draft.oninput = () => draft.setCustomValidity('');
    draft.focus();
  }
  promptStep(1, 'What does it mean?');
  const others = shuffle(decks[grade.selectedIndex].filter(item => item !== current));
  choose([clue, ...others.slice(0, 3).map(item => item.clue)], clue, 'meaning', historyStep);
  if (focus) box.firstChild.focus();
}

function partOfSpeech(word) {
  if (['write','climb','listen','separate'].includes(word)) return 'Verb';
  if (['necessary','beautiful','miscellaneous','aesthetic','autochthonous','cymotrichous','parallel'].includes(word)) return 'Adjective';
  return 'Noun';
}
let field, survivors, round, seat, titleTurn, pool, bag, card;
const number = n => '#' + String(n).padStart(2,'0');
function lineup(active, passed = []) {
  el('lineup').replaceChildren(...field.map(n => {
    const tag = document.createElement('span');
    tag.textContent = number(n);
    if (n === active) tag.className = 'up';
    else if (passed.includes(n)) {
      if (survivors.includes(n)) { tag.className = 'safe'; tag.textContent += ' ✓'; }
      else { tag.className = 'out'; tag.textContent += ' ×'; }
    }
    return tag;
  }));
}
function setupBee() {
  el('contest').dataset.state = 'setup';
  delete el('verdict').dataset.outcome;
  el('endBee').textContent = 'End bee';
  stopVoice();
  grade.disabled = el('pool').selectedIndex === 2;
  mode.disabled = false;
  updateReview();
  el('setup').hidden = false;
  el('turn').hidden = el('endBee').hidden = el('cancelEnd').hidden = el('record').hidden = true;
  el('goal').textContent = 'Oral competition · One judge · 2–40 spellers';
  el('round').textContent = 'CLASSROOM BEE';
  el('standing').textContent = 'Registration';
  el('mic').textContent = 'Take your numbers';
  const g = grade.selectedIndex;
  pool = [decks[g], decks[g].concat(decks[g+1]), decks[8]][el('pool').selectedIndex];
  el('deckLine').textContent = pool.length + ' words · ' + (grade.disabled ? themes[8] : themes[g] + (pool.length > 10 ? ' + ' + themes[g+1] : ''));
  const count = el('size').valueAsNumber;
  el('begin').disabled = !(Number.isInteger(count) && count >= 2 && count <= 40);
  field = Array.from({length:el('begin').disabled ? 0 : count},(_,i) => i+1);
  lineup();
}
el('size').oninput = el('pool').onchange = setupBee;
el('begin').onclick = () => {
  grade.disabled = mode.disabled = true;
  el('setup').hidden = true;
  el('turn').hidden = el('endBee').hidden = false;
  el('log').replaceChildren();
  el('record').open = false;
  bag = [];
  round = 1;
  seat = 0;
  survivors = [];
  titleTurn = false;
  takeTurn();
};
function takeTurn() {
  el('contest').dataset.state = 'turn';
  delete el('verdict').dataset.outcome;
  if (!bag.length) {
    bag = shuffle(pool);
    if (bag.at(-1) === card) bag.unshift(bag.pop());
  }
  card = bag.pop();
  const active = titleTurn ? survivors[0] : field[seat];
  el('round').textContent = titleTurn ? 'CHAMPIONSHIP WORD' : 'ROUND ' + round;
  el('standing').textContent = titleTurn ? 'One word to win' : 'Turn ' + (seat+1) + ' of ' + field.length;
  el('mic').textContent = 'Speller ' + number(active);
  el('deckLine').textContent = 'Say the word · Spell aloud · Say it again';
  lineup(active,field.slice(0,seat));
  el('reply').textContent = el('verdict').textContent = '';
  el('ask').hidden = false;
  el('private').open = el('record').open = false;
  el('secret').textContent = card.word;
  el('judge').hidden = el('advance').hidden = true;
  el('mic').focus();
  announce('Speller ' + active + '. Your word is ' + card.word + '. ' + card.word + '.', 'reply');
}
function answerQuestion(display, spoken = display) {
  el('reply').textContent = display;
  announce(spoken,'reply');
}
el('repeat').onclick = () => answerQuestion('',card.word);
el('usage').onclick = () => answerQuestion(card.sentence.replace('_','_____'),card.sentence.replace('_',card.word));
el('meaning').onclick = () => answerQuestion(card.clue);
el('part').onclick = () => answerQuestion(partOfSpeech(card.word));
el('origin').onclick = () => answerQuestion(originOf(card.word) || 'Origin unavailable for this word.');
el('done').onclick = () => {
  stopVoice();
  el('ask').hidden = true;
  el('judge').hidden = false;
  el('key').textContent = card.word.toUpperCase().split('').join(' · ');
  el('hint').textContent = card.tip + ' Did the spoken letters match in order?';
};
function rule(correct) {
  if (el('judge').hidden) return;
  el('judge').hidden = true;
  const active = titleTurn ? survivors[0] : field[seat];
  const result = number(active) + (correct ? ' correct · ' : ' missed · ') + card.word;
  const row = document.createElement('li');
  row.textContent = 'Round ' + round + (titleTurn ? ' championship ' : ' ') + result;
  el('log').append(row);
  el('record').hidden = false;
  if (!correct) { missed.add(card.word); updateReview(); }
  const won = titleTurn && correct;
  let message = result;
  let next = 'Next speller';
  if (won) {
    el('contest').dataset.state = 'champion';
    el('mic').textContent = 'Champion ' + number(active);
    el('standing').textContent = 'Bee complete';
    el('deckLine').textContent = 'Winning word · ' + card.word;
    el('endBee').hidden = el('cancelEnd').hidden = true;
    next = 'New bee';
  } else {
    if (!titleTurn) {
      if (correct) survivors.push(active);
      seat++;
      lineup(null,field.slice(0,seat));
    }
    if (titleTurn || seat === field.length) {
      if (!titleTurn && survivors.length === 1) {
        titleTurn = true;
        next = 'Championship word for ' + number(survivors[0]);
      } else {
        if (titleTurn) message += '. Championship miss. The previous field returns.';
        else if (!survivors.length) message += '. Everyone missed. All return.';
        else field = survivors.slice();
        titleTurn = false;
        survivors = [];
        round++;
        seat = 0;
        next = 'Round ' + round + ' · ' + field.length + ' spellers';
      }
    }
  }
  el('verdict').dataset.outcome = correct ? 'right' : 'wrong';
  el('verdict').textContent = message;
  el('advance').textContent = next;
  el('advance').hidden = false;
  el('advance').onclick = won ? setupBee : takeTurn;
  el('advance').focus();
  announce(won ? 'Congratulations, speller ' + active + '. You are the champion!' :
    correct ? 'Correct.' : 'The correct spelling is ' + card.word.split('').join(', ') + '. ' + card.word,'verdict');
}
el('yes').onclick = () => rule(true);
el('no').onclick = () => rule(false);
el('endBee').onclick = () => {
  if (!el('cancelEnd').hidden) { el('cancelEnd').click(); setupBee(); return; }
  el('cancelEnd').hidden = false;
  el('endBee').textContent = 'Confirm end';
};
el('cancelEnd').onclick = () => {
  el('cancelEnd').hidden = true;
  el('endBee').textContent = 'End bee';
};
newRound(false);
