/* ------------------------------------------------------------------------
 * Crawlspace: what time and water have done to the place.
 *
 * Damp, moss, standing water, ferns, toadstools, roots, fallen stone and mist.
 * All of it is for looking at. None of it blocks a step, hides a monster or
 * changes a roll, and the game underneath does not know it is here.
 *
 * It grows from the dungeon's own seed, so the same dungeon always has the same
 * puddle in the same corner.
 * ---------------------------------------------------------------------- */
import { THREE } from "../../../assets/vendor/three-bundle.min.js";
import { MAP_COLS, MAP_ROWS } from "./engine.js";
import { createStone, bumps } from "./stone.js";
import { PALETTE, seededRandom } from "./assets.js";

const FINE = 8; // the site map has this many dots to a cell
const W = MAP_COLS * FINE, H = MAP_ROWS * FINE;
const clamp = (v) => Math.min(1, Math.max(0, v));
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const seedOf = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

// Smooth noise again, this time worked out on the graphics card.
const SOFT_NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float soft(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

// Two small pictures of the whole map that every surface can look things up in.
//   site:  r shade from walls, g moss, b damp, a depth of water. Set per level.
//   known: how well you can see each cell: 1 in sight, a little for remembered.
export function createSite() {
  const site = new THREE.DataTexture(new Uint8Array(W * H * 4), W, H);
  const known = new THREE.DataTexture(new Uint8Array(MAP_COLS * MAP_ROWS * 4), MAP_COLS, MAP_ROWS);
  for (const t of [site, known]) t.magFilter = t.minFilter = THREE.LinearFilter;
  return {
    site, known,
    uniforms: {
      uSite: { value: site },
      uKnown: { value: known },
      uMapSize: { value: new THREE.Vector2(MAP_COLS, MAP_ROWS) },
      uTime: { value: 0 },
      uLantern: { value: new THREE.Vector3() },
      uStep: { value: new THREE.Vector3(0, 0, -99) }, // where a foot last fell, and when
    },
  };
}

// The rock the dungeon is cut out of, and the only thing to see where you have
// never been. Its strata fade in around the lantern and say nothing about what
// is really out there.
export function createBedrock(site) {
  const geometry = new THREE.PlaneGeometry(MAP_COLS + 60, MAP_ROWS + 40);
  const material = new THREE.ShaderMaterial({
    uniforms: site.uniforms,
    vertexShader: "varying vec2 vPlan; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vPlan = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
      varying vec2 vPlan;
      uniform vec3 uLantern;
      uniform float uTime;
      ${SOFT_NOISE}
      void main() {
        float warp = soft(vPlan * 0.3) * 2.0 + soft(vPlan * 1.4) * 0.5;
        float strata = soft(vec2(vPlan.x * 0.5 + warp, vPlan.y * 2.6 + warp * 2.2));
        float grit = soft(vPlan * 5.0);
        float near = exp(-dot(vPlan - uLantern.xy, vPlan - uLantern.xy) * 0.012);
        float air = soft(vPlan * 0.3 + vec2(uTime * 0.03, 0.0));
        vec3 rock = vec3(0.0085, 0.0092, 0.0125) * (0.2 + smoothstep(0.25, 0.8, strata) * 0.9 + grit * 0.6);
        gl_FragColor = vec4(vec3(0.0022, 0.002, 0.0032) + rock * near * (0.55 + air * 0.6), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(MAP_COLS / 2, -MAP_ROWS / 2, -1);
  return mesh;
}

export function paintKnown({ known }, game) {
  const { data } = known.image;
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      data[(y * MAP_COLS + x) * 4] = game.visible[y][x] ? 255 : game.seen[y][x] ? 70 : 0;
    }
  }
  known.needsUpdate = true;
}

// Survey one level. Returns what the planting below needs to know.
export function surveySite({ site }, game) {
  const seed = seedOf(`${game.seed}/${game.depth}`);
  const random = seededRandom(seed);
  const ox = random() * 256, oy = random() * 256;
  // Some floors are nearly dry, and some have had a century of drips.
  const damp = 0.25 + random() * 0.75;
  const open = (x, y) => (game.tiles[y]?.[x] ?? " ") !== " ";
  const hasStairs = (r) => game.tiles.some((line, y) => [...line].some((t, x) => t === ">" && inside(r, x, y)));
  const pools = game.rooms.map((room) => ({
    room,
    wet: random() < 0.25 + damp * 0.45 && !hasStairs(room), // nothing competes with the way down
    x: room.x + room.w * (0.2 + random() * 0.6),
    y: room.y + room.h * (0.2 + random() * 0.6),
    r: 1 + random() * Math.min(room.w, room.h) * 0.45,
  }));
  const data = site.image.data.fill(0);
  const water = (x, y) => data[(Math.floor(y * FINE) * W + Math.floor(x * FINE)) * 4 + 3] / 255;

  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      let near = false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near ||= open(col + i, row + j);
      if (!near) continue;
      const floor = open(col, row);
      const pool = floor && pools.find((p) => p.wet && inside(p.room, col, row));
      const stairs = game.tiles[row][col] === ">";
      for (let fy = 0; fy < FINE; fy++) {
        for (let fx = 0; fx < FINE; fx++) {
          const x = col + (fx + 0.5) / FINE, y = row + (fy + 0.5) / FINE;
          let wall = 0;
          if (floor) {
            wall = 1;
            for (let j = -1; j <= 1; j++) {
              for (let i = -1; i <= 1; i++) {
                if (open(col + i, row + j)) continue;
                const dx = Math.max(col + i - x, 0, x - col - i - 1), dy = Math.max(row + j - y, 0, y - row - j - 1);
                wall = Math.min(wall, Math.hypot(dx, dy));
              }
            }
          }
          const broad = bumps(x * 5 + ox, y * 5 + oy), fine = bumps(x * 17 + oy, y * 17 + ox);
          const patch = broad * 0.7 + fine * 0.3;
          let depth = 0;
          if (pool && !stairs) {
            const reach = 1 - Math.hypot(x - pool.x, (y - pool.y) * 1.25) / (pool.r * 1.5);
            depth = clamp((reach + (patch - 0.5) * 1.7) * 1.4) * ramp(0.02, 0.3, wall);
          } else if (floor && !stairs) {
            depth = clamp((patch - 0.68 + damp * 0.07) * 6) * ramp(0.05, 0.3, wall); // the odd puddle
          }
          const wet = clamp(depth * 1.6 + (patch - 0.52) * damp * 1.7);
          const moss = clamp((bumps(x * 7 + oy + 80, y * 7 + ox) - 0.44) * 2.1 * (0.4 + damp) + (1 - Math.min(1, wall * 1.6)) * 0.3 * damp + (wet > 0.05 && depth < 0.1 ? 0.12 : 0));
          const i = ((row * FINE + fy) * W + col * FINE + fx) * 4;
          data[i] = 255 * ramp(-0.05, 0.62, wall);
          data[i + 1] = 255 * (depth > 0.35 ? 0 : moss);
          data[i + 2] = 255 * wet;
          data[i + 3] = 255 * depth;
        }
      }
    }
  }
  site.needsUpdate = true;
  return { seed, damp, open, water, moss: (x, y) => data[(Math.floor(y * FINE) * W + Math.floor(x * FINE)) * 4 + 1] / 255 };
}
const inside = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/* --- Flat things: water and mist ------------------------------------------ */

// One flat square for each cell that needs it, joined into a single mesh, so
// nothing is spent on the parts of the map that have none.
function sheet(cells, z) {
  const position = new Float32Array(cells.length * 18), normal = new Float32Array(cells.length * 18);
  cells.forEach(({ col, row }, n) => {
    [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]].forEach(([i, j], k) => {
      position.set([col + i, -(row + j), z], n * 18 + k * 3);
      normal.set([0, 0, 1], n * 18 + k * 3);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  return geometry;
}

// Still, dark and shallow. The surface is a normal map made of moving sums of
// sines, so every flame in the room leaves its own broken reflection.
export function createWater(site, survey) {
  const cells = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      let wet = false;
      for (let j = 0; j < FINE && !wet; j++) for (let i = 0; i < FINE && !wet; i++) wet = survey.water(col + i / FINE, row + j / FINE) > 0.08;
      if (wet) cells.push({ col, row });
    }
  }
  if (!cells.length) return null;
  const material = new THREE.MeshStandardMaterial({ color: "#1f5a62", roughness: 0.2, metalness: 0, transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, site.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vPlan;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlan = position.xy;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec2 vPlan;
        uniform sampler2D uSite, uKnown;
        uniform vec2 uMapSize;
        uniform vec3 uStep;
        uniform float uTime;`)
      .replace("#include <map_fragment>", `
        vec2 at = vec2(vPlan.x, -vPlan.y) / uMapSize;
        float depth = texture2D(uSite, at).a;
        float seenHere = texture2D(uKnown, at).r;
        float film = smoothstep(0.1, 0.3, depth) * smoothstep(0.05, 0.6, seenHere);
        if (film < 0.01) discard;
        diffuseColor.rgb = mix(vec3(0.06, 0.11, 0.10), diffuseColor.rgb, smoothstep(0.2, 0.8, depth));
        // A thin bright line where the water ends, so a pool has an edge.
        diffuseColor.rgb += vec3(0.16, 0.22, 0.20) * smoothstep(0.12, 0.2, depth) * smoothstep(0.32, 0.22, depth);
        diffuseColor.a = film * mix(0.42, 0.74, smoothstep(0.15, 0.8, depth));`)
      .replace("#include <normal_fragment_maps>", `
        vec2 slope = vec2(
          cos(vPlan.x * 7.0 + vPlan.y * 3.1 + uTime * 0.9) + 0.7 * cos(vPlan.x * 13.0 - vPlan.y * 9.0 - uTime * 1.3),
          cos(vPlan.y * 8.0 - vPlan.x * 2.3 + uTime * 0.7) + 0.7 * sin(vPlan.y * 15.0 + vPlan.x * 7.0 + uTime * 1.1)) * 0.045;
        vec2 away = vPlan - uStep.xy;
        float far = length(away), age = uTime - uStep.z;
        float ring = sin((far - age * 1.5) * 16.0) * exp(-pow((far - age * 1.5) * 3.0, 2.0)) * exp(-age * 1.6);
        slope += normalize(away + 1e-4) * ring * 0.4;
        normal = normalize(mat3(viewMatrix) * normalize(vec3(-slope, 1.0)));
        // The little light there is, caught on the crests.
        totalEmissiveRadiance += vec3(0.010, 0.024, 0.028) * (0.6 + 2.2 * (slope.x + slope.y)) * film;`);
  };
  material.customProgramCacheKey = () => "crawlspace-water";
  const mesh = new THREE.Mesh(sheet(cells, 0.035), material);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

// Air you can see. Thicker low down and over water, warm where the lantern
// reaches it and cold beyond, and only ever in places you can see into.
export function createMist(site, survey) {
  const cells = [];
  for (let row = 0; row < MAP_ROWS; row++) for (let col = 0; col < MAP_COLS; col++) if (survey.open(col, row)) cells.push({ col, row });
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...site.uniforms, uThick: { value: 0.1 + survey.damp * 0.1 } },
    vertexShader: "varying vec2 vPlan; void main() { vPlan = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vPlan;
      uniform sampler2D uSite, uKnown;
      uniform vec2 uMapSize;
      uniform vec3 uLantern;
      uniform float uTime, uThick;
      ${SOFT_NOISE}
      void main() {
        vec2 at = vec2(vPlan.x, -vPlan.y) / uMapSize;
        float seenHere = smoothstep(0.35, 0.95, texture2D(uKnown, at).r);
        if (seenHere < 0.01) discard;
        float drift = soft(vPlan * 0.55 + vec2(uTime * 0.05, uTime * 0.02)) * 0.65 + soft(vPlan * 1.5 - vec2(uTime * 0.07, 0.0)) * 0.35;
        float thick = smoothstep(0.32, 0.85, drift) * uThick * (1.0 + texture2D(uSite, at).a * 0.4);
        float near = exp(-dot(vPlan - uLantern.xy, vPlan - uLantern.xy) * 0.10);
        gl_FragColor = vec4(mix(vec3(0.028, 0.042, 0.062), vec3(0.30, 0.19, 0.095), near), thick * seenHere);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(sheet(cells, 0.5), material);
  mesh.renderOrder = 3;
  return mesh;
}

/* --- Things that stand up --------------------------------------------------- */

// Join simple shapes into one, painting each as it goes, so a whole fern can be
// drawn a hundred times in a single call.
function join(parts) {
  const position = [], normal = [], color = [];
  for (const { shape, paint } of parts) {
    const flat = shape.index ? shape.toNonIndexed() : shape;
    flat.computeVertexNormals();
    position.push(...flat.attributes.position.array);
    normal.push(...flat.attributes.normal.array);
    const c = new THREE.Color(paint);
    for (let i = 0; i < flat.attributes.position.count; i++) color.push(c.r, c.g, c.b);
    flat.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries({ position, normal, color })) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  return geometry;
}

const leaf = (length, width) => new THREE.ConeGeometry(width, length, 3).rotateX(Math.PI / 2).translate(0, 0, length / 2).scale(1, 0.35, 1);

const SHAPES = {
  // A tuft of fern: blades leaning out from one root.
  fern() {
    const greens = ["#4f6b2c", "#617d35", "#3f5a28"];
    return join(Array.from({ length: 9 }, (_, i) => ({
      shape: leaf(0.2 + (i % 3) * 0.05, 0.035).rotateX(-0.5 - (i % 3) * 0.28).rotateZ((i / 9) * Math.PI * 2 + (i % 2) * 0.3),
      paint: greens[i % 3],
    })));
  },
  toadstool() {
    const parts = [];
    for (const [x, y, s] of [[0, 0, 1], [0.11, 0.05, 0.66], [-0.07, 0.1, 0.5]]) {
      parts.push({ shape: new THREE.CylinderGeometry(0.02 * s, 0.03 * s, 0.13 * s, 5).rotateX(Math.PI / 2).translate(x, y, 0.065 * s), paint: "#b9ab8d" });
      parts.push({ shape: new THREE.ConeGeometry(0.085 * s, 0.07 * s, 8).rotateX(Math.PI / 2).translate(x, y, 0.15 * s), paint: "#a8683f" });
    }
    return join(parts);
  },
  // Roots come over the top of a wall and down its face, toward the camera.
  roots() {
    const parts = [];
    for (const [x, drop, lean] of [[-0.34, 0.36, 0.5], [-0.12, 0.6, -0.3], [0.27, 0.45, 0.4]]) {
      parts.push({ shape: new THREE.BoxGeometry(0.035, 0.2, 0.025).rotateZ(lean).translate(x - lean * 0.08, -0.4, 0.715), paint: "#6b5638" });
      parts.push({ shape: new THREE.BoxGeometry(0.035, 0.035, drop).rotateY(lean * 0.2).translate(x, -0.52, 0.72 - drop / 2), paint: "#7a6340" });
      for (let i = 0; i < 4; i++) {
        parts.push({ shape: leaf(0.13, 0.055).rotateX(-1.9).rotateZ(i - 1).translate(x + (i - 1) * 0.03, -0.55, 0.72 - (i * drop) / 4), paint: i % 2 ? "#56702f" : "#40592a" });
      }
    }
    return join(parts);
  },
  rubble() {
    return join([[0, 0, 0.09], [0.13, 0.05, 0.055], [-0.06, 0.12, 0.05], [0.07, -0.09, 0.04]].map(([x, y, s]) => ({
      shape: new THREE.DodecahedronGeometry(s, 0).scale(1, 0.85, 0.7).translate(x, y, s * 0.4), paint: "#8a8271",
    })));
  },
};
const shapes = {};

const TALL = 0.98;
const piers = {
  // A corner pier: a plinth, a shaft and a cap, a little taller than the wall.
  pillar: () => join([
    { shape: new THREE.BoxGeometry(1.06, 1.06, 0.16).translate(0, 0, 0.08), paint: "#ffffff" },
    { shape: new THREE.BoxGeometry(0.84, 0.84, TALL).translate(0, 0, TALL / 2), paint: "#ffffff" },
    { shape: new THREE.BoxGeometry(1.02, 1.02, 0.13).translate(0, 0, TALL), paint: "#ffffff" },
  ]),
};

const spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1);

// Many copies of one shape. It carries the same record as the tile layers in
// assets.js, so the renderer can hide and dim it by what you have seen.
function scatter(geometry, material, spots) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, spots.length));
  mesh.count = spots.length;
  mesh.frustumCulled = false;
  const matrix = new THREE.Matrix4();
  spots.forEach((s, i) => {
    matrix.compose(new THREE.Vector3(s.x, s.y, 0), spin.setFromAxisAngle(up, s.turn ?? 0), new THREE.Vector3(s.flip ? -1 : 1, 1, 1).multiplyScalar(s.size ?? 1));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, new THREE.Color(1, 1, 1));
  });
  Object.assign(mesh.userData, {
    cells: spots,
    shades: Float32Array.from(spots, (s) => s.shade ?? 1),
    matrices: mesh.instanceMatrix.array.slice(),
  });
  return mesh;
}

// Leaves stir a little in the draught, and lean away from whoever walks past.
function leafMaterial(site, sways) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  if (!sways) return material;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, site.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform vec3 uLantern;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec2 root = instanceMatrix[3].xy, off = root - uLantern.xy;
        vec2 lean = vec2(sin(uTime * 1.1 + root.x * 2.0), cos(uTime * 0.8 + root.y * 3.0)) * 0.10
          + normalize(off + 1e-3) * 0.55 * smoothstep(0.95, 0.25, length(off));
        transformed.xy += lean * mat2(instanceMatrix) * position.z;`);
  };
  material.customProgramCacheKey = () => "crawlspace-leaf";
  return material;
}

// Decide what stands where. Growth follows the damp; stone falls near walls.
export function plant(site, survey, game) {
  const { seed, open, moss, water } = survey;
  const spots = { fern: [], toadstool: [], roots: [], rubble: [], pillar: [] };
  const taken = new Set(game.fixtures.map((f) => `${f.x},${f.y}`));
  const add = (random, kind, col, row, x, y, more) =>
    spots[kind].push({ col, row, x: col + x, y: -(row + y), turn: random() * 6.28, size: 0.75 + random() * 0.55, shade: 0.8 + random() * 0.35, ...more });

  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      // Every cell has its own dice, so opening a secret wall does not replant
      // the rest of the floor.
      const random = seededRandom(seed + row * 7919 + col * 104729);
      const [a, b, c, d, e] = [random(), random(), random(), random(), random()];
      if (taken.has(`${col},${row}`)) continue;
      if (!open(col, row)) {
        const face = game.tiles[row + 1]?.[col] === ".";
        if (face && a < moss(col + 0.5, row + 0.9) * 0.4) add(random, "roots", col, row, 0.5, 0.5, { turn: 0, size: 1, flip: b < 0.5 });
        continue;
      }
      if (game.tiles[row][col] === ">") continue;
      // Tucked against a wall, out from under everyone's feet.
      const walls = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([i, j]) => !open(col + i, row + j));
      if (!walls.length) continue;
      const [wx, wy] = walls[Math.floor(b * walls.length)];
      const x = 0.5 + wx * 0.37 + (wx ? 0 : (c - 0.5) * 0.7), y = 0.5 + wy * 0.37 + (wy ? 0 : (c - 0.5) * 0.7);
      if (water(col + x, row + y) > 0.3) continue;
      const green = moss(col + x, row + y);
      if (d < green * 0.95 - 0.08) add(random, "fern", col, row, x, y);
      else if (d < green * 0.95 + 0.05 && green > 0.2) add(random, "toadstool", col, row, x, y);
      else if (e < 0.13) add(random, "rubble", col, row, x, y);
    }
  }
  for (const { x, y, w, h, secret } of game.rooms) {
    if (secret) continue; // a pier with no room beside it would give it away
    for (const [col, row] of [[x - 1, y - 1], [x + w, y - 1], [x - 1, y + h], [x + w, y + h]]) {
      if (!open(col, row) && col >= 0 && row >= 0 && col < MAP_COLS && row < MAP_ROWS) add(Math.random, "pillar", col, row, 0.5, 0.5, { turn: 0, size: 1, shade: 1.05 });
    }
  }

  const layers = [scatter(shapes.pillar ??= piers.pillar(), createStone("pillar", PALETTE.masonry, site), spots.pillar)];
  layers[0].castShadow = layers[0].receiveShadow = true;
  for (const kind of Object.keys(SHAPES)) {
    const layer = scatter(shapes[kind] ??= SHAPES[kind](), leafMaterial(site, kind === "fern"), spots[kind]);
    layer.receiveShadow = true;
    layers.push(layer);
  }
  // These shapes are kept from floor to floor, so throwing a floor away must
  // not throw them away with it.
  for (const layer of layers) layer.userData.keepGeometry = true;
  return layers;
}
