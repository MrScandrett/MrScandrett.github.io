// "Map of the piece": sections, keys and returning ideas from first bar to last, with the chords of the phrase being heard.
// What it says comes from architecture.mjs; this file only draws it. Every block is a way to get there.
import { architectureOf, CADENCES, compare, stepsFrom, wholeOf } from './architecture.mjs';
import { barNumber } from './model.mjs';

const KEY = 'classroomos-score-map', NEAR = 0.02, NS = 'http://www.w3.org/2000/svg';
const HUES = [16, 214, 150, 286, 338, 190, 258, 36];
const ROLES = { home: 'At rest', away: 'On the move', pull: 'Pulls toward rest', colour: 'From outside the key' };
const wanted = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const remember = open => { try { localStorage.setItem(KEY, open ? 'open' : 'closed'); } catch { /* private mode */ } };
const plural = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');

// api: the listening panel's { goTo, playOnce, beat } plus loadTheme() → a promise of the theme's analysed model, or null.
export function installMap(fig, box, before, model, listening, found, api, el) {
  const phrases = listening ? listening.phrases : [], motifs = listening ? listening.motifs : [], a = architectureOf(model, phrases, found);
  if (!a || model.count < 2) return null;
  const { keys, chords, sections, cadences, form, home } = a, end = model.barStart[model.count - 1] + model.staves[0].bars[model.count - 1].length;
  const pct = t => (t / end * 100).toFixed(3) + '%', barAt = t => { let k = model.barStart.findLastIndex(b => b <= t + NEAR); return Math.max(0, k); };
  const bars = (x, y) => { const p = barNumber(model, x), q = barNumber(model, y); return p === q ? (p === 0 ? 'pickup' : 'bar ' + p) : 'bars ' + p + '–' + q; };
  const go = t => api.goTo(t, barAt(t));

  const panel = el('details', { class: 'se-map' }), summary = el('summary', {}, 'Map of the piece: form, keys and harmony'), body = el('div', { class: 'se-map-body' });
  panel.append(summary, body);
  const button = (text, label, act, cls = 'se-listen-button') => { const b = el('button', { type: 'button', class: cls }, text); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', act); return b; };
  // A row is one stop for the Tab key; the arrows move along it.
  const roving = row => {
    const items = [...row.querySelectorAll('button')]; items.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    row.addEventListener('focusin', e => { if (items.includes(e.target)) items.forEach(b => { b.tabIndex = b === e.target ? 0 : -1; }); });
    row.addEventListener('keydown', e => {
      const at = items.indexOf(e.target), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 }[e.key]; if (at < 0 || to == null) return;
      e.preventDefault(); e.stopPropagation(); items[Math.max(0, Math.min(items.length - 1, to))]?.focus();
    });
  };

  // ── The whole piece ──
  const chart = el('div', { class: 'se-map-chart' }), head = el('div', { class: 'se-map-head', 'aria-hidden': 'true' }), rows = [];
  const line = (name, cls, label) => { const wrap = el('div', { class: 'se-map-line' }), row = el('div', { class: 'se-map-row ' + cls, role: 'group', 'aria-label': label }); wrap.append(el('span', { class: 'se-map-name' }, name), row); chart.append(wrap); rows.push(row); return row; };
  const block = (row, from, to, cls, text, title, act) => {
    const b = button('', title, act, 'se-map-block ' + cls); b.append(el('span', {}, text)); b.title = title;
    b.style.left = pct(from); b.style.width = 'calc(' + pct(to - from) + ' - 1px)'; row.append(b); return b;
  };
  let formBlocks = [], keyBlocks = [];
  if (sections.length > 1) {
    if (form && form.name) body.append(el('p', { class: 'se-map-form' }, form.name + '. ' + form.text));
    const row = line('Form', 'is-form', 'Sections');
    formBlocks = sections.map(s => { const b = block(row, s.from, s.to, 'is-section', s.label, s.label + ', ' + s.name + ', ' + bars(s.a, s.b), () => go(s.from)); b.style.setProperty('--hue', HUES[s.hue % HUES.length]); return b; });
    roving(row);
  }
  {
    // Height is distance from home round the circle of fifths: sharper above, flatter below.
    const row = line('Keys', 'is-keys', 'Keys, higher for sharper and lower for flatter than home'), reach = Math.max(1, ...keys.map(k => Math.abs(stepsFrom(k, home)))), step = 38 / reach;
    row.append(el('i', { class: 'se-map-home' }));
    keyBlocks = keys.map(k => {
      const away = stepsFrom(k, home), b = block(row, k.from, k.to, 'is-key' + (k.minor ? ' is-minor' : '') + (k.home ? ' is-home' : '') + (k.settled ? '' : ' is-passing'), k.short, k.name + ', ' + bars(k.bar, k.lastBar) + (k.settled ? '' : ', passing through'), () => go(k.from));
      b.style.top = 'calc(' + (50 - away * step) + '% - 0.65rem)'; return b;
    });
    roving(row);
  }
  if (motifs.length) {
    const row = line('Ideas', 'is-ideas', 'Where the returning ideas are heard'), svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1000 ' + motifs.length * 10); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', motifs.map(m => 'Idea ' + m.name + ', ' + plural(new Set(m.places.map(p => p.t)).size, 'time')).join('; '));
    svg.innerHTML = motifs.map((m, i) => '<path data-idea="' + m.name + '" d="' + m.places.map(p => { const x = p.t / end * 1000, w = Math.max(1.6, (p.end - p.t) / end * 1000 - 0.8); return 'M' + x.toFixed(1) + ' ' + (i * 10 + 1.5) + 'h' + w.toFixed(1) + 'v7h-' + w.toFixed(1) + 'z'; }).join('') + '"/>').join('');
    row.append(svg);
  }
  const heads = rows.map(r => { const h = el('i', { class: 'se-map-now' }); r.append(h); return h; });
  // The space between blocks is the piece too.
  rows.forEach(r => r.addEventListener('click', e => { if (e.target.closest('button')) return; const q = r.getBoundingClientRect(); go(model.barStart[barAt((e.clientX - q.left) / q.width * end)]); }));
  body.append(chart);

  // ── Here: what this section and key are ──
  const here = el('div', { class: 'se-map-here' }), said = el('div', { class: 'se-map-said' }), tools = el('div', { class: 'se-listen-tools' }); here.append(said, tools); body.append(here);
  let borrowed = null;                                                      // facts against a theme printed as another score
  const facts = s => {
    if (s.theme) return s.theme.facts.slice();
    if (!s.like) return [];
    const was = sections[s.like.n], key = s.like.shift % 12 && s.key && was.key && s.key.name !== was.key.name ? ', now in ' + s.key.name : '';
    return [(s.like.bars === s.like.of ? 'Every bar comes from ' : s.like.bars + ' of its ' + s.like.of + ' bars come from ') + bars(was.a, was.b) + ' (' + was.label + ')' + key + '.'];
  };
  let shown = '';
  function showHere(s, k) {
    const id = (s ? s.n : -1) + ':' + keys.indexOf(k) + ':' + (borrowed ? 1 : 0); if (id === shown) return; shown = id;
    said.replaceChildren(); tools.replaceChildren();
    if (s) { said.append(el('strong', {}, s.label + ' · ' + s.name)); facts(s).forEach(f => said.append(el('span', {}, f))); }
    if (borrowed) { said.append(el('strong', {}, 'Beside the theme')); borrowed.forEach(f => said.append(el('span', {}, f))); }
    if (k) {
      const away = stepsFrom(k, home), same = k.pc === home.pc;
      const where = k.home || k === home ? 'the home key' : same ? 'home turned ' + (k.minor ? 'minor' : 'major') : away === 0 ? (k.minor ? 'the minor' : 'the major') + ' key that shares home’s notes' : plural(Math.abs(away), 'step') + (away > 0 ? ' sharper' : ' flatter') + ' than home (' + home.name + ')';
      said.append(el('span', {}, k.name + ', ' + where + (k.settled ? '.' : ', just passing through.')));
    }
    const twin = s && (s.theme ? sections[s.theme.n] : s.like ? sections[s.like.n] : null);
    if (twin) {
      // Matched bars side by side, so the ear can compare like with like.
      const p = !s.theme && s.like.pairs, x = p ? p[0][0] : twin.a, y = p ? p[0][1] : s.a, len = Math.min(8, twin.b - x + 1, s.b - y + 1), stop = b => model.barStart[b] + model.staves[0].bars[b].length;
      tools.append(button('▶ ' + (s.theme ? 'Theme' : 'Earlier, ' + twin.label), 'Play ' + bars(x, x + len - 1) + ', ' + (s.theme ? 'the theme' : 'the earlier one'), () => { hold(s, k); api.playOnce(model.barStart[x], stop(x + len - 1)); }),
        button('▶ ' + s.label, 'Play ' + bars(y, y + len - 1), () => api.playOnce(model.barStart[y], stop(y + len - 1))));
    }
  }
  // While the reader is back at the earlier version, keep this comparison on screen so both buttons stay to hand.
  let held = null; const hold = (s, k) => { held = { s, k, twin: (s.theme || s.like).n }; };

  // ── Harmony, a phrase at a time ──
  const harmony = el('div', { class: 'se-map-harmony' }), title = el('strong', {}), strip = el('div', { class: 'se-map-chords', role: 'group', 'aria-label': 'Chords, one after another' }), close = el('span', { class: 'se-map-close' }), legend = el('p', { class: 'se-map-legend' });
  Object.keys(ROLES).forEach(r => legend.append(el('span', { 'data-role': r }, ROLES[r])));
  harmony.append(title, strip, close, legend); body.append(harmony, el('p', { class: 'se-map-note' }, 'Keys and chords are worked out from the notes by rule. A gap means the notes leave it open, and a musician may hear some of them differently.'));
  const pages = phrases.length > 1 ? phrases.map(f => ({ from: f.from, to: f.to, label: f.label, n: f.n })) : Array.from({ length: Math.ceil(model.count / 8) }, (_, i) => { const x = i * 8, y = Math.min(model.count - 1, x + 7); return { from: model.barStart[x], to: model.barStart[y] + model.staves[0].bars[y].length, label: bars(x, y).replace(/^b/, 'B') }; });
  let page = -1, chips = [], lit = -1;
  function showPage(n) {
    if (n === page) return; page = n; lit = -1; const f = pages[n];
    title.textContent = 'Chords · ' + f.label; strip.replaceChildren(); strip.scrollLeft = 0;
    let bar = -1, cell = null; chips = [];
    // Cut at barlines, so a chord held over the bar is shown in both.
    chords.forEach(c => {
      if (c.to <= f.from + NEAR || c.from >= f.to - NEAR) return;
      for (let b = barAt(Math.max(c.from, f.from)); b < model.count && model.barStart[b] < Math.min(c.to, f.to) - NEAR; b++) {
        const from = Math.max(c.from, f.from, model.barStart[b]), to = Math.min(c.to, f.to, model.barStart[b] + model.staves[0].bars[b].length); if (to - from < NEAR) continue;
        if (b !== bar) { bar = b; const no = barNumber(model, b); cell = el('div', { class: 'se-map-bar' }); cell.append(el('small', { 'aria-hidden': 'true' }, no === 0 ? '' : String(no))); strip.append(cell); }
        const name = c.name ? c.name + (c.bassName ? '/' + c.bassName : '') : '·';
        const chip = button('', c.name ? spoken(c) + ', ' + c.roman + ' in ' + c.key.name + ', ' + bars(b, b) : 'No clear chord, ' + bars(b, b), () => { go(from); api.playOnce(from, to); }, 'se-chord');
        chip.append(el('b', {}, name), el('span', {}, c.roman || '')); if (c.role) chip.dataset.role = c.role; chip.style.flexGrow = Math.max(1, Math.round((to - from) * 2)); cell.append(chip); chips.push({ from, to, chip });
      }
    });
    roving(strip);
    const cad = cadences.find(c => c.phrase === f.n); close.hidden = !cad;
    if (cad) { const c = CADENCES[cad.kind]; close.textContent = c.name + ' in ' + cad.key.name + ': ' + (cad.key.minor ? c.text.replace('IV to I,', 'iv to i,').replace('V to I:', 'V to i:') : c.text) + '.'; }
  }
  const spoken = c => c.name.replace('♭', ' flat').replace('♯', ' sharp').replace('ø7', ' half-diminished 7').replace('°', ' diminished ').replace('maj7', ' major 7').replace(/m(7?)$/, ' minor $1').trim() + (c.bassName ? ' over ' + c.bassName.replace('♭', ' flat').replace('♯', ' sharp') : '');

  // A label that doesn't fit its block shrinks to its number, then goes; it is never cut in half.
  const labels = formBlocks.concat(keyBlocks).map(b => ({ b, span: b.firstChild, text: b.textContent, short: (/\d+$/.exec(b.textContent) || [''])[0] }));
  const fitLabels = () => {
    const wide = labels.map(q => q.b.clientWidth); labels.forEach(q => { q.span.textContent = q.text; }); const full = labels.map(q => q.span.offsetWidth);
    labels.forEach((q, i) => { if (full[i] > wide[i] - 2) q.span.textContent = q.short.length * 9 < wide[i] - 2 ? q.short : ''; });
  };
  if (window.ResizeObserver) { let was = 0; new ResizeObserver(() => { const w = chart.clientWidth; if (w && w !== was) { was = w; fitLabels(); } }).observe(chart); }

  let last = [-1, false];
  function at(beat, playing) {
    last = [beat, playing]; if (!panel.open) return;
    const x = pct(Math.max(0, Math.min(end, beat))); heads.forEach(h => { h.style.left = x; });
    const inside = (list, get) => { let i = list.length - 1; while (i > 0 && get(list[i]) > beat + NEAR) i--; return i; };
    const s = sections.length ? inside(sections, q => q.from) : -1, k = inside(keys, q => q.from);
    formBlocks.forEach((b, i) => b.toggleAttribute('data-now', i === s)); keyBlocks.forEach((b, i) => b.toggleAttribute('data-now', i === k));
    if (held && s !== held.twin) held = null;
    if (held) showHere(held.s, held.k); else showHere(sections[s], keys[k]);
    showPage(inside(pages, q => q.from));
    const c = chips.findIndex(q => q.from <= beat + NEAR && beat < q.to - NEAR); if (c === lit) return;
    chips[lit]?.chip.removeAttribute('aria-current'); lit = c; const now = chips[c]; if (!now) return;
    now.chip.setAttribute('aria-current', 'true');
    // Follow along inside the strip only; the page never moves.
    const l = now.chip.getBoundingClientRect(), o = strip.getBoundingClientRect(); if (l.left < o.left || l.right > o.right) strip.scrollLeft += l.left - o.left - o.width / 4;
  }
  const state = wanted(); panel.open = state ? state === 'open' : (fig.clientWidth || 0) >= 640;
  summary.addEventListener('click', () => remember(!panel.open));
  panel.addEventListener('toggle', () => { if (panel.open) at(...last); });
  box.insertBefore(panel, before);
  at(api.beat(), false);
  const theme = api.loadTheme && api.loadTheme();
  if (theme) theme.then(t => {
    const other = t && architectureOf(t); if (!other) return;
    const list = compare(wholeOf(t, other), wholeOf(model, a)).facts; if (list.length) { borrowed = list; shown = ''; at(...last); }
  }).catch(() => { /* the map stands without it */ });
  return { ...a, at };
}
