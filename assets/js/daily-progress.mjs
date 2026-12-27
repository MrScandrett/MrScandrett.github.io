// What the daily puzzles remember about a day, apart from the games themselves: which are solved,
// which are under way, and which to play next. Pure, so it can be tested without a page.
//
// A day is { cross, sudoku, double, 'double:<band>', chess, soko, rubik, geo, artifact, won }.
// `won` is the credit: once a puzzle is solved without its solution shown, won[slot] stays true, so
// restarting it, replaying it or looking at the solution afterwards never takes the ✓ or the streak away.

const slotsOf = (day, which) => Object.keys(day || {}).filter((slot) => slot === which || slot.startsWith(`${which}:`));

const finishedFairly = (entry) => Boolean(entry && entry.done && !entry.gaveUp);

export function isSolved(day, which) {
  return Boolean(day?.won?.[which]) || slotsOf(day, which).some((slot) => finishedFairly(day[slot]));
}

// Record credit for every solved puzzle of the day. Returns true when something new was earned.
export function bankCredit(day, puzzles) {
  let added = false;
  for (const which of puzzles) {
    if (day.won?.[which] || !isSolved(day, which)) continue;
    (day.won ||= {})[which] = true;
    added = true;
  }
  return added;
}

const HAS_WORK = {
  cross: (e) => e.l?.some(Boolean),
  sudoku: (e) => e.g?.some(Boolean) || Object.values(e.notes || {}).some(Boolean),
  double: (e) => Object.keys(e.answers || {}).length > 0 || Object.keys(e.wagers || {}).length > 0,
  chess: (e) => e.moves?.length > 0,
  soko: (e) => e.moves?.length > 0,
  rubik: (e) => e.moves?.length > 0,
  geo: (e) => Boolean(e.guess),
  artifact: (e) => Boolean(e.guess || e.year != null || e.clue)
};

// 'solved', 'started' (includes a puzzle whose solution was shown: it is still there to solve) or 'new'.
export function puzzleState(day, which) {
  if (isSolved(day, which)) return 'solved';
  return slotsOf(day, which).some((slot) => HAS_WORK[which](day[slot])) ? 'started' : 'new';
}

export const solvedCount = (day, puzzles) => puzzles.filter((which) => isSolved(day, which)).length;

// The next puzzle in tab order that is not solved yet, going round; null when the day is complete.
export function nextPuzzle(day, puzzles, current) {
  const at = puzzles.indexOf(current);
  for (let i = 1; i < puzzles.length; i++) {
    const which = puzzles[(at + i) % puzzles.length];
    if (!isSolved(day, which)) return which;
  }
  return null;
}
