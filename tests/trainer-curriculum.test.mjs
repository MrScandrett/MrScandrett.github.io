import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { skills as musicMap } from '../assets/js/music-curriculum.mjs';
import { GRADES, GRADE_FOCUS, STRANDS, PLACEMENT_STRANDS, TRACKS, trackSkills, skills, ordered, skillsIn, rungs, evidence, status, isMet, nextSteps,
  profile, createPlacement, roundsKey, roundsNeeded } from '../assets/js/lessons/trainer-curriculum.mjs';

const all = Object.values(skills);
const ancestors = (id, seen = new Set()) => {
  for (const r of skills[id].requires) if (!seen.has(r)) { seen.add(r); ancestors(r, seen); }
  return seen;
};
const right = n => ({ recent: Array(n).fill(1) });
const wrong = n => ({ recent: Array(n).fill(0) });

function loadTrainer(search = '') {
  const { window } = new JSDOM(readFileSync('lessons/music/theory/sheet-music-trainer.html', 'utf8'),
    { url: 'https://localhost/' + search, runScripts: 'outside-only', pretendToBeVisual: true });
  window.Element.prototype.scrollIntoView = () => {};
  window.SVGElement.prototype.getScreenCTM = () => null;
  window.matchMedia = () => ({ matches: false });
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  for (const f of ['music-notation','lessons/sheet-music-trainer','lessons/trainer-worksheets','practice-settings','lessons/sight-gen','lessons/sight-reading','lessons/bell-games','lessons/bell-room','lessons/notation-gen','lessons/notation-practice','lessons/rhythm-gen','lessons/rhythm-practice','lessons/fake-book-pitch','lessons/ear-gen','lessons/ear-room','lessons/saxophone-fingerings','lessons/inst-gen','lessons/inst-room']) {
    window.eval(readFileSync('assets/js/' + f + '.js', 'utf8'));
  }
  return window;
}

test('every grade and competency is covered, and prerequisites come first', () => {
  assert.equal(GRADES.length, GRADE_FOCUS.length);
  for (let g = 0; g < GRADES.length; g++) assert.ok(skillsIn(g).length >= 5, GRADES[g]);
  for (const strand of Object.keys(STRANDS)) assert.ok(all.filter(s => s.strand === strand).length >= 7, strand);
  for (const s of all) {
    assert.ok(s.grade >= 0 && STRANDS[s.strand] && s.title, s.id);
    for (const r of s.requires) assert.ok(skills[r] && skills[r].grade <= s.grade, s.id + ' needs ' + r);
    assert.ok(!ancestors(s.id).has(s.id), 'cycle at ' + s.id);
  }
});

test('self-checks point at real pages and agree with the Music skill map', () => {
  for (const s of all.filter(s => s.practice.kind === 'self')) {
    assert.ok(existsSync(s.practice.page.split('#')[0]), s.practice.page);
    assert.ok(s.practice.task && s.practice.check, s.id);
    assert.equal(Boolean(s.practice.map), Object.hasOwn(musicMap, s.id), s.id + ' would share a rating by accident');
    if (!s.practice.map) continue;
    for (const r of musicMap[s.id].requires) if (skills[r]) assert.ok(ancestors(s.id).has(r), s.id + ' needs ' + r + ' on the skill map');
  }
});

test('a chosen grade is a starting point, and trouble leads back to the skill underneath', () => {
  const start = nextSteps({ grade: 0 });
  assert.ok(start.every(s => s.skill.grade === 0 && !s.skill.requires.length));
  assert.equal(new Set(start.map(s => s.skill.strand)).size, 3);
  assert.ok(nextSteps({ grade: 7 }, 99).every(s => s.skill.grade >= 7));

  const bass = skills['bass-names'], ctx = { grade: bass.grade, stats: { 'skill:bass-names': wrong(4) } };
  assert.equal(status(bass, ctx), 'weak');
  const steps = nextSteps(ctx, 99).map(s => s.skill.id);
  assert.ok(steps.includes('treble-fluent') && !steps.includes('bass-names'));
  ctx.stats['skill:treble-fluent'] = right(8);
  assert.ok(nextSteps(ctx, 99).some(s => s.skill.id === 'bass-names'));

  // Struggling below the start brings that skill back.
  assert.ok(nextSteps({ grade: 8, stats: { 'skill:treble-names': wrong(5) } })[0].skill.grade < 8);
});

