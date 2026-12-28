// Sky, sun, moon, stars, clouds and the light they give. `hour` runs 0 day → 1 sunset → 2 night.
import { THREE, lerp } from './three.mjs';

const MOODS = [
  { top: 0x3d7fc4, low: 0xbfdcea, glow: 0xfff3d6, sun: 0xfff2dc, power: 3.1, fill: 1.0, ground: 0x6d7a4c, high: 0.82, fog: 0xb4d0dc, expose: 0.95 },
  { top: 0x3a4a86, low: 0xf2a06a, glow: 0xffb45e, sun: 0xffb070, power: 2.7, fill: 0.85, ground: 0x6b5a4c, high: 0.2, fog: 0xd29a80, expose: 1 },
  { top: 0x060b1e, low: 0x2c4270, glow: 0x9db8ff, sun: 0xa8c0ff, power: 1.5, fill: 1.7, ground: 0x3a4a60, high: 0.62, fog: 0x1d2d4d, expose: 1.35 },
];
const c1 = new THREE.Color(), c2 = new THREE.Color();
const mix = (out, a, b, t) => out.copy(c1.set(a)).lerp(c2.set(b), t);

export function createSky(scene, renderer) {
  const uniforms = {
    top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 }, rain: { value: 0 }, time: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `
      uniform vec3 top, low, glow, sun; uniform float night, rain, time; varying vec3 v;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(v); float up = max(d.y, 0.0), near = max(dot(d, sun), 0.0);
        vec3 col = mix(low, top, pow(up, 0.55));
        col += glow * (pow(near, 6.0) * 0.22 + pow(near, 60.0) * 0.4) * (1.0 - rain) * (1.0 - night * 0.7);
        col += glow * smoothstep(0.99935, 0.9996, near) * mix(9.0, 2.2, night) * (1.0 - rain);
        vec2 g = d.xz / (0.35 + up) * 70.0; float s = hash(floor(g)); vec2 q = fract(g) - 0.5;
        col += vec3(0.85, 0.9, 1.0) * step(0.985, s) * smoothstep(0.16, 0.0, length(q)) * night * (1.0 - rain) * smoothstep(0.02, 0.25, up);
        vec2 p = d.xz / (up + 0.13) * 1.15 + time * 0.004;
        float cloud = smoothstep(mix(0.53, 0.22, rain), mix(0.8, 0.62, rain), fbm(p)) * smoothstep(0.015, 0.16, up);
        vec3 white = mix(mix(vec3(1.0), glow, 0.45), low, 0.25) * mix(1.0, 0.16, night) * mix(1.0, 0.62, rain);
        col = mix(col, white, cloud * mix(0.78, 0.9, rain));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), material); dome.renderOrder = -10; dome.frustumCulled = false;
  const mirrorDome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), material), mirror = new THREE.Scene(); mirror.add(mirrorDome);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 320 });
  scene.add(dome, hemi, sun, sun.target); scene.fog = new THREE.Fog(0xffffff, 120, 900);
  const pmrem = new THREE.PMREMGenerator(renderer); let env = null, last = null;

  const sky = {
    night: 0, dir: new THREE.Vector3(),
    set(hour, rain) {
      const i = Math.min(1, Math.floor(hour)), t = hour - i, a = MOODS[i], b = MOODS[i + 1], n = (k) => lerp(a[k], b[k], t);
      sky.night = Math.max(0, hour - 1);
      mix(uniforms.top.value, a.top, b.top, t); mix(uniforms.low.value, a.low, b.low, t); mix(uniforms.glow.value, a.glow, b.glow, t);
      mix(scene.fog.color, a.fog, b.fog, t); mix(sun.color, a.sun, b.sun, t); mix(hemi.groundColor, a.ground, b.ground, t);
      if (rain) {
        const grey = lerp(0.42, 0.05, sky.night), tint = c1.setRGB(grey * 0.9, grey * 0.98, grey * 1.08);
        for (const [c, k] of [[uniforms.top.value, 0.7], [uniforms.low.value, 0.75], [scene.fog.color, 0.8]]) c.lerp(tint, k);
      }
      hemi.color.copy(uniforms.low.value).lerp(c1.set(0xffffff), 0.45);
      const turnBy = 2.5 + hour * 0.35, high = n('high'); sky.dir.set(Math.sin(turnBy) * Math.sqrt(1 - high * high), high, Math.cos(turnBy) * Math.sqrt(1 - high * high));
      uniforms.sun.value.copy(sky.dir); uniforms.night.value = sky.night; uniforms.rain.value = rain;
      sun.intensity = n('power') * (rain ? 0.28 : 1); hemi.intensity = n('fill') * (rain ? 1.25 : 1); renderer.toneMappingExposure = n('expose');
      scene.fog.near = rain ? 40 : 160; scene.fog.far = rain ? 520 : 1150;
      // Paint and wet tarmac mirror the sky, so redraw the mirror when the sky has changed enough to notice.
      const key = `${Math.round(hour * 10)}${rain}`;
      if (key !== last) { last = key; const next = pmrem.fromScene(mirror, 0, 0.1, 100); env?.dispose(); env = next; scene.environment = env.texture; }
      scene.environmentIntensity = lerp(0.55, 0.8, sky.night);
    },
    follow(at, time) {
      dome.position.set(at.x, 0, at.z); uniforms.time.value = time;
      const x = Math.round(at.x / 2) * 2, z = Math.round(at.z / 2) * 2;
      sun.target.position.set(x, at.y, z); sun.position.set(x, at.y, z).addScaledVector(sky.dir, 160);
    },
  };
  return sky;
}
