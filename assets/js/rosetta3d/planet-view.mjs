// One Rosetta day cycle per revolution. The caller supplies elapsed simulation
// time, so pausing and changing speed never reset the phase.
import { hourAt } from './lighting.mjs';

export function cycle(period, phase = 0) {
  const sky = { time: phase * 24, day: period };
  return elapsed => hourAt(sky, elapsed) * Math.PI / 12;
}

const root = new URL('../../textures/solar-system/', import.meta.url);
export function createPlanet(THREE, planet, radius, tilt, haze, sunlight = new THREE.Vector3(-8,4.5,10)) {
  const loader = new THREE.TextureLoader();
  function texture(file, color = true) {
    const map = loader.load(new URL(file, root).href);
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  const axis = new THREE.Group();
  axis.rotation.z = THREE.MathUtils.degToRad(tilt);
  const geometry = new THREE.SphereGeometry(radius, 64, 40);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.94, color: planet.colors[0] });
  const body = new THREE.Mesh(geometry, material);
  axis.add(body);
  body.castShadow = body.receiveShadow = true;
  const key = planet.earth ? 'earth-day' : planet.name.toLowerCase();
  loader.load(new URL(key + '-1k.webp', root).href, map => {
    map.colorSpace = THREE.SRGBColorSpace;
    material.map = map;
    material.color.set(0xffffff);
    if (['mars', 'mercury'].includes(key)) {
      material.bumpMap = map;
      material.bumpScale = radius * 0.012;
    }
    material.needsUpdate = true;
  });
  if (planet.earth) {
    const clouds = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      alphaMap: texture('earth-clouds-1k.webp', false), transparent: true, opacity: 0.87, depthWrite: false
    }));
    clouds.scale.setScalar(1.009);
    body.add(clouds);
    // The night map turns with the surface, independently of cloud drift.
    const lights = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { sun: {value:sunlight}, night: {value:texture('earth-night-1k.webp')} },
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
      vertexShader: `uniform vec3 sun;
        varying vec2 coords;
        varying float dark;
        void main() {
          coords = uv;
          vec3 ray = mat3(viewMatrix) * normalize(sun);
          dark = 1. - smoothstep(-.24,.04,dot(normalize(normalMatrix*normal),ray));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `uniform sampler2D night;
        varying vec2 coords;
        varying float dark;
        void main() {
          vec3 city = texture2D(night,coords).rgb;
          gl_FragColor = vec4(city, dark * .92);
          #include <colorspace_fragment>
        }`
    }));
    lights.scale.setScalar(1.002);
    lights.renderOrder = -1;
    body.add(lights);
  }
  if (haze) {
    const air = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { sun: {value:sunlight}, tint: { value: new THREE.Color(haze) } },
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `uniform vec3 sun; varying vec3 n, eye, lightDir;
        void main(){
          vec4 p = modelViewMatrix * vec4(position,1.);
          n = normalMatrix * normal;
          eye = -p.xyz;
          lightDir = mat3(viewMatrix) * normalize(sun);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `varying vec3 n, eye, lightDir;
        uniform vec3 tint;
        void main(){
          float mu = max(0.,dot(normalize(n),normalize(eye)));
          // Single-scattering approximation: Rayleigh phase and a longer
          // optical path near the limb. Tint represents each world's haze.
          float cosine = dot(normalize(eye),lightDir);
          float phase = .75 * (1. + cosine*cosine);
          float sunlight = smoothstep(-.28,.38,dot(normalize(n),lightDir));
          float depth = .16 / sqrt(mu*mu + .012);
          float scatter = (1.-exp(-depth)) * phase * (1.-mu);
          gl_FragColor = vec4(tint, scatter * sunlight * smoothstep(0.,.19,mu));
          #include <colorspace_fragment>
        }`
    }));
    air.scale.setScalar(key === 'mars' ? 1.009 : 1.025);
    axis.add(air);
  }
  if (planet.rings) {
    const inner = radius * 1.171, outer = radius * 2.331;
    const rings = new THREE.RingGeometry(inner, outer, 160);
    const { position, uv } = rings.attributes;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, (Math.hypot(position.getX(i), position.getY(i)) - inner) / (outer - inner), .5);
    }
    const ring = new THREE.Mesh(rings, new THREE.MeshStandardMaterial({
      map: texture('saturn-rings.png'), side: THREE.DoubleSide, transparent: true, depthWrite: false
    }));
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = ring.receiveShadow = true;
    ring.material.alphaTest = .15;
    axis.add(ring);
  }
  return { axis, body };
}

// Local satellite systems use enlarged markers and compressed orbital radii.
export function satellites(THREE, index, radius) {
  const periods = [[], [], [27.32], [.319, 1.263], [1.77, 3.55, 7.15, 16.69], [15.95], [8.71], [-5.88]][index];
  const system = new THREE.Group();
  const tracks = periods.map((period, i) => {
    const material = new THREE.MeshStandardMaterial({ color: [0xddd4c3, 0xbd9674, 0xe3d1aa, 0x99918b][i] });
    if (index === 2) {
      material.map = new THREE.TextureLoader().load(new URL('moon-512.webp', root).href);
      material.map.colorSpace = THREE.SRGBColorSpace;
    }
    const moon = new THREE.Mesh(new THREE.SphereGeometry(radius * (index === 2 ? .273 : .075), 24, 16), material);
    moon.castShadow = moon.receiveShadow = true;
    system.add(moon);
    const angle = cycle(Math.abs(period), i * .31);
    return days => {
      const a = angle(days) * Math.sign(period);
      const d = radius * ((index === 5 ? 2.65 : 1.52) + .32 * i);
      moon.position.set(d * Math.cos(a), .12 * d * Math.sin(a), -d * Math.sin(a));
    };
  });
  return { system, update: days => tracks.forEach(move => move(days)) };
}
