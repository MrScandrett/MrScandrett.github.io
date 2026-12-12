export function spreadsheetChange(source, data) {
  const match = /^=(SUM|MIN|MAX|AVERAGE)\(([CDE])([2-7]):\2([2-7])\)$/.exec(source);
  if (!match) return;
  const [,fn,col,a,b] = match;
  const end = b>a ? +b-1 : Math.min(7,+b+1);
  const start = a===b && b==='7' ? 6 : +a;
  const values = data.slice(start-2,end-1).map(row => row['ABCDE'.indexOf(col)]);
  const sum = values.reduce((x,y)=>x+y,0);
  const value = {SUM:sum, MIN:Math.min(...values), MAX:Math.max(...values), AVERAGE:sum/values.length}[fn];
  return '='+fn+'('+col+start+':'+col+end+') · '+values.length+' cells → '+(col==='C'? +value.toFixed(2):'$'+(value/100).toFixed(2));
}
