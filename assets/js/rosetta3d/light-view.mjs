/* rosetta3d/light-view.mjs: draws the sky, the sun or moon, fog and lamps of a level with Three.js. The numbers come from lighting.mjs.
 *
 *   const lights = createLightView(THREE, view, levelView);
 *   lights.sync(level);                                  // after every change
 *   lights.update(dt, { eye, focus, seconds, under });   // every frame, after things have moved
 */
import { createSlots, flicker, skyAt } from './lighting.mjs';

const PLAIN = { day: { back: '#bcd9ee', sun: '#fff2dd', power: 2.6, fill: 1.9 }, night: { back: '#26364d', sun: '#c4d4ff', power: 1.5, fill: 1.5 } };
const DEEP = '#1d5a78', AWAY = 30;

/* Bright light bends towards white instead of cutting off flat, and everything darker is left exactly as it was. */
const SHOULDER = `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure; float p = max( color.r, max( color.g, color.b ) ); if ( p < 0.7 ) return color;
  float n = 1.0 - 0.09 / ( p - 0.4 ); color *= n / p; return mix( color, vec3( n ), 1.0 - 1.0 / ( 0.12 * ( p - n ) + 1.0 ) ); }`;

const DOME_VS = 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }';
const DOME_FS = `varying vec3 vDir; uniform vec3 overhead, horizon, sun, moon, sunColor; uniform float stars, haze, up;
  float hash( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  void main() {
    vec3 d = normalize( vDir ); float h = max( d.y, 0.0 ), clear = 1.0 - haze;
    vec3 c = mix( horizon, overhead, pow( smoothstep( 0.0, 0.75, h ), 0.6 ) );
    float s = max( dot( d, sun ), 0.0 ), m = dot( d, moon ), above = smoothstep( -0.01, 0.03, d.y );
    c += sunColor * ( pow( s, 6.0 ) * 0.16 + pow( s, 60.0 ) * 0.25 ) * up * above;
    c = mix( c, vec3( 1.0, 0.96, 0.86 ), smoothstep( 0.99925, 0.9995, s ) * above * clear );
    c += vec3( 0.35, 0.42, 0.6 ) * pow( max( m, 0.0 ), 90.0 ) * 0.35 * above * clear * stars;
    c = mix( c, vec3( 0.9, 0.92, 0.95 ), smoothstep( 0.99945, 0.9997, m ) * above * clear );
    vec3 g = d * 90.0, cell = floor( g ); float r = hash( cell ), far = length( fract( g ) - 0.5 );
    c += vec3( 0.85, 0.9, 1.0 ) * step( 0.965, r ) * smoothstep( 0.4, 0.08, far ) * ( 0.4 + 0.6 * fract( r * 341.0 ) ) * stars * smoothstep( 0.02, 0.3, d.y );
    c += ( hash( vec3( gl_FragCoord.xy, 1.0 ) ) - 0.5 ) / 255.0;
    gl_FragColor = vec4( c, 1.0 );
    #include <colorspace_fragment>
  }`;

