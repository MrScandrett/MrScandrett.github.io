/* stations/computer.mjs: the shed's desktop computer, from 2003. Everything you buy comes through it. The rules are in estate.mjs. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { SPECIES } from '../bonsai.mjs';
import { DESIGNS, KILN_COST, KIT_COST, PACK, PAPER_COST, POT_COST, kitToday, pots, prices, rackCost } from '../estate.mjs';
import { CROPS, SPOOL, SPOOL_COST } from '../fruit.mjs';
import { DESK, KURA } from '../level.mjs';
import { builder, paint } from '../materials.mjs';
import { button, el } from '../ui.mjs';

const TAU = Math.PI * 2, W = 480, H = 360;
/* [action, key, name, character, price, what it says, how many you have] */
const PAGES = {
  Trees: (e) => [
    ...Object.entries({ pine: 'One seed. Patience not included.', maple: 'Turns red in autumn. Your relatives are red all year.', cherry: 'Flowers for one week. Worth it.' }).map(([k, text]) => ['seed', k, `${SPECIES[k].name} seed`, { pine: '松', maple: '楓', cherry: '桜' }[k], prices[k], text, e.seeds[k]]),
    ...Object.entries({ earth: 'Brown. Goes with trees, which are also brown.', jade: 'Green and very calm. Do not drop.', blue: 'Our most photographed pot. One photo.' }).map(([k, text]) => ['pot', k, `${pots[k][0]} pot`, '鉢', POT_COST, text, e.pots[k]]),
  ],
  Crafts: (e, state) => [
    ['paper', undefined, `Washi, ${PACK} sheets`, '紙', PAPER_COST, 'For folding. Not for the printer. Please stop asking.', e.paper],
    ['kit', undefined, 'Mending kit', '継', KIT_COST, kitToday(state) ? 'Old bowl, lacquer, gold powder. The bowl is not broken yet. That part is you.' : 'Sold out until tomorrow. We only had the one.', e.kits, kitToday(state)],
    ...Object.entries(DESIGNS).filter(([, d]) => d.cost).map(([k, d]) => ['design', k, `${d.name} woodblock`, '版', d.cost, e.designs.includes(k) ? 'You own this one.' : 'For patterned paper. Buy once, print for ever.', e.designs.includes(k) ? 1 : 0, !e.designs.includes(k)]),
  ],
  'Fruit lab': (e) => [
    ...Object.entries({ suika: 'Grows round unless you argue with it.', kyuri: 'Ready in two days. In a hurry, like Cousin Ren.', meron: 'A luxury gift. Arrives as a seed.' }).map(([k, text]) => ['fruitseed', k, `${CROPS[k].name} seed`, '種', CROPS[k].cost, text, e.fruitSeeds[k]]),
    ['filament', undefined, 'Clear filament', '糸', SPOOL_COST, `Enough to print ${SPOOL} fruit molds. Looks like noodles. Is not noodles.`, e.filament],
  ],
  'Big things': (e) => [
    ['rack', undefined, 'Tree rack', '棚', rackCost(e), e.racks < 4 ? 'Three more storage spaces. Flat-pack, with one screw left over.' : 'You have all four. The shed is full of screws.', e.racks, e.racks < 4],
    ['kiln', undefined, 'Better kiln', '窯', KILN_COST, e.kiln ? 'Yours. Still warm.' : 'Each pot takes half the clay. Delivered by a very strong pigeon.', e.kiln ? 1 : 0, !e.kiln],
  ],
};
const DIALS = ['Dialing Niwa-Net…', 'Hana is on the phone. Asking her to hang up…', 'Connected at 56,000 bps. Nearly as fast as walking.'];
const THANKS = ['Order confirmed. It was already behind you.', 'Order confirmed. Shipping took 0 days. We do not know how either.', 'Order confirmed. The pigeon is on its way back.', 'Order confirmed. Please do not reply to this computer.'];
const TIPS = ['It looks like you are buying a tree. Would you like help being patient?', 'Tip: you can speed this computer up by going outside.', 'You have 1 new message. It is from Aunt Chiyo. It is all capitals.', 'Updates are ready. They have been ready since 2004.'];

