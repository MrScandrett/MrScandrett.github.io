/* Newsies Jr. front page for the Stage Mapper: a period New York paper from the summer of 1899.
 *
 * Two layouts share the same pieces: a full front page, and a "clippings wall" of overlapping
 * sheets with a giant Liberty engraving (the look of a scenic newspaper backdrop). Each edition
 * follows the real 1899 newsboys' strike (July 19 – August 2): the bundle price, the Irving Hall
 * mass meeting, the bridge pickets, the buy-back settlement. Body copy is original, written in
 * period style; no real person is quoted.
 *
 * Pictures are public-domain originals turned into ink layers by scripts/build/build-newsies-front-page.mjs
 * (halftone screens for photographs, linework for engravings). Credits: PAPER_CREDITS below.
 *
 * The page is drawn once into a cached layer whenever its words or pictures change; ambient
 * lighting is laid over it each frame (gaslight flickers and the follow spot drifts, so those two
 * keep the look redrawing). */
import { makeCanvas } from './lettering.mjs';

const W = 1024, H = 576;
const INK = '#2a221c';
const PAPER = '#e2d3b0';

/* ── Pictures ─────────────────────────────────────────────────── */
const PIC_DIR = new URL('../../../images/projection-scenes/newsies/', import.meta.url);
const pics = {};
let picEpoch = 0;
function pic(name) {
  let p = pics[name];
  if (!p) {
    p = pics[name] = { img: new Image(), done: false };
    p.img.onload = p.img.onerror = () => { p.done = true; picEpoch++; };
    p.img.src = new URL(name + '.webp', PIC_DIR).href;
  }
  return p.img.complete && p.img.naturalWidth > 0 ? p.img : null;
}
const picPending = (names) => names.some((n) => { pic(n); return !pics[n].done && !pics[n].img.complete; });

export const PAPER_CREDITS = [
  { name: 'Statue of Liberty head, Champ-de-Mars, Paris', who: 'Engraving by Baude, 1879', page: 'https://commons.wikimedia.org/wiki/File:T%C3%AAte_de_la_Statue_de_la_Libert%C3%A9,_dans_le_Parc_du_Champ-de-Mars.jpg' },
  { name: 'Admiral George Dewey', who: 'The Salt Lake Herald, Nov. 10, 1899', page: 'https://commons.wikimedia.org/wiki/File:Drawing_of_Admiral_George_Dewey,_November_1899.png' },
  { name: 'Joseph Pulitzer', who: 'Photographer unknown, c. 1900', page: 'https://commons.wikimedia.org/wiki/File:Joseph_Pulitzer_AP.jpg' },
  { name: 'William Randolph Hearst', who: 'James E. Purdy, 1906 (Library of Congress)', page: 'https://commons.wikimedia.org/wiki/File:William_Randolph_Hearst_cph_3a49373.jpg' },
  { name: 'Theodore Roosevelt', who: 'Pach Brothers, 1904 (Library of Congress), restored by Adam Cuerden', page: 'https://commons.wikimedia.org/wiki/File:Theodore_Roosevelt_by_the_Pach_Bros_(4x5_cropped)_(3).jpg' },
  { name: 'Hartford newsboys', who: 'Lewis Hine, 1909 (National Gallery of Art)', page: 'https://commons.wikimedia.org/wiki/File:Hartford_Newsboys_by_Lewis_Hine,_1909.jpg' },
];

const FACES = {
  pulitzer: { cap: ['JOSEPH PULITZER.', 'Proprietor of The World.'], oval: true },
  hearst: { cap: ['W. R. HEARST.', 'Proprietor of the Journal.'], oval: true },
  roosevelt: { cap: ['GOV. THEODORE ROOSEVELT.', 'Albany, N.Y.'], oval: true },
  dewey: { cap: ['ADMIRAL GEORGE DEWEY.', 'The Hero of Manila Bay.'], oval: false },
};

