// Web Worker running sql.js off the main thread with pagination, schema inspection, and cancellation support.

let SQL = null;
let db = null;
let cachedResults = [];

const quoteName = (name) => `"${String(name).replaceAll('"', '""')}"`;

function isInTransaction(database) {
  if (!database) return false;
  try {
    database.run('BEGIN');
    database.run('ROLLBACK');
    return false;
  } catch {
    return true;
  }
}

function readSchema(database) {
  if (!database) return { tables: [], foreignKeysEnabled: true };
  const master = database.exec(
    "SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name"
  )[0];
  const tables = (master?.values ?? []).map(([name, type, sql]) => {
    let rowCount = null;
    try {
      rowCount = database.exec(`SELECT COUNT(*) FROM ${quoteName(name)}`)[0]?.values[0]?.[0] ?? 0;
    } catch {
      rowCount = null;
    }
    const colsRaw = database.exec(`PRAGMA table_info(${quoteName(name)})`)[0]?.values ?? [];
    const fkRaw = type === 'table'
      ? (database.exec(`PRAGMA foreign_key_list(${quoteName(name)})`)[0]?.values ?? [])
      : [];
    const idxRaw = type === 'table'
      ? (database.exec(`PRAGMA index_list(${quoteName(name)})`)[0]?.values ?? [])
      : [];

    return {
      name,
      type,
      sql: sql || '',
      rowCount,
      columns: colsRaw.map((c) => ({
        name: c[1],
        type: c[2] || '',
        notnull: Boolean(c[3]),
        dflt: c[4],
        pk: Number(c[5]) || 0
      })),
      foreignKeys: fkRaw.map((f) => ({
        id:f[0], seq:f[1], table: f[2],
        from: f[3],
        to: f[4]
      })),
      indexes: idxRaw.map((idx) => ({
        name: idx[1],
        unique: Boolean(idx[2])
      }))
    };
  });
  const foreignKeysEnabled = Boolean(database.exec('PRAGMA foreign_keys')[0]?.values[0]?.[0]);
  return { tables, foreignKeysEnabled };
}

function sortRowsCopy(rows, sortCol, sortDir) {
  if (sortCol === null || sortCol === undefined) return rows;
  const dir = sortDir === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => {
    const av = a[sortCol];
    const bv = b[sortCol];
    const aNull = av === null || av === undefined;
    const bNull = bv === null || bv === undefined;
    if (aNull && bNull) return 0;
    if (aNull) return 1;
    if (bNull) return -1;
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    if (typeof av === 'number') return -1 * dir;
    if (typeof bv === 'number') return 1 * dir;
    return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
  });
}

function toCsvText(columns, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : v instanceof Uint8Array ? '(binary)' : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [columns.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
}

function toJsonText(columns, rows) {
  const keys = [];
  const used = new Map();
  for (const col of columns) {
    const count = (used.get(col) ?? 0) + 1;
    used.set(col, count);
    keys.push(count === 1 ? col : `${col}_${count}`);
  }
  const records = rows.map((row) => {
    const obj = {};
    keys.forEach((k, i) => {
      const v = row[i];
      obj[k] = v instanceof Uint8Array ? '(binary)' : v;
    });
    return obj;
  });
  return JSON.stringify(records, null, 2);
}

const handlers = {
  async init({ wasmBase }) {
    if (!SQL) {
      importScripts(new URL('sql-wasm.js', wasmBase).href);
      SQL = await initSqlJs({ locateFile: (name) => new URL(name, wasmBase).href });
    }
    return { ready: true };
  },

  open({ bytes }) {
    const next = new SQL.Database(bytes ? new Uint8Array(bytes) : undefined);
    next.exec('SELECT count(*) FROM sqlite_master');
    next.run('PRAGMA foreign_keys = ON;');
    db?.close();
    db = next;
    cachedResults = [];
    return { schema: readSchema(db), inTransaction: isInTransaction(db) };
  },

  setForeignKeys({ enabled }) {
    if (!db) throw new Error('Database not initialized.');
    db.run(`PRAGMA foreign_keys = ${enabled ? 'ON' : 'OFF'};`);
    const foreignKeysEnabled = Boolean(db.exec('PRAGMA foreign_keys')[0]?.values[0]?.[0]);
    return { foreignKeysEnabled };
  },

  plan({ sql }) {
    // Prepare a single EXPLAIN statement without changing the cached result.
    const stmt = db.prepare(sql);
    try {
      const rows = [];
      while (stmt.step()) rows.push(stmt.get());
      return rows;
    } finally { stmt.free(); }
  },
  exec({ sql, pageSize = 100, maxRows = 50000 }) {
    if (!db) throw new Error('Database not initialized.');
    const t0 = performance.now();
    cachedResults = [];
    let statements = 0;
    let rowsModified = 0;
    for (const statement of db.iterateStatements(sql)) {
      const columns = statement.getColumnNames();
      const rows = [];
      let truncated = false;
      while (statement.step()) {
        if (!columns.length) continue;
        if (rows.length >= maxRows) {
          truncated = true;
          break;
        }
        rows.push(statement.get());
      }
      statements++;
      if (columns.length) {
        cachedResults.push({ columns, rows, truncated });
      } else {
        rowsModified += db.getRowsModified();
      }
    }
    const elapsedMs = Math.round((performance.now() - t0) * 10) / 10;
    return {
      results: cachedResults.map((r, index) => ({
        index,
        columns: r.columns,
        rows: r.rows.slice(0, pageSize),
        totalRows: r.rows.length,
        truncated: r.truncated
      })),
      statements,
      rowsModified,
      elapsedMs,
      inTransaction: isInTransaction(db),
      schema: readSchema(db)
    };
  },

  page({ resultIndex, offset = 0, limit = 100, sortCol = null, sortDir = 'asc' }) {
    const res = cachedResults[resultIndex];
    if (!res) throw new Error('Result page no longer available.');
    const ordered = sortRowsCopy(res.rows, sortCol, sortDir);
    return {
      index: resultIndex,
      columns: res.columns,
      rows: ordered.slice(offset, offset + limit),
      offset,
      totalRows: ordered.length,
      truncated: res.truncated
    };
  },

  exportResult({ resultIndex, format }) {
    const res = cachedResults[resultIndex];
    if (!res) throw new Error('No result available to export.');
    return format === 'json'
      ? toJsonText(res.columns, res.rows)
      : toCsvText(res.columns, res.rows);
  },

  importTable({ table, create, insert, rows }) {
    if (!db) throw new Error('Database not initialized.');
    db.run('BEGIN');
    try {
      db.run(`DROP TABLE IF EXISTS ${quoteName(table)}`);
      db.run(create);
      for (const row of rows) db.run(insert, row);
      db.run('COMMIT');
    } catch (err) {
      try { db.run('ROLLBACK'); } catch { /* ignore */ }
      throw err;
    }
    return {
      rowCount: rows.length,
      inTransaction: isInTransaction(db),
      schema: readSchema(db)
    };
  },

  exportDb() {
    if (!db) return { bytes: null, inTransaction: false };
    if (isInTransaction(db)) return { bytes: null, inTransaction: true };
    return { bytes: db.export(), inTransaction: false };
  }
};

self.onmessage = async (event) => {
  const { id, cmd, payload } = event.data ?? {};
  try {
    const handler = handlers[cmd];
    if (!handler) throw new Error(`Unknown worker command: ${cmd}`);
    const data = await handler(payload ?? {});
    self.postMessage({ id, ok: true, data });
  } catch (error) {
    self.postMessage({ id, ok: false, error: error?.message || String(error) });
  }
};
