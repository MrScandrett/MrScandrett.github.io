// Shared with the character workshop through its implicit anatomical surface.
// createHead returns an independently poseable mesh. The origin is between the
// ears, +Z faces forward, and size is approximate chin-to-crown height in metres.
import { humanoidLayout, humanoidPrims, headField, facialFeatures } from './design3d/humanoid.mjs';
import { buildField, meshField } from './design3d/body-field.mjs';

export function createHumanRenderer(THREE) {
  const sculpts = new Map();
  const geometries = new Map();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const color = value => new THREE.Color(value);
  const eyeWhite = color('#dbd1bb'), iris = color('#533b29'), pupil = color('#160f0d');

  function sculpt(scalp, profile) {
    const key = [scalp, profile].join('|');
    if (sculpts.has(key)) return sculpts.get(key);
    const p = { head: 1 / 1.04, torso: 1.65, leg: 2.2, shoulders: 1.12, waist: .82,
      arm: 1.85, outfit: 0, jaw: .82 + .1 * profile, eyes: .85, mouth: .94,
      brows: 0, nose: 1 + .12 * profile, hair: scalp === 'covered' ? 0 : .45, hairStyle: 0 };
    const layout = humanoidLayout(p);
    // Red and green channels encode skin and hair weights for recoloring a cast.
    const parts = humanoidPrims(p, v => v === 'hair' ? [0, 1, 0] : [1, 0, 0], { hair: 'hair' });
    if (scalp === 'tonsure') {
      const cap = parts.head.find(part => part.sub);
      cap.sub.push({ c: [0, layout.headY + .68, -.09], r: [.28, .26, .31], soft: .015 });
    }
    const field = headField(parts, layout, .034);
    const data = { surface: meshField(field), features: facialFeatures(field, p, layout), center: layout.headY };
    sculpts.set(key, data);
    return data;
  }

  function buildGeometry(scalp, profile, skin, hair, infant) {
    const { surface, features, center } = sculpt(scalp, profile);
    const positions = Array.from(surface.positions), normals = Array.from(surface.normals);
    const indices = Array.from(surface.indices), colors = [];
    const flesh = color(skin), strands = color(hair);
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 1] -= center;
      const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
      const lip = Math.exp(-((x / .105) ** 2) - ((y + .264) / .035) ** 2) * Math.max(0, Math.min(1, z * 4));
      colors.push(flesh.r * surface.colors[i] + strands.r * surface.colors[i + 1],
        flesh.g * surface.colors[i] * (1 - .38 * lip) + strands.g * surface.colors[i + 1],
        flesh.b * surface.colors[i] * (1 - .21 * lip) + strands.b * surface.colors[i + 1]);
    }
    // Bake eyes and lip crease into the indexed face to keep one draw per head.
    function append(geometry, paint) {
      const offset = positions.length / 3;
      const pos = geometry.attributes.position, normal = geometry.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        positions.push(pos.getX(i), pos.getY(i) - center, pos.getZ(i));
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        const c = paint(normal.getZ(i));
        colors.push(c.r, c.g, c.b);
      }
      for (const index of geometry.index.array) indices.push(index + offset);
      geometry.dispose();
    }
    for (const eye of features.eyes) {
      const globe = new THREE.SphereGeometry(eye.r, 32, 20);
      globe.translate(...eye.c);
      append(globe, facing => facing > .968 ? pupil : facing > .84 ? iris : eyeWhite);
    }
    const crease = new THREE.CatmullRomCurve3(features.mouth.map(point => new THREE.Vector3(...point)));
    const lipShadow = flesh.clone().multiplyScalar(.42);
    append(new THREE.TubeGeometry(crease, 12, .005, 5, false), () => lipShadow);
    const geometry = new THREE.BufferGeometry();
    for (const [name, values] of [['position', positions], ['normal', normals], ['color', colors]]) {
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
    }
    geometry.setIndex(indices);
    if (infant) {
      const points = geometry.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const y = points.getY(i);
        points.setXYZ(i, points.getX(i) * 1.14, y * (y < 0 ? .67 : 1.2), points.getZ(i) * (y < 0 ? .84 : 1.05));
      }
      geometry.computeVertexNormals();
    }
    return geometry;
  }

  function createHead({ skin = '#bd906f', hair = '#36281f', scalp = 'crop', profile = 0, size = .235, infant = false } = {}) {
    const key = [skin, hair, scalp, profile, infant].join('|');
    if (!geometries.has(key)) geometries.set(key, buildGeometry(scalp, profile, skin, hair, infant));
    const head = new THREE.Mesh(geometries.get(key), material);
    head.name = 'Sculpted head';
    head.scale.setScalar(size);
    return head;
  }

  const limbGeometry = new Map();
  const unitSphere = new THREE.SphereGeometry(1, 20, 16);
  let handGeometry;
  function createHand(side, skinMaterial) {
    if (!handGeometry) {
      const masses = [];
      const ell = (c, r) => masses.push({ type: 'ell', c, r, k: .008, color: [1, 1, 1] });
      ell([0, -.025, 0], [.043, .059, .023]);
      for (let finger = 0; finger < 4; finger++) {
        const length = [.035, .039, .036, .029][finger];
        ell([(finger - 1.5) * .018, -.067 - length * .6, .006], [.010, length, .012]);
      }
      ell([-.039, -.041, .013], [.016, .036, .015]);
      const hand = meshField(buildField(masses, { cell: .007, floor: -.16 }));
      handGeometry = new THREE.BufferGeometry();
      handGeometry.setAttribute('position', new THREE.BufferAttribute(hand.positions, 3));
      handGeometry.setAttribute('normal', new THREE.BufferAttribute(hand.normals, 3));
      handGeometry.setIndex(new THREE.BufferAttribute(hand.indices, 1));
    }
    const mesh = new THREE.Mesh(handGeometry, skinMaterial);
    mesh.scale.x = side;
    return mesh;
  }

  // Standalone posed figure. Pass scene materials for skin, clothing and footwear.
  function createFigure({ name = 'Figure', skin, clothing, footwear, hair, profile = 0, seated = false, armsUp = false }) {
    const group = new THREE.Group();
    group.name = name;
    const oval = (label, pos, scale, material = skin) => {
      const part = new THREE.Mesh(unitSphere, material);
      part.name = `${name} ${label}`;
      part.position.set(...pos); part.scale.set(...scale); group.add(part);
      return part;
    };
    const limb = (a, b, radius, endRadius, label, material = skin) => {
      const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
      const delta = end.clone().sub(start);
      const key = [radius, endRadius].join('|');
      if (!limbGeometry.has(key)) limbGeometry.set(key, new THREE.CylinderGeometry(endRadius, radius, 1, 16));
      const part = new THREE.Mesh(limbGeometry.get(key), material);
      part.scale.y = delta.length();
      part.name = `${name} ${label}`;
      part.position.copy(start).add(end).multiplyScalar(0.5);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
      group.add(part);
    };
    const hipY = seated ? 0.56 : 0.96;
    const shoulderY = hipY + 0.63, faceY = shoulderY + 0.37;
    oval("pelvis", [0, hipY, 0], [0.25, 0.19, 0.16], clothing);
    oval("ribcage", [0, hipY + 0.37, -0.015], [0.28, 0.37, 0.17], clothing);
    oval("waist", [0, hipY + 0.12, 0], [0.21, 0.22, 0.15], clothing);
    limb([0, shoulderY, 0], [0, faceY - 0.13, 0], 0.075, 0.07, "neck");
    const head = createHead({ skin: skin.color.getHex(), hair, size: .32, profile });
    head.position.y = faceY;
    group.add(head);

    for (const side of [-1, 1]) {
      const shoulder = [side * 0.25, shoulderY, 0];
      const elbow = seated ? [side * 0.32, hipY + 0.3, 0.15] : [side * (armsUp ? 0.43 : 0.32), shoulderY - (armsUp ? 0.12 : 0.32), 0.02];
      const wrist = seated ? [side * 0.32, hipY + 0.08, 0.42] : [side * (armsUp ? 0.51 : 0.34), shoulderY + (armsUp ? 0.2 : -0.61), 0.12];
      oval("sleeve", shoulder, [0.11, 0.13, 0.12], clothing);
      limb(shoulder, elbow, 0.093, 0.068, "upper arm", clothing);
      oval("elbow", elbow, [0.068, 0.073, 0.068]);
      limb(elbow, wrist, 0.074, 0.042, "forearm");
      const hand = createHand(side, skin);
      hand.position.set(...wrist);
      group.add(hand);
      const hip = [side * 0.13, hipY, 0];
      const knee = seated ? [side * 0.39, 0.22, 0.39] : [side * 0.15, 0.5, 0.025];
      const ankle = seated ? [-side * 0.14, 0.095, 0.49 + side * 0.045] : [side * 0.18, 0.10, 0.025];
      limb(hip, knee, 0.135, 0.095, "thigh", clothing);
      oval("knee", knee, [0.097, 0.10, 0.097], clothing);
      limb(knee, ankle, 0.097, 0.055, "calf", clothing);
      oval("foot", [ankle[0], 0.07, ankle[2] + 0.085], [0.075, 0.065, 0.16], footwear);
      // Long cloth folds make the tunic read as fabric rather than a plastic shell.
      const fold = oval("tunic fold", [side * 0.14, hipY + 0.3, 0.146], [0.017, 0.25, 0.025], clothing);
      fold.rotation.z = side * 0.08;
    }

    group.traverse((child) => { if (child.isMesh) child.castShadow = true; });
    return group;
  }

  return {
    createHead, createHand, createFigure,
    dispose() {
      for (const geometry of geometries.values()) geometry.dispose();
      geometries.clear();
      sculpts.clear();
      material.dispose();
      for (const geometry of limbGeometry.values()) geometry.dispose();
      limbGeometry.clear();
      unitSphere.dispose();
      handGeometry?.dispose();
    }
  };
}
