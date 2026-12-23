// Bringing slurs and pedal marks in from a LilyPond source (scripts/score-import/add-marks.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEvents, align, marksFor } from '../scripts/score-import/add-marks.mjs';

const engine = globalThis.ScoreEngine;
// Rows as dump.ly writes them; moments are in whole notes.
const note = (at, step, octave, grace = '0/1') => ['note', 1, '0/1', at, grace, 'Staff1', 'Voice1', step, '0/1', octave].join('\t');
const slur = (at, dir, grace = '0/1') => ['slur', 1, '0/1', at, grace, 'Staff1', 'Voice1', dir, '', ''].join('\t');
const ped = (at, dir) => ['ped', 1, '0/1', at, '0/1', 'Staff1', '', dir, '', ''].join('\t');
function run(notes, rows) {
  const model = engine.prepare({ id: 'marks', title: 'Marks', composer: 'Test', key: 'C', time: '4/4', tempo: 60, instrument: 'piano', staves: [{ notes }] });
  engine.analyse(model);
  // dump.ly writes in time order.
  const at = row => { const [a, b] = row.split('\t')[3].split('/'); return a / b; };
  const [piece] = readEvents(rows.slice().sort((x, y) => at(x) - at(y)).join('\n')), fit = align(model, piece.notes);
  return { fit, ...marksFor(model, piece, fit) };
}
const BAR1 = [note('0/1', 0, 0), note('1/4', 1, 0), note('1/2', 2, 0), note('3/4', 3, 0)];       // C4 D4 E4 F4
const BAR2 = [note('1/1', 4, 0), note('5/4', 5, 0), note('3/2', 6, 0), note('7/4', 0, 1)];       // G4 A4 B4 C5
const SCORE = 'C4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 B4/4 C5/4';

test('slurs and pedal land on the same notes in the library', () => {
  const { fit, slurs, pedal, lost } = run(SCORE, [...BAR1, slur('0/1', -1), slur('3/4', 1), ...BAR2, ped('1/1', -1), ped('2/1', 1)]);
  assert.equal(fit.cover, 1);
  assert.deepEqual(slurs, [['1:0-1:3']]);
  assert.equal(pedal, '2:0-2:4');
  assert.equal(lost, 0);
});

test('a slur from a grace note to its main note never runs on to the next one', () => {
  const grace = at => [slur(at, -1, '-1/16'), slur(at, 1)];
  assert.deepEqual(run(SCORE, [...BAR1, ...BAR2, ...grace('0/1'), ...grace('1/1')]).slurs, [['']]);
  // A real slur starting on that main note is kept.
  assert.deepEqual(run(SCORE, [...BAR1, ...BAR2, ...grace('0/1'), slur('0/1', -1), slur('1/4', 1), ...grace('1/1')]).slurs, [['1:0-1:1']]);
});

test('dynamics between the staves belong to the right hand; hidden ones only end a hairpin', () => {
  const level = (kind, at, ...rest) => [kind, 1, '0/1', at, '0/1', 'Staff9', 'Voice9', ...rest].join('\t');
  const { dynamics } = run(SCORE, [...BAR1, level('dyn', '0/1', 'p', ''), level('cresc', '1/4', -1, '', ''), level('dyn', '3/4', 'f', 'hidden'), ...BAR2, level('dim', '1/1', -1, 'text', ''), level('dim', '3/2', 1, '', '')]);
  assert.deepEqual(dynamics, ['1:0=p 1:1-1:3< 2:0-2:2dim']);
});

test('sections are matched where they are, and an octave apart', () => {
  // The source plays bar 1, an extra bar, then bar 2.
  const first = [0, 1, 2, 0, 1, 2, 0, 1].map((step, i) => note(i + '/8', step, 0));
  const later = [4, 5, 6, 4, 5, 6, 4, 5].map((step, i) => note((16 + i) + '/8', step, 0));
  const { fit, slurs } = run('C4/8 D4/8 E4/8 C4/8 D4/8 E4/8 C4/8 D4/8 | G4/8 A4/8 B4/8 G4/8 A4/8 B4/8 G4/8 A4/8', [...first, ...later, slur('2/1', -1), slur('9/4', 1)]);
  assert.equal(fit.cover, 1);
  assert.deepEqual(fit.runs.map(r => r.shift), [0, -4]);
  assert.deepEqual(slurs, [['2:0-2:1']]);
  const high = run('C3/4 D3/4 E3/4 F3/4', [...BAR1, slur('0/1', -1), slur('1/2', 1)]);
  assert.equal(high.fit.octave, 12);
  assert.deepEqual(high.slurs, [['1:0-1:2']]);
});
