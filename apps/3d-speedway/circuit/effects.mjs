// Smoke, dust, spray, rain and the black marks tyres leave.
import { THREE } from './three.mjs';

export function createEffects(scene, { calm = false, low = false } = {}) {
  // Puffs
  const N = low ? 220 : 480, pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 4), size = new Float32Array(N), puffs = Array.from({ length: N }, () => ({ life: 0 })); let next = 0;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const cloud = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { scale: { value: 600 } },
    vertexShader: 'attribute vec4 color; attribute float size; uniform float scale; varying vec4 c; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(size * scale / max(-p.z, 0.1), 300.0); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c.rgb, c.a * smoothstep(1.0, 0.1, d)); }',
  })); cloud.frustumCulled = false; scene.add(cloud);

  // Tyre marks, reused in a ring
  const M = 1400, markPos = new Float32Array(M * 12), markIdx = []; let slot = 0; for (let i = 0; i < M; i++) { const a = i * 4; markIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const markGeo = new THREE.BufferGeometry(); markGeo.setAttribute('position', new THREE.BufferAttribute(markPos, 3)); markGeo.setIndex(markIdx);
  const marks = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: 0x0c0c0e, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 })); marks.frustumCulled = false; scene.add(marks);
  const last = new Map();

  // Rain: streaks in a box that travels with the camera
  const R = calm ? 500 : low ? 900 : 2200, rp = new Float32Array(R * 6), end = new Float32Array(R * 2); for (let i = 0; i < R; i++) { const x = Math.random() * 40, y = Math.random() * 22, z = Math.random() * 40; rp.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rainGeo.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const rainU = { eye: { value: new THREE.Vector3() }, move: { value: new THREE.Vector3() }, time: { value: 0 }, tint: { value: new THREE.Color(0xc4d4e0) } };
  const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: rainU,
    vertexShader: 'attribute float end; uniform vec3 eye, move; uniform float time; varying float a; void main(){ vec3 b = vec3(40.0, 22.0, 40.0); vec3 p = position; p.y -= time * 26.0; p = mod(p - eye, b) - b * 0.5 + eye; vec3 fall = vec3(0.0, -26.0, 0.0) - move; p -= fall * 0.022 * end; a = (1.0 - end) * 0.42; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 tint; varying float a; void main(){ gl_FragColor = vec4(tint, a); }' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

  return {
    rain, clear() { puffs.forEach((p) => { p.life = 0; }); markPos.fill(0); markGeo.attributes.position.needsUpdate = true; last.clear(); },
    puff(x, y, z, { vx = 0, vy = 0.6, vz = 0, size: s = 0.6, grow = 1.6, life = 0.9, color = [0.85, 0.85, 0.87], alpha = 0.3 } = {}) {
      const i = next; next = (next + 1) % N; Object.assign(puffs[i], { vx: vx + (Math.random() - 0.5), vy, vz: vz + (Math.random() - 0.5), s, grow, life, full: life, alpha }); pos.set([x, y, z], i * 3); col.set([...color, alpha], i * 4);
    },
    /** Lay a mark under a tyre; pass on = false to lift it. */
    mark(id, x, y, z, h, on) {
      const w = 0.13, a = [x - Math.cos(h) * w, y, z + Math.sin(h) * w], b = [x + Math.cos(h) * w, y, z - Math.sin(h) * w], old = last.get(id);
      if (!on) { last.delete(id); return; }
      if (old && Math.hypot(old[0] - a[0], old[2] - a[2]) < 0.35) return;
      if (old) { markPos.set([...old, ...a, ...b], slot * 12); slot = (slot + 1) % M; markGeo.attributes.position.needsUpdate = true; }
      last.set(id, [...a, ...b]);
    },
    update(dt, camera, height, move, time) {
      for (let i = 0; i < N; i++) { const p = puffs[i]; if (p.life <= 0) { col[i * 4 + 3] = 0; continue; } p.life -= dt; pos[i * 3] += p.vx * dt; pos[i * 3 + 1] += p.vy * dt; pos[i * 3 + 2] += p.vz * dt; const t = 1 - p.life / p.full; size[i] = p.s + p.grow * t; col[i * 4 + 3] = p.alpha * (1 - t); }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.size.needsUpdate = true;
      cloud.material.uniforms.scale.value = height / (2 * Math.tan(camera.fov * Math.PI / 360));
      rainU.eye.value.copy(camera.position); rainU.move.value.copy(move); rainU.time.value = time;
    },
  };
}
