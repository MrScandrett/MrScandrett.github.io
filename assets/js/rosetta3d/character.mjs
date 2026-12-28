/* rosetta3d/character.mjs: turns a GLB into something playable.
 *
 *   const model = await loadCharacter(kit, bytes);      // kit: { THREE, GLTFLoader, DRACOLoader, MeshoptDecoder }
 *   scene.add(model.root); model.setHeight(1.7);
 *   model.update(dt, player, { ground });               // poses it to match the controller
 *   model.setSlots({ walk: 'Zombie Walk', jump: '' });  // choose clips by name; '' = none, missing = automatic
 *
 * animation-graph.mjs decides what plays; this file measures the clips, poses the bones and plants the feet.
 * Clips are found by name (Idle, Walk, Run, Jump, in any app's spelling). A character from the Character
 * Studio marks its bones with `canonical` names, so a missing walk or run is generated for it.
 * Any other model without clips still plays: it hops along as one piece.
 */

import { ANIM_DEFAULTS, SLOTS, createGraph, strideOf } from './animation-graph.mjs';
import { reach, turnWorld } from './foot-ik.mjs';

const NAMES = {
  idle: [/(^|[^a-z])(idle|breathing|stand(ing)?)([^a-z]|$)/i, /jump|crouch|sneak/i],
  walk: [/(^|[^a-z])walk(ing|_?cycle|_?loop)?([^a-z]|$)/i, /crouch|sneak/i],
  run: [/(^|[^a-z])(run(ning)?|sprint(ing)?|jog(ging)?)([^a-z]|$)/i, /jump|crouch/i],
  jump: [/(^|[^a-z])jump(ing)?([^a-z]|$)/i, /idle|loop|land|fall/i],
  fall: [/(^|[^a-z])(fall(ing)?|jump (idle|loop)|airborne)([^a-z]|$)/i, /land|death|dead/i],
  land: [/(^|[^a-z])land(ing)?([^a-z]|$)/i],
  crouch: [/(^|[^a-z])crouch(ing|ed)?([^a-z]|$)/i, /walk|run|forward/i],
  crouchWalk: [/(^|[^a-z])((crouch|sneak)[a-z]* (walk|forward)|sneak(ing)?|walk[a-z]* crouch)/i],
  swim: [/(^|[^a-z])(swim(ming)?|tread(ing)?)([^a-z]|$)/i],
  action: [/(^|[^a-z])(punch|wave|waving|attack|slash|kick|throw|dance|cheer|interact)([^a-z]|$)/i, /jump|run|walk/i],
};
// "Armature|Walk", "Jump_Idle" and "SlowRun" all reduce to plain words.
export const clipWords = (name) => name.split('|').pop().replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\d.]+/g, ' ').trim();

/* { idle, walk, run, jump, … } → clip or undefined. The shortest matching name wins: "Walk" over "Walk_Left_Injured". */
export function pickClips(clips) {
  const out = {};
  for (const [slot, [yes, no]] of Object.entries(NAMES)) {
    out[slot] = clips.filter((c) => c.duration > 0 && yes.test(clipWords(c.name)) && !no?.test(clipWords(c.name)))
      .sort((a, b) => clipWords(a.name).length - clipWords(b.name).length)[0];
  }
  return out;
}

/* A clip that carries the body forward would fight the controller, so take out steady travel (not the bob).
   Jump clips lose all root movement: the controller decides how high the character goes. */
export function inPlace(clip, dropRoot = false) {
  const out = clip.clone();
  out.tracks = out.tracks.filter((track) => {
    if (!track.name.endsWith('.position')) return true;
    if (dropRoot && /(hips|pelvis|root|armature)[^.]*\.position$/i.test(track.name)) return false;
    const { times, values } = track, last = times.length - 1, span = times[last] - times[0];
    if (span <= 0) return true;
    const travel = [0, 1, 2].map((k) => values[last * 3 + k] - values[k]);
    for (let i = 0; i <= last; i++) for (let k = 0; k < 3; k++) values[i * 3 + k] -= travel[k] * (times[i] - times[0]) / span;
    return true;
  });
  return out;
}