/* ── Fonts (self-hosted) ──────────────────────────────────────── */
const FONT_DIR = new URL('../../../fonts/', import.meta.url);
const FACES_CSS = [
  ['NP Fraktur', 'stage-lettering/unifrakturmaguntia-latin-400-normal.woff2', '400', 'normal'],
  ['NP Old Standard', 'literature-eras/old-standard-tt-latin-400-normal.woff2', '400', 'normal'],
  ['NP Old Standard', 'literature-eras/old-standard-tt-latin-400-italic.woff2', '400', 'italic'],
  ['NP Old Standard', 'literature-eras/old-standard-tt-latin-700-normal.woff2', '700', 'normal'],
];
let fontsState = 'idle', fontEpoch = 0;
function fontsReady() {
  if (fontsState === 'idle') {
    if (typeof FontFace !== 'function' || typeof document === 'undefined' || !document.fonts) { fontsState = 'done'; return true; }
    fontsState = 'loading';
    Promise.allSettled(FACES_CSS.map(([family, file, weight, style]) =>
      new FontFace(family, `url("${new URL(file, FONT_DIR).href}")`, { weight, style }).load().then((f) => document.fonts.add(f))))
      .then(() => { fontsState = 'done'; fontEpoch++; });
  }
  return fontsState === 'done';
}
const serif = (px, weight = 400, style = 'normal') => `${style} ${weight} ${px}px "NP Old Standard", Georgia, "Times New Roman", serif`;
const fraktur = (px) => `400 ${px}px "NP Fraktur", "Old English Text MT", Georgia, serif`;

/* ── Papers and editions ──────────────────────────────────────── */
export const MASTHEADS = {
  world: { label: 'The World (Pulitzer)', name: 'The World.', globe: true, vol: 'VOL. XL. NO. 13,957.', ears: ['CIRCULATION', 'BOOKS OPEN TO ALL.'] },
  journal: { label: 'New York Journal (Hearst)', name: 'New York Journal', vol: 'NO. 6,129.', ears: ['AND ADVERTISER.', 'ALL THE NEWS.'] },
  sun: { label: 'The Sun (took the strikers’ side)', name: 'The Sun.', vol: 'VOL. LXVI. NO. 324.', ears: ['IF YOU SEE IT', 'IN THE SUN, IT’S SO.'] },
  bulletin: { label: 'The Evening Bulletin (made up)', name: 'The Evening Bulletin', vol: 'VOL. XII. NO. 3,402.', ears: ['LAST EDITION.', 'ALL THE NEWS.'] },
};

const POOL = [
  ['BOYS STAND FIRM AT THE BRIDGE', 'Not a copy of The World or the Journal was to be had at the Brooklyn Bridge entrance yesterday afternoon. Pickets of small boys, some of them not ten years old, met every wagon as it came up from Park Row, and the drivers found it wiser to turn back than to argue with a hundred determined newsboys.'],
  ['THE PRICE OF A BUNDLE', 'A newsboy buys his papers outright and cannot return the ones he does not sell. When the war with Spain began, the evening papers raised the price of a bundle of one hundred from fifty cents to sixty. The other publishers went back to the old price when the war ended. These two did not, and the boys mean to see that they do.', 'At sixty cents a hundred, a boy who sells every paper in his bundle clears forty cents for a long day in the street. If it rains, or the news is dull, he may finish the day owing money. “Ten cents is the difference between a supper and none,” said one small striker in City Hall Park.'],
  ['A UNION OF NEWSBOYS', 'The strikers have chosen officers and meet every night. Captains from every borough report how many papers were sold in their districts, and a boy caught selling the boycotted sheets has his bundle taken from him and torn up in the street.', 'The police have orders to protect the wagons, but the boys melt away at the sight of a blue coat and gather again on the next corner.'],
  ['HOT NIGHT ON THE ROOFTOPS', 'Thousands of tenement dwellers slept on the roofs and fire escapes of the East Side last night, driven from their rooms by the heat. At the Newsboys’ Lodging House on Duane Street the boys sang until long after midnight.'],
  ['TROLLEY MEN STILL OUT', 'The motormen and conductors of the Brooklyn lines stayed out again today. Few cars ran after dark, and crowds jeered the men who took the strikers’ places.'],
  ['HORSELESS CARRIAGES TO RACE', 'Owners of automobile carriages propose a race along the Boulevard next month for a purse of two thousand dollars. Horsemen say the machines will frighten every animal in the city.'],
  ['GOLD FOUND AT CAPE NOME', 'Miners home from the North report rich finds of gold in the beach sand at Cape Nome, and a new rush is expected before the ice closes the Bering Sea.'],
];

