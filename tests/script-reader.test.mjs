import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../assets/js/lessons/script-reader-core.js');
const SAMPLE = fs.readFileSync(new URL('../data/scripts/the-lighthouse-keeper.txt', import.meta.url), 'utf8');
const lineOf = (parsed, text) => parsed.lines.findIndex(l => l.text.includes(text));

test('the practice script reads like a prompt book', () => {
  const p = C.parseScript(SAMPLE);
  assert.deepEqual(p.scenes.map(s => s.title).filter(t => t !== 'INTERMISSION'), [
    'Act I · Sc 1 · Overture', 'Act I · Sc 2 · The harbour market', 'Act I · Sc 3 · The storm',
    'Act I · Sc 4 · Lamp goes dark', 'Act II · Sc 1 · Morning after', 'Act II · Sc 2 · Finale'
  ], 'scene headings match the Show Binder sample production’s running order');
  const kind = text => p.lines[lineOf(p, text)].kind;
  assert.equal(kind('THE LIGHTHOUSE KEEPER'), 'front', 'title page is front matter, not a speaker');
  assert.equal(kind('MARA, the lighthouse keeper'), 'front');
  assert.equal(p.lines.find(l => l.text === 'MARA').kind, 'character');
  assert.equal(kind('Steady. Hold it steady.'), 'dialogue');
  assert.equal(kind('(A huge crash of thunder.'), 'direction');
  assert.equal(kind('SONG — "BATTEN DOWN"'), 'heading');
  assert.equal(C.speakerOf(p.lines, lineOf(p, 'Steady. Hold it steady.')), 'MARA');
  assert.equal(C.speakerOf(p.lines, lineOf(p, '(A huge crash')), '', 'a stage direction between speeches has no speaker');
  assert.ok(p.pages >= 3, 'the === break and 50-line pages give several pages');
  assert.ok(p.lines.every((l, i) => !i || l.page >= p.lines[i - 1].page), 'pages never go backwards');
  assert.ok(!p.lines.some((l, i) => l.kind === 'blank' && p.lines[i - 1]?.kind === 'blank'), 'no double blank lines');
});

test('inline speakers, multi-line directions and screenplay headings', () => {
  const p = C.parseScript('ACT ONE\n\nHAMLET: To be, or not to be.\n(He draws his sword\nand waits.)\nINT. KITCHEN - NIGHT\nBLACKOUT.\nDR. JONES\nWho goes there?');
  assert.equal(p.lines[0].kind, 'scene');
  assert.equal(p.lines[2].speaker, 'HAMLET');
  assert.equal(p.lines[2].text.slice(0, p.lines[2].speakerEnd), 'HAMLET: ');
  assert.equal(p.lines[3].kind, 'direction');
  assert.equal(p.lines[4].kind, 'direction', 'a direction that wraps stays a direction until its bracket closes');
  assert.equal(p.lines[5].kind, 'scene');
  assert.equal(p.lines[6].kind, 'heading', 'BLACKOUT. is not a character');
  assert.equal(p.lines[7].kind, 'character', 'DR. JONES is');
  assert.equal(C.speakerOf(p.lines, 8), 'DR. JONES');
});

test('a PDF keeps its own page numbers', () => {
  const page = (rows) => rows.map(([str, y, x = 72]) => ({ str, x, y, w: str.length * 6, h: 12 }));
  const text = C.pdfPagesToText([
    page([['ACT I', 700], ['MARA', 660], ['Not on my', 646], ['watch.', 646, 132]]),
    page([]),
    page([['JONAH', 700], ['Gran?', 686]])
  ]);
  assert.match(text, /Not on my watch\./, 'pieces on one baseline join with a space');
  const p = C.parseScript(text, { linesPerPage: 10 });
  assert.equal(p.lines[lineOf(p, 'JONAH')].page, 3, 'a blank PDF page still counts');
  assert.equal(p.lines[lineOf(p, 'MARA')].page, 1);
});

