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

  // pdf.js text items ({ str, x, y, h }) for each page → plain text, one form feed per page.
  // Items on the same baseline (within half a line) join; a wide gap between them keeps a space.
  function pdfPagesToText(pages) {
    const out = [];
    for (const items of pages) {
      const rows = [];
      const sorted = items.filter(it => it && typeof it.str === 'string' && it.str.trim())
        .slice().sort((a, b) => b.y - a.y || a.x - b.x);
      for (const it of sorted) {
        const h = Math.max(4, it.h || 10);
        const row = rows.find(r => Math.abs(r.y - it.y) < h * 0.5);
        if (row) row.items.push(it); else rows.push({ y: it.y, h, items: [it] });
      }
      rows.sort((a, b) => b.y - a.y);
      const text = [];
      let lastY = null, lastH = 10;
      for (const row of rows) {
        row.items.sort((a, b) => a.x - b.x);
        let s = '', end = null;
        for (const it of row.items) {
          if (end !== null && it.x - end > 1.5 && !/\s$/.test(s) && !/^\s/.test(it.str)) s += ' ';
          s += it.str;
          end = it.x + (it.w || it.str.length * row.h * 0.5);
        }
        // A gap of more than ~1.6 lines is a paragraph break.
        if (lastY !== null && lastY - row.y > lastH * 1.6) text.push('');
        text.push(s.replace(/\s+$/, ''));
        lastY = row.y; lastH = row.h;
      }
      out.push(text.join('\n'));
    }
    return out.join('\n\f');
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
    normalizeText, parseScript, speakerOf, pdfPagesToText,
    rangeText, normalizeRange, resolveAnchor, segmentsForLine, compare,
    cueLabel, nextCueNumber, standbyLineFor, inboxItem,
    cleanAnnotation, cleanRecord, storageKey, itemsForDesk
  };
}));
