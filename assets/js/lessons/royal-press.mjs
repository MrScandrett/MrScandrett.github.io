const orders = {
  little: [
    ['KING','🤴','I wear a crown and rule a land.'],
    ['BELL','🔔','Pull my rope to hear me ring.'],
    ['HEN','🐔','I lay eggs in the castle yard.'],
    ['COIN','🪙','Use me to pay at the market.'],
    ['HAY','🌾','Horses eat this dry grass.'],
    ['WELL','🪣','Lower a bucket into me for water.'],
    ['INK','🖋️','I leave black marks on a page.'],
    ['BOOK','📖','Open my cover to read my pages.'],
    ['SHIP','⛵','I carry goods across the sea.'],
    ['GATE','🏰','Open me to enter the castle.']
  ],
  big: [
    ['QUEEN','👸','I am a woman who rules a kingdom.'],
    ['KNIGHT','🐴','I wear armor and ride a horse. I rhyme with night.'],
    ['CROWN','👑','A king wears me on his head.'],
    ['CASTLE','🏰','My tall walls and towers guard a royal home.'],
    ['SCROLL','📜','Unroll me to read a message.'],
    ['HORSE','🐎','A knight rides me. I have a mane.'],
    ['TOWER','🏰','Climb my stairs to look out over the walls.'],
    ['PRESS','📚','In the print shop I push paper onto inked type.'],
    ['BREAD','🍞','The baker makes me from flour and water.'],
    ['QUILL','🪶','A writer dips my feather tip in ink.'],
    ['SHIELD','🛡️','A knight carries me for protection.'],
    ['BRIDGE','🌉','Walk across me to get over the moat.']
  ]
};
const get = name => document.getElementById('royal-' + name);
const level = document.getElementById('case-level');
const tray = get('case'), line = get('line'), proofs = get('proofs');
const message = text => { get('message').textContent = text; };
const marks = {right:['✓','right spot'],move:['↔','move it'],out:['×','leave this copy out']};
let answer, slots, locked, typed, won, count;

// Reserve exact matches first so a spare E cannot claim the same letter twice.
function grade() {
  const left = [...answer];
  const result = slots.map((letter,i) => {
    if (letter !== left[i]) return 'out';
    left[i] = null;
    return 'right';
  });
  slots.forEach((letter,i) => {
    if (result[i] === 'right') return;
    const found = left.indexOf(letter);
    if (found >= 0) {
      result[i] = 'move';
      left[found] = null;
    }
  });
  return result;
}
function hintSlot() {
  return locked.findIndex((fixed,i) => i > 0 && !fixed && !slots[i]);
}
function draw(placed = -1) {
  const cursor = slots.indexOf('');
  line.replaceChildren(...slots.map((letter,i) => {
    const tile = document.createElement('span');
    tile.className = locked[i] ? 'right' : i === cursor ? 'current' : '';
    tile.textContent = letter;
    if (letter) tile.classList.add('metal');
    if (i === placed) tile.classList.add('placed');
    return tile;
  }));
  get('preview').textContent = slots.map(l => l || '＿').join('');
  get('hint').disabled = hintSlot() < 0;
  line.setAttribute('aria-label', slots.map(l => l || 'blank').join(', '));
  get('erase').disabled = !typed.length;
  get('print').disabled = cursor >= 0;
  for (const name of ['erase','hint','print']) get(name).hidden = won;
  get('next').hidden = !won;
  for (const key of tray.children) key.disabled = won;
  get('score').textContent = (count + Number(won)) + ' of ' + orders[level.value].length + ' printed';
}
function pick(letter) {
  if (won) return;
  const i = slots.indexOf('');
  if (i < 0) return message('Ready! Press Print to check your word.');
  slots[i] = letter;
  typed.push(i);
  draw(i);
  message(slots.includes('') ? slots.filter(l => !l).length + ' more to go.' : 'Ready! Press Print.');
}
function start() {
  const [word,picture,clue] = orders[level.value][count];
  answer = word;
  const little = level.value === 'little';
  locked = Array(word.length).fill(false);
  slots = Array(word.length).fill('');
  typed = [];
  won = false;
  proofs.replaceChildren();
  get('picture').textContent = picture;
  get('clue').textContent = clue;
  const letters = new Set(word);
  for (const l of 'ASTRIONELD') {
    if (letters.size >= (little ? 5 : 10)) break;
    letters.add(l);
  }
  tray.replaceChildren(...[...letters].sort().map(letter => {
    const key = document.createElement('button');
    key.textContent = letter;
    key.onclick = () => pick(letter);
    return key;
  }));
  message('Pick ' + word.length + ' blocks to make the word.');
  draw();
}
get('erase').onclick = () => {
  if (typed.length) slots[typed.pop()] = '';
  message('Try a different letter.');
  draw();
};
get('hint').onclick = () => {
  const i = hintSlot();
  if (i < 0) return;
  slots[i] = answer[i];
  locked[i] = true;
  typed = typed.filter(n => n !== i);
  draw(i);
  message('Letter ' + (i+1) + ' is ' + answer[i] + '. ' + (slots.includes('') ? 'Keep going!' : 'Now press Print.'));
};
get('print').onclick = () => {
  if (won || slots.includes('')) return;
  const result = grade();
  const proof = document.createElement('li');
  proof.setAttribute('aria-label', slots.map((l,i) => l + ' ' + marks[result[i]][1]).join(', '));
  result.forEach((state,i) => {
    const tile = document.createElement('span');
    tile.className = state;
    const mark = document.createElement('small');
    mark.textContent = marks[state][0];
    tile.append(slots[i],mark);
    proof.append(tile);
    locked[i] = state === 'right';
    if (!locked[i]) slots[i] = '';
  });
  proofs.prepend(proof);
  if (line.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    line.animate([{transform:'scaleX(-1)'},{transform:'translateY(6px) scaleX(-1)'},{transform:'scaleX(-1)'}],{duration:300});
  }
  if (proofs.children.length > 3) proofs.lastChild.remove();
  typed = [];
  won = locked.every(Boolean);
  draw();
  if (won) {
    const done = count + 1 === orders[level.value].length;
    get('next').textContent = done ? 'Play again' : 'Next word →';
    message('You printed ' + answer + '! ' + (done ? 'Every word is ready for the royal library!' : 'Well done, printer!'));
    get('next').focus({preventScroll:true});
  } else {
    message('The green letters stay. Try again or tap Help me.');
    tray.firstElementChild.focus({preventScroll:true});
  }
};
function reset() {
  start();
}
level.onchange = () => { count = 0; reset(); };
get('next').onclick = () => {
  count = (count+1) % orders[level.value].length;
  reset();
  tray.firstElementChild.focus({preventScroll:true});
};
get('press').addEventListener('keydown',event => {
  if (event.target === level || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  const key = event.key;
  if (key === 'Enter' && event.target.tagName === 'BUTTON') return;
  if (key === 'Backspace') get('erase').click();
  else if (key === 'Enter') get(won ? 'next' : 'print').click();
  else if (/^[a-z]$/i.test(key)) {
    const letter = key.toUpperCase();
    if (tray.textContent.includes(letter)) {
      pick(letter);
      if (!won && !slots.includes('')) get('print').focus({preventScroll:true});
    }
    else message('Pick a letter from this case.');
  } else return;
  event.preventDefault();
  event.stopPropagation();
});
count = 0;
reset();
