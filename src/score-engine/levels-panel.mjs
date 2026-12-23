// The grade switch over a score and what it brings: a tune to follow and clap (K–2), a simple version (3–5), one bar up close (6–8),
// and "Check your listening" at every level. levels.mjs decides what is said and asked; this file draws it and plays the clips.
import { LEVELS, SHAPES, shapeOf, clapAt, simpleOf, closeUp, bankFor, followTune, roundOf } from './levels.mjs';

const KEY = 'classroomos-score-level', CHECKS = 'classroomos-score-checks', EVENT = 'classroomos:score-level', NS = 'http://www.w3.org/2000/svg';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const saved = () => { const l = read(KEY).level; return LEVELS.some(x => x.id === l) ? l : 'g912'; };
// Only a voice that lives on this device reads aloud, so nothing is sent anywhere.
const voice = () => globalThis.speechSynthesis?.getVoices().find(v => v.localService && v.lang.startsWith('en'));

// Grades 3–5 turn on letter names and note colors, and leaving puts back whatever the reader had before.
function choose(id) {
  const M = globalThis.MusicNotation, was = read(KEY), now = { level: id };
  if (id === 'g35') {
    now.before = was.level === 'g35' && was.before || { pitchNames: M.preferences.pitchNames, noteColors: M.preferences.noteColors };
    if (was.level !== 'g35') M.setPreferences({ pitchNames: true, noteColors: true });
  } else if (was.level === 'g35' && was.before) M.setPreferences(was.before);
  write(KEY, now); dispatchEvent(new CustomEvent(EVENT, { detail: id }));
}