test('strands can sit at different grades', () => {
  const ctx = { grade: 5, starts: { rhythm: 9, pitch: 3 } };
  const at = Object.fromEntries(profile(ctx).map(s => [s.id, s.grade]));
  assert.ok(at.rhythm >= 9 && at.pitch === 3);

  // An area nobody measured isn't assumed past a measured one it depends on.
  const early = nextSteps({ grade: 5, starts: { pitch: 2, rhythm: 3, harmony: 3 } }, 99).map(s => s.skill);
  assert.ok(early.some(s => s.id === 'treble-names'));
  for (const s of early) assert.ok(!ancestors(s.id).has('treble-names'), s.id + ' offered before note names');
});

test('the whole path can be finished, one offered step at a time', () => {
  const ctx = { grade: 0, stats: {}, ratings: {} };
  for (let i = 0; i <= all.length; i++) {
    const [step] = nextSteps(ctx);
    if (!step) break;
    const { id, practice: p } = step.skill;
    if (p.kind === 'self') ctx.ratings[id] = 'independent';
    else if (p.kind === 'drill') ctx.stats['skill:' + id] = right(8);
    else ctx.stats[roundsKey(p)] = Array(roundsNeeded(p)).fill([4, 4]);
    assert.ok(isMet(step.skill, ctx), id);
  }
  assert.deepEqual(nextSteps(ctx), []);
  assert.ok(profile(ctx).every(s => s.shown === s.total && s.grade === null));
});

test('free practice credits harmony but never hides an untested clef', () => {
  const ctx = { stats: { 'g912:key-id': right(10), 'g912:note-id': right(10) } };
  assert.ok(evidence(skills['major-keys'], ctx).ready);
  assert.ok(!evidence(skills['bass-names'], ctx).ready);
});

test('placement finds the true level in each strand from any starting guess', () => {
  for (const guess of [0, 5, 13]) {
    for (const strand of PLACEMENT_STRANDS) {
      for (const rung of [...rungs(strand), null]) {
        const truth = rung ? rung.grade : GRADES.length - 1, quiz = createPlacement({ strands: [strand], grade: guess });
        while (!quiz.done) quiz.answer(rung ? quiz.current.skill.grade < truth : true);
        assert.equal(quiz.starts[strand], truth);
        assert.ok(quiz.asked <= 10, strand + ' took ' + quiz.asked);
      }
    }
  }
  const early = createPlacement();
  early.answer(true);
  assert.deepEqual(early.stop(), {});
  assert.ok(early.done && early.current === null);
});

test('each drill skill asks only for what it names', async () => {
  const w = loadTrainer();
  try {
    await new Promise(done => w.document.addEventListener('DOMContentLoaded', done));
    const T = w.SheetMusicTrainer;
    for (const s of all.filter(s => s.practice.kind === 'drill')) {
      const p = s.practice;
      for (let i = 0; i < 60; i++) {
        const ex = T._gen(p.level, p.drill, p.set);
        if (p.set.clefs) assert.ok(p.set.clefs.includes(ex.clef), s.id);
        if (p.set.accProb === 0 && ex.target) assert.equal(ex.target.a, 0, s.id);
        if (ex.input === 'choices') assert.ok(ex.choices.length > 1 && ex.choices.some(c => c.id === ex.correct), s.id);
        if (p.set.scaleSet && ex.input === 'choices') assert.ok(p.set.scaleSet.includes(ex.correct), s.id);
      }
    }
    T._gen(0, 'note-id');
    for (const strand of PLACEMENT_STRANDS) for (const { skills: list } of rungs(strand)) for (const s of list) {
      const p = s.practice;
      for (let i = 0; i < 40; i++) {
        const q = p.kind === 'rhythm' ? w.RhythmPractice.question(p.set) : p.kind === 'notation' ? w.NotationPractice.question(p.set) :
          T.quizQuestion({ id: s.id, drill: p.drill, level: p.level, set: p.set });
        assert.ok(q.prompt && q.svg.startsWith('<svg'), s.id);
        assert.equal(q.choices.filter(c => c.id === q.correct).length, 1, s.id);
        assert.equal(new Set(q.choices.map(c => c.label)).size, q.choices.length, s.id);
        assert.ok(q.choices.length >= 2 && q.choices.length <= 4, s.id);
        assert.doesNotMatch(q.prompt + JSON.stringify(q.choices), /undefined|NaN/);
      }
    }
    assert.equal(T.activeSkill(), null);
  } finally { w.close(); }
});

