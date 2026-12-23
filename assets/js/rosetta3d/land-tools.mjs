/* rosetta3d/land-tools.mjs: the Land part of the Build panel. Brushes, landscapes, water and plants; the editing itself is
 * in terrain.mjs. editor.mjs passes on the pointer and calls tick() every frame, so holding still keeps on sculpting. */
import { FLOOR, groundAt, setFloor, setLand } from './scene-edit.mjs';
import { CELL, GROUNDS, PLANTS, SHAPES, SHAPE_WATER, SIZES, autoPaint, clearPlants, growPlants, heightAt, makeShape, paintLand, packLand, rayLand, readLand, sculpt } from './terrain.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const BRUSHES = {
  raise: ['⛰️', 'Raise'], lower: ['🕳️', 'Lower'], smooth: ['🌊', 'Smooth'], flatten: ['📏', 'Flatten'], rough: ['🪨', 'Roughen'],
  paint: ['🎨', 'Paint'], plant: ['🌱', 'Plant'], clear: ['✂️', 'Clear plants'],
};
const HELP = {
  raise: 'Hold and drag to build up hills. Shift digs instead.', lower: 'Hold and drag to dig. Shift raises instead.', smooth: 'Softens bumps and steep edges.',
  flatten: 'Levels the ground to the height where you first press. Good under houses.', rough: 'Adds natural lumps.', paint: 'Changes what the ground is made of.',
  plant: 'Scatters plants. They keep off cliffs, water and buildings.', clear: 'Removes plants under the brush.',
};

