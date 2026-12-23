// Spreadsheet maths, CSV/JSON/TSV, sheet-to-table, structural edits, and SQL lexer. No DOM, no eval.

export const MAX_COLS = 52;
export const MAX_ROWS = 10000;

export function colName(i) {
  let n = i;
  let name = '';
  while (n >= 0) {
    name = String.fromCharCode(65 + (n % 26)) + name;
    n = Math.floor(n / 26) - 1;
  }
  return name;
}

export const cellId = (col, row) => colName(col) + (row + 1);

export function parseCellId(id) {
  const m = /^([A-Z]{1,2})([1-9]\d{0,4})$/.exec(id);
  if (!m) return null;
  let col = 0;
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  col -= 1;
  const row = Number(m[2]) - 1;
  return col >= 0 && col < MAX_COLS && row >= 0 && row < MAX_ROWS ? { col, row } : null;
}

class CellError {
  constructor(code) { this.code = code; }
  toString() { return this.code; }
}
const fail = (code) => { throw new CellError(code); };
export const isError = (value) => value instanceof CellError;

const REF_PREFIX = "(?:'(?:[^']|'')*'|[A-Za-z_][\\w]*)!";
const TOKEN = new RegExp(
  `\\s*(?:("(?:[^"]|"")*")|((?:${REF_PREFIX})?\\$?[A-Za-z]{1,2}\\$?\\d+)(?![\\w(])|(\\d+(?:\\.\\d*)?|\\.\\d+)|([A-Za-z][A-Za-z0-9_.]*(?=\\s*\\()|[A-Za-z]+)|(<>|<=|>=|[-+*/^&=<>(),:%]))`,
  'y'
);

function unquoteSheet(rawPrefix) {
  if (!rawPrefix) return null;
  const body = rawPrefix.slice(0, -1);
  if (body.startsWith("'") && body.endsWith("'")) {
    return body.slice(1, -1).replaceAll("''", "'");
  }
  return body;
}

function tokenize(source) {
  const tokens = [];
  let at = 0;
  const end = source.trimEnd().length;
  while (at < end) {
    TOKEN.lastIndex = at;
    const m = TOKEN.exec(source);
    if (!m) fail('#ERROR!');
    at = TOKEN.lastIndex;
    if (m[1]) tokens.push({ type: 'string', value: m[1].slice(1, -1).replaceAll('""', '"') });
    else if (m[2]) {
      const raw = m[2];
      const bang = raw.lastIndexOf('!');
      const sheet = bang >= 0 ? unquoteSheet(raw.slice(0, bang + 1)) : null;
      const ref = (bang >= 0 ? raw.slice(bang + 1) : raw).replaceAll('$', '').toUpperCase();
      tokens.push({ type: 'ref', sheet, value: ref });
    } else if (m[3]) tokens.push({ type: 'number', value: Number(m[3]) });
    else if (m[4]) tokens.push({ type: 'name', value: m[4].toUpperCase() });
    else tokens.push({ type: 'op', value: m[5] });
  }
  return tokens;
}

const toNumber = (v) => {
  if (v === '' || v === null) return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fail('#VALUE!');
};
const numbers = (args) => args.flatMap((a) => (Array.isArray(a) ? a.filter((v) => typeof v === 'number') : [toNumber(a)]));
const list = (a) => (Array.isArray(a) ? a : [a]);
const scalar = (a) => (Array.isArray(a) ? fail('#VALUE!') : a);
const sum = (values) => values.reduce((a, b) => a + b, 0);

function wildcardToRegex(pattern) {
  let out = '^';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '~' && i + 1 < pattern.length) {
      out += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } else if (ch === '*') {
      out += '.*';
    } else if (ch === '?') {
      out += '.';
    } else {
      out += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  out += '$';
  return new RegExp(out, 'is');
}

function hasWildcard(text) {
  return /(?:^|[^~])[*?]/.test(text) || /~[*?~]/.test(text);
}

/** COUNTIF/SUMIF criterion: 5, "Motor", "Mot*", ">=3", "<>0". */
function matcher(criterion) {
  const [, op = '=', text] = /^(<>|<=|>=|=|<|>)?([\s\S]*)$/.exec(String(criterion));
  const number = text.trim() !== '' && Number.isFinite(Number(text)) ? Number(text) : null;
  const wild = number === null && (op === '=' || op === '<>') && hasWildcard(text)
    ? wildcardToRegex(text)
    : null;
  return (value) => {
    if (wild) {
      const matched = typeof value === 'string' && wild.test(value);
      return op === '<>' ? !matched : matched;
    }
    if (number !== null && typeof value !== 'number') return op === '<>';
    return compare(op, value, number ?? text);
  };
}

function compare(op, a, b) {
  const x = typeof a === 'string' ? a.toLowerCase() : a;
  const y = typeof b === 'string' ? b.toLowerCase() : b;
  return { '=': x === y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[op];
}

function equalMatch(a, b) {
  if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase();
  return a === b;
}

function parseIsoDate(v) {
  if (typeof v !== 'string') fail('#VALUE!');
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(v.trim());
  if (!m) fail('#VALUE!');
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) fail('#VALUE!');
  return { y, m: mo, d, ms: dt.getTime() };
}