test('the page opens a linked skill, records it separately and moves on', async () => {
  const w = loadTrainer('?skill=bass-names');
  try {
    const started = new Promise(done => w.document.addEventListener('DOMContentLoaded', () => setTimeout(done)));
    for (const key of ['window','document','localStorage','location','Option']) globalThis[key] = w[key];
    await import('../assets/js/lessons/trainer-path.mjs');
    await started;
    const $ = id => w.document.getElementById(id), T = w.SheetMusicTrainer;
    assert.equal(T.activeSkill(), 'bass-names');
    assert.match($('tpNow').textContent, /Read bass-clef notes/);
    for (let i = 0; i < 8; i++) {
      const step = w.document.querySelector('#stbStage .stb-note');
      assert.ok(step);
      // The hint names the note on its third press; a hint does not change first-try accuracy.
      for (let h = 0; h < 3; h++) $('stbHintBtn').click();
      const letter = $('stbHint').textContent.split('→ ')[1][0];
      w.document.querySelector('.stb-answer[data-letter="' + 'CDEFGAB'.indexOf(letter) + '"]').click();
      $('stbNext').click();
    }
    assert.equal(T.stats()['skill:bass-names'].c, 8);
    assert.equal(T.stats()['g35:note-id']?.t || 0, 0);
    assert.match($('tpNow').textContent, /Skill shown.*Up next/);
    w.document.querySelector('[data-drill="chord-id"]').click();
    assert.equal(T.activeSkill(), null);

    // Self-checks use the skill map's own record.
    $('tpShow').value = '0';
    $('tpShow').onchange();
    const rate = $('tpRate-pulse');
    rate.value = 'independent';
    rate.onchange();
    assert.equal(w.localStorage.getItem('steam.music.skills.v1.pulse'), 'independent');
    assert.match($('tpSkills').querySelector('[data-skill="pulse"]').textContent, /Shown/);

    // Placement writes starting points, and Start over clears them.
    $('tpPlaceOpen').click();
    $('tpPlaceBody').querySelector('button').click();
    for (let i = 0; i < 60 && $('tpPlaceBody').querySelector('.tp-choices'); i++) $('tpPlaceBody').querySelector('.tp-place-foot button').click();
    assert.match($('tpStartNote').textContent, /Pitch literacy/);
    $('tpReset').click();
    $('tpReset').click();
    assert.equal($('tpStartNote').textContent, '');
    assert.equal(T.stats()['skill:bass-names'], undefined);
  } finally { w.close(); }
});

test('rhythm skills point at real sets, and long ones only count long rounds', () => {
  const w = loadTrainer();
  try {
    for (const s of all.filter(s => s.practice.kind === 'rhythm')) {
      const p = s.practice, set = w.RhythmGen.SETS[p.set];
      assert.ok(set, s.id);
      if (set.poly) assert.equal(p.mode, 'tap', s.id);
      w.RhythmPractice.open(p.set, p.mode, p.bars);
      const $ = id => w.document.getElementById('rh' + id);
      assert.equal($('Mode').value, p.mode, s.id);
      if (p.bars) assert.equal(+$('Bars').value, p.bars, s.id);
      assert.equal($('Left').hidden, !set.poly, s.id);
      assert.equal($('Choices').children.length, { tap: 0, ear: 3, fill: 4 }[p.mode], s.id);
      $('Lab').open = false;
    }
  } finally { w.close(); }
  const rounds = Array(3).fill([10, 10]);
  assert.equal(status(skills['four-bars'], { grade: 0, stats: { 'round:tap:1': rounds } }), 'new');
  assert.equal(status(skills['four-bars'], { grade: 0, stats: { 'round:tap:1:4': rounds } }), 'ready');
});

test('notation skills open the right exercise and are credited for what they name', () => {
  const w = loadTrainer(), $ = id => w.document.getElementById('nt' + id);
  try {
    const G = w.NotationGen;
    for (const s of all.filter(s => s.practice.kind === 'notation')) {
      assert.equal(G.SETS[s.practice.set]?.kind, s.practice.mode, s.id);
      w.NotationPractice.open(s.practice.set);
      assert.equal(+$('Set').value, s.practice.set);
      $('Lab').open = false;
    }
    // Read a whole line, with one wrong first try, by pressing the buttons.
    const make = G.make; let piece;
    G.make = (...a) => (piece = make(...a));
    w.NotationPractice.open(4);
    const press = name => [...$('Answers').children].find(b => b.dataset.answer === name).click();
    piece.notes.forEach((n, i) => {
      if (i === 2) { press(G.letter(n.d + 1)); assert.match($('Result').textContent, /^Not [A-G]\. It is/); }
      press(G.letter(n.d));
    });
    assert.match($('Result').textContent, /^7 of 8 right the first time/);
    // Hints cost the first try too, and signs are judged on the first answer.
    w.NotationPractice.open(8);
    [...$('Answers').children].find(b => b.dataset.answer !== piece.correct).click();
    [...$('Answers').children].find(b => b.dataset.answer === piece.correct).click();
    assert.match($('Result').textContent, /^Correct/);
    const stats = JSON.parse(w.localStorage.getItem('stb-stats-v1'));
    assert.deepEqual(stats['round:read:4'], [[7, 8]]);
    assert.deepEqual(stats['round:read:4:30'], [[7, 8]]);
    assert.deepEqual(stats['round:mark:8'], [[0, 1]]);
  } finally { w.close(); }
  assert.equal(roundsKey(skills['grand-pace'].practice), 'round:read:4:30');
  assert.equal(status(skills['grand-pace'], { grade: 0, stats: { 'round:read:4': Array(3).fill([8, 8]) } }), 'new');
});