export const EDITIONS = {
  strike: { label: 'Strike! (July 21)', date: 'FRIDAY, JULY 21, 1899', head: 'NEWSBOYS ON STRIKE', faces: ['pulitzer', 'hearst'],
    deck: 'Newsies of Every Borough Refuse to Sell The World and the Journal Until the Price of a Bundle Comes Down',
    lead: 'The newsboys of Greater New York are on strike. From the Battery to Harlem, and across the river in Brooklyn and Long Island City, the boys who cry the evening papers have agreed not to handle The World or the Journal until the price of one hundred papers is cut back to fifty cents.' },
  police: { label: 'Riot at the bridge (July 22)', date: 'SATURDAY, JULY 22, 1899', head: 'BATTLE BETWEEN POLICE AND A MOB', faces: ['pulitzer', 'hearst'],
    deck: 'Strikers Stop the Delivery Wagons at the Bridge and Tear Up Thousands of Papers',
    lead: 'A crowd of two thousand newsboys and their friends fought the police for nearly an hour at the Manhattan end of the Brooklyn Bridge yesterday. Wagons were stopped, bundles were thrown into the street, and the pavement was white with torn papers before the reserves arrived.' },
  rally: { label: 'Rally at Irving Hall (July 25)', date: 'TUESDAY, JULY 25, 1899', head: 'NEWSBOYS PACK IRVING HALL', faces: ['pulitzer', 'hearst'],
    deck: 'Five Thousand Boys Cheer Their Leaders at a Monster Mass Meeting and Vote to Stay Out',
    lead: 'New Irving Hall has never held a louder crowd. Five thousand newsboys filled every seat, every aisle and every window sill last night, and thousands more waited in the street to hear how the strike was going. Speaker after speaker was cheered until the gas jets shook.' },
  brooklyn: { label: 'Brooklyn joins in', date: 'WEDNESDAY, JULY 26, 1899', head: 'BROOKLYN JOINS THE STRIKE', faces: ['hearst', 'pulitzer'],
    deck: 'Newsboys Across the River Close the Bridge to The World and the Journal',
    lead: 'The strike crossed the East River this morning. Brooklyn newsboys met at dawn under the bridge and voted to stand with the boys of Manhattan, and by noon not one of the boycotted papers was being cried on Fulton Street.' },
  governor: { label: 'The Governor steps in (as in the show)', date: 'MONDAY, JULY 31, 1899', head: 'THE GOVERNOR HEARS THE NEWSIES', faces: ['roosevelt', 'pulitzer'],
    deck: 'Albany Takes Up the Cause of the Working Children of New York',
    lead: 'The cause of the newsboys reached the Governor’s ear today. Friends of the strikers called upon him to ask that the working children of the city be heard, and the publishers are said to be considering terms.' },
  settled: { label: 'The strike is over (Aug. 2)', date: 'WEDNESDAY, AUGUST 2, 1899', head: 'THE STRIKE IS OVER!', faces: ['pulitzer', 'hearst'],
    deck: 'The World and the Journal Agree to Buy Back Every Unsold Paper, and the Boys Go Back to Work',
    lead: 'The newsboys have won. The price of a bundle stays at sixty cents, but the two publishers will take back every paper a boy cannot sell, so that no newsboy need ever again end the day in debt. The boys were back on their corners by four o’clock.' },
  dewey: { label: 'Dewey comes home (Sept. 30)', date: 'SATURDAY, SEPTEMBER 30, 1899', head: 'DEWEY COMES HOME', faces: ['dewey', 'roosevelt'],
    deck: 'The Hero of Manila Bay Rides at the Head of the Greatest Parade New York Has Ever Seen',
    lead: 'All New York turned out today for Admiral Dewey. The line of march stretched from Grant’s Tomb to Washington Square, every window and fire escape along the route was full, and the newsboys sold more papers before noon than in any week of the summer.' },
};

export const LIGHTS = {
  off: 'Off (plain page)',
  gaslight: 'Gaslight (warm, flickering)',
  footlights: 'Footlights from below',
  dawn: 'Dawn (rose and gold)',
  moonlight: 'Moonlight through a window',
  spot: 'Follow spot on the headline',
};

/* ── Small drawing helpers ────────────────────────────────────── */
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = Math.imul(s, 48271) % 2147483647 >>> 0) / 2147483647; }
function rule(c, x, y, w, h = 1) { c.fillRect(x, y, w, h); }
function fitFont(c, text, maxW, px, make, minSquash = 0.78) {
  // Shrink the type until it fits, then let fillText's maxWidth squash it a little (condensed wood type).
  for (; px > 10; px -= 1) { c.font = make(px); if (c.measureText(text).width * minSquash <= maxW) break; }
  return px;
}