function formatIsoDate(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) fail('#VALUE!');
  const yy = String(dt.getUTCFullYear()).padStart(4, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function matchIndices(pairs) {
  if (!pairs.length || pairs.length % 2 !== 0) fail('#ERROR!');
  const baseLen = list(pairs[0]).length;
  const checks = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const r = list(pairs[i]);
    if (r.length !== baseLen) fail('#VALUE!');
    checks.push({ range: r, test: matcher(scalar(pairs[i + 1])) });
  }
  const indices = [];
  for (let idx = 0; idx < baseLen; idx++) {
    if (checks.every((c) => c.test(c.range[idx]))) indices.push(idx);
  }
  return { indices, baseLen };
}

export const FUNCTIONS = {
  SUM: (a) => sum(numbers(a)),
  AVERAGE: (a) => { const n = numbers(a); return n.length ? sum(n) / n.length : fail('#DIV/0!'); },
  MIN: (a) => { const n = numbers(a); return n.length ? n.reduce((a, b) => Math.min(a, b)) : 0; },
  MAX: (a) => { const n = numbers(a); return n.length ? n.reduce((a, b) => Math.max(a, b)) : 0; },
  COUNT: (a) => a.flatMap(list).filter((v) => typeof v === 'number').length,
  COUNTA: (a) => a.flatMap(list).filter((v) => v !== '').length,
  ROUND: ([v, places = 0]) => {
    const f = 10 ** Math.trunc(toNumber(scalar(places)));
    const r = Math.round(toNumber(scalar(v)) * f) / f;
    return Number.isFinite(r) ? r : fail('#VALUE!');
  },
  ABS: ([v]) => Math.abs(toNumber(scalar(v))),
  COUNTIF: ([range, criterion]) => list(range).filter(matcher(scalar(criterion))).length,
  SUMIF: ([range, criterion, totals = range]) => {
    const r = list(range);
    const t = list(totals);
    const test = matcher(scalar(criterion));
    let total = 0;
    for (let i = 0; i < r.length; i++) {
      if (test(r[i]) && typeof t[i] === 'number') total += t[i];
    }
    return total;
  },
  COUNTIFS: (args) => matchIndices(args).indices.length,
  SUMIFS: ([sumRange, ...pairs]) => {
    const s = list(sumRange);
    const { indices, baseLen } = matchIndices(pairs);
    if (s.length !== baseLen) fail('#VALUE!');
    let total = 0;
    for (const idx of indices) if (typeof s[idx] === 'number') total += s[idx];
    return total;
  },
  AVERAGEIF: ([range, criterion, avgRange = range]) => {
    const r = list(range);
    const a = list(avgRange);
    if (r.length !== a.length) fail('#VALUE!');
    const test = matcher(scalar(criterion));
    let total = 0, count = 0;
    for (let i = 0; i < r.length; i++) {
      if (test(r[i]) && typeof a[i] === 'number') { total += a[i]; count++; }
    }
    return count ? total / count : fail('#DIV/0!');
  },
  AVERAGEIFS: ([avgRange, ...pairs]) => {
    const a = list(avgRange);
    const { indices, baseLen } = matchIndices(pairs);
    if (a.length !== baseLen) fail('#VALUE!');
    let total = 0, count = 0;
    for (const idx of indices) {
      if (typeof a[idx] === 'number') { total += a[idx]; count++; }
    }
    return count ? total / count : fail('#DIV/0!');
  },
  NOT: ([v]) => !toNumber(scalar(v)),
  ISBLANK: ([v]) => scalar(v) === '',
  ISNUMBER: ([v]) => typeof scalar(v) === 'number',
  ISTEXT: ([v]) => { const s = scalar(v); return typeof s === 'string' && s !== ''; },
  MEDIAN: (args) => {
    const n = numbers(args).sort((a, b) => a - b);
    if (!n.length) fail('#NUM!');
    const mid = Math.floor(n.length / 2);
    return n.length % 2 ? n[mid] : (n[mid - 1] + n[mid]) / 2;
  },
  STDEV: (args) => {
    const n = numbers(args);
    if (n.length < 2) fail('#DIV/0!');
    const mean = sum(n) / n.length;
    return Math.sqrt(sum(n.map((x) => (x - mean) ** 2)) / (n.length - 1));
  },
  SQRT: ([v]) => { const n = toNumber(scalar(v)); return n < 0 ? fail('#NUM!') : Math.sqrt(n); },
  MOD: ([a, b]) => {
    const x = toNumber(scalar(a)), y = toNumber(scalar(b));
    return y === 0 ? fail('#DIV/0!') : x - y * Math.floor(x / y);
  },
  FLOOR: ([v, sig = 1]) => {
    const x = toNumber(scalar(v)), s = toNumber(scalar(sig));
    return s === 0 ? 0 : Math.floor(x / s) * s;
  },
  CEILING: ([v, sig = 1]) => {
    const x = toNumber(scalar(v)), s = toNumber(scalar(sig));
    return s === 0 ? 0 : Math.ceil(x / s) * s;
  },
  INT: ([v]) => Math.floor(toNumber(scalar(v))),
  POWER: ([a, b]) => {
    const r = toNumber(scalar(a)) ** toNumber(scalar(b));
    return Number.isFinite(r) ? r : fail('#NUM!');
  },
  VLOOKUP: ([keyArg, table, colIdxArg, approxArg = true]) => {
    const key = scalar(keyArg);
    if (!Array.isArray(table) || !table.rows || !table.cols) fail('#VALUE!');
    const colIdx = Math.trunc(toNumber(scalar(colIdxArg)));
    if (colIdx < 1) fail('#VALUE!');
    if (colIdx > table.cols) fail('#REF!');
    const approx = Boolean(toNumber(scalar(approxArg)));
    if (!approx) {
      const wild = typeof key === 'string' && hasWildcard(key) ? wildcardToRegex(key) : null;
      for (let r = 0; r < table.rows; r++) {
        const cell = table[r * table.cols];
        const hit = wild ? (typeof cell === 'string' && wild.test(cell)) : equalMatch(cell, key);
        if (hit) return table[r * table.cols + colIdx - 1];
      }
      fail('#N/A');
    }
    let best = -1;
    for (let r = 0; r < table.rows; r++) {
      const cell = table[r * table.cols];
      if (cell === '' || typeof cell !== typeof key) continue;
      if (compare('<=', cell, key)) best = r;
      else break;
    }
    return best >= 0 ? table[best * table.cols + colIdx - 1] : fail('#N/A');
  },
  XLOOKUP: ([keyArg, lookupRange, returnRange, ifNotFound, matchMode = 0]) => {
    const key = scalar(keyArg);
    const l = list(lookupRange);
    const r = list(returnRange);
    if (l.length !== r.length) fail('#VALUE!');
    const mode = Math.trunc(toNumber(scalar(matchMode)));
    if (mode === 2 && typeof key === 'string') {
      const wild = wildcardToRegex(key);
      for (let i = 0; i < l.length; i++) if (typeof l[i] === 'string' && wild.test(l[i])) return r[i];
    } else {
      for (let i = 0; i < l.length; i++) if (equalMatch(l[i], key)) return r[i];
      if (mode === -1 || mode === 1) {
        let bestIdx = -1;
        for (let i = 0; i < l.length; i++) {
          if (l[i] === '' || typeof l[i] !== typeof key) continue;
          const ok = mode === -1 ? compare('<', l[i], key) : compare('>', l[i], key);
          if (!ok) continue;
          if (bestIdx === -1) bestIdx = i;
          else {
            const better = mode === -1 ? compare('>', l[i], l[bestIdx]) : compare('<', l[i], l[bestIdx]);
            if (better) bestIdx = i;
          }
        }
        if (bestIdx >= 0) return r[bestIdx];
      }
    }
    return ifNotFound !== undefined ? scalar(ifNotFound) : fail('#N/A');
  },
  INDEX: ([range, rowArg, colArg]) => {
    const arr = list(range);
    const rows = range?.rows ?? arr.length;
    const cols = range?.cols ?? 1;
    let r = Math.trunc(toNumber(scalar(rowArg)));
    let c = colArg === undefined ? 1 : Math.trunc(toNumber(scalar(colArg)));
    if (colArg === undefined && rows === 1 && cols > 1) {
      c = r;
      r = 1;
    }
    if (r < 1 || r > rows || c < 1 || c > cols) fail('#REF!');
    return arr[(r - 1) * cols + (c - 1)];
  },
  MATCH: ([keyArg, lookupRange, matchTypeArg = 1]) => {
    const key = scalar(keyArg);
    const arr = list(lookupRange);
    const mt = Math.trunc(toNumber(scalar(matchTypeArg)));
    if (mt === 0) {
      const wild = typeof key === 'string' && hasWildcard(key) ? wildcardToRegex(key) : null;
      for (let i = 0; i < arr.length; i++) {
        const hit = wild ? (typeof arr[i] === 'string' && wild.test(arr[i])) : equalMatch(arr[i], key);
        if (hit) return i + 1;
      }
      fail('#N/A');
    }
    if (mt === 1) {
      let best = -1;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] === '' || typeof arr[i] !== typeof key) continue;
        if (compare('<=', arr[i], key)) best = i;
        else break;
      }
      return best >= 0 ? best + 1 : fail('#N/A');
    }
    if (mt === -1) {
      let best = -1;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] === '' || typeof arr[i] !== typeof key) continue;
        if (compare('>=', arr[i], key)) best = i;
        else break;
      }
      return best >= 0 ? best + 1 : fail('#N/A');
    }
    fail('#VALUE!');
  },
  LEN: ([s]) => String(scalar(s)).length,
  LEFT: ([s, n = 1]) => {
    const k = Math.trunc(toNumber(scalar(n)));
    if (k < 0) fail('#VALUE!');
    return String(scalar(s)).slice(0, k);
  },
  RIGHT: ([s, n = 1]) => {
    const k = Math.trunc(toNumber(scalar(n)));
    if (k < 0) fail('#VALUE!');
    const str = String(scalar(s));
    return k === 0 ? '' : str.slice(-k);
  },
  MID: ([s, start, len]) => {
    const str = String(scalar(s));
    const st = Math.trunc(toNumber(scalar(start)));
    const l = Math.trunc(toNumber(scalar(len)));
    if (st < 1 || l < 0) fail('#VALUE!');
    return str.slice(st - 1, st - 1 + l);
  },
  TRIM: ([s]) => String(scalar(s)).trim().replace(/\s+/g, ' '),
  LOWER: ([s]) => String(scalar(s)).toLowerCase(),
  UPPER: ([s]) => String(scalar(s)).toUpperCase(),
  CONCAT: (args) => args.flatMap(list).map((v) => String(v ?? '')).join(''),
  TEXTJOIN: ([delim, ignoreEmpty, ...rest]) => {
    const d = String(scalar(delim));
    const skip = Boolean(toNumber(scalar(ignoreEmpty)));
    return rest.flatMap(list).map((v) => String(v ?? '')).filter((v) => !skip || v !== '').join(d);
  },
  SUBSTITUTE: ([text, oldText, newText, instance]) => {
    const str = String(scalar(text)), old = String(scalar(oldText)), next = String(scalar(newText));
    if (old === '') return str;
    if (instance === undefined) return str.replaceAll(old, next);
    const k = Math.trunc(toNumber(scalar(instance)));
    if (k < 1) fail('#VALUE!');
    let count = 0, pos = 0;
    while (true) {
      const idx = str.indexOf(old, pos);
      if (idx === -1) return str;
      count++;
      if (count === k) return str.slice(0, idx) + next + str.slice(idx + old.length);
      pos = idx + old.length;
    }
  },
  FIND: ([needle, haystack, start = 1]) => {
    const n = String(scalar(needle)), h = String(scalar(haystack));
    const st = Math.trunc(toNumber(scalar(start)));
    if (st < 1 || st > h.length + 1) fail('#VALUE!');
    const idx = h.indexOf(n, st - 1);
    return idx >= 0 ? idx + 1 : fail('#VALUE!');
  },
  SEARCH: ([needle, haystack, start = 1]) => {
    const n = String(scalar(needle)).toLowerCase(), h = String(scalar(haystack)).toLowerCase();
    const st = Math.trunc(toNumber(scalar(start)));
    if (st < 1 || st > h.length + 1) fail('#VALUE!');
    const idx = h.indexOf(n, st - 1);
    return idx >= 0 ? idx + 1 : fail('#VALUE!');
  },
  TODAY: () => {
    const now = new Date();
    return `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  },
  DATE: ([y, m, d]) => formatIsoDate(Math.trunc(toNumber(scalar(y))), Math.trunc(toNumber(scalar(m))), Math.trunc(toNumber(scalar(d)))),
  YEAR: ([v]) => parseIsoDate(scalar(v)).y,
  MONTH: ([v]) => parseIsoDate(scalar(v)).m,
  DAY: ([v]) => parseIsoDate(scalar(v)).d,
  DATEDIF: ([start, end, unit]) => {
    const a = parseIsoDate(scalar(start)), b = parseIsoDate(scalar(end));
    if (a.ms > b.ms) fail('#NUM!');
    const u = String(scalar(unit)).toUpperCase();
    if (u === 'D') return Math.round((b.ms - a.ms) / 86400000);
    if (u === 'M') return (b.y - a.y) * 12 + (b.m - a.m) - (b.d < a.d ? 1 : 0);
    if (u === 'Y') return (b.y - a.y) - (b.m < a.m || (b.m === a.m && b.d < a.d) ? 1 : 0);
    fail('#VALUE!');
  }
};

const LAZY_FUNCTIONS = {
  IF: (args, evalNode) => {
    if (args.length < 2 || args.length > 3) fail('#ERROR!');
    const cond = toNumber(scalar(evalNode(args[0])));
    if (cond) return evalNode(args[1]);
    return args.length === 3 ? evalNode(args[2]) : false;
  },
  IFS: (args, evalNode) => {
    if (args.length < 2 || args.length % 2 !== 0) fail('#ERROR!');
    for (let i = 0; i < args.length; i += 2) {
      if (toNumber(scalar(evalNode(args[i])))) return evalNode(args[i + 1]);
    }
    fail('#N/A');
  },
  IFERROR: (args, evalNode) => {
    if (args.length !== 2) fail('#ERROR!');
    try { return evalNode(args[0]); }
    catch (err) { if (isError(err)) return evalNode(args[1]); throw err; }
  },
  ISERROR: (args, evalNode) => {
    if (args.length !== 1) fail('#ERROR!');
    try { evalNode(args[0]); return false; }
    catch (err) { if (isError(err)) return true; throw err; }
  },
  AND: (args, evalNode) => {
    if (!args.length) fail('#ERROR!');
    let seen = false;
    for (const arg of args) {
      const val = evalNode(arg);
      if (Array.isArray(val)) {
        for (const item of val) {
          if (typeof item === 'boolean' || typeof item === 'number') {
            seen = true;
            if (!item) return false;
          }
        }
      } else {
        seen = true;
        if (!toNumber(val)) return false;
      }
    }
    return seen ? true : fail('#VALUE!');
  },
  OR: (args, evalNode) => {
    if (!args.length) fail('#ERROR!');
    let seen = false;
    for (const arg of args) {
      const val = evalNode(arg);
      if (Array.isArray(val)) {
        for (const item of val) {
          if (typeof item === 'boolean' || typeof item === 'number') {
            seen = true;
            if (item) return true;
          }
        }
      } else {
        seen = true;
        if (toNumber(val)) return true;
      }
    }
    return seen ? false : fail('#VALUE!');
  }
};

function parseFormulaAst(source) {
  const tokens = tokenize(source);
  let at = 0;
  let depth = 0;
  const peek = (value) => tokens[at]?.type === 'op' && tokens[at].value === value;
  const take = (value) => (peek(value) ? (at++, true) : false);
  const expect = (value) => take(value) || fail('#ERROR!');

  const binary = (ops, next) => () => {
    let left = next();
    while (tokens[at]?.type === 'op' && ops.includes(tokens[at].value)) {
      const op = tokens[at++].value;
      left = { type: 'binary', op, left, right: next() };
    }
    return left;
  };

  function primary() {
    if (++depth > 100) fail('#ERROR!');
    const token = tokens[at++] ?? fail('#ERROR!');
    let node;
    if (token.type === 'number' || token.type === 'string') {
      node = { type: 'lit', value: token.value };
    } else if (token.type === 'ref') {
      if (take(':')) {
        const end = tokens[at++];
        if (end?.type !== 'ref') {
          node = { type: 'error', code: '#REF!' };
        } else if (token.sheet && end.sheet && token.sheet.toLowerCase() !== end.sheet.toLowerCase()) {
          node = { type: 'error', code: '#REF!' };
        } else {
          const a = parseCellId(token.value);
          const b = parseCellId(end.value);
          node = (!a || !b)
            ? { type: 'error', code: '#REF!' }
            : { type: 'range', sheet: token.sheet ?? end.sheet ?? null, a, b };
        }
      } else {
        node = parseCellId(token.value)
          ? { type: 'ref', sheet: token.sheet, id: token.value }
          : { type: 'error', code: '#REF!' };
      }
    } else if (token.type === 'name') {
      if (token.value === 'TRUE' || token.value === 'FALSE') {
        node = { type: 'lit', value: token.value === 'TRUE' };
      } else {
        const isLazy = Object.hasOwn(LAZY_FUNCTIONS, token.value);
        const isFn = isLazy || Object.hasOwn(FUNCTIONS, token.value);
        if (!isFn) fail('#NAME?');
        expect('(');
        const args = [];
        if (!take(')')) {
          do args.push(comparison()); while (take(','));
          expect(')');
        }
        node = { type: 'call', name: token.value, isLazy, args };
      }
    } else if (token.value === '(') {
      node = comparison();
      expect(')');
    } else if (token.value === '-' || token.value === '+') {
      node = { type: 'unary', op: token.value, arg: primary() };
    } else {
      fail('#ERROR!');
    }
    while (take('%')) node = { type: 'percent', arg: node };
    depth--;
    return node;
  }

  const power = binary(['^'], primary);
  const product = binary(['*', '/'], power);
  const addition = binary(['+', '-'], product);
  const joined = binary(['&'], addition);
  const comparison = binary(['=', '<>', '<', '>', '<=', '>='], joined);

  const ast = comparison();
  if (at < tokens.length) fail('#ERROR!');
  return ast;
}

function evalAst(node, read) {
  switch (node.type) {
    case 'lit': return node.value;
    case 'error': fail(node.code);
    case 'ref': return read(node.sheet, node.id);
    case 'range': {
      const r1 = Math.min(node.a.row, node.b.row), r2 = Math.max(node.a.row, node.b.row);
      const c1 = Math.min(node.a.col, node.b.col), c2 = Math.max(node.a.col, node.b.col);
      const arr = [];
      for (let row = r1; row <= r2; row++) {
        for (let col = c1; col <= c2; col++) arr.push(read(node.sheet, cellId(col, row)));
      }
      arr.rows = r2 - r1 + 1;
      arr.cols = c2 - c1 + 1;
      return arr;
    }
    case 'unary': {
      const v = toNumber(scalar(evalAst(node.arg, read)));
      return node.op === '-' ? -v : v;
    }
    case 'percent': return toNumber(scalar(evalAst(node.arg, read))) / 100;
    case 'binary': {
      const left = scalar(evalAst(node.left, read));
      const right = scalar(evalAst(node.right, read));
      switch (node.op) {
        case '^': return toNumber(left) ** toNumber(right);
        case '*': return toNumber(left) * toNumber(right);
        case '/': {
          const d = toNumber(right);
          return d === 0 ? fail('#DIV/0!') : toNumber(left) / d;
        }
        case '+': return toNumber(left) + toNumber(right);
        case '-': return toNumber(left) - toNumber(right);
        case '&': return String(left) + String(right);
        default: return compare(node.op, left, right);
      }
    }
    case 'call': {
      if (node.isLazy) return LAZY_FUNCTIONS[node.name](node.args, (n) => evalAst(n, read));
      const evaluated = node.args.map((a) => evalAst(a, read));
      return FUNCTIONS[node.name](evaluated);
    }
    default: fail('#ERROR!');
  }
}

function evaluateFormula(source, read) {
  const ast = parseFormulaAst(source);
  const result = scalar(evalAst(ast, read));
  if (typeof result === 'number' && !Number.isFinite(result)) fail('#VALUE!');
  return result;
}

function createWorkbookEvaluator(sheetsByName, defaultSheetKey = '') {
  const done = new Map();
  const visiting = new Set();

  function resolveSheet(sheetName) {
    const key = sheetName ? sheetName.toLowerCase() : defaultSheetKey;
    return { key, cells: sheetsByName.get(key) ?? null };
  }

  function valueOf(sheetName, id) {
    const { key, cells } = resolveSheet(sheetName);
    if (!cells) return new CellError('#REF!');
    const fullKey = `${key}!${id}`;
    if (done.has(fullKey)) return done.get(fullKey);
    const raw = String(cells[id] ?? '');
    if (visiting.has(fullKey)) return new CellError('#CYCLE!');
    visiting.add(fullKey);
    let value;
    if (raw.startsWith('=')) {
      try { value = evaluateFormula(raw.slice(1), (targetSheet, targetId) => read(targetSheet ?? sheetName, targetId)); }
      catch (error) { value = isError(error) ? error : new CellError('#ERROR!'); }
    } else {
      value = /^\s*-?(\d+(\.\d*)?|\.\d+)\s*$/.test(raw) && !/^\s*-?0\d/.test(raw) ? Number(raw) : raw;
    }
    visiting.delete(fullKey);
    done.set(fullKey, value);
    return value;
  }

  function read(sheetName, id) {
    const value = valueOf(sheetName, id);
    if (isError(value)) throw value;
    return value;
  }

  return { valueOf };
}

/** A sheet's typed cells ({ A1: "3", B1: "=A1*2" }) → computed values by cell id. */
export function computeSheet(cells, sheetsByName = null, currentSheetName = '') {
  const map = new Map();
  if (sheetsByName instanceof Map) {
    for (const [k, v] of sheetsByName) map.set(String(k).toLowerCase(), v);
  } else if (sheetsByName && typeof sheetsByName === 'object') {
    for (const [k, v] of Object.entries(sheetsByName)) map.set(k.toLowerCase(), v);
  }
  const defaultKey = String(currentSheetName || '').toLowerCase();
  if (!map.has(defaultKey)) map.set(defaultKey, cells);

  const evaluator = createWorkbookEvaluator(map, defaultKey);
  const out = new Map();
  for (const id of Object.keys(cells)) out.set(id, evaluator.valueOf(currentSheetName || null, id));
  return out;
}

/** Compute every sheet in a workbook so cross-sheet formulas share cycle detection and memoization. */
export function computeWorkbook(sheets) {
  const byName = new Map();
  for (const s of sheets) byName.set(String(s.name ?? '').toLowerCase(), s.cells ?? {});
  const evaluator = createWorkbookEvaluator(byName, '');
  return sheets.map((s) => {
    const out = new Map();
    for (const id of Object.keys(s.cells ?? {})) out.set(id, evaluator.valueOf(s.name, id));
    return out;
  });
}

export function formatValue(value) {
  if (typeof value === 'number') return String(Number(value.toPrecision(12)));
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  return String(value ?? '');
}

const SHIFT_REF_RE = new RegExp(
  `"(?:[^"]|"")*"|((?:${REF_PREFIX})?)(\\$?)([A-Za-z]{1,2})(\\$?)(\\d+)(?![\\w(])`,
  'g'
);

