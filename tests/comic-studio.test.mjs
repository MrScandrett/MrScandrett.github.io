import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMATS, LAYOUTS, FORMAT_LAYOUTS, layoutPanels, splitPanel, mirrorPts, polygonArea, bbox, readingOrder, panelOrder,
  itemOrder, wrapText, fitBalloon, balloonShape, pointInPolygon, processArt, autoLevels, flattenLighting, homography,
  applyH, warpQuad, rectifiedSize, coverFit, artCovers, newProject, newItem, preflight, validateProject, buildPdf,
  pagePoints, effectLines, tokenize, liveArea,
} from '../assets/js/comic-studio/comic-core.mjs';

const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
const measure = (s, bold) => s.length * 6 * (bold ? 1.05 : 1);

test('every template builds clockwise, non-overlapping panels inside the live area', () => {
  for (const fmt of Object.values(FORMATS)) {
    for (const id of FORMAT_LAYOUTS[fmt.id]) {
      assert.ok(LAYOUTS[id], `${fmt.id} lists unknown layout ${id}`);
      const panels = layoutPanels(id, fmt);
      assert.equal(panels.length, LAYOUTS[id].rows.reduce((s, r) => s + r.cols.length, 0));
      const A = liveArea(fmt);
      let area = 0;
      for (const p of panels) {
        assert.ok(polygonArea(p.pts) > 0, `${fmt.id}/${id} panel is wound clockwise on screen`);
        for (const [x, y] of p.pts) {
          assert.ok(x >= A.x - 0.2 && x <= A.x + A.w + 0.2 && y >= A.y - 0.2 && y <= A.y + A.h + 0.2, `${fmt.id}/${id} corner inside live area`);
        }
        area += polygonArea(p.pts);
      }
      // Panels plus gutters fill the live area: no overlaps (area would exceed it).
      assert.ok(area <= A.w * A.h + 1, `${fmt.id}/${id} panels don't overlap`);
      assert.ok(area > A.w * A.h * 0.75, `${fmt.id}/${id} gutters are a small share of the page`);
    }
  }
});

test('gutters stay the requested width between neighbouring panels', () => {
  const fmt = FORMATS.us;
  const [a, b] = layoutPanels('grid4', fmt);
  assert.ok(close(b.pts[0][0] - a.pts[1][0], fmt.gutter, 0.2));
  const [top, bottom] = layoutPanels('tiers2', fmt);
  assert.ok(close(bottom.pts[0][1] - top.pts[3][1], fmt.gutter, 0.2));
  // Slanted gutter: perpendicular distance between the two edge lines equals the gutter.
  const act = layoutPanels('action', fmt);
  const edgeTop = [act[0].pts[3], act[1].pts[2]]; // bottom edge of row 1 (left & right panels)
  const p = act[2].pts[0];
  const [q1, q2] = edgeTop;
  const dist = Math.abs((q2[0] - q1[0]) * (q1[1] - p[1]) - (q1[0] - p[0]) * (q2[1] - q1[1])) / Math.hypot(q2[0] - q1[0], q2[1] - q1[1]);
  assert.ok(Math.abs(dist - fmt.gutter) < 1.5, `slanted gutter ≈ ${fmt.gutter}, got ${dist}`);
});

test('splitting a panel keeps both halves inside it with a gutter between', () => {
  const pts = [[0, 0], [200, 0], [200, 300], [0, 300]];
  const [top, bot] = splitPanel(pts, 'h', 20);
  assert.ok(close(bot.pts?.[0]?.[1] ?? bot[0][1], 160, 0.2) || close(bot[0][1], 160, 0.2));
  assert.ok(close(top[3][1], 140, 0.2));
  const [l, r] = splitPanel(pts, 'v', 10, 0.5, 0.1);
  assert.ok(polygonArea(l) > 0 && polygonArea(r) > 0);
  assert.ok(polygonArea(l) + polygonArea(r) < 200 * 300);
  const m = mirrorPts(pts, 500);
  assert.deepEqual(m[0], [300, 0]);
  assert.ok(polygonArea(m) > 0, 'mirrored quad stays clockwise');
});