test('bell games open from the path, and only first tries count', () => {
  const w = loadTrainer(), $ = id => w.document.getElementById('bl' + id);
  try {
    const G = w.BellGames;
    for (const s of all.filter(s => s.practice.kind === 'bells')) {
      assert.ok(G.GAMES[s.practice.set], s.id);
      w.BellRoom.open(s.practice.set);
      assert.equal($('Say').textContent, G.GAMES[s.practice.set].say);
      assert.equal($('Game').hidden, false);
    }
    assert.equal(roundsNeeded(skills['hear-high'].practice), 5);
    // Reading: every bell is on screen. One slip on the second note costs one of the four.
    const make = G.make; let q;
    G.make = (...a) => (q = make(...a));
    w.BellRoom.open(12);
    const ring = b => $('Bells').querySelector('[data-bell="' + b + '"]').click();
    ring(q.tune[0]);
    const wrong = [0,1,2,3,4].find(b => b !== q.tune[1]);
    ring(wrong); ring(wrong);
    q.tune.slice(1).forEach(ring);
    assert.match($('Result').textContent, /^Yes!/);
    assert.equal($('Next').hidden, false);
    // Listening questions wait until something has been heard.
    w.BellRoom.open(0);
    $('Choices').firstElementChild.click();
    assert.match($('Result').textContent, /Listen first/);
    const stats = JSON.parse(w.localStorage.getItem('stb-stats-v1'));
    assert.deepEqual(stats['round:bell:12'], [[3, 4]]);
    assert.equal(stats['round:bell:0'], undefined);
  } finally { w.close(); }
});

test('the ear room opens from the path and scores the first check', () => {
  const w = loadTrainer(), $ = id => w.document.getElementById('er' + id);
  try {
    const G = w.EarGen, make = G.make; let q;
    G.make = (...a) => (q = make(...a));
    for (const s of all.filter(s => s.practice.kind === 'ear')) {
      assert.ok(G.SETS[s.practice.set], s.id);
      w.EarRoom.open(s.practice.set);
      assert.ok($('Prompt').textContent && !$('Privacy').hidden === (q.kind === 'sing'), s.id);
    }
    const put = id => [...$('Answers').children].find(b => b.dataset.answer === String(id)).click();
    const rounds = set => JSON.parse(w.localStorage.getItem('stb-stats-v1') || '{}')['round:hear:' + set];
    // Nothing can be written before listening.
    w.EarRoom.open(1);
    put(q.target[1]);
    assert.match($('Result').textContent, /Listen first/);
    // One wrong note of four, then fixed: the first check is what counts.
    $('Play').click();
    const slip = [0,1,2,3,4].find(s => s !== q.target[2]);
    q.target.slice(1).forEach((s, i) => put(i === 1 ? slip : s));
    assert.equal($('Check').disabled, false);
    $('Check').click();
    assert.match($('Result').textContent, /^3 of 4 are right/);
    assert.equal($('Check').disabled, true);
    put(q.target[2]);
    $('Check').click();
    assert.match($('Result').textContent, /That’s it/);
    assert.deepEqual(rounds(1), [[3, 4]]);
    // A tune with a rhythm is one round in two parts.
    w.EarRoom.open(4);
    $('Play').click();
    [...q.bars.join('')].forEach(put);
    $('Check').click();
    assert.equal(rounds(4), undefined);
    $('Play').click();
    q.target.slice(1).forEach(put);
    $('Check').click();
    assert.deepEqual(rounds(4), [[7 + q.target.length, 7 + q.target.length]]);
  } finally { w.close(); }
});

