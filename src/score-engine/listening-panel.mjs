// The "Listen for" panel under a score: phrase by phrase, and the ideas that keep coming back, in time with playback.
// What it says comes from listening.mjs; this file only draws it. Highlights sit behind the notes, each with its letter.
import { findMotifs, phrasesOf } from './listening.mjs';
import { barNumber } from './model.mjs';

const KEY = 'classroomos-score-listen', NS = 'http://www.w3.org/2000/svg';
const saved = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };
const save = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } };
const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');

// api: { goTo(beat, bar), playOnce(from, to), loop(from, to, first, last), beat() } — all in written beats.
export function installListening(fig, box, before, model, api, el) {
  const phrases = phrasesOf(model, undefined, api.keyAt), motifs = findMotifs(model);
  if (phrases.length < 2 && !motifs.length) return null;
  const panel = el('div', { class: 'se-listen' }), shown = new Set(saved() ? motifs.map(m => m.name) : []);
  let phrase = -1, layout = fig.scoreLayout;

  const button = (text, label, act, cls = '') => {
    const b = el('button', { type: 'button', class: 'se-listen-button ' + cls }, text);
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', act); return b;
  };

  // Phrases: a strip of the whole piece, and a card for the one being heard.
  let strip, title, says, prev, next;
  const go = k => { const f = phrases[k]; api.goTo(f.from, model.barStart.findLastIndex(b => b <= f.from + 0.02)); showPhrase(k); };
  if (phrases.length > 1) {
    strip = el('div', { class: 'se-phrases', role: 'group', 'aria-label': 'Phrases of this piece' });
    phrases.forEach((f, k) => {
      const b = button(String(f.n), 'Phrase ' + f.n + ', ' + f.label + (f.like ? ', like phrase ' + f.like : ''), () => go(k), 'se-phrase');
      b.style.flexGrow = Math.max(1, Math.round(f.to - f.from));
      if (f.like) b.append(el('small', {}, '≈' + f.like));
      b.title = f.label + (f.like ? ', like phrase ' + f.like : ''); strip.append(b);
    });
    title = el('strong', {}); says = el('span', {});
    prev = button('‹', 'Previous phrase', () => go(Math.max(0, phrase - 1)));
    next = button('›', 'Next phrase', () => go(Math.min(phrases.length - 1, phrase + 1)));
    const card = el('div', { class: 'se-phrase-card' }), text = el('div', { class: 'se-phrase-text' }), tools = el('div', { class: 'se-listen-tools' });
    text.append(title, says);
    tools.append(prev, button('▶ This phrase', 'Play this phrase once', () => { const f = phrases[phrase]; api.playOnce(f.from, f.to); }),
      button('Loop it', 'Loop this phrase', () => { const f = phrases[phrase]; api.loop(f.from, f.to, f.first, model.barStart.findLastIndex(b => b < f.to - 0.02)); }), next);
    card.append(text, tools); panel.append(strip, card);
  }
  function showPhrase(k) {
    if (!strip || k === phrase || k < 0) return;
    const f = phrases[k], list = strip.children;
    if (phrase >= 0) list[phrase].removeAttribute('aria-current');
    phrase = k; list[k].setAttribute('aria-current', 'true');
    // Keep the current phrase in view inside its own strip, never by scrolling the page.
    const at = list[k].offsetLeft - strip.offsetLeft; if (at < strip.scrollLeft || at + list[k].offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = at - strip.clientWidth / 3;
    title.textContent = 'Phrase ' + f.n + ' of ' + phrases.length + ' · ' + f.label; says.textContent = f.says.join(' ');
    prev.disabled = k === 0; next.disabled = k === phrases.length - 1;
  }

  // Ideas that come back.
  const chips = motifs.map(m => {
    const row = el('div', { class: 'se-idea', 'data-idea': m.name }), first = m.places[0], hits = distinct(m.places), now = el('span', { class: 'se-idea-now' });
    const toggle = button('', 'Highlight idea ' + m.name + ' in the score', () => { shown.has(m.name) ? shown.delete(m.name) : shown.add(m.name); save(shown.size > 0); sync(); paint(); }, 'se-idea-toggle');
    toggle.append(el('b', {}, m.name), el('span', {}, 'Highlight'));
    const rest = hits.length - 1, where = barNumber(model, first.bar);
    now.textContent = m.about = 'First heard in ' + (where === 0 ? 'the pickup' : 'bar ' + where) + ', then ' + times(rest) + ' more.';
    row.append(toggle, button('▶ Hear it', 'Hear idea ' + m.name, () => api.playOnce(first.t, first.end)),
      button('Next place ›', 'Go to the next place idea ' + m.name + ' is heard', () => {
        const at = api.beat(), k = hits.findIndex(h => h.t > at + 0.02), h = hits[k < 0 ? 0 : k];
        if (!shown.has(m.name)) { shown.add(m.name); save(true); sync(); paint(); }
        api.goTo(h.t, h.bar); m.pinned = h.t; say(m, now, h, (k < 0 ? 0 : k) + 1, hits.length);
      }), now);
    return { m, row, toggle, now, hits, on: null };
  });
  function say(m, now, h, n, of) { const no = barNumber(model, h.bar); now.textContent = n + ' of ' + of + ' · ' + (no === 0 ? 'pickup' : 'bar ' + no) + (h.change === 'first' ? ', the first time' : ': ' + h.change) + '.'; }
  function sync() { chips.forEach(c => c.toggle.setAttribute('aria-pressed', String(shown.has(c.m.name)))); }
  if (chips.length) {
    const ideas = el('div', { class: 'se-ideas' });
    ideas.append(el('strong', {}, chips.length === 1 ? 'An idea that keeps coming back' : 'Ideas that keep coming back'), ...chips.map(c => c.row)); panel.append(ideas);
  }

  function paint() {
    const svg = fig.querySelector('.se-score'); layout = fig.scoreLayout;
    if (!svg || !layout) return;
    svg.querySelector('.se-motifs')?.remove();
    if (!shown.size) return;
    const events = new Map(layout.events.map(e => [e.i, e])), g = document.createElementNS(NS, 'g'); let out = '';
    chips.forEach(({ m }) => shown.has(m.name) && m.places.forEach(place => {
      const lines = new Map();
      place.ids.forEach(i => { const e = events.get(i); if (e && !e.hidden && !e.hiddenStaff && e.x != null) (lines.get(e.sys) || lines.set(e.sys, []).get(e.sys)).push(e); });
      lines.forEach((list, sys) => {
        const S = layout.systems[sys].S, x = Math.min(...list.map(e => e.x)) - 0.45 * S, z = Math.max(...list.map(e => e.x + (e.headW || S))) + 0.45 * S;
        const top = Math.min(...list.map(e => e.bottom - e.hi * S / 2)) - 0.95 * S, low = Math.max(...list.map(e => e.bottom - e.lo * S / 2)) + 0.95 * S;
        const y = Math.min(top, layout.systems[sys].reach(list[0].staff, x, x + 1.4 * S, true)) - 0.35 * S;
        out += '<g class="se-motif" data-idea="' + m.name + '"><rect x="' + x + '" y="' + top + '" width="' + (z - x) + '" height="' + (low - top) + '" rx="' + 0.7 * S + '" stroke-width="' + 0.14 * S + '"/><text x="' + x + '" y="' + y + '" font-size="' + 1.35 * S + '">' + m.name + '</text></g>';
      });
    }));
    g.setAttribute('class', 'se-motifs'); g.setAttribute('aria-hidden', 'true'); g.innerHTML = out;
    svg.insertBefore(g, svg.querySelector('.se-practice-marks, .se-cursor'));
  }

  sync(); showPhrase(0);
  box.insertBefore(panel, before);
  fig.addEventListener('score:draw', paint); paint();
  return {
    phrases, motifs,
    // Called with the written beat being heard (or chosen), many times a second while playing.
    at(beat, playing) {
      let k = phrases.length - 1; while (k > 0 && phrases[k].from > beat + 0.02) k--;
      showPhrase(k);
      chips.forEach(c => {
        const n = playing ? c.hits.findIndex(h => h.t <= beat + 0.02 && beat < h.end - 0.02) : -1;
        if (n === c.on) return; c.on = n; c.row.classList.toggle('is-heard', n >= 0);
        if (n >= 0) say(c.m, c.now, c.hits[n], n + 1, c.hits.length); else if (!playing && c.m.pinned == null) c.now.textContent = c.m.about;
      });
    }
  };
}
// Instruments doubling an idea at the same moment are one hearing.
function distinct(places) {
  const out = []; places.slice().sort((a, b) => a.t - b.t).forEach(p => { if (!out.length || p.t - out[out.length - 1].t > 0.02) out.push(p); }); return out;
}
