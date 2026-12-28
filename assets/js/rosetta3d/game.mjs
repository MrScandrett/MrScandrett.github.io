/* rosetta3d/game.mjs: runs a level's rules and goals while it is played (pure: no DOM or Three.js).
 *
 *   const game = createGame(world, player, { say, goal, won, sent, restart, fired, says, hurt, fainted, sound });
 *   world.step(dt); player.step(dt, input); game.step(dt);   // in that order
 *   game.reset();                                            // after world.load() or world.reset()
 *   game.ready → { label } when something in reach can be used, or someone talked to; game.use() does it
 *   game.hearts, game.safe (just hit: nothing hurts), game.bag (Map of item → how many), game.useItem(id), game.canUse(id)
 *   game.objectives() → [{ zone, done, open, have?, need? }]; game.seconds, game.lost (hearts lost so far)
 *   game.talk → { person, name, text, choices } while talking; game.choose(i), game.hangUp()
 *
 * What a rule does, exactly:
 *  - Events are edges. "Touches" happens once, on arriving; stand still and it does not happen again until you leave and return.
 *  - Its tests are read once, at that moment. Then its steps run in order; `wait` holds up that rule and no other.
 *  - While a rule is still running, the same event for the same thing is ignored.
 *  - `once` counts only times the tests passed, so a locked door can be tried again.
 *  - Changes to variables are noticed on the next step, so two rules can never chase each other forever inside one.
 *  - Out of hearts: the player is back at the checkpoint with every heart before a rule about it runs. With `lose: 'restart'` none do.
 */
import { inZone } from './scene.mjs';
import { createPeople } from './people.mjs';
import { MOST, isOpen } from './quest.mjs';
import { OPS, BIG, fillIn, goalsOf, unitsOf } from './rules.mjs';

const TOUCH = 0.08, LET_GO = 0.25;   // m beyond the body: touching starts, and ends
const REACH = 1.1;                   // m, at a height of 1.7 m

