// The things you see at the fair, built from simple shapes: prizes, bottles, elephants, gondolas and booths.
import { THREE, join, paint, tint } from './engine.mjs';
import { ELEPHANTS, FERRIS } from './fair.mjs';
import { PRIZES } from './games.mjs';

const T = THREE, box = (w, h, d, c, low) => tint(new T.BoxGeometry(w, h, d), c, low), ball = (r, c, sx = 1, sy = 1, sz = 1, low = c) => tint(new T.SphereGeometry(r, 18, 12).scale(sx, sy, sz), c, low), rod = (a, b, h, c, n = 14) => tint(new T.CylinderGeometry(a, b, h, n), c), cone = (r, h, c, n = 18) => tint(new T.ConeGeometry(r, h, n), c);
export const painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
export const mesh = (parts, material = painted) => { const m = new T.Mesh(parts.isBufferGeometry ? parts : join(parts), material); m.castShadow = m.receiveShadow = true; return m; };
const FONT = '"Arial Black", "Arial Rounded MT Bold", Arial, sans-serif';

/** A lathe bottle; `color` is the glass. Its middle is at the middle of its collision box. */
export function bottle(color) {
  const at = [[0.001, 0], [0.066, 0], [0.07, 0.02], [0.07, 0.19], [0.055, 0.235], [0.026, 0.285], [0.023, 0.36], [0.031, 0.365], [0.031, 0.385], [0.001, 0.386]].map(([x, y]) => new T.Vector2(x, y)), group = new T.Group();
  const glass = new T.Mesh(new T.LatheGeometry(at, 28), new T.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, emissive: color, emissiveIntensity: 0.16 }));
  const label = new T.Mesh(new T.CylinderGeometry(0.0715, 0.0715, 0.09, 28, 1, true), new T.MeshStandardMaterial({ map: paint(256, 64, (g) => { g.fillStyle = '#fff7e8'; g.fillRect(0, 0, 256, 64); g.fillStyle = color; for (let i = 0; i < 4; i++) { g.font = '40px sans-serif'; g.fillText('★', i * 64 + 14, 46); } }), roughness: 0.8 }));
  label.position.y = 0.11; glass.castShadow = true; group.add(glass, label); return group;
}
/** Stuffed animals: the ring settles round the neck. */
export function animal(id, color) {
  const pale = new T.Color(color).lerp(new T.Color('#ffffff'), 0.55).getStyle(), dark = '#1c2230', parts = [[ball(0.1, color, 1, 1.05, 0.9), 0, 0.1, 0], [ball(0.07, pale, 0.95, 1, 0.5), 0, 0.1, 0.062], [ball(0.085, color), 0, 0.255, 0]];
  for (const s of [-1, 1]) parts.push([ball(0.038, color, 1, 0.8, 1.5), s * 0.07, 0.035, 0.075], [ball(0.03, color, 1, 1.6, 1), s * 0.1, 0.135, 0.02, 0, 0, s * 0.6], [ball(0.012, dark), s * 0.033, 0.272, 0.076], [ball(0.004, '#fff'), s * 0.03, 0.277, 0.087]);
  if (id === 'bear') { for (const s of [-1, 1]) parts.push([ball(0.032, color), s * 0.062, 0.325, 0], [ball(0.018, pale, 1, 1, 0.5), s * 0.062, 0.325, 0.026]); parts.push([ball(0.035, pale, 1, 0.8, 0.8), 0, 0.235, 0.072], [ball(0.012, dark, 1.3, 1, 1), 0, 0.247, 0.1]); }
  if (id === 'kitty') { for (const s of [-1, 1]) { parts.push([cone(0.034, 0.065, color, 4), s * 0.055, 0.34, 0, 0, 0.78, -s * 0.25]); for (const y of [0.228, 0.24]) parts.push([rod(0.0015, 0.0015, 0.09, '#ffffff', 4), s * 0.075, y, 0.075, 0, 0, Math.PI / 2 + s * (y - 0.234) * 14]); } parts.push([ball(0.01, '#ff8fb3'), 0, 0.247, 0.086], [ball(0.022, color, 1, 1, 6), 0, 0.06, -0.15, 0.6]); }
  if (id === 'dino') { parts.push([ball(0.05, color, 1, 0.75, 1.2), 0, 0.235, 0.075], [cone(0.05, 0.2, color, 10), 0, 0.06, -0.14, -1.9]); for (let i = 0; i < 6; i++) parts.push([cone(0.022, 0.05, '#ffc33d', 4), 0, 0.345 - i * 0.045, -0.02 - Math.sin(i / 5 * 2.6) * 0.09, -0.35 - i * 0.28]); for (const s of [-1, 1]) parts.push([ball(0.006, dark), s * 0.014, 0.25, 0.132]); }
  return mesh(parts, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
}
export const ringShape = () => new T.TorusGeometry(0.135, 0.016, 10, 40).rotateX(Math.PI / 2);
export function canLook(color) {
  const side = paint(256, 128, (g) => { g.fillStyle = color; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff7e8'; g.fillRect(0, 34, 256, 60); g.fillStyle = color; g.font = '56px sans-serif'; g.textAlign = 'center'; for (const x of [32, 96, 160, 224]) g.fillText('★', x, 84); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 123, 256, 5); });
  const tin = new T.MeshStandardMaterial({ color: '#cfd6dd', metalness: 0.7, roughness: 0.35 }); return [new T.MeshStandardMaterial({ map: side, metalness: 0.25, roughness: 0.4 }), tin, tin];
}
export const ballLook = () => new T.MeshStandardMaterial({ roughness: 0.55, map: paint(256, 128, (g) => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#d6352b'; g.lineWidth = 4; for (const y of [30, 98]) { g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, y + Math.sin(x / 256 * Math.PI * 4) * 14); g.stroke(); } }) });

export const stripes = (a, b, n = 8) => { const t = paint(256, 32, (g) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 256 / n, 0, 256 / n + 1, 32); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
export const planks = () => { const t = paint(256, 256, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = ['#9a6638', '#8d5b31', '#a16d3e', '#925f34'][i]; g.fillRect(0, i * 64, 256, 64); g.strokeStyle = 'rgba(60,30,10,.25)'; g.lineWidth = 1.5; for (let k = 0; k < 7; k++) { const y = i * 64 + 6 + k * 9; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 5, 170, y - 5, 256, y); g.stroke(); } g.fillStyle = 'rgba(40,18,5,.6)'; g.fillRect(0, i * 64, 256, 3); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
export function sign(words, w, h, back = '#a3211a') {
  const map = paint(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = back; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffc44d'; g.lineWidth = 16; g.strokeRect(14, 14, W - 28, H - 28); g.fillStyle = '#fff3d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = H * 0.62; do { g.font = `900 ${px}px ${FONT}`; px -= 3; } while (g.measureText(words).width > W - 110); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowOffsetY = 7; g.fillText(words, W / 2, H / 2 + 4); });
  const m = new T.Mesh(new T.BoxGeometry(w, h, 0.08), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.6 }) : new T.MeshStandardMaterial({ color: '#7a1812' })))); m.castShadow = true; return m;
}
/** The striped roof of a booth, with its scalloped edge. */
export function awning(w, front, back, frontY, backY, cloth) {
  const group = new T.Group(), deep = front - back, long = Math.hypot(deep, backY - frontY), material = new T.MeshStandardMaterial({ map: cloth, side: T.DoubleSide, roughness: 0.85 }), top = new T.Mesh(new T.PlaneGeometry(w, long), material);
  top.rotation.x = -Math.PI / 2 + Math.atan2(backY - frontY, deep); top.position.set(0, (frontY + backY) / 2, (front + back) / 2); top.castShadow = true;
  const s = new T.Shape(), n = 8; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); for (let i = n; i > 0; i--) { const x = -w / 2 + i * w / n; s.lineTo(x, -0.16); s.absarc(x - w / n / 2, -0.16, w / n / 2, 0, -Math.PI, true); } s.lineTo(-w / 2, 0);
  const edge = new T.ShapeGeometry(s), uv = edge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + w / 2) / w, 0.5); const hang = new T.Mesh(edge, material); hang.position.set(0, frontY, front); group.add(top, hang); return group;
}
export function wheelFace() {
  const map = paint(1024, 1024, (g) => {
    g.translate(512, 512); const slice = Math.PI * 2 / PRIZES.length;
    PRIZES.forEach((p, i) => {   // the first prize starts at the top and they run clockwise
      const a = -Math.PI / 2 + i * slice; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 500, a, a + slice); g.closePath(); g.fillStyle = p.color; g.fill(); g.strokeStyle = '#fff9e9'; g.lineWidth = 10; g.stroke();
      g.save(); g.rotate(a + slice / 2 + Math.PI / 2); g.fillStyle = '#172033'; g.textAlign = 'center'; const words = p.label.split(' '); g.font = `900 ${p.points === 100 || words[1] ? 62 : p.label.length > 4 ? 66 : 92}px ${FONT}`; words.forEach((word, k) => g.fillText(word, 0, -365 + k * 66)); g.restore();
    });
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.5 });
}
export function gondola(gold) {
  const c = gold ? '#ffc928' : '#e94f55', trim = gold ? '#fff0a8' : '#ffe0c2', parts = [[rod(0.95, 0.72, 0.62, c, 20), 0, -1.55, 0], [rod(1, 1, 0.09, trim, 20), 0, -1.22, 0], [cone(1.15, 0.5, c, 20), 0, 0.12, 0], [rod(1.17, 1.17, 0.07, trim, 20), 0, -0.13, 0], [ball(0.1, trim), 0, 0.4, 0]];
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; parts.push([rod(0.035, 0.035, 1.1, '#6b4a5c', 6), Math.cos(a) * 0.9, -0.68, Math.sin(a) * 0.9]); }
  return mesh(parts);
}
export const ferrisWheel = () => {
  const { r, cars } = FERRIS, parts = [[rod(0.6, 0.6, 2.7, '#e74c4c', 24), 0, 0, -2.2, Math.PI / 2], [rod(0.32, 0.32, 2.82, '#ffe45e', 20), 0, 0, -2.2, Math.PI / 2]];
  for (const z of [-2.5, -1.2]) { parts.push([tint(new T.TorusGeometry(r, 0.11, 8, 72), '#f2cf57'), 0, 0, z], [tint(new T.TorusGeometry(r * 0.62, 0.06, 6, 60), '#f2cf57'), 0, 0, z]); for (let i = 0; i < cars; i++) { const a = i * Math.PI * 2 / cars; parts.push([rod(0.05, 0.05, r, '#8bbff1', 6), Math.sin(a) * r / 2, -Math.cos(a) * r / 2, z, 0, 0, a]); } }
  for (let i = 0; i < cars; i++) { const a = i * Math.PI * 2 / cars; parts.push([rod(0.06, 0.06, 2.6, '#f2cf57', 8), Math.sin(a) * r, -Math.cos(a) * r, -1.2, Math.PI / 2]); }
  return mesh(parts);
};
const ELEPHANT_COLORS = ['#8b7cf6', '#71c7ec', '#f28bb5', '#65c889', '#f29e4c', '#e8857a'];
/** Faces +Z. Returns the ears apart, so they can flap, and both saddles. */
export function elephant(i) {
  const c = ELEPHANT_COLORS[i], dark = new T.Color(c).multiplyScalar(0.72).getStyle(), pink = '#ffc4d4', group = new T.Group(), trunk = new T.CatmullRomCurve3([[0, 0.3, 1.28], [0, 0.02, 1.6], [0, -0.2, 1.78], [0, -0.1, 2.02], [0, 0.12, 2.08]].map((p) => new T.Vector3(...p)));
  const parts = [[ball(0.72, c, 0.92, 0.88, 1.25, dark), 0, 0, 0], [ball(0.5, c, 1, 1, 0.95, dark), 0, 0.38, 1], [tint(new T.TubeGeometry(trunk, 18, 0.125, 10), c), 0, 0, 0], [rod(0.02, 0.03, 0.5, dark, 6), 0, 0.1, -1.05, -0.7], [ball(0.06, dark), 0, -0.1, -1.2], [cone(0.22, 0.42, '#ffd449'), 0, 1.02, 0.92], [ball(0.07, '#e64d62'), 0, 1.24, 0.92]];
  for (const s of [-1, 1]) { for (const z of [-0.45, 0.45]) parts.push([rod(0.19, 0.21, 0.55, c), s * 0.36, -0.62, z], [rod(0.215, 0.215, 0.07, '#fff3d6'), s * 0.36, -0.87, z]); parts.push([ball(0.075, '#ffffff'), s * 0.27, 0.54, 1.36], [ball(0.045, '#172033'), s * 0.285, 0.55, 1.42], [cone(0.05, 0.3, '#fff9e9', 8), s * 0.2, 0.08, 1.42, 2.1]); }
  const saddle = (seat, trim) => mesh([[ball(0.75, seat, 0.96, 0.9, 0.62), 0, 0.035, -0.08], [box(0.62, 0.16, 0.7, seat), 0, 0.68, -0.1], [box(0.6, 0.42, 0.1, trim), 0, 0.9, -0.46], [box(0.5, 0.07, 0.09, trim), 0, 0.98, 0.3], [rod(0.03, 0.03, 0.3, trim, 6), 0, 0.84, 0.3]]);
  const ears = [-1, 1].map((s) => { const hinge = new T.Group(), ear = mesh([[ball(0.46, c, 0.95, 1.1, 0.13), s * 0.4, 0, 0], [ball(0.36, pink, 0.92, 1.1, 0.12), s * 0.41, -0.01, 0.035]]); hinge.add(ear); hinge.position.set(s * 0.36, 0.46, 0.86); group.add(hinge); return hinge; });
  const body = mesh(parts), gold = saddle('#ffc928', '#fff0a8'), red = saddle('#d84032', '#ffd449'); group.add(body, gold, red); return { group, ears, gold, red };
}
export function carousel() {   // the middle of the elephant ride
  const still = mesh([[rod(ELEPHANTS.r + 1.9, ELEPHANTS.r + 2.1, 0.3, '#9e4a2e', 48), 0, 0.15, 0], [rod(ELEPHANTS.r + 1.7, ELEPHANTS.r + 1.7, 0.03, '#c9774d', 48), 0, 0.31, 0], [rod(0.7, 0.95, 5.2, '#6a397c', 20), 0, 2.8, 0], [rod(1.15, 1.15, 0.25, '#ffd449', 24), 0, 1.4, 0], [rod(1, 1, 0.2, '#ffd449', 24), 0, 3.6, 0]]);
  const tent = new T.Mesh(new T.ConeGeometry(3, 1.7, 24, 1, true), new T.MeshStandardMaterial({ map: stripes('#e64d62', '#fff3d6', 24), side: T.DoubleSide, roughness: 0.8 })); tent.position.y = 6.2; tent.castShadow = true; const top = mesh([[rod(3.05, 3.05, 0.2, '#ffd449', 32), 0, 5.35, 0], [ball(0.3, '#ffd449'), 0, 7.15, 0]]); still.add(tent, top); return still;
}
export { box, ball, rod, cone };
