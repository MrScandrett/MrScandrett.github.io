/* fifths-worksheets.js: printable Circle of Fifths worksheets (the builder in #worksheets).
 *
 * The questions come from fifths-worksheet-core.js (pure, seeded); this file draws the circle-shaped pages and
 * lays each activity out. worksheet-kit.js does the rest (settings, preview, print, page shell, staves), so the
 * Teacher key printed next week matches the student copy handed out today.
 */
(() => {
  'use strict';
  const W = window.FifthsWorksheetCore, K = window.WorksheetKit, MN = window.MusicNotation;
  const root = document.getElementById('worksheets');
  if (!W || !K || !MN || !root) return;
  const esc = MN.escape;

  // A signature staff (the kit's staff with this sheet's names).
  const staff = (count, clef, o = {}) => K.staff(Object.assign({ clef, signature: count }, o));

  function polar(angle, r, cx = 300, cy = 300) { const a = (angle - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  const f1 = n => n.toFixed(1);
  // A box with one or two lines of text (the F♯ / G♭ pair stacks), shown when given or in the key.
  function slotBox(x, y, w, h, text, { given, show, cls }) {
    let out = '<rect class="slot' + (given ? ' given' : '') + '" x="' + f1(x - w / 2) + '" y="' + f1(y - h / 2) + '" width="' + w + '" height="' + h + '" rx="7"/>';
    if (!show) return out;
    const lines = String(text).split(' / '), size = lines.length > 1 ? .42 : .5;
    lines.forEach((line, i) => {
      const dy = lines.length > 1 ? (i ? h * .36 : -h * .08) : h * .17;
      out += '<text class="' + cls + (lines.length > 1 ? ' pair' : '') + (given ? '' : ' answer') + '" style="font-size:' + f1(h * size) + 'px" x="' + f1(x) + '" y="' + f1(y + dy) + '">' + esc(line) + '</text>';
    });
    return out;
  }
  function arc(r, a0, a1, cx, cy) {
    const [x0, y0] = polar(a0, r, cx, cy), [x1, y1] = polar(a1, r, cx, cy);
    return '<path class="ring" d="M' + f1(x0) + ' ' + f1(y0) + 'A' + r + ' ' + r + ' 0 0 1 ' + f1(x1) + ' ' + f1(y1) + '"/>';
  }

  function wheel(page, key) {
    let out = '<svg class="wheel" viewBox="-36 0 672 600" role="img" aria-label="Circle of fifths with major keys outside and relative minors inside">';
    // Sharp side and flat side, lightly shaded so the two halves read at a glance.
    const sector = (a0, a1, cls) => { const [x0, y0] = polar(a0, 252), [x1, y1] = polar(a1, 252), [x2, y2] = polar(a1, 104), [x3, y3] = polar(a0, 104);
      return '<path class="' + cls + '" d="M' + f1(x0) + ' ' + f1(y0) + 'A252 252 0 0 1 ' + f1(x1) + ' ' + f1(y1) + 'L' + f1(x2) + ' ' + f1(y2) + 'A104 104 0 0 0 ' + f1(x3) + ' ' + f1(y3) + 'Z"/>'; };
    out += sector(15, 165, 'side sharp') + sector(195, 345, 'side flat');
    out += '<circle cx="300" cy="300" r="252"/><circle cx="300" cy="300" r="178"/><circle cx="300" cy="300" r="104"/>';
    for (let i = 0; i < 12; i++) {
      const [x1, y1] = polar(i * 30 + 15, 104), [x2, y2] = polar(i * 30 + 15, 252);
      out += '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '"/>';
    }
    page.items.forEach(item => {
      const pair = item.count === 6, show = item.given || key;
      const [mx, my] = polar(item.slot * 30, 215), [nx, ny] = polar(item.slot * 30, 141);
      out += slotBox(mx, my, 76, pair ? 56 : 44, item.major, { given: item.given, show, cls: 'major' });
      out += slotBox(nx, ny, pair ? 60 : 62, pair ? 50 : 36, item.minor, { given: item.given, show, cls: 'minor' });
      if (page.showCounts || key) {
        const [x, y] = polar(item.slot * 30, 276);
        out += '<text class="count' + (page.showCounts ? '' : ' answer') + '" x="' + f1(x) + '" y="' + f1(y + 5) + '">' + esc(item.label) + '</text>';
      }
    });
    out += '<text class="side-label" x="616" y="300" transform="rotate(90 616 300)">SHARP KEYS · clockwise adds a ♯</text>' +
      '<text class="side-label" x="-16" y="300" transform="rotate(-90 -16 300)">FLAT KEYS · counter-clockwise adds a ♭</text>';
    out += '<text class="hub big" x="300" y="290">Major</text><text class="hub" x="300" y="308">outside</text>' +
      '<line class="hub-rule" x1="262" x2="338" y1="318" y2="318"/><text class="hub" x="300" y="336">minor inside</text>';
    return out + '</svg>';
  }

  // Three wedges from the top of the circle: IV | I | V outside, ii | vi | iii inside. Only I is given.
  function slice(item, key) {
    const cx = 160, cy = 214, R = [62, 124, 192];
    let out = '<svg class="slice" viewBox="0 0 320 186" role="img" aria-label="Neighbourhood of ' + esc(item.outer[1]) + ' major">';
    R.forEach(r => { out += arc(r, -54, 54, cx, cy); });
    [-54, -18, 18, 54].forEach(a => { const [x1, y1] = polar(a, R[0], cx, cy), [x2, y2] = polar(a, R[2], cx, cy);
      out += '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '"/>'; });
    [-36, 0, 36].forEach((a, i) => {
      const given = i === 1, [ox, oy] = polar(a, 158, cx, cy), [ix, iy] = polar(a, 93, cx, cy);
      out += slotBox(ox, oy, 62, 36, item.outer[i], { given, show: given || key, cls: 'major' });
      out += slotBox(ix, iy, 50, 28, item.inner[i], { given: false, show: key, cls: 'minor' });
      const [rx, ry] = polar(a, 204, cx, cy), [qx, qy] = polar(a, 50, cx, cy);
      out += '<text class="roman" x="' + f1(rx) + '" y="' + f1(ry + 4) + '">' + item.roman[0][i] + '</text>';
      out += '<text class="roman small" x="' + f1(qx) + '" y="' + f1(qy + 4) + '">' + item.roman[1][i] + '</text>';
    });
    return out + '</svg>';
  }

  function tipBox(page) {
    const t = page.tip;
    if (!t) return '';
    let art = '';
    if (t.examples) art = t.examples.map(ex => K.figure(staff(ex.count, 'treble', { width: 150, mark: ex.count > 0 ? ex.count - 1 : Math.abs(ex.count) - 2,
      label: 'Example: ' + W.key(ex.count).majorName }), ex.text)).join('');
    if (t.order) art = [7, -7].map(c => K.figure(staff(c, 'treble', { width: 150, label: c > 0 ? 'All seven sharps in order' : 'All seven flats in order' }),
      c > 0 ? 'All 7 sharps, in order' : 'All 7 flats, in order')).join('');
    return K.tip(t, art);
  }

  const blankLine = K.line, num = K.num;
  function body(page, s, key) {
    if (page.id === 'wheel') return '<div class="wheel-wrap">' + wheel(page, key) + '</div>' +
      '<ol class="questions">' + page.questions.map(q => '<li><span>' + esc(q.q) + '</span>' + blankLine(q.a, key, 'grow') + '</li>').join('') + '</ol>';
    if (page.id === 'name') return '<div class="cards">' + page.items.map((item, i) => '<article>' + num(i) + staff(item.count, item.clef) +
      '<p class="fields"><label>Major key ' + blankLine(item.major, key) + '</label>' + (s.minor ? '<label>Relative minor ' + blankLine(item.minor, key) + '</label>' : '') + '</p></article>').join('') + '</div>';
    if (page.id === 'write') return '<div class="cards">' + page.items.map((item, i) => '<article>' + num(i) + '<h3>' + esc(item.prompt) + '</h3>' +
      staff(item.count, item.clef, { blank: !key }) + (key ? '<p class="answer small">' + esc(item.answer) + '</p>' : '') + '</article>').join('') + '</div>';
    if (page.id === 'scale') return '<div class="rows">' + page.items.map((item, i) => '<article class="box-row">' + num(i) +
      '<div class="box-head"><h3>' + esc(item.prompt) + '</h3><label>Key signature ' + blankLine(item.signature, key, 'short') + '</label></div>' +
      '<div class="boxes">' + item.notes.map((n, j) => (j ? '<i' + (item.half.includes(j) ? ' class="hs" title="half step"' : '') + '></i>' : '') +
        '<span class="box' + (j === 0 ? ' given' : '') + '"><small>' + (j + 1) + '</small>' +
        (j === 0 ? esc(n) : key ? '<b class="answer">' + esc(n) + '</b>' : '') + '</span>').join('') + '</div></article>').join('') + '</div>';
    if (page.id === 'neighbors') return '<div class="cards slices">' + page.items.map((item, i) => '<article>' + num(i) + slice(item, key) + '</article>').join('') + '</div>';
    if (page.id === 'facts') return K.table(page.columns, null, K.exampleRow(page.example) + page.items.map(r => '<tr>' + r.cells.map(c =>
      '<td' + (c.given ? ' class="given"' : '') + '>' + (c.given ? esc(c.text) : key ? '<span class="answer">' + esc(c.text) + '</span>' : '') + '</td>').join('') + '</tr>').join(''));
    if (page.id === 'chords') return K.table(page.columns, [''].concat(page.qualities), K.exampleRow([page.example.key].concat(page.example.answers)) +
      page.items.map(r => '<tr><th scope="row">' + esc(r.key) + '</th>' + r.answers.map(a => '<td>' + (key ? '<span class="answer">' + esc(a) + '</span>' : '') + '</td>').join('') + '</tr>').join('')) +
      '<p class="bonus">Play one row as a loop: I – V – vi – IV. Which key sounds brightest to you? <span class="line grow"></span></p>';
    return '';
  }

  // The circle, the neighbourhood slices and the questions under the wheel; everything else is the kit's.
  const CSS = '.wheel-wrap{flex:1;min-height:0;display:flex;justify-content:center}.wheel{width:100%;max-width:6.9in;height:auto;max-height:100%}' +
    '.wheel circle,.wheel line,.slice line,.ring{fill:none;stroke:#111;stroke-width:1.2}.wheel .side{fill:var(--side);stroke:none}.slot{fill:#fff;stroke:#777;stroke-width:1.2}.slot.given{fill:var(--tint);stroke:#111}' +
    '.wheel text,.slice text{text-anchor:middle;font-family:inherit;fill:#111}.major{font-weight:600}.wheel .count{font:600 13px system-ui,sans-serif;fill:#333}' +
    '.wheel .answer,.slice .answer{fill:var(--ink);font-weight:700}.wheel .hub{font:13px system-ui,sans-serif;fill:#444}.wheel .hub.big{font-size:15px;font-weight:700;fill:#111}.wheel .hub-rule{stroke:#999;stroke-width:1}' +
    '.wheel .side-label{font:700 11px system-ui,sans-serif;letter-spacing:.12em;fill:#666}' +
    '.questions{display:grid;grid-template-columns:1fr 1fr;gap:6px 22px;margin:8px 0 0;padding-left:1.3em;font-size:10.5pt}.questions li span{display:block}.questions li{padding-bottom:2px}.questions .line{display:block;width:100%;margin-top:4px;text-align:left}' +
    '.slices{grid-auto-rows:minmax(0,1fr)}.slices article{justify-content:center;padding:6px 10px}.slice{width:100%;height:100%;max-height:2.55in}' +
    '.slice .roman{font:italic 700 13px Georgia,serif}.slice .roman.small{font-size:11px}' +
    '.p-chords td{text-align:center}.p-chords tr.example td:first-child{text-align:left}';

  function sheet(s, key) {
    const p = W.plan(Object.assign({}, s, { seed: s.sheetSeed }));
    const level = W.LEVELS[p.settings.level].label.replace(/ \(.*/, '');
    return K.documentHtml({
      title: 'Circle of Fifths worksheet' + (key ? ' · Teacher key' : ''), lesson: 'Circle of Fifths', sheet: s.sheet,
      names: s.names, ink: s.ink, qr: s.qr && s.link, css: CSS,
      pages: p.pages.map(page => ({ cls: 'p-' + page.id, title: page.title, how: page.instructions, tip: tipBox(page), body: body(page, p.settings, key),
        kicker: 'Circle of Fifths · ' + esc(level) + ' · Version ' + esc(s.version) + (key ? ' · <strong>Teacher key</strong>' : '') }))
    });
  }

  K.mount({
    root, store: 'classroomos:fifths-worksheet:v1', sheet, normalize: W.normalize,
    defaults: Object.assign({}, W.DEFAULTS, { names: true, qr: true, ink: false, version: 'A' }),
    activities: W.ACTIVITIES, options: { level: Object.entries(W.LEVELS).map(([id, l]) => [id, l.label]) }
  });
})();
