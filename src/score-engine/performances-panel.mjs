// "Compare performances": switch between the computer and real recordings at the same place in the music, with the notes following either one.
// performances.mjs works out the timing. A recording is only fetched when someone presses its Play button.
import { placesOf, ownPlaces, paceOf, stretchFor, summaryOf, compareTiming, minutes } from './performances.mjs';
import { barNumber, writtenBeat } from './model.mjs';
import { nameOf } from './practice.mjs';

const NS = 'http://www.w3.org/2000/svg', KEY = 'classroomos-score-compare';
const svg = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); if (text != null) n.textContent = text; return n; };

// api: { player, beat() → printed beat now, goTo(beat, bar), start() plays the computer from here, stop() pauses it, show(beat, on) lights the score, rate(), base }
export function installPerformances(fig, box, before, model, api, el) {
  const list = model.score.recordings || []; if (!list.length || model.count < 4) return null;
  const { player } = api, own = { places: ownPlaces(model) }, stretch = Math.max(stretchFor(model, own.places), ...list.map(r => stretchFor(model, placesOf(model, r))));
  const measure = o => { o.pace = paceOf(model, o.places, stretch); o.summary = summaryOf(model, o.places, o.pace); return o; };
  measure(own); const all = list.map(rec => measure({ rec, places: placesOf(model, rec), who: rec.by }));
  let chosen = all[0], audio = null, on = false, shown = -1, frame = 0, dead = false;

  const panel = el('details', { class: 'se-compare' }), body = el('div', { class: 'se-compare-body' }); panel.append(el('summary', {}, 'Compare performances: the computer and a real recording'), body);
  const button = (text, act, cls = '') => { const b = el('button', { type: 'button', class: 'se-listen-button ' + cls }, text); b.addEventListener('click', act); return b; };
  const picks = el('div', { class: 'se-listen-tools', role: 'group', 'aria-label': 'Choose a recording' }), plays = el('div', { class: 'se-listen-tools', role: 'group', 'aria-label': 'Play the same place' });
  const ours = button('▶ Computer', () => { if (player.playing) api.stop(); else { pause(); api.start(); } }), theirs = button('', () => on ? pause() : play());
  const credit = el('p', { class: 'se-compare-credit', 'data-no-glossary': '' }), state = el('p', { class: 'se-compare-state', role: 'status' }), facts = el('ul', { class: 'se-compare-facts' }), chart = el('div', { class: 'se-compare-chart' }), key = el('p', { class: 'se-compare-key' });
  plays.append(ours, theirs);
  if (all.length > 1) all.forEach(o => { const b = button(o.rec.by + (o.rec.when ? ', ' + o.rec.when : ''), () => { const was = on; pause(); if (audio) { audio.removeAttribute('src'); audio = null; } chosen = o; draw(); if (was) play(); }); o.pick = b; picks.append(b); });
  const ask = el('ul', { class: 'se-compare-ask' });
  ['Switch between them in the middle of a phrase. What changes besides the speed?', 'Where does the performer wait, or push ahead? What in the notes might be the reason?', 'Which one would you want to play like, and at which bar?'].forEach(q => ask.append(el('li', {}, q)));
  body.append(el('p', { class: 'se-compare-intro' }, 'Both start from the bar you are on, and the notes follow whichever is playing.'), picks, plays, state, credit, key, chart, facts, el('strong', { class: 'se-compare-head' }, 'Listen and decide'), ask,
    el('p', { class: 'se-compare-note' }, 'Bar times in the recording were worked out by a computer listening to it, and can be a little early or late. Speeds are averages over ' + stretch + ' bars. The lines show timing only: loudness, touch and tone are for your ears.'));
  if (all.length < 2) picks.remove(); box.insertBefore(panel, before);
  try { panel.open = localStorage.getItem(KEY) === 'open'; } catch { /* private mode */ }
  panel.addEventListener('toggle', () => { try { localStorage.setItem(KEY, panel.open ? 'open' : 'closed'); } catch { /* private mode */ } });

  // ── The recording ──
  const src = rec => rec.local ? new URL(rec.local, api.base).href : rec.src;
  function open() {
    if (audio) return audio; const rec = chosen.rec, a = audio = new Audio(); a.preload = 'auto'; a.src = src(rec); let tried = false;
    a.addEventListener('error', () => { if (a !== audio) return; if (rec.fallback && !tried) { tried = true; const t = chosen.places.timeAt(api.beat()); a.src = rec.fallback; if (on) { a.currentTime = t; a.play().catch(() => {}); } return; } pause(); state.textContent = 'The recording could not be loaded. Check the connection and try again.'; audio = null; });
    a.addEventListener('playing', () => { if (a === audio) state.textContent = ''; }); a.addEventListener('waiting', () => { if (a === audio && on) state.textContent = 'Loading the recording…'; });
    a.addEventListener('ended', () => { if (a === audio) pause(); }); a.addEventListener('pause', () => { if (a === audio && on && !a.ended && !a.seeking) pause(); }); return a;
  }
  // Setting the time before anything has loaded is ignored by some browsers, so it is set again once the length is known.
  function seek(t) { const a = audio, set = () => { if (a === audio) a.currentTime = t; }; if (a.readyState) set(); else { a.addEventListener('loadedmetadata', set, { once: true }); } wanted = t; since = 0; }
  let wanted = null, since = 0;
  function play() {
    // From the end, or from a bar the recording never reaches, it starts again at the beginning.
    const beat = api.beat(), there = chosen.places.timeAt(beat, audio ? audio.currentTime : 0), t = there > chosen.places.end - 0.3 ? chosen.places.timeAt(0, 0) : there, a = open(); api.stop(); on = true; seek(t); state.textContent = a.readyState > 2 ? '' : 'Loading the recording…';
    const p = a.play(); if (p) p.catch(err => { if (a === audio && on && err.name !== 'AbortError') { pause(); state.textContent = 'Press Play again to start the recording.'; } });
    shown = player.pos; label(); cancelAnimationFrame(frame); frame = requestAnimationFrame(follow);
  }
  function pause() { if (!on) return; on = false; cancelAnimationFrame(frame); if (audio) audio.pause(); state.textContent = ''; label(); api.show(writtenBeat(model, player.pos), false); }
  function follow() {
    if (!on || dead) return; frame = requestAnimationFrame(follow); const a = audio;
    // A bar pressed in the score moves the recording too.
    if (Math.abs(player.pos - shown) > 0.001) { wanted = null; const t = chosen.places.timeAt(writtenBeat(model, player.pos), a.currentTime); shown = player.pos; seek(t); return; }
    const rate = Math.max(0.5, Math.min(1.5, api.rate())); if (a.playbackRate !== rate) a.playbackRate = rate;
    if (wanted != null) { if (a.seeking || a.paused || Math.abs(a.currentTime - wanted) > 1.5) {
      // A server that can't skip ahead would play from the start with the notes in the wrong place: say so and stop.
      if (a.readyState > 2 && !a.seeking && !a.paused) { since = since || performance.now(); if (performance.now() - since > 3000) { pause(); state.textContent = 'This recording can’t start from the middle here. Go to bar 1 and try again.'; } }
      return;
    } wanted = null; }
    // Let the last chord ring. A file that runs on into another piece is stopped there.
    if (a.currentTime >= chosen.places.end + 0.5) { if (a.duration - a.currentTime > 1 && a.currentTime > chosen.places.end + 2) pause(); return; }
    const beat = chosen.places.beatAt(a.currentTime); api.show(beat, true); shown = player.pos; mark(beat);
  }
  // Another player on the page starting up quiets this one.
  const other = e => { if (on && e.target !== audio) pause(); }; document.addEventListener('play', other, true);

  // ── The picture ──
  function label() { theirs.textContent = (on ? '❚❚ ' : '▶ ') + chosen.rec.by; theirs.setAttribute('aria-pressed', String(on)); const p = player.playing || player.loading; ours.textContent = (p ? '❚❚ ' : '▶ ') + 'Computer'; ours.setAttribute('aria-pressed', String(!!p)); if (api.changed) api.changed(); }
  let head = null; const W = 640, H = 170, L = 38, R = 8, T = 12, B = 24, end = model.barStart[model.count - 1] + model.staves[0].bars[model.count - 1].length, x = b => L + b / end * (W - L - R);
  function draw() {
    all.forEach(o => o.pick && o.pick.setAttribute('aria-pressed', String(o === chosen))); label();
    const rec = chosen.rec; credit.replaceChildren(el('strong', {}, rec.title || model.score.title), ' ' + rec.credit + '. '); const link = el('a', { href: rec.source, target: '_blank', rel: 'noopener' }, 'Source and license ↗'); credit.append(link, rec.local ? '' : ' Plays from Wikimedia Commons when you press Play.');
    facts.replaceChildren(...compareTiming(model, own, chosen, 'The recording', (a, b) => nameOf(model, a, b).toLowerCase()).concat('Length: ' + minutes(chosen.summary.length) + ' in the recording, ' + minutes(own.summary.length) + ' on the computer.').map(t => el('li', {}, t)));
    const bpm = [...own.pace, ...chosen.pace].map(p => p.bpm), lo = Math.min(...bpm) * 0.92, hi = Math.max(...bpm) * 1.06, y = v => T + (hi - v) / (hi - lo || 1) * (H - T - B);
    const g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Speed through the piece. ' + facts.textContent });
    const step = [5, 10, 20, 40].find(s => (hi - lo) / s <= 5) || 80; for (let v = Math.ceil(lo / step) * step; v < hi; v += step) g.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'is-grid' }), svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, v));
    const every = [1, 2, 4, 5, 8, 10, 20, 25, 50, 100].find(s => model.count / s <= 12) || 200; for (let i = 0; i < model.count; i++) { const n = barNumber(model, i); if (n % every === 0 && n) g.append(svg('text', { x: x(model.barStart[i]), y: H - 6, 'text-anchor': 'middle' }, n)); }
    [[own, 'is-own'], [chosen, 'is-real']].forEach(([o, cls]) => { g.append(svg('polyline', { points: o.pace.map(p => x(p.beat).toFixed(1) + ',' + y(p.bpm).toFixed(1)).join(' '), class: cls })); o.pace.forEach(p => g.append(svg('circle', { cx: x(p.beat), cy: y(p.bpm), r: cls === 'is-own' ? 2.5 : 3.5, class: cls }))); });
    head = svg('line', { x1: L, x2: L, y1: T, y2: H - B, class: 'is-head' }); g.append(head);
    g.addEventListener('click', e => { const r = g.getBoundingClientRect(), b = Math.max(0, Math.min(end - 0.01, ((e.clientX - r.left) / r.width * W - L) / (W - L - R) * end)), bar = model.barStart.findLastIndex(s => s <= b); api.goTo(model.barStart[bar], bar); });
    chart.replaceChildren(g); const own1 = el('span', { class: 'is-own' }, 'Computer'), real1 = el('span', { class: 'is-real' }, rec.by); key.replaceChildren('Speed in beats a minute, by bar number. Higher is faster. ', own1, real1); mark(api.beat());
  }
  function mark(beat) { if (head) { const v = x(Math.max(0, beat)).toFixed(1); if (head.getAttribute('x1') !== v) { head.setAttribute('x1', v); head.setAttribute('x2', v); } } }
  draw();
  return { get playing() { return on; }, pause, play, get audio() { return audio; }, places: () => chosen.places, own, all,
    // The computer starting, stopping or moving on.
    update() { if (player.playing && on) pause(); else label(); }, at(beat) { if (!on) mark(beat); },
    destroy() { dead = true; pause(); document.removeEventListener('play', other, true); } };
}
