/* bell-games.js — the games in the trainer's bell room, for children who can't read yet (bell-room.js plays them).
 * Pure: make() returns what to play, show and expect. Tests: tests/bell-games.test.mjs
 *
 * Bells are numbered 0 to 7, Do (C4) to high Do (C5). A sound is { midi, at, length, velocity }, in seconds.
 * Game numbers are saved in students' records and used by trainer-curriculum.mjs. Add new games at the end. */
window.BellGames = (() => {
  'use strict';
  const BELLS = [['Do','C',60,'#e53935'],['Re','D',62,'#fb8c00'],['Mi','E',64,'#f2c200'],['Fa','F',65,'#3fb86a'],['Sol','G',67,'#2d94f0'],
    ['La','A',69,'#b07be0'],['Ti','B',71,'#ef5fa7'],['Do′','C',72,'#e53935']].map(([name, letter, midi, color], i) => ({ name, letter, midi, color, d: 28 + i }));
  /* kind: choose = listen and pick a picture · bell = pick a bell · copy = play it back · read = ring what you see
           tap = tap what you see · free = make something up */
  const GAMES = [
    { title:'High or low', icon:'🐦', group:'Listen', kind:'choose', say:'Is the sound high or low?' },
    { title:'Loud or soft', icon:'🦁', group:'Listen', kind:'choose', say:'Is the sound loud or soft?' },
    { title:'Fast or slow', icon:'🐇', group:'Listen', kind:'choose', say:'Is the music fast or slow?' },
    { title:'Same or different', icon:'👯', group:'Listen', kind:'choose', say:'You will hear two tunes. Are they the same or different?' },
    { title:'Up, down or level', icon:'🎢', group:'Listen', kind:'choose', say:'Does the tune go up, go down, or stay level?' },
    { title:'Which bell?', icon:'👂', group:'Listen', kind:'bell', say:'First you hear Do. Then a mystery bell. Which bell is it?' },
    { title:'Copy the bells', icon:'🔔', group:'Tunes', kind:'copy', lit:true, say:'Watch and listen. Then ring the same bells.' },
    { title:'Copy with your ears', icon:'🙈', group:'Tunes', kind:'copy', say:'Now the bells won’t light up. The first one is Do. Listen, then ring the tune.' },
    { title:'What comes next?', icon:'🧩', group:'Tunes', kind:'bell', say:'Look at the pattern. Which bell comes next?' },
    { title:'Hear the picture', icon:'🐝', group:'Rhythms', kind:'choose', say:'Which row of pictures did you hear?' },
    { title:'Tap the pictures', icon:'👏', group:'Rhythms', kind:'tap', say:'Listen, then tap the pictures. Be quiet for shh.' },
    { title:'Color bells', icon:'🌈', group:'Read', kind:'read', stage:0, say:'Ring the bells in order, from left to right.' },
    { title:'Color notes', icon:'🎨', group:'Read', kind:'read', stage:1, say:'Now the colors are notes. Ring them from left to right.' },
    { title:'Fading colors', icon:'🌤️', group:'Read', kind:'read', stage:2, say:'Each color shows only once. After that, look at where the note sits.' },
    { title:'Black notes', icon:'🎼', group:'Read', kind:'read', stage:3, say:'No colors now. Look at the line or space. The first note is named for you.' },
    { title:'My own tune', icon:'✨', group:'Make', kind:'free', say:'Ring any bells you like. Your tune turns into notes.' }
  ];
  // Rhythm pictures. A bee lasts one beat, two ladybugs share a beat, a snail takes two, and shh is a beat of quiet.
  const PICTURES = {
    q: { art:'🐝', word:'bee', beats:1, hits:[0] }, e: { art:'🐞🐞', word:'la-dy', beats:1, hits:[0,.5] },
    h: { art:'🐌', word:'snaaail', beats:2, hits:[0] }, r: { art:'🤫', word:'shh', beats:1, hits:[] }
  };
  const BEAT = .6;

  function make(which, { random = Math.random, level = 0 } = {}) {
    const game = GAMES[which];
    const pick = list => list[Math.floor(random() * list.length)], int = (a, b) => a + Math.floor(random() * (b - a + 1));
    const shuffle = list => { list = [...list]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    const made = { 0: high, 1: loud, 2: fast, 3: same, 4: shape, 5: mystery, 6: copy, 7: copy, 8: pattern, 9: heard, 10: tap, 11: read, 12: read, 13: read, 14: read, 15: () => ({}) }[which]();
    return { game: which, kind: game.kind, say: game.say, ...made };

    function high() {
      const up = pick([true, false]), midi = up ? int(79, 86) : int(45, 52);
      return { sounds: [0, .5, 1].map(at => ({ midi, at, length: .45, velocity: .7 })), correct: up ? 'high' : 'low',
        choices: [{ id:'high', art:'🐦', label:'High' }, { id:'low', art:'🐻', label:'Low' }], why: up ? 'High, like a little bird.' : 'Low, like a big bear.' };
    }
    function loud() {
      const big = pick([true, false]), start = int(0, 3);
      return { sounds: seq([start, start + 1, start], .5, big ? 1 : .16), correct: big ? 'loud' : 'soft',
        choices: [{ id:'loud', art:'🦁', label:'Loud' }, { id:'soft', art:'🐭', label:'Soft' }], why: big ? 'Loud, like a lion.' : 'Soft, like a mouse.' };
    }
    function fast() {
      const quick = pick([true, false]), start = int(0, 3);
      return { sounds: seq([start, start + 1, start + 2, start + 1, start], quick ? .2 : .85), correct: quick ? 'fast' : 'slow',
        choices: [{ id:'fast', art:'🐇', label:'Fast' }, { id:'slow', art:'🐢', label:'Slow' }], why: quick ? 'Fast, like a rabbit.' : 'Slow, like a turtle.' };
    }
    function same() {
      const first = tune(3, 5), second = [...first], alike = pick([true, false]);
      if (!alike) { const i = int(0, 2); second[i] = pick([0,1,2,3,4].filter(b => Math.abs(b - first[i]) >= 2)); }
      return { tunes: [first, second], sounds: [...seq(first, .45), ...seq(second, .45, .7, 2.1)], correct: alike ? 'same' : 'different',
        choices: [{ id:'same', art:'🍎🍎', label:'Same' }, { id:'different', art:'🍎🍌', label:'Different' }],
        why: alike ? 'Both tunes were the same.' : 'One bell changed in the second tune.' };
    }
    function shape() {
      const way = pick(['up','down','level']), n = 4, low = int(0, 4), run = Array.from({ length: n }, (_, i) => way === 'level' ? low : low + i);
      return { tune: way === 'down' ? run.reverse() : run, sounds: seq(run, .45), correct: way,
        choices: ['up','level','down'].map(id => ({ id, dots: id, label: { up:'Up', level:'Level', down:'Down' }[id] })),
        why: { up:'It climbed up, one bell at a time.', down:'It stepped down, one bell at a time.', level:'It stayed on the same bell.' }[way] };
    }
    function mystery() {
      // Three far-apart bells first; their neighbours join once those are easy.
      const bells = level > 1 ? [0,1,2,3,4] : [0,2,4], bell = pick(bells);
      return { bells, correct: bell, sounds: [...seq([0], .5), ...seq([bell], .5, .7, 1.1)], why: 'It was ' + BELLS[bell].name + '.' };
    }
    function copy() {
      const bells = which === 7 ? [0,1,2] : [0,1,2,3,4], length = Math.min(5, 2 + level), notes = tune(length, bells.length, which === 7 ? 0 : undefined);   // by ear, Do is a fixed place to start
      return { bells, tune: notes, sounds: seq(notes, .6), lit: Boolean(game.lit) };
    }
    function pattern() {
      const [a, b, c] = shuffle([0,1,2,3,4]), unit = pick(level > 1 ? [[a,b,c],[a,a,b],[a,b,b]] : [[a,b]]);
      const shown = Array.from({ length: unit.length * 2 + int(0, unit.length - 1) }, (_, i) => unit[i % unit.length]);
      const bell = unit[shown.length % unit.length];
      return { bells: [0,1,2,3,4], unit, shown, correct: bell, sounds: seq([...shown, bell], .4), why: 'The pattern goes round and round: ' + unit.map(x => BELLS[x].name).join(', ') + '.' };
    }
    function rhythm() {
      let row;
      do {
        row = []; let left = 4;
        while (left) { const key = pick(level > 1 ? 'qqeerh' : 'qqeeh'); if (PICTURES[key].beats <= left) { row.push(key); left -= PICTURES[key].beats; } }
      } while (attacks(row).length < 3 || row[0] === 'r' || row.every(k => k === row[0]));
      return row;
    }
    function heard() {
      const right = rhythm(), rows = [right];
      const wanted = level > 1 ? 3 : 2;
      while (rows.length < wanted) { const other = rhythm(); if (rows.every(r => attacks(r).join() !== attacks(other).join())) rows.push(other); }
      return { sounds: beats(right), row: right, correct: right.join(''), choices: shuffle(rows).map(row => ({ id: row.join(''), row, label: words(row) })), why: 'You heard ' + words(right) + '.' };
    }
    function tap() { const row = rhythm(); return { row, sounds: beats(row) }; }
    function read() { const notes = tune(level > 1 ? 6 : 4, 5); return { bells: [0,1,2,3,4], stage: game.stage, tune: notes, sounds: seq(notes, .5) }; }
    // Mostly neighbours, sometimes a skip, never the same bell three times running.
    function tune(length, range, start = int(0, range - 1)) {
      const out = [start];
      while (out.length < length) {
        const next = out.at(-1) + pick([-1,-1,1,1,-2,2,0]);
        if (next >= 0 && next < range && !(next === out.at(-1) && next === out.at(-2))) out.push(next);
      }
      if (out.every(b => b === out[0])) out[out.length - 1] = out[0] ? out[0] - 1 : 1;
      return out;
    }
  }
  const seq = (bells, gap, velocity = .7, from = 0) => bells.map((b, i) => ({ midi: BELLS[b].midi, at: from + i * gap, length: Math.max(.3, gap * .95), velocity, bell: b }));
  // When each sound starts, in beats.
  function attacks(row) {
    let at = 0; const out = [];
    for (const key of row) { for (const h of PICTURES[key].hits) out.push(at + h); at += PICTURES[key].beats; }
    return out;
  }
  const words = row => row.map(k => PICTURES[k].word).join(', ');
  const beats = row => attacks(row).map((at, i, all) => ({ midi: 67, at: at * BEAT, length: Math.min(.9, ((all[i + 1] ?? 4) - at) * BEAT * .95), velocity: .75 }));

  // Judge taps (in seconds) by their pattern, at whatever speed the child chose.
  function judge(row, taps) {
    const goal = attacks(row);
    if (taps.length !== goal.length) return { ok: false, why: taps.length > goal.length ? 'That was too many taps. Tap once for each bee, bug and snail.' : 'Some taps are missing. Two ladybugs need two quick taps.' };
    const beat = (taps.at(-1) - taps[0]) / (goal.at(-1) - goal[0]);
    if (!(beat > .2 && beat < 2)) return { ok: false, why: beat >= 2 ? 'Try it a little faster.' : 'Try it a little slower.' };
    const off = goal.map((g, i) => Math.abs((taps[i] - taps[0]) / beat - (g - goal[0])));
    return Math.max(...off) <= .3 ? { ok: true, why: 'You tapped it just right.' } : { ok: false, why: 'Nearly! Ladybugs are quick. Snails are slow. Listen again.' };
  }
  // What a reading stage shows for each note: its color, its name, both or neither.
  function aids(stage, tune) {
    return tune.map((bell, i) => ({ color: stage < 2 || (stage === 2 && tune.indexOf(bell) === i) ? BELLS[bell].color : null,
      name: stage < 2 || (stage === 3 && !i) ? BELLS[bell].name : null }));
  }
  return { BELLS, GAMES, PICTURES, BEAT, make, attacks, judge, aids, words };
})();
