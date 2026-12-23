/* Script Reader core: the maths of the Show Binder's script e-reader, with no DOM.
 *
 *   ScriptReaderCore.parseScript(text)        → { lines, pages, scenes }
 *   ScriptReaderCore.nextCueNumber(anns, 'LX', at) → '3' or '2.5' (a point cue between two)
 *   ScriptReaderCore.resolveAnchor(lines, ann) → the annotation moved onto a revised script
 *   ScriptReaderCore.cleanRecord(raw)          → a stored script record rebuilt field by field
 *
 * A script is plain text. Lines are classified the way a prompt book reads them: scene
 * headings, character names, dialogue, stage directions. Page numbers come from the
 * source when it has them (a form feed per PDF page, or a Fountain "===" break), so
 * "p. 12" in the binder matches the printed script; otherwise every 50 lines is a page.
 *
 * Annotations are anchored by line + character offset and also keep the quoted text,
 * so when a revised script is imported each note, highlight and cue finds its words
 * again (or is listed as "lost its line" instead of landing on the wrong one).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ScriptReaderCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LINES_PER_PAGE = 50;
  const MAX_TEXT = 1500000;
  const MAX_ANNOTATIONS = 2000;

  // The desks a script item can be sent to (show-binder.js uses the same keys).
  const DESKS = {
    sheet: 'Cue Sheets',
    stage: 'Stage Plotting',
    map: 'Projection Mapping',
    audio: 'Show Cue Desk'
  };

  // Cue departments: the abbreviation called on headset, the Cue Sheets department name,
  // and the desks a new cue of that kind goes to by default.
  const DEPARTMENTS = [
    { key: 'LX', name: 'Lighting', sheet: 'Lighting', desks: ['sheet'] },
    { key: 'SND', name: 'Sound', sheet: 'Audio', desks: ['sheet', 'audio'] },
    { key: 'MIC', name: 'Wireless mic', sheet: 'Wireless mic', desks: ['sheet', 'audio'] },
    { key: 'PROJ', name: 'Projection', sheet: 'Projection / video', desks: ['sheet', 'map'] },
    { key: 'FLY', name: 'Fly rail', sheet: 'Fly rail', desks: ['sheet', 'stage'] },
    { key: 'DECK', name: 'Scene shift', sheet: 'Scene transition', desks: ['sheet', 'stage'] },
    { key: 'PROP', name: 'Props', sheet: 'Props', desks: ['sheet', 'stage'] },
    { key: 'COST', name: 'Costume change', sheet: 'Costume change', desks: ['sheet'] }
  ];
  const department = key => DEPARTMENTS.find(d => d.key === key) || null;

  const COLORS = ['yellow', 'green', 'blue', 'pink'];

  // ---------------------------------------------------------------- parsing

  function normalizeText(text) {
    return String(text || '')
      .slice(0, MAX_TEXT)
      .replace(/\r\n?/g, '\n')
      .replace(/\t/g, '    ')
      .replace(/[\u0000-\u0008\u000b\u000e-\u001f\u007f]/g, '')
      .replace(/[  ]+$/gm, '');
  }

  const SCENE_RE = /^(?:ACT|SCENE|PROLOGUE|EPILOGUE|ENTR['’]?ACTE|INTERMISSION|INTERVAL|FINALE)\b|^(?:INT|EXT|INT\.?\/EXT|I\/E)[. ]/i;
  // An all-caps name, optionally with (V.O.) / (CONT'D), optionally ending in a colon.
  const CHARACTER_RE = /^([A-Z][A-Z0-9 .'’&\-]{0,34}[A-Z0-9.'’])(?:\s*\([^)]{1,20}\))?\s*:?$/;
  // "MARA: Hello" or "MARA. Hello": a play script's speaker on the same line.
  const INLINE_RE = /^([A-Z][A-Z0-9 .'’&\-]{0,30}[A-Z0-9'’])(\s*\([^)]{1,30}\))?\s*[:.]\s+(?=\S)/;

  const letters = s => s.replace(/[^A-Za-z]/g, '');
  const isUpper = s => { const l = letters(s); return l.length >= 2 && l === l.toUpperCase(); };

  function classify(text, state) {
    const t = text.trim();
    if (!t) return { kind: 'blank' };
    if (state.paren) {
      if (/[)\]]\s*$/.test(t)) state.paren = false;
      return { kind: 'direction' };
    }
    if (t.length <= 90 && SCENE_RE.test(t)) return { kind: 'scene' };
    if (/^[([]/.test(t)) {
      if (!/[)\]]\s*$/.test(t)) state.paren = true;
      return { kind: 'direction' };
    }
    const inline = INLINE_RE.exec(t);
    if (inline && isUpper(inline[1]) && !isUpper(t) && inline[1].split(/\s+/).length <= 4) {
      const lead = text.length - text.trimStart().length;
      return { kind: 'dialogue', speaker: inline[1].trim(), speakerEnd: lead + inline[0].length };
    }
    // A name doesn't end a sentence ("BLACKOUT." is a heading), unless a colon follows it.
    const name = t.replace(/\s*\([^)]*\)/g, '').replace(/:$/, '').trim();
    if (t.length <= 40 && CHARACTER_RE.test(t) && isUpper(t) && name.split(/\s+/).length <= 4 &&
        (t.endsWith(':') || !/[.!?]$/.test(name) || /^(?:MR|MRS|MS|DR|ST)\.(?:\s|$)/.test(name) && !/[!?]$/.test(name) && name.split(/\s+/).length > 1)) {
      return { kind: 'character' };
    }
    if (isUpper(t) && t.length <= 90) return { kind: 'heading' };
    if (/^(?:CUT TO|FADE (?:IN|OUT|TO)|BLACKOUT|LIGHTS (?:UP|DOWN|OUT))\b/.test(t)) return { kind: 'direction' };
    return { kind: state.speaking ? 'dialogue' : 'action' };
  }

  function parseScript(text, options) {
    const perPage = Math.max(10, (options && options.linesPerPage) || LINES_PER_PAGE);
    const raw = normalizeText(text).split('\n');
    const lines = [];
    const scenes = [];
    // A PDF's own pages (form feeds) are the page numbers; plain text is paginated every
    // `perPage` lines, with Fountain "===" lines as forced breaks.
    const explicit = raw.some(l => l.includes('\f'));
    let page = 1, onPage = 0, scene = -1, blanks = 0;
    const state = { paren: false, speaking: false };
    for (let source of raw) {
      // Form feeds (one per PDF page) and Fountain === lines are page breaks.
      const breaks = (source.match(/\f/g) || []).length;
      if (breaks) { source = source.replace(/\f/g, ''); if (lines.length || page > 1) page += breaks; onPage = 0; }
      if (/^\s*={3,}\s*$/.test(source)) { if (lines.length) { page++; onPage = 0; } continue; }
      if (!source.trim()) {
        blanks++;
        state.speaking = false;
        if (blanks > 1 || !lines.length) continue;   // never more than one blank line in a row
      } else blanks = 0;
      if (!explicit && onPage >= perPage) { page++; onPage = 0; }
      const info = classify(source, state);
      // A speech runs from a name to the next blank line; a (direction) inside it doesn't end it.
      if (info.kind === 'character' || info.kind === 'dialogue') state.speaking = true;
      else if (info.kind !== 'direction') state.speaking = false;
      if (info.kind === 'scene') {
        scene = scenes.length;
        scenes.push({ title: source.trim().replace(/\s+/g, ' ').slice(0, 120), line: lines.length, page });
      }
      const line = { text: source, kind: info.kind, page, scene };
      if (info.speaker) { line.speaker = info.speaker; line.speakerEnd = info.speakerEnd; }
      lines.push(line);
      onPage++;
    }
    while (lines.length && lines[lines.length - 1].kind === 'blank') lines.pop();
    // A title page and cast list come before the first scene heading: nobody speaks there.
    if (scenes.length) {
      for (let i = 0; i < scenes[0].line; i++) {
        if (lines[i].kind !== 'blank') lines[i].kind = 'front';
        delete lines[i].speaker; delete lines[i].speakerEnd;
      }
    }
    const pages = lines.length ? lines[lines.length - 1].page : 0;
    return { lines, pages, scenes };
  }

  // Speaker of a line: the inline name, or the nearest character line above in the same speech.
  function speakerOf(lines, index) {
    const own = lines[index];
    if (!own) return '';
    if (own.speaker) return own.speaker;
    if (own.kind !== 'dialogue' && own.kind !== 'direction') return '';
    for (let i = index - 1; i >= 0 && i >= index - 40; i--) {
      const l = lines[i];
      if (l.kind === 'blank' || l.kind === 'scene' || l.kind === 'action' || l.kind === 'heading') return '';
      if (l.kind === 'character') return l.text.trim().replace(/\s*\([^)]*\)/, '').replace(/:$/, '');
      if (l.speaker) return l.speaker;
    }
    return '';
  }

  // ---------------------------------------------------------------- PDF text

  // pdf.js text items ({ str, x, y, w, h, italic }) for each page → plain text, one form feed
  // per page. What a printed script shows with layout and type is rewritten as the plain-text
  // conventions parseScript reads:
  //   • items on one baseline join into a row; a wide gap keeps a space
  //   • running headers/footers (the title or "Act One" on every page), page numbers, and a
  //     screenplay's (MORE) / CONTINUED: are dropped; scene numbers in the margins are cut
  //   • a speaker's name alone in a left gutter, the speech beside it, gets a line of its own
  //   • lines set wholly in italics (a published play's stage directions) are put in ( ),
  //     as is an italic aside right after a speaker's name; italics mid-speech are emphasis
  //     and stay as they are
  //   • lines the PDF wrapped are joined, so the reader rewraps them to the screen (verse and
  //     lyrics keep their line breaks), and a word hyphenated across two lines is whole again
  const PAGE_NUMBER_RE = /^(?:page\s+)?[-–—([]?\s*(?:\d{1,4}|(?=[ivxlc])c{0,3}(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3}))\s*[-–—)\]]?\.?$/i;
  const CONTINUED_RE = /^\(?(?:MORE|CONTINUED|CONT['’]?D)\)?:?$|^CONTINUED:?\s*\(\d+\)$/i;
  const GUTTER_NAME_RE = /^[A-Z][A-Z0-9 .'’&\-]{0,30}[A-Z0-9.'’:]$/;

  function pdfPagesToText(pages) {
    const pageRows = pages.map(items => {
      const rows = [];
      const sorted = (items || []).filter(it => it && typeof it.str === 'string' && it.str.trim())
        .slice().sort((a, b) => b.y - a.y || a.x - b.x);
      for (const it of sorted) {
        const h = Math.max(4, it.h || 10);
        const row = rows.find(r => Math.abs(r.y - it.y) < h * 0.5);
        if (row) row.items.push(it); else rows.push({ y: it.y, h, items: [it] });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const row of rows) {
        row.items.sort((a, b) => a.x - b.x);
        row.text = joinItems(row.items, row.h);
        row.key = row.text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
      }
      return rows;
    });

    // Italics only mean something when most of the text is upright.
    let all = 0, slanted = 0;
    for (const rows of pageRows) for (const r of rows) for (const it of r.items) {
      const n = it.str.trim().length; all += n; if (it.italic) slanted += n;
    }
    const useItalic = slanted > 0 && slanted < all * 0.6;

    // Running headers and footers: the top or bottom two rows of a page whose words (numbers
    // aside) come back at the edge of many pages and hardly ever in the body.
    const edge = new Map(), body = new Map();
    const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    let top = -Infinity, bottom = Infinity;
    for (const rows of pageRows) for (const r of rows) { top = Math.max(top, r.y); bottom = Math.min(bottom, r.y); }
    const band = (top - bottom) * 0.12;
    pageRows.forEach(rows => rows.forEach((r, i) => {
      r.edge = (i < 2 && r.y >= top - band) || (i >= rows.length - 2 && r.y <= bottom + band);
      bump(r.edge ? edge : body, r.key);
    }));
    const printed = pageRows.filter(r => r.length).length;
    const running = k => printed >= 3 && edge.get(k) >= Math.max(3, printed * 0.4) && (body.get(k) || 0) < edge.get(k) * 0.25;
    const keptRows = pageRows.map(rows => rows.filter(r => !(r.edge && (PAGE_NUMBER_RE.test(r.text.trim()) || running(r.key))) &&
      !CONTINUED_RE.test(r.text.trim())));

    // Each row's text column: split off a gutter name, then note where the text starts and ends.
    for (const rows of keptRows) for (const row of rows) {
      row.name = ''; row.body = row.items;
      const first = row.items[0];
      if (row.items.length > 1 && GUTTER_NAME_RE.test(first.str.trim()) && isUpper(first.str) &&
          first.str.trim().split(/\s+/).length <= 4 && !SCENE_RE.test(first.str.trim())) {
        const gap = row.items[1].x - itemEnd(first, row.h);
        if (gap > row.h * 2) { row.name = first.str.trim().replace(/\.$/, ''); row.body = row.items.slice(1); }
      }
      row.left = row.body[0].x;
      row.right = itemEnd(row.body[row.body.length - 1], row.h);
      row.column = Math.round(row.left / 6);
    }
    // Wrapped prose fills its column to (nearly) the right edge, line after line; verse and
    // lyrics stop short at different places. So per column (rows starting at the same x):
    // the furthest right edge, and whether most rows reach it.
    const columns = new Map();
    for (const rows of keptRows) for (const r of rows) {
      const c = columns.get(r.column) || { right: -Infinity, rows: [] };
      c.right = Math.max(c.right, r.right); c.rows.push(r); columns.set(r.column, c);
    }
    for (const c of columns.values()) {
      for (const r of c.rows) r.full = r.right >= c.right - Math.max(r.h * 3, (c.right - r.left) * 0.15);
      c.prose = c.rows.length >= 4 && c.rows.filter(r => r.full).length >= c.rows.length * 0.4;
      for (const r of c.rows) r.prose = c.prose;
    }

    const out = [];
    for (const kept of keptRows) {
      const text = [], meta = [];
      const push = (line, m) => { text.push(line); meta.push(m || {}); };
      let lastY = null, lastH = 10, block = null;
      const closeBlock = () => { if (block) { text[block.end] += ')'; block = null; } };
      for (const row of kept) {
        // A gap of more than ~1.6 lines is a paragraph break.
        if (lastY !== null && lastY - row.y > lastH * 1.6) { closeBlock(); push(''); }
        lastY = row.y; lastH = row.h;
        const { name, body: items } = row;
        const first = items[0];
        let line = joinItems(items, row.h, useItalic && name ? 'lead' : useItalic && !name && /[.:]$/.test(first.str.trim()) && isUpper(first.str) ? 'after-name' : '');
        // "12  INT. KITCHEN - NIGHT  12": scene numbers printed in both margins.
        line = line.replace(/^\s*(\d{1,4}[A-Z]?)\s+((?:INT|EXT|I\/E)\b.*?)(?:\s+\1)?\s*$/i, '$2');
        const m = { full: row.full, prose: row.prose, column: row.column };
        const wholeItalic = useItalic && items.every(it => it.italic || !it.str.trim());
        if (name) {
          closeBlock(); push(name, { stop: true });
          // The whole speech beside the name is italic: it is a direction, not a line.
          if (wholeItalic && !/^\s*[([]/.test(line)) line = '(' + line.trim() + ')';
        }
        if (wholeItalic && !name) {
          const t = line.trim();
          if (block) { block.end = text.length; push(line, m); continue; }
          if (!/^[([]/.test(t) && !SCENE_RE.test(t) && !isUpper(t)) {
            block = { end: text.length };
            push('(' + line.replace(/^\s+/, ''), m);
            continue;
          }
        } else closeBlock();
        push(line.replace(/\s+$/, ''), m);
      }
      closeBlock();
      reflow(text, meta);
      out.push(text.join('\n'));
    }
    return out.join('\n\f');
  }

  const itemEnd = (it, h) => it.x + (it.w || it.str.length * h * 0.5);

  // A row that can't be the middle of someone's speech: a heading, a name, a new speaker.
  function startsSomething(t) {
    t = t.trim();
    if (!t || SCENE_RE.test(t) || isUpper(t) || /^[([]/.test(t)) return true;
    const inline = INLINE_RE.exec(t);
    return !!(inline && isUpper(inline[1]));
  }

  // Lines the PDF wrapped become one line again, so the reader wraps them to the screen:
  // a row that fills its column runs on into the next one in the same column. In a prose
  // column that's enough; in a column of verse or lyrics only a lowercase start runs on.
  // A word hyphenated at the end of a line ("con-" / "tinue") is joined back up either way.
  function reflow(text, meta) {
    for (let i = 0; i < text.length - 1;) {
      const a = meta[i], b = meta[i + 1], cur = text[i], next = text[i + 1];
      const hyphen = /[A-Za-z][-\u00ad]$/.test(cur) && !/\s-$|--$/.test(cur) && /^[a-z]/.test(next);
      const open = cur.split('(').length > cur.split(')').length;   // inside a ( direction ) still
      const runOn = !a.stop && !b.stop && a.full && a.column === b.column && next.trim() &&
        !(startsSomething(next) && !open) && !(isUpper(cur.trim()) || SCENE_RE.test(cur.trim())) &&
        (a.prose || /^[a-z]/.test(next));
      if (runOn) {
        text[i] = hyphen ? cur.slice(0, -1) + next.trimStart() : cur.replace(/\s+$/, '') + ' ' + next.trimStart();
        meta[i] = Object.assign({}, b, { stop: false });
        text.splice(i + 1, 1); meta.splice(i + 1, 1);
        continue;
      }
      if (hyphen) {   // a short line ending in a hyphen: pull the rest of the word up
        const word = /^([^\s]*)\s*/.exec(next);
        text[i] = cur.slice(0, -1) + word[1];
        text[i + 1] = next.slice(word[0].length);
        if (!text[i + 1]) { text.splice(i + 1, 1); meta.splice(i + 1, 1); continue; }
      }
      i++;
    }
  }

  // Is this OpenType/TrueType file an italic face? pdf.js converts every PDF font to OpenType
  // and writes the PDF's own italic angle and style bits into it, but doesn't report them.
  function fontDataIsItalic(data) {
    try {
      if (!data || data.length < 12) return false;
      const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
      const n = v.getUint16(4);
      let italic = false;
      for (let i = 0; i < n && 28 + 16 * i <= data.length; i++) {
        const r = 12 + 16 * i;
        const tag = String.fromCharCode(data[r], data[r + 1], data[r + 2], data[r + 3]);
        const off = v.getUint32(r + 8);
        if (tag === 'post' && off + 8 <= data.length && v.getInt32(off + 4) !== 0) italic = true;     // italicAngle
        if (tag === 'OS/2' && off + 64 <= data.length && (v.getUint16(off + 62) & 1)) italic = true;  // fsSelection ITALIC
        if (tag === 'head' && off + 46 <= data.length && (v.getUint16(off + 44) & 2)) italic = true;  // macStyle italic
      }
      return italic;
    } catch { return false; }
  }

  // One row's items as text. `italics`: 'lead' brackets an italic run that opens the row,
  // 'after-name' one that follows the first item (a speaker's "MARA." or "MARA:").
  function joinItems(items, h, italics) {
    let s = '', end = null, open = false;
    items.forEach((it, i) => {
      const lead = italics === 'lead' ? i === 0 : italics === 'after-name' ? i === 1 : false;
      if (open && !it.italic) { s = s.replace(/\s+$/, '') + ')'; open = false; }
      if (end !== null && it.x - end > 1.5 && !/\s$/.test(s) && !/^\s/.test(it.str)) s += ' ';
      if (lead && it.italic && !/^\s*[([]/.test(it.str) && items.slice(i).some(o => !o.italic && o.str.trim())) {
        s += '(' + it.str.replace(/^\s+/, ''); open = true;
      } else s += it.str;
      end = it.x + (it.w || it.str.length * h * 0.5);
    });
    return s.replace(/\s+$/, '');
  }

  // ---------------------------------------------------------------- anchors

  function lineText(lines, i) { return lines[i] ? lines[i].text : ''; }

  // The text an anchor covers, lines joined with a space (what a crew member reads aloud).
  function rangeText(lines, start, end) {
    if (!start || !end || !lines[start.line] || !lines[end.line]) return '';
    if (start.line === end.line) return lineText(lines, start.line).slice(start.offset, end.offset);
    const parts = [lineText(lines, start.line).slice(start.offset)];
    for (let i = start.line + 1; i < end.line; i++) parts.push(lineText(lines, i));
    parts.push(lineText(lines, end.line).slice(0, end.offset));
    return parts.map(p => p.trim()).filter(Boolean).join(' ');
  }

  const compare = (a, b) => a.line - b.line || a.offset - b.offset;

  // Clamp a range into the script; returns null when it covers no text.
  function normalizeRange(lines, start, end) {
    if (!start || !end || !lines.length) return null;
    let s = { line: start.line, offset: start.offset }, e = { line: end.line, offset: end.offset };
    if (compare(s, e) > 0) [s, e] = [e, s];
    if (s.line < 0 || e.line >= lines.length) return null;
    s.offset = Math.max(0, Math.min(s.offset, lineText(lines, s.line).length));
    e.offset = Math.max(0, Math.min(e.offset, lineText(lines, e.line).length));
    // Trim whitespace at both ends so a double-clicked word doesn't drag a space along.
    while (compare(s, e) < 0) {
      const t = lineText(lines, s.line);
      if (s.offset >= t.length) { s = { line: s.line + 1, offset: 0 }; continue; }
      if (/\s/.test(t[s.offset])) { s.offset++; continue; }
      break;
    }
    while (compare(s, e) < 0) {
      const t = lineText(lines, e.line);
      if (e.offset <= 0) { e = { line: e.line - 1, offset: lineText(lines, e.line - 1).length }; continue; }
      if (/\s/.test(t[e.offset - 1])) { e.offset--; continue; }
      break;
    }
    if (compare(s, e) >= 0) return null;
    return { start: s, end: e, quote: rangeText(lines, s, e) };
  }

  // Find an annotation's words in a (possibly revised) script. Returns { start, end } or null.
  function resolveAnchor(lines, ann) {
    if (!ann || !ann.start || !ann.end) return null;
    const quote = String(ann.quote || '');
    if (rangeText(lines, ann.start, ann.end) === quote && quote) return { start: ann.start, end: ann.end };
    if (!quote) return null;
    // Search line by line outward from where it used to be. Quotes spanning lines are matched
    // on their first line's words, then extended.
    const firstWords = quote.split(' ').slice(0, 12).join(' ');
    const order = [];
    const from = Math.max(0, Math.min(lines.length - 1, ann.start.line | 0));
    for (let d = 0; d < lines.length; d++) {
      if (from - d >= 0) order.push(from - d);
      if (d && from + d < lines.length) order.push(from + d);
      if (from - d < 0 && from + d >= lines.length) break;
    }
    for (const i of order) {
      const t = lines[i].text;
      let at = t.indexOf(quote);
      if (at >= 0) return { start: { line: i, offset: at }, end: { line: i, offset: at + quote.length } };
      // Multi-line: the quote starts on this line and continues.
      for (let k = Math.min(firstWords.length, t.length); k >= 4; k--) {
        const head = quote.slice(0, k);
        if (!t.trimEnd().endsWith(head)) continue;
        at = t.trimEnd().length - head.length;
        let rest = quote.slice(k).trim(), j = i + 1;
        while (rest && j < lines.length) {
          const u = lines[j].text.trim();
          if (!u) { j++; continue; }
          if (rest.startsWith(u)) { rest = rest.slice(u.length).trim(); if (!rest) { const lead = lines[j].text.indexOf(u); return { start: { line: i, offset: at }, end: { line: j, offset: lead + u.length } }; } j++; continue; }
          if (u.startsWith(rest)) { const lead = lines[j].text.indexOf(u); return { start: { line: i, offset: at }, end: { line: j, offset: lead + rest.length } }; }
          break;
        }
        break;
      }
    }
    return null;
  }

  // Split one line into runs for drawing marks: [{ from, to, ids: [...] }].
  function segmentsForLine(index, length, anns) {
    const cuts = new Set([0, length]);
    const covering = [];
    for (const a of anns) {
      if (!a.start || !a.end || a.start.line > index || a.end.line < index) continue;
      const from = a.start.line === index ? a.start.offset : 0;
      const to = a.end.line === index ? a.end.offset : length;
      if (to <= from) continue;
      covering.push({ a, from, to });
      cuts.add(Math.max(0, Math.min(length, from)));
      cuts.add(Math.max(0, Math.min(length, to)));
    }
    const points = [...cuts].sort((x, y) => x - y);
    const runs = [];
    for (let k = 0; k < points.length - 1; k++) {
      const from = points[k], to = points[k + 1];
      if (to <= from) continue;
      runs.push({ from, to, ids: covering.filter(c => c.from <= from && c.to >= to).map(c => c.a.id) });
    }
    return runs;
  }

  // ---------------------------------------------------------------- cues

  const cueLabel = cue => cue ? (cue.dept + ' ' + (cue.number || '?')).trim() : '';

  function formatNumber(n) {
    return String(Math.round(n * 100) / 100);
  }

  // Next number for a department at a script position. Appending gives the next whole
  // number; inserting between two existing cues gives a point cue (2.5) so every number
  // already written in the prompt book stays right.
  function nextCueNumber(anns, dept, at) {
    const cues = anns.filter(a => a.kind === 'cue' && a.cue && a.cue.dept === dept && Number.isFinite(parseFloat(a.cue.number)) && a.start);
    if (!cues.length) return '1';
    const pos = at || { line: Infinity, offset: 0 };
    let prev = null, next = null;
    for (const a of cues) {
      const n = parseFloat(a.cue.number);
      if (compare(a.start, pos) <= 0) { if (prev === null || n > prev) prev = n; }
      else if (next === null || n < next) next = n;
    }
    if (next === null) {
      const top = Math.max(...cues.map(a => parseFloat(a.cue.number)));
      return formatNumber(Math.floor(top) + 1);
    }
    if (prev === null) prev = 0;
    const whole = Math.floor(prev) + 1;
    if (whole < next) return formatNumber(whole);
    // Between two numbers: the midpoint, as short as it can be written (2 → 2.5, 2.5 → 2.8).
    for (const places of [1, 2]) {
      const f = 10 ** places;
      const mid = Math.round(((prev + next) / 2) * f) / f;
      if (mid > prev && mid < next) return formatNumber(mid);
    }
    return formatNumber((prev + next) / 2);
  }

  // The line a crew member hears a line or so before the GO: the previous non-blank line.
  function standbyLineFor(lines, lineIndex) {
    for (let i = lineIndex - 1; i >= 0; i--) {
      const l = lines[i];
      if (l.kind === 'blank' || l.kind === 'character') continue;
      return i;
    }
    return -1;
  }

  // What the other desks receive: one plain record per sent note or cue.
  function inboxItem(ann, lines, scenes) {
    const line = lines[ann.start.line] || { page: 0, scene: -1 };
    const scene = scenes[line.scene] ? scenes[line.scene].title : '';
    const speaker = speakerOf(lines, ann.start.line);
    const item = {
      id: ann.id,
      kind: ann.kind,
      quote: ann.quote,
      note: ann.note || '',
      page: line.page,
      scene,
      speaker,
      location: ['p. ' + line.page, scene].filter(Boolean).join(' · '),
      desks: (ann.desks || []).slice(),
      sent: ann.sent || '',
      accepted: Object.assign({}, ann.accepted || {})
    };
    if (ann.kind === 'cue' && ann.cue) {
      const dept = department(ann.cue.dept);
      item.dept = ann.cue.dept;
      item.department = dept ? dept.sheet : 'Other';
      item.number = ann.cue.number;
      item.label = cueLabel(ann.cue);
      const sb = typeof ann.cue.standby === 'string' ? ann.cue.standby : (standbyLineFor(lines, ann.start.line) >= 0 ? lines[standbyLineFor(lines, ann.start.line)].text.trim() : '');
      item.standby = sb;
      const short = ann.quote.length > 60 ? ann.quote.slice(0, 57).trimEnd() + '…' : ann.quote;
      item.trigger = ann.cue.trigger || ((speaker ? speaker + ': ' : '') + 'on “' + short + '”');
      item.action = ann.cue.action || '';
    }
    return item;
  }

  // ---------------------------------------------------------------- storage

  const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const int = v => Number.isInteger(v) && v >= 0 && v < 1e7 ? v : null;
  const point = p => p && int(p.line) !== null && int(p.offset) !== null ? { line: p.line, offset: p.offset } : null;
  const ISO = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;

  function cleanAnnotation(a) {
    if (!a || typeof a !== 'object') return null;
    const kind = ['highlight', 'note', 'cue'].includes(a.kind) ? a.kind : null;
    const start = point(a.start), end = point(a.end);
    const id = str(a.id, 64);
    if (!kind || !start || !end || !id || !/^[\w-]+$/.test(id)) return null;
    const out = {
      id, kind, start, end,
      quote: str(a.quote, 4000),
      color: COLORS.includes(a.color) ? a.color : 'yellow',
      note: str(a.note, 4000),
      created: ISO.test(a.created) ? a.created : '',
      desks: Array.isArray(a.desks) ? [...new Set(a.desks.filter(d => Object.hasOwn(DESKS, d)))] : [],
      sent: ISO.test(a.sent) ? a.sent : '',
      accepted: {}
    };
    if (a.lost === true) out.lost = true;
    if (a.accepted && typeof a.accepted === 'object') {
      for (const d of Object.keys(DESKS)) if (ISO.test(a.accepted[d])) out.accepted[d] = a.accepted[d];
    }
    if (kind === 'cue') {
      const c = a.cue || {};
      if (!department(c.dept)) return null;
      out.cue = { dept: c.dept, number: str(c.number, 12).trim() || '1', action: str(c.action, 2000), trigger: str(c.trigger, 400) };
      if (typeof c.standby === 'string') out.cue.standby = c.standby.slice(0, 400);
    }
    return out;
  }

  function cleanRecord(raw) {
    if (!raw || typeof raw !== 'object' || raw.version !== 1 || typeof raw.text !== 'string') return null;
    const seen = new Set();
    const annotations = (Array.isArray(raw.annotations) ? raw.annotations : [])
      .slice(0, MAX_ANNOTATIONS).map(cleanAnnotation)
      .filter(a => a && !seen.has(a.id) && seen.add(a.id));
    return {
      version: 1,
      production: str(raw.production, 120),
      source: str(raw.source, 200),
      text: raw.text.slice(0, MAX_TEXT),
      annotations,
      lastPage: int(raw.lastPage) || 1,
      updated: ISO.test(raw.updated) ? raw.updated : ''
    };
  }

  const storageKey = production => 'classroomos:show-script:v1:' + String(production || '').trim().toLowerCase();

  // Items sent to one desk for a production, in script order (used by every desk's binder).
  function itemsForDesk(record, desk) {
    if (!record) return [];
    const parsed = parseScript(record.text);
    return record.annotations
      .filter(a => a.desks.includes(desk) && (a.kind === 'note' || a.kind === 'cue') && a.start.line < parsed.lines.length)
      .sort((a, b) => compare(a.start, b.start))
      .map(a => inboxItem(a, parsed.lines, parsed.scenes));
  }

  return {
    LINES_PER_PAGE, DESKS, DEPARTMENTS, COLORS, department,
    normalizeText, parseScript, speakerOf, pdfPagesToText, fontDataIsItalic,
    rangeText, normalizeRange, resolveAnchor, segmentsForLine, compare,
    cueLabel, nextCueNumber, standbyLineFor, inboxItem,
    cleanAnnotation, cleanRecord, storageKey, itemsForDesk
  };
}));