test('reading order: tiers first, columns left→right, or right→left for manga', () => {
  // Tall panel on the left beside two stacked ones.
  const boxes = [
    { x: 200, y: 0, w: 100, h: 95 }, // top right
    { x: 0, y: 0, w: 180, h: 200 }, // tall left
    { x: 200, y: 105, w: 100, h: 95 }, // bottom right
  ];
  assert.deepEqual(readingOrder(boxes, 'ltr'), [1, 0, 2]);
  assert.deepEqual(readingOrder(boxes, 'rtl'), [0, 2, 1]);
  const fmt = FORMATS.us;
  const grid = layoutPanels('grid6', fmt);
  assert.deepEqual(panelOrder(grid, 'ltr').map((p) => grid.indexOf(p)), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(panelOrder(grid, 'rtl').map((p) => grid.indexOf(p)), [1, 0, 3, 2, 5, 4]);
  // Slanted manga tiers still read tier by tier.
  const act = layoutPanels('action', FORMATS.manga, { mirror: true });
  const ord = panelOrder(act, 'rtl').map((p) => act.indexOf(p));
  assert.deepEqual(ord.slice(0, 2).sort(), [0, 1]);
  assert.equal(ord[2], 2);
});

test('balloons are lettered in reading order across panels', () => {
  const fmt = FORMATS.us;
  const page = { panels: layoutPanels('grid4', fmt), items: [] };
  const [p1, p2] = page.panels;
  const c = (p) => bbox(p.pts);
  const a = newItem('speech', c(p2).x + 60, c(p2).y + 60, fmt, 'second');
  const b = newItem('speech', c(p1).x + 200, c(p1).y + 200, fmt, 'first-low');
  const d = newItem('speech', c(p1).x + 60, c(p1).y + 50, fmt, 'first-high');
  page.items = [a, b, d];
  assert.deepEqual(itemOrder(page, 'ltr').map((i) => i.text), ['first-high', 'first-low', 'second']);
});

test('text wraps, keeps newlines and *emphasis*, and balloons hug their words', () => {
  assert.deepEqual(tokenize('a *big* deal')[0].map((w) => w.bold), [false, true, false]);
  const lines = wrapText('one two three four five six', 60, measure);
  assert.ok(lines.length > 1);
  for (const l of lines) assert.ok(l.width <= 60 || l.words.length === 1);
  assert.equal(wrapText('a\nb', 500, measure).length, 2);
  const fit = fitBalloon('This is a fairly long line of dialogue for one balloon to hold.', 'speech', 12, measure);
  assert.ok(fit.w > fit.h, 'balloons come out wider than tall');
  assert.ok(fit.w / fit.h < 3);
  const tw = Math.max(...fit.lines.map((l) => l.width));
  assert.ok(fit.w > tw && fit.h > fit.lines.length * fit.lineHeight);
});

test('balloon outlines: tail reaches the speaker, shapes enclose their centre', () => {
  const fmt = FORMATS.us;
  for (const kind of ['speech', 'whisper', 'shout', 'thought', 'caption']) {
    const it = { ...newItem(kind, 300, 300, fmt, 'Hi'), w: 120, h: 70 };
    const s = balloonShape(it);
    assert.ok(s.pts.length >= 4);
    assert.ok(pointInPolygon([300, 300], s.pts), `${kind} encloses its centre`);
    if (kind === 'speech' || kind === 'shout' || kind === 'whisper') {
      assert.ok(s.pts.some((p) => close(p[0], it.tail.x, 1e-9) && close(p[1], it.tail.y, 1e-9)), `${kind} tail tip`);
    }
    if (kind === 'thought') assert.equal(s.circles.length, 3);
    if (kind === 'whisper') assert.equal(s.dashed, true);
  }
  // A tail tip inside the balloon draws no tail.
  const inside = { ...newItem('speech', 300, 300, fmt), w: 120, h: 70, tail: { x: 305, y: 305 } };
  assert.equal(balloonShape(inside).pts.length, 72);
});

test('speed and focus lines are deterministic', () => {
  const p = { id: 'pX', pts: [[0, 0], [300, 0], [300, 200], [0, 200]] };
  assert.deepEqual(effectLines(p, 'focus'), effectLines(p, 'focus'));
  assert.ok(effectLines(p, 'speed').length >= 20);
});

function photo(w, h, f) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = f(x, y), i = (y * w + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  return d;
}

test('a shadowed phone photo of a drawing cleans up to white paper and black ink', () => {
  const w = 120, h = 80;
  // Paper falls from 230 (lit) to 120 (shadow) across the page; a pencil line is 40% of paper.
  const paper = (x) => 230 - (110 * x) / w;
  const isLine = (x, y) => y >= 38 && y <= 41;
  const make = () => photo(w, h, (x, y) => (isLine(x, y) ? paper(x) * 0.4 : paper(x)));
  const d = make();
  flattenLighting(d, w, h);
  const lit = d[(10 * w + 5) * 4], shade = d[(10 * w + 115) * 4];
  assert.ok(Math.abs(lit - shade) < 30, `flattened paper is even (${lit} vs ${shade}; was 230 vs 121)`);
  const ink = processArt(make(), w, h, { mode: 'ink', flatten: true });
  assert.equal(ink[(10 * w + 110) * 4], 255, 'shadowed paper turns white');
  assert.equal(ink[(39 * w + 110) * 4], 0, 'the line in the shadow turns black');
  assert.equal(ink[(39 * w + 5) * 4], 0);
  const lv = autoLevels(make());
  assert.ok(lv.white > lv.black + 40);
});

test('screentone turns greys into dots but keeps lines solid', () => {
  const w = 64, h = 64;
  const d = processArt(photo(w, h, (x) => (x < 8 ? 0 : x < 56 ? 128 : 255)), w, h, { mode: 'tone', black: 0, white: 255, dot: 6 });
  let ink = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 16; x < 48; x++) { n++; if (d[(y * w + x) * 4] < 128) ink++; }
  assert.ok(ink / n > 0.3 && ink / n < 0.7, `mid-grey ≈ half dots (${ink / n})`);
  assert.equal(d[(10 * w + 2) * 4], 0);
  assert.equal(d[(10 * w + 60) * 4], 255);
});