function colLettersToIndex(letters) {
  let col = 0;
  for (const ch of letters.toUpperCase()) col = col * 26 + (ch.charCodeAt(0) - 64);
  return col - 1;
}

/** Move a formula's cell references, as fill-down does. $ keeps a column or row fixed. */
export function shiftFormula(formula, dCols, dRows) {
  if (!formula.startsWith('=')) return formula;
  return formula.replace(SHIFT_REF_RE, (match, sheetPrefix, colLock, col, rowLock, row) => {
    if (match.startsWith('"')) return match;
    const c = colLettersToIndex(col) + (colLock ? 0 : dCols);
    const r = Number(row) - 1 + (rowLock ? 0 : dRows);
    if (c < 0 || c >= MAX_COLS || r < 0 || r >= MAX_ROWS) return `${sheetPrefix}#REF!`;
    return `${sheetPrefix}${colLock}${colName(c)}${rowLock}${r + 1}`;
  });
}

function rewriteLocalRefs(formula, mapPos) {
  if (typeof formula !== 'string' || !formula.startsWith('=')) return formula;
  return formula.replace(SHIFT_REF_RE, (match, sheetPrefix, colLock, col, rowLock, row) => {
    if (match.startsWith('"') || sheetPrefix) return match;
    const c = colLettersToIndex(col);
    const r = Number(row) - 1;
    if (c < 0 || c >= MAX_COLS || r < 0 || r >= MAX_ROWS) return match;
    const next = mapPos(c, r);
    if (!next || next.col < 0 || next.col >= MAX_COLS || next.row < 0 || next.row >= MAX_ROWS) return '#REF!';
    return `${colLock}${colName(next.col)}${rowLock}${next.row + 1}`;
  });
}

