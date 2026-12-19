import {tokenize,train,predict,sample,terminal} from './language-model-core.mjs';

const presets=[
  ['the piano plays','the team plays',`The piano plays a melody.
The piano plays a chord.
The piano plays softly.
The team plays soccer.
The team plays soccer today.
The team plays basketball.`],
  ['the river bank','the savings bank',`The river bank has reeds.
The river bank slopes down.
The river bank has stones.
The savings bank stores coins.
The savings bank accepts deposits.
The savings bank stores savings.`],
  ['at night the','at dawn the',`At night the stars shine.
At night the stars glow.
At night the moon rises.
At dawn the sun rises.
At dawn the sky brightens.
At dawn the sun shines.`]
];
const $=id=>document.getElementById(id);
const make=(tag,text)=>{
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
};
let model, generated=[], alternate=false, tokens, result;
const preset=()=>presets[$('preset').selectedIndex];
const infer=()=>predict(model,tokens,Number($('context').value),Number($('heat').value));
const limit=48;

function inspect(i) {
  const item=model.vocab.get(tokens[i]);
  [...$('tokens').children].forEach((button,j)=>button.setAttribute('aria-pressed',j===i));
  $('cells').replaceChildren();
  $('vector').textContent=item ? 'Vector for “'+tokens[i]+'” · one cell per line' :
    tokens.length ? 'Unknown token. Add it to the training text.' : 'Type a prompt to inspect its tokens.';
  if (!item) return;
  model.lines.forEach((line,row)=>{
    const hit=item.rows.has(row);
    const cell=make('span','L'+(row+1));
    cell.append(document.createElement('br'),hit?item.value.toFixed(2):'0');
    cell.classList.toggle('hit',hit);
    cell.title=line.join(' ');
    $('cells').append(cell);
  });
}
function bar({word,weight},manual) {
  const el=document.createElement(manual?'button':'div');
  el.style.setProperty('--p',weight*100+'%');
  el.append(make('span',word),make('strong',(100*weight).toFixed(1)+'%'));
  if (manual) {
    el.disabled=generated.length>=limit;
    el.onclick=()=>append(1,word);
  }
  return el;
}
function render() {
  tokens=tokenize($('prompt').value).concat(generated);
  result=infer();
  $('temp').textContent=Number($('heat').value).toFixed(1);
  $('tokens').replaceChildren(...tokens.map((word,i)=>{
    const el=make('button',word);
    el.append(make('small','#'+(model.vocab.get(word)?.id??'?')));
    el.onclick=()=>inspect(i);
    return el;
  }));
  inspect(tokens.length-1);
  $('tokens').scrollTop=$('tokens').scrollHeight;
  $('attention').replaceChildren(...result.attention.map(item=>bar(item,false)));
  if (!result.attention.length) $('attention').textContent='No earlier known tokens in use.';
  $('choices').replaceChildren(...result.choices.map(item=>bar(item,true)));
  const last=tokens.at(-1);
  const done=generated.length>=limit || !result.choices.length;
  $('explain').textContent=generated.length>=limit?'48-token limit. Undo or change the prompt.':
    !tokens.length?'Enter a prompt.':terminal(last)?'Sentence complete. Undo to try another ending.':
    !model.vocab.has(last)?'Add “'+last+'” and a following word to the training text.':
    !result.choices.length?'This token only ends lines. Add a word after it.':
    'Pick a token above or sample using these probabilities.';
  $('step').disabled=$('generate').disabled=done;
  $('undo').disabled=!generated.length;
  const continuation=generated.map(w=>/^[.,!?;:]$/.test(w)?w:' '+w).join('');
  $('sequence').replaceChildren($('prompt').value.trim(),make('b',continuation));
  $('sequence').scrollTop=$('sequence').scrollHeight;
}
function append(count,manual) {
  for(let i=0;i<count && generated.length<limit;i++) {
    const word=manual??sample(result.choices);
    if(!word) break;
    generated.push(word);
    tokens.push(word);
    result=infer();
  }
  render();
}
function restart() {
  generated=[];
  render();
}
function rebuild() {
  model=train($('corpus').value);
  $('stats').textContent=model.lines.length+' lines · '+model.vocab.size+' unique tokens';
  restart();
}
function reset() {
  alternate=false;
  $('prompt').value=preset()[0];
  $('corpus').value=preset()[2];
  $('context').selectedIndex=0;
  $('heat').value=1;
  rebuild();
}
$('preset').onchange=$('reset').onclick=reset;
$('contrast').onclick=()=>{
  alternate=!alternate;
  $('prompt').value=preset()[Number(alternate)];
  restart();
};
$('corpus').oninput=rebuild;
$('prompt').oninput=restart;
$('heat').oninput=$('context').onchange=render;
$('step').onclick=()=>append(1);
$('generate').onclick=()=>append(12);
$('undo').onclick=()=>{generated.pop();render();};
reset();