test('ranges trim whitespace and quote across lines', () => {
  const p = C.parseScript('MARA\nKeep the light burning,\nand keep our nerve.');
  const r = C.normalizeRange(p.lines, { line: 1, offset: 9 }, { line: 2, offset: 8 });
  assert.equal(r.quote, 'light burning, and keep');
  const spaced = C.normalizeRange(p.lines, { line: 1, offset: 4 }, { line: 1, offset: 9 });
  assert.equal(spaced.quote, 'the', 'leading and trailing spaces are dropped');
  assert.equal(spaced.start.offset, 5);
  assert.equal(C.normalizeRange(p.lines, { line: 1, offset: 4 }, { line: 1, offset: 5 }), null, 'only a space is no range');
  assert.equal(C.rangeText(p.lines, r.start, r.end), r.quote);
});

test('marks follow their words into a revised script', () => {
  const v1 = C.parseScript('JONAH\nGran, the lamp has gone out!\nMARA\nFind the matches.');
  const ann = { id: 'a', start: { line: 1, offset: 6 }, end: { line: 1, offset: 14 }, quote: 'the lamp' };
  assert.deepEqual(C.resolveAnchor(v1.lines, ann), { start: ann.start, end: ann.end });
  const v2 = C.parseScript('(Thunder.)\n\nJONAH\nGran? Gran, the lamp has gone out!\nMARA\nFind the matches.');
  const moved = C.resolveAnchor(v2.lines, ann);
  assert.equal(C.rangeText(v2.lines, moved.start, moved.end), 'the lamp');
  assert.equal(moved.start.line, 3);
  const cut = C.parseScript('JONAH\nIt is dark.');
  assert.equal(C.resolveAnchor(cut.lines, ann), null, 'words that were cut are lost, not misplaced');
  // A quote across two lines finds both again.
  const two = { id: 'b', start: { line: 1, offset: 20 }, end: { line: 3, offset: 4 }, quote: 'gone out! MARA Find' };
  const v3 = C.parseScript('(Wind.)\nJONAH\nGran, the lamp has gone out!\nMARA\nFind the matches.');
  const m3 = C.resolveAnchor(v3.lines, two);
  assert.ok(m3, 'multi-line quote resolves');
  assert.equal(C.rangeText(v3.lines, m3.start, m3.end), 'gone out! MARA Find');
});

test('segments split a line where marks start and end', () => {
  const anns = [
    { id: 'x', start: { line: 0, offset: 2 }, end: { line: 0, offset: 6 } },
    { id: 'y', start: { line: 0, offset: 4 }, end: { line: 1, offset: 3 } }
  ];
  assert.deepEqual(C.segmentsForLine(0, 10, anns), [
    { from: 0, to: 2, ids: [] }, { from: 2, to: 4, ids: ['x'] }, { from: 4, to: 6, ids: ['x', 'y'] }, { from: 6, to: 10, ids: ['y'] }
  ]);
  assert.deepEqual(C.segmentsForLine(1, 5, anns), [{ from: 0, to: 3, ids: ['y'] }, { from: 3, to: 5, ids: [] }]);
});

test('cue numbers append, and insert as point cues', () => {
  const cue = (dept, number, line) => ({ kind: 'cue', cue: { dept, number }, start: { line, offset: 0 } });
  const anns = [cue('LX', '1', 10), cue('LX', '2', 20), cue('LX', '3', 30), cue('SND', '1', 15)];
  assert.equal(C.nextCueNumber([], 'LX', { line: 5, offset: 0 }), '1');
  assert.equal(C.nextCueNumber(anns, 'LX', { line: 40, offset: 0 }), '4');
  assert.equal(C.nextCueNumber(anns, 'LX', { line: 25, offset: 0 }), '2.5', 'between LX 2 and LX 3');
  assert.equal(C.nextCueNumber(anns.concat(cue('LX', '2.5', 25)), 'LX', { line: 27, offset: 0 }), '2.8');
  assert.equal(C.nextCueNumber(anns, 'LX', { line: 1, offset: 0 }), '0.5', 'before LX 1');
  assert.equal(C.nextCueNumber(anns, 'SND', { line: 16, offset: 0 }), '2');
  assert.equal(C.nextCueNumber(anns, 'FLY'), '1');
  assert.equal(C.cueLabel({ dept: 'SND', number: '2.5' }), 'SND 2.5');
});

