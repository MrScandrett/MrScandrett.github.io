// Modular character gear, fantasy/animal species traits, facial marks & handheld props.
// Every piece attaches in unscaled humanoid coordinates with explicit `userData.bind`
// so live 16-bone posing and rigged GLB export move every accessory with its true bone.
import { humanoidLayout } from './humanoid.mjs';

export const GEAR_OPTIONS = {
  headwear: [['none','None'],['glasses','Glasses'],['visor','Sci-fi visor'],['goggles','Explorer goggles'],['crown','Crown'],['halo','Halo'],['beanie','Beanie']],
  ears: [['default','Default'],['elf','Elf pointed'],['cat','Cat ears'],['fox','Fox ears'],['rabbit','Rabbit ears'],['horns','Curved horns'],['antlers','Antlers']],
  back: [['none','None'],['cape','Flowing cape'],['wings','Dragon wings'],['angelWings','Feathered wings'],['pack','Field pack'],['quiver','Quiver'],['jetpack','Jetpack'],['scabbard','Sword scabbard']],
  shoulders: [['none','None'],['pauldrons','Knight pauldrons'],['mantle','Fur mantle'],['epaulettes','Epaulettes']],
  neck: [['none','None'],['scarf','Scarf'],['pendant','Pendant'],['choker','Choker']],
  facial: [['none','None'],['freckles','Freckles'],['blush','Blush'],['scar','Cheek scar'],['visorStripe','Warpaint'],['goatee','Goatee']],
  prop: [['none','None'],['staff','Arcane staff'],['sword','Sword'],['shield','Shield'],['lantern','Lantern'],['book','Spellbook'],['wand','Wand']]
};

export function handAnchor(p, L, side) {
  const up = p.arm * 0.5, fo = p.arm * 0.46;
  const shoulder = [side * L.sH * 0.95, L.shoulderY - 0.06, 0];
  const elbow = [shoulder[0] + side * Math.sin(0.35) * up, shoulder[1] - Math.cos(0.35) * up, 0.05];
  const wrist = [elbow[0] + side * Math.sin(0.18) * fo, elbow[1] - Math.cos(0.18) * fo, 0.14];
  return [wrist[0] + side * 0.03, wrist[1] - 0.15, wrist[2] + 0.08];
}