test('homography straightens a photographed page', () => {
  const quad = [[10, 5], [90, 15], [85, 95], [5, 80]];
  const H = homography([[0, 0], [100, 0], [100, 100], [0, 100]], quad);
  const corners = [[0, 0], [100, 0], [100, 100], [0, 100]].map(([x, y]) => applyH(H, x, y));
  corners.forEach((c, i) => { assert.ok(close(c[0], quad[i][0], 1e-6) && close(c[1], quad[i][1], 1e-6)); });
  const sw = 100, sh = 100;
  const src = photo(sw, sh, (x, y) => (pointInPolygon([x, y], quad) ? 200 : 20));
  const size = rectifiedSize(quad);
  const out = warpQuad(src, sw, sh, quad, size.w, size.h);
  let bright = 0;
  for (let i = 0; i < out.length; i += 4) if (out[i] > 150) bright++;
  assert.ok(bright / (size.w * size.h) > 0.93, 'output is (almost) all page');
});

test('art cover-fit leaves no paper at the panel edge', () => {
  const pts = [[50, 50], [350, 60], [340, 400], [40, 390]];
  const art = coverFit(800, 600, pts);
  assert.equal(artCovers(art, 800, 600, pts), true);
  assert.equal(artCovers({ ...art, scale: art.scale * 0.5 }, 800, 600, pts), false);
});

