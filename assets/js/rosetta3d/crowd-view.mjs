/* rosetta3d/crowd-view.mjs: draws the people of a level, and what they say over their heads.
 *
 *   const crowd = createCrowdView(kit, stage, modelUrl);
 *   crowd.draw(people, dt, { alpha, ground });   // people.list from people.mjs, or standing(level) while building
 *   crowd.speak(id, 'Hello!');
 *
 * Everyone is the practice dummy, loaded once from the network and unpacked once per person, then dressed: the bone that moves a
 * corner of the mesh most says whether it is skin, shirt, trousers or shoe. Figures are kept and reused between levels.
 */
import { loadCharacter } from './character.mjs';

const SKIN = ['#8d5a3b', '#e0ac85', '#c68a5f', '#5f3b28', '#f0c9a6'], TROUSERS = '#3b4450', SHOES = '#23262b';
const PART = [[/head|neck|hand|palm|finger|thumb|wrist/i, 'skin'], [/foot|toe|ankle/i, 'shoes'], [/leg|thigh|shin|calf|hip/i, 'trousers']];
const hash = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const STILL = { idle: { state: 'idle', speed: 0, vel: [0, 0, 0], grounded: true, crouched: false, landings: 0 } };

/* People as they stand while a level is being built. */
export const standing = (level) => (level.people || []).map((data) => ({ id: data.id, data, away: false, still: true, body: { ...STILL.idle, pos: data.pos, yaw: data.yaw * Math.PI / 180, config: { walkSpeed: data.walk, runSpeed: data.run } } }));

/* Skin, shirt, trousers and shoes for one figure. Its meshes need materials with vertexColors. */
export function dressMeshes(THREE, meshes, { id, color }) {
  const paint = Object.fromEntries(Object.entries({ skin: SKIN[hash(id) % SKIN.length], shoes: SHOES, trousers: TROUSERS, shirt: color }).map(([k, v]) => [k, new THREE.Color(v)]));
  for (const { geometry, skeleton } of meshes) {
    const { skinIndex, skinWeight, position } = geometry.attributes, colors = new Float32Array(position.count * 3);
    const parts = skeleton.bones.map((b) => PART.find(([p]) => p.test(b.name))?.[1] || 'shirt');
    for (let i = 0; i < position.count; i++) { let best = 0; for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k; paint[parts[skinIndex.getComponent(i, best)]].toArray(colors, i * 3); }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
}
/* Unpacked figures share materials, so each gets its own before it is painted. */
export function clothe(THREE, model, look) {
  const meshes = [];
  model.root.traverse((o) => { if (o.isSkinnedMesh) { o.material = o.material.clone(); Object.assign(o.material, { vertexColors: true, roughness: 0.85 }); o.material.color.set('#ffffff'); meshes.push(o); } });
  if (look) dressMeshes(THREE, meshes, look);
  return meshes;
}

export function createCrowdView(kit, stage, url) {
  const { THREE } = kit, root = new THREE.Group(), figures = [], spoken = new Map(); stage.add(root);
  let bytes = null, busy = false, broken = false;

  async function another() {
    if (busy || broken) return; busy = true;
    try {
      bytes ||= await fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Uint8Array(b));
      const model = await loadCharacter(kit, bytes), meshes = clothe(THREE, model);
      model.root.visible = false; root.add(model.root); figures.push({ model, meshes, id: null });
    } catch (error) { console.error(error); broken = true; } finally { busy = false; }
  }
  function dress(f, data) {
    const look = `${data.id}|${data.color}`; if (f.look === look) return; f.look = look;
    dressMeshes(THREE, f.meshes, data);
  }

  /* A line of speech: a sign over the head for a few seconds. */
  function bubble() {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })); sprite.renderOrder = 8; sprite.scale.set(2.6, 0.65, 1); root.add(sprite);
    return { canvas, texture, sprite, left: 0 };
  }
  function speak(id, text) {
    if (!spoken.has(id)) spoken.set(id, bubble());
    const b = spoken.get(id), g = b.canvas.getContext('2d'); b.left = Math.min(7, 2 + text.length * 0.07);
    g.clearRect(0, 0, 512, 128); let px = 42, lines; g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `600 ${px}px system-ui, sans-serif`; lines = ['']; for (const w of text.split(' ')) { const now = `${lines.at(-1)} ${w}`.trim(); if (lines.at(-1) && g.measureText(now).width > 450) lines.push(w); else lines[lines.length - 1] = now; } px -= 2; } while (px > 16 && (lines.length > 2 || lines.some((l) => g.measureText(l).width > 470)));
    const wide = Math.min(504, Math.max(...lines.map((l) => g.measureText(l).width)) + 44), tall = lines.length > 1 ? 112 : 72, y = 58 - tall / 2;
    g.fillStyle = '#fff'; g.strokeStyle = '#17212b'; g.lineWidth = 4; g.beginPath(); g.roundRect(256 - wide / 2, Math.max(2, y), wide, tall, 20); g.fill(); g.stroke();
    g.fillStyle = '#17212b'; lines.forEach((l, i) => g.fillText(l, 256, Math.max(2, y) + tall / 2 + (i - (lines.length - 1) / 2) * (px + 6)));
    b.texture.needsUpdate = true;
  }
  const quiet = () => { for (const b of spoken.values()) { b.left = 0; b.sprite.visible = false; } };

  return {
    speak, quiet, get ready() { return figures.length; },
    draw(people, dt, { alpha = 1, ground, eye } = {}) {
      if (people.length > figures.length) another();
      const live = new Map(people.map((p) => [p.id, p]));
      for (const f of figures) if (f.id && !live.has(f.id)) { f.id = null; f.model.root.visible = false; }
      for (const p of people) {
        const f = figures.find((o) => o.id === p.id) || figures.find((o) => !o.id), { body, prev } = p, b = spoken.get(p.id);
        const at = body.pos.map((v, i) => (prev ? prev[i] + (v - prev[i]) * alpha : v));
        if (b) { b.left -= dt; b.sprite.visible = b.left > 0 && !p.away && !p.still; b.sprite.position.set(at[0], at[1] + p.data.height + 0.5, at[2]); }
        if (!f) continue;
        if (f.id !== p.id) { f.id = p.id; f.y = null; }
        const { model } = f; model.root.visible = !p.away; if (p.away) { f.y = null; continue; }
        dress(f, p.data); if (f.height !== p.data.height) model.setHeight(f.height = p.data.height);
        // Stairs are climbed a step at a time, so ease the height for the eye only.
        f.y = f.y === null || p.still || !body.grounded || Math.abs(at[1] - f.y) > 0.6 ? at[1] : f.y + (at[1] - f.y) * (1 - Math.exp(-22 * dt));
        model.root.position.set(at[0], f.y, at[2]); model.root.rotation.y = body.yaw;
        const close = !eye || Math.hypot(at[0] - eye[0], at[2] - eye[2]) < 14;   // nobody can see the feet of someone farther off
        model.update(dt, body, { ground: close && !p.still ? ground : null });
      }
      for (const [id, b] of spoken) if (!live.has(id)) b.sprite.visible = false;
    },
  };
}