/* Flow a stream of [head, para, para…] stories into rectangles, justified like newsprint. */
function makeStream(first) {
  const items = [];
  if (first) items.push({ p: first, lead: true });
  for (const [head, ...paras] of POOL) { items.push({ h: head }); for (const p of paras) items.push({ p }); }
  return { items, i: 0, w: 0 };
}
function nextItem(s) { if (s.i >= s.items.length) { s.i = 1; s.w = 0; } return s.items[s.i]; }

function flow(c, s, x, y, w, bottom, size = 7.6) {
  const lh = size * 1.22;
  while (y + lh <= bottom) {
    const it = nextItem(s);
    if (it.h) {
      if (y + lh * 3.2 > bottom) return;
      c.font = serif(size * 1.05, 700); c.textAlign = 'center';
      c.fillText(it.h, x + w / 2, y + lh, w);
      rule(c, x + w * 0.38, y + lh * 1.55, w * 0.24, 0.6);
      y += lh * 2.1; s.i++; s.w = 0; continue;
    }
    c.font = serif(size); c.textAlign = 'left';
    const words = it.p.split(' ');
    while (s.w < words.length && y + lh <= bottom) {
      const indent = s.w === 0 ? size * 1.1 : 0;
      const line = []; let width = 0;
      const space = c.measureText(' ').width;
      while (s.w + line.length < words.length) {
        const ww = c.measureText(words[s.w + line.length]).width;
        if (line.length && width + space + ww > w - indent) break;
        width += (line.length ? space : 0) + ww; line.push(words[s.w + line.length]);
      }
      s.w += line.length;
      const last = s.w >= words.length;
      let gap = space;
      if (!last && line.length > 1) gap = space + (w - indent - width) / (line.length - 1);
      let px = x + indent;
      for (const word of line) { c.fillText(word, px, y + size); px += c.measureText(word).width + gap; }
      y += lh;
    }
    if (s.w >= words.length) { s.i++; s.w = 0; y += lh * 0.25; }
  }
}

function drawPic(c, name, x, y, w, h, align = 'center') {
  const img = pic(name);
  if (!img) return [x, y, 0, 0];
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  const dx = x + (w - dw) / 2, dy = align === 'top' ? y : y + (h - dh) / 2;
  c.drawImage(img, dx, dy, dw, dh);
  return [dx, dy, dw, dh];
}

function caption(c, lines, cx, y, w, size = 7.4) {
  c.textAlign = 'center';
  lines.forEach((l, i) => { c.font = i ? serif(size, 400, 'italic') : serif(size, 700); c.fillText(l, cx, y + size + i * size * 1.25, w); });
  return y + size * 1.25 * lines.length + 3;
}

function face(c, name, x, y, w) {
  const f = FACES[name];
  const h = f.oval ? w * 1.25 : w * 1.22;
  const [dx, dy, dw, dh] = drawPic(c, name, x, y, w, h, 'top');
  if (dw && f.oval) {
    c.lineWidth = 0.9; c.strokeStyle = INK;
    c.beginPath(); c.ellipse(dx + dw / 2, dy + dh / 2, dw / 2 + 2.5, dh / 2 + 2.5, 0, 0, Math.PI * 2); c.stroke();
  }
  return caption(c, f.cap, x + w / 2, y + h + 2, w);
}

function globe(c, x, y, r) {
  c.save(); c.lineWidth = 1.1; c.strokeStyle = INK;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  for (const k of [0.35, 0.75]) { c.beginPath(); c.ellipse(x, y, r * k, r, 0, 0, Math.PI * 2); c.stroke(); }
  for (const k of [-0.5, 0, 0.5]) { const yy = y + k * r; const hw = Math.sqrt(1 - k * k) * r; c.beginPath(); c.moveTo(x - hw, yy); c.lineTo(x + hw, yy); c.stroke(); }
  c.restore();
}

function paperFill(c, x, y, w, h, tone, seed) {
  c.fillStyle = tone; c.fillRect(x, y, w, h);
  const r = rng(seed);
  // Fibre and press grain.
  for (let i = 0; i < w * h / 90; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(90,70,40,0.07)' : 'rgba(255,250,235,0.12)';
    c.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1);
  }
}