export function addModularGear(THREE, group, state, colors = {}) {
  const gear = state.gear;
  if (!gear || typeof gear !== 'object') return 0;
  const p = state.params;
  const L = humanoidLayout(p);
  const { H, hipY, neckY, shoulderY, headY, sH, depthB, hipHalf } = L;
  const cloth = colors.cloth || state.secondary || '#386479';
  const leather = colors.leather || '#49362d';
  const metal = colors.metal || '#8d98a3';
  const gold = colors.gold || '#c9a24a';
  const hair = colors.hair || '#2e231d';
  const iris = colors.iris || '#3a2a20';
  const skin = colors.skin || state.color || '#b77e5d';
  const style = Math.round(p.artStyle || 0);
  let added = 0;

  const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
  const add = (geo, pos, material, name, bind, rot) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.bind = bind;
    group.add(m);
    added++;
    return m;
  };
  const head = { mode: 'head' };
  const chest = { mode: 'bone', bone: 'Chest' };
  const leftHand = { mode: 'bone', bone: 'LeftHand' };
  const rightHand = { mode: 'bone', bone: 'RightHand' };

  const faceZ = (style === 1 ? 0.43 : style === 2 ? 0.41 : 0.39) * H;
  const eyeY = headY + H * (style === 3 ? 0.16 : 0.08);
  const eyeX = 0.185 * H;

  // --- Headwear ---
  if (gear.headwear === 'glasses') {
    const frameMat = mat(metal, { roughness: 0.28, metalness: 0.85 });
    const lensMat = mat('#cde8f5', { roughness: 0.12, metalness: 0.1, opacity: 0.32 });
    for (const s of [-1, 1]) {
      add(new THREE.TorusGeometry(0.105 * H, 0.012 * H, 8, 24), [s * eyeX, eyeY, faceZ + 0.065 * H], frameMat, 'Glasses rim', head);
      add(new THREE.CircleGeometry(0.098 * H, 20), [s * eyeX, eyeY, faceZ + 0.062 * H], lensMat, 'Glasses lens', head);
      add(new THREE.BoxGeometry(0.015 * H, 0.018 * H, 0.36 * H), [s * (eyeX + 0.115 * H), eyeY + 0.01 * H, faceZ - 0.11 * H], frameMat, 'Glasses temple', head);
    }
    add(new THREE.BoxGeometry(0.14 * H, 0.016 * H, 0.016 * H), [0, eyeY + 0.015 * H, faceZ + 0.065 * H], frameMat, 'Glasses bridge', head);
  } else if (gear.headwear === 'visor') {
    const glass = mat(iris, { roughness: 0.1, metalness: 0.5, emissive: iris, emissiveIntensity: 0.75, opacity: 0.82 });
    add(new THREE.CylinderGeometry(0.45 * H, 0.44 * H, 0.16 * H, 28, 1, true, -0.95, 1.9), [0, eyeY, 0.02 * H], glass, 'Sci-fi visor', head);
    add(new THREE.TorusGeometry(0.445 * H, 0.018 * H, 8, 28, 1.95), [0, eyeY + 0.08 * H, 0.02 * H], mat(metal, { roughness: 0.3, metalness: 0.8 }), 'Visor frame', head, [Math.PI / 2, 0, -Math.PI * 0.5 - 0.975]);
  } else if (gear.headwear === 'goggles') {
    const bandMat = mat(leather, { roughness: 0.75 });
    const brass = mat(gold, { roughness: 0.32, metalness: 0.8 });
    const lensMat = mat('#82d9e8', { roughness: 0.1, metalness: 0.2, emissive: '#2c8fa3', emissiveIntensity: 0.4, opacity: 0.72 });
    add(new THREE.TorusGeometry(0.45 * H, 0.028 * H, 8, 32), [0, headY + 0.28 * H, -0.02 * H], bandMat, 'Goggle strap', head, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.115 * H, 0.115 * H, 0.085 * H, 20), [s * 0.17 * H, headY + 0.28 * H, 0.39 * H], brass, 'Goggle cup', head, [Math.PI / 2, 0, 0]);
      add(new THREE.CircleGeometry(0.095 * H, 18), [s * 0.17 * H, headY + 0.28 * H, 0.435 * H], lensMat, 'Goggle lens', head);
    }
  } else if (gear.headwear === 'crown') {
    const crownMat = mat(gold, { roughness: 0.26, metalness: 0.9 });
    const cy = headY + 0.48 * H;
    add(new THREE.CylinderGeometry(0.37 * H, 0.34 * H, 0.14 * H, 24, 1, true), [0, cy, -0.03 * H], mat(gold, { roughness: 0.26, metalness: 0.9, doubleSide: true }), 'Crown band', head);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      add(new THREE.ConeGeometry(0.075 * H, i % 2 === 0 ? 0.2 * H : 0.13 * H, 4), [Math.cos(a) * 0.34 * H, cy + (i % 2 === 0 ? 0.14 : 0.11) * H, -0.03 * H + Math.sin(a) * 0.34 * H], crownMat, 'Crown spike', head);
    }
    add(new THREE.OctahedronGeometry(0.048 * H, 0), [0, cy + 0.02 * H, 0.33 * H], mat(iris, { roughness: 0.15, emissive: iris, emissiveIntensity: 0.45 }), 'Crown gem', head);
  } else if (gear.headwear === 'halo') {
    const haloMat = mat(gold, { roughness: 0.2, metalness: 0.6, emissive: gold, emissiveIntensity: 0.95 });
    add(new THREE.TorusGeometry(0.39 * H, 0.026 * H, 12, 36), [0, headY + 0.72 * H, -0.04 * H], haloMat, 'Halo', head, [Math.PI / 2 - 0.12, 0, 0]);
  } else if (gear.headwear === 'beanie') {
    const knit = mat(cloth, { roughness: 0.92 });
    add(new THREE.SphereGeometry(0.49 * H, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), [0, headY + 0.22 * H, -0.04 * H], knit, 'Beanie dome', head, [-0.14, 0, 0]);
    add(new THREE.TorusGeometry(0.455 * H, 0.07 * H, 12, 32), [0, headY + 0.23 * H, -0.03 * H], mat(leather, { roughness: 0.9 }), 'Beanie cuff', head, [Math.PI / 2 - 0.14, 0, 0]);
    add(new THREE.SphereGeometry(0.11 * H, 16, 12), [0, headY + 0.66 * H, -0.18 * H], knit, 'Beanie pom', head);
  }

  // --- Species / Ears / Horns ---
  if (gear.ears === 'elf') {
    for (const s of [-1, 1]) {
      const m = add(new THREE.ConeGeometry(0.08 * H, 0.34 * H, 10), [s * 0.49 * H, headY + 0.06 * H, -0.04 * H], mat(skin, { roughness: 0.58 }), 'Elf ear', head, [0.15, -s * 0.25, -s * 1.18]);
      m.scale.set(0.65, 1, 0.55);
    }
  } else if (gear.ears === 'cat' || gear.ears === 'fox') {
    const tall = gear.ears === 'fox' ? 1.32 : 1;
    for (const s of [-1, 1]) {
      add(new THREE.ConeGeometry(0.15 * H, 0.32 * H * tall, 4), [s * 0.27 * H, headY + 0.52 * H, -0.02 * H], mat(hair, { roughness: 0.8 }), 'Animal ear', head, [0.1, s * 0.35, -s * 0.32]);
      add(new THREE.ConeGeometry(0.085 * H, 0.21 * H * tall, 4), [s * 0.265 * H, headY + 0.51 * H, 0.035 * H], mat('#d69a8d', { roughness: 0.72 }), 'Inner ear', head, [0.1, s * 0.35, -s * 0.32]);
    }
  } else if (gear.ears === 'rabbit') {
    for (const s of [-1, 1]) {
      const outer = add(new THREE.CapsuleGeometry(0.075 * H, 0.52 * H, 6, 12), [s * 0.18 * H, headY + 0.74 * H, -0.06 * H], mat(hair, { roughness: 0.82 }), 'Rabbit ear', head, [-0.14, 0, -s * 0.14]);
      outer.scale.set(1, 1, 0.55);
      const inner = add(new THREE.CapsuleGeometry(0.042 * H, 0.38 * H, 4, 10), [s * 0.18 * H, headY + 0.72 * H, -0.015 * H], mat('#e0a69b', { roughness: 0.7 }), 'Rabbit inner ear', head, [-0.14, 0, -s * 0.14]);
      inner.scale.set(1, 1, 0.4);
    }
  } else if (gear.ears === 'horns') {
    const hornMat = mat(leather, { roughness: 0.42, metalness: 0.18 });
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        [s * 0.26 * H, headY + 0.36 * H, 0.04 * H],
        [s * 0.42 * H, headY + 0.54 * H, -0.06 * H],
        [s * 0.36 * H, headY + 0.76 * H, 0.06 * H]
      ].map(v => new THREE.Vector3(...v)));
      add(new THREE.TubeGeometry(curve, 16, 0.065 * H, 10, false), [0, 0, 0], hornMat, 'Curved horn', head);
      add(new THREE.ConeGeometry(0.055 * H, 0.18 * H, 10), [s * 0.34 * H, headY + 0.82 * H, 0.11 * H], hornMat, 'Horn tip', head, [0.45, 0, s * 0.25]);
    }
  } else if (gear.ears === 'antlers') {
    const antlerMat = mat('#c8b698', { roughness: 0.65 });
    for (const s of [-1, 1]) {
      const main = new THREE.CatmullRomCurve3([
        [s * 0.24 * H, headY + 0.38 * H, -0.02 * H],
        [s * 0.44 * H, headY + 0.62 * H, -0.08 * H],
        [s * 0.54 * H, headY + 0.96 * H, -0.04 * H]
      ].map(v => new THREE.Vector3(...v)));
      add(new THREE.TubeGeometry(main, 12, 0.03 * H, 8, false), [0, 0, 0], antlerMat, 'Antler beam', head);
      for (const [t, dx, dy, dz] of [[0.42, 0.12, 0.22, 0.12], [0.7, -0.08, 0.22, 0.14]]) {
        const pt = main.getPoint(t);
        const tine = new THREE.CatmullRomCurve3([pt, pt.clone().add(new THREE.Vector3(s * dx * H, dy * H, dz * H))]);
        add(new THREE.TubeGeometry(tine, 6, 0.02 * H, 6, false), [0, 0, 0], antlerMat, 'Antler tine', head);
      }
    }
  }

  // --- Shoulders ---
  if (gear.shoulders === 'pauldrons') {
    const pMat = mat(metal, { roughness: 0.3, metalness: 0.85 });
    for (const s of [-1, 1]) {
      const b = { mode: 'bone', bone: (s > 0 ? 'Left' : 'Right') + 'UpperArm' };
      const g = new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
      add(g, [s * sH * 1.0, shoulderY + 0.02, 0], pMat, 'Knight pauldron', b, [0, 0, -s * 0.32]);
      add(new THREE.TorusGeometry(0.305, 0.028, 8, 22), [s * sH * 1.0, shoulderY + 0.02, 0], mat(gold, { roughness: 0.3, metalness: 0.8 }), 'Pauldron trim', b, [Math.PI / 2, 0, -s * 0.32]);
    }
  } else if (gear.shoulders === 'mantle') {
    const furMat = mat(hair, { roughness: 0.94 });
    add(new THREE.TorusGeometry(sH * 0.86, 0.21, 10, 28), [0, shoulderY + 0.08, -0.06], furMat, 'Fur mantle', chest, [Math.PI / 2 + 0.16, 0, 0]).scale.set(1.06, 0.72, 0.95);
  } else if (gear.shoulders === 'epaulettes') {
    const goldMat = mat(gold, { roughness: 0.3, metalness: 0.85 });
    for (const s of [-1, 1]) {
      const b = { mode: 'bone', bone: (s > 0 ? 'Left' : 'Right') + 'UpperArm' };
      add(new THREE.BoxGeometry(0.36, 0.08, 0.26), [s * sH * 0.96, shoulderY + 0.16, 0], mat(cloth, { roughness: 0.7 }), 'Epaulette base', b, [0, 0, -s * 0.16]);
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.022, 0.022, 0.15, 6), [s * (sH * 0.96 + 0.18), shoulderY + 0.07, -0.08 + i * 0.08], goldMat, 'Epaulette fringe', b);
    }
  }

  // --- Back items ---
  if (gear.back === 'cape') {
    const shape = new THREE.Shape();
    shape.moveTo(-sH * 0.78, shoulderY + 0.06);
    shape.lineTo(sH * 0.78, shoulderY + 0.06);
    shape.quadraticCurveTo(sH * 0.95, hipY, sH * 1.05, 0.52);
    shape.lineTo(-sH * 1.05, 0.52);
    shape.quadraticCurveTo(-sH * 0.95, hipY, -sH * 0.78, shoulderY + 0.06);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.055, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
    const cape = add(geo, [0, 0, -depthB - 0.15], mat(cloth, { roughness: 0.88, doubleSide: true }), 'Flowing cape', chest, [0.1, 0, 0]);
    cape.position.z = -depthB - 0.08;
    cape.position.y = 0.15;
    add(new THREE.BoxGeometry(sH * 1.62, 0.11, 0.08), [0, shoulderY + 0.08, -depthB - 0.03], mat(gold, { roughness: 0.35, metalness: 0.8 }), 'Cape clasp', chest);
  } else if (gear.back === 'wings' || gear.back === 'angelWings') {
    const feather = gear.back === 'angelWings';
    const wMat = mat(feather ? '#e8eef2' : cloth, { roughness: feather ? 0.72 : 0.52, doubleSide: true });
    const boneMat = mat(feather ? gold : leather, { roughness: 0.45, metalness: feather ? 0.4 : 0.1 });
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      if (feather) {
        sh.moveTo(0, 0);
        sh.quadraticCurveTo(s * 0.95, 0.95, s * 1.65, 0.72);
        sh.quadraticCurveTo(s * 1.5, 0.12, s * 1.25, -0.32);
        sh.quadraticCurveTo(s * 0.95, -0.68, s * 0.55, -0.82);
        sh.quadraticCurveTo(s * 0.25, -0.5, 0, -0.2);
      } else {
        sh.moveTo(0, 0);
        sh.lineTo(s * 0.85, 0.92);
        sh.lineTo(s * 1.55, 0.65);
        sh.lineTo(s * 1.15, -0.1);
        sh.lineTo(s * 0.9, -0.62);
        sh.lineTo(s * 0.5, -0.28);
        sh.lineTo(s * 0.15, -0.58);
      }
      sh.closePath();
      const wing = add(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), [s * 0.14, shoulderY - 0.12, -depthB - 0.12], wMat, feather ? 'Feathered wing' : 'Dragon wing', chest, [0.06, -s * 0.32, 0]);
      add(new THREE.CylinderGeometry(0.032, 0.022, 1.05, 8), [s * 0.48, shoulderY + 0.3, -depthB - 0.1], boneMat, 'Wing spar', chest, [0.06, -s * 0.32, -s * 0.75]);
      wing.castShadow = true;
    }
  } else if (gear.back === 'pack') {
    add(new THREE.BoxGeometry(sH * 1.15, p.torso * 0.58, 0.42), [0, hipY + p.torso * 0.55, -depthB - 0.22], mat(leather, { roughness: 0.82 }), 'Field pack', chest);
    add(new THREE.BoxGeometry(sH * 1.2, 0.16, 0.46), [0, hipY + p.torso * 0.83, -depthB - 0.23], mat(cloth, { roughness: 0.84 }), 'Pack flap', chest);
    add(new THREE.CylinderGeometry(0.11, 0.11, sH * 1.25, 14), [0, hipY + p.torso * 0.93, -depthB - 0.22], mat(cloth, { roughness: 0.9 }), 'Bedroll', chest, [0, 0, Math.PI / 2]);
  } else if (gear.back === 'quiver') {
    add(new THREE.CylinderGeometry(0.14, 0.11, 1.15, 14), [0.18, hipY + p.torso * 0.62, -depthB - 0.16], mat(leather, { roughness: 0.8 }), 'Quiver', chest, [0.1, 0, -0.45]);
    for (let i = -1; i <= 1; i++) {
      add(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 6), [0.34 + i * 0.055, shoulderY + 0.22, -depthB - 0.16 + i * 0.03], mat('#d6c6a5', { roughness: 0.6 }), 'Arrow shaft', chest, [0.1, 0, -0.45]);
      add(new THREE.BoxGeometry(0.055, 0.14, 0.012), [0.41 + i * 0.055, shoulderY + 0.39, -depthB - 0.15 + i * 0.03], mat(cloth, { roughness: 0.7 }), 'Arrow fletching', chest, [0.1, 0, -0.45]);
    }
  } else if (gear.back === 'jetpack') {
    const packMat = mat(metal, { roughness: 0.32, metalness: 0.85 });
    const glow = mat('#4de6e8', { roughness: 0.15, emissive: '#22c2cc', emissiveIntensity: 1.2 });
    add(new THREE.BoxGeometry(sH * 0.92, p.torso * 0.56, 0.34), [0, hipY + p.torso * 0.58, -depthB - 0.18], packMat, 'Jetpack chassis', chest);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.11, 0.13, p.torso * 0.58, 16), [s * sH * 0.52, hipY + p.torso * 0.55, -depthB - 0.22], mat(cloth, { roughness: 0.4, metalness: 0.5 }), 'Thruster pod', chest);
      add(new THREE.ConeGeometry(0.09, 0.22, 12), [s * sH * 0.52, hipY + p.torso * 0.18, -depthB - 0.22], glow, 'Thruster glow', chest, [Math.PI, 0, 0]);
    }
  } else if (gear.back === 'scabbard') {
    add(new THREE.BoxGeometry(0.14, 1.55, 0.065), [0.08, hipY + p.torso * 0.55, -depthB - 0.14], mat(leather, { roughness: 0.72 }), 'Scabbard', chest, [0, 0, -0.52]);
    add(new THREE.BoxGeometry(0.36, 0.06, 0.08), [0.46, shoulderY + 0.14, -depthB - 0.14], mat(gold, { roughness: 0.3, metalness: 0.85 }), 'Scabbard hilt guard', chest, [0, 0, -0.52]);
    add(new THREE.CylinderGeometry(0.032, 0.032, 0.32, 8), [0.55, shoulderY + 0.28, -depthB - 0.14], mat(cloth, { roughness: 0.7 }), 'Scabbard grip', chest, [0, 0, -0.52]);
  }

  // --- Neck ---
  if (gear.neck === 'scarf') {
    add(new THREE.TorusGeometry(0.24 * H + 0.045, 0.095, 10, 28), [0, neckY + 0.04, 0], mat(cloth, { roughness: 0.92 }), 'Scarf wrap', chest, [Math.PI / 2, 0, 0]);
    add(new THREE.BoxGeometry(0.19, 0.78, 0.065), [0.16, neckY - 0.32, depthB + 0.16], mat(cloth, { roughness: 0.92 }), 'Scarf tail', chest, [-0.14, 0, -0.14]);
  } else if (gear.neck === 'pendant') {
    add(new THREE.TorusGeometry(0.2 * H + 0.04, 0.013, 8, 24), [0, neckY - 0.06, 0.06], mat(gold, { roughness: 0.25, metalness: 0.9 }), 'Pendant chain', chest, [Math.PI / 2 + 0.52, 0, 0]);
    add(new THREE.OctahedronGeometry(0.075, 0), [0, shoulderY - 0.02, depthB + 0.16], mat(iris, { roughness: 0.18, emissive: iris, emissiveIntensity: 0.5 }), 'Pendant gem', chest);
  } else if (gear.neck === 'choker') {
    add(new THREE.TorusGeometry(0.21 * H + 0.025, 0.028, 8, 28), [0, neckY + 0.07, 0], mat(leather, { roughness: 0.5 }), 'Choker', chest, [Math.PI / 2, 0, 0]);
    add(new THREE.SphereGeometry(0.032, 10, 8), [0, neckY + 0.07, 0.22 * H + 0.04], mat(gold, { roughness: 0.25, metalness: 0.9 }), 'Choker stud', chest);
  }

  // --- Facial markings ---
  if (gear.facial === 'freckles') {
    const fMat = mat('#7a4b32', { roughness: 0.8 });
    for (const s of [-1, 1]) {
      for (const [dx, dy] of [[0.14, -0.02], [0.19, -0.05], [0.23, -0.01], [0.16, -0.08], [0.24, -0.06]]) {
        add(new THREE.SphereGeometry(0.011 * H, 6, 6), [s * dx * H, headY + dy * H, faceZ + 0.022 * H], fMat, 'Freckle', head);
      }
    }
  } else if (gear.facial === 'blush') {
    const bMat = mat('#e37888', { roughness: 0.9, opacity: 0.48 });
    for (const s of [-1, 1]) {
      const m = add(new THREE.SphereGeometry(0.075 * H, 12, 8), [s * 0.22 * H, headY - 0.05 * H, faceZ - 0.01 * H], bMat, 'Blush', head);
      m.scale.set(1.25, 0.55, 0.25);
    }
  } else if (gear.facial === 'scar') {
    add(new THREE.BoxGeometry(0.022 * H, 0.28 * H, 0.028 * H), [-eyeX, eyeY - 0.02 * H, faceZ + 0.032 * H], mat('#965852', { roughness: 0.72 }), 'Cheek scar', head, [0, 0, 0.28]);
  } else if (gear.facial === 'visorStripe') {
    add(new THREE.BoxGeometry(0.46 * H, 0.055 * H, 0.04 * H), [0, eyeY - 0.095 * H, faceZ + 0.02 * H], mat(cloth, { roughness: 0.75 }), 'Warpaint stripe', head);
  } else if (gear.facial === 'goatee') {
    add(new THREE.ConeGeometry(0.095 * H, 0.16 * H, 10), [0, headY - 0.43 * H, faceZ - 0.11 * H], mat(hair, { roughness: 0.88 }), 'Goatee', head, [Math.PI, 0, 0]);
  }

  // --- Handheld props ---
  if (gear.prop === 'staff') {
    const h = handAnchor(p, L, 1);
    add(new THREE.CylinderGeometry(0.032, 0.04, 4.4, 10), [h[0], h[1] + 0.45, h[2] + 0.06], mat(leather, { roughness: 0.78 }), 'Arcane staff shaft', leftHand, [0.06, 0, -0.06]);
    add(new THREE.TorusGeometry(0.18, 0.028, 10, 24), [h[0] + 0.13, h[1] + 2.75, h[2] + 0.19], mat(gold, { roughness: 0.28, metalness: 0.9 }), 'Staff cradle', leftHand);
    add(new THREE.OctahedronGeometry(0.11, 0), [h[0] + 0.13, h[1] + 2.75, h[2] + 0.19], mat(iris, { roughness: 0.12, emissive: iris, emissiveIntensity: 1.0 }), 'Staff crystal', leftHand);
  } else if (gear.prop === 'sword') {
    const h = handAnchor(p, L, 1);
    add(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 8), [h[0], h[1], h[2] + 0.05], mat(leather, { roughness: 0.7 }), 'Sword grip', leftHand, [0.35, 0, -0.18]);
    add(new THREE.BoxGeometry(0.38, 0.065, 0.085), [h[0] + 0.03, h[1] + 0.18, h[2] + 0.12], mat(gold, { roughness: 0.3, metalness: 0.88 }), 'Sword crossguard', leftHand, [0.35, 0, -0.18]);
    add(new THREE.BoxGeometry(0.11, 1.85, 0.035), [h[0] + 0.2, h[1] + 1.06, h[2] + 0.46], mat(metal, { roughness: 0.2, metalness: 0.95 }), 'Sword blade', leftHand, [0.35, 0, -0.18]);
    add(new THREE.ConeGeometry(0.075, 0.24, 4), [h[0] + 0.38, h[1] + 1.98, h[2] + 0.82], mat(metal, { roughness: 0.2, metalness: 0.95 }), 'Sword tip', leftHand, [0.35, Math.PI / 4, -0.18]);
  } else if (gear.prop === 'shield') {
    const h = handAnchor(p, L, -1);
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.62); sh.lineTo(0.48, 0.62); sh.lineTo(0.44, -0.15); sh.lineTo(0, -0.78); sh.lineTo(-0.44, -0.15); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), [h[0] - 0.12, h[1] + 0.1, h[2] + 0.18], mat(cloth, { roughness: 0.48, metalness: 0.25 }), 'Shield face', rightHand, [0, -0.35, 0]);
    add(new THREE.SphereGeometry(0.16, 16, 12), [h[0] - 0.14, h[1] + 0.1, h[2] + 0.28], mat(gold, { roughness: 0.25, metalness: 0.9 }), 'Shield boss', rightHand);
  } else if (gear.prop === 'lantern') {
    const h = handAnchor(p, L, 1);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 6), [h[0], h[1] - 0.26, h[2] + 0.08], mat('#ffcf78', { roughness: 0.2, emissive: '#ffaa44', emissiveIntensity: 1.25 }), 'Lantern core', leftHand);
    add(new THREE.ConeGeometry(0.16, 0.13, 6), [h[0], h[1] - 0.06, h[2] + 0.08], mat(metal, { roughness: 0.3, metalness: 0.85 }), 'Lantern cap', leftHand);
    add(new THREE.CylinderGeometry(0.13, 0.15, 0.05, 6), [h[0], h[1] - 0.41, h[2] + 0.08], mat(metal, { roughness: 0.3, metalness: 0.85 }), 'Lantern base', leftHand);
  } else if (gear.prop === 'book') {
    const h = handAnchor(p, L, -1);
    add(new THREE.BoxGeometry(0.42, 0.52, 0.09), [h[0] - 0.04, h[1] + 0.06, h[2] + 0.18], mat(cloth, { roughness: 0.72 }), 'Spellbook cover', rightHand, [-0.55, 0.25, 0.15]);
    add(new THREE.BoxGeometry(0.36, 0.46, 0.065), [h[0] - 0.01, h[1] + 0.06, h[2] + 0.18], mat('#f2e6cf', { roughness: 0.9 }), 'Spellbook pages', rightHand, [-0.55, 0.25, 0.15]);
  } else if (gear.prop === 'wand') {
    const h = handAnchor(p, L, 1);
    add(new THREE.CylinderGeometry(0.016, 0.028, 1.05, 8), [h[0] + 0.08, h[1] + 0.42, h[2] + 0.22], mat(leather, { roughness: 0.65 }), 'Wand shaft', leftHand, [0.45, 0, -0.22]);
    add(new THREE.OctahedronGeometry(0.075, 0), [h[0] + 0.19, h[1] + 0.88, h[2] + 0.45], mat(gold, { roughness: 0.18, emissive: gold, emissiveIntensity: 1.0 }), 'Wand tip', leftHand);
  }

  return added;
}
