/* stations/koto.mjs: play the koto, learn a piece one string at a time, or watch Otone, a clockwork doll, perform it.
 * Otone plays no recording. koto.mjs decides every touch (when, how hard, where to breathe), and here her hands go to where those touches are. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { KOTO, STAGE } from '../level.mjs';
import { RECITAL, SAKURA, STRINGS, hz, invent, learn, melody, noteName, perform, tempoOf } from '../koto.mjs';
import { M, builder } from '../materials.mjs';
import { button, choice, el, slider } from '../ui.mjs';

const TOP = KOTO.y + 0.035, RIGHT = -1.12, GAP = 0.0185, KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'], LETTERS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'];
const zOf = (n) => (7 - n) * GAP, lengthOf = (n) => 1.78 * hz(57) / hz(STRINGS[n - 1].midi);   // string 1 is farthest from the player, who sits on the north side

function buildKoto(scene) {
  const g = new THREE.Group(), b = builder(g); g.position.set(KOTO.x, 0, KOTO.z); scene.add(g);
  const body = new THREE.BoxGeometry(KOTO.length, 0.05, 0.27, 30, 1, 8), p = body.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getY(i) > 0 ? 0.016 * (1 - (p.getZ(i) / 0.135) ** 2) : 0) + 0.02 * (1 - (p.getX(i) / 1.25) ** 2)); body.computeVertexNormals();
  b.add(M.pale, body, { at: [0, KOTO.y - 0.035, 0], color: '#c99a62', uv: 1 }); for (const s of [-1, 1]) { b.box(M.wood, [s * 1.19, KOTO.y - 0.02, 0], [0.13, 0.07, 0.28], '#6b2a1e'); b.box(M.gold, [s * 1.12, KOTO.y + 0.012, 0], [0.012, 0.02, 0.27], '#ffffff'); b.box(M.wood, [s * 0.95, (STAGE.floor + KOTO.y) / 2 - 0.03, 0], [0.05, KOTO.y - STAGE.floor - 0.06, 0.24], '#4a3020'); }
  const white = new THREE.MeshStandardMaterial({ color: '#f5efe0', roughness: 0.5 }), strings = STRINGS.map(({ n }) => {
    const z = zOf(n), len = lengthOf(n), jx = RIGHT + len, silk = new THREE.MeshStandardMaterial({ color: '#f3e6bd', roughness: 0.5, emissive: '#000000' });
    const sing = new THREE.Mesh(new THREE.BoxGeometry(len, 0.0026, 0.0026), silk), rest = new THREE.Mesh(new THREE.BoxGeometry(1.12 - jx, 0.0024, 0.0024), silk); sing.position.set(RIGHT + len / 2, TOP + 0.012, z); rest.position.set((jx + 1.12) / 2, TOP + 0.004, z); rest.rotation.z = -0.018; g.add(sing, rest);
    const ji = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.045, 4), white); ji.position.set(jx, TOP - 0.008, z); ji.castShadow = true; g.add(ji); return { sing, silk, ji, amp: 0, glow: 0, home: jx };
  }); b.done(); return { g, strings };
}

/* A karakuri ningyō: wood and silk over a clockwork, kneeling. */
function buildDoll(scene) {
  const g = new THREE.Group(), b = builder(g), robe = '#7a2f4c', lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 36); scene.add(g);
  b.add(M.matte, lathe([[0, 0], [0.33, 0], [0.34, 0.04], [0.28, 0.14], [0.17, 0.25], [0.15, 0.3]]), { size: [1, 1, 0.92], color: robe }); b.add(M.matte, lathe([[0.15, 0.25], [0.155, 0.38]]), { color: '#d9a441', size: [1.02, 1, 0.84] });
  // A seated pelvis stays planted as the spine turns above the obi.
  const spine = new THREE.Bone(), chest = new THREE.Group(), torso = builder(chest);
  spine.name = 'Spine'; spine.position.y = 0.36; chest.position.y = -0.36;
  g.add(spine); spine.add(chest);
  torso.add(M.matte, lathe([[0.145, 0.36], [0.17, 0.48], [0.175, 0.56], [0.12, 0.63], [0.05, 0.66], [0, 0.66]]), { color: robe, size: [1.06, 1, 0.76] }); b.box(M.matte, [0, 0.34, -0.15], [0.17, 0.15, 0.07], '#e0b255'); torso.add(M.matte, lathe([[0.05, 0.6], [0.075, 0.645], [0.06, 0.66]]), { color: '#f4ecdc' });
  for (const side of [-1,1]) {
    torso.box(M.matte,[side*0.034,0.553,0.111],[0.026,0.19,0.013], '#fae7ce',[0.15,0,-side*0.46]);
  }
  // Plum blossom embroidery follows the curved front of the silk.
  for (let i=0;i<6;i++) {
    const x=0.069+0.025*Math.sin(i*1.5), y=0.39+i*0.031;
    const z=0.76*(0.155+0.02*Math.min(1,(y-0.38)/0.15))*Math.sqrt(1-(x/0.175)**2)+0.004;
    for (let j=0;j<5;j++) {
      const a=j*Math.PI*0.4+i, dx=0.008*Math.cos(a);
      torso.add(M.matte,new THREE.SphereGeometry(0.005,7,5),{at:[x+dx,y+0.008*Math.sin(a),z-dx*0.4],color:i%2 ? '#e9adad' : '#f8deb8'});
    }
    torso.box(M.matte,[x,y,z],[0.005,0.005,0.005],'#e4af4b');
  }
  torso.done();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.14 + 0.16 * ((i * 7 % 11) / 11), y = 0.19 - r * 0.45; b.add(M.matte, new THREE.CircleGeometry(0.02, 5), { at: [Math.cos(a) * (r + 0.03), y + 0.02, Math.sin(a) * (r + 0.03)], rot: [-0.7 * Math.sin(a) - 0.5, a, 0], color: '#f0c3ce' }); } b.done();
  const key = new THREE.Group(), kb = builder(key); kb.rod(M.gold, [0, 0, -0.05], 0.008, 0.1, '#fff', [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) kb.add(M.gold, new THREE.TorusGeometry(0.03, 0.008, 8, 18), { at: [s * 0.035, 0, -0.1] }); kb.done(); key.position.set(0, 0.5, -0.14); chest.add(key);
  const head = new THREE.Group(), hb = builder(head), skin = '#f6ead8', hair = '#1c1a1d'; // Taper the jaw below the cheeks, keeping the hairline rounded.
  const face = new THREE.SphereGeometry(0.088,32,24), vertices = face.attributes.position;
  for (let i=0; i<vertices.count; i++) {
    const jaw = THREE.MathUtils.smoothstep(-vertices.getY(i),0.01,0.082);
    vertices.setX(i,vertices.getX(i)*(1-0.24*jaw));
    vertices.setZ(i,vertices.getZ(i)+jaw*0.013);
  }
  face.computeVertexNormals();
  hb.add(M.matte,face,{at:[0,0.075,0],size:[0.92,1.12,0.95],color:skin});
  hb.add(M.lacquer, new THREE.SphereGeometry(0.097, 28, 20, 0, Math.PI * 2, 0, 1.75), { at: [0, 0.095, -0.016], size: [1, 1.06, 0.98], rot: [-0.5, 0, 0], color: hair }); hb.add(M.lacquer, new THREE.SphereGeometry(0.05, 18, 12), { at: [0, 0.2, -0.05], color: hair, size: [1.15, 0.8, 1] }); hb.add(M.lacquer, new THREE.SphereGeometry(0.055, 18, 12), { at: [0, 0.06, -0.085], color: hair, size: [0.9, 1.3, 0.8] });
  const eyes = new THREE.Group(), eb = builder(eyes);
  eyes.position.y = 0.076; head.add(eyes);
  const oval = (batch,at,size,color,tilt=0) => batch.add(M.matte,new THREE.SphereGeometry(1,12,8),{at,size,color,rot:[0,tilt,0]});
  for (const side of [-1,1]) {
    const x = side*0.03;
    oval(hb,[side*0.077,0.065,0],[0.011,0.019,0.01],skin);
    oval(hb,[x,0.096,0.076],[0.016,0.002,0.002],'#503333',side*0.38);
    oval(eb,[x,0,0.078],[0.014,0.005,0.003],'#fff5df',side*0.38);
    oval(eb,[x,-0.001,0.081],[0.005,0.005,0.002],'#362221',side*0.38);
    oval(eb,[x-0.001,0.001,0.083],[0.0014,0.0014,0.001],'#ffffff');
    oval(eb,[x,0.004,0.08],[0.015,0.0016,0.002],hair,side*0.38);
  }
  eb.done({cast:false});
  oval(hb,[0,0.061,0.082],[0.006,0.014,0.007],'#ecd3bc');
  const mouth = new THREE.Group(), lips = builder(mouth);
  mouth.position.set(0,0.036,0.080); head.add(mouth);
  for (const side of [-1,1]) {
    oval(lips,[side*0.005,0,0],[0.007,0.0028,0.003],'#a54143');
    for (let i=0;i<5;i++) {
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side*0.006,0.184,-0.01+i*0.007),
        new THREE.Vector3(side*(0.067+i*0.003),0.148,0.036-i*0.012),
        new THREE.Vector3(side*0.084,0.095,0.016-i*0.008),
        new THREE.Vector3(side*0.072,0.049,-0.023-i*0.008)]);
      hb.add(M.lacquer,new THREE.TubeGeometry(path,12,0.0065,6,false),{color:i%2 ? '#302329' : hair});
    }
  }
  lips.done({cast:false});
  hb.rod(M.gold, [0.06, 0.2, -0.03], 0.0035, 0.15, '#fff', [0, 0, 1.25]); hb.rod(M.lacquer, [0, -0.02, 0], 0.03, 0.07, skin); hb.done(); head.position.y = 0.67; head.name = 'Head'; chest.add(head);
  const silk = new THREE.MeshStandardMaterial({ color: robe, roughness: 0.58, side: THREE.DoubleSide }), bone = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.4 });
  const arms = [-1, 1].map(s => {
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.067,0.055,1,14),silk);
    const folds = new THREE.CylinderGeometry(0.061,0.087,1,36,8,true);
    const rim = folds.attributes.position;
    for (let i=0;i<rim.count;i++) {
      const a=Math.atan2(rim.getZ(i),rim.getX(i)), t=0.5-rim.getY(i);
      const r=1+0.08*t*Math.sin(9*a+2*t);
      rim.setXYZ(i,rim.getX(i)*r,rim.getY(i),rim.getZ(i)*r);
    }
    folds.computeVertexNormals();
    const sleeve = new THREE.Mesh(folds,silk);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.023,0.018,1,10),bone);
    const hand = new THREE.Group(), palm = builder(hand), digits = [];
    hand.name = s < 0 ? 'RightHand' : 'LeftHand';
    oval(palm,[0,0,0],[0.035,0.017,0.036],skin);
    // Four three-joint fingers and an opposed two-segment thumb. Batch the
    // rounded phalanges in hand space so they share one draw per hand.
    const links = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1,2,4,10),bone,14);
    links.frustumCulled = false;
    links.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    hand.add(links);
    for (let i=0;i<5;i++) {
      const thumb = i===0, picked = s<0 && i<3;
      const length = [0.041,0.052,0.056,0.052,0.041][i];
      const root = new THREE.Group();
      root.name = hand.name + ['Thumb','Index','Middle','Ring','Little'][i];
      root.position.set(-s*[0.031,0.020,0.005,-0.010,-0.024][i],-0.005,thumb ? -0.006 : 0.023-Math.abs(i-2)*0.003);
      hand.add(root);
      const joints = [], tip = new THREE.Group();
      let parent = root;
      for (const fraction of thumb ? [0.56,0.44] : [0.46,0.30,0.24]) {
        const joint = new THREE.Group(), len = length*fraction;
        parent.add(joint);
        if (joints.length) joint.position.y = -joints.at(-1).len;
        joints.push({joint,len,r:(thumb ? 0.008 : i===4 ? 0.0059 : 0.0069)-joints.length*0.00065});
        parent = joint;
      }
      const end = joints.at(-1), detail = builder(parent);
      if (picked) {
        detail.rod(M.matte,[0,-end.len+0.006,0],end.r+0.001,0.009,'#44232a');
        detail.box(M.matte,[0,-end.len-0.005,0.002],[0.011,0.016,0.003],'#fff2ce');
      } else oval(detail,[0,-end.len+0.003,end.r*0.89],[0.004,0.005,0.0014],'#efc8b8');
      detail.done({cast:false});
      tip.position.set(0,-end.len-(picked ? 0.013 : end.r),picked ? 0.002 : 0);
      tip.name = root.name+'Tip'; parent.add(tip);
      digits.push({root,joints,tip,point:new THREE.Vector3()});
    }
    palm.done();
    const shoulder = new THREE.Bone();
    shoulder.name = s<0 ? 'RightArm' : 'LeftArm';
    shoulder.position.set(s*0.15,0.575,0.01); chest.add(shoulder);
    for (const m of [upper,sleeve,wrist,hand]) { m.castShadow = true; g.add(m); }
    return {s,upper,sleeve,hand,wrist,shoulder,digits,links,at:new THREE.Vector3(s*0.2,0.34,0.4)};
  });
  const chain = new THREE.Matrix4(), segment = new THREE.Matrix4(), scale = new THREE.Vector3();
  function curl(arm,active,amount,prepare,anticipation) {
    let instance = 0;
    arm.digits.forEach(({root,joints,tip,point},i) => {
      const reach = i===active ? amount : i===prepare ? anticipation : 0;
      const flex = (i>2 ? 1.06+(i-3)*0.14 : 0.78) - 0.71*reach - (i>2 ? 0.10*amount : 0);
      root.rotation.set(0,i===0 ? -arm.s*0.92 : 0,-arm.s*(i===0 ? 0.32 : (2-i)*0.054));
      root.updateMatrix(); chain.copy(root.matrix);
      joints.forEach(({joint,len,r},j) => {
        joint.rotation.x = flex*(j===0 ? -0.44 : j===1 ? 1.12 : 0.56);
        joint.updateMatrix(); chain.multiply(joint.matrix);
        segment.makeTranslation(0,-len/2,0).scale(scale.set(r,(len+2*r)/4,r));
        arm.links.setMatrixAt(instance++,segment.premultiply(chain));
      });
      point.copy(tip.position).applyMatrix4(chain);
    });
    arm.links.instanceMatrix.needsUpdate = true;
  }
  const A = new THREE.Vector3(), E = new THREE.Vector3(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), stretch = (m, a, b, cut = 1) => { D.copy(b).sub(a); const l = D.length() * cut; m.scale.y = l; m.quaternion.setFromUnitVectors(Y, D.normalize().negate()); m.position.copy(a).addScaledVector(D, -l / 2); };
  // CC0 Quaternius Universal Base Characters (assets/models/animation-studio/LICENSE.md).
  // Bind offsets LeftForeArm : LeftHand = 0.012692 : 0.012978. Scale to seated reach.
  const L1 = 0.295, L2 = L1 * 12978/12692 + 0.045;
  const out = new THREE.Vector3(), H = new THREE.Vector3();
  function pose(arm,to,dt,still) {
    A.copy(arm.shoulder.position).add(chest.position).applyQuaternion(spine.quaternion).add(spine.position);
    D.copy(to).sub(A);
    const d = THREE.MathUtils.clamp(D.length(),L2-L1+0.005,L1+L2-0.005);
    D.normalize();
    const along = (L1*L1-L2*L2+d*d)/(2*d);
    out.set(arm.s*0.75,-0.65,-0.1);
    out.addScaledVector(D,-out.dot(D)).normalize();
    E.copy(A).addScaledVector(D,along).addScaledVector(out,Math.sqrt(Math.max(0,L1*L1-along*along)));
    H.copy(A).addScaledVector(D,d);
    stretch(arm.upper,A,E); stretch(arm.sleeve,E,H,0.78); stretch(arm.wrist,E,H);
    // Damp cuff twist separately from the wrist so pleats settle after a stroke.
    const twist = still ? 0 : arm.s*(H.y-0.32)*2.8+(H.z-0.4)*1.8;
    arm.twist = THREE.MathUtils.lerp(arm.twist ?? 0,twist,still ? 1 : 1-Math.exp(-8*dt));
    arm.sleeve.rotateY(arm.twist);
    arm.hand.position.copy(H);
    arm.hand.rotation.y = THREE.MathUtils.clamp(0.38*Math.atan2(H.x-E.x,H.z-E.z),-0.45,0.45);
  }
  return {g,head,key,arms,pose,spine,eyes,curl,mouth};
}