export function installLevels(fig, workspace, model, el) {
  let foot = null, level = saved(), data = null, api = null, phrase = -1, bar = -1, timers = [], voices = [], held = null;
  fig.dataset.scoreLevel = level;
  const button = (text, label, act, cls = '') => { const b = el('button', { type: 'button', class: 'se-listen-button ' + cls }, text); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', act); return b; };

  const about = el('span', { class: 'se-level-about' }), choices = el('div', { class: 'se-level-choices', role: 'group', 'aria-label': 'Grade level' });
  const buttons = LEVELS.map(l => { const b = button(l.label, 'Grades ' + l.label, () => choose(l.id)); choices.append(b); return b; });
  const bar0 = el('div', { class: 'se-level' }); bar0.append(el('span', { class: 'se-level-name' }, 'Grades'), choices, about); workspace.before(bar0);

  // ── K–2 ──
  const shape = el('section', { class: 'se-shape', 'aria-label': 'The shape of the tune' }), field = el('div', { class: 'se-shape-field', 'aria-hidden': 'true' }), beats = el('div', { class: 'se-shape-beats', 'aria-hidden': 'true' });
  const words = el('p', { class: 'se-shape-words' }), result = el('span', { class: 'se-shape-clap', role: 'status' }), tools = el('div', { class: 'se-listen-tools' });
  const back = button('‹', 'Tune before', () => go(phrase - 1)), on = button('›', 'Next tune', () => go(phrase + 1)), aloud = [], claps = [];
  const speaker = text => { const b = button('🔊', 'Read it to me', () => speak(text())); b.hidden = !voice(); aloud.push(b); return b; };
  globalThis.speechSynthesis?.addEventListener?.('voiceschanged', () => aloud.forEach(b => { b.hidden = !voice(); }));
  const clap = el('button', { type: 'button', class: 'se-listen-button se-clap' }, '👏 Clap');
  clap.addEventListener('pointerdown', () => tap()); clap.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(); } });
  tools.append(back, button('▶ Listen', 'Listen to this tune in the music', () => { const f = data?.phrases[phrase]; if (f) { hush(); api.playOnce(f.from, f.to); } }),
    button('♪ Just the tune', 'Hear the tune by itself', () => { const f = data?.phrases[phrase]; if (f) play({ from: f.from, notes: f.notes }, k => light(k)); }), on, clap, speaker(() => words.textContent));
  shape.append(field, beats, words, tools, result); workspace.before(shape);
  let blobs = [], lamps = [];
  function drawShape() {
    const f = data.phrases[phrase]; if (!f) return;
    const list = shapeOf(f), svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
    const at = list.map(n => [(n.x + n.w / 2) * 100, 88 - n.y * 76]);
    path.setAttribute('d', at.map(([x, y], i) => (i ? 'C' + (at[i - 1][0] + x) / 2 + ' ' + at[i - 1][1] + ' ' + (at[i - 1][0] + x) / 2 + ' ' + y + ' ' : 'M') + x + ' ' + y).join('')); svg.append(path);
    blobs = list.map(n => { const b = el('span', { class: 'se-blob' }); b.style.cssText = 'left:' + n.x * 100 + '%;width:' + Math.max(0.6, n.w * 100 - 0.4) + '%;top:' + (88 - n.y * 76) + '%'; return b; });
    field.replaceChildren(svg, ...blobs); words.textContent = 'Tune ' + f.n + ' of ' + data.phrases.length + '. ' + SHAPES[f.shape]; back.disabled = phrase < 1; on.disabled = phrase >= data.phrases.length - 1; lit = -1;
  }
  let lit = -1;
  function light(k) { if (k === lit) return; if (blobs[lit]) blobs[lit].classList.remove('is-on'); lit = k; if (blobs[k]) blobs[k].classList.add('is-on'); }
  function beatLamp(t, playing) {
    const c = clapAt(model, t);
    if (lamps.length !== c.count) { lamps = Array.from({ length: c.count }, (_, i) => el('span', {}, String(i + 1))); beats.replaceChildren(...lamps); }
    lamps.forEach((l, i) => l.classList.toggle('is-on', playing && i === c.n));
  }
  function tap() {
    if (!data) return; if (!api.playing()) { result.textContent = 'Press Listen first, then clap with the beat.'; return; }
    const t = api.beat(), c = clapAt(model, t), late = Math.abs(c.off) * api.secondsPerBeat(), good = late < Math.min(0.2, c.beat * api.secondsPerBeat() * 0.3);
    claps.push(good); if (claps.length > 8) claps.shift(); let run = 0; while (run < claps.length && claps[claps.length - 1 - run]) run++;
    result.textContent = good ? (run > 3 ? '⭐ ' + (run === 8 ? '8 or more' : run) + ' in a row on the beat!' : 'On the beat!') : 'Listen for the beat and try again.';
  }

  // ── 3–5 and 6–8 ──
  const simple = el('section', { class: 'se-simple', 'aria-label': 'Simple version' }), sheet = el('div', { class: 'se-simple-sheet' }), about35 = el('span', {}), close = el('section', { class: 'se-close', 'aria-label': 'This bar up close' }), row = el('ol', { class: 'se-close-notes' }), closeName = el('strong', {});
  const simpleTools = el('div', { class: 'se-listen-tools' }); let easy = null, easyFor = null, drawn = '';
  const playEasy = button('▶ Simple version', 'Play the simple version', () => easy && play({ from: easy.from, notes: easy.notes.map(x => ({ ...x.n, t: x.t, end: x.end })) }, k => { const heads = [...sheet.querySelectorAll('.se-ev')].filter(n => !easy.rests.has(n.dataset.i)); heads.forEach((n, i) => n.classList.toggle('is-on', i === k)); }));
  simpleTools.append(playEasy, button('▶ The real one', 'Play these bars as written', () => { if (easy) { hush(); api.playOnce(easy.from, easy.to); } }));
  simple.append(el('strong', {}, 'Simple version'), about35, sheet, simpleTools); close.append(closeName, row);
  function drawEasy() {
    const f = data?.phrases[phrase]; if (level !== 'g35' || !f || !simple.isConnected) return;
    if (easyFor !== f) { easyFor = f; easy = simpleOf(model, f); drawn = ''; if (easy) { const E = globalThis.ScoreEngine; easy.model = E.prepare(easy.score); E.analyse(easy.model); easy.rests = new Set(easy.model.staves[0].bars.flatMap(b => b.events.filter(e => e.kind !== 'note').map(e => String(e.i)))); } }
    simple.hidden = !easy; if (!easy) return;
    const M = globalThis.MusicNotation.preferences, width = Math.max(260, Math.round(simple.clientWidth || 600)), now = [f.n, width, M.pitchNames, M.noteColors].join(); if (now === drawn) return; drawn = now;
    const a = easy.first, z = easy.last; about35.textContent = (a === z ? 'Bar ' + api.no(a) : 'Bars ' + api.no(a) + '–' + api.no(z)) + ' with the extra notes taken out: just the note on each beat of the ' + f.word + '.';
    const out = globalThis.ScoreEngine.engrave(easy.model, width);
    sheet.innerHTML = '<svg class="se-score se-simple-score" data-contrast-guard-skip role="img" aria-label="Simple version of phrase ' + f.n + '" viewBox="0 0 ' + out.width + ' ' + out.height + '">' + out.svg + '</svg>';
  }
  function drawClose(bi) {
    if (level !== 'g68') return; const list = closeUp(model, data.line, bi);
    closeName.textContent = 'Bar ' + api.no(bi) + ' up close: the ' + data.word(bi); row.replaceChildren(...list.slice(0, 16).map(n => { const li = el('li', {}); li.append(el('b', {}, n.name), el('span', {}, n.value), el('span', {}, n.count ? 'on ' + n.count : ''), el('small', {}, n.step || 'start')); return li; }));
    close.classList.toggle('is-empty', !list.length); if (list.length > 16) row.append(el('li', { class: 'is-more' }, 'and ' + (list.length - 16) + ' more'));
  }

  // ── Clips of the top line alone ──
  function hush() { timers.forEach(clearTimeout); timers = []; const c = globalThis.AudioKit?.peek?.(); voices.forEach(v => { try { v.kill(c?.currentTime || 0); } catch { /* over */ } }); voices = []; globalThis.speechSynthesis?.cancel(); held?.(-1); held = null; }
  function speak(text) { const v = voice(); if (!v) return; hush(); api.pause(); const u = new SpeechSynthesisUtterance(text.replace(/[👏⭐]/gu, '')); u.voice = v; u.rate = 0.9; speechSynthesis.speak(u); }
  function play(clip, follow) {
    hush(); if (!clip.notes) { api.playOnce(clip.from, clip.to); return; }
    api.pause(); const K = globalThis.AudioKit, c = K?.context(); if (!c) return; held = follow || null;
    const spb = api.secondsPerBeat(), start = clip.notes[0].t;
    clip.notes.forEach((n, k) => {
      const at = 0.12 + (n.t - start) * spb, st = model.staves[n.staff];
      voices.push(K.note({ midi: n.midi + (st.sounding || 0) + (Number(model.score.playbackTranspose) || 0), instrument: st.instrument || model.score.instrument || 'piano', at: c.currentTime + at, duration: Math.max(0.08, (n.end - n.t) * spb * 0.95), velocity: 0.7 }));
      if (follow) timers.push(setTimeout(() => follow(k), at * 1000));
    });
    const z = clip.notes[clip.notes.length - 1]; if (follow) timers.push(setTimeout(() => follow(-1), (0.12 + (z.end - start) * spb) * 1000));
  }

  // ── Check your listening ──
  const check = el('section', { class: 'se-quiz', 'aria-label': 'Check your listening' }), stage = el('div', { class: 'se-quiz-stage' }); let all = {}, round = null, at = 0, score = 0, seed = (Math.random() * 1e9) | 0;
  check.append(el('strong', {}, 'Check your listening'), stage);
  const bank = () => (all[level] ||= bankFor(model, { phrases: data.phrases, motifs: data.motifs, map: api.map() }, level));
  function rest() {
    const best = (read(CHECKS)[model.id] || {})[level], n = Math.min(5, roundOf(bank(), seed).length); check.hidden = !n; round = null; if (!n) return;
    const go5 = button(n === 1 ? 'Answer 1 question' : 'Answer ' + n + ' questions', '', begin, 'se-quiz-go');
    stage.replaceChildren(el('span', {}, 'Questions made from this piece for grades ' + LEVELS.find(l => l.id === level).label + '.' + (best ? ' Your best so far: ' + best[0] + ' of ' + best[1] + '.' : '') + (level === 'g912' ? ' Keys and chords are worked out from the notes by rule.' : '')), go5);
  }
  function begin() { seed = (seed * 31 + 7) | 0; round = roundOf(bank(), seed); at = 0; score = 0; ask(true); }
  function ask(focus) {
    const q = round[at], head = el('p', { class: 'se-quiz-ask', tabindex: '-1' }, q.ask), clips = el('div', { class: 'se-listen-tools' }), options = el('div', { class: 'se-quiz-options', role: 'group', 'aria-label': 'Answers' }), said = el('p', { class: 'se-quiz-said', role: 'status' }), next = el('div', { class: 'se-listen-tools' });
    q.clips.forEach(c => clips.append(button('▶ ' + c.label, '', () => play(c))));
    let tries = 0; const list = q.options.map(o => { const b = button(o, '', () => answer(o, b), 'se-quiz-option'); options.append(b); return b; });
    function answer(o, b) {
      if (b.getAttribute('aria-disabled') || said.dataset.done) return; tries++;
      if (o !== q.right) { b.setAttribute('aria-disabled', 'true'); b.classList.add('is-wrong'); said.textContent = 'Not that one. ' + (q.clips.length ? 'Listen again, then try another.' : 'Try another.'); return; }
      if (tries === 1) score++; b.classList.add('is-right'); said.dataset.done = '1'; list.forEach(x => x !== b && x.setAttribute('aria-disabled', 'true'));
      said.textContent = '✓ ' + (tries === 1 ? 'Yes. ' : 'That’s it. ') + q.why;
      const more = button(at + 1 < round.length ? 'Next question ›' : 'See how you did', '', () => { hush(); at++; at < round.length ? ask(true) : done(); }, 'se-quiz-go');
      if (level !== 'k2') next.append(button('Show me in the score', '', () => { hush(); api.goTo(model.barStart[q.bar], q.bar); fig.querySelector('.se-paper')?.scrollIntoView({ block: 'nearest' }); })); next.append(more); more.focus({ preventScroll: true });
    }
    const top = el('div', { class: 'se-quiz-top' }); top.append(el('span', {}, 'Question ' + (at + 1) + ' of ' + round.length), speaker(() => q.ask + ' ' + q.options.join('. Or, ') + '.'), button('Stop', 'Stop the questions', () => { hush(); rest(); }));
    stage.replaceChildren(top, head, clips, options, said, next); if (focus) head.focus({ preventScroll: true });
  }
  function done() {
    const store = read(CHECKS), mine = store[model.id] ||= {}, was = mine[level]; if (model.id && (!was || score / round.length > was[0] / was[1] || score === round.length && round.length > was[1])) { mine[level] = [score, round.length]; write(CHECKS, store); }
    const said = el('p', { class: 'se-quiz-ask', tabindex: '-1' }, score + ' of ' + round.length + ' right on the first try.' + (score === round.length ? ' Every one!' : ''));
    stage.replaceChildren(said, el('span', {}, 'A new round picks different places in the piece.'), button('Try another round', '', begin, 'se-quiz-go'), button('Finish', '', rest)); said.focus({ preventScroll: true });
  }

  function go(k) { const f = data?.phrases[k]; if (!f) return; hush(); api.goTo(f.from, model.barStart.findLastIndex(b => b <= f.from + 0.02)); show(f.from, false, true); }
  function show(t, playing, force) {
    if (!data) return; let k = data.phrases.length - 1; while (k > 0 && data.phrases[k].from > t + 0.02) k--;
    if (k !== phrase || force) { phrase = k; if (level === 'k2') drawShape(); drawEasy(); }
    let b = model.barStart.length - 1; while (b > 0 && model.barStart[b] > t + 0.02) b--; if (b !== bar || force) { bar = b; drawClose(b); }
    if (level === 'k2') { beatLamp(t, playing); if (!held) light(playing ? data.phrases[phrase]?.notes.findLastIndex(n => n.t <= t + 0.02 && n.end > t + 0.02) ?? -1 : -1); }
  }
  function apply() {
    fig.dataset.scoreLevel = level; buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(LEVELS[i].id === level))); about.textContent = LEVELS.find(l => l.id === level).about;
    if (!data) return; hush(); if (level === 'k2') fig.scoreParts?.clear(); show(api.beat(), false, true); rest();
    // The youngest readers get their questions beside the tune, not below the whole score.
    if (level === 'k2') shape.after(check); else foot.before(check);
  }
  const heard = e => { if (!fig.isConnected) { removeEventListener(EVENT, heard); return; } level = e.detail; apply(); };
  addEventListener(EVENT, heard); apply();
  globalThis.MusicNotation.onPreferencesChange(() => { if (fig.isConnected) drawEasy(); });
  return {
    // Called once the phrases and ideas are known. controls: { beat, goTo, playOnce, playing, pause, secondsPerBeat, map, no }.
    fill(box, before, found, controls) {
      api = controls; data = { motifs: found.motifs, ...followTune(model, found.phrases, found.parts) }; foot = before.last; shape.hidden = !data.phrases.length;
      box.insertBefore(simple, before.first); box.insertBefore(close, before.first); box.insertBefore(check, foot);
      if (globalThis.ResizeObserver) new ResizeObserver(() => drawEasy()).observe(simple); apply();
    },
    at: show, hush, refresh() { all = {}; if (data && !round) rest(); }, get level() { return level; }, set: choose
  };
}
