// Builds the base map for the Bible reader's Study panel: coasts, lakes and rivers of the Bible lands.
//
//   npm run build:bible-map -- --from=DIR   (DIR holds the three files below)
//
// Writes assets/data/bible/map.json from Natural Earth 1:10m (public domain), v5.1.2:
//   ne_10m_land.geojson, ne_10m_lakes.geojson, ne_10m_rivers_lake_centerlines.geojson
//   https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson
// Israel and its neighbors keep every detail; far-off coasts are simplified, because a map only shows them from far away.
// Modern reservoirs and canals are left out.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const from = process.argv.find((a) => a.startsWith("--from="))?.slice(7);
if (!from) throw new Error("Say where the Natural Earth files are: --from=DIR");
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../assets/data/bible/map.json");

export const BOX = { w: -11, e: 73, s: 9, n: 48 };
const NEAR = { w: 33.5, e: 37, s: 29, n: 34.5 };
const LAKES = new Set(["Sea of Galilee", "Dead Sea", "Lake Van", "Lake Urmia", "Lake Tuz", "Lake Sevan", "Great Bitter Lake", "Beyşehir", "Eğirdir", "Lake Tana"]);
const RIVERS = new Set(["Jordan", "Nile", "Rosetta Branch", "Damietta Branch", "El Bahr el Abyad", "El Bahr el Azraq", "Abay", "Atbara", "Tigris", "Dicle", "Euphrates", "Firat", "Al Furat", "Murat",
  "Shatt al Arab", "Shatt al Hillah", "Karkheh", "Tevere", "Danube", "Byk Menderes", "Kiz?lirmak", "Aras", "Haliacmon", "Strymnas"]);

const read = async (name) => JSON.parse(await fs.readFile(path.join(from, `${name}.geojson`), "utf8")).features.filter((f) => f.geometry);
const near = ([x, y]) => x > NEAR.w && x < NEAR.e && y > NEAR.s && y < NEAR.n;
const mid = ([x, y]) => x > 24 && x < 39 && y > 26.5 && y < 41; // Egypt and Sinai to Asia Minor
const inBox = ([x, y]) => x > BOX.w && x < BOX.e && y > BOX.s && y < BOX.n;

/** Douglas–Peucker, with a finer tolerance for points near Israel, and a middling one around it. */
function simplify(pts) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    let worst = 1, at = -1;
    for (let i = a + 1; i < b; i++) {
      const t = len ? Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / len)) : 0;
      const far = Math.hypot(pts[i][0] - ax - t * dx, pts[i][1] - ay - t * dy) / (near(pts[i]) ? 0.002 : mid(pts[i]) ? 0.01 : 0.035);
      if (far > worst) { worst = far; at = i; }
    }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** An SVG path in thousandths of a degree, east and south, with relative steps to keep it short. */
function draw(pts, close) {
  let [px, py] = [0, 0], d = "";
  pts.forEach(([lon, lat], i) => {
    const x = Math.round(lon * 1000), y = Math.round(-lat * 1000);
    if (i && x === px && y === py) return;
    d += i ? `${x - px < 0 ? "" : " "}${x - px}${y - py < 0 ? "" : " "}${y - py}` : `M${x} ${y}l`;
    [px, py] = [x, y];
  });
  return d.endsWith("l") ? "" : d.replace("l ", "l") + (close ? "z" : "");
}

/** Cuts a ring to the box, one side at a time (Sutherland–Hodgman). */
function clip(ring) {
  const sides = [[0, BOX.w, 1], [0, BOX.e, -1], [1, BOX.s, 1], [1, BOX.n, -1]];
  return sides.reduce((pts, [k, at, sign]) => pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length], a = (p[k] - at) * sign >= 0, b = (q[k] - at) * sign >= 0;
    const t = (at - p[k]) / (q[k] - p[k]);
    return [...(a ? [p] : []), ...(a !== b ? [[p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]] : [])];
  }), ring);
}
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0)) / 2;
const polys = (f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p.map((r) => r.map((c) => c.slice(0, 2))));

let land = "", lakes = "", rivers = "";
for (const f of await read("ne_10m_land")) for (const p of polys(f)) {
  if (!p[0].some(inBox)) continue;
  for (const ring of p.map(clip)) {
    if (ring.length < 4 || area(ring) < 0.004 && !ring.some(near)) continue; // specks
    const s = simplify(ring);
    if (s.length > 3) land += draw(s, true);
  }
}
const found = new Set();
for (const f of await read("ne_10m_lakes")) if (LAKES.has(f.properties.name)) for (const p of polys(f)) { found.add(f.properties.name); lakes += draw(simplify(p[0]), true); }
for (const f of await read("ne_10m_rivers_lake_centerlines")) {
  const { name } = f.properties;
  if (!RIVERS.has(name)) continue;
  for (const line of f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates) {
    const pts = line.map((c) => c.slice(0, 2));
    if (pts.some(inBox)) { found.add(name); rivers += draw(simplify(pts), false); }
  }
}
for (const name of [...LAKES, ...RIVERS]) if (!found.has(name)) throw new Error(`Natural Earth has no ${name} here`);

const credit = "Map: Natural Earth 1:10m (public domain).";
await fs.writeFile(OUT, `${JSON.stringify({ note: "Generated by scripts/build/build-bible-map.mjs. Do not edit.", credit, box: BOX, land, lakes, rivers })}\n`);
console.log(`map.json: land ${land.length}, lakes ${lakes.length}, rivers ${rivers.length} letters`);
