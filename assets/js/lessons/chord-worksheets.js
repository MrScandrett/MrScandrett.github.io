/* chord-worksheets.js: printable Chords & Extended Harmony worksheets (the builder in #worksheets).
 *
 * Questions and answers come from chord-worksheet-core.js (pure, seeded); this file lays each activity out as a
 * letter page. worksheet-kit.js does the settings, preview, print, page shell and the chord staves.
 */
(() => {
  'use strict';
  const C = window.ChordWorksheetCore, K = window.WorksheetKit;
  const root = document.getElementById('worksheets');
  if (!C || !K || !root) return;
  const esc = K.esc, line = K.line, num = K.num;
  const RANGE = [-4, 13];   // every chord staff on a page shows the same span, so the cards line up
  const JOB_MARK = { Home: '⌂', Away: '↗', Pull: '⚡\uFE0E', Color: '☁\uFE0E' };

  const chordStaff = (clef, notes, label, o = {}) => K.staff(Object.assign({ clef, notes, range: RANGE, noteX: 128, label }, o));

  function tipBox(page) {
    const t = page.tip;
    if (!t) return '';
    let art = '';
    if (t.formulas) art = '<dl class="formulas">' + t.formulas.map(f => '<div><dt>' + esc(f.symbol) + '</dt><dd>' + esc(f.notes) + '</dd></div>').join('') + '</dl>';
    if (t.example) art = K.figure(chordStaff('treble', t.example.pitches.map(p => ({ pitch: p, ring: p.replace(/\d+$/, '') === t.example.root })),
      'Example: ' + t.example.caption, { width: 170, noteX: 104 }), t.example.caption);
    if (t.jobs) art = '<ul class="jobs">' + Object.entries(JOB_MARK).map(([job, mark]) => '<li><b>' + mark + '</b> ' + job + '</li>').join('') + '</ul>';
    return K.tip(t, art);
  }

  function body(page, s, key) {
    if (page.id === 'spell') return '<div class="rows">' + page.items.map((item, i) => '<article class="box-row">' + num(i) +
      '<div class="box-head"><h3 class="symbol">' + esc(item.symbol) + '</h3><label>Quality ' + line(item.quality, key, 'short') + '</label></div>' +
      '<div class="boxes">' + item.notes.map((n, j) => (j ? '<i></i>' : '') + '<span class="box' + (j ? '' : ' given') + '"><small>' + esc(item.labels[j]) + '</small>' +
        (j === 0 ? esc(n) : key ? '<b class="answer">' + esc(n) + '</b>' : '') + '</span>').join('') +
      // Short chords keep the same box width as long ones.
      '<i></i><span class="box spacer"></span>'.repeat(Math.max(0, 5 - item.notes.length)) + '</div></article>').join('') + '</div>';
    if (page.id === 'name') return '<div class="cards">' + page.items.map((item, i) => '<article>' + num(i) +
      chordStaff(item.clef, item.pitches.map(p => ({ pitch: p })), item.clef + ' clef chord: ' + item.pitches.length + ' notes') +
      '<p class="fields"><label>Chord ' + line(item.answer, key) + '</label>' +
      (page.askInversion ? '<label class="wide">Position ' + line(item.inversionName, key) + '</label>' : '') + '</p></article>').join('') + '</div>';
    if (page.id === 'build') return '<div class="cards">' + page.items.map((item, i) => '<article>' + num(i) + '<h3 class="symbol">' + esc(item.symbol) +
      ' <small>' + esc(item.quality) + '</small></h3>' +
      chordStaff(item.clef, item.pitches.filter(p => key || p === item.rootPitch).map(p => ({ pitch: p, answer: p !== item.rootPitch })),
        item.clef + ' clef, root ' + item.root + ' given') + '</article>').join('') + '</div>';
    if (page.id === 'diatonic') return K.table(page.columns, [''].concat(page.qualities), K.exampleRow([page.example.key].concat(page.example.chords)) +
      page.items.map(r => '<tr><th scope="row">' + esc(r.key) + '</th>' + r.chords.map(c => '<td>' + (key ? '<span class="answer">' + esc(c) + '</span>' : '') + '</td>').join('') + '</tr>').join(''));
    if (page.id === 'analyze') return '<div class="rows">' + page.items.map((row, i) => '<article class="box-row">' + num(i) +
      '<div class="box-head"><h3>' + esc(row.key) + '</h3><span class="legend">' + Object.entries(JOB_MARK).map(([job, mark]) => '<span>' + mark + ' ' + job + '</span>').join('') + '</span></div><div class="prog">' +
      row.chords.map(ch => '<div class="cell"><b class="symbol">' + esc(ch.symbol) + '</b>' + line(ch.roman, key, 'roman') +
        '<span class="pick">' + Object.entries(JOB_MARK).map(([job, mark]) => '<span' + (key && job === ch.job ? ' class="ring"' : '') + ' title="' + job + '">' + mark + '</span>').join('') + '</span></div>').join('') +
      '</div></article>').join('') + '</div>';
    if (page.id === 'secondary') {
      const cols = ['chord', 'label', 'notes', 'leading'];
      return K.table(page.columns, null, K.exampleRow([page.example.key, page.example.target].concat(cols.map(c => page.example[c]))) +
        page.items.map(r => '<tr><th scope="row">' + esc(r.key) + '</th><td class="given">' + esc(r.target) + '</td>' +
          cols.map(c => '<td>' + (key ? '<span class="answer">' + esc(r[c]) + '</span>' : '') + '</td>').join('') + '</tr>').join('')) +
        '<p class="bonus">Play the target chord alone, then play its dominant first. What does the new note do? <span class="line grow"></span></p>';
    }
    return '';
  }

  const CSS = '.symbol{font-size:15pt;font-weight:700}h3 .symbol,h3.symbol small{font-size:9.5pt;font-weight:500;color:#555}' +
    '.box.spacer{visibility:hidden}.fields .line{white-space:nowrap;font-size:11pt}.fields label.wide{flex:1.35}' +
    '.tip-art .staff{max-height:.85in}.p-name article .staff,.p-build article .staff{margin:auto 0}' +
    '.formulas{display:grid;grid-template-columns:repeat(4,auto);gap:1px 12px;margin:0;font-size:8.5pt}.formulas div{display:flex;gap:5px;white-space:nowrap}.formulas dt{font-weight:700;min-width:2.6em}.formulas dd{margin:0;color:#333}' +
    '.tip-art figure{width:1.9in}.jobs{display:grid;grid-template-columns:auto auto;gap:3px 14px;margin:0;padding:0;list-style:none;font-size:10pt}.jobs b{font-size:12pt}' +
    '.prog{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-self:stretch}' +
    '.cell{display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 6px;border:1.2px solid #777;border-radius:6px}' +
    '.cell .symbol{font-size:14pt}.cell .line{width:80%;font-size:12pt}' +
    '.pick{display:flex;gap:7px;font-size:13pt}.pick span{display:grid;place-items:center;width:24px;height:24px;border-radius:50%}'+
    '.legend{display:grid;grid-template-columns:auto auto;gap:0 10px;margin-top:4px;font-size:8.5pt;color:#333}.pick .ring{outline:2px solid var(--ink);color:var(--ink)}' +
    '.p-diatonic td,.p-secondary td{text-align:center}.p-diatonic tr.example td:first-child,.p-secondary tr.example td:first-child{text-align:left}.p-secondary td{font-size:10.5pt}';

  function sheet(s, key) {
    const p = C.plan(Object.assign({}, s, { seed: s.sheetSeed }));
    const level = C.LEVELS[p.settings.level].label.replace(/ \(.*/, '');
    return K.documentHtml({
      title: 'Chords worksheet' + (key ? ' · Teacher key' : ''), lesson: 'Chords & Extended Harmony', sheet: s.sheet,
      names: s.names, ink: s.ink, qr: s.qr && s.link, css: CSS,
      pages: p.pages.map(page => ({ cls: 'p-' + page.id, title: page.title, how: page.instructions, tip: tipBox(page), body: body(page, p.settings, key),
        kicker: 'Chords &amp; Harmony · ' + esc(level) + ' · Version ' + esc(s.version) + (key ? ' · <strong>Teacher key</strong>' : '') }))
    });
  }

  K.mount({
    root, store: 'classroomos:chord-worksheet:v1', sheet, normalize: C.normalize,
    defaults: Object.assign({}, C.DEFAULTS, { names: true, qr: true, ink: false, version: 'A' }),
    activities: C.ACTIVITIES, options: { level: Object.entries(C.LEVELS).map(([id, l]) => [id, l.label]) }
  });
})();
