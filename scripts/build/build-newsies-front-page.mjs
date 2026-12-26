// Build the picture layers for the Newsies front page (Stage Mapper, "Strike edition front page").
// Every picture is public domain on Wikimedia Commons; the credits live in PICTURES below and in
// newsies-paper.mjs (shown on the lesson page). Each one is cropped and turned into an ink layer
// (transparent paper, dark ink) so the page draws it onto the newsprint like a real 1899 press:
// photographs become a 45° halftone screen, engravings and sketches keep their linework.
//
// Run from the repo root: node scripts/build/build-newsies-front-page.mjs
// Originals are cached in tmp/newsies-sources/ (git-ignored) so a rerun doesn't fetch again.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import sharp from 'sharp';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';

const OUT = 'assets/images/projection-scenes/newsies/';
const CACHE = 'tmp/newsies-sources/';
const INK = [38, 30, 24];

export const PICTURES = {
  liberty: {
    file: 'Tête de la Statue de la Liberté, dans le Parc du Champ-de-Mars.jpg',
    crop: [0, 0.004, 0.8, 0.68], width: 560, mode: 'engraving',
    // Fade the sky hatching and the trees so the head floats on the page.
    feather: { cx: 0.5, cy: 0.5, rx: 0.56, ry: 0.56, soft: 0.22 },
  },
  dewey: {
    file: 'Drawing of Admiral George Dewey, November 1899.png',
    crop: [0.03, 0.02, 0.94, 0.9], width: 300, mode: 'engraving',
    feather: { cx: 0.5, cy: 0.5, rx: 0.62, ry: 0.62, soft: 0.12 },
  },
  pulitzer: {
    file: 'Joseph Pulitzer AP.jpg',
    crop: [0.1, 0.04, 0.86, 0.75], width: 260, mode: 'halftone', oval: true, tone: 1.45,
  },
  hearst: {
    file: 'William Randolph Hearst cph 3a49373.jpg',
    crop: [0.08, 0.06, 0.84, 0.74], width: 260, mode: 'halftone', oval: true, tone: 1.45,
  },
  roosevelt: {
    file: 'Theodore Roosevelt by the Pach Bros (4x5 cropped) (3).jpg',
    crop: [0.05, 0, 0.9, 0.9], width: 260, mode: 'halftone', oval: true, tone: 1.45,
  },
  newsboys: {
    file: 'Hartford Newsboys by Lewis Hine, 1909.jpg',
    crop: [0.02, 0, 0.96, 0.96], width: 560, mode: 'halftone', tone: 1.9,
  },
};

async function original(file) {
  const path = CACHE + file.replace(/[^\w.-]+/g, '_');
  try { await access(path); return readFile(path); } catch {}
  const url = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1800';
  const res = await fetch(url, { headers: { 'User-Agent': 'ClassroomOS-scenery-build/1.0 (educational; public-domain images)' } });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  await writeFile(path, bytes);
  return bytes;
}

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function build(name, pic) {
  const src = await sharp(await original(pic.file)).flatten({ background: '#fff' }).grayscale().toBuffer();
  const meta = await sharp(src).metadata();
  const [fx, fy, fw, fh] = pic.crop;
  const left = Math.round(fx * meta.width), top = Math.round(fy * meta.height);
  const width = Math.round(fw * meta.width), height = Math.round(fh * meta.height);
  const outW = pic.width, outH = Math.round(pic.width * height / width);
  // Stretch the tones to full range so faded albumen prints still print with solid blacks.
  const gray = await sharp(src).extract({ left, top, width, height }).resize(outW, outH)
    .normalise({ lower: 1, upper: 99 }).sharpen({ sigma: 0.8 }).extractChannel(0).raw().toBuffer();

  const canvas = createCanvas(outW, outH), c = canvas.getContext('2d');
  const img = c.createImageData(outW, outH), d = img.data;
  const cell = 3.4, cos = Math.SQRT1_2;
  for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) {
    const i = y * outW + x, dark = Math.pow(1 - gray[i] / 255, pic.tone || 1);
    let ink;
    if (pic.mode === 'engraving') {
      ink = smooth(0.12, 0.62, dark);
    } else {
      // Rotate into the screen, measure distance to the cell centre, compare with the dot radius.
      const u = (x + y) * cos / cell, v = (y - x) * cos / cell;
      const du = u - Math.floor(u) - 0.5, dv = v - Math.floor(v) - 0.5;
      const dist = Math.hypot(du, dv);
      const radius = Math.sqrt(Math.max(0, dark * 0.9)) * 0.62;
      ink = smooth(radius + 0.07, radius - 0.07, dist);
    }
    let mask = 1;
    if (pic.oval) {
      const ox = (x + 0.5) / outW - 0.5, oy = (y + 0.5) / outH - 0.5;
      const r = Math.hypot(ox / 0.5, oy / 0.5);
      mask = smooth(1, 0.985, r);
    }
    if (pic.feather) {
      const f = pic.feather, ox = ((x + 0.5) / outW - f.cx) / f.rx, oy = ((y + 0.5) / outH - f.cy) / f.ry;
      mask *= smooth(1, 1 - f.soft * 2, Math.hypot(ox, oy));
    }
    d[i * 4] = INK[0]; d[i * 4 + 1] = INK[1]; d[i * 4 + 2] = INK[2];
    d[i * 4 + 3] = Math.round(255 * ink * mask);
  }
  c.putImageData(img, 0, 0);
  const png = canvas.toBuffer('image/png');
  await sharp(png).webp({ quality: 88, alphaQuality: 90 }).toFile(OUT + name + '.webp');
  console.log(`${name}: ${outW}×${outH}`);
}

await mkdir(OUT, { recursive: true });
await mkdir(CACHE, { recursive: true });
for (const [name, pic] of Object.entries(PICTURES)) await build(name, pic);