function haloTexture(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of [[0, 1], [0.2, 0.45], [0.5, 0.12], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createLightView(THREE, { scene, renderer, constrained }, levelView) {
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, SHOULDER);
  renderer.toneMapping = THREE.CustomToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const fill = new THREE.HemisphereLight('#eaf4ff', '#6d7a64', 1.9), key = new THREE.DirectionalLight('#fff2dd', 2.6), sharp = constrained ? 1024 : 2048;
  key.castShadow = true; key.shadow.mapSize.set(sharp, sharp); key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
  const back = new THREE.Color(), deep = new THREE.Color(DEEP), fog = new THREE.Fog('#bcd9ee', 35, 90);
  const uniforms = { overhead: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3() }, stars: { value: 0 }, haze: { value: 0 }, up: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ vertexShader: DOME_VS, fragmentShader: DOME_FS, uniforms, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  dome.frustumCulled = false; dome.renderOrder = -10; dome.visible = false;
  scene.background = back; scene.fog = fog; scene.add(fill, key, key.target, dome);

  /* Lamps. Three.js rebuilds every material when the number of lights changes, so each kind has a fixed set that lamps take turns in. */
  const KINDS = { glow: constrained ? [0, 3] : [2, 4], spot: constrained ? [0, 2] : [1, 2] };   // [with shadows, without]
  const sets = [], halo = haloTexture(THREE), halos = new Map(), still = matchMedia('(prefers-reduced-motion: reduce)');
  let level = null, lamps = [], work = false, jump = true;
  const at = new THREE.Vector3(), down = new THREE.Vector3(), turn = new THREE.Quaternion(), tint = new THREE.Color();
  const srgb = (color, [r, g, b]) => color.setRGB(r, g, b, THREE.SRGBColorSpace);

  function build() {
    for (const kind of ['glow', 'spot']) for (const shadow of [true, false]) {
      const have = sets.find((s) => s.kind === kind && s.shadow === shadow), here = lamps.filter((o) => o.light.kind === kind).length, [dark, plain] = KINDS[kind];
      const count = !here ? 0 : shadow ? dark : here > dark ? plain : 0;
      if ((have?.lights.length || 0) === count) continue;
      if (have) { for (const l of have.lights) { l.removeFromParent(); l.target?.removeFromParent(); l.dispose(); } sets.splice(sets.indexOf(have), 1); }
      if (!count) continue;
      const lights = Array.from({ length: count }, () => {
        const l = kind === 'spot' ? new THREE.SpotLight('#fff', 0, 10, 0.5, 0.4, 2) : new THREE.PointLight('#fff', 0, 10, 2);
        l.castShadow = shadow; if (shadow) { const n = kind === 'spot' ? 1024 : 512; l.shadow.mapSize.set(n, n); l.shadow.bias = -0.002; l.shadow.normalBias = 0.04; l.shadow.camera.near = 0.08; }
        scene.add(l); if (l.target) scene.add(l.target);
        return l;
      });
      sets.push({ kind, shadow, lights, ...createSlots(count) }); jump = true;
    }
  }
  function sync(next) {
    if (level && next.name !== level.name) jump = true;
    level = next; lamps = level.objects.filter((o) => o.light); build();
    const live = new Set(lamps.map((o) => o.id));
    for (const [id, s] of halos) if (!live.has(id)) { s.removeFromParent(); s.material.dispose(); halos.delete(id); }
    for (const o of lamps) if (!halos.has(o.id)) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.renderOrder = 3; scene.add(s); halos.set(o.id, s);
    }
  }

  function drawSky(seconds, under, editing) {
    let near, far, dir;
    dome.visible = !!level.sky && !under;
    if (level.sky) {
      const s = skyAt(level.sky, editing ? 0 : seconds); dir = s.key.dir;
      srgb(back, s.horizon); srgb(uniforms.horizon.value, s.horizon); srgb(uniforms.overhead.value, s.overhead); srgb(uniforms.sunColor.value, s.key.color);
      uniforms.sun.value.set(...s.sun); uniforms.moon.value.set(...s.moon); uniforms.stars.value = s.stars; uniforms.haze.value = s.haze; uniforms.up.value = Math.min(1, Math.max(0, (s.height + 8) / 10));
      srgb(key.color, s.key.color); key.intensity = s.key.power; srgb(fill.color, s.fill.sky); srgb(fill.groundColor, s.fill.ground); fill.intensity = s.fill.power; ({ near, far } = s.fog);
      dome.userData.night = s.night;
    } else {
      const p = PLAIN[document.documentElement.dataset.lighting === 'night' ? 'night' : 'day']; dir = [0.458, 0.814, 0.356]; near = 35; far = 90;
      back.set(p.back); key.color.set(p.sun); key.intensity = p.power; fill.color.set('#eaf4ff'); fill.groundColor.set('#6d7a64'); fill.intensity = p.fill; dome.userData.night = 0.2;
    }
    if (editing && work) { fill.intensity = Math.max(fill.intensity, 2.2); fill.color.set('#ffffff'); near = 60; far = 180; }
    if (under) { back.copy(deep); near = 1; far = 22; }
    fog.color.copy(back); fog.near = near; fog.far = far;
    return dir;
  }

  function drawLamps(dt, seconds, focus) {
    const place = new Map();
    for (const o of lamps) {
      const mesh = levelView.meshOf(o.id); if (!mesh) continue;
      if (!mesh.visible || mesh.userData.dark) { mesh.material.emissive.set(0); halos.get(o.id).visible = false; continue; }   // hidden or switched off by a rule
      halos.get(o.id).visible = true;
      const wave = o.light.flicker && !still.matches ? flicker(seconds, o.id.length * 3 + o.id.charCodeAt(o.id.length - 1)) : 1;
      place.set(o.id, { o, mesh, wave });
      const s = halos.get(o.id), wide = Math.max(...o.size) + 0.5 + 0.12 * Math.sqrt(o.light.power); s.position.copy(mesh.position); s.scale.setScalar(wide * 2.2);
      s.material.color.set(o.light.color); s.material.opacity = Math.min(1, o.light.power / 5) * (0.12 + 0.4 * dome.userData.night) * wave;
      mesh.material.emissive.set(o.light.color); mesh.material.emissiveIntensity = Math.min(1, 0.4 + o.light.power / 10) * 0.9 * wave;
    }
    const offers = (kind) => [...place.values()].filter((p) => p.o.light.kind === kind).map((p) => ({ id: p.o.id, score: p.o.light.power ? p.o.light.reach * 1.2 + 18 - p.mesh.position.distanceTo(focus) : 0 })).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
    for (const kind of ['glow', 'spot']) {
      const all = offers(kind), dark = sets.find((s) => s.kind === kind && s.shadow), plain = sets.find((s) => s.kind === kind && !s.shadow);
      dark?.update(all, dt, jump); const taken = new Set(dark?.slots.filter((s) => all.slice(0, dark.slots.length).some((o) => o.id === s.id)).map((s) => s.id));
      plain?.update(all.filter((o) => !taken.has(o.id)), dt, jump);
      for (const set of [dark, plain]) set?.lights.forEach((l, i) => {
        const { id, gain } = set.slots[i], p = place.get(id);
        l.intensity = p ? p.o.light.power * gain * p.wave : 0; if (l.castShadow) l.shadow.autoUpdate = l.intensity > 0;
        if (!p) return;
        l.color.copy(tint.set(p.o.light.color)); l.distance = p.o.light.reach; l.position.copy(p.mesh.position);
        if (kind === 'spot') { l.angle = Math.min(1.3, p.o.light.cone * Math.PI / 360); down.set(0, -1, 0).applyQuaternion(p.mesh.getWorldQuaternion(turn)); l.target.position.copy(at.copy(l.position).add(down)); }
      });
    }
    jump = false;
  }

  return {
    sync,
    /* A bright light for building in dark levels; players never see it. */
    set work(on) { work = on; }, get work() { return work; },
    cut() { jump = true; },
    update(dt, { focus, seconds = 0, under = false, editing = false }) {
      const dir = drawSky(seconds, under, editing);
      at.set(...focus); key.target.position.copy(at); key.position.set(focus[0] + dir[0] * AWAY, focus[1] + dir[1] * AWAY, focus[2] + dir[2] * AWAY);
      drawLamps(dt, seconds, at.clone());
    },
    /* For tests: what is lit right now. */
    get lit() { return sets.flatMap((s) => s.slots.filter((x) => x.id && x.gain > 0).map((x) => ({ id: x.id, gain: x.gain, shadow: s.shadow }))); },
  };
}
