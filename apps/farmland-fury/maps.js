// Farmland Fury: Round-Up — the three farm days, drawn as text.
// Pure data + helpers (no DOM, no Three.js) so tests can check every map.
//
// One character = one 4 m square of farm:
//   .  grass            ,  dirt path        f  flowers
//   #  wooden fence (low: you can see and toss over it)
//   h  hedge (tall)     B  barn wall        T  tree        H  hay bales     ~  pond
//   G  red gate  (opens once you carry the red key K)
//   Q  blue gate (opens once you carry the blue key J)
//   P  you start here   E  dinner bell (ring it once every animal is asleep)
//   c chicken  s sheep  g goat  p pig  w cow  X Thunderhoof the bull
//   2 carrot bunch  3 apple basket  4 melon crate  L lunch box (+energy)  R blue ribbon (secret)

export const DAYS = [
  {
    name: 'Day 1 · Morning Chores',
    intro: 'The storm knocked the fences loose. Toss corn to the chickens, then find the red key to reach the sheep pen.',
    sky: 0x9fd4ff,
    fog: 0xcfe8ff,
    map: [
      '############################',
      '#P.....,,,,......T.........#',
      '#......,..c...........c....#',
      '#..T...,.......HH..........#',
      '#......,......f........3...#',
      '#..c...,,,,,,,,,,,,,,,.....#',
      '#....................,..T..#',
      '#hhhhhhh.....c.......,.....#',
      '#.....h..............,.....#',
      '#.2...h...T......#####G#####',
      '#..R..h..........#.........#',
      '#..L..h...f......#..s...s..#',
      '#.....h...c......#.........#',
      '#hhhGhh..........#....w....#',
      '#................#..s......#',
      '#..K...,,,,,,,,,,G.......3.#',
      '#......,.........#..s......#',
      '#..T...,.....f...#.......E.#',
      '############################'
    ]
  },
  {
    name: 'Day 2 · Goat Hill',
    intro: 'Goats paw the ground before they charge. Feed one mid-charge and it stops to munch. Carrots fly straight and fast.',
    sky: 0xa9dcff,
    fog: 0xd8f0ff,
    map: [
      '############################',
      '#P..,......hhhhhhhhh.......#',
      '#...,..g...h...p...h...g...#',
      '#...,......h.......h.......#',
      '#...,..2...h..R....G...T...#',
      '#...,......hhhhhhhhh.......#',
      '#...,,,,,,,,,,,,,,,,,,,,...#',
      '#..~~~~.........,......,...#',
      '#..~~~~~..c..T..,..H...,.3.#',
      '#...~~~.........,..H...,...#',
      '#.g.......p.....,......,...#',
      '#hhhhhhhGhhhhhhh,hhhhhhQhhh#',
      '#.......h.......,..h.......#',
      '#..p....h...L...,..h..w..s.#',
      '#.......h.......,..h.......#',
      '#..J....h..g....,..h...p...#',
      '#.......G.......,..Q.......#',
      '#...2...h...K...,..h.....E.#',
      '############################'
    ]
  },
  {
    name: 'Day 3 · Thunderhoof',
    intro: 'Thunderhoof the bull is the grumpiest of all. Melons splash everyone nearby. Fill him up and the whole farm can rest.',
    sky: 0xffc89a,
    fog: 0xf4d6be,
    map: [
      '############################',
      '#P.,,,,,,,,,,,,,,,,,,,,,,..#',
      '#..,...T......c.......T.,..#',
      '#..,..BBBB.........BBB..,..#',
      '#..,..BBBB...s.....BBB..,.4#',
      '#..,..BBBB.........BBB..,..#',
      '#..,....g...p......K....,..#',
      '#..,,,,,,,,,,,,,,,,,,,,,,..#',
      '#...H.........w.......H....#',
      '#.2.H....#######Q#######...#',
      '#...H....#.............#.3.#',
      '#.L......#....p........#...#',
      '#........#......X......#.T.#',
      '#hhhGhhh.#.............#...#',
      '#...J..h.#.....g.......#...#',
      '#.4....h.#.............#.c.#',
      '#..R...h.#######Q#######...#',
      '#.f....h........4.....E..s.#',
      '############################'
    ]
  }
];

export const ANIMAL_CHARS = { c: 'chicken', s: 'sheep', g: 'goat', p: 'pig', w: 'cow', X: 'bull' };
export const PICKUP_CHARS = { '2': 'carrot', '3': 'apple', '4': 'melon', L: 'lunch', K: 'redKey', J: 'blueKey', R: 'ribbon' };
// Tiles you cannot walk through.
export const BLOCKING = new Set(['#', 'h', 'B', 'T', 'H', '~', 'G', 'Q']);
export const KNOWN = new Set([...'.,f#hBTH~GQPE', ...Object.keys(ANIMAL_CHARS), ...Object.keys(PICKUP_CHARS)]);

/** Every problem with a map, as readable strings (empty = good). */
export function mapProblems(map) {
  const problems = [];
  const W = map[0].length;
  map.forEach((row, r) => {
    if (row.length !== W) problems.push(`row ${r} is ${row.length} wide, expected ${W}`);
    [...row].forEach((ch, c) => {
      if (!KNOWN.has(ch)) problems.push(`unknown tile "${ch}" at ${r},${c}`);
      const edge = r === 0 || c === 0 || r === map.length - 1 || c === W - 1;
      if (edge && ch !== '#') problems.push(`border gap "${ch}" at ${r},${c}`);
    });
  });
  const count = (ch) => map.join('').split(ch).length - 1;
  if (count('P') !== 1) problems.push('needs exactly one P');
  if (count('E') !== 1) problems.push('needs exactly one E');
  if (count('G') && !count('K')) problems.push('red gates but no red key');
  if (count('Q') && !count('J')) problems.push('blue gates but no blue key');
  if (problems.length) return problems;

  // Walk from P, picking up keys (keys are kept), until nothing new opens.
  const reach = reachable(map);
  map.forEach((row, r) => [...row].forEach((ch, c) => {
    const needed = ch === 'E' || ch === 'K' || ch === 'J' || ch in ANIMAL_CHARS;
    if (needed && !reach.has(r * W + c)) problems.push(`"${ch}" at ${r},${c} can't be reached`);
  }));
  return problems;
}

/** Tile indexes (r * W + c) the player can stand on, collecting keys as they go. */
export function reachable(map) {
  const W = map[0].length;
  let keys = new Set();
  for (;;) {
    const seen = new Set();
    const start = map.join('').indexOf('P');
    const queue = [start];
    seen.add(start);
    const found = new Set(keys);
    while (queue.length) {
      const i = queue.pop();
      const r = Math.floor(i / W), c = i % W;
      const ch = map[r][c];
      if (ch === 'K') found.add('red');
      if (ch === 'J') found.add('blue');
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= map.length || nc >= W) continue;
        const n = nr * W + nc;
        if (seen.has(n)) continue;
        const t = map[nr][nc];
        // Animals stand on grass; they don't block the walk check.
        const open = !BLOCKING.has(t) || (t === 'G' && keys.has('red')) || (t === 'Q' && keys.has('blue'));
        if (!open) continue;
        seen.add(n);
        queue.push(n);
      }
    }
    if (found.size === keys.size) return seen;
    keys = found;
  }
}
