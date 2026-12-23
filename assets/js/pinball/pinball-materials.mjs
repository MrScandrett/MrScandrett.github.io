/* Phase 4: deterministic, locally generated look-development assets.
   A single cached HDR studio environment, fine material grain, and inexpensive
   contact/insert maps. No external downloads or per-component light sources. */
import { THREE } from '../../vendor/three-bundle.min.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + 91.73) * 43758.5453; return v - Math.floor(v); };

function pixels(width, height, sample, name) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const rgb = sample(x, y, (x + .5) / width, (y + .5) / height);
    const i = (y * width + x) * 4;
    data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = rgb[3] ?? 255;
  }
  const tex = new THREE.DataTexture(data, width, height);
  tex.name = name; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

// All maps are shared across every cabinet and mechanism mesh. Height values
// are modest so machining marks remain surface detail, not fake geometry.
export function createPinballSurfaceMaps() {
  const grain = pixels(128, 256, (x, y, u, v) => {
    const drift = Math.sin(TAU * v * 2) * .18 + Math.sin(TAU * v * 5 + u * 12) * .06;
    const rings = Math.sin(TAU * (u * 11 + drift)) * .5 + .5;
    const fine = Math.sin(TAU * (u * 36 + drift * 2)) * .5 + .5;
    const gray = Math.round(161 + 64 * rings + 18 * fine + 8 * hash(x,y));
    return [gray, gray, gray];
  }, 'Longitudinal walnut grain');
  const brushed = pixels(128, 128, (x,y,u,v) => {
    const line = hash(0,y), fleck = hash(x,y);
    const gray = Math.round(176 + line * 58 + fleck * 12 + 5 * Math.sin(TAU * u * 3));
    return [gray, gray, gray];
  }, 'Machined steel micrograin');
  const lacquer = pixels(128,128,(x,y,u,v) => {
    const fine = hash(x,y);
    const broad = Math.sin(TAU * (u * 4 + v * 2)) * Math.cos(TAU * (v * 5 - u));
    const gray = Math.round(228 + broad * 8 + fine * 13);
    return [gray, gray, gray];
  }, 'Lacquer microtexture');
  grain.colorSpace = THREE.SRGBColorSpace;
  // Alpha falloff is continuous and deliberately zero at the map edges.
  const radial = (name, exponent) => pixels(64,64,(x,y,u,v) => {
    const radius = Math.hypot(u * 2 - 1, v * 2 - 1);
    const a = Math.round(255 * Math.pow(clamp(1-radius*radius), exponent));
    return [255,255,255,a];
  },name);
  const contact = radial('Soft contact occlusion', 2.7);
  const glow = radial('Diffused insert light spill', 2.2);
  return { grain, brushed, lacquer, contact, glow,
    dispose() { for (const t of [grain,brushed,lacquer,contact,glow]) t.dispose(); } };
}

// Equirectangular linear radiance, including brighter-than-white rectangular
// softboxes. PMREM convolution supplies roughness-dependent reflection lobes.
export function createPinballStudioEnvironment(width = 512, height = 256) {
  const data = new Uint16Array(width * height * 4);
  const softboxes = [
    { az:-1.06, el:.76, sx:.54, sy:.17, power:5.7, tint:[1,.87,.69] },
    { az:1.40, el:.47, sx:.14, sy:.58, power:3.2, tint:[.69,.86,1] },
    { az:2.92, el:.93, sx:.67, sy:.14, power:4.0, tint:[1,.96,.88] },
    { az:-2.43, el:.22, sx:.30, sy:.24, power:1.0, tint:[.55,.76,.94] },
  ];
  for (let y = 0; y < height; y++) {
    const el = ((y+.5)/height - .5) * Math.PI;
    const sky = clamp(Math.sin(el)*.8 + .22);
    for (let x = 0; x < width; x++) {
      const az = ((x+.5)/width - .5) * TAU;
      const rgb = [.045 + .24*sky, .055 + .26*sky, .073 + .27*sky];
      // Soft rectangular strips produce recognizable photographic highlights.
      for (const b of softboxes) {
        const da = Math.atan2(Math.sin(az-b.az), Math.cos(az-b.az));
        const f = Math.exp(-Math.pow(Math.abs(da/b.sx), 6)-Math.pow(Math.abs((el-b.el)/b.sy),6)) * b.power;
        for (let c=0;c<3;c++) rgb[c] += f*b.tint[c];
      }
      const i = (y*width+x)*4;
      for (let c=0;c<3;c++) data[i+c] = THREE.DataUtils.toHalfFloat(rgb[c]);
      data[i+3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.name = 'Pinball studio HDR softboxes';
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

export function installPinballEnvironment(renderer, scene) {
  const source = createPinballStudioEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  let target;
  try { target = pmrem.fromEquirectangular(source); }
  finally { source.dispose(); pmrem.dispose(); }
  scene.environment = target.texture; scene.environmentIntensity = .73;
  return { dispose() { scene.environment = null; target.dispose(); } };
}