function age(c, x, y, w, h, seed) {
  const r = rng(seed);
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const edge = c.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.hypot(w, h) * 0.62);
  edge.addColorStop(0, 'rgba(150,105,40,0)'); edge.addColorStop(1, 'rgba(130,85,30,0.42)');
  c.fillStyle = edge; c.fillRect(x, y, w, h);
  // Foxing: soft brown spots.
  for (let i = 0; i < 26; i++) {
    const sx = x + r() * w, sy = y + r() * h, sr = 2 + r() * r() * 22;
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, `rgba(125,80,30,${0.12 + r() * 0.2})`); g.addColorStop(1, 'rgba(125,80,30,0)');
    c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  // Fold creases: a bright ridge beside a shadow.
  const folds = [[x + w / 2, y, x + w / 2 + 3, y + h], [x, y + h / 2, x + w, y + h / 2 - 2]];
  for (const [a, b, cx2, d] of folds) {
    c.lineWidth = 2.2; c.strokeStyle = 'rgba(90,60,30,0.16)'; c.beginPath(); c.moveTo(a, b); c.lineTo(cx2, d); c.stroke();
    c.lineWidth = 1; c.strokeStyle = 'rgba(255,248,230,0.35)'; c.beginPath(); c.moveTo(a + 1.5, b + 1.5); c.lineTo(cx2 + 1.5, d + 1.5); c.stroke();
  }
  c.restore();
}

/* ── Front page ───────────────────────────────────────────────── */
function masthead(c, paper, ed, y0 = 0) {
  const m = MASTHEADS[paper] || MASTHEADS.world;
  c.fillStyle = INK;
  // Ears
  for (const [i, x] of [[0, 24], [1, 856]]) {
    c.lineWidth = 0.8; c.strokeStyle = INK; c.strokeRect(x, y0 + 18, 144, 46);
    c.textAlign = 'center'; c.font = serif(9.5, 700);
    c.fillText(i ? 'PRICE ONE CENT' : m.ears[0], x + 72, y0 + 36, 136);
    c.font = serif(8.5, 400, 'italic'); c.fillText(i ? 'in Greater New York.' : m.ears[1], x + 72, y0 + 52, 136);
  }
  c.textAlign = 'center';
  if (m.globe) {
    // "The [globe] World." like Pulitzer's masthead.
    c.font = fraktur(64);
    const a = 'The', b = 'World.';
    const wa = c.measureText(a).width, wb = c.measureText(b).width, gap = 52;
    const left = 512 - (wa + gap + wb) / 2;
    c.textAlign = 'left'; c.fillText(a, left, y0 + 70); c.fillText(b, left + wa + gap, y0 + 70);
    globe(c, left + wa + gap / 2, y0 + 48, 19);
  } else {
    c.font = fraktur(fitFont(c, m.name, 640, 62, fraktur, 1));
    c.fillText(m.name, 512, y0 + 70, 660);
  }
  rule(c, 24, y0 + 82, 976, 2);
  c.font = serif(9.5, 700);
  c.textAlign = 'left'; c.fillText(m.vol, 26, y0 + 95);
  c.textAlign = 'center'; c.fillText('NEW YORK, ' + ed.date + '.', 512, y0 + 95);
  c.textAlign = 'right'; c.fillText('PRICE ONE CENT.', 998, y0 + 95);
  rule(c, 24, y0 + 100, 976, 0.8); rule(c, 24, y0 + 103, 976, 2);
}

