// Niwa (student-projects/Mr. Scandrett/niwa): the garden's rules with no page. Calendar, tree, sand, koto, paper, bowl, prints and the level.
import assert from 'node:assert/strict';
import test from 'node:test';
import Module from '../assets/vendor/manifold/manifold.js';
import { edgeReport, printerFit, signedVolume } from '../assets/js/fab-io.mjs';
import { area } from '../assets/js/lessons/origami/paper.mjs';
import { createCharacter, createWorld } from '../assets/js/rosetta3d/controller.mjs';
import { createGame } from '../assets/js/rosetta3d/game.mjs';
const src = '../student-projects/Mr. Scandrett/niwa/src/';
const [C, B, S, K, F, P, X, G, N, L, W] = await Promise.all(['calendar', 'bonsai', 'sand', 'koto', 'folds', 'pottery', 'cutpaper', 'skeleton', 'prints', 'level', 'words'].map((n) => import(`${src}${n}.mjs`)));
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what || ''} ${a} is not within ${by} of ${b}`);

test('the year has 24 terms in order, and the seasons fall where they should', () => {
  assert.equal(C.TERMS.length, 24); assert.equal(C.TERMS[C.termOf(0)].romaji, 'Risshun'); assert.equal(C.TERMS[C.termOf(36)].romaji, 'Geshi'); assert.equal(C.seasonOf(95).id, 'winter'); assert.equal(C.seasonOf(96).id, 'spring');
  assert.ok(C.warmth(42) > 0.95 && C.warmth(90) < 0.05);
  for (let d = 0; d < 96; d += 0.5) for (const [k, v] of Object.entries(C.signs(d))) assert.ok(v >= 0 && v <= 1, `${k} on day ${d}: ${v}`);
  assert.equal(C.signs(40).blossom, 0); assert.ok(C.signs(16).blossom > 0.9); assert.ok(C.signs(75).turn > 0.9);
});

/* A keeper who answers every need the tree shows. */
function keep(t) {
  for (const n of B.needs(t)) {
    if (n.id === 'water') B.actions.water(t); if (n.id === 'feed') B.actions.feed(t); if (n.id === 'pests') B.actions.mist(t); if (n.id === 'wire') B.actions.unwire(t);
    if (n.id === 'soggy' || n.id === 'scorch') B.actions.move(t, 'eaves'); if (n.id === 'shade') B.actions.move(t, 'sun');
    if (n.id === 'trim') t.shoots.forEach((s, i) => s > 0.5 && B.actions.trim(t, i)); if (n.id === 'repot' && C.termOf(t.day) < 4) B.actions.repot(t);
  }
}
test('every kind of tree thrives for four years when its needs are met', () => {
  for (const species of Object.keys(B.SPECIES)) { const t = B.newTree({ species, seed: 5 }); for (let i = 0; i < 96 * 4 * 2; i++) { B.step(t, 0.5); keep(t); } assert.ok(t.alive && t.health > 0.6, `${species}: ${t.health} ${t.cause}`); }
});
test('a neglected tree dies, and not in the first few days', () => {
  for (const species of Object.keys(B.SPECIES)) { const t = B.newTree({ species, day: 30 }); B.step(t, 3); assert.ok(t.alive && t.health > 0.5); B.step(t, 40); assert.equal(t.alive, false); assert.match(t.cause, /thirst|hunger|pests/); }
});
test('watering a wet tree again and again rots the roots', () => { const t = B.newTree({ day: 80 }); for (let i = 0; i < 60 && t.alive; i++) { B.step(t, 0.5); B.actions.water(t); } assert.equal(t.alive, false); assert.match(t.cause, /root rot/); });
test('one long step and many short ones agree', () => { const a = B.newTree(), b = B.newTree(); B.step(a, 6); for (let i = 0; i < 120; i++) B.step(b, 0.05); near(a.health, b.health, 1e-6); near(a.water, b.water, 1e-6); });
test('time away never kills the tree', () => { const t = B.newTree({ day: 34 }); t.water = 0.05; t.health = 0.4; const { days } = B.catchUp(t, 90 * 864e5); assert.equal(days, 6); assert.ok(t.alive && t.health >= 0.3); });
test('wire: too early springs back, on time holds, too late scars', () => {
  const run = (days) => { const t = B.newTree(); B.actions.wire(t, 'shakan'); for (let i = 0; i < days * 2; i++) { B.step(t, 0.5); t.water = 0.6; t.food = 0.6; t.pests = 0; } B.actions.unwire(t); return t; };
  assert.ok(run(8).bend < 0.6); const good = run(18); assert.equal(good.bend, 1); assert.equal(good.scars, 0); assert.ok(run(32).scars > 0.1);
});
test('a saved tree comes back the same, and a damaged one comes back safe', () => {
  const t = B.newTree({ species: 'maple' }); B.step(t, 20); assert.deepEqual(B.readTree(JSON.parse(JSON.stringify(t))), t);
  const odd = B.readTree({ species: 'oak', water: 'lots', shoots: [1], style: '__proto__', health: 99 }); assert.equal(odd.species, 'pine'); assert.equal(odd.health, 1); assert.equal(odd.shoots.length, B.PADS); assert.equal(B.readTree(null), null);
});

test('the rake leaves one groove for each tooth', () => {
  const s = S.createSand(3, 2); s.stroke([[0.3, 1], [2.7, 1]], S.RAKES.wide); const col = Math.round(1.5 / s.cell), h = (z) => s.heights[Math.round(z / s.cell) * s.cols + col]; let dips = 0;
  for (let z = 0.5; z < 1.5; z += s.cell) if (h(z) < h(z - s.cell) && h(z) <= h(z + s.cell) && h(z) < -0.004) dips++; near(dips, S.RAKES.wide.teeth, 2, 'grooves');
  assert.ok(S.raked(s) > 0.2); s.smooth(); assert.ok(S.raked(s) < 0.01);
});
test('rings fit round the nearest stone and meet each other', () => {
  const stones = [{ x: 1, z: 1, r: 0.3 }, { x: 5, z: 1, r: 0.3 }], a = S.ringAround([1.6, 1], stones, 0.5), b = S.ringAround([2.2, 1], stones, 0.5); assert.equal(a.stone, stones[0]); near(b.r - a.r, 0.5, 1e-9); assert.ok(a.r - 0.25 >= 0.3);
  const go = S.arc(a, 3.1, -3.1); assert.ok(go.length < 5, 'the short way round'); for (const p of go) near(Math.hypot(p[0] - 1, p[1] - 1), a.r, 1e-9);
});
test('strokes survive saving, and bad ones are dropped', () => {
  const s = S.createSand(12, 7), line = Array.from({ length: 200 }, (_, i) => [1 + i * 0.03, 2 + Math.sin(i / 30)]), packed = S.packStroke('fine', line); assert.ok(packed.length < 80); assert.equal(S.readStrokes([packed, ['fine', 1], ['x', 1, 2, 3, 4], ['wide', 1, 2, NaN, 4]], s).length, 1); near(S.unpackStroke(packed).at(-1)[0], line.at(-1)[0], 0.01);
});

test('Sakura: fourteen bars of four beats, on the tuning’s own notes, ending on E', () => {
  assert.equal(K.melody().reduce((n, e) => n + e.beats, 0), 56); assert.equal(K.STRINGS.length, 13);
  const sung = K.SAKURA[0].notes.map(([s]) => K.noteName(K.STRINGS[s - 1].midi)); assert.deepEqual(sung, ['A4', 'A4', 'B4', 'A4', 'A4', 'B4']); assert.equal(K.noteName(K.STRINGS[K.melody().at(-1).string - 1].midi), 'E4');
  assert.deepEqual([...new Set(K.STRINGS.map((s) => s.midi % 12))].sort((a, b) => a - b), [0, 4, 5, 9, 11], 'only E F A B C');
});
test('the performer plays every written note in order, never twice the same way', () => {
  const a = K.perform(K.SAKURA, { seed: 1 }), b = K.perform(K.SAKURA, { seed: 2 }); assert.deepEqual(a.events.filter((e) => e.main).map((e) => e.string), K.melody().map((e) => e.string)); assert.notDeepEqual(a.events, b.events); assert.deepEqual(a, K.perform(K.SAKURA, { seed: 1 }));
  for (let i = 1; i < a.events.length; i++) assert.ok(a.events[i].t >= a.events[i - 1].t); assert.ok(a.seconds > 45 && a.seconds < 100, `${a.seconds}`);
});
test('invented phrases use only steps heard in the song, and come home', () => {
  const model = K.learn(), pairs = new Set(K.SAKURA.flatMap((p) => p.notes.slice(1).map((n, i) => `${p.notes[i][0]}>${n[0]}`)));
  for (let seed = 1; seed < 30; seed++) for (const p of K.invent(model, { seed })) { assert.ok(p.notes.every(([s, b]) => s >= 1 && s <= 13 && b > 0)); p.notes.slice(1, -1).forEach((n, i) => assert.ok(pairs.has(`${p.notes[i][0]}>${n[0]}`) || n[0] === 5, 'a step from the song, or home')); }
  assert.equal(K.invent(model, { seed: 4 }).at(-1).notes.at(-1)[0], 5);
});
test('the string sounds the pitch it should, and dies away', () => {
  for (const midi of [57, 69, 83]) {
    const rate = 44100, x = K.pluck(K.hz(midi), { rate, seconds: 1.5 }), from = 6000, n = 8192, period = rate / K.hz(midi); let best = 0, at = 0;
    for (let lag = Math.floor(period * 0.94); lag <= Math.ceil(period * 1.06); lag++) { let sum = 0; for (let i = 0; i < n; i++) sum += x[from + i] * x[from + i + lag]; if (sum > best) { best = sum; at = lag; } }
    const c = (l) => { let sum = 0; for (let i = 0; i < n; i++) sum += x[from + i] * x[from + i + l]; return sum; }, [a, b, d] = [c(at - 1), c(at), c(at + 1)], lag = at + (a - d) / (2 * (a - 2 * b + d)); near(1200 * Math.log2(rate / lag / K.hz(midi)), 0, 9, `cents at ${midi}`);
    const loud = (i) => Math.hypot(...x.subarray(i, i + 2000)); assert.ok(loud(50000) < loud(1000) * 0.6);
  }
});
test('the performer can learn a player’s pace', () => { const taps = K.melody().reduce((o, e) => { o.push({ time: o.length ? o.at(-1).time + o.at(-1).beats * 0.8 : 0, beats: e.beats }); return o; }, []); assert.equal(K.tempoOf(taps), 75); assert.equal(K.tempoOf(taps.slice(0, 3)), null); });

test('every fold has a crease, moves something and keeps the paper’s area', () => {
  for (const [id, m] of Object.entries(F.MODELS)) m.steps.forEach((f, i) => {
    const p = F.after(id, i), sum = (q) => q.reduce((n, o) => n + area(o.points), 0); assert.ok(F.crease(p, f), `${id} step ${i + 1}`); assert.ok(F.bend(p, f, 90).some((o) => o.moving)); near(sum(F.bend(p, f, 180, true)), 225, 1e-3, `${id} ${i + 1}`);
  });
  const tall = (id) => { const ys = F.after(id, 99).flatMap((p) => p.points.map((v) => F.upright(v)[1])); return Math.max(...ys) - Math.min(...ys); }; near(tall('koppu'), F.R * 0.586, 0.1);
});

test('the bowl breaks into pieces that are all big enough to pick up', () => {
  for (let n = 0; n < 40; n++) { const starts = P.shatter((n + 0.5) / 40), count = new Array(P.PIECES).fill(0); let all = 0; for (let j = 1; j < 30; j++) { const v = j / 30, r = P.profile(v)[0]; for (let i = 0; i < 60; i++) { count[P.pieceAt(P.onBowl(i / 60, v), starts).piece] += r; all += r; } } count.forEach((c, i) => assert.ok(c / all > 0.025, `seed ${n} piece ${i}: ${(c / all).toFixed(3)}`)); assert.ok(P.seams(starts).length > 150); }
});

test('kiri-e windows never touch, so the sheet stays in one piece', () => {
  for (const [id, d] of Object.entries(X.DESIGNS)) { const dots = d.windows.map((w) => X.dotsOf(w.points, 4)); dots.forEach((a, i) => { assert.ok(a.every(([x, y]) => x > 24 && x < X.W - 24 && y > 24 && y < X.H - 24), `${id}: ${d.windows[i].name} is too near the edge`); dots.forEach((b, j) => { if (j <= i) return; let least = 99; for (const p of a) for (const q of b) least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1])); assert.ok(least > 4.5, `${id}: ${d.windows[i].name} and ${d.windows[j].name}, ${least.toFixed(1)}`); assert.ok(!X.inside(d.windows[i].points, ...b[0])); }); }); }
});
test('tracing an outline cuts it, and scribbling elsewhere does not', () => { const w = X.DESIGNS.fuji.windows[0], s = X.startCut(w); assert.equal(X.cutAlong(s, [30, 480], [60, 480]), 0); let done = 0; w.points.forEach((p, i) => { done = X.cutAlong(s, p, w.points[(i + 1) % w.points.length], 5); }); assert.equal(done, 1); });

test('every model is one closed solid that fits the school’s printer', async () => {
  const kernel = await Module(); kernel.setup(); const t = B.newTree(); B.step(t, 10);
  for (const id of Object.keys(N.PRINTS)) { const m = N.build(kernel, id, { tree: { style: id === 'mine' ? 'moyogi' : undefined, shoots: t.shoots } }), e = edgeReport(m.positions); assert.ok(e.watertight, `${id} ${JSON.stringify(e)}`); assert.equal(m.parts, 1, id); assert.ok(signedVolume(m.positions) > 0); assert.ok(printerFit(m.size).fits && Math.max(...m.size) <= 155, id); }
  for (const style of Object.keys(B.STYLES)) { const m = N.build(kernel, 'mine', { tree: { style, shoots: t.shoots } }); assert.equal(m.parts, 1, style); assert.ok(edgeReport(m.positions).watertight, style); }
  assert.throws(() => N.build(kernel, 'lantern', { scale: 5 }));
});

test('the notebook is complete', () => { for (const [id, w] of Object.entries(W.WORDS)) { assert.equal(w.length, 5, id); assert.ok(w.every((s) => s.length > 0)); } });

/* Walks the engine's own character through the garden. */
function walker(stands = []) {
  const level = L.makeLevel({ stands }), world = createWorld(level), player = createCharacter(world), game = createGame(world, player); const STEP = 1 / 60;
  const run = (input) => { world.step(STEP); player.step(STEP, { x: 0, z: 0, run: false, jump: false, crouch: false, ...input }); game.step(STEP); };
  const go = (x, z, limit = 40) => { for (let i = 0; i < limit * 60; i++) { const dx = x - player.pos[0], dz = z - player.pos[2], d = Math.hypot(dx, dz); if (d < 0.25) return true; run({ x: dx / d, z: dz / d, run: d > 2 }); } return false; };
  return { level, world, player, game, go, run };
}
for (const full of [false, true]) test(`you can walk from the gate to every station, and F opens it${full ? ', with a favorite on every stand' : ''}`, async () => {
  const { sites } = await import(`${src}estate.mjs`), w = walker(full ? sites.map((p) => [p.x, p.z]) : []), routes = { sand: [[0, 9], [-1.2, 1.4], [-1.55, 1.4]], bonsai: [[-1.2, -5.2], [-8, -5.6], [-9.4, -6.5]], origami: [[-4.3, -7.5], [-4.3, -10.7]], kintsugi: [[0, -10.4], [0, -10.75]], kirie: [[4.3, -10.4], [4.3, -10.75]], koto: [[4.9, -7.4], [7.2, -7], [11, -7.3], [11, -7.9]], print: [[9.5, -5], [9.5, 8.6], [14.2, 9.4], [14.2, 12.6], [12.7, 13.3], [12.7, 13.7]], computer: [[15.75, 13.3], [15.75, 13.8]], patch: [[14.2, 12.4], [14.2, 9.4], [9, 9.4], [8, 13.6], [8, 14.1]] };
  for (const [id, way] of Object.entries(routes)) { for (const [x, z] of way) assert.ok(w.go(x, z), `${id}: stuck at ${w.player.pos.map((v) => v.toFixed(1))} on the way to ${x}, ${z}`); for (let i = 0; i < 10; i++) w.run({}); assert.ok(w.game.ready && !w.game.ready.person, `${id}: nothing to use at ${w.player.pos.map((v) => v.toFixed(2))}`); const was = w.game.values.get(id); w.game.use(); w.run({}); assert.equal(w.game.values.get(id), was + 1, id); }
  assert.equal(w.game.values.get('bridge'), 1, 'crossed the bridge once');
});
test('the gardener’s conversation has no dead ends', () => { const { talk } = L.makeLevel().people[0], ids = new Set(talk.map((l) => l.id)); for (const l of talk) { assert.ok(l.choices.some((c) => c.to === '')); for (const c of l.choices) assert.ok(c.to === '' || ids.has(c.to), c.to); } });
test('the tree’s skeleton is whole in every style', () => { for (const style of Object.keys(B.STYLES)) { const g = G.grow({ style }); assert.equal(g.pads.length, B.PADS); assert.ok([...g.trunk, ...g.branches.flat()].every((n) => n.r > 0 && n.p.every(Number.isFinite))); } });

test('Otone plays the same string order taught in each recital lesson', () => {
  assert.equal(K.RECITAL.length >= 3, true);
  for (const {score,tempo} of K.RECITAL) {
    const notes = K.melody(score);
    assert.ok(notes.every(n => K.STRINGS[n.string-1] && n.beats > 0));
    for (const ornament of [0,1]) {
      const {events,seconds} = K.perform(score,{tempo,ornament});
      assert.deepEqual(events.filter(e => e.main).map(e => e.string), notes.map(n => n.string));
      assert.ok(seconds - events.at(-1).t >= 2.6);
    }
  }
});

test('Otone only presses reachable bridges from her seated pose', () => {
  let presses = 0;
  for (const {score} of K.RECITAL) for (let seed=1;seed<=12;seed++) {
    for (const e of K.perform(score,{seed}).events) if (e.bend) {
      const bridge = -1.12 + 1.78*K.hz(57)/K.hz(K.STRINGS[e.string-1].midi);
      const reach = Math.hypot(bridge+0.06+0.57,0.20,0.38+(7-e.string)*0.0185);
      assert.ok(reach < 0.636);
      presses++;
    }
  }
  assert.ok(presses > 0);
});

test('Idle compositions replay exactly, with playable pitches and distinct themes', async () => {
  const {compose}=await import(src+'idle.mjs');
  const themes=new Set();
  for(let seed=0;seed<100;seed++) {
    const song=compose(seed);
    assert.deepEqual(song,compose(seed));
    assert.ok(song.events.every(e=>K.STRINGS[e.string-1] && Number.isFinite(e.t)));
    themes.add(song.events.map(e=>e.string).join(','));
  }
  assert.ok(themes.size>90);
});

test('Idle radio schedules once, skips stalled time, and cancels queued sources', async () => {
  const {stream}=await import(src+'idle.mjs');
  const log=[], songs=[];
  const audio={now:0,ready:true,pluck(n,opts){
    const event={at:this.now+opts.when,n,stopped:false}; log.push(event);
    return {stop(){event.stopped=true;}};
  }};
  const radio=stream(audio,s=>songs.push(s));
  radio.begin(1122);
  for(let i=0;i<40;i++) {audio.now=i;radio.pump();}
  assert.deepEqual(log.map(e=>e.n),songs[0].events.map(e=>e.string));
  audio.now=3600; radio.pump();
  assert.equal(songs.length,2);
  assert.ok(log.filter(e=>!e.stopped).every(e=>e.at>=3600));
  radio.stop(); assert.ok(log.every(e=>e.stopped));
});

test('Independent stereo ambience blocks overlap with equal power and no repeated samples',async()=>{
  const {soundscape}=await import(src+'soundscape.mjs');
  const blocks=[],curves=[];
  const param={setTargetAtTime(){},setValueCurveAtTime(data,t,d){curves.push({data,t,d});}};
  const node=()=>({connect(n){return n;},gain:param,frequency:param,Q:param,start(t){blocks.push({t,buffer:this.buffer});}});
  const ctx={currentTime:0,sampleRate:8000,createBiquadFilter:node,createGain:node,createBufferSource:node,
    createBuffer(c,n){const data=Array.from({length:c},()=>new Float32Array(n));return {data,getChannelData:i=>data[i]};}};
  const air=soundscape(ctx,{}); air.pump();
  assert.equal(blocks.length,3);
  assert.notDeepEqual(blocks[0].buffer.data[0],blocks[1].buffer.data[0]);
  assert.notDeepEqual(blocks[0].buffer.data[0],blocks[0].buffer.data[1]);
  assert.equal(curves[1].t,curves[2].t);
  curves[1].data.forEach((v,i)=>assert.ok(Math.abs(v*v+curves[2].data[i]**2-1)<1e-6));
});

const estateRules=await import(src+'estate.mjs'), saves=await import(src+'save.mjs');
test('Legacy gardens receive a nursery without losing the bench tree',()=>{
  const original=saves.fresh(); delete original.estate;
  original.tree.species='cherry'; original.tree.care.trim=7;
  const state=saves.read(JSON.stringify(original));
  assert.equal(state.tree.care.trim,7); assert.equal(state.tree.species,'cherry');
  assert.equal(state.estate.coins,32);
  assert.equal(estateRules.trade(state,'plant','maple','earth'),true);
  assert.equal(estateRules.trade(state,'bench',0),true);
  assert.equal(state.tree.species,'maple');
  assert.equal(state.estate.rows[0].tree.care.trim,7);
});
const later=(state,days)=>{for(let left=days;left>0;left-=2){state.tree.day+=Math.min(2,left);estateRules.tend(state);}};   // as the game does: little and often
test('Seeds and pots can be bought or made, and a tree sells for more than it cost',()=>{
  for(const k of Object.keys(estateRules.prices)) {
    const state=saves.fresh(), e=state.estate; e.coins=100;
    assert.ok(estateRules.trade(state,'seed',k)&&estateRules.trade(state,'pot','jade')&&estateRules.trade(state,'plant',k,'jade'));
    assert.equal(estateRules.trade(state,'sell',0),false,'too young');
    later(state,3.1); assert.ok(estateRules.trade(state,'sell',0)); assert.ok(e.coins>105,`${k}: ${e.coins}`);
  }
  const state=saves.fresh(); state.estate.coins=0;
  assert.ok(estateRules.trade(state,'gather','pine')&&estateRules.trade(state,'gather','pine')&&estateRules.trade(state,'make','blue')&&estateRules.trade(state,'plant','pine','blue'),'a garden with no coins can still grow');
});
test('Gathering is twice a day, and seed of your own needs a grown tree',()=>{
  const state=saves.fresh(), run=(...a)=>estateRules.trade(state,...a); state.estate.clay=0;
  assert.ok(run('gather','pine')&&run('gather','pine')); assert.equal(run('gather','pine'),false); assert.equal(state.estate.clay,2);
  const back=saves.read(JSON.stringify(state)); assert.equal(estateRules.trade(back,'gather','pine'),false,'reloading does not refill the baskets');
  later(state,1); assert.equal(run('gather','maple'),false); run('plant','maple','earth'); later(state,10.1); assert.ok(run('gather','maple'));
});
test('Storage fills up, favorites in the garden are outside it, and the family seal is earned',()=>{
  const state=saves.fresh(), e=state.estate, run=(...a)=>estateRules.trade(state,...a); e.coins=500; e.seeds.pine=40; e.pots.blue=40;
  const plant=()=>run('plant','pine','blue');
  assert.ok(plant()&&plant()&&plant()); assert.equal(plant(),false,'four spaces, one is the bench'); assert.equal(e.pots.blue,37,'a refused planting costs nothing');
  later(state,4); assert.equal(run('place',0,0),false,'only favorites'); assert.ok(run('keep',0)); assert.equal(run('sell',0),false); assert.ok(run('place',0,0));
  assert.equal(estateRules.stored(e),3); assert.ok(plant()); assert.equal(run('place',0,null),false,'no room to bring it back'); assert.equal(run('keep',0),false); assert.equal(e.rows[0].site,0);
  assert.ok(run('keep',1)); assert.equal(run('place',1,0),false,'taken'); assert.equal(run('place',1,99),false); assert.ok(run('place',1,5));
  later(state,4); assert.ok(run('sell',2)&&run('sell',2)); assert.ok(plant()); later(state,4); assert.equal(e.seal,false); assert.ok(run('sell',2)); assert.equal(e.seal,false);
  assert.ok(run('rack')); assert.equal(estateRules.capacity(e),7); assert.ok(e.seal); assert.ok(run('kiln')); assert.equal(run('kiln'),false); assert.ok(run('place',1,null));
  const saved=saves.read(JSON.stringify(state)).estate; assert.deepEqual(saved,e);
});
test('A favorite taken to the bench goes back to its own place',()=>{
  const state=saves.fresh(), e=state.estate, run=(...a)=>estateRules.trade(state,...a), first=state.tree; run('plant','maple','earth'); run('keep',0); run('place',0,2); const maple=e.rows[0].tree;
  assert.ok(run('bench',0)); assert.equal(state.tree,maple); assert.equal(e.rows[0].tree,first); assert.equal(e.rows[0].site,null); assert.equal(e.bench.site,2);
  assert.ok(run('bench',0)); assert.equal(e.rows[0].tree,maple); assert.equal(e.rows[0].site,2); assert.equal(e.rows[0].pot,'earth');
  e.pots.blue=9; e.seeds.pine=9; while(run('plant','pine','blue')); assert.equal(estateRules.canBench(state,0),false,'the bench tree would have nowhere to go'); assert.equal(run('bench',0),false); assert.ok(run('bench',1));
});
test('Relatives come rarely, never the same one twice running, and wait until you are free',()=>{
  const e=estateRules.estate(), half=()=>0.5; assert.equal(estateRules.due(e,299,half),false); assert.equal(estateRules.due(e,421,half),true); assert.equal(estateRules.due(e,0),true,'still waiting');
  let was=''; for(let i=0;i<60;i++) { const who=estateRules.call(e); assert.notEqual(who.name,was); was=who.name; assert.ok(who.lines.length>=2&&who.lines.every(l=>l.length>10)&&who.why); assert.ok(e.nextVisit>=480); assert.equal(estateRules.due(e,479),false); }
  assert.equal(e.visits,60);
});
test('A dare pays when it is done, and costs a small fee when it is not',()=>{
  for(const pick of [0,0.4,0.9]) {
    const e=estateRules.estate(); let r=estateRules.call(e,()=>pick); assert.equal(r.settled,null); let d=estateRules.dareState(e); assert.ok(d&&!d.done&&d.goal>d.have,e.dare.kind);
    if(e.dare.kind==='sales') e.sold=d.goal; if(e.dare.kind==='coins') e.coins=d.goal; if(e.dare.kind==='shown') e.rows.push({site:0});
    assert.ok(estateRules.dareState(e).done); const had=e.coins; r=estateRules.call(e); assert.ok(r.settled.won&&e.coins===had+r.settled.coins&&e.won===1); assert.equal(estateRules.dareState(e).done,false,'the next one is not done yet');
    e.coins=3; r=estateRules.call(e); assert.equal(r.settled.won,false); assert.equal(e.coins,0,'never below nothing');
  }
});
test('A damaged nursery save comes back safe',()=>{
  const row=(more)=>({tree:B.newTree({species:'maple'}),keep:true,site:1,pot:'jade',...more});
  const e=estateRules.estate({coins:-5,racks:99,rows:[row(),row(),row({site:77}),row({keep:false}),{tree:{species:'oak'}},null,...Array.from({length:90},()=>row())],bench:{pot:'__proto__',keep:true,site:'2'},dare:{kind:'constructor',goal:1,from:0},gathered:'x',seeds:{pine:1e9}});
  assert.equal(e.coins,32); assert.equal(e.racks,4); assert.equal(e.seeds.pine,999); assert.equal(e.dare,null); assert.equal(e.bench.pot,null); assert.equal(e.bench.site,null);
  assert.equal(e.rows.filter(r=>r.site===1).length,1); assert.ok(e.rows.every(r=>r.keep||r.site===null)); assert.ok(estateRules.stored(e)<=estateRules.capacity(e));
});
test('A new garden can mend one bowl; after that the supplies must be bought, one kit a day',()=>{
  const state=saves.fresh(), e=state.estate, run=(...a)=>estateRules.trade(state,...a); e.coins=100;
  assert.equal(e.kits,1); assert.ok(run('mend',0.25)); assert.equal(run('mend',0.5),false,'no kit'); assert.deepEqual(e.bowls,[0.25]);
  assert.ok(run('kit')); assert.equal(e.coins,100-estateRules.KIT_COST); assert.equal(run('kit'),false,'tomorrow'); later(state,1); assert.ok(run('kit')); assert.equal(run('mend',0.25),false,'the same break twice'); assert.ok(run('mend',0.5));
  const had=e.coins; assert.ok(run('sellbowl',0.25)); assert.equal(e.coins,had+estateRules.BOWL_PRICE); assert.equal(run('sellbowl',0.25),false); assert.deepEqual(e.bowls,[0.5]); assert.ok(estateRules.BOWL_PRICE>estateRules.KIT_COST);
});
test('A gold bowl earns more with a tree in it than alone, or stays with a favorite',()=>{
  const state=saves.fresh(), e=state.estate, run=(...a)=>estateRules.trade(state,...a); e.bowls=[0.1,0.2]; e.seeds.pine=3; run('plant','maple','earth'); later(state,4);
  const plain=estateRules.price(e.rows[0]); assert.ok(run('repot',0,'gold',0.1)); assert.equal(e.rows[0].bowl,0.1); assert.equal(e.pots.earth,1,'the old pot goes back on the shelf'); assert.ok(estateRules.price(e.rows[0])>plain+estateRules.BOWL_PRICE);
  const coins=e.coins, worth=estateRules.price(e.rows[0]); assert.ok(run('sell',0)); assert.equal(e.coins,coins+worth); assert.deepEqual(e.bowls,[0.2],'the bowl went with the tree');
  assert.ok(run('plant','pine','gold')); assert.equal(run('plant','pine','gold'),false); assert.ok(run('keep',0)&&run('place',0,1)); assert.ok(run('bench',0)); assert.equal(e.bench.pot,'gold'); assert.equal(e.bench.bowl,0.2);
  assert.deepEqual(saves.read(JSON.stringify(state)).estate,e); assert.ok(run('repot','bench','earth')); assert.deepEqual(e.bowls,[0.2]); assert.equal(run('repot','bench','earth'),false,'already in it');
  run('repot','bench','gold'); estateRules.clearBench(e); assert.deepEqual(e.bowls,[0.2],'a dead tree does not take the bowl with it');
});
test('Origami uses paper, and sells for more when it is harder, printed or large',()=>{
  const state=saves.fresh(), e=state.estate, run=(...a)=>estateRules.trade(state,...a), work=(model,more)=>({model,size:'medium',design:'plain',color:null,...more}), worth=(...a)=>estateRules.workPrice(state,work(...a));
  assert.equal(e.paper,5); assert.ok(worth('kabuto')>worth('inu')&&worth('inu',{design:'ichimatsu'})>worth('inu')&&worth('inu',{size:'large'})>worth('inu')); assert.ok(run('fold',work('inu',{size:'large'}))); assert.equal(e.paper,3);
  assert.equal(run('fold',work('inu',{design:'sakura'})),false,'no woodblock yet'); assert.equal(run('design','sakura'),false); e.coins=50; assert.ok(run('design','sakura')); assert.equal(run('design','sakura'),false); assert.ok(run('fold',work('neko',{design:'sakura',color:2})));
  assert.equal(run('fold',work('crane')),false); assert.equal(run('fold',null),false); run('fold',work('fuji')); run('fold',work('semi')); assert.equal(e.paper,0); assert.equal(run('fold',work('semi')),false,'out of paper'); assert.ok(run('paper')); assert.equal(e.paper,5);
  assert.deepEqual(saves.read(JSON.stringify(state)).estate,e); const full=worth('semi'); for(let i=0;i<3;i++) assert.ok(run('sellwork',0)); assert.equal(worth('semi'),Math.ceil(full/2),'the shop has enough for today'); later(state,1); assert.equal(worth('semi'),full); assert.ok(run('sellwork',0)); assert.equal(run('sellwork',0),false);
});
test('Crafts made before the shop opened become stock',()=>{
  const old=saves.fresh(); for(const k of ['kits','kitDay','paper','shop','bowls','works','designs']) delete old.estate[k]; old.folded=['inu','kabuto']; old.bowl={seed:0.4};
  const state=saves.read(JSON.stringify(old)); assert.deepEqual(state.estate.works.map(w=>w.model),['inu','kabuto']); assert.deepEqual(state.estate.bowls,[0.4]); assert.equal(state.estate.kits,1);
  state.estate.works=[]; state.estate.bowls=[]; const again=saves.read(JSON.stringify({...state,bowl:{seed:0.4}})); assert.equal(again.estate.works.length,0,'only once'); assert.equal(again.estate.bowls.length,0);
  const bad=estateRules.estate({bowls:[2,'x',null,0.5],works:[{model:'__proto__'},7],designs:['constructor'],bench:{pot:'gold'},kits:-3,paper:1e9,rows:[]}); assert.deepEqual(bad.bowls,[0.5]); assert.deepEqual(bad.works,[]); assert.deepEqual(bad.designs,['plain','ichimatsu']); assert.equal(bad.bench.pot,null); assert.equal(bad.paper,999);
});
const R=await import(`${src}fruit.mjs`);
test('Fruit takes the shape of its mold, if the mold goes on while it is small',()=>{
  const state=saves.fresh(), e=state.estate, run=(...a)=>estateRules.trade(state,...a); e.coins=100;
  assert.equal(e.fruitSeeds.suika,1); assert.equal(e.filament,1); assert.ok(run('print','square')); assert.equal(run('print','square'),false,'the spool is empty'); assert.ok(run('filament')); assert.equal(e.filament,R.SPOOL);
  assert.ok(run('sow',0,'suika')); assert.equal(run('sow',0,'suika'),false); assert.equal(run('sow',7,'suika'),false); assert.equal(run('clamp',0,'square'),false,'no fruit yet'); later(state,2); assert.equal(run('clamp',0,'heart'),false,'no such mold'); assert.ok(run('clamp',0,'square')); assert.equal(e.molds.square,0);
  assert.deepEqual(saves.read(JSON.stringify(state)).estate.beds,e.beds); assert.equal(run('harvest',0),false); later(state,4); assert.ok(run('harvest',0)); assert.equal(e.molds.square,1,'the mold is used again'); assert.deepEqual(e.fruits,[{crop:'suika',shape:'square'}]);
  const had=e.coins; assert.ok(run('sellfruit',0)); assert.equal(e.coins,had+70); assert.equal(run('sellfruit',0),false);
  run('fruitseed','kyuri'); assert.ok(run('sow',2,'kyuri')); later(state,1.8); assert.equal(run('clamp',2,'square'),false,'too big'); later(state,1); run('harvest',2); assert.equal(e.fruits[0].shape,null);
  for(const crop of Object.keys(R.CROPS)) for(const shape of Object.keys(R.SHAPES)) assert.ok(R.fruitPrice({crop,shape})>R.fruitPrice({crop,shape:null})*2);
  const bad=estateRules.estate({beds:[{crop:'constructor',planted:1},{crop:'suika',planted:'x'},{crop:'meron',planted:3,mold:'cone'}],fruits:[{crop:'suika'},null],molds:{square:-1}}); assert.deepEqual(bad.beds,[null,null,{crop:'meron',planted:3,mold:null}]); assert.deepEqual(bad.fruits,[]); assert.equal(bad.molds.square,0); assert.equal(bad.filament,1);
});
test('Heart and star molds open without locking the fruit in',()=>{
  // Each half must pull straight off: going out from the middle along the split line, the outline never turns back.
  for(const [shape,split] of [['heart',0.394],['star',0.309]]) for(const up of [1,-1]) {
    const half=R.ring(shape,720).filter(([x,y])=>x>=0&&(y-split)*up>=0).sort((a,b)=>Math.atan2((a[1]-split)*up,a[0])-Math.atan2((b[1]-split)*up,b[0])); let back=0, out=half[0][0]; for(const [x] of half){ out=Math.min(out,x); back=Math.max(back,x-out); } assert.ok(back<0.03,`${shape} ${up}: ${back.toFixed(3)}`);
  }
  for(const crop of Object.keys(R.CROPS)) for(const shape of [null,...Object.keys(R.SHAPES)]) for(let i=0;i<40;i++) assert.ok(R.skin(crop,shape,1,i/40*6.283,i/40*3.14).every(Number.isFinite));
});
