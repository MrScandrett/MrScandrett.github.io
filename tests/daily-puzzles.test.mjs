import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Chess, validateFen } from 'chess.js';
import {
  dayKey, shiftDayKey, rngFor, countSolutions, solveSudoku, makeSudoku, sudokuConflicts,
  makeCrossword, crosswordProblems, entryCells,
  makeDailyDouble, makeDailyChess, STEAM_CATEGORIES, DOUBLE_JEOPARDY_VALUES,
  GRADE_BANDS, DEFAULT_GRADE_BAND
} from '../assets/js/daily-puzzles-core.mjs';

const bank = JSON.parse(readFileSync(new URL('../data/crossword-bank.json', import.meta.url), 'utf8')).words;
const doubleBank = JSON.parse(readFileSync(new URL('../data/daily-double-bank.json', import.meta.url), 'utf8'));
const chessBank = JSON.parse(readFileSync(new URL('../data/daily-chess-bank.json', import.meta.url), 'utf8')).puzzles;

// A spread of dates covering every weekday and a month/year boundary.
const DATES = ['2026-01-01', '2026-02-28', '2026-03-02', '2026-10-16', '2026-12-31', '2027-07-04', '2028-02-29'];

test('day keys round-trip and shift across month ends', () => {
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(shiftDayKey('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDayKey('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDayKey('2026-12-31', 1), '2027-01-01');
});

test('seeded rng is deterministic and differs by seed', () => {
  const a = rngFor('x'), b = rngFor('x'), c = rngFor('y');
  const seqA = [a(), a(), a()], seqB = [b(), b(), b()], seqC = [c(), c(), c()];
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
});

test('word bank is clean: A-Z, 4-9 letters, unique, clued', () => {
  const seen = new Set();
  for (const { w, c } of bank) {
    assert.match(w, /^[A-Z]{4,9}$/, w);
    assert.ok(c && c.length > 3, `clue for ${w}`);
    assert.ok(!seen.has(w), `duplicate ${w}`);
    seen.add(w);
  }
  assert.ok(bank.length >= 150, 'bank should be big enough to avoid repeats');
});

test('sudoku solver counts solutions', () => {
  const empty = new Array(81).fill(0);
  assert.equal(countSolutions(empty, 2), 2);
  const sol = solveSudoku(empty);
  assert.equal(sudokuConflicts(sol).size, 0);
  assert.ok(sol.every((d) => d >= 1 && d <= 9));
});

test('daily sudoku: valid solution, unique answer, deterministic, right difficulty', () => {
  for (const key of DATES) {
    const a = makeSudoku(key), b = makeSudoku(key);
    assert.deepEqual(a.puzzle, b.puzzle, key);
    assert.deepEqual(a.solution, b.solution, key);
    assert.equal(sudokuConflicts(a.solution).size, 0, key);
    assert.equal(countSolutions(a.puzzle, 2), 1, `${key} must have exactly one solution`);
    a.puzzle.forEach((d, i) => { if (d) assert.equal(d, a.solution[i]); });
    assert.equal(a.puzzle.filter(Boolean).length, a.givens);
    assert.ok(a.givens >= 22 && a.givens <= 44, `${key} givens ${a.givens}`);
  }
  assert.notDeepEqual(makeSudoku('2026-10-16').puzzle, makeSudoku('2026-10-17').puzzle);
});

test('sudoku conflicts finds repeats in row, column and box', () => {
  const g = new Array(81).fill(0);
  g[0] = 5; g[8] = 5;   // same row
  g[40] = 7; g[76] = 7; // same column (col 4)
  g[60] = 3; g[70] = 3; // same box (bottom-right)
  assert.deepEqual([...sudokuConflicts(g)].sort((x, y) => x - y), [0, 8, 40, 60, 70, 76]);
});

test('daily crossword: valid, connected, bounded, deterministic', () => {
  for (const key of DATES) {
    const cw = makeCrossword(key, bank);
    assert.deepEqual(crosswordProblems(cw), [], key);
    assert.ok(cw.entries.length >= 9, `${key} has ${cw.entries.length} entries`);
    assert.ok(cw.width <= 11 && cw.height <= 11, `${key} ${cw.width}x${cw.height}`);
    assert.deepEqual(cw.grid, makeCrossword(key, bank).grid, `${key} deterministic`);
    // Entry cells spell the answer, and numbering is sequential in reading order.
    for (const e of cw.entries) {
      const spelled = entryCells(e).map(([r, c]) => cw.grid[r][c]).join('');
      assert.equal(spelled, e.answer, `${key} ${e.num} ${e.dir}`);
    }
    const nums = [...new Set(cw.entries.map((e) => e.num))];
    assert.deepEqual(nums, nums.slice().sort((x, y) => x - y));
    assert.equal(new Set(cw.entries.map((e) => e.answer)).size, cw.entries.length, 'no repeated answers');
    // Connected: flood fill from the first letter reaches every letter.
    const cells = [];
    cw.grid.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') cells.push(`${r},${c}`); }));
    const seen = new Set([cells[0]]), stack = [cells[0]];
    while (stack.length) {
      const [r, c] = stack.pop().split(',').map(Number);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${r + dr},${c + dc}`;
        if (cells.includes(k) && !seen.has(k)) { seen.add(k); stack.push(k); }
      }
    }
    assert.equal(seen.size, cells.length, `${key} connected`);
  }
});

test('different days give different crosswords', () => {
  const a = makeCrossword('2026-10-16', bank).grid.join('|');
  const b = makeCrossword('2026-10-17', bank).grid.join('|');
  assert.notEqual(a, b);
});

test('crossword answers rest for three days before reuse', () => {
  let key = '2026-10-16';
  const recent = [];
  for (let day = 0; day < 12; day++) {
    const answers = new Set(makeCrossword(key, bank).entries.map((e) => e.answer));
    for (const earlier of recent) {
      assert.deepEqual([...answers].filter((answer) => earlier.has(answer)), [], `${key} repeats a recent answer`);
    }
    recent.push(answers);
    if (recent.length > 3) recent.shift();
    key = shiftDayKey(key, 1);
  }
});

test('generation is fast enough to run on page load', () => {
  const t0 = performance.now();
  makeSudoku('2026-10-17');
  makeCrossword('2026-10-17', bank);
  makeDailyDouble('2026-10-17', doubleBank);
  assert.ok(performance.now() - t0 < 1500, `took ${(performance.now() - t0).toFixed(0)}ms`);
});

test('daily double bank hygiene: valid STEAM questions, existing lessons, 4 choices', () => {
  const seen = new Set();
  assert.ok(Array.isArray(doubleBank.questions), 'bank questions must be an array');
  assert.equal(doubleBank.questions.length, 100 * GRADE_BANDS.length, 'bank should have 100 questions per grade band');
  assert.deepEqual(doubleBank.bands.map((b) => b.id), GRADE_BANDS.map((b) => b.id), 'bank lists the same grade bands as the generator');

  for (const q of doubleBank.questions) {
    assert.ok(q.id && !seen.has(q.id), `duplicate or missing id: ${q.id}`);
    seen.add(q.id);
    assert.ok(GRADE_BANDS.some((b) => b.id === q.band), `valid grade band: ${q.id} ${q.band}`);
    assert.ok(STEAM_CATEGORIES.includes(q.category), `valid category: ${q.category}`);
    assert.ok(q.difficulty >= 1 && q.difficulty <= 5, `difficulty 1-5: ${q.difficulty}`);
    assert.equal(q.value, DOUBLE_JEOPARDY_VALUES[q.difficulty - 1], 'value matches difficulty');
    assert.ok(q.clue && q.clue.length > 10, `clue text present: ${q.id}`);
    assert.ok(q.answer && q.answer.length > 0, `answer text present: ${q.id}`);
    assert.equal(q.choices.length, 4, `4 choices required for Millionaire format: ${q.id}`);
    assert.ok(q.choices.includes(q.answer), `choices must include correct answer: ${q.id}`);
    assert.equal(new Set(q.choices).size, 4, `choices must be distinct: ${q.id}`);
    assert.ok(q.lesson && existsSync(q.lesson), `lesson file must exist on disk: ${q.lesson}`);
    assert.ok(q.lessonTitle && q.lessonTitle.length > 2, `lesson title required: ${q.id}`);
    assert.ok(q.explanation && q.explanation.length > 10, `explanation required: ${q.id}`);
  }
});

test('daily double: every grade band fills each board position with 4 questions', () => {
  for (const band of GRADE_BANDS) {
    for (const category of STEAM_CATEGORIES) {
      for (let difficulty = 1; difficulty <= 5; difficulty++) {
        const n = doubleBank.questions.filter((q) => q.band === band.id && q.category === category && q.difficulty === difficulty).length;
        assert.equal(n, 4, `${band.id} ${category} $${DOUBLE_JEOPARDY_VALUES[difficulty - 1]} has ${n} questions`);
      }
    }
  }
});

test('daily double: boards only use their own grade band; $2000 below 9-12 is a big idea', () => {
  const byId = new Map(doubleBank.questions.map((q) => [q.id, q]));
  for (const band of GRADE_BANDS) {
    for (const key of DATES) {
      const board = makeDailyDouble(key, doubleBank, { band: band.id });
      assert.equal(board.band, band.id);
      for (const tile of board.grid.flat()) {
        assert.equal(byId.get(tile.id).band, band.id, `${band.id} board used ${tile.id}`);
        assert.equal(tile.bigIdea, band.id !== DEFAULT_GRADE_BAND && tile.difficulty === 5, `${tile.id} bigIdea flag`);
      }
    }
  }
  // Unknown bands fall back to the default rather than throwing; the default board is unchanged.
  assert.deepEqual(makeDailyDouble('2026-10-17', doubleBank, { band: 'nope' }), makeDailyDouble('2026-10-17', doubleBank));
});

test('daily double: 5x5 STEAM board, deterministic, 2 triple doubles to power of pi', () => {
  for (const key of DATES) for (const { id: band } of GRADE_BANDS) {
    const a = makeDailyDouble(key, doubleBank, { band });
    const b = makeDailyDouble(key, doubleBank, { band });
    assert.deepEqual(a, b, `${key} must be deterministic`);

    assert.equal(a.categories.length, 5);
    assert.deepEqual(a.categories, STEAM_CATEGORIES);
    assert.deepEqual(a.values, DOUBLE_JEOPARDY_VALUES);
    assert.equal(a.grid.length, 5, '5 columns');

    let tdCount = 0;
    for (let c = 0; c < 5; c++) {
      assert.equal(a.grid[c].length, 5, `column ${c} must have 5 rows`);
      for (let r = 0; r < 5; r++) {
        const tile = a.grid[c][r];
        assert.equal(tile.col, c);
        assert.equal(tile.row, r);
        assert.equal(tile.category, STEAM_CATEGORIES[c]);
        assert.equal(tile.value, DOUBLE_JEOPARDY_VALUES[r]);
        assert.equal(tile.choices.length, 4);
        assert.ok(tile.choices.includes(tile.answer));
        assert.equal(tile.choices[tile.correctIndex], tile.answer);
        if (tile.isTripleDouble) tdCount++;
      }
    }
    assert.equal(tdCount, 2, `${key} must have exactly 2 TRIPLE DOUBLE to the power of pi tiles`);
    assert.equal(a.tripleDoubles.length, 2);
  }
});

test('different days give different daily double boards', () => {
  const a = makeDailyDouble('2026-10-16', doubleBank);
  const b = makeDailyDouble('2026-10-17', doubleBank);
  const aIds = a.grid.flat().map((t) => t.id).join(',');
  const bIds = b.grid.flat().map((t) => t.id).join(',');
  assert.notEqual(aIds, bIds);
});

test('daily double does not repeat a tile question on nearby days', () => {
  for (const { id: band } of GRADE_BANDS) {
    let key = '2026-10-16';
    const recent = [];
    for (let day = 0; day < 12; day++) {
      const ids = makeDailyDouble(key, doubleBank, { band }).grid.flat().map((tile) => tile.id);
      for (const earlier of recent) {
        ids.forEach((id, position) => assert.notEqual(id, earlier[position], `${band} ${key} repeats tile ${position}`));
      }
      recent.push(ids);
      if (recent.length > 3) recent.shift();
      key = shiftDayKey(key, 1);
    }
  }
});

test('chess bank contains short legal puzzles with one forced first move', () => {
  assert.ok(chessBank.length >= 12);
  const ids = new Set();
  for (const puzzle of chessBank) {
    assert.ok(!ids.has(puzzle.id), puzzle.id);
    ids.add(puzzle.id);
    assert.ok(validateFen(puzzle.fen).ok, puzzle.id);
    assert.ok(puzzle.mate === 1 || puzzle.mate === 2, puzzle.id);
    const game = new Chess(puzzle.fen);
    assert.equal(game.turn(), 'w', puzzle.id);
    assert.equal(game.isCheck(), false, puzzle.id);
    assert.equal(game.isAttacked(game.findPiece({ type: 'k', color: 'b' })[0], 'w'), false, puzzle.id);
    const mates = [];
    const forced = [];
    for (const move of game.moves({ verbose: true })) {
      game.move(move);
      if (game.isCheckmate()) mates.push(move.lan);
      else if (puzzle.mate === 2) {
        const replies = game.moves({ verbose: true });
        if (replies.length && replies.every((reply) => {
          game.move(reply);
          const hasMate = game.moves({ verbose: true }).some((finish) => {
            game.move(finish);
            const mate = game.isCheckmate();
            game.undo();
            return mate;
          });
          game.undo();
          return hasMate;
        })) forced.push(move.lan);
      }
      game.undo();
    }
    assert.deepEqual(mates, puzzle.mate === 1 ? [puzzle.first] : [], puzzle.id);
    if (puzzle.mate === 2) {
      assert.deepEqual(forced, [puzzle.first], puzzle.id);
      game.move(puzzle.first);
      assert.deepEqual(Object.keys(puzzle.lines).sort(), game.moves({ verbose: true }).map((move) => move.lan).sort(), puzzle.id);
      for (const [reply, finishes] of Object.entries(puzzle.lines)) {
        game.move(reply);
        for (const finish of finishes) {
          game.move(finish);
          assert.ok(game.isCheckmate(), `${puzzle.id}: ${reply} ${finish}`);
          game.undo();
        }
        game.undo();
      }
    }
  }
});

test('daily chess is deterministic and rotates through the bank', () => {
  let key = '2026-10-16';
  const seen = new Set();
  for (let day = 0; day < chessBank.length; day++) {
    const puzzle = makeDailyChess(key, chessBank);
    assert.deepEqual(puzzle, makeDailyChess(key, chessBank));
    assert.ok(!seen.has(puzzle.id), `${key} repeats before the bank is exhausted`);
    seen.add(puzzle.id);
    key = shiftDayKey(key, 1);
  }
});


// ── Daily Sokoban ──────────────────────────────────────────────────────────
import * as Soko from '../assets/js/daily-sokoban-core.mjs';

const SOKO_DATES = [...DATES, ...Array.from({ length: 14 }, (_, i) => shiftDayKey('2026-11-01', i))];

test('daily sokoban is deterministic, differs by day, and starts unsolved', () => {
  const ids = new Set();
  for (const key of SOKO_DATES) {
    const a = Soko.makeSokoban(key), b = Soko.makeSokoban(key);
    assert.deepEqual(a.rows, b.rows, key);
    assert.equal(a.solution, b.solution, key);
    ids.add(a.id);
    assert.equal(a.boxes.length, a.board.goals.length, `${key}: one goal per crate`);
    assert.ok(a.boxes.every((c) => !a.board.goal[c]), `${key}: no crate starts on a goal`);
    assert.ok(a.board.grid[a.player] === Soko.FLOOR && !a.boxes.includes(a.player), `${key}: worker on free floor`);
  }
  assert.equal(ids.size, SOKO_DATES.length, 'every day gets its own warehouse');
});

test('daily sokoban solution solves the level in exactly par pushes, and par is optimal', () => {
  for (const key of SOKO_DATES) {
    const p = Soko.makeSokoban(key);
    const end = Soko.replay(p.board, p.boxes, p.player, p.solution);
    assert.ok(end, `${key}: the stored solution replays legally`);
    assert.ok(Soko.isSolved(p.board, end.boxes), `${key}: and solves it`);
    assert.equal(end.pushes, p.par, key);
    assert.equal(p.parMoves, p.solution.length, key);
    // An independent forward search must not find a shorter push count.
    const fwd = Soko.solve(p.board, p.boxes, p.player, { cap: 200000 });
    assert.ok(fwd != null, `${key}: the forward solver finds a solution`);
    assert.equal(Soko.replay(p.board, p.boxes, p.player, fwd).pushes, p.par, `${key}: par is the fewest pushes`);
  }
});

test('daily sokoban difficulty follows the week (gentle Monday, hard Saturday)', () => {
  // 2026-11-02 is a Monday; 2026-11-07 a Saturday.
  for (let w = 0; w < 4; w++) {
    const mon = Soko.makeSokoban(shiftDayKey('2026-11-02', 7 * w));
    const sat = Soko.makeSokoban(shiftDayKey('2026-11-07', 7 * w));
    assert.equal(mon.level, 'Easy');
    assert.equal(sat.level, 'Hard');
    assert.ok(mon.boxes.length < sat.boxes.length);
    assert.ok(mon.par >= 8 && sat.par >= 20, `par ${mon.par} / ${sat.par}`);
  }
});

test('sokoban rules: one crate at a time, no pulling, walls stop you, stuck positions have no solution', () => {
  const { board, boxes, player } = Soko.fromRows([
    '#######',
    '#@$$-.#',
    '#----.#',
    '#######'
  ]);
  assert.equal(Soko.step(board, boxes, player, 'r'), null, 'two crates in a row cannot be pushed');
  assert.equal(Soko.step(board, boxes, player, 'u'), null, 'walls block');
  const down = Soko.step(board, boxes, player, 'd');
  assert.equal(down.pushed, -1);
  assert.deepEqual(down.boxes, boxes);
  assert.equal(Soko.replay(board, boxes, player, 'R'), null, 'a push that cannot happen is illegal');
  assert.equal(Soko.replay(board, boxes, player, 'dR'), null, 'a walk recorded as a push is illegal');
  assert.deepEqual(Soko.toRows(board, boxes, player), ['#######', '#@$$-.#', '#----.#', '#######']);

  const stuck = Soko.fromRows(['#####', '#$-.#', '#-@-#', '#####']);
  assert.equal(Soko.solve(stuck.board, stuck.boxes, stuck.player), null, 'a cornered crate is a dead end');
  const easy = Soko.fromRows(['######', '#@$-.#', '######']);
  assert.equal(Soko.solve(easy.board, easy.boxes, easy.player), 'RR');
  assert.equal(Soko.walkPath(easy.board, easy.boxes, easy.player, 4), null, 'crates block walking');
});