export function createGame(world, player, { say, goal, won, sent, restart, fired, says, hurt: hit, fainted, sound } = {}) {
  const values = new Map(), finished = new Set(), bag = new Map();
  let hearts = 0, safe = 0, peak = 0, falls = 0, lands = 0, empty = false, signs = new Set(), seconds = 0, lost = 0, complete = false;
  const people = createPeople(world, player, { says }), answers = { busy: new Map() };
  let talk = null, spoken = 0, scene = null, rules = [], news = [], ready = null, again = false, first = true;

  function reset() {
    sound?.('quiet'); scene = world.scene; values.clear(); finished.clear(); talk = null; answers.busy.clear(); people.reset(); news = []; ready = null; again = false; first = true;
    bag.clear(); player.place = null; hearts = scene.health?.hearts || 0; safe = 0; peak = player.pos[1]; falls = player.respawns; lands = player.landings; empty = false; signs = new Set(); seconds = lost = 0; complete = false;
    for (const v of scene.vars || []) values.set(v.id, v.start);
    rules = (scene.rules || []).filter((r) => !r.off).map((r) => ({ rule: r, units: unitsOf(scene, r.when.thing), on: new Map(), was: r.when.type === 'becomes' && passes(r.when), wait: 0, spent: false, busy: new Map() }));
  }

  /* ── Asking about the world ──────────────────────────────────────── */
  const partsOf = (unit) => unit.ids.map((id) => world.part(id)).filter((p) => p && !p.off);
  const folkOf = (unit) => unit.ids.map((id) => people.find(id)).filter((p) => p && !p.away);
  const isBusy = (ref) => { const cut = ref.lastIndexOf('/'), p = people.find(ref.slice(0, cut)); return !!p && !p.away && p.state.id === ref.slice(cut + 1); };
  const footOf = (c) => [c.pos[0], c.pos[1] + 0.5, c.pos[2]], folkIn = (zone, id) => people.list.some((p) => (id === undefined || p.id === id) && !p.away && inZone(zone, footOf(p.body)));
  const feet = () => [player.pos[0], player.pos[1] + 0.5, player.pos[2]];
  const looseIn = (zone, id) => (world.physics?.bodies || []).some((b) => (id === undefined || b.id === id) && !b.box.off && b !== world.physics.held && inZone(zone, b.p));
  function inside(who, id) {
    const zone = scene.zones.find((z) => z.id === id); if (!zone || !who) return false;
    return who === '@player' ? inZone(zone, feet()) : who === '@any' ? inZone(zone, feet()) || looseIn(zone) || folkIn(zone) : looseIn(zone, who) || folkIn(zone, who);
  }
  /* How far the body is from a thing: 0 or less when touching. */
  function gap(unit) {
    const r = player.radius, low = player.pos[1] + r, high = Math.max(low, player.pos[1] + player.tall - r);
    return Math.min(Infinity, ...partsOf(unit).map((p) => world.gap(p, player.pos[0], player.pos[2], low, high, r + REACH * 2) - r), ...folkOf(unit).map((p) => (p.body.pos[1] < player.pos[1] + player.tall && p.body.pos[1] + p.body.tall > player.pos[1] ? Math.hypot(p.body.pos[0] - player.pos[0], p.body.pos[2] - player.pos[2]) - r - p.body.radius : Infinity)));
  }
  function passes(t) {
    if (t.type === 'var' || t.type === 'becomes') return values.has(t.var) && OPS[t.op].test(values.get(t.var), t.value);
    if (t.type === 'in') return inside(t.who, t.zone);
    if (t.type === 'holding') { const h = world.physics?.held; return !!h && unitsOf(scene, t.thing).some((u) => u.ids.includes(h.id)); }
    if (t.type === 'shown') { const u = unitsOf(scene, t.thing); return u.length > 0 && u.some((x) => partsOf(x).length > 0 || folkOf(x).length > 0) === t.on; }
    if (t.type === 'mind') return isBusy(t.mind);
    if (t.type === 'has') return !!t.item && (bag.get(t.item) || 0) >= t.count;
    if (t.type === 'health') return !!scene.health && OPS[t.op].test(hearts, t.value);
    if (t.type === 'hurt') return !!scene.health && hearts < scene.health.hearts;
    return t.type === 'goal' && !!t.zone && finished.has(t.zone) === t.on;
  }

  /* ── Doing ───────────────────────────────────────────────────────── */
  const setVar = (id, v) => { if (values.has(id)) values.set(id, Math.min(BIG, Math.max(-BIG, Math.round(v * 1e4) / 1e4))); };
  function finish(id) {
    const all = goalsOf(scene), z = all.find((o) => o.id === id); if (!z || finished.has(id)) return;
    finished.add(id); news.push(id); goal?.(z);
    const needed = all.filter((o) => !o.bonus), extra = all.filter((o) => o.bonus);
    if (!complete && needed.length && needed.every((o) => finished.has(o.id))) { complete = true; won?.({ seconds, lost, bonus: extra.filter((o) => finished.has(o.id)).length, extra: extra.length }); }
  }
  /* A hit counts only when the player is not still safe from the last one. Falling out of the level always counts. */
  function hurt(n, always = false) {
    if (!scene.health || empty || (safe > 0 && !always)) return;
    const was = hearts; hearts = Math.max(0, hearts - Math.round(n)); lost += was - hearts; safe = scene.health.safe; signs.add('hurt'); empty = hearts === 0; hit?.(hearts);
  }
  const back = () => { const at = player.place || scene.spawn; player.moveTo(at.pos, at.yaw); peak = player.pos[1]; sent?.(); };
  /* Falls are measured from the highest point since the feet last touched something. */
  function falling() {
    if (player.respawns !== falls) { falls = player.respawns; peak = player.pos[1]; lands = player.landings; hurt(1, true); return; }
    const y = player.pos[1];
    if (player.landings !== lands) { lands = player.landings; const every = scene.health?.fall, n = every ? Math.floor((peak - y) / every + 1e-6) : 0; if (n > 0 && !player.swimming) hurt(n); }
    peak = player.grounded || player.sliding || player.swimming ? y : Math.max(peak, y);
  }
  function faint() {
    empty = false; hangUp();
    if (scene.health.lose === 'restart') { fainted?.('restart'); again = true; return; }
    world.physics?.hold(null); back(); hearts = scene.health.hearts; safe = scene.health.safe; fainted?.(player.place ? 'checkpoint' : 'start');
    for (const r of rules) if (r.rule.when.type === 'faint') fire(r);
  }
  function act(s, it) {
    const ids = s.thing === undefined ? [] : s.thing === '@it' ? it?.ids || [] : unitsOf(scene, s.thing).flatMap((u) => u.ids);
    switch (s.type) {
      case 'say': say?.(fillIn(s.text, scene.vars || [], values)); break;
      case 'add': setVar(s.var, values.get(s.var) + s.by); break;
      case 'set': setVar(s.var, s.value); break;
      case 'hide': case 'show': for (const id of ids) { world.setOff(id, s.type === 'hide'); people.setAway(id, s.type === 'hide'); } break;
      case 'mind': { const cut = s.mind.lastIndexOf('/'); if (cut > 0) people.enter(s.mind.slice(0, cut), s.mind.slice(cut + 1)); break; }
      case 'talk': begin(s.person); break;
      case 'slide': world.slide(ids, s.by, s.seconds); break;
      case 'back': world.slide(ids, [0, 0, 0], s.seconds); break;
      case 'run': for (const id of ids) { const p = world.part(id); if (p) p.stopped = !s.on; } break;
      case 'light': for (const id of ids) { const p = world.part(id); if (p) p.dark = !s.on; } break;
      case 'send': { const z = scene.zones.find((o) => o.id === s.zone); if (z) player.moveTo([z.pos[0], z.pos[1] - z.size[1] / 2, z.pos[2]]); else if (s.zone === '@start') player.moveTo(scene.spawn.pos, scene.spawn.yaw); else if (s.zone === '@checkpoint') { back(); break; } else break; peak = player.pos[1]; sent?.(); break; }
      case 'checkpoint': { const z = scene.zones.find((o) => o.id === s.zone); if (z) player.place = { pos: [z.pos[0], z.pos[1] - z.size[1] / 2, z.pos[2]], yaw: player.yaw * 180 / Math.PI }; break; }
      case 'hurt': hurt(s.by); break;
      case 'heal': if (!empty && scene.health) hearts = Math.min(scene.health.hearts, hearts + Math.round(s.by)); break;
      case 'give': case 'take': { if (!scene.items?.some((t) => t.id === s.item)) break; const n = Math.min(MOST, (bag.get(s.item) || 0) + (s.type === 'give' ? s.count : -s.count)); if (n > 0) bag.set(s.item, n); else bag.delete(s.item); break; }
      case 'boost': player.launch(s.up); break;
      case 'sound': sound?.(s.sound); break;
      case 'goal': finish(s.zone); break;
      case 'restart': again = true; break;
      default:
    }
  }
  function carryOn(r, key, job, dt) {
    job.wait -= dt;
    while (job.wait <= 1e-9 && job.at < job.steps.length && !again) { const s = job.steps[job.at++]; if (s.type === 'wait') job.wait += s.seconds; else act(s, job.it); }
    if (job.at >= job.steps.length && job.wait <= 1e-9) r.busy.delete(key);
  }
  function fire(r, it = null) {
    const key = it?.key || ''; if (again || r.spent || r.busy.has(key)) return;
    const pass = (r.rule.if || []).every(passes), steps = pass ? r.rule.do : r.rule.else || [];
    if (pass && r.rule.once) r.spent = true;
    fired?.(r.rule.id, pass);
    const job = { steps, at: 0, wait: 0, it }; r.busy.set(key, job); carryOn(r, key, job, 0);
  }

  /* ── Talking ─────────────────────────────────────────────────────── */
  function begin(id) {
    const p = people.find(id), lines = p && !p.away && p.data.talk; if (!lines?.length) return false;
    const line = lines.find((l) => (l.if || []).every(passes)); if (!line) return false;
    show(p, line); return true;
  }
  function show(p, line) {
    const open = line.choices.filter((c) => (c.if || []).every(passes));
    people.talking = p.id;
    talk = { person: p.id, name: p.data.name, text: fillIn(line.text, scene.vars || [], values), choices: open.length ? open.map((c) => ({ text: fillIn(c.text, scene.vars || [], values), to: c.to, do: c.do })) : [{ text: 'Goodbye.', to: '' }] };
  }
  function hangUp() { talk = null; people.talking = null; }
  function choose(i) {
    const c = talk?.choices[i]; if (!c) return;
    const p = people.find(talk.person), was = talk;
    if (c.do?.length) { const key = `t${++spoken}`, job = { steps: c.do, at: 0, wait: 0, it: null }; answers.busy.set(key, job); carryOn(answers, key, job, 0); }
    if (again) { again = false; hangUp(); restart?.(); return; }
    if (talk !== was) return;   // a step began another conversation
    const line = c.to && p?.data.talk.find((l) => l.id === c.to);
    if (line && !p.away) show(p, line); else hangUp();
  }

  /* ── One step ────────────────────────────────────────────────────── */
  function step(dt) {
    if (scene !== world.scene) reset();
    people.step(dt); if (!complete) seconds += dt; safe = Math.max(0, safe - dt); falling();
    if (talk) { const p = people.find(talk.person); if (!p || p.away || Math.hypot(...p.body.pos.map((v, i) => v - player.pos[i])) > 5) hangUp(); }
    for (const [key, job] of [...answers.busy]) carryOn(answers, key, job, dt);
    for (const r of rules) for (const [key, job] of [...r.busy]) carryOn(r, key, job, dt);
    for (const z of goalsOf(scene)) {
      if (finished.has(z.id) || z.by === '@rule' || !isOpen(z, finished)) continue;
      if (z.by === '@count') { if (values.has(z.count.var) && values.get(z.count.var) >= z.count.value) finish(z.id); continue; }
      if (z.by ? looseIn(z, z.by) : (player.grounded || player.sliding) && inZone(z, feet())) finish(z.id);
    }
    const heard = news, felt = signs; news = []; signs = new Set();
    const due = [];   // first see everything that happened, then act, so the order of the rules never decides what is noticed
    for (const r of rules) {
      const { when } = r.rule;
      if (when.type === 'start') { if (first) due.push([r]); }
      else if (when.type === 'every') { r.wait += dt; if (r.wait >= when.seconds - 1e-9) { r.wait -= when.seconds; due.push([r]); } }
      else if (when.type === 'touch') for (const u of r.units) { const d = gap(u), on = r.on.has(u.key); if (!on) { if (d < TOUCH) { r.on.set(u.key, when.again); due.push([r, u]); } } else if (d > LET_GO) r.on.delete(u.key); else if (when.again > 0) { const left = r.on.get(u.key) - dt; r.on.set(u.key, left > 1e-9 ? left : when.again); if (left <= 1e-9) due.push([r, u]); } }
      else if (when.type === 'hurt') { if (felt.has('hurt')) due.push([r]); }
      else if (when.type === 'enter' || when.type === 'leave') { const now = inside(when.who, when.zone), was = r.was; r.was = now; if (now !== was && now === (when.type === 'enter')) due.push([r]); }
      else if (when.type === 'becomes' || when.type === 'mind') { const now = passes(when), was = r.was; r.was = now; if (now && !was) due.push([r]); }
      else if (when.type === 'goal' && heard.includes(when.zone)) due.push([r]);
    }
    for (const [r, u] of due) fire(r, u);
    if (empty) faint();
    first = false; look();
    if (again) { again = false; restart?.(); }
  }

  /* Several rules can answer one thing. The button shows the words of the first that would do something now. */
  const labelOf = (key) => rules.find((r) => r.rule.when.type === 'use' && !r.spent && r.units.some((u) => u.key === key) && (r.rule.if || []).every(passes))?.rule.when.label;

  /* The nearest usable thing in front of the player, with nothing in the way. */
  function look() {
    ready = null; let best = Infinity;
    const far = REACH * player.config.height / 1.7, eye = [player.pos[0], player.pos[1] + player.tall * 0.7, player.pos[2]];
    for (const r of rules) {
      if (r.rule.when.type !== 'use' || r.spent) continue;
      for (const u of r.units) {
        const d = gap(u); if (d > far || d >= best || rules.some((o) => o.rule.when.type === 'use' && o.busy.has(u.key) && o.units.some((x) => x.key === u.key))) continue;   // still answering the last press
        const parts = partsOf(u), clear = parts.some((p) => {
          const to = p.pos.map((v, i) => Math.min(p.max[i], Math.max(p.min[i], i === 1 ? eye[1] : v)) - eye[i]), l = Math.hypot(...to);
          if (d > 0.3 && to[0] * Math.sin(player.yaw) + to[2] * Math.cos(player.yaw) < 0) return false;
          const hit = l > 0.01 && world.raycast(eye, to.map((v) => v / l), l); return !hit || u.ids.includes(hit.id) || hit.t > l - 0.05;
        });
        if (clear) { best = d; ready = { key: u.key, ids: u.ids, label: labelOf(u.key) || r.rule.when.label || 'Use' }; }
      }
    }
    if (talk) { ready = null; return; }
    for (const p of people.list) {
      if (p.away || !p.data.talk?.length) continue;
      const to = [p.body.pos[0] - eye[0], p.body.pos[1] + p.body.tall * 0.8 - eye[1], p.body.pos[2] - eye[2]], l = Math.hypot(...to), d = Math.hypot(to[0], to[2]) - player.radius - p.body.radius;
      if (d > far * 1.4 || d >= best || Math.abs(p.body.pos[1] - player.pos[1]) > 1.3 || (d > 0.3 && to[0] * Math.sin(player.yaw) + to[2] * Math.cos(player.yaw) < 0)) continue;
      if (world.raycast(eye, to.map((v) => v / l), l) || !p.data.talk.some((x) => (x.if || []).every(passes))) continue;
      best = d; ready = { key: p.id, ids: [p.id], person: p.id, label: `Talk to ${p.data.name}` };
    }
  }
  function use() {
    if (!ready) return false;
    if (ready.person) { const id = ready.person; ready = null; return begin(id); }
    const { key } = ready;
    for (const r of rules) if (r.rule.when.type === 'use') { const u = r.units.find((x) => x.key === key); if (u) fire(r, u); }
    if (again) { again = false; restart?.(); }
    return true;
  }

  /* Items: the bag's buttons. An item does something only when a rule says what. */
  const canUse = (id) => bag.has(id) && !talk && rules.some((r) => r.rule.when.type === 'item' && r.rule.when.item === id && !r.spent);
  function useItem(id) {
    if (!canUse(id)) return false;
    for (const r of rules) if (r.rule.when.type === 'item' && r.rule.when.item === id) fire(r);
    if (again) { again = false; restart?.(); }
    return true;
  }
  const objectives = () => goalsOf(scene).map((z) => ({ zone: z, done: finished.has(z.id), open: isOpen(z, finished), ...(z.by === '@count' && values.has(z.count.var) && { have: Math.min(values.get(z.count.var), z.count.value), need: z.count.value }) }));

  /* A sliding door waits for whoever is in the doorway, like the doors of a lift. `going` says how far each sliding part is about to
     move: someone riding one of them moves too, so a rail or a fellow passenger on the same ferry is not coming at them. */
  world.guard = (part, by, going) => {
    return [player, ...people.list.filter((p) => !p.away).map((p) => p.body)].some((c) => {
      const r = c.radius, low = c.pos[1] + r, ride = going?.get(c.deck), rel = ride ? by.map((v, i) => v - ride[i]) : by; return world.touching(part, rel, c.pos[0], c.pos[2], low, Math.max(low, c.pos[1] + c.tall - r), r - 0.02);
    });
  };
  reset();
  return { reset, step, use, choose, hangUp, people, bag, useItem, canUse, objectives, get hearts() { return hearts; }, get safe() { return safe > 0; }, get seconds() { return seconds; }, get lost() { return lost; }, get complete() { return complete; }, get talk() { return talk; }, values, finished, get ready() { return ready; }, value: (id) => values.get(id) };
}