function frontPage(c, p, ed, head) {
  paperFill(c, 0, 0, W, H, PAPER, 1899);
  masthead(c, p.paper, ed);
  c.fillStyle = INK;
  // Headline set in condensed caps, squashed to the full measure like wood type.
  c.textAlign = 'center';
  const hp = fitFont(c, head, 976, 72, (px) => serif(px, 700));
  c.font = serif(hp, 700); c.fillText(head, 512, 116 + hp * 0.78, 976);
  const hy = 116 + hp * 0.78 + 12;
  rule(c, 160, hy, 704, 1);
  c.font = serif(15, 400, 'italic'); c.fillText(ed.deck, 512, hy + 20, 960);
  const top = hy + 30;
  rule(c, 24, top, 976, 0.8); rule(c, 24, top + 3, 976, 2);

  const y0 = top + 12, bottom = H - 14, cols = 6, gut = 12;
  const cw = (976 - gut * (cols - 1)) / cols;
  const colX = (i) => 24 + i * (cw + gut);
  const blocks = []; // [colFrom, colTo, yTop, yBottom]

  if (p.liberty) {
    const x = colX(2), w = cw * 2 + gut;
    const [, dy, , dh] = drawPic(c, 'liberty', x, y0, w, bottom - y0 - 22);
    caption(c, ['LIBERTY ENLIGHTENING THE WORLD.', 'Bartholdi’s head, shown in Paris before it crossed the sea.'], x + w / 2, dy + dh - 2, w);
    blocks.push([2, 3, y0, bottom]);
  }
  let faceEnd = y0;
  if (p.portraits) {
    const [a, b] = ed.faces;
    faceEnd = face(c, a, colX(0) + 14, y0 + 2, cw - 28);
    blocks.push([0, 0, y0, faceEnd + 4]);
    const end2 = face(c, b, colX(5) + 14, y0 + 2, cw - 28);
    blocks.push([5, 5, y0, end2 + 4]);
  }
  if (p.photo) {
    // Beside Liberty it sits under the first portrait; without her it takes the centre.
    const span = p.liberty ? [0, 1] : [2, 3];
    const x = colX(span[0]), w = cw * 2 + gut;
    const y = p.liberty ? Math.max(y0, faceEnd + 10, bottom - 22 - w / 1.52) : y0;
    const [dx, dy, dw, dh] = drawPic(c, 'newsboys', x, y, w, Math.min(w / 1.52, bottom - 24 - y), 'top');
    c.lineWidth = 0.8; c.strokeStyle = INK; c.strokeRect(dx, dy, dw, dh);
    caption(c, ['NEWSBOYS WITH THEIR BUNDLES.', 'Every unsold copy is the boy’s own loss.'], x + w / 2, dy + dh + 1, w, 7);
    blocks.push([span[0], span[1], y - 6, dy + dh + 24]);
  }

  // Column rules, then text in whatever each column has free.
  for (let i = 1; i < cols; i++) rule(c, colX(i) - gut / 2, y0, 0.6, bottom - y0);
  const s = makeStream(ed.lead);
  c.fillStyle = INK;
  for (let i = 0; i < cols; i++) {
    const taken = blocks.filter(([a, b]) => i >= a && i <= b).map(([, , t, bt]) => [t, bt]).sort((u, v) => u[0] - v[0]);
    let y = y0;
    for (const [t, bt] of [...taken, [bottom, bottom]]) {
      if (t - y > 20) flow(c, s, colX(i), y, cw, t - 4);
      y = Math.max(y, bt);
    }
  }
}

/* ── Clippings wall (scenic backdrop) ─────────────────────────── */
function sheet(c, { x, y, w, h, rot, tone, seed }, p, paint) {
  c.save();
  c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2);
  c.shadowColor = 'rgba(30,20,10,0.35)'; c.shadowBlur = 10; c.shadowOffsetX = 3; c.shadowOffsetY = 4;
  c.fillStyle = tone; c.fillRect(0, 0, w, h);
  c.shadowColor = 'transparent';
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  paperFill(c, 0, 0, w, h, tone, seed);
  c.fillStyle = INK;
  paint(w, h);
  if (p.aged) age(c, 0, 0, w, h, seed + 7);
  c.restore();
}

function textBlock(c, s, x, y, w, bottom, cols = 2, size = 7.6) {
  const gut = 8, cw = (w - gut * (cols - 1)) / cols;
  for (let i = 0; i < cols; i++) {
    if (i) rule(c, x + i * (cw + gut) - gut / 2, y, 0.5, bottom - y);
    flow(c, s, x + i * (cw + gut), y, cw, bottom, size);
  }
}