test('an instrument adds its own steps, and only its own', () => {
  for (const [id, track] of Object.entries(TRACKS)) {
    const steps = trackSkills(id);
    assert.ok(steps.length >= 4, id);
    for (const s of track.also) assert.ok(skills[s] && !skills[s].track, id + ' points at ' + s);
    for (const s of steps) for (const r of ancestors(s.id)) assert.ok(!skills[r].track || skills[r].track === id, s.id + ' needs another instrument: ' + r);
    // The whole path can be finished with this instrument chosen, and it does include every step.
    const ctx = { grade: 0, instrument: id, stats: {}, ratings: {} };
    for (let i = 0; i <= all.length; i++) {
      const [step] = nextSteps(ctx);
      if (!step) break;
      assert.ok(!step.skill.track || step.skill.track === id);
      const p = step.skill.practice;
      if (p.kind === 'self') ctx.ratings[step.skill.id] = 'independent';
      else if (p.kind === 'drill') ctx.stats['skill:' + step.skill.id] = right(8);
      else ctx.stats[roundsKey(p)] = Array(roundsNeeded(p)).fill([4, 4]);
    }
    assert.ok(steps.every(s => isMet(s, ctx)), id);
  }
  assert.ok(nextSteps({ grade: 0 }, 999).every(s => !s.skill.track));
  // A twelfth-grader who picks up a saxophone starts at the beginning of it.
  assert.equal(status(skills['sax-first'], { grade: 13, instrument: 'sax' }), 'new');
  assert.ok(nextSteps({ grade: 13, instrument: 'sax' }, 99).some(s => s.skill.id === 'sax'));
});

test('the instrument room opens from the path and counts first tries', () => {
  const w = loadTrainer(), $ = id => w.document.getElementById('in' + id);
  try {
    const G = w.InstrumentGen, make = G.make; let p;
    G.make = (...a) => (p = make(...a));
    for (const s of all.filter(s => s.practice.kind === 'inst')) {
      assert.equal(G.SETS[s.practice.set]?.inst, s.track, s.id);
      assert.equal(s.practice.need, G.SETS[s.practice.set].surface === 'pick' ? 8 : 3, s.id);
      w.InstrumentRoom.open(s.practice.set);
      assert.equal(+$('Set').value, s.practice.set);
      assert.equal($('Kind').value, s.track);
      assert.ok($('Prompt').textContent && $('Board').querySelector('button'), s.id);
    }
    assert.equal(new Set(all.filter(s => s.practice.kind === 'inst').map(s => s.practice.set)).size, G.SETS.length, 'every exercise is on a pathway');
    const rounds = set => JSON.parse(w.localStorage.getItem('stb-stats-v1'))['round:inst:' + set];
    const fret = ([s, f]) => $('Board').querySelectorAll('.in-neck button')[s * 5 + f].click();
    // Guitar: one wrong fret on the second note, then a hint on the third.
    w.InstrumentRoom.open(4);
    p.columns.forEach((c, i) => {
      const [s, f] = G.places(G.SETS[4], c.sound)[0];
      if (i === 1) { fret([s, f ? 0 : 1]); assert.match($('Result').textContent, /^You played/); }
      if (i === 2) $('Hint').click();
      fret([s, f]);
    });
    assert.match($('Result').textContent, /^6 of 8/);
    assert.deepEqual(rounds(4), [[6, 8]]);
    // Saxophone: keys latch, and any listed fingering counts.
    w.InstrumentRoom.open(14);
    p.columns.forEach(c => {
      const want = G.fingering(c).variants.at(-1).keys;
      for (const b of $('Board').querySelectorAll('[data-key]')) if ((b.getAttribute('aria-pressed') === 'true') !== want.includes(b.dataset.key)) b.click();
      $('Check').click();
    });
    assert.deepEqual(rounds(14), [[8, 8]]);
    // Drums: every note on the stem, in any order.
    w.InstrumentRoom.open(20);
    p.columns.forEach(c => [...c.hits].reverse().forEach(h => $('Board').querySelector('[data-drum="' + h + '"]').click()));
    assert.deepEqual(rounds(20), [[8, 8]]);
    // Choices: only the first press is recorded.
    w.InstrumentRoom.open(16);
    const press = ok => [...$('Board').children].find(b => (b.dataset.answer === p.correct) === ok).click();
    press(false); press(true);
    assert.match($('Result').textContent, /^Correct/);
    assert.deepEqual(rounds(16), [[0, 1]]);
  } finally { w.close(); }
});
