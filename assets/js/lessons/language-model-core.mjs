export const tokenize = text => text.toLowerCase().match(/[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*|[^\s]/gu) || [];
export const terminal = token => /^[.!?]$/.test(token);

export function train(text) {
  const lines = text.split(/\r?\n/).map(tokenize).filter(line=>line.length);
  const vocab = new Map();
  lines.forEach((line,i) => line.forEach((word,j) => {
    if (!vocab.has(word)) vocab.set(word,{id:vocab.size,rows:new Set(),next:[]});
    const item=vocab.get(word);
    item.rows.add(i);
    if (j+1<line.length) item.next.push({word:line[j+1],row:i});
  }));
  for (const item of vocab.values()) item.value=1/Math.sqrt(item.rows.size);
  return {lines,vocab};
}

export function predict(model,tokens,windowSize,temperature) {
  const context=tokens.slice(-windowSize);
  const query=model.vocab.get(context.at(-1));
  const attention=[], choices=[];
  if (!query || terminal(context.at(-1))) return {attention,choices};
  const blend=new Float64Array(model.lines.length);
  let sum=0;
  for (const word of context.slice(0,-1)) {
    const item=model.vocab.get(word);
    if (!item) continue;
    let dot=0;
    for (const row of item.rows) if (query.rows.has(row)) dot+=item.value*query.value;
    const weight=Math.exp(2*dot);
    attention.push({word,weight});
    sum+=weight;
  }
  for (const entry of attention) {
    entry.weight/=sum;
    const item=model.vocab.get(entry.word);
    for (const row of item.rows) blend[row]+=entry.weight*item.value;
  }
  const votes=new Map();
  for (const {word,row} of query.next) {
    votes.set(word,(votes.get(word)||0)+Math.exp(4*blend[row]));
  }
  let total=0;
  for (const [word,count] of votes) {
    const weight=count**(1/temperature);
    choices.push({word,weight});
    total+=weight;
  }
  for (const item of choices) item.weight/=total;
  choices.sort((a,b)=>b.weight-a.weight);
  return {attention,choices};
}

export function sample(choices,r=Math.random()) {
  for (const {word,weight} of choices) {
    r-=weight;
    if (r<0) return word;
  }
  return choices.at(-1)?.word;
}