function wall(c, p, ed, head) {
  c.fillStyle = '#3b3026'; c.fillRect(0, 0, W, H);
  const s = makeStream(ed.lead);
  const [faceA, faceB] = ed.faces;

  // Left: police story with a portrait.
  sheet(c, { x: -14, y: -10, w: 330, h: 600, rot: -0.012, tone: '#e0cfa8', seed: 11 }, p, (w, h) => {
    c.textAlign = 'left'; c.font = serif(10, 700); c.fillText('PRICE ONE CENT.', 30, 30);
    c.textAlign = 'right'; c.fillText('LAST EDITION.', w - 16, 30); rule(c, 26, 36, w - 40, 1.4);
    c.textAlign = 'center';
    c.font = serif(31, 700); c.fillText('Battle Between', w / 2 + 6, 72, w - 40); c.fillText('Police and a Mob', w / 2 + 6, 104, w - 40);
    rule(c, 60, 114, w - 100, 0.8);
    let y = 124;
    if (p.portraits) { y = face(c, faceA, 34, y, 110) + 4; textBlock(c, s, 160, 124, w - 176, y, 1); }
    textBlock(c, s, 30, y + 4, w - 46, h - 20, 2);
  });
  // Right top: the second face (Dewey's sketch when there is one), else a story.
  sheet(c, { x: 742, y: -8, w: 300, h: 330, rot: 0.016, tone: '#e3d4b2', seed: 23 }, p, (w, h) => {
    c.textAlign = 'center'; c.font = serif(22, 700);
    const subject = ed.faces.includes('dewey') ? 'dewey' : faceB;
    c.fillText(subject === 'dewey' ? 'Dewey Coming Home' : 'The Publishers', w / 2 - 8, 36, w - 40);
    rule(c, 30, 44, w - 70, 0.8);
    if (p.portraits) { const y = face(c, subject, 70, 54, 130); textBlock(c, s, 20, y + 4, w - 50, h - 14, 2); }
    else textBlock(c, s, 20, 56, w - 50, h - 14, 2);
  });
  // Right bottom: gold rush and the newsboys photograph.
  sheet(c, { x: 730, y: 300, w: 320, h: 300, rot: -0.01, tone: '#dccaa0', seed: 37 }, p, (w, h) => {
    c.textAlign = 'center'; c.font = serif(20, 700); c.fillText('GOLD FOUND IN NOME, ALASKA', w / 2 - 10, 30, w - 50);
    c.font = serif(10.5, 400, 'italic'); c.fillText('Klondikers Hurry North for the Beach Sands', w / 2 - 10, 46, w - 50);
    rule(c, 30, 54, w - 80, 0.8);
    let y = 62;
    if (p.photo) {
      const pw = w - 60, ph = pw / 1.52;
      drawPic(c, 'newsboys', 20, y, pw, ph);
      c.lineWidth = 0.8; c.strokeStyle = INK; c.strokeRect(20, y, pw, ph);
      y = caption(c, ['NEWSBOYS WITH THEIR BUNDLES.'], 20 + pw / 2, y + ph + 1, pw);
    }
    textBlock(c, s, 20, y + 2, w - 60, h - 30, 2);
  });
  // Centre: the edition's headline over Liberty, with the type showing faintly behind her.
  sheet(c, { x: 296, y: -16, w: 452, h: 610, rot: 0.005, tone: '#e6d8b6', seed: 53 }, p, (w, h) => {
    c.textAlign = 'center';
    c.font = serif(10, 700); c.fillText('NEW YORK, ' + ed.date + '.', w / 2, 34, w - 40);
    rule(c, 20, 40, w - 40, 1.4);
    const hp = fitFont(c, head, w - 40, 46, (px) => serif(px, 700));
    c.font = serif(hp, 700); c.fillText(head, w / 2, 48 + hp * 0.8, w - 40);
    const top = 48 + hp * 0.8 + 10;
    rule(c, 20, top, w - 40, 0.8);
    c.font = serif(11, 400, 'italic'); c.fillText(ed.deck, w / 2, top + 16, w - 40);
    if (p.liberty) {
      c.globalAlpha = 0.45; textBlock(c, s, 20, top + 26, w - 40, h - 20, 3);
      c.globalAlpha = 1;
      // Knock the text back where she stands so the engraving reads from the house.
      const g = c.createRadialGradient(w / 2, h * 0.58, 40, w / 2, h * 0.58, w * 0.55);
      g.addColorStop(0, 'rgba(230,216,182,0.85)'); g.addColorStop(1, 'rgba(230,216,182,0)');
      c.fillStyle = g; c.fillRect(0, top + 20, w, h);
      c.fillStyle = INK;
      drawPic(c, 'liberty', -10, top + 20, w + 20, h - top - 30);
    } else textBlock(c, s, 20, top + 26, w - 40, h - 20, 3);
  });
}