export function insertRow(cells, atRow) {
  const next = {};
  for (const [id, raw] of Object.entries(cells)) {
    const pos = parseCellId(id);
    if (!pos) continue;
    const r = pos.row >= atRow ? pos.row + 1 : pos.row;
    if (r >= MAX_ROWS) continue;
    next[cellId(pos.col, r)] = rewriteLocalRefs(raw, (c, rr) => ({ col: c, row: rr >= atRow ? rr + 1 : rr }));
  }
  return next;
}

export function deleteRow(cells, atRow) {
  const next = {};
  for (const [id, raw] of Object.entries(cells)) {
    const pos = parseCellId(id);
    if (!pos || pos.row === atRow) continue;
    const r = pos.row > atRow ? pos.row - 1 : pos.row;
    next[cellId(pos.col, r)] = rewriteLocalRefs(raw, (c, rr) => (
      rr === atRow ? null : { col: c, row: rr > atRow ? rr - 1 : rr }
    ));
  }
  return next;
}

export function insertCol(cells, atCol) {
  const next = {};
  for (const [id, raw] of Object.entries(cells)) {
    const pos = parseCellId(id);
    if (!pos) continue;
    const c = pos.col >= atCol ? pos.col + 1 : pos.col;
    if (c >= MAX_COLS) continue;
    next[cellId(c, pos.row)] = rewriteLocalRefs(raw, (cc, r) => ({ col: cc >= atCol ? cc + 1 : cc, row: r }));
  }
  return next;
}

