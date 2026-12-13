import {quoteName, highlightSqlTokens} from './data-studio-core.mjs';

export function queryBook(data = {}) {
  const valid = q => typeof q?.name === 'string' && typeof q.sql === 'string';
  const list = items => Array.isArray(items) ? items.filter(valid).map(q => ({name:q.name.slice(0,64),sql:q.sql})) : [];
  const tabs = list(data?.tabs);
  if (!tabs.length) tabs.push({name:'Query 1',sql:''});
  return {
    tabs, current:Number.isInteger(data?.current) && tabs[data.current] ? data.current : 0,
    saved:list(data?.saved),
    history:Array.isArray(data?.history) ? data.history.filter(s => typeof s === 'string').slice(0,20) : []
  };
}

// Only one statement can follow EXPLAIN. Never run a trailing statement as SQL.
export function planSql(sql) {
  const tokens = highlightSqlTokens(sql).filter(t => !['space','comment'].includes(t.type));
  if (tokens.at(-1)?.text === ';') tokens.pop();
  if (!/^(select|with|update|insert|delete|replace|values)$/i.test(tokens[0]?.text) ||
      tokens.some(t => t.text === ';') || sql.includes('\0')) {
    throw new Error('Select one SELECT, WITH, INSERT, UPDATE or DELETE statement to explain.');
  }
  return 'EXPLAIN QUERY PLAN '+sql;
}

// Group every part of a composite foreign key into the same ON clause.
export function schemaLinks(tables) {
  const links = [];
  for (const child of tables) {
    const groups = new Map();
    for (const fk of child.foreignKeys) {
      if (!groups.has(fk.id)) groups.set(fk.id,[]);
      groups.get(fk.id).push(fk);
    }
    for (const keys of groups.values()) {
      const target = keys[0].table;
      const parent = tables.find(t => t.name.toLowerCase() === target.toLowerCase());
      const pk = parent?.columns.filter(c => c.pk).sort((a,b) => a.pk-b.pk) || [];
      const pairs = keys.map(k => [k.from,k.to || pk[k.seq]?.name]);
      const on = parent && pairs.every(([,to]) => to) && pairs.map(([a,b]) =>
        'c.'+quoteName(a)+' = p.'+quoteName(b)).join('\n AND ');
      const sql = on ? 'SELECT c.*, p.*\nFROM '+quoteName(child.name)+' AS c\nJOIN '+quoteName(target)+' AS p\n  ON '+on+';' : '';
      links.push({child:child.name,target,pairs,sql});
    }
  }
  return links;
}

export function createQueryTabs({el, make, persist, show, say}) {
  let book = queryBook();
  const area = el('sql');
  const active = () => book.tabs[book.current];
  function capture() { active().sql = area.value; }
  function render() {
    const bar = el('queryTabs');
    bar.replaceChildren(...book.tabs.map((q,i) => {
      const b = make('button',q.name);
      b.type = 'button';
      b.title = q.name;
      b.setAttribute('aria-pressed', String(i === book.current));
      b.onclick = () => {
        capture();
        activate(i);
        area.focus();
      };
      return b;
    }));
    const current = bar.children[book.current];
    if (current.offsetLeft < bar.scrollLeft || current.offsetLeft + current.offsetWidth > bar.scrollLeft + bar.clientWidth)
      bar.scrollLeft = current.offsetLeft;
    el('savedQueries').replaceChildren(new Option('Saved…',''),...book.saved.map((q,i) => new Option(q.name,i)));
    el('sqlHistory').replaceChildren(new Option('Recent…',''),...book.history.map((s,i) => new Option(s.replace(/\s+/g,' ').slice(0,52),i)));
  }
  function activate(i) {
    book.current = i;
    show(active().sql);
    render();
    persist();
  }
  function open(sql='', name='') {
    capture();
    const match = sql ? book.tabs.findIndex(q => q.sql === sql) : -1;
    if (match >= 0) return activate(match);
    let n = 1;
    while (book.tabs.some(q => q.name === 'Query '+n)) n++;
    const tab = {name:name || 'Query '+n,sql};
    if (sql && !active().sql.trim()) book.tabs[book.current] = tab;
    else book.tabs.push(tab);
    activate(book.tabs.indexOf(tab));
  }
  el('addQuery').onclick = () => { open(); area.focus(); };
  el('closeQuery').onclick = () => {
    capture();
    if (active().sql.trim() && !book.saved.some(q => q.sql === active().sql) &&
        !confirm('Close this query and discard its unsaved text?')) return;
    book.tabs.splice(book.current,1);
    if (!book.tabs.length) book.tabs.push({name:'Query 1',sql:''});
    activate(Math.min(book.current,book.tabs.length-1));
  };
  el('saveQuery').onclick = () => {
    capture();
    if (!active().sql.trim()) return say('Type a query before saving.');
    el('queryName').value = active().name;
    el('queryDialog').showModal();
    el('queryName').select();
  };
  el('queryCancel').onclick = () => el('queryDialog').close();
  el('queryForm').onsubmit = event => {
    event.preventDefault();
    const name = el('queryName').value.trim();
    if (!name) return;
    const i = book.saved.findIndex(q => q.name === name);
    if (i >= 0 && book.saved[i].sql !== active().sql && !confirm('Replace the saved version of '+name+'?')) return;
    active().name = name;
    book.saved[i < 0 ? book.saved.length : i] = {...active()};
    el('queryDialog').close();
    render();
    persist();
    say('Saved “'+name+'” in this project.');
  };
  el('savedQueries').onchange = () => {
    const q = book.saved[el('savedQueries').value];
    if (q) open(q.sql,q.name);
  };
  el('sqlHistory').onchange = () => {
    const sql = book.history[el('sqlHistory').value];
    if (sql) open(sql);
  };
  area.addEventListener('input', () => {capture(); persist();});
  return {
    open, active, capture,
    snapshot() { capture(); return book; },
    restore(data) { book = queryBook(data); show(active().sql); render(); },
    remember(sql) {
      book.history = [sql,...book.history.filter(s => s !== sql)].slice(0,20);
      render();
    }
  };
}

// Only direct table previews have a reliable mapping from output to source columns.
function literal(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'number' && Number.isFinite(value) &&
      (!Number.isInteger(value) || Number.isSafeInteger(value))) return String(value);
  if (typeof value === 'string' && !value.includes('\0')) return "'"+value.replaceAll("'","''")+"'";
  throw new Error('This value cannot be represented as an editable SQL literal.');
}

export function draftUpdate(table, columns, row, field, value) {
  const keys = table.columns.filter(c => c.pk);
  if (table.type !== 'table' || !keys.length || !table.columns.some(c => !c.pk && c.name === field)) {
    throw new Error('Choose a non-key column from a table with a primary key.');
  }
  const match = keys.map(k => {
    const old = row[columns.indexOf(k.name)];
    if (old == null) throw new Error('A complete primary key is required.');
    return quoteName(k.name)+' = '+literal(old);
  }).join(' AND ');
  const name = quoteName(table.name), col = quoteName(field);
  const previous = literal(row[columns.indexOf(field)]);
  return 'UPDATE '+name+'\nSET '+col+' = '+literal(value)+'\nWHERE '+match+' AND '+col+' IS '+previous+
    ';\nSELECT * FROM '+name+' WHERE '+match+';';
}