/* ── Ambient light ────────────────────────────────────────────── */
function pool(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', alpha)); g.addColorStop(1, color.replace('A', 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

/* Returns true when the light moves (so the look must keep redrawing). */
function ambience(c, mode, s, t, st) {
  if (mode === 'off' || !(s > 0)) return false;
  const L = (st.light ||= makeCanvas(W, H)), l = L.getContext('2d');
  l.globalCompositeOperation = 'source-over';
  const flick = (k) => 0.86 + 0.06 * Math.sin(t * 7.3 + k) + 0.045 * Math.sin(t * 13.1 + k * 2.1) + 0.03 * Math.sin(t * 23.7 + k * 3.7);
  const lamps = [];
  let animated = false;
  if (mode === 'gaslight') {
    l.fillStyle = '#4a3522'; l.fillRect(0, 0, W, H);
    lamps.push([150, 40, 640, 'rgba(255,206,140,A)', flick(0)], [874, 40, 640, 'rgba(255,206,140,A)', flick(2.3)]);
    animated = true;
  } else if (mode === 'footlights') {
    const g = l.createLinearGradient(0, H, 0, 0);
    g.addColorStop(0, '#a37a4e'); g.addColorStop(1, '#2d2119');
    l.fillStyle = g; l.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) lamps.push([(i + 0.5) * W / 7, H + 60, 380, 'rgba(255,214,160,A)', 0.8]);
  } else if (mode === 'dawn') {
    l.fillStyle = '#7a6478'; l.fillRect(0, 0, W, H);
    lamps.push([-160, 470, 1150, 'rgba(255,196,150,A)', 0.95], [300, 200, 520, 'rgba(255,232,190,A)', 0.5]);
  } else if (mode === 'moonlight') {
    l.fillStyle = '#1f2944'; l.fillRect(0, 0, W, H);
  } else if (mode === 'spot') {
    l.fillStyle = '#1c1714'; l.fillRect(0, 0, W, H);
    lamps.push([512 + 70 * Math.sin(t * 0.35), 150 + 14 * Math.sin(t * 0.21), 360, 'rgba(255,246,226,A)', 1]);
    animated = true;
  }
  l.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, a] of lamps) pool(l, x, y, r, col, a);
  if (mode === 'moonlight') {
    // A four-pane window thrown across the page.
    l.save();
    l.filter = 'blur(7px)';
    l.setTransform(1, 0.12, -0.28, 0.9, 560, 60);
    l.fillStyle = 'rgba(160,186,235,0.95)';
    for (const [x, y] of [[0, 0], [150, 0], [0, 190], [150, 190]]) l.fillRect(x, y, 138, 178);
    l.restore();
  }
  c.save();
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = s;
  c.drawImage(L, 0, 0);
  c.globalCompositeOperation = 'screen'; c.globalAlpha = s * 0.22;
  for (const [x, y, r, col, a] of lamps) pool(c, x, y, r * 0.7, col, a);
  c.restore();
  return animated;
}

/* ── The look ─────────────────────────────────────────────────── */
const options = (o) => Object.entries(o).map(([v, l]) => [v, typeof l === 'string' ? l : l.label]);
const toggle = (key, label, def = 1) => ({ key, label, type: 'toggle', def });

export const newsiesPaperLook = {
  label: 'Strike edition front page', group: 'Newsies Jr. · New York, 1899', still: true, fps: 15,
  params: [
    { key: 'layout', label: 'Layout', type: 'select', options: [['front', 'Front page'], ['wall', 'Clippings wall (scenic backdrop)']], def: 'front' },
    { key: 'paper', label: 'Newspaper', type: 'select', options: options(MASTHEADS), def: 'world' },
    { key: 'edition', label: 'Edition (headline, date and story)', type: 'select', options: options(EDITIONS), def: 'strike' },
    { key: 'headline', label: 'Your own headline (blank = the edition’s)', type: 'text', def: '' },
    toggle('liberty', 'Statue of Liberty engraving'),
    toggle('portraits', 'Portraits (Pulitzer, Hearst, Roosevelt, Dewey)'),
    toggle('photo', 'Newsboys photograph'),
    toggle('aged', 'Aged newsprint (folds and foxing)', 0),
    { key: 'light', label: 'Ambient lighting', type: 'select', options: options(LIGHTS), def: 'gaslight' },
    { key: 'glow', label: 'Lighting strength', type: 'range', min: 0, max: 1, step: 0.05, def: 0.55 },
  ],
  draw(ctx, w, h, t, p, st) {
    const fonts = fontsReady();
    const pending = picPending(['liberty', 'pulitzer', 'hearst', 'roosevelt', 'dewey', 'newsboys']);
    const ed = EDITIONS[p.edition] || EDITIONS.strike;
    const head = String(p.headline || '').trim() || ed.head;
    const key = [p.layout, p.paper, p.edition, head, +p.liberty, +p.portraits, +p.photo, +p.aged, fontEpoch, picEpoch].join('|');
    if (st.key !== key) {
      const page = (st.page ||= makeCanvas(W, H)), c = page.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      c.save();
      if (p.layout === 'wall') wall(c, p, ed, head);
      else { frontPage(c, p, ed, head); if (p.aged) age(c, 0, 0, W, H, 4); }
      c.restore();
      st.key = key;
    }
    ctx.save();
    ctx.scale(w / W, h / H);
    ctx.drawImage(st.page, 0, 0);
    const moving = ambience(ctx, p.light, Number(p.glow), t, st);
    ctx.restore();
    return fonts && !pending && !moving;
  },
};
