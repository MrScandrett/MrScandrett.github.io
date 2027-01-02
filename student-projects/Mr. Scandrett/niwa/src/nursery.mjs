/* nursery.mjs: the nursery window (trees, planting, the family deed) and the favorites standing in the garden. The rules are in estate.mjs. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';
import { BOWL_PRICE, DESIGNS, GROWN, SEEDS_AT, SIZES, basketsLeft, canBench, canSeed, capacity, dareState, family, fullPriceLeft, goldBonus, kitToday, potInfo, pots, price, prices, prize, rackCost, shown, sites, stored, trade, workPrice } from './estate.mjs';
import { MODELS } from './folds.mjs';
import { goldBowl } from './gold-bowl.mjs';
import { SPECIES, ageOf, girth } from './bonsai.mjs';
import { ground } from './level.mjs';
import { signs } from './calendar.mjs';
import { createTree } from './tree-view.mjs';
import { $, el, button, meter } from './ui.mjs';

const TABS = ['Trees', 'Plant', 'Crafts', 'Deed'];
/* hooks: commit() after any change, work() to go to the care bench, go(id) to walk to a station, moved() when a stand comes or goes, sealed() when the deed is fulfilled. */
export function nursery(state, scene, { commit, work, go, moved, sealed }) {
  const e = state.estate, panel = $('nursery'), body = $('nursery-body'), displayed = new Map();
  let tab = TABS[0], seed = 'maple', glaze = 'earth', pending = null, where = '';

  /* ── Favorites in the garden ─────────────────────────────────────── */
  const look = (t) => ({ style: t.style, from: t.from, bend: t.bend, girth: girth(t), shoots: t.shoots });
  const put = (row) => {
    const { x, z } = sites[row.site], t = row.tree, base = new THREE.Group(); base.position.set(x, ground(x, z), z);
    const part = (top, bottom, height, y, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 20), new THREE.MeshStandardMaterial({ color, roughness: 0.85 })); m.position.y = y; m.castShadow = m.receiveShadow = true; base.add(m); };
    part(0.19, 0.23, 0.48, 0.24, '#635649'); part(0.32, 0.32, 0.06, 0.51, '#867b69'); let top = 0.68;
    if (row.pot === 'gold') { const { mesh, rim } = goldBowl(row.bowl, 0.48); mesh.position.y = 0.54 - 0.025; base.add(mesh); top = 0.515 + rim - 0.03; part(0.222, 0.222, 0.012, top, '#433b2b'); }
    else { part(0.24, 0.175, 0.14, 0.61, potInfo(row.pot)[1]); part(0.22, 0.22, 0.012, top, '#433b2b'); }
    const view = createTree({ kind: t.species, ...look(t), seed: t.generation * 3 + t.species.length, perPad: 68 }); view.root.position.y = top; view.root.scale.setScalar(0.72); base.add(view.root); scene.add(base);
    displayed.set(row, { view, base, site: row.site, pot: row.pot, bowl: row.bowl, shoots: [...t.shoots], girth: girth(t) });
  };
  const take = (row, item) => { item.view.dispose(); item.base.removeFromParent(); item.base.traverse((o) => { if (o.userData.shared) return; o.geometry?.dispose(); o.material?.dispose(); }); displayed.delete(row); };
  const places = () => e.rows.map((r) => r.site).filter((s) => s !== null).sort().join();
  function sync() {
    $('open-nursery').replaceChildren('Nursery', el('span', 'coin', String(e.coins)));
    for (const [row, item] of displayed) if (row.site !== item.site || row.pot !== item.pot || row.bowl !== item.bowl || !e.rows.includes(row)) take(row, item);
    for (const row of e.rows) if (row.site !== null && !displayed.has(row)) put(row);
    season(); if (where !== places()) { where = places(); moved(); }
  }
  /* The standing trees show the season, and grow. */
  function season() {
    if (!displayed.size) return; const weather = signs(state.tree.day);
    for (const [{ tree: t }, item] of displayed) {
      if (Math.abs(girth(t) - item.girth) > 0.02) { item.view.shape(look(t)); item.girth = girth(t); item.shoots = [...t.shoots]; }
      else if (t.shoots.some((s, i) => Math.abs(s - item.shoots[i]) > 0.12)) { item.view.dress(t.shoots); item.shoots = [...t.shoots]; }
      item.view.season(weather, t.health, true);
    }
  }

  /* ── The window ──────────────────────────────────────────────────── */
  function act(action, key, arg, bowl) {
    const had = e.seal; if (!trade(state, action, key, arg, bowl)) return; pending = null; sync(); commit();
    if (e.seal && !had) { panel.close(); sealed(); return; }
    if (action === 'bench') { panel.close(); work(); return; } if (action === 'plant') tab = TABS[0]; draw();
  }
  function select(label, options, now, change) {
    const l = el('label', '', `${label} `), input = el('select'); for (const [key, text] of options) input.append(new Option(text, key, false, key === now));
    input.onchange = () => change(input.value); l.append(input); return l;
  }
  const name = (t) => SPECIES[t.species].name, heart = (keep) => (keep ? ' ♥' : ''), plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  function card(title, info, { color } = {}) {
    const box = el('section', 'estate-card'), head = el('h3', '', title), row = el('div', 'estate-actions');
    if (color) { const dot = el('i', 'pot-dot'); dot.style.background = color; dot.setAttribute('aria-hidden', 'true'); head.prepend(dot); }
    box.append(head); if (info) box.append(el('p', '', info)); box.append(row); body.append(box); return row;
  }
  function draw() {
    const focused = document.activeElement?.closest?.('#nursery') ? document.activeElement.textContent : null, top = panel.scrollTop;
    $('estate-balance').textContent = `${plural(e.coins, 'coin')} · ${stored(e)} of ${capacity(e)} storage spaces · ${e.sold} sold`;
    const tabs = el('div', 'estate-actions'); for (const page of TABS) tabs.append(button(page, () => { pending = null; tab = page; draw(); }, { pressed: tab === page })); tabs.classList.add('tabs'); body.replaceChildren(tabs);
    const dare = dareState(e); if (dare) { const box = el('div', `dare${dare.done ? ' done' : ''}`); box.append(el('p', '', `${family[e.dare.from].name} said: “${e.dare.text}”`), meter(dare.done ? 'Ready' : 'So far', dare.have / dare.goal, `${dare.have} / ${dare.goal}`), el('p', 'fine', dare.done ? `Keep it that way until the next visit and the family owes you ${prize(e)} coins.` : `Worth ${prize(e)} coins if it is done at the next family visit.`)); body.append(box); }
    ({ [TABS[0]]: drawTrees, [TABS[1]]: drawCraft, [TABS[2]]: drawCrafts, [TABS[3]]: drawDeed })[tab]();
    panel.scrollTop = top; if (focused) [...body.querySelectorAll('button')].find((b) => b.textContent === focused && !b.disabled)?.focus({ preventScroll: true });
  }
  /* Another pot for a tree: what is on the shelf, and the one it has now. */
  const shelf = (now) => [[now.pot === 'gold' ? 'now' : now.pot || 'now', potInfo(now.pot)[0]], ...Object.keys(pots).filter((k) => e.pots[k] && k !== now.pot).map((k) => [k, `${pots[k][0]} × ${e.pots[k]}`]), ...(e.bowls.length ? [['gold', `Gold-mended bowl × ${e.bowls.length}`]] : [])];
  const potPicker = (at, now) => { const list = shelf(now); return list.length < 2 ? [] : [select('Pot', list, list[0][0], (v) => act('repot', at, v))]; };
  function drawTrees() {
    const full = stored(e) >= capacity(e);
    card(`On the care bench: ${name(state.tree)}${heart(e.bench.keep)}`, 'This is the tree you water and trim. Hana waters the rest, but she will not trim them, and a tidy tree sells for more.', { color: potInfo(e.bench.pot)[1] })
      .append(button('Care for it', () => { panel.close(); work(); }), button(e.bench.keep ? 'Unfavorite' : 'Favorite', () => act('keep', 'bench')), ...potPicker('bench', e.bench));
    if (!e.rows.length) body.append(button(e.seeds.maple && e.pots.earth ? 'Plant your free maple' : 'Start planting', () => { seed = 'maple'; glaze = 'earth'; tab = TABS[1]; draw(); }, { main: true }));
    e.rows.forEach((row, i) => {
      const t = row.tree, coins = price(row), wait = Math.ceil(GROWN - ageOf(t));
      const actions = card(`${name(t)}${heart(row.keep)}`, [potInfo(row.pot)[0], `${plural(Math.floor(ageOf(t)), 'day')} old`, `${Math.round(t.health * 100)}% health`, row.site === null ? 'On a rack' : `In the garden: ${sites[row.site].name}`].join(' · '), { color: potInfo(row.pot)[1] });
      if (pending === row) { actions.append(button(`Yes, sell for ${coins}`, () => act('sell', i), { main: true }), button('Keep it', () => { pending = null; draw(); })); return; }
      actions.append(button('Move to bench', () => act('bench', i), { disabled: !canBench(state, i), title: canBench(state, i) ? '' : 'Free a storage space first' }), button(row.keep ? 'Unfavorite' : 'Favorite', () => act('keep', i), { disabled: row.site !== null && full }));
      if (row.keep) actions.append(select('Stands', [...(row.site !== null && full ? [] : [['', 'On a rack']]), ...sites.flatMap((s, k) => (e.rows.some((r) => r !== row && r.site === k) ? [] : [[String(k), s.name]]))], row.site === null ? '' : String(row.site), (v) => act('place', i, v === '' ? null : Number(v))));
      actions.append(...potPicker(i, row));
      if (!row.keep) actions.append(button(coins ? `Sell for ${coins}` : `Sells in ${plural(wait, 'day')}`, () => { pending = row; draw(); }, { disabled: !coins }));
    });
    if (e.racks < 4) card('Build a rack', `Three more storage spaces. Favorites standing in the garden do not use any.`).append(button(`Order one · ${rackCost(e)}`, () => { panel.close(); go('computer', 'Big things'); }));
  }
  function drawCraft() {
    const full = stored(e) >= capacity(e), clay = e.kiln ? 1 : 2, left = basketsLeft(state);
    const plant = card('Pot a seed', full ? 'Storage is full. Sell a tree, build a rack, or stand a favorite in the garden.' : 'Choose a seed and a pot from your shelf.');
    plant.append(select('Seed', Object.keys(prices).map((k) => [k, `${SPECIES[k].name} × ${e.seeds[k]}`]), seed, (v) => { seed = v; draw(); }), select('Pot', [...Object.keys(pots).map((k) => [k, `${pots[k][0]} × ${e.pots[k]}`]), ['gold', `Gold-mended bowl × ${e.bowls.length}`]], glaze, (v) => { glaze = v; draw(); }),
      button('Plant', () => act('plant', seed, glaze), { disabled: full || !e.seeds[seed] || !(glaze === 'gold' ? e.bowls.length : e.pots[glaze]), main: true }));
    card('Buy', 'Seeds, pots and a better kiln come from Niwa-Mart, on the computer in the shed.').append(button('Use the shed computer', () => { panel.close(); go('computer', 'Trees'); }));
    const gather = card('Gather', `Free, twice a garden day: one seed and a lump of clay. ${left ? `${plural(left, 'basket')} left today.` : 'The baskets are empty until tomorrow.'} Pine seed is always on the ground. Maple and cherry seed come from your own trees once they are ${SEEDS_AT} days old.`);
    for (const k of Object.keys(prices)) gather.append(button(`${SPECIES[k].name} seed + clay`, () => { seed = k; act('gather', k); }, { disabled: !left || !canSeed(state, k) }));
    const make = card(`Make a pot · ${e.clay} clay`, `Each pot takes ${clay} clay.${e.kiln ? '' : ' A better kiln halves that.'}`);
    for (const [k, [label]] of Object.entries(pots)) make.append(button(`Make ${label}`, () => { glaze = k; act('make', k); }, { disabled: e.clay < clay }));
  }
  function drawCrafts() {
    const left = fullPriceLeft(state), trees = [['bench', `${name(state.tree)}, on the bench`, e.bench, state.tree], ...e.rows.map((r, i) => [i, `${name(r.tree)}, ${r.site === null ? 'on a rack' : sites[r.site].name.toLowerCase()}`, r, r.tree])].filter(([, , at, t]) => at.pot !== 'gold' && t.alive);
    card(`Gold-mended bowls · ${e.bowls.length}`, `Sell one as it is for ${BOWL_PRICE}, or plant a tree in it. A healthy, tidy tree in a gold bowl sells for up to 100 coins more. Or keep it for your favorite.`, { color: potInfo('gold')[1] })
      .append(button(e.kits ? 'Mend a bowl' : 'Kintsugi table', () => { panel.close(); go('kintsugi'); }, { main: e.kits > 0 && !e.bowls.length }));
    for (const seed of e.bowls) { const box = el('div', 'estate-actions stock'); box.append(el('span', '', 'Gold-mended bowl'), button(`Sell · ${BOWL_PRICE}`, () => act('sellbowl', seed))); if (trees.length) box.append(select('Use for', [['', 'Choose a tree'], ...trees.map(([k, label, , t]) => [String(k), `${label} (+${goldBonus(t)})`])], '', (v) => v && act('repot', v === 'bench' ? v : Number(v), 'gold', seed))); body.append(box); }
    card(`Mending kits · ${e.kits}`, `An old bowl, lacquer and gold powder: enough for one bowl. ${kitToday(state) ? 'Niwa-Mart has one today.' : 'Niwa-Mart has another tomorrow.'}`).append(button(`Order supplies`, () => { panel.close(); go('computer', 'Crafts'); }));
    card(`Folded paper · ${e.works.length}`, `The shop pays full price for three pieces a day, then half. ${left ? `${left} left at full price today.` : 'Half price until tomorrow.'} Printed and large pieces earn more.`).append(button('Fold paper', () => { panel.close(); go('origami'); }), el('span', 'fine', `${plural(e.paper, 'sheet')} left`));
    card(`Shaped fruit · ${e.fruits.length}`, 'Grown in molds. A square watermelon sells for 70.').append(button('Fruit garden', () => { panel.close(); go('patch'); }));
    const piles = new Map(); e.works.forEach((w, i) => { const key = `${w.model}|${w.design}|${w.size}`; if (!piles.has(key)) piles.set(key, { w, at: [] }); piles.get(key).at.push(i); });
    for (const { w, at } of piles.values()) { const box = el('div', 'estate-actions stock'); box.append(el('span', '', `${MODELS[w.model].en}${at.length > 1 ? ` × ${at.length}` : ''}`), el('span', 'fine', `${DESIGNS[w.design].name}, ${SIZES[w.size].name.toLowerCase()}`), button(`Sell · ${workPrice(state, w)}`, () => act('sellwork', at.at(-1)))); body.append(box); }
  }
  function drawDeed() {
    card('The deed of 1694', '“To whoever must read this aloud to my family: speak slowly. They will interrupt. I, Sōbei, leave my garden to the person who:');
    body.lastElementChild.classList.add('scroll'); const list = el('ol', 'deed'); for (const line of ['has made the world a happier place, honorably, and without bringing it up at dinner;', 'has the skill to trim one branch, and the patience to put the scissors down;', 'can keep a calm mind in a room full of my relatives.']) list.append(el('li', '', line));
    body.lastElementChild.append(list, el('p', '', 'If nobody in the family will do, and I have met the family, look further.”'), el('p', '', 'They looked further for over three hundred years, and found you. Nobody in the family has heard of you. Nobody can work out where your name is from. You now own one garden, the last few coins of a fortune, and several relatives you did not order. From here on, the trees must pay for it.'));
    card(e.seal ? 'The family seal is yours' : 'Sōbei’s last condition', e.seal ? 'You did everything he asked. Nobody can take the garden from you now, however loudly they shout at the gate.' : '“Sell three trees you raised. Build a rack with what they earn. Keep two you could have sold, and stand them where a guest will see them.”');
    const goals = el('div', 'meters'); for (const [label, have, goal] of [['Sold', e.sold, 3], ['Racks', e.racks, 1], ['On show', shown(e), 2]]) { const n = e.seal ? goal : Math.min(have, goal); goals.append(meter(label, n / goal, `${n} / ${goal}`)); } body.lastElementChild.append(goals);
    card('The family', e.visits ? `${plural(e.visits, 'visit')} so far, all of them angry. You have won ${plural(e.won, 'dare')}.` : 'They have not come to the gate yet. They are still trying to find out who you are.');
  }
  where = places(); sync();
  return { open(page) { pending = null; if (TABS.includes(page)) tab = page; draw(); }, season, sync };
}