export function deleteCol(cells, atCol) {
  const next = {};
  for (const [id, raw] of Object.entries(cells)) {
    const pos = parseCellId(id);
    if (!pos || pos.col === atCol) continue;
    const c = pos.col > atCol ? pos.col - 1 : pos.col;
    next[cellId(c, pos.row)] = rewriteLocalRefs(raw, (cc, r) => (
      cc === atCol ? null : { col: cc > atCol ? cc - 1 : cc, row: r }
    ));
  }
  return next;
}

export function sortSheetRows(cells, colIndex, ascending = true, hasHeader = true, computedValues = null) {
  const values = computedValues ?? computeSheet(cells);
  let maxRow = -1;
  const rowsMap = new Map();
  for (const [id, raw] of Object.entries(cells)) {
    const pos = parseCellId(id);
    if (!pos || raw === '') continue;
    maxRow = Math.max(maxRow, pos.row);
    if (!rowsMap.has(pos.row)) rowsMap.set(pos.row, []);
    rowsMap.get(pos.row).push({ col: pos.col, raw });
  }
  const startRow = hasHeader ? 1 : 0;
  if (maxRow < startRow) return { ...cells };

  const next = {};
  if (hasHeader && rowsMap.has(0)) {
    for (const item of rowsMap.get(0)) next[cellId(item.col, 0)] = item.raw;
  }

  const dataRows = [];
  for (let r = startRow; r <= maxRow; r++) {
    const entries = rowsMap.get(r) ?? [];
    if (!entries.length) continue;
    const keyVal = values.get(cellId(colIndex, r)) ?? '';
    dataRows.push({ oldRow: r, entries, keyVal });
  }

  dataRows.sort((a, b) => {
    const av = a.keyVal, bv = b.keyVal;
    const aBlank = av === '' || av === null || av === undefined;
    const bBlank = bv === '' || bv === null || bv === undefined;
    if (aBlank && bBlank) return a.oldRow - b.oldRow;
    if (aBlank) return 1;
    if (bBlank) return -1;
    let cmp = 0;
    if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv;
    else if (typeof av === 'number') cmp = -1;
    else if (typeof bv === 'number') cmp = 1;
    else if (isError(av) || isError(bv)) {
      if (isError(av) && isError(bv)) cmp = av.code.localeCompare(bv.code);
      else cmp = isError(av) ? 1 : -1;
    } else {
      cmp = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
    }
    if (cmp === 0) return a.oldRow - b.oldRow;
    return ascending ? cmp : -cmp;
  });

  dataRows.forEach((rowObj, idx) => {
    const newRow = startRow + idx;
    const dRows = newRow - rowObj.oldRow;
    for (const item of rowObj.entries) {
      next[cellId(item.col, newRow)] = shiftFormula(item.raw, 0, dRows);
    }
  });
  return next;
}

