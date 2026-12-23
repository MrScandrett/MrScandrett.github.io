// Work on calculated values only. Row 1 supplies the field names.
export function analyze(rows, {field=0, op='contains', query='', group=-1, metric=0, method='count', sort=-1, direction=1}={}) {
  const [head=[], ...records] = rows;
  const text = value => String(value ?? '').trim().toLowerCase();
  const needle = text(query);
  const numeric = value => text(value) !== '' && Number.isFinite(Number(value));
  const source = records.filter(row => row.some(v => text(v) !== ''));
  const matches = source.filter(row => {
    const value = row[field];
    if (op === 'blank') return !text(value);
    if (op === 'filled') return !!text(value);
    if (!needle) return true;
    if (op === 'contains') return text(value).includes(needle);
    if (op === 'equals') return text(value) === needle;
    if (op === 'excludes') return !text(value).includes(needle);
    if (!numeric(value) || !numeric(needle)) return false;
    return op === 'gt' ? Number(value) > Number(needle) : Number(value) < Number(needle);
  });
  let headers = head, body = matches;
  if (group >= 0) {
    const groups = new Map();
    for (const row of matches) {
      const key = text(row[group]);
      if (!groups.has(key)) groups.set(key, {label:key ? row[group] : '(blank)', values:[]});
      groups.get(key).values.push(row[metric]);
    }
    headers = [head[group], method === 'count' ? 'Count' : method.toUpperCase() + ' · ' + head[metric]];
    body = Array.from(groups.values(), ({label, values}) => {
      if (method === 'count') return [label, values.length];
      const nums = values.filter(numeric).map(Number);
      if (!nums.length) return [label, ''];
      if (method === 'median') return [label, median(nums)];
      const sum = nums.reduce((a,b) => a+b, 0);
      return [label, method === 'avg' ? sum/nums.length : method === 'min' ? Math.min(...nums)
        : method === 'max' ? Math.max(...nums) : sum];
    });
  }
  if (sort >= 0) {
    const collator = new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
    body.sort((a,b) => {
      const x = a[sort], y = b[sort];
      if (!text(x) || !text(y)) return Number(!text(x))-Number(!text(y));
      return direction * (numeric(x) && numeric(y) ? Number(x)-Number(y)
        : numeric(x) !== numeric(y) ? Number(numeric(y))-Number(numeric(x)) : collator.compare(text(x),text(y)));
    });
  }
  return {headers, body, matched:matches.length, total:source.length};
}

function median(nums) {
  const sorted = [...nums].sort((a,b) => a-b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : sorted[mid-1]/2 + sorted[mid]/2;
}

export function profileColumn(rows, index) {
  const values = rows.map(row => String(row[index] ?? '').trim()).filter(Boolean);
  const numbers = values.map(Number).filter(Number.isFinite);
  const stats = {Blank: rows.length - values.length};
  if (!numbers.length) {
    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
    const top = [...counts].sort((a,b) => b[1]-a[1])[0];
    return {...stats, Unique: counts.size, 'Most frequent': top ? top[0] + ' × ' + top[1] : '—'};
  }
  return {Numeric: numbers.length, ...stats, Text: values.length - numbers.length,
    Minimum: Math.min(...numbers), Mean: numbers.reduce((a,b) => a+b,0)/numbers.length,
    Median: median(numbers), Maximum: Math.max(...numbers)};
}