test('editor checklist flags tiny text, missing tails, empty panels and the safe line', () => {
  const proj = newProject('us');
  const page = proj.pages[0];
  const fmt = FORMATS.us;
  const ok = newItem('speech', 300, 300, fmt, 'Fine');
  const tiny = { ...newItem('speech', 300, 500, fmt, 'Tiny'), size: 6 };
  const noTail = { ...newItem('speech', 300, 600, fmt, 'Who said that'), tail: undefined };
  const edge = newItem('caption', 10, 10, fmt, 'Edge');
  page.items = [ok, tiny, noTail, edge];
  const notes = preflight(proj, page);
  const about = (id) => notes.filter((n) => n.target.id === id).map((n) => n.msg).join(' | ');
  assert.equal(about(ok.id), '');
  assert.match(about(tiny.id), /too small/);
  assert.match(about(noTail.id), /no tail/);
  assert.match(about(edge.id), /safe line/);
  assert.ok(notes.some((n) => n.target.type === 'panel' && /no art/.test(n.msg)));
});

test('project files are rebuilt field by field', () => {
  const proj = newProject('manga');
  proj.assets.a1 = { src: 'data:image/png;base64,iVBORw0KGgo=', w: 10, h: 10 };
  proj.pages[0].panels[0].art = { asset: 'a1', x: 1, y: 2, scale: 0.5, rot: 0 };
  proj.pages[0].items.push(newItem('shout', 100, 100, FORMATS.manga, 'WAAA'));
  const back = validateProject(JSON.parse(JSON.stringify(proj)));
  assert.equal(back.dir, 'rtl');
  assert.equal(back.pages[0].panels[0].art.asset, 'a1');
  assert.equal(back.pages[0].items[0].text, 'WAAA');
  assert.throws(() => validateProject({ app: 'other' }));
  const evil = JSON.parse(JSON.stringify(proj));
  evil.assets.a1.src = 'javascript:alert(1)';
  evil.pages[0].items[0].fill = 'red;background:url(x)';
  const clean = validateProject(evil);
  assert.equal(clean.assets.a1, undefined);
  assert.equal(clean.pages[0].panels[0].art, undefined, 'art pointing at a rejected asset is dropped');
  assert.equal(clean.pages[0].items[0].fill, '#ffffff');
});

test('PDF export: valid header, xref offsets and one page per image', () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
  const { ptW, ptH } = pagePoints(FORMATS.us);
  assert.ok(close(ptW, 477.36, 0.01) && close(ptH, 733.68, 0.01));
  const bytes = buildPdf([{ jpeg, pxW: 2, pxH: 2, ptW, ptH }, { jpeg, pxW: 2, pxH: 2, ptW, ptH }], 'Test (comic)');
  const text = Buffer.from(bytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.equal((text.match(/\/Type \/Page /g) || []).length, 2);
  const xrefAt = +text.match(/startxref\n(\d+)/)[1];
  assert.ok(text.slice(xrefAt).startsWith('xref'));
  const rows = text.slice(xrefAt).split('\n').slice(3).filter((l) => / n $/.test(l));
  rows.forEach((row, i) => {
    const off = +row.slice(0, 10);
    assert.ok(text.slice(off).startsWith(`${i + 1} 0 obj`), `object ${i + 1} offset`);
  });
});

test('finds the corners of a tilted sheet of paper in a photo', async () => {
  const { detectPaper } = await import('../assets/js/comic-studio/comic-core.mjs');
  const w = 200, h = 150;
  const quad = [[30, 20], [170, 35], [160, 135], [20, 120]];
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = pointInPolygon([x + 0.5, y + 0.5], quad) ? 215 - x / 4 : 50;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  const found = detectPaper(data, w, h);
  found.forEach((p, i) => assert.ok(Math.hypot(p[0] - quad[i][0], p[1] - quad[i][1]) < 4, `corner ${i}: ${p} vs ${quad[i]}`));
  assert.equal(detectPaper(new Uint8ClampedArray(w * h * 4).fill(30), w, h), null);
});
