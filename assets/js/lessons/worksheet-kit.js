/* worksheet-kit.js: the shared half of the printable music worksheets (window.WorksheetKit).
 *
 * A lesson's worksheet file supplies the questions and draws its own pages; this kit does the rest:
 *   - mount(): the builder panel (<details data-worksheet>): settings kept per browser, Version A/B/C,
 *     New questions, Teacher key, a letter-size preview frame that is also what prints, built only once opened.
 *   - documentHtml(): the letter page shell (header with name/date, instructions, tip box, footer + QR) and
 *     the shared print CSS (cards, staff cards, rows of answer boxes, tables, example rows).
 *   - staff(): a five-line staff with a clef, a key signature and/or a stack of whole notes (seconds offset,
 *     accidentals in columns, ledger lines), drawn with MusicNotation's Bravura glyphs.
 * Used by fifths-worksheets.js and chord-worksheets.js.
 */
(() => {
  'use strict';
  const MN = window.MusicNotation;
  if (!MN) return;
  const esc = MN.escape;
  const HALF = 4.5;
  const VERSIONS = 'ABC';
  const ORDER = { sharp: 'FCGDAEB', flat: 'BEADGCF' };

  // ---------------------------------------------------------------- staff
  // Staff step of a spelled pitch ("E♭4"): 0 = bottom line, 8 = top line.
  const stepOf = (pitch, clef) => MN.parsePitch(pitch).diatonic - MN.clefs[clef].bottom;
  const accOf = pitch => MN.parsePitch(pitch).a;

  function signatureNames(count) {
    const side = count > 0 ? 'sharp' : 'flat', sign = count > 0 ? '♯' : '♭';
    return ORDER[side].slice(0, Math.abs(count)).split('').map(l => l + sign);
  }

  // Whole notes stacked as one chord at x. notes: [{ pitch | step, acc, answer, ring }].
  function chordNotes(notes, x, clef, bottom) {
    const half = HALF, space = 2 * half, hw = 1.704 * space;
    const list = notes.map(n => Object.assign({}, n, n.pitch ? { step: stepOf(n.pitch, clef), acc: accOf(n.pitch) } : {}))
      .sort((a, b) => a.step - b.step);
    // A second: the upper head moves to the right of the stem side, as engravers do.
    list.forEach((n, i) => { n.dx = i && list[i - 1].step === n.step - 1 && !list[i - 1].dx ? hw : 0; });
    const shifted = list.some(n => n.dx);
    let out = '';
    const ledgers = new Set();
    list.forEach(n => MN.ledgerSteps(n.step).forEach(s => ledgers.add(s)));
    ledgers.forEach(s => {
      const y = bottom - s * half;
      out += '<line class="ledger" x1="' + (x - hw * .85).toFixed(1) + '" x2="' + (x + hw * .85 + (shifted ? hw : 0)).toFixed(1) + '" y1="' + y + '" y2="' + y + '"/>';
    });
    // Accidentals from the top down, each in the first column clear of the last one by a sixth.
    const cols = [];
    list.slice().reverse().forEach(n => {
      if (!n.acc) return;
      let c = 0;
      while (cols[c] !== undefined && cols[c] - n.step < 6) c++;
      cols[c] = n.step;
      n.ax = x - hw / 2 - 3 - (c + 1) * 10.5;
    });
    list.forEach(n => {
      const y = bottom - n.step * half, cx = x + n.dx;
      let g = MN.note(cx, y, space, 4);
      if (n.acc) g += MN.accidental(n.acc, n.ax, y, space);
      if (n.ring) g += '<circle class="mark" cx="' + cx.toFixed(1) + '" cy="' + y + '" r="' + (hw * .75).toFixed(1) + '"/>';
      out += n.answer ? '<g class="answer-notes">' + g + '</g>' : g;
    });
    return out;
  }

  // A five-line staff. signature: count of sharps (+) or flats (−); mark rings one signature accidental;
  // notes: a chord (see chordNotes); range: [low, high] staff steps the viewBox must show, so every staff on
  // a page lines up whatever its notes (without it the box is the plain 80-unit signature staff).
  function staff(o = {}) {
    const { clef = 'treble', width = 230, signature = 0, blank = false, mark = -1, notes = null, range = null } = o;
    const half = HALF, top = 22, bottom = top + 8 * half;
    let y0 = 0, h = 80;
    if (range) { y0 = Math.floor(bottom - (range[1] + 2.5) * half); h = Math.ceil(bottom - (range[0] - 2.5) * half) - y0; }
    const label = o.label || clef + ' clef' + (blank ? ', empty' : ', ' + (signature ? signatureNames(signature).join(' ') : 'no sharps or flats'));
    let out = '<svg class="staff" viewBox="0 ' + y0 + ' ' + width + ' ' + h + '" role="img" aria-label="' + esc(label) + '">';
    for (let i = 0; i < 5; i++) out += '<line x1="4" x2="' + (width - 4) + '" y1="' + (top + i * 2 * half) + '" y2="' + (top + i * 2 * half) + '"/>';
    out += MN.clef(clef, 10, bottom, half);
    if (!blank && signature) {
      const steps = MN.clefs[clef][signature > 0 ? 'sharp' : 'flat'];
      steps.slice(0, Math.abs(signature)).forEach((step, i) => {
        const x = 46 + i * 12, y = bottom - step * half;
        if (i === mark) out += '<circle class="mark" cx="' + (x + 4) + '" cy="' + (y - (signature < 0 ? 3 : 0)) + '" r="9"/>';
        out += MN.accidental(signature > 0 ? 1 : -1, x, y, half * 2);
      });
    }
    if (notes && notes.length) out += chordNotes(notes, o.noteX || 46 + Math.abs(signature) * 12 + 40, clef, bottom);
    return out + '</svg>';
  }

  // ---------------------------------------------------------------- page pieces
  const line = (answer, key, cls = '') => key ? '<span class="line answer ' + cls + '">' + esc(answer) + '</span>' : '<span class="line ' + cls + '"></span>';
  const num = i => '<b class="num">' + (i + 1) + '</b>';
  function tip(t, art = '') {
    if (!t) return '';
    return '<aside class="tip"><div><h2>' + esc(t.title) + '</h2>' + (t.lines && t.lines.length ? '<ul>' + t.lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' : '') + '</div>' +
      (art ? '<div class="tip-art">' + art + '</div>' : '') + '</aside>';
  }
  const figure = (svg, caption) => '<figure>' + svg + '<figcaption>' + esc(caption) + '</figcaption></figure>';
  function table(head, sub, rows) {
    return '<div class="table-wrap"><table><thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>' +
      (sub ? '<tr class="sub">' + sub.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>' : '') + '</thead><tbody>' + rows + '</tbody></table></div>';
  }
  const exampleRow = cells => '<tr class="example">' + cells.map((c, i) => '<td>' + (i ? '' : '<small>Example</small>') + esc(c) + '</td>').join('') + '</tr>';

  function qrSvg(url, label) {
    if (!window.QR) return '';
    try { return window.QR.toSvg(window.QR.encode(url, 'M'), { label }); } catch { return ''; }
  }

  // A page's own sheet and qr win over the shared ones, so one printout can hold several sheets.
  // pages: [{ cls, sheet, qr, kicker (html), title, how, tip (html), body (html) }]. opts: { title, lesson, names, qr, ink, css, sheet }.
  function documentHtml(opts) {
    const n = opts.pages.length;
    const pages = opts.pages.map((page, i) => {
      const link = page.qr || opts.qr, qr = link ? qrSvg(link, 'Link to the ' + opts.lesson + ' lesson') : '';
      return '<section class="page ' + (page.cls || '') + '">' +
      '<header><div><p class="kicker">' + page.kicker + '</p><h1>' + esc(page.title) + '</h1></div>' +
      (opts.names ? '<p class="who">Name <span class="line"></span><br>Date <span class="line short"></span></p>' : '') + '</header>' +
      '<p class="how">' + esc(page.how) + '</p>' + (page.tip || '') + page.body +
      '<footer><span>ClassroomOS · ' + esc(opts.lesson) + ' · Sheet ' + esc(page.sheet || opts.sheet) + (n > 1 && !page.sheet ? ' · Page ' + (i + 1) + ' of ' + n : '') + '</span>' +
      (qr ? '<span class="qr"><small>Open the lesson</small>' + qr + '</span>' : '') + '</footer></section>';
    }).join('');
    const ink = opts.ink ? '#111' : '#b3261e', tint = opts.ink ? '#efefef' : '#f1efe8', side = opts.ink ? '#f6f6f6' : '#f7f3ea';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(opts.title) + '</title><style>' +
      ':root{--ink:' + ink + ';--tint:' + tint + ';--side:' + side + '}' +
      '@page{size:letter;margin:.5in}*{box-sizing:border-box}html{background:#e9e7e1}body{margin:0;font:11pt/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#111}' +
      '.page{display:flex;flex-direction:column;width:8.5in;height:11in;padding:.5in;background:#fff;overflow:hidden}' +
      'header{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;border-bottom:1.5px solid #111;padding-bottom:6px}' +
      'h1{margin:0;font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-size:22pt;font-weight:600;letter-spacing:-.02em}.kicker{margin:0 0 2px;font:600 8pt system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#555}' +
      '.who{margin:0;font:10pt/2 system-ui,sans-serif;text-align:right}.line{display:inline-block;width:1.9in;min-height:1.15em;border-bottom:1px solid #111;vertical-align:baseline;text-align:center}.line.short{width:1.1in}.line.grow{flex:1;width:auto;min-width:1.2in}' +
      '.how{margin:8px 0 8px;font-size:11.5pt;font-weight:500}.answer{color:var(--ink);font-weight:700}.answer.small{margin:0;font-size:10pt}' +
      '.tip{display:flex;gap:14px;align-items:center;margin:0 0 10px;padding:7px 12px;border:1px solid #bbb;border-left:4px solid #111;border-radius:4px;background:var(--side);font-size:9.5pt;line-height:1.35}' +
      '.tip>div:first-child{flex:1;min-width:0}.tip h2{margin:0 0 2px;font:700 8pt system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}.tip ul{margin:0;padding-left:1.1em}.tip li+li{margin-top:1px}' +
      '.tip-art{display:flex;gap:10px;flex:none}.tip-art figure{margin:0;width:1.55in}.tip-art .staff{max-height:.62in;width:100%}.tip-art figcaption{font-size:8pt;line-height:1.25;color:#333}' +
      '.staff .mark{fill:none;stroke:var(--ink);stroke-width:1.6}.staff .answer-notes{color:var(--ink)}.staff .ledger{stroke-width:1.1}' +
      '.cards{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(0,1fr);gap:10px 18px}' +
      'article{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:0;border:1px solid #999;border-radius:8px;padding:6px 12px 10px 32px;break-inside:avoid}' +
      'article h3{margin:0;font-size:12.5pt}article h3 small{font-weight:500;color:#555}' +
      '.num{position:absolute;left:7px;top:7px;display:grid;place-items:center;width:19px;height:19px;border-radius:50%;background:#111;color:#fff;font:700 9pt system-ui,sans-serif}' +
      '.fields{display:flex;gap:14px;margin:4px 0 0;font:9.5pt system-ui,sans-serif;color:#333}.fields label{flex:1;display:flex;align-items:baseline;gap:6px}.fields .line{flex:1;width:auto;font-size:12pt}' +
      'article p.answer{display:block;width:auto;border:0}.staff{display:block;width:100%;height:auto;min-height:0;max-height:1.45in;flex:1;color:#111}.staff line{stroke:#111;stroke-width:.9}' +
      '.rows{flex:1;min-height:0;display:grid;grid-auto-rows:minmax(0,1fr);gap:8px}article.box-row{flex-direction:row;align-items:center;gap:14px;padding:6px 12px 6px 34px}' +
      '.box-head{width:1.65in;flex:none}.box-head label{display:block;margin-top:4px;font-size:8.5pt;color:#333}.box-head .line{width:100%;display:block;font-size:10.5pt}' +
      '.boxes{flex:1;display:flex;align-items:stretch;height:100%;max-height:.72in}.boxes i{width:12px;flex:none;position:relative}' +
      '.boxes i.hs::after{content:"⌃";position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);font:700 11pt system-ui,sans-serif;font-style:normal;color:#111}' +
      '.box{flex:1;position:relative;display:grid;place-items:center;border:1.2px solid #777;border-radius:6px;font-size:14pt;font-weight:600}.box.given{background:var(--tint);border-color:#111}' +
      '.box small{position:absolute;left:4px;top:1px;font-size:7pt;font-weight:600;color:#666}' +
      '.table-wrap{flex:1;min-height:0}table{width:100%;height:100%;border-collapse:collapse;font:11pt system-ui,sans-serif}th,td{border:1px solid #111;padding:0 8px;text-align:left}' +
      'tbody td,tbody th{height:.5in}thead th{height:auto;padding:5px 8px;background:var(--tint);font-size:10.5pt}thead tr.sub th{font-size:8pt;font-weight:500;color:#444;padding:2px 8px}' +
      'td.given{background:var(--tint);font-weight:600}tr.example td{background:#fafafa;color:#555;height:.42in}tr.example small{display:block;font:700 7pt system-ui,sans-serif;font-style:normal;letter-spacing:.1em;text-transform:uppercase;color:#777}' +
      'tbody th{font-weight:600;white-space:nowrap}.bonus{display:flex;gap:8px;align-items:baseline;margin:10px 0 0;font-size:10.5pt}' +
      (opts.css || '') +
      'footer{margin-top:10px;padding-top:6px;border-top:1px solid #aaa;display:flex;justify-content:space-between;align-items:center;font:8pt system-ui,sans-serif;color:#444}' +
      '.qr{display:flex;align-items:center;gap:6px}.qr svg{width:.55in;height:.55in}' +
      '@media screen{body{padding:12px 0;zoom:var(--preview,1)}.page{margin:0 auto 14px;box-shadow:0 2px 8px #0003}}' +
      '@media print{html{background:#fff}.page{width:auto;height:10in;padding:0;break-after:page}.page:last-child{break-after:auto}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}' +
      '</style></head><body>' + pages + '</body></html>';
  }

  // ---------------------------------------------------------------- builder panel
  // cfg: { root, store, defaults, activities: [{ id, title }], options: { selectName: [[value, label]] },
  //        sheet(settings, key) → html, describe?(settings) → text }
  // The settings group holds plain named controls: checkboxes are booleans (name="activity" ones become the
  // activity list), selects are strings (numbers when numeric). The seed and version give Sheet <seed>-<A|B|C>.
  function mount(cfg) {
    const root = cfg.root;
    if (!root) return null;
    const $ = sel => root.querySelector(sel);
    const form = $('[data-ws-settings]'), frame = $('[data-ws-preview]'), status = $('[data-ws-status]'), keyBox = $('[data-ws-key]');
    const hash = '#' + root.id;
    const controls = () => [...form.querySelectorAll('[name]')];
    let state = Object.assign({}, cfg.defaults, { seed: 1 + Math.floor(Math.random() * 9000) });
    try { Object.assign(state, JSON.parse(localStorage.getItem(cfg.store)) || {}); } catch {}

    const box = $('[data-ws-activities]');
    cfg.activities.forEach(a => {
      const label = document.createElement('label');
      label.innerHTML = '<input type="checkbox" name="activity" value="' + esc(a.id) + '"> ' + esc(a.title);
      box.append(label);
    });
    Object.entries(cfg.options || {}).forEach(([name, list]) => {
      const sel = form.querySelector('select[name="' + name + '"]');
      list.forEach(([value, label]) => sel.append(new Option(label, value)));
    });
    function write(s) {
      controls().forEach(el => {
        if (el.name === 'activity') el.checked = (s.activities || []).includes(el.value);
        else if (el.type === 'checkbox') el.checked = s[el.name] !== undefined ? !!s[el.name] : !!cfg.defaults[el.name];
        else if (s[el.name] !== undefined) el.value = String(s[el.name]);
      });
    }
    function read() {
      const s = { activities: [] };
      controls().forEach(el => {
        if (el.name === 'activity') { if (el.checked) s.activities.push(el.value); }
        else if (el.type === 'checkbox') s[el.name] = el.checked;
        else s[el.name] = /^\d+$/.test(el.value) ? Number(el.value) : el.value;
      });
      return s;
    }
    write(cfg.normalize ? Object.assign({}, state, cfg.normalize(state)) : state);

    function fit() {
      const doc = frame.contentDocument;
      if (!doc || !doc.documentElement || !frame.clientWidth) return;
      doc.documentElement.style.setProperty('--preview', Math.min(1, (frame.clientWidth - 24) / 816).toFixed(3));
    }
    function render() {
      const s = Object.assign(read(), { seed: state.seed });
      if (!s.activities.length) { status.textContent = 'Pick at least one activity.'; return; }
      if (VERSIONS.indexOf(s.version) < 0) s.version = 'A';
      state = s;
      try { localStorage.setItem(cfg.store, JSON.stringify(state)); } catch {}
      const key = !!(keyBox && keyBox.checked), n = s.activities.length;
      frame.onload = fit;
      frame.srcdoc = cfg.sheet(Object.assign({}, s, { sheetSeed: s.seed * 10 + VERSIONS.indexOf(s.version), sheet: s.seed + '-' + s.version,
        link: location.origin + location.pathname + hash }), key);
      status.textContent = (key ? 'Teacher key' : 'Student copy') + ' · ' + n + ' page' + (n > 1 ? 's' : '') + ' · Sheet ' + s.seed + '-' + s.version;
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(frame);
    form.addEventListener('change', render);
    if (keyBox) keyBox.addEventListener('change', render);
    $('[data-ws-new]').addEventListener('click', () => {
      state.seed = 1 + Math.floor(Math.random() * 9000);
      const v = form.querySelector('[name="version"]'); if (v) v.value = 'A';
      render();
    });
    $('[data-ws-print]').addEventListener('click', () => { if (frame.contentWindow) { frame.contentWindow.focus(); frame.contentWindow.print(); } });

    // Build the preview only once someone opens the panel (or arrives on its #id).
    let built = false;
    const open = () => { if (root.open && !built) { built = true; render(); } };
    root.addEventListener('toggle', open);
    if (location.hash === hash) { root.open = true; open(); }
    window.addEventListener('hashchange', () => { if (location.hash === hash) { root.open = true; open(); root.scrollIntoView(); } });
    return { render, lessonLink: () => location.origin + location.pathname + hash };
  }

  window.WorksheetKit = { staff, stepOf, signatureNames, line, num, tip, figure, table, exampleRow, documentHtml, mount, esc, VERSIONS };
})();