export function createComputer(app) {
  const [dx, dy, dz] = DESK, rig = new THREE.Group(), plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), b = builder(rig); rig.position.set(dx, dy, dz + 0.06); app.scene.add(rig);
  // The monitor is as deep as it is wide. The plastic was white once.
  b.box(plastic, [0, 0.02, 0.06], [0.28, 0.04, 0.26], '#cdbf98'); b.box(plastic, [0, 0.255, 0], [0.5, 0.42, 0.1], '#ddd0aa'); b.box(plastic, [0, 0.25, 0.15], [0.4, 0.34, 0.24], '#cfc19a'); b.box(plastic, [0, 0.265, -0.052], [0.42, 0.32, 0.01], '#4a4536'); for (let i = 0; i < 5; i++) b.box(plastic, [0, 0.425, 0.08 + i * 0.035], [0.3, 0.004, 0.012], '#8d8262');
  b.box(plastic, [-0.45, 0.22, 0.05], [0.19, 0.44, 0.42], '#ddd0aa'); b.box(plastic, [-0.45, 0.37, -0.163], [0.15, 0.035, 0.01], '#c4b78f'); b.box(plastic, [-0.45, 0.31, -0.163], [0.1, 0.02, 0.01], '#4a4536'); b.box(plastic, [-0.45, 0.12, -0.163], [0.13, 0.1, 0.006], '#b9ac85');
  b.box(plastic, [0.02, 0.014, -0.25], [0.44, 0.026, 0.15], '#ddd0aa'); for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) b.box(plastic, [-0.18 + i * 0.033, 0.032, -0.3 + j * 0.033], [0.027, 0.012, 0.027], i * 7 + j === 30 ? '#c9473a' : '#f1e8cd'); b.box(plastic, [-0.34, 0.004, -0.25], [0.18, 0.005, 0.16], '#2f6f8f'); b.add(plastic, new THREE.SphereGeometry(1, 16, 10), { at: [-0.34, 0.012, -0.25], size: [0.032, 0.022, 0.05], color: '#ddd0aa' });
  for (const s of [0.38]) { b.box(plastic, [s, 0.11, 0], [0.1, 0.22, 0.12], '#ddd0aa'); b.rod(plastic, [s, 0.13, -0.062], 0.035, 0.006, '#4a4536', [Math.PI / 2, 0, 0]); } b.box(plastic, [0.19, 0.44, -0.056], [0.07, 0.05, 0.003], '#f3dc6b', [0, 0, 0.12]); b.done();
  const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; const g = sheet.getContext('2d'), tex = new THREE.CanvasTexture(sheet); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const glass = new THREE.PlaneGeometry(0.4, 0.3, 16, 12); { const p = glass.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.016 - (p.getX(i) ** 2 + p.getY(i) ** 2) * 0.25); } const screen = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.rotation.y = Math.PI; screen.position.set(0, 0.265, -0.058); rig.add(screen);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: '#5dff7a', toneMapped: false })); led.position.set(-0.4, 0.25, -0.168); rig.add(led);

  /* Two things that are not from 2003: a tree made of light, and a vacuum cleaner that found inner peace. */
  const holo = new THREE.Group(), line = new THREE.MeshBasicMaterial({ color: '#7fe9ff', wireframe: true, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }); holo.position.set(KURA.x + 0.05, KURA.floor + 0.62, KURA.z + 1.05); app.scene.add(holo);
  { const path = new THREE.CatmullRomCurve3([[0, 0, 0], [0.06, 0.1, 0], [-0.04, 0.2, 0.03], [0.02, 0.33, 0]].map((p) => new THREE.Vector3(...p))); holo.add(new THREE.Mesh(new THREE.TubeGeometry(path, 14, 0.018, 7), line)); for (const [x, y, z, r] of [[-0.11, 0.18, 0.02, 0.1], [0.12, 0.25, -0.03, 0.09], [0.01, 0.37, 0, 0.12]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), line); m.scale.y = 0.45; m.position.set(x, y, z); holo.add(m); } const stand = new THREE.Group(), s = builder(stand); s.rod(plastic, [0, -0.31, 0], 0.13, 0.62, '#e6eaee'); s.rod(plastic, [0, -0.005, 0], 0.16, 0.03, '#4a515a'); s.done(); stand.position.copy(holo.position); app.scene.add(stand); }
  const monk = new THREE.Group(), mb = builder(monk); mb.rod(plastic, [0, 0.045, 0], 0.16, 0.07, '#3a4048'); mb.rod(plastic, [0, 0.085, 0], 0.12, 0.012, '#dfe5ea'); mb.add(plastic, new THREE.ConeGeometry(0.15, 0.08, 24), { at: [0, 0.14, 0], color: '#d9b978' }); mb.done(); app.scene.add(monk);

  let page = 'Trees', online = false, dial = -1, wait = 0, prize = 'new', status = 'Done', hits = 417, tip = 0, ui = null, tick = 0, clock = 0, open = false, drawn = '';
  const hill = paint(W, H, (c) => { const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#3f86dd'); sky.addColorStop(0.7, '#cfe6fb'); c.fillStyle = sky; c.fillRect(0, 0, W, H); c.fillStyle = '#7f9fc9'; c.beginPath(); c.moveTo(90, 250); c.lineTo(215, 110); c.lineTo(255, 110); c.lineTo(390, 250); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(188, 140); c.lineTo(215, 110); c.lineTo(255, 110); c.lineTo(286, 141); c.lineTo(262, 134); c.lineTo(238, 150); c.lineTo(214, 133); c.fill(); c.fillStyle = '#5fae3c'; c.beginPath(); c.ellipse(140, 400, 380, 170, 0.08, 0, TAU); c.fill(); c.fillStyle = '#7cc650'; c.beginPath(); c.ellipse(430, 420, 330, 160, -0.1, 0, TAU); c.fill(); }).image;
  const box = (x, y, w, h, title) => { g.fillStyle = '#ece9d8'; g.fillRect(x, y, w, h); g.fillStyle = '#1550c8'; g.fillRect(x, y, w, 24); g.fillStyle = '#d8442c'; g.fillRect(x + w - 21, y + 4, 16, 16); g.fillStyle = '#fff'; g.font = '700 14px Tahoma, Verdana, sans-serif'; g.fillText(title, x + 8, y + 17); g.fillText('×', x + w - 17, y + 17); g.strokeStyle = '#1550c8'; g.lineWidth = 2; g.strokeRect(x, y, w, h); };
  function paintScreen() {
    const near = app.camera.position.distanceTo(rig.position) < 9; if (!near) return; const live = open && (online || dial >= 0), key = live ? `${online}${dial}${page}${app.state.estate.coins}${status}` : `s${Math.floor(clock * 8)}`; if (key === drawn) return; drawn = key;
    if (!live) { g.fillStyle = '#02040c'; g.fillRect(0, 0, W, H); const fold = (v, n) => { const k = v % (2 * n); return k > n ? 2 * n - k : k; }, t = app.calm.matches ? 3 : clock; g.fillStyle = `hsl(${Math.floor(t * 9) % 360} 85% 65%)`; g.font = '600 88px "Hiragino Mincho ProN", "Yu Mincho", serif'; g.fillText('庭', fold(t * 46, W - 90), 84 + fold(t * 31, H - 96)); }
    else {
      g.drawImage(hill, 0, 0, W, H); g.fillStyle = '#1a56c4'; g.fillRect(0, H - 26, W, 26); g.fillStyle = '#3f9a35'; g.fillRect(0, H - 26, 74, 26); g.fillStyle = '#fff'; g.font = 'italic 700 15px Tahoma, Verdana, sans-serif'; g.fillText('begin', 16, H - 8); g.font = '13px Tahoma, Verdana, sans-serif'; g.fillText('2003', W - 42, H - 8);
      if (!online) { box(90, 110, 300, 120, 'Niwa-Net'); g.fillStyle = '#222'; g.font = '13px Tahoma, Verdana, sans-serif'; DIALS[dial].split(/(?<=[.…]) /).forEach((l, i) => g.fillText(l, 104, 156 + i * 18)); for (let i = 0; i < 3; i++) { g.fillStyle = i <= dial ? '#3f9a35' : '#bdb9a6'; g.fillRect(104 + i * 92, 188, 86, 18); } }
      else { box(24, 16, W - 48, H - 62, 'NIWA-MART ONLINE'); g.fillStyle = '#fffbe6'; g.fillRect(30, 46, W - 60, H - 98); g.fillStyle = '#c81e5b'; g.font = '700 30px "Comic Sans MS", "Chalkboard SE", cursive'; g.textAlign = 'center'; g.fillText('★ Niwa-Mart ★', W / 2, 86); g.fillStyle = '#123c9c'; g.font = '700 18px "Comic Sans MS", "Chalkboard SE", cursive'; g.fillText(page, W / 2, 116); g.font = '52px "Hiragino Mincho ProN", "Yu Mincho", serif'; PAGES[page](app.state.estate, app.state).slice(0, 6).forEach((it, i, all) => { const x = W / 2 + (i - (all.length - 1) / 2) * 66; g.fillStyle = '#fff'; g.fillRect(x - 29, 138, 58, 66); g.strokeStyle = '#c9b46a'; g.strokeRect(x - 29, 138, 58, 66); g.fillStyle = '#2b6b34'; g.fillText(it[3], x, 190); }); g.fillStyle = '#333'; g.font = '14px Tahoma, Verdana, sans-serif'; g.fillText(`You have ${app.state.estate.coins} coins`, W / 2, 238); g.fillText(status.slice(0, 54), W / 2, 264); g.textAlign = 'left'; }
    }
    tex.needsUpdate = true;
  }
  function connect() { online = true; dial = -1; status = 'Done'; hits++; app.audio.chime([6, 8]); ui?.(); }
  const shopFor = (e) => PAGES[page](e, app.state).map(([action, key, name, sign, cost, text, have, can = true]) => {
    const row = el('article', 'item'), pic = el('span', 'item-pic', sign), info = el('div'), buy = button(can ? `Buy · ${cost}` : 'Sold out', () => { if (!app.trade(action, key)) return; status = THANKS[(hits + e.coins) % THANKS.length]; app.say(status); ui(); }, { disabled: !can || e.coins < cost, title: !can || e.coins >= cost ? '' : 'You need more coins' }); pic.lang = 'ja'; pic.setAttribute('aria-hidden', 'true'); buy.setAttribute('aria-label', `${can ? 'Buy' : 'Sold out:'} ${name}${can ? `, ${cost} coins` : ''}`); buy.dataset.key = action + key;
    info.append(el('h4', '', name), el('p', '', text), el('small', '', `You have ${have}`)); row.append(pic, info, buy); return row;
  });
  return {
    id: 'computer', title: 'Shed computer', jp: '電脳',
    topic(name) { if (PAGES[name]) page = name; }, get online() { return online; }, connect,
    view: () => ({ eye: [dx + 0.12, dy + 0.38, dz - 1.1], look: [dx, dy + 0.235, dz], fit: [0.78, 0.52] }),
    open(body) {
      open = true; if (!online && dial < 0) { dial = 0; wait = 1.1; app.audio.modem(); } if (app.calm.matches) connect();
      ui = () => {
        if (!body.isConnected) return; const e = app.state.estate, focused = body.contains(document.activeElement) ? document.activeElement.dataset.key : null, win = el('div', 'xp'), bar = el('p', 'xp-bar'); bar.append(el('b', '', online ? 'Niwa-Mart Online' : 'Niwa-Net'), el('span', '', '_ □ ×')); bar.lastChild.setAttribute('aria-hidden', 'true'); win.append(bar);
        if (!online) { const load = el('div', 'xp-page'); load.append(el('p', '', DIALS[dial]), el('progress')); load.lastChild.max = 3; load.lastChild.value = dial + 1; load.lastChild.setAttribute('aria-label', 'Connecting'); load.append(button('Use the good internet instead', connect)); win.append(load); body.replaceChildren(win); return; }
        const site = el('div', 'xp-page'), tabs = el('div', 'xp-tabs'); site.append(el('h3', '', '★ Niwa-Mart ★'), el('p', 'xp-small', 'Best viewed in 800 × 600, with tea.'), el('p', 'xp-coins', `Your purse: ${e.coins} coins`));
        if (prize) { const ad = el('div', 'xp-ad'); ad.append(el('b', '', prize === 'new' ? 'CONGRATULATIONS! You are visitor number 1,000,000! You have won a GARDEN!' : 'Our records say you already have one. We are sorry about your relatives.'), button(prize === 'new' ? 'Claim my garden' : 'Close', () => { prize = prize === 'new' ? 'claimed' : null; ui(); })); ad.lastChild.dataset.key = 'ad'; site.append(ad); }
        for (const name of Object.keys(PAGES)) { const t = button(name, () => { page = name; tip++; status = 'Done'; ui(); }, { pressed: name === page }); t.dataset.key = `tab${name}`; tabs.append(t); } site.append(tabs, ...shopFor(e));
        const help = el('p', 'xp-tip'); help.append(el('b', '', 'Chokki the Scissors: '), TIPS[tip % TIPS.length]); site.append(help, el('p', 'xp-small', `★☆☆☆☆ “I ordered a seed. It was a seed.” Uncle Isao`), el('p', 'xp-small', `You are visitor ${String(hits).padStart(7, '0')}. This page is under construction. It always will be.`)); win.append(site, el('p', 'xp-status', status)); body.replaceChildren(win); if (focused) body.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
      }; ui(); app.say('');
    },
    close() { open = false; ui = null; if (!online) dial = -1; },
    step(dt, active, time) {
      clock = time; holo.rotation.y = app.calm.matches ? 0.6 : time * 0.5; line.opacity = 0.5 + 0.08 * Math.sin(time * 7); const a = app.calm.matches ? 1 : time * 0.32; monk.position.set(KURA.x + Math.cos(a) * 0.75, KURA.floor + 0.025, KURA.z - 0.55 + Math.sin(a) * 0.5); monk.rotation.y = -a;
      if (open && !online && dial >= 0) { wait -= dt; if (wait <= 0) { dial++; wait = 1.1; if (dial > 2) connect(); else ui?.(); } } tick -= dt; if (tick <= 0) { tick = 0.12; led.visible = !active || Math.random() > 0.3; paintScreen(); }
    },
  };
}