/* A walk or run for Character Studio skeletons, whose bones all rest unrotated. Angles in radians, + is backwards for a leg. */
export function gaitClip(THREE, name, bones, g) {
  const times = [0, 0.25, 0.5, 0.75, 1].map((t) => t * g.duration);
  const tracks = [];
  const add = (canonical, xs, ys) => {
    const bone = bones.get(canonical);
    if (!bone) return;
    const values = xs.flatMap((x, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, ys ? ys[i] : 0, 0)).toArray());
    tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values));
  };
  const leg = [-g.swing, 0, g.swing * 0.85, -g.lift, -g.swing], knee = [0.1, 0.25, g.push, g.knee, 0.1];
  const arm = [g.arm, 0, -g.arm, 0, g.arm], half = (xs) => [xs[2], xs[3], xs[0], xs[1], xs[2]];
  add('LeftThigh', leg); add('RightThigh', half(leg));
  add('LeftShin', knee); add('RightShin', half(knee));
  add('LeftUpperArm', arm); add('RightUpperArm', half(arm));
  add('LeftForearm', Array(5).fill(-g.elbow)); add('RightForearm', Array(5).fill(-g.elbow));
  add('Spine', Array(5).fill(g.lean), [-0.08, 0, 0.08, 0, -0.08]);
  add('Cape', [g.lean, g.lean * 3 + 0.1, g.lean, g.lean * 3 + 0.1, g.lean]);
  add('Tail', Array(5).fill(0), [0.25, 0, -0.25, 0, 0.25]);
  return new THREE.AnimationClip(name, g.duration, tracks);
}
export const GAITS = {
  walk: { duration: 1.1, swing: 0.45, lift: 0.1, knee: 0.6, push: 0.15, arm: 0.36, elbow: 0.25, lean: 0.04 },
  run: { duration: 0.68, swing: 0.8, lift: 0.45, knee: 1.5, push: 0.35, arm: 0.75, elbow: 1.25, lean: 0.2 },
};
function jumpPose(THREE, bones) {
  const tracks = [];
  const add = (canonical, x, z = 0) => {
    const bone = bones.get(canonical);
    if (bone) tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, [0, 0.12, 0.6], [0, 1, 0.6].flatMap((s) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * s, 0, z * s)).toArray())));
  };
  add('LeftThigh', -0.9); add('LeftShin', 1.1); add('RightThigh', 0.15); add('RightShin', 0.7);
  add('LeftUpperArm', -0.5, 0.6); add('RightUpperArm', -0.5, -0.6); add('LeftForearm', -0.5); add('RightForearm', -0.5);
  return new THREE.AnimationClip('Jump', 0.6, tracks);
}
export async function loadCharacter(kit, bytes, { slots = {}, settings = { ...ANIM_DEFAULTS } } = {}) {
  const { THREE, GLTFLoader } = kit;
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'glTF') throw new Error('It is not a GLB file, or it is damaged. Export it again as glTF Binary (.glb).');
  // Files come from anywhere, so one may not make this page fetch other addresses: only data packed inside it loads.
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => (/^(blob:|data:)/.test(url) ? url : 'data:,'));
  const loader = new GLTFLoader(manager);
  loader.setMeshoptDecoder(kit.MeshoptDecoder);
  const decoder = new THREE.LoadingManager();
  const embedded = globalThis.studioPlayer?.decoder;
  if (embedded) decoder.setURLModifier(name => embedded[name]);
  const draco = new kit.DRACOLoader(decoder);
  if (!embedded) draco.setDecoderPath(new URL('../../vendor/draco/', import.meta.url).href);
  loader.setDRACOLoader(draco);
  let gltf;
  try {
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    gltf = await loader.parseAsync(buffer, '');
  } finally { draco.dispose(); }

  const root = new THREE.Group(), turn = new THREE.Group(), body = gltf.scene;
  root.add(turn); turn.add(body);
  const bones = new Map();
  let triangles = 0, meshes = 0, feet = [];
  body.traverse((o) => {
    if (o.isBone && o.userData.canonical) bones.set(o.userData.canonical, o.name);
    if (/foot|ankle/i.test(o.name) && !o.isMesh) feet.push(o);
    if (o.isLight || o.isCamera) o.visible = false;
    if (!o.isMesh) return;
    meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    o.castShadow = o.receiveShadow = true;
    if (o.isSkinnedMesh) o.frustumCulled = false;
  });
  if (!meshes) throw new Error('That file has no 3D mesh in it.');

  const library = gltf.animations.filter((c) => c.duration > 0), found = pickClips(library);
  const generated = {};
  if (bones.has('LeftThigh')) {
    for (const gait of ['walk', 'run']) generated[gait] = gaitClip(THREE, gait, bones, GAITS[gait]);
    generated.jump = jumpPose(THREE, bones);
  }
  const mixer = new THREE.AnimationMixer(body);

  // Measure in the standing pose; some rigs are bound lying down or far from the origin.
  const rest = found.idle || found.walk;
  if (rest) { mixer.clipAction(rest).play(); mixer.update(0); }
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(body, true);
  const size = bounds.getSize(new THREE.Vector3()), centre = bounds.getCenter(new THREE.Vector3());
  if (!(size.y > 0) || !Number.isFinite(size.y)) throw new Error('That model has no height, so it cannot stand up.');
  // Stand the hips over the capsule; a tail, cape or raised arm would pull the middle of the box off centre.
  let hips = null;
  body.traverse((o) => { if (!hips && o.isBone && /hips|pelvis/i.test(o.name)) hips = o; });
  if (hips) { const p = hips.getWorldPosition(new THREE.Vector3()); if (bounds.containsPoint(p)) { centre.x = p.x; centre.z = p.z; } }
  body.position.sub(new THREE.Vector3(centre.x, bounds.min.y, centre.z));

  mixer.stopAllAction(); if (rest) mixer.uncacheClip(rest);

  /* How fast a clip's feet travel per metre of character height, and when the first foot is furthest forward.
     Measured inside the model, so its size and place do not matter. */
  function measure(action) {
    if (!feet.length) return { pace: 0, lead: 0 };
    const length = action.getClip().duration, p = new THREE.Vector3(), N = 48, xs = [], zs = [], up = [];
    action.reset().setEffectiveWeight(1).play();
    for (let i = 0; i < N; i++) {
      action.time = length * i / N; mixer.update(0); root.updateMatrixWorld(true);
      turn.worldToLocal(feet[0].getWorldPosition(p)); xs.push(p.x); zs.push(p.z); up.push(p.y);
    }
    action.stop();
    const span = (v) => Math.max(...v) - Math.min(...v), way = span(zs) >= span(xs) ? zs : xs;
    const { speed, lead } = strideOf(way.map((along, k) => ({ along, up: up[k] })), length);
    return { pace: speed / size.y, lead };
  }

  /* Crouching bends whatever clip is playing, so there is a crouched walk without a crouch clip. Each joint turns about
     the character's own left-right axis, in world space, so it works however the rig's bones were set up. */
  const joint = (pattern) => { const out = []; body.traverse((o) => { if (o.isBone && pattern.test(o.name.replace(/^mixamorig:?/i, ''))) out.push(o); }); return out; };
  const legs = { thighs: joint(/thigh|up(per)?_?leg/i), shins: joint(/shin|calf|lower_?leg|^(left|right)_?leg$/i), feet: joint(/foot$|^foot/i), spine: joint(/^spine$/i), head: joint(/^head$/i) };
  const bends = legs.thighs.length === 2 && legs.shins.length === 2 && legs.feet.length >= 2
    ? [[legs.spine, 0.7], [legs.head, -0.55], [legs.thighs, -1.6], [legs.shins, 2.3], [legs.feet, -0.7]] : [];
  const kept = new Map(), qBend = new THREE.Quaternion(), qRoot = new THREE.Quaternion(), axis = new THREE.Vector3(), spot = new THREE.Vector3();
  const footLevel = () => Math.min(...legs.feet.map((f) => f.getWorldPosition(spot).y));
  const keep = (b) => { if (!kept.has(b)) kept.set(b, b.quaternion.clone()); };
  // The mixer skips joints whose value has not changed, so undo last frame's bending before it runs.
  const unbend = () => { for (const [b, q] of kept) b.quaternion.copy(q); kept.clear(); };
  function bend(amount) {
    if (amount < 0.01) return 0;
    if (!bends.length) return -1;
    root.updateMatrixWorld(true);
    const before = footLevel();
    axis.set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(qRoot));
    for (const [list, angle] of bends) for (const b of list) { keep(b); turnWorld(THREE, b, qBend.setFromAxisAngle(axis, angle * amount)); }
    return footLevel() - before;   // bending the legs lifts the feet: drop the body by this much
  }

  /* Swimming without a swim clip: lean forward, paddle with the arms and kick, on top of whatever is playing. */
  const sides = (list) => [...list].sort((a, b) => Number(/right|[^a-z]r$|R$/.test(a.name)) - Number(/right|[^a-z]r$|R$/.test(b.name)));
  const arms = { upper: sides(joint(/upper_?arm|^(left|right)_?arm$/i)), lower: sides(joint(/fore_?arm|lower_?arm/i)) };
  let afloat = 0, stroke = 0;
  function swim(dt, on, speed) {
    afloat += ((on ? 1 : 0) - afloat) * (1 - Math.exp(-8 * dt)); stroke += dt * (3 + 2.5 * Math.min(2, speed));
    if (afloat < 0.01 || !bends.length) return;
    root.updateMatrixWorld(true); axis.set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(qRoot));
    const put = (b, angle) => { if (b) { keep(b); turnWorld(THREE, b, qBend.setFromAxisAngle(axis, angle * afloat)); } }, s = Math.sin(stroke), c = Math.cos(stroke), lean = 0.35 + 0.35 * Math.min(1, speed);
    legs.spine.forEach((b) => put(b, lean)); legs.head.forEach((b) => put(b, -lean * 0.8));
    sides(legs.thighs).forEach((b, k) => put(b, 0.2 + (k ? -0.45 : 0.45) * s)); sides(legs.shins).forEach((b, k) => put(b, 0.5 + (k ? -0.3 : 0.3) * c));
    arms.upper.forEach((b, k) => put(b, -1.25 + (k ? 0.45 : -0.45) * s)); arms.lower.forEach((b, k) => put(b, -0.45 + (k ? 0.35 : -0.35) * c));
  }

  /* Carrying: whatever the clip does, point both upper arms forward and down and both forearms ahead. */
  let laden = 0;
  const from = new THREE.Vector3(), aim = new THREE.Vector3(), tip = new THREE.Vector3(), noTurn = new THREE.Quaternion();
  function hold(dt, on) {
    laden += ((on ? 1 : 0) - laden) * (1 - Math.exp(-12 * dt)); if (laden < 0.01) return;
    const point = (bone, end, down) => {
      if (!bone || !end) return;
      root.updateMatrixWorld(true); bone.getWorldPosition(from); end.getWorldPosition(tip).sub(from); if (tip.lengthSq() < 1e-8) return;
      aim.set(0, -down, 1).normalize().applyQuaternion(root.getWorldQuaternion(qRoot));
      keep(bone); turnWorld(THREE, bone, qBend.setFromUnitVectors(tip.normalize(), aim).slerp(noTurn, 1 - laden));
    };
    arms.upper.forEach((b, k) => point(b, arms.lower[k], 0.9)); arms.lower.forEach((b) => point(b, b.children.find((o) => o.isBone), 0.05));
  }

  /* Foot planting: each leg reaches for the ground under its own foot, so standing across a stair or a slope looks right. */
  const under = (child, parent) => { for (let o = child.parent; o; o = o.parent) if (o === parent) return true; return false; };
  const limbs = legs.thighs.map((thigh) => {
    const shin = legs.shins.find((b) => under(b, thigh)), foot = shin && legs.feet.find((b) => under(b, shin));
    return foot && { thigh, shin, foot, lift: 0, tilt: new THREE.Vector3(0, 1, 0) };
  }).filter(Boolean);
  // How high the ankles sit when the character stands: a walk whose lowest foot is above this is floating.
  let stance = null;
  if (limbs.length) {
    const a = rest && mixer.clipAction(rest); a?.play(); if (a) mixer.update(0);
    root.updateMatrixWorld(true); stance = footLevel() / size.y;
    if (a) { mixer.stopAllAction(); mixer.uncacheClip(rest); }
  }
  const UP = new THREE.Vector3(0, 1, 0), forward = new THREE.Vector3(), slope = new THREE.Vector3();
  let planted = 0;
  function plant(dt, ground, on) {
    const ease = 1 - Math.exp(-16 * dt), limit = height * 0.28, floor = root.position.y;
    planted = Math.max(0, ...limbs.map((l) => Math.abs(l.lift)));
    if (limbs.length !== 2 || (!on && planted < 0.002)) return;
    root.updateMatrixWorld(true);
    for (const l of limbs) {
      l.foot.getWorldPosition(spot);
      const hit = on ? ground(spot.x, floor, spot.z, limit) : null;
      l.lift += ((hit ? Math.min(limit, Math.max(-limit, hit.y - floor)) : 0) - l.lift) * ease;
      l.tilt.lerp(hit ? slope.set(...hit.normal) : UP, ease).normalize();
    }
    // The lower foot decides how far the hips sink. A clip with stiff hips also gets them lowered until a foot touches; not in
    // a run, where both feet really do leave the ground, nor while crouched or acting.
    const w = graph.weights, afoot = on && stance !== null ? (w.walk || 0) * (1 - graph.action.lower) * (graph.bend ? 0 : 1) : 0;
    const float = Math.min(height * 0.06, Math.max(0, footLevel() - floor - stance * height));
    turn.position.y -= float * afoot;
    const drop = Math.min(0, ...limbs.map((l) => l.lift));
    turn.position.y += drop;
    root.updateMatrixWorld(true);
    forward.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(qRoot));
    for (const l of limbs) {
      if (Math.abs(l.lift - drop) < 0.001 && l.tilt.y > 0.9999) continue;
      for (const b of [l.thigh, l.shin, l.foot]) keep(b);
      l.foot.getWorldPosition(spot); spot.y += l.lift - drop;
      reach(THREE, l, spot, forward);
      turnWorld(THREE, l.foot, qBend.setFromUnitVectors(UP, l.tilt));
    }
  }

  /* The action clip is split at the waist, so it can play on the arms while the legs keep walking. */
  const upper = new Set();
  let waist = null;
  body.traverse((o) => { if (!waist && o.isBone && /spine|chest|torso|abdomen/i.test(o.name) && !legs.thighs.some((t) => under(t, o))) waist = o; });
  waist?.traverse((o) => upper.add(o.name));

  let height = size.y, hop = 0, graph, actions = {}, half = {}, chosen = {}, source = {}, wanted = {};
  const measured = new Map();
  function setSlots(choices = {}) {
    unbend(); mixer.stopAllAction();
    for (const a of [...Object.values(actions), ...Object.values(half)]) mixer.uncacheClip(a.getClip());
    actions = {}; half = {}; chosen = {}; source = {}; wanted = {};
    const info = {};
    for (const slot of Object.keys(SLOTS)) {
      const pick = choices[slot], named = library.find((c) => c.name === pick);
      if (named || pick === '') wanted[slot] = pick;
      if (pick === '') continue;
      const clip = named || found[slot] || generated[slot];
      if (!clip) continue;
      chosen[slot] = clip.name; source[slot] = named ? 'chosen' : found[slot] ? 'file' : 'made';
      const own = inPlace(clip, slot === 'jump' || slot === 'fall');
      if (slot === 'action') {
        for (const part of ['upper', 'lower']) {
          const c = own.clone(); c.tracks = c.tracks.filter((t) => upper.has(THREE.PropertyBinding.parseTrackName(t.name).nodeName) === (part === 'upper'));
          half[part] = mixer.clipAction(c);
        }
        info[slot] = { duration: clip.duration }; continue;
      }
      const action = actions[slot] = mixer.clipAction(own);
      let m = { pace: 0, lead: 0 };
      if (/walk|run/i.test(slot)) { m = measured.get(clip) || measure(action); measured.set(clip, m); }
      info[slot] = { duration: clip.duration, ...m };
    }
    for (const a of [...Object.values(actions), ...Object.values(half)]) a.reset().setEffectiveWeight(0).play();
    graph = createGraph(info, settings);
  }
  setSlots(slots);

  return {
    root, triangles: Math.round(triangles), bones: bones.size, naturalHeight: size.y, settings,
    stretch: Math.max(1, size.x / size.y, size.z / size.y), canPlant: limbs.length === 2,
    library: library.map((c) => c.name),
    /* slot → the clip's name; `source` says whether the student chose it, the file named it or it was made here. */
    get clips() { return chosen; }, get source() { return source; }, get choices() { return wanted; },
    get graph() { return graph; }, get planted() { return planted; },
    get pace() { return Object.fromEntries(['walk', 'run'].map((k) => [k, graph.clips[k]?.pace || 0])); },
    setSlots,
    get height() { return height; },
    setHeight(h) { height = h; turn.scale.setScalar(h / size.y); },
    setTurn(degrees) { turn.rotation.y = degrees * Math.PI / 180; },
    update(dt, player, { ground = null } = {}) {
      graph.step(dt, player);
      for (const [slot, a] of Object.entries(actions)) { a.setEffectiveWeight(graph.weights[slot] || 0); a.time = graph.times[slot] || 0; }
      // The mixer averages by weight, so a weight of w ÷ (1 − w) makes the action w of the result.
      for (const [part, a] of Object.entries(half)) { const w = graph.action[part]; a.setEffectiveWeight(w / (1.02 - w)); a.time = Math.min(graph.action.time, a.getClip().duration); }
      unbend();
      mixer.update(0);
      // No walk cycle: hop along as one piece so movement still reads.
      const air = ['jump', 'fall', 'slide'].includes(player.state), stiff = !air && player.speed > 0.05 && !actions.walk && !actions.run;
      hop = stiff ? hop + player.speed * dt * 4 / Math.max(0.5, height) : 0;
      turn.scale.y = turn.scale.x; turn.position.y = 0;
      const lifted = bend(graph.bend);
      if (lifted === -1) turn.scale.y *= 1 - 0.4 * graph.bend;   // no leg joints to bend: squash
      turn.position.y = Math.abs(Math.sin(hop)) * height * 0.05 - Math.max(0, lifted);
      turn.rotation.z = Math.sin(hop) * 0.06;
      swim(dt, player.state === 'swim' && !actions.swim, player.speed);
      hold(dt, !!player.carrying);
      if (ground) plant(dt, ground, settings.plant && player.grounded);
    },
    dispose() {
      mixer.stopAllAction(); mixer.uncacheRoot(body);
      body.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.dispose(); o.skeleton?.dispose();
        for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      });
      root.removeFromParent();
    },
  };
}