export function selectionStats(valuesMap, bounds, positions = null) {
  let total = 0, nonEmpty = 0, numericCount = 0, sumVal = 0;
  let minVal = Infinity, maxVal = -Infinity;
  for (let r = bounds.r1; r <= bounds.r2; r++) {
    if (positions && !positions.has(r)) continue;
    for (let c = bounds.c1; c <= bounds.c2; c++) {
      total++;
      const v = valuesMap.get(cellId(c, r));
      if (v === undefined || v === '') continue;
      nonEmpty++;
      if (typeof v === 'number' && Number.isFinite(v)) {
        numericCount++;
        sumVal += v;
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
  }
  return {
    total,
    nonEmpty,
    numericCount,
    sum: numericCount ? sumVal : null,
    avg: numericCount ? sumVal / numericCount : null,
    min: numericCount ? minVal : null,
    max: numericCount ? maxVal : null
  };
}

export function parseCsv(text, separator = ',') {
  const rows = [];
  let row = [], field = '', quoted = false;
  const source = String(text).replace(/^﻿/, '');
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (source[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === separator) { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (quoted) throw new Error('Unclosed quoted field.');
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

export function toCsv(rows) {
  return rows.map((row) => row.map((value) => {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }).join(',')).join('\r\n');
}

export function toTsv(rows) {
  return rows.map((row) => row.map((value) => {
    const text = String(value ?? '');
    return /[\t\r\n"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }).join('\t')).join('\n');
}

export function jsonDatasetToRows(data) {
  if (!Array.isArray(data) || !data.length) throw new Error('JSON dataset must be a non-empty array.');
  if (Array.isArray(data[0])) {
    return data.map((row) => (Array.isArray(row) ? row.map((v) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : v)) : [row]));
  }
  if (typeof data[0] !== 'object' || data[0] === null) {
    return [['value'], ...data.map((v) => [v ?? ''])];
  }
  const keys = [];
  const seen = new Set();
  for (const item of data) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    for (const k of Object.keys(item)) {
      if (!seen.has(k)) { seen.add(k); keys.push(k); }
    }
  }
  const rows = [keys];
  for (const item of data) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    rows.push(keys.map((k) => {
      const v = item[k];
      if (v === null || v === undefined) return '';
      return typeof v === 'object' ? JSON.stringify(v) : v;
    }));
  }
  return rows;
}

export function checkSheetSize(rows, start = {row: 0, col: 0}) {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (start.row + rows.length > MAX_ROWS || start.col + width > MAX_COLS) {
    throw new RangeError(`This block (${rows.length} rows × ${width} columns) won't fit. A sheet holds ${MAX_ROWS} rows including headers and ${MAX_COLS} columns. Nothing was copied.`);
  }
}

export function rowsToCells(rows) {
  checkSheetSize(rows);
  const cells = {};
  rows.forEach((row, r) => row.forEach((value, c) => {
    if (value !== null && value !== undefined && value !== '') cells[cellId(c, r)] = String(value);
  }));
  return cells;
}

/** Computed values as a rectangle reaching the last filled row and column. */
export function sheetRows(cells, computedValues = null) {
  const values = computedValues ?? computeSheet(cells);
  let rows = 0, cols = 0;
  for (const [id, raw] of Object.entries(cells)) {
    const at = parseCellId(id);
    if (!at || raw === '') continue;
    rows = Math.max(rows, at.row + 1);
    cols = Math.max(cols, at.col + 1);
  }
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => values.get(cellId(c, r)) ?? ''));
}

export const quoteName = (name) => `"${String(name).replaceAll('"', '""')}"`;

export function identifier(text, fallback) {
  const clean = String(text).trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '');
  if (!clean) return fallback;
  return /^\p{N}/u.test(clean) ? `${fallback}_${clean}` : clean;
}

/**
 * Row 1 names the columns; every later row that holds anything is a record.
 * A column of whole numbers is INTEGER, of numbers REAL, otherwise TEXT.
 */
export function sheetToTable(name, cells, computedValues = null, positions = null) {
  const [header, ...body] = sheetRows(cells, computedValues);
  if (!header) throw new Error('This sheet is empty. Put column names in row 1.');
  const records = body.filter((row,i) => (!positions || positions.has(i+1)) && row.some((v) => v !== ''));
  const used = new Set();
  const columns = header.map((title, i) => {
    let column = identifier(formatValue(title), `column_${colName(i).toLowerCase()}`);
    while (used.has(column)) column += '_2';
    used.add(column);
    const filled = records.map((row) => row[i]).filter((v) => v !== '');
    const numeric = filled.length > 0 && filled.every((v) => typeof v === 'number');
    return { name: column, type: !numeric ? 'TEXT' : filled.every(Number.isInteger) ? 'INTEGER' : 'REAL' };
  });
  const table = identifier(name, 'sheet');
  const rows = records.map((row) => row.map((v, i) => (v === '' ? null : columns[i].type === 'TEXT' ? formatValue(v) : v)));
  return {
    table,
    columns,
    rows,
    create: `CREATE TABLE ${quoteName(table)} (${columns.map((c) => `${quoteName(c.name)} ${c.type}`).join(', ')})`,
    insert: `INSERT INTO ${quoteName(table)} VALUES (${columns.map(() => '?').join(', ')})`
  };
}

export const SQL_KEYWORDS = new Set([
  'ALL', 'ALTER', 'AND', 'AS', 'ASC', 'AUTOINCREMENT', 'BEGIN', 'BETWEEN', 'BLOB', 'BY',
  'CASCADE', 'CASE', 'CHECK', 'COLLATE', 'COMMIT', 'CONSTRAINT', 'CREATE', 'CROSS',
  'DEFAULT', 'DELETE', 'DESC', 'DISTINCT', 'DROP', 'ELSE', 'END', 'EXCEPT', 'EXISTS',
  'EXPLAIN', 'FOREIGN', 'FROM', 'GLOB', 'GROUP', 'HAVING', 'IF', 'IN', 'INDEX', 'INNER',
  'INSERT', 'INTEGER', 'INTERSECT', 'INTO', 'IS', 'JOIN', 'KEY', 'LEFT', 'LIKE', 'LIMIT',
  'NOT', 'NULL', 'NUMERIC', 'OFFSET', 'ON', 'OR', 'ORDER', 'OUTER', 'OVER', 'PARTITION',
  'PLAN', 'PRAGMA', 'PRIMARY', 'QUERY', 'REAL', 'RECURSIVE', 'REFERENCES', 'RIGHT',
  'ROLLBACK', 'SELECT', 'SET', 'TABLE', 'TEXT', 'THEN', 'TRANSACTION', 'TRIGGER', 'UNION',
  'UNIQUE', 'UPDATE', 'USING', 'VALUES', 'VIEW', 'WHEN', 'WHERE', 'WINDOW', 'WITH'
]);

export const SQL_FUNCTIONS = new Set([
  'ABS', 'AVG', 'CAST', 'COALESCE', 'COUNT', 'DATE', 'DATETIME', 'DENSE_RANK',
  'GROUP_CONCAT', 'HEX', 'IFNULL', 'IIF', 'INSTR', 'JSON_ARRAY', 'JSON_EXTRACT',
  'JSON_OBJECT', 'JULIANDAY', 'LAG', 'LEAD', 'LENGTH', 'LOWER', 'LTRIM', 'MAX', 'MIN',
  'NULLIF', 'PRINTF', 'QUOTE', 'RANDOM', 'RANK', 'REPLACE', 'ROUND', 'ROW_NUMBER',
  'RTRIM', 'STRFTIME', 'SUBSTR', 'SUBSTRING', 'SUM', 'TIME', 'TOTAL', 'TRIM', 'TYPEOF', 'UPPER'
]);

const SQL_LEX = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*(?:'|$))|("(?:[^"]|"")*(?:"|$))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)|(\s+)|(.)/gy;

export function highlightSqlTokens(sql) {
  const source = String(sql ?? '');
  const tokens = [];
  SQL_LEX.lastIndex = 0;
  let m;
  while ((m = SQL_LEX.exec(source)) !== null) {
    if (m[1]) tokens.push({ type: 'comment', text: m[1] });
    else if (m[2]) tokens.push({ type: 'string', text: m[2] });
    else if (m[3]) tokens.push({ type: 'ident', text: m[3] });
    else if (m[4]) tokens.push({ type: 'number', text: m[4] });
    else if (m[5]) {
      const up = m[5].toUpperCase();
      const type = SQL_KEYWORDS.has(up) ? 'keyword' : SQL_FUNCTIONS.has(up) ? 'function' : 'ident';
      tokens.push({ type, text: m[5] });
    } else if (m[6]) tokens.push({ type: 'space', text: m[6] });
    else tokens.push({ type: 'punct', text: m[7] });
  }
  return tokens;
}
