import test from 'node:test';
import assert from 'node:assert/strict';
import { bankCredit, isSolved, nextPuzzle, puzzleState, solvedCount } from '../assets/js/daily-progress.mjs';

const ALL = ['cross', 'sudoku', 'double', 'chess', 'soko', 'rubik', 'geo', 'artifact'];

test('credit survives a restart, a new puzzle and a later look at the solution', () => {
  const day = { chess: { id: 'a', moves: ['x'], done: true, gaveUp: false } };
  assert.equal(bankCredit(day, ALL), true);
  assert.equal(bankCredit(day, ALL), false);
  day.chess = { id: 'b', moves: [], done: false, gaveUp: false };
  assert.equal(puzzleState(day, 'chess'), 'solved');
  day.chess = { id: 'b', moves: ['x'], done: true, gaveUp: true };
  assert.equal(isSolved(day, 'chess'), true);
});

test('showing the solution earns no credit', () => {
  const day = { cross: { l: ['A'], done: true, gaveUp: true } };
  assert.equal(bankCredit(day, ALL), false);
  assert.equal(day.won, undefined);
  assert.equal(puzzleState(day, 'cross'), 'started');
});

test('any Daily Double grade band counts', () => {
  assert.equal(puzzleState({ 'double:3-5': { answers: { '0,0': {} } } }, 'double'), 'started');
  assert.equal(puzzleState({ double: { answers: {} }, 'double:3-5': { answers: {}, done: true } }, 'double'), 'solved');
});

test('opened but untouched puzzles are new; work in any game is started', () => {
  const untouched = { cross: { l: ['', ''] }, sudoku: { g: [0, 0], notes: {} }, double: { answers: {}, wagers: {} }, chess: { moves: [] }, soko: { moves: '' }, rubik: { moves: [] }, geo: { guess: null }, artifact: { guess: null, year: null, clue: false } };
  const touched = { cross: { l: ['', 'A'] }, sudoku: { g: [0, 0], notes: { 1: 4 } }, double: { answers: {}, wagers: { '0,0': 800 } }, chess: { moves: ['e2e4'] }, soko: { moves: 'l' }, rubik: { moves: ['U'] }, geo: { guess: [0, 0] }, artifact: { guess: null, year: -2560, clue: false } };
  for (const which of ALL) {
    assert.equal(puzzleState(undefined, which), 'new', which);
    assert.equal(puzzleState(untouched, which), 'new', which);
    assert.equal(puzzleState(touched, which), 'started', which);
  }
});

test('next puzzle skips solved ones, wraps round and ends when all are solved', () => {
  const day = { won: { sudoku: true, cross: true } };
  assert.equal(nextPuzzle(day, ALL, 'cross'), 'double');
  assert.equal(nextPuzzle(day, ALL, 'artifact'), 'double');
  assert.equal(solvedCount(day, ALL), 2);
  assert.equal(nextPuzzle({ won: Object.fromEntries(ALL.map((id) => [id, true])) }, ALL, 'geo'), null);
});
