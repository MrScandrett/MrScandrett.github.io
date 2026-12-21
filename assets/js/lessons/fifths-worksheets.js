/* fifths-worksheets.js: printable Circle of Fifths worksheets (the builder in #worksheets).
 *
 * The questions come from fifths-worksheet-core.js (pure, seeded); this file engraves them with MusicNotation
 * and lays them out as letter pages in a same-origin preview frame, which is also what prints. Settings and
 * the seed are kept per browser, so a teacher can print the Teacher key for a sheet handed out last week.
 */
(() => {
  'use strict';
  const W = window.FifthsWorksheetCore, MN = window.MusicNotation;
  const root = document.getElementById('worksheets');
  if (!W || !MN || !root) return;
  const $ = sel => root.querySelector(sel);
  const form = $('#fw-settings'), field = name => form.querySelector('[name="' + name + '"]'), frame = $('#fw-preview'), status = $('#fw-status');
  const STORE = 'classroomos:fifths-worksheet:v1';
  const VERSIONS = 'ABC';
  const esc = MN.escape;

  let state = { seed: 1 + Math.floor(Math.random() * 9000) };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch {}

  // Form ⇄ settings.
  W.ACTIVITIES.forEach(a => {
    const label = document.createElement('label');
    label.innerHTML = '<input type="checkbox" name="activity" value="' + a.id + '"> ' + esc(a.title);
    $('#fw-activities').append(label);
  });
  Object.entries(W.LEVELS).forEach(([id, l]) => field('level').append(new Option(l.label, id)));
  function write(s) {
    const f = new Proxy({}, { get: (_, name) => field(name) });
    f.level.value = s.level; f.clef.value = s.clef; f.count.value = String(s.count);
    f.minor.checked = s.minor; f.names.checked = s.names !== false; f.ink.checked = !!s.ink; f.qr.checked = s.qr !== false;
    f.version.value = s.version || 'A';
    form.querySelectorAll('[name=activity]').forEach(box => { box.checked = s.activities.includes(box.value); });
  }
  function read() {
    const f = new Proxy({}, { get: (_, name) => field(name) });
    return { level: f.level.value, clef: f.clef.value, count: Number(f.count.value), minor: f.minor.checked,
      names: f.names.checked, ink: f.ink.checked, qr: f.qr.checked, version: f.version.value,
      activities: [...form.querySelectorAll('[name=activity]:checked')].map(b => b.value) };
  }
  write(Object.assign({}, state, W.normalize(state)));

  // ---------------------------------------------------------------- engraving
  // A five-line staff with a clef and (unless blank) the signature at its real positions.
  function staff(count, clef, blank, width = 230) {
    const half = 4.5, top = 22, bottom = top + 8 * half;
    let out = '<svg class="staff" viewBox="0 0 ' + width + ' 80" role="img" aria-label="' +
      esc(clef + ' clef' + (blank ? ', empty' : ', ' + (count ? W.key(count).accidentals.join(' ') : 'no sharps or flats'))) + '">';
    for (let i = 0; i < 5; i++) out += '<line x1="4" x2="' + (width - 4) + '" y1="' + (top + i * 2 * half) + '" y2="' + (top + i * 2 * half) + '"/>';
    out += MN.clef(clef, 10, bottom, half);
    if (!blank && count) {
      const steps = MN.clefs[clef][count > 0 ? 'sharp' : 'flat'];
      steps.slice(0, Math.abs(count)).forEach((step, i) => { out += MN.accidental(count > 0 ? 1 : -1, 46 + i * 12, bottom - step * half, half * 2); });
    }
    return out + '</svg>';
  }

  function polar(angle, r) { const a = (angle - 90) * Math.PI / 180; return [300 + r * Math.cos(a), 300 + r * Math.sin(a)]; }
  function wheel(page, key) {
    let out = '<svg class="wheel" viewBox="0 0 600 600" role="img" aria-label="Circle of fifths with major keys outside and relative minors inside">';
    out += '<circle cx="300" cy="300" r="252"/><circle cx="300" cy="300" r="178"/><circle cx="300" cy="300" r="104"/>';
    for (let i = 0; i < 12; i++) {
      const [x1, y1] = polar(i * 30 + 15, 104), [x2, y2] = polar(i * 30 + 15, 252);
      out += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    }
    page.items.forEach(item => {
      const wide = item.count === 6;
      const box = (r, w, h, text, cls) => {
        const [x, y] = polar(item.slot * 30, r), show = item.given || key;
        return '<rect class="slot' + (item.given ? ' given' : '') + '" x="' + (x - w / 2).toFixed(1) + '" y="' + (y - h / 2).toFixed(1) +
          '" width="' + w + '" height="' + h + '" rx="7"/>' + (show ? '<text class="' + cls + (item.given ? '' : ' answer') + '" x="' + x.toFixed(1) +
          '" y="' + (y + h * .17).toFixed(1) + '">' + esc(text) + '</text>' : '');
      };
      out += box(215, wide ? 100 : 74, 44, item.major, 'major' + (wide ? ' pair' : ''));
      out += box(141, wide ? 92 : 64, 36, item.minor, 'minor' + (wide ? ' pair small' : ''));
      if (page.showCounts || key) {
        const [x, y] = polar(item.slot * 30, 274);
        out += '<text class="count' + (page.showCounts ? '' : ' answer') + '" x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '">' + esc(item.label) + '</text>';
      }
    });
    out += '<text class="hub" x="300" y="280">major outside</text><text class="hub" x="300" y="300">minor inside</text>' +
      '<text class="hub" x="300" y="328">↻ clockwise: +1 ♯</text>';
    return out + '</svg>';
  }

  const blankLine = (answer, key) => key ? '<span class="answer">' + esc(answer) + '</span>' : '<span class="blank"></span>';
  function body(page, s, key) {
    if (page.id === 'wheel') return '<div class="wheel-wrap">' + wheel(page, key) + '</div>' +
      '<p class="bonus">Bonus: Which key sits opposite C? <span class="blank short"></span> &nbsp; Which two keys are next to D? <span class="blank short"></span></p>';
    if (page.id === 'name') return '<div class="cards">' + page.items.map((item, i) => '<article><b class="num">' + (i + 1) + '</b>' + staff(item.count, item.clef, false) +
      '<p>Major ' + blankLine(item.major, key) + (s.minor ? ' &nbsp; Minor ' + blankLine(item.minor, key) : '') + '</p></article>').join('') + '</div>';
    if (page.id === 'write') return '<div class="cards">' + page.items.map((item, i) => '<article><b class="num">' + (i + 1) + '</b><h3>' + esc(item.prompt) + '</h3>' +
      staff(item.count, item.clef, !key) + (key ? '<p class="answer small">' + esc(item.answer) + '</p>' : '') + '</article>').join('') + '</div>';
    const table = (head, rows) => '<table><thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table>';
    if (page.id === 'facts') return table(page.columns, page.items.map(r => '<tr>' + r.cells.map(c =>
      '<td' + (c.given ? ' class="given"' : '') + '>' + (c.given ? esc(c.text) : key ? '<span class="answer">' + esc(c.text) + '</span>' : '') + '</td>').join('') + '</tr>').join(''));
    if (page.id === 'chords') return table(page.columns, page.items.map(r => '<tr><th scope="row">' + esc(r.key) + '</th>' +
      r.answers.map(a => '<td>' + (key ? '<span class="answer">' + esc(a) + '</span>' : '') + '</td>').join('') + '</tr>').join('')) +
      '<p class="bonus">Play one row as a loop: I – V – vi – IV. Which row sounds brightest to you? <span class="blank wide"></span></p>';
    return '';
  }

  function lessonLink() { return location.origin + location.pathname + '#worksheets'; }
  function sheet(s, key) {
    const seed = s.seed * 10 + VERSIONS.indexOf(s.version);
    const p = W.plan(Object.assign({}, s, { seed }));
    const level = W.LEVELS[p.settings.level].label.replace(/ \(.*/, '');
    const qr = s.qr && window.QR ? (() => { try { return window.QR.toSvg(window.QR.encode(lessonLink(), 'M'), { label: 'Link to the Circle of Fifths lesson' }); } catch { return ''; } })() : '';
    const pages = p.pages.map((page, i) => '<section class="page ' + page.id + '">' +
      '<header><div><p class="kicker">Circle of Fifths · ' + esc(level) + ' · Version ' + esc(s.version) + (key ? ' · <strong>Teacher key</strong>' : '') + '</p>' +
      '<h1>' + esc(page.title) + '</h1></div>' + (s.names ? '<p class="who">Name <span class="blank"></span><br>Date <span class="blank short"></span></p>' : '') + '</header>' +
      '<p class="how">' + esc(page.instructions) + '</p>' + body(page, p.settings, key) +
      '<footer><span>ClassroomOS · Circle of Fifths · Sheet ' + s.seed + '-' + esc(s.version) + (p.pages.length > 1 ? ' · Page ' + (i + 1) + ' of ' + p.pages.length : '') + '</span>' +
      (qr ? '<span class="qr">' + qr + '<small>Open the lesson</small></span>' : '') + '</footer></section>').join('');
    const ink = s.ink ? '#111' : '#b3261e';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Circle of Fifths worksheet' + (key ? ' · Teacher key' : '') + '</title><style>' +
      '@page{size:letter;margin:.5in}*{box-sizing:border-box}html{background:#e9e7e1}body{margin:0;font:11pt/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#111}' +
      '.page{display:flex;flex-direction:column;width:8.5in;height:11in;padding:.5in;background:#fff;overflow:hidden}' +
      'header{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;border-bottom:1.5px solid #111;padding-bottom:6px}' +
      'h1{margin:0;font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-size:22pt;font-weight:600;letter-spacing:-.02em}.kicker{margin:0 0 2px;font:600 8pt system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#555}' +
      '.who{margin:0;font:10pt/2 system-ui,sans-serif;text-align:right}.blank{display:inline-block;width:1.9in;border-bottom:1px solid #111;vertical-align:baseline;height:1em}.blank.short{width:1.1in}.blank.wide{width:2.6in}' +
      '.how{margin:8px 0 12px;font-size:11pt}.answer{color:' + ink + ';font-weight:700}.answer.small{margin:0;font-size:10pt}' +
      '.cards{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(0,1fr);gap:10px 18px}' +
      'article{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:0;border:1px solid #bbb;border-radius:8px;padding:6px 10px 8px 28px;break-inside:avoid}article h3{margin:0;font-size:12pt}article p{margin:2px 0 0;font:10pt system-ui,sans-serif}' +
      'article .blank{width:.9in}article .answer{display:inline-block;width:.9in;border-bottom:1px solid #111}.num{position:absolute;left:9px;top:6px;font:700 10pt system-ui,sans-serif}' +
      'article p.answer{display:block;width:auto;border:0}.staff{display:block;width:100%;height:auto;min-height:0;max-height:1.25in;flex:1;color:#111}.staff line{stroke:#111;stroke-width:.9}' +
      '.wheel-wrap{flex:1;min-height:0;display:flex;justify-content:center}.wheel{width:100%;max-width:7in;height:auto;max-height:100%}' +
      '.wheel circle,.wheel line{fill:none;stroke:#111;stroke-width:1.2}.wheel .slot{fill:#fff;stroke:#888;stroke-width:1.2}.wheel .slot.given{fill:#f1efe8}' +
      '.wheel text{text-anchor:middle;font-family:inherit;fill:#111}.wheel .major{font-size:22px;font-weight:600}.wheel .minor{font-size:17px}.wheel .pair{font-size:15px}.wheel .pair.small{font-size:12px}' +
      '.wheel .count{font:600 12px system-ui,sans-serif;fill:#555}.wheel .answer{fill:' + ink + ';font-weight:700}.wheel .hub{font:13px system-ui,sans-serif;fill:#555}' +
            'table{width:100%;border-collapse:collapse;font:11pt system-ui,sans-serif}th,td{border:1px solid #111;padding:0 8px;height:.62in;text-align:left}' +
      'thead th{height:auto;padding:5px 8px;background:#f1efe8;font-size:10pt}td.given{background:#f6f4ee;font-weight:600}' +
      '.bonus{margin:14px 0 0;font-size:11pt}footer{margin-top:auto;padding-top:6px;border-top:1px solid #aaa;display:flex;justify-content:space-between;align-items:flex-end;font:8pt system-ui,sans-serif;color:#444}' +
      '.qr{display:flex;align-items:center;gap:6px}.qr svg{width:.6in;height:.6in}' +
      '@media screen{body{padding:12px 0;zoom:var(--preview,1)}.page{margin:0 auto 14px;box-shadow:0 2px 8px #0003}}' +
      '@media print{html{background:#fff}.page{width:auto;height:10in;padding:0;break-after:page}.page:last-child{break-after:auto}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}' +
      '</style></head><body>' + pages + '</body></html>';
  }

  // ---------------------------------------------------------------- preview + print
  function fit() {
    const doc = frame.contentDocument;
    if (!doc || !doc.documentElement || !frame.clientWidth) return;
    doc.documentElement.style.setProperty('--preview', Math.min(1, (frame.clientWidth - 24) / 816).toFixed(3));
  }
  function render() {
    const s = Object.assign(read(), { seed: state.seed });
    if (!s.activities.length) { status.textContent = 'Pick at least one activity.'; return; }
    state = s;
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {}
    const key = $('#fw-key').checked;
    frame.onload = fit;
    frame.srcdoc = sheet(s, key);
    const n = s.activities.length;
    status.textContent = (key ? 'Teacher key' : 'Student copy') + ' · ' + n + ' page' + (n > 1 ? 's' : '') + ' · Sheet ' + s.seed + '-' + s.version;
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(frame);
  form.addEventListener('change', render);
  $('#fw-key').addEventListener('change', render);
  $('#fw-new').addEventListener('click', () => { state.seed = 1 + Math.floor(Math.random() * 9000); field('version').value = 'A'; render(); });
  $('#fw-print').addEventListener('click', () => { if (frame.contentWindow) { frame.contentWindow.focus(); frame.contentWindow.print(); } });

  // Build the preview only once someone opens the panel (or arrives on #worksheets).
  let built = false;
  const open = () => { if (root.open && !built) { built = true; render(); } };
  root.addEventListener('toggle', open);
  if (location.hash === '#worksheets') { root.open = true; open(); }
  window.addEventListener('hashchange', () => { if (location.hash === '#worksheets') { root.open = true; open(); root.scrollIntoView(); } });
})();