test('what a desk receives', () => {
  const p = C.parseScript(SAMPLE);
  const i = lineOf(p, 'Every light in the lamp room goes out');
  const at = p.lines[i].text.indexOf('Every light');
  const ann = C.cleanAnnotation({
    id: 'q1', kind: 'cue', start: { line: i, offset: at }, end: { line: i, offset: at + 11 }, quote: 'Every light',
    desks: ['sheet', 'audio', 'nowhere'], cue: { dept: 'LX', number: '7', action: 'Blackout, 0 s' }, created: '2026-12-01T10:00:00.000Z'
  });
  assert.deepEqual(ann.desks, ['sheet', 'audio'], 'unknown desks are dropped');
  const item = C.inboxItem(ann, p.lines, p.scenes);
  assert.equal(item.label, 'LX 7');
  assert.equal(item.department, 'Lighting', 'matches the Cue Sheets department list');
  assert.equal(item.scene, 'Act I · Sc 4 · Lamp goes dark');
  assert.match(item.location, /^p\. \d+ · Act I · Sc 4/);
  assert.equal(item.standby, 'I am holding it steady!', 'standby is the line before');
  assert.match(item.trigger, /on “Every light”/);
  const record = { version: 1, text: SAMPLE, annotations: [ann, { id: 'h', kind: 'highlight', start: { line: 1, offset: 0 }, end: { line: 1, offset: 2 }, desks: ['sheet'] }] };
  const clean = C.cleanRecord(record);
  assert.equal(C.itemsForDesk(clean, 'sheet').length, 1, 'highlights are never sent');
  assert.equal(C.itemsForDesk(clean, 'map').length, 0);
});

test('stored records are rebuilt field by field', () => {
  assert.equal(C.cleanRecord(null), null);
  assert.equal(C.cleanRecord({ version: 2, text: '' }), null);
  const r = C.cleanRecord({
    version: 1, text: 'MARA\nHi.', source: 7, annotations: [
      { id: 'ok', kind: 'note', start: { line: 1, offset: 0 }, end: { line: 1, offset: 3 }, note: 'x', accepted: { sheet: '2026-12-01T10:00:00.000Z', evil: 'x' } },
      { id: 'ok', kind: 'note', start: { line: 1, offset: 0 }, end: { line: 1, offset: 3 } },
      { id: 'bad id!', kind: 'note', start: { line: 1, offset: 0 }, end: { line: 1, offset: 3 } },
      { id: 'c', kind: 'cue', start: { line: 1, offset: 0 }, end: { line: 1, offset: 3 }, cue: { dept: 'NOPE' } },
      { id: 'd', kind: 'script', start: { line: 1, offset: 0 }, end: { line: 1, offset: 3 } }
    ]
  });
  assert.equal(r.source, '');
  assert.equal(r.annotations.length, 1, 'duplicates, bad ids, unknown departments and kinds are dropped');
  assert.deepEqual(r.annotations[0].accepted, { sheet: '2026-12-01T10:00:00.000Z' });
  assert.equal(C.storageKey(' Spring Musical '), 'classroomos:show-script:v1:spring musical');
});

test('every cue department maps to a Cue Sheets department and real desks', () => {
  const sheet = fs.readFileSync(new URL('../assets/js/lessons/theatre-cue-sheets.js', import.meta.url), 'utf8');
  for (const d of C.DEPARTMENTS) {
    assert.ok(sheet.includes(`'${d.sheet}'`), `${d.key} → ${d.sheet} is a Cue Sheets department`);
    assert.ok(d.desks.every(k => Object.hasOwn(C.DESKS, k)));
  }
  const binder = fs.readFileSync(new URL('../assets/js/lessons/show-binder.js', import.meta.url), 'utf8');
  for (const k of Object.keys(C.DESKS)) assert.match(binder, new RegExp(`\\b${k}: \\[`), `${k} is a Show Binder desk`);
});