export function createLandTools({ scene, preview, commit, attempt, world, levelView, say, use, active }) {
  const noise = globalThis.SimKit.noise.fbm;
  let brush = 'raise', radius = 4, power = 5, ground = 'dirt', plant = 'pine', stroke = null, at = null, seed = 1 + Math.floor(Math.random() * 900);
  const land = () => (scene().terrain ? readLand(scene().terrain) : null);
  const show = () => levelView.showBrush(active() && at ? { x: at[0], z: at[1], radius } : null);

  /* Where a ray meets the ground, ignoring everything built on it. */
  function groundPoint({ origin: o, direction: d }) {
    const from = o.toArray(), dir = d.toArray(), l = stroke ? stroke.first : land();   // aim at the ground as it was, or a hill climbs towards you
    let t = null;
    if (l) t = rayLand(l, from, dir, 400)?.t ?? null;
    else if (scene().objects.some((f) => f.id === FLOOR) && dir[1] < -1e-6) t = -from[1] / dir[1];
    if (t === null) return null;
    const x = from[0] + dir[0] * t, z = from[2] + dir[2] * t, edge = l ? l.half : scene().bounds;
    return Math.max(Math.abs(x), Math.abs(z)) <= edge ? [x, z] : null;
  }
  function begin(other = false) {
    if (!at) return false;
    if (brush !== 'plant' && brush !== 'clear' && !land()) { say('There is no land to shape yet. Choose a landscape and press Make this land.', 5000); return false; }
    const l = land();
    stroke = { from: scene(), next: scene(), first: l, land: l, plants: scene().plants || [], tool: other && brush === 'raise' ? 'lower' : other && brush === 'lower' ? 'raise' : brush, target: l ? heightAt(l, ...at) : 0, seeds: 0, full: false };
    dab(0.06);
    return true;
  }
  /* One moment of brushing. */
  function dab(dt) {
    if (!stroke || !at) return;
    const s = stroke, [x, z] = at, k = power / 5, spot = { x, z, radius };
    if (s.tool === 'plant') {
      s.seeds += dt * k * 3 * (radius / PLANTS[plant].gap) ** 2 + (s.seeds ? 0 : 1);
      const tries = Math.floor(s.seeds); if (!tries) return;
      s.seeds -= tries - 1e-6;
      const start = s.from.spawn.pos, open = (px, pz) => { const hit = world.raycast([px, 60, pz], [0, -1, 0], 100); return !!hit && (hit.id === FLOOR || hit.id === 'land') && Math.hypot(px - start[0], pz - start[2]) > 1.2; };
      const next = growPlants(s.plants, plant, { ...spot, tries, land: s.land, water: s.from.water?.level ?? null, limit: s.from.bounds, ok: open });
      if (next === s.plants) return;
      s.plants = next;
    } else if (s.tool === 'clear') { const next = clearPlants(s.plants, spot); if (next === s.plants) return; s.plants = next; }
    else if (s.tool === 'paint') s.land = paintLand(s.land, ground, spot);
    else if (s.tool === 'smooth' || s.tool === 'flatten') s.land = sculpt(s.land, s.tool, { ...spot, amount: 1 - Math.exp(-dt * 7 * k), target: s.target });
    else s.land = sculpt(s.land, s.tool, { ...spot, amount: dt * k * (s.tool === 'rough' ? 2.2 : 3.2), noise });
    // Every step starts again from the level as it was, so rounding never adds up and whatever stands here rides along once.
    let next = s.land === s.first ? s.from : s.tool === 'paint' ? { ...s.from, terrain: packLand(s.land) } : setLand(s.from, s.land);
    if (s.plants !== s.from.plants) { const { plants, ...rest } = next; next = s.plants.length ? { ...rest, plants: s.plants } : rest; }
    s.next = next; preview(next); show();
  }
  function end(cancelled = false) {
    if (!stroke) return;
    const s = stroke; stroke = null;
    if (cancelled) { if (s.next !== s.from) preview(s.from); show(); } else if (s.next !== s.from) commit(s.next);
    else if (s.tool === 'plant') say('Nothing fits there. Plants need room, and keep off cliffs, water and buildings.', 3000);
  }

  /* ── The panel ─────────────────────────────────────────────────── */
  const choices = (box, list, pick) => $(box).replaceChildren(...list.map(([id, icon, label]) => {
    const b = el('button', { type: 'button' }, icon, label); b.dataset.pick = id; b.addEventListener('click', () => { pick(id); refresh(); }); return b;
  }));
  const icon = (text) => el('span', { textContent: text, ariaHidden: 'true' });
  const swatch = (color) => { const s = el('span', { className: 'gs-swatch', ariaHidden: 'true' }); s.style.background = color; return s; };
  choices('gs-brushes', Object.entries(BRUSHES).map(([id, [i, label]]) => [id, icon(i), label]), (id) => { brush = id; use(); });
  choices('gs-grounds', GROUNDS.map((g) => [g.id, swatch(g.color), g.label]), (id) => { ground = id; use(); });
  choices('gs-plants', Object.entries(PLANTS).map(([id, p]) => [id, icon(p.icon), p.label]), (id) => { plant = id; use(); });
  $('gs-land-shape').replaceChildren(...Object.entries(SHAPES).map(([id, label]) => new Option(label, id, id === 'hills', id === 'hills')));
  $('gs-land-size').replaceChildren(...SIZES.map((n) => new Option(`${n * CELL} m across`, n, n === 96, n === 96)));
  $('gs-brush-size').addEventListener('input', () => { radius = Number($('gs-brush-size').value); refresh(); });
  $('gs-brush-power').addEventListener('input', () => { power = Number($('gs-brush-power').value); });
  $('gs-land-make').addEventListener('click', () => attempt(() => {
    const kind = $('gs-land-shape').value, level = SHAPE_WATER[kind];
    const { water, plants, ...bare } = scene();
    // The old plants go: they would end up in rivers and on cliffs. Undo brings everything back.
    const next = setLand(bare, autoPaint(makeShape(kind, { cells: Number($('gs-land-size').value), seed: seed++, noise }), level ?? null, noise));
    commit(level === undefined ? next : { ...next, water: { level } }); use();
    say(kind === 'flat' ? 'Flat land, ready to shape.' : 'Press Make this land again for a different one, or start shaping it.', 5000);
  }));
  $('gs-land-remove').addEventListener('click', () => attempt(() => commit(setFloor(scene(), Math.round(land().half) * 2))));
  $('gs-land-auto').addEventListener('click', () => attempt(() => commit({ ...scene(), terrain: packLand(autoPaint(land(), scene().water?.level ?? null, noise)) })));
  const setWater = () => attempt(() => {
    const { water, ...dry } = scene(), typed = Number($('gs-water-level').value);
    commit($('gs-water').checked ? { ...dry, water: { level: Math.min(30, Math.max(-20, Number.isFinite(typed) ? typed : 0)) } } : dry, 'water');
  });
  for (const id of ['gs-water', 'gs-water-level']) $(id).addEventListener('change', setWater);

  function refresh() {
    const has = !!scene()?.terrain;
    for (const [box, now] of [['gs-brushes', brush], ['gs-grounds', ground], ['gs-plants', plant]]) for (const b of $(box).children) b.setAttribute('aria-pressed', String(b.dataset.pick === now && (box !== 'gs-brushes' || active())));
    $('gs-grounds').hidden = brush !== 'paint'; $('gs-plants').hidden = brush !== 'plant';
    $('gs-brush-help').textContent = HELP[brush];
    $('gs-brush-size').value = radius; $('gs-brush-power').value = power;
    $('gs-land-auto').disabled = $('gs-land-remove').disabled = !has;
    $('gs-water').checked = !!scene()?.water; $('gs-water-level').disabled = !scene()?.water;
    if (scene()?.water) $('gs-water-level').value = scene().water.level;
    show();
  }

  return {
    refresh, begin, end, get busy() { return !!stroke; },
    aim(ray) { at = groundPoint(ray); show(); return !!at; },
    tick(dt) { if (stroke) dab(Math.min(dt, 0.05)); },
    off() { end(true); at = null; show(); },
    /* The same work from the keyboard: arrows move the brush, Space uses it, [ and ] change its size. */
    key(key, ahead, right, centre) {
      const by = { arrowup: ahead, arrowdown: ahead.map((v) => -v), arrowright: right, arrowleft: right.map((v) => -v) }[key], edge = scene().bounds;
      if (by) { at ||= centre; at = [at[0] + by[0], at[1] + by[2]].map((v) => Math.min(edge, Math.max(-edge, v))); show(); return true; }
      if (key === ' ') { at ||= centre; if (groundAt(scene(), ...at) === null) say('There is no ground here. Make some land first.'); else if (begin()) { dab(0.2); end(); } return true; }
      if (key === '[' || key === ']') { radius = Math.min(12, Math.max(1, radius + (key === ']' ? 0.5 : -0.5))); refresh(); return true; }
      return false;
    },
  };
}