export function createKoto(app) {
  const koto = buildKoto(app.scene), doll = buildDoll(app.scene), seat = new THREE.Vector3(KOTO.x - 0.72, STAGE.floor + 0.04, KOTO.z - 0.415), aside = new THREE.Vector3(KOTO.x + 1.75, STAGE.floor + 0.04, KOTO.z - 0.9), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP - 0.012), hit = new THREE.Vector3(); doll.g.position.copy(seat);
  let mode = 'play', show = null, clock = 0, index = 0, tempo = 66, grace = true, seed = Math.floor(Math.random() * 1e6), follow = null, press = false, buttons = [], ui = {}, over = null, moved = null, time = 0, song = SAKURA, model = null;
  let radio = null;
  let piece = RECITAL[0], order = melody(), audible = 0;
  function strike(n, { vel = 0.7, when = 0, bend = 0, rise = 0 } = {}) { app.audio.pluck(n, { vel, when, bend, rise }); setTimeout(() => { const s = koto.strings[n - 1]; s.amp = Math.max(s.amp, vel); const b = buttons[n - 1]; if (b) { b.classList.add('rung'); setTimeout(() => b.classList.remove('rung'), 180); } }, when * 1000); }
  function touch(n, vel = 0.7) {
    strike(n, { vel, bend: press ? 1 : 0 }); if (mode !== 'follow' || !follow) return; const want = order[follow.at]; if (n !== want.string) { follow.miss++; if (follow.miss > 2) app.say(`Listen for string ${want.string}, ${STRINGS[want.string - 1].kanji}. It is lit.`); return; }
    follow.miss = 0; follow.taps.push({ time: performance.now() / 1000, beats: follow.at ? order[follow.at - 1].beats : 1 }); follow.at++;
    if (follow.at >= order.length) { const pace = tempoOf(follow.taps.map((t, i) => ({ time: t.time, beats: order[i].beats }))); follow = null; if (pace) tempo = pace; app.learn('johakyu'); app.say(pace ? `You finished ${piece.title}, at about ${pace} beats a minute. Otone will now play at your pace.` : `You finished ${piece.title}.`); app.audio.chime([5, 7, 9, 10]); light(); ui.redraw(); return; } light(); tab();
  }
  const light = () => { const want = mode === 'follow' && follow ? order[follow.at].string : 0; koto.strings.forEach((s, i) => { s.glow = i + 1 === want ? 1 : 0; buttons[i]?.classList.toggle('next', i + 1 === want); }); };
  function tab() {
    if (!ui.tab) return; const at = follow ? order[follow.at] : null, phrase = at ? at.phrase : show?.phrase ?? -1; ui.tab.replaceChildren(); if (phrase < 0 || !song[phrase]) { ui.words.textContent = ''; return; } const p = song[phrase]; ui.words.textContent = p.words ? `${p.words}: ${p.means}` : 'A phrase she has never played before';
    const base = song.slice(0, phrase).reduce((n, q) => n + q.notes.length, 0), here = follow ? follow.at - base : show.note - base; p.notes.forEach(([s, beats], i) => { const c = el('span', i < here ? 'done' : i === here ? 'now' : '', STRINGS[s - 1].kanji); c.lang = 'ja'; c.style.setProperty('--b', beats); c.title = `String ${s}, ${noteName(STRINGS[s - 1].midi)}`; ui.tab.append(c); });
  }
  /* What the little model saw when it chose this note. */
  function odds(phrase, i) {
    if (!ui.odds || !show?.made) return; ui.odds.replaceChildren(); const notes = song[phrase].notes; if (i < 2) { ui.odds.append(el('p', 'fine', 'She borrows an opening from Sakura, then goes her own way.')); return; } const a = notes[i - 2][0], b = notes[i - 1][0], list = model.table.get(`${a},${b}`) || model.table.get(`${b}`) || [[5, 1]], count = new Map(); for (const [s] of list) count.set(s, (count.get(s) || 0) + 1);
    ui.odds.append(el('p', 'fine', i === notes.length - 1 ? 'End of the phrase: settle on a resting string.' : `After ${STRINGS[a - 1].kanji} ${STRINGS[b - 1].kanji}, Sakura went to:`)); if (i === notes.length - 1) return; for (const [s, n] of count) { const row = el('div', `odd${s === notes[i][0] ? ' picked' : ''}`, `${STRINGS[s - 1].kanji} ${Math.round(n / list.length * 100)}%`); row.style.setProperty('--v', n / list.length); ui.odds.append(row); }
  }
  function start(made) { stop(); app.audio.wake(); seed++; if (made) { model ||= learn(); song = invent(model, { seed, phrases: 4 }); } else song = piece.score; show = { ...perform(song, { tempo, seed, ornament: grace ? 1 : 0 }), made, phrase: -1, note: -1 }; clock = -0.9; index = audible = 0; app.say(made ? 'A new tune, written one note at a time from what followed what in Sakura.' : piece.description); ui.redraw(); }
  function stop() { show = null; if (ui.tab) { ui.tab.replaceChildren(); ui.words.textContent = ''; } }
  function open(body) {
    mode = 'play'; follow = null; stop();
    ui.redraw = () => {
      if (!body.isConnected) return; body.replaceChildren(choice('At the koto', [['play', 'Play'], ['follow', 'Learn'], ['watch', 'Watch Otone']], mode, (v) => { mode = v; stop(); song = piece.score; follow = v === 'follow' ? { at: 0, taps: [], miss: 0 } : null; app.say({ play: 'Drag across the strings, or use the keys Q to \\.', follow: 'Pluck the lit string. It waits for you.', watch: 'Otone is a karakuri, a clockwork doll.' }[v]); ui.redraw(); app.look(); }));
      if (mode !== 'play') {
        body.append(choice('Repertoire', RECITAL.map(p => [p,p.title]), piece, selected => {
          stop(); piece = selected; song = piece.score; order = melody(song); tempo = piece.tempo;
          if (mode === 'follow') follow = { at: 0, taps: [], miss: 0 };
          ui.redraw(); app.say(piece.description);
        }), el('p', 'fine', piece.description));
      }
      ui.words = el('p', 'lede'); ui.tab = el('div', 'tab'); ui.tab.setAttribute('aria-hidden', 'true'); ui.odds = el('div', 'odds'); buttons = [];
      if (mode !== 'watch') { const pad = el('div', 'strings'); STRINGS.forEach((s, i) => { const b = button('', () => touch(s.n)); const k = el('span', 'jp', s.kanji); k.lang = 'ja'; b.append(k, el('small', '', LETTERS[i])); b.setAttribute('aria-label', `String ${s.n}, ${s.romaji}, ${noteName(s.midi)}`); buttons.push(b); pad.append(b); }); body.append(ui.words, ui.tab, pad, button('Press the string (oshi)', (e) => { press = !press; e.currentTarget.setAttribute('aria-pressed', String(press)); }, { pressed: press, title: 'The left hand presses beyond the bridge and raises the note by a half step' }));
        if (mode === 'follow') body.append(button('Start again', () => { follow = { at: 0, taps: [], miss: 0 }; light(); tab(); })); body.append(el('p', 'fine', 'Tuned to hira-jōshi: only E, F, A, B and C. That is why almost anything you play sounds right.')); light(); tab();
      } else {
        const row = el('div', 'grid'); row.append(button('Play ' + piece.title, () => start(false), { main: !show }), button('Invent a tune', () => start(true))); if (show) row.append(button('Stop', () => { stop(); ui.redraw(); })); body.append(row, ui.words, ui.tab, ui.odds, slider(show ? 'Next pace' : 'Pace', { min: 48, max: 100, value: tempo, unit: ' bpm' }, (v) => { tempo = v; }), button('Ornaments', (e) => { grace = !grace; e.currentTarget.setAttribute('aria-pressed', String(grace)); }, { pressed: grace }), el('p', 'fine', 'Watch the right hand pluck and the left hand press. Listen for ma, the space between phrases. Invent uses patterns from Sakura.')); light(); tab();
      }
    }; ui.redraw(); app.say('Drag across the strings, or use the keys Q to \\.');
  }
  const ends = (e) => Math.max(0, Math.min(1, e)), hand = new THREE.Vector3(), local = (x, y, z) => hand.set(KOTO.x + x, y, KOTO.z + z).sub(doll.g.position);
  return {
    id: 'koto', title: 'Koto', jp: '箏', open, close() { stop(); follow = null; light(); ui = {}; buttons = []; press = false; },
    listen(source) { stop(); radio = source; audible = 0; },
    get playing() { return show; }, get following() { return follow; }, touch, start,
    view() {
      if (mode !== 'watch') return { eye: [KOTO.x - 0.62, 1.9, KOTO.z - 0.5], look: [KOTO.x - 0.62, TOP, KOTO.z], fit: [0.62, 0.37] };
      const t = app.calm.matches ? 2 : clock > 0 ? clock : 0, shot = Math.floor(t / 13) % 3, k = (t % 13) / 13 - 0.5; if (shot !== ui.shot) { ui.shot = shot; if (show && t > 1) app.look(); }
      return [{ eye: [KOTO.x + 1.1 + k * 0.5, 1.5, KOTO.z + 2.3], look: [KOTO.x - 0.35, 0.82, KOTO.z - 0.15], fit: [2.4, 1.25] }, { eye: [KOTO.x - 1.75, 1.18 + k * 0.1, KOTO.z + 0.85 + k * 0.3], look: [KOTO.x - 0.75, 0.86, KOTO.z - 0.2], fit: [1, 0.85] }, { eye: [KOTO.x + 0.25 + k * 0.4, 1.35, KOTO.z + 0.95], look: [KOTO.x - 0.72, 0.76, KOTO.z - 0.1], fit: [0.95, 0.7] }][shot];
    },
    down(ray) { const p = ray.intersectPlane(plane, hit); if (!p || mode === 'watch' || Math.abs(p.x - KOTO.x) > 1.3 || Math.abs(p.z - KOTO.z) > 0.2) return false; over = (KOTO.z + 7 * GAP - p.z) / GAP; const n = Math.round(over); moved = performance.now(); if (n >= 1 && n <= 13 && Math.abs(over - n) < 0.45) touch(n, 0.72); return true; },
    move(ray) { const p = ray.intersectPlane(plane, hit); if (!p || over === null) return; const now = (KOTO.z + 7 * GAP - p.z) / GAP, a = Math.min(over, now), b = Math.max(over, now), ms = Math.max(4, performance.now() - moved), cross = []; for (let n = 1; n <= 13; n++) if (n > a && n <= b) cross.push(n); if (now < over) cross.reverse(); cross.forEach((n, i) => { const vel = Math.min(0.9, 0.35 + 0.02 * Math.abs(now - over) / ms * 1000 / 13); if (i === 0) touch(n, vel); else setTimeout(() => touch(n, vel), i * 16); }); over = now; moved = performance.now(); }, up() { over = null; },
    key(e) { const i = KEYS.indexOf(e.code); if (i < 0 || mode === 'watch') return false; if (!e.repeat) { const was = press; press = press || e.shiftKey; touch(i + 1, 0.74); press = was; } return true; },
    step(dt, active) {
      time += dt; doll.g.position.lerp(active && mode !== 'watch' ? aside : seat, app.calm.matches ? 1 : 1 - Math.exp(-4 * dt)); const away = doll.g.position.distanceTo(seat) > 0.05; doll.g.rotation.y = away ? -Math.PI / 2 * Math.min(1, doll.g.position.distanceTo(seat) / 1.5) : 0;
      const before = audible;
      if (radio) {
        if (show !== radio.current) { show = radio.current; audible = 0; }
        clock = radio.clock;
        while (audible < show.events.length && show.events[audible].t <= clock) {
          const e = show.events[audible++];
          if (clock-e.t < 0.1) koto.strings[e.string-1].amp = e.vel;
        }
      } else if (show) {
        clock += dt;
        // Schedule sound ahead, but move the score and fingers at the attack.
        while (index < show.events.length && show.events[index].t < clock + 0.09) { const e = show.events[index++]; strike(e.string, { vel: e.vel, when: Math.max(0, e.t - clock), bend: e.bend, rise: e.rise }); }
        while (audible < show.events.length && show.events[audible].t <= clock) {
          const e = show.events[audible++];
          if (e.main) { show.note++; const first = e.phrase !== show.phrase; show.phrase = e.phrase; tab(); const base = song.slice(0, e.phrase).reduce((n, q) => n + q.notes.length, 0); odds(e.phrase, show.note - base); if (first && !show.made) app.say(song !== SAKURA ? song[e.phrase].means : ['Opening: quiet, and in no hurry.', 'Moving on now, a little quicker.', 'The low string answers the end of the phrase.', 'The same tune again, but not the same touch.', 'Hear the silence after the last note.', 'The opening comes back.', 'Slowing. The last note is the longest.'][e.phrase]); } }
        if (clock > show.seconds) { const all = !show.made; stop(); app.learn('ma'); app.say(all ? 'She bows. The silence at the end belongs to the piece.' : 'That tune has never been heard before, and she will not remember it.'); ui.redraw?.(); }
      }
      // Hands: glide to the next string, lift on the way, dip to pluck it.
      const list = show?.events, next = list?.[Math.min(audible, list.length - 1)], last = list?.[Math.max(0, audible - 1)], span = next && last ? Math.max(0.05, next.t - last.t) : 1, k = next ? ends((clock - last.t) / span) : 0, ease = k * k * (3 - 2 * k), rest = !show || clock < -0.3 || clock > show.seconds;
      const zr = rest ? 0.02 : zOf(last.string) + (zOf(next.string) - zOf(last.string)) * ease, lift = rest ? 0.045 : 0.03 + 0.05 * Math.sin(Math.min(1, k) * Math.PI) * Math.min(1, span * 2) - 0.022 * Math.exp(-((Math.min(Math.abs(clock - last.t), Math.abs(next.t - clock))) ** 2) / 0.003);
      const [right,left] = doll.arms;
      const struck = !!show && audible !== before && clock-last.t<0.1;
      const attack = struck ? 1 : !rest && audible ? Math.exp(-(((clock-last.t)/0.075)**2)) : 0;
      const pressOn = last?.bend ? Math.exp(-(((clock-last.t)-last.rise-0.2)**2)/0.05) : 0;
      const n = last && !rest ? last.string : 6;
      const pick = !last?.main ? 0 : last.long ? 0 : 1 + (radio ? Math.max(0,audible-1) : show.note) % 2;
      const upcoming = next?.main && !next.long ? 1+(radio ? audible : show.note+1)%2 : 0;
      const lead = next && next.t>clock ? 0.86*ends(1-(next.t-clock)/0.14) : 0;
      doll.curl(right,pick,Math.max(attack,pick===upcoming ? lead : 0),upcoming,lead);
      doll.curl(left,1,pressOn,2,pressOn*0.88);
      if (!away) {
        // Solve the palm from the animated blade, including finger curl and wrist yaw.
        const point = right.digits[pick].point, yaw = right.hand.rotation.y;
        const tipZ = point.z*Math.cos(yaw)-point.x*Math.sin(yaw);
        right.at.lerp(local(-0.98,TOP+0.012-point.y+(struck ? 0 : lift-0.008),(struck ? zOf(n) : zr)-tipZ),Math.max(attack,1-Math.exp(-38*dt)));
        // Follow a pending bend early enough to reach beyond the movable bridge.
        const target = next?.bend && next.t-clock < 0.38 ? next.string : n;
        const lx = target >= 7 ? koto.strings[target-1].home+0.06 : -0.24;
        const pad = left.digits[1].point, angle = left.hand.rotation.y;
        left.at.lerp(local(lx,TOP+0.004-pad.y+0.028*(1-pressOn),zOf(target)-pad.z*Math.cos(angle)+pad.x*Math.sin(angle)),1-Math.exp(-14*dt));
      } else doll.arms.forEach(a => a.at.lerp(hand.set(a.s*0.1,0.24,0.27),1-Math.exp(-5*dt)));
      const motion = show && !app.calm.matches;
      const bow = motion ? Math.sin(Math.PI * ends((clock - show.seconds + 2.6) / 2.5)) ** 2 : 0;
      const nod = motion && last?.main ? last.vel * Math.exp(-Math.max(0,clock-last.t)*6) : 0;
      const gaze = motion ? -0.21 + zr * 0.8 : 0;
      const breath = app.calm.matches ? 0 : 0.012*Math.sin(time*1.8);
      const blink = (time+0.26*Math.sin(time*1.1))%4.3;
      doll.eyes.scale.y = app.calm.matches ? 1 : 0.09+0.91*ends(Math.abs(blink-2.1)/0.095);
      doll.mouth.scale.set(1+0.24*bow-0.09*nod,1-0.25*bow,1);
      doll.eyes.scale.y *= 1-0.75*bow-0.12*nod;
      doll.spine.rotation.set(0.12+breath+0.32*bow+0.075*pressOn,0.13*pressOn,0.025*nod);
      doll.head.rotation.set(0.22 + 0.19*bow + 0.09*nod, THREE.MathUtils.lerp(doll.head.rotation.y, gaze, 1-Math.exp(-7*dt)), motion ? 0.04*Math.sin(clock*0.9) : 0);
      if (motion) doll.key.rotation.z += dt * 1.6;
      for (const a of doll.arms) doll.pose(a, a.at, dt, app.calm.matches);
      koto.strings.forEach((s, i) => { s.amp *= Math.exp(-dt * 2.3); const blur = s.amp > 0.01 ? s.amp : 0; s.sing.scale.set(1, 1, 1 + blur * 3.4 * (0.75 + 0.25 * Math.sin(time * 60 + i))); const g = Math.max(s.glow * (0.65 + 0.35 * Math.sin(time * 3)), blur * 0.7); s.silk.emissive.set('#d9481f').multiplyScalar(g); if (s.glow) s.sing.scale.z = Math.max(s.sing.scale.z, 2.2); });
    },
  };
}
