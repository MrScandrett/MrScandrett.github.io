import { chordName, toneInfo } from './chords.mjs';
import { mod, EPS } from './pitches.mjs';
import { rootOf } from './ensemble-space.mjs';
import { sitting, SHAPES } from './ensemble-lineup.mjs';

/* "Who plays where" in the Band tab: how high and low each player goes, and what they do to stay out of each other's way,
   with a bar to look at for each. Everything is read off the notes the band will play; nothing is claimed without one. */
const LOW = 24, HIGH = 96, NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const spell = midi => NAMES[mod(midi, 12)] + (Math.floor(midi / 12) - 1);
const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

// Rows, low to high within each: { id, label, lo, hi, from, to } — from/to hold the middle four fifths of the notes.
export function whoPlaysWhere({ events, lines, written }) {
  const rows = [], add = (id, label, midis) => {
    if (!midis.length) return;
    const s = [...midis].sort((a, b) => a - b), at = q => s[Math.round((s.length - 1) * q)];
    rows.push({ id, label, lo: s[0], hi: s.at(-1), from: at(.1), to: at(.9) });
  };
  const pno = events.filter(e => e.kind === 'pno'), guitar = e => e.player === 'guitar' || e.guitar;
  add('tune', 'Tune', lines.filter(x => x.who === 'tune').map(x => x.midi));
  add('voices', 'Harmony voices', lines.filter(x => x.who === 'voices').map(x => x.midi));
  add('piano', 'Piano', pno.filter(e => !guitar(e)).flatMap(e => e.ms));
  add('guitar', 'Guitar', [...pno.filter(guitar).flatMap(e => e.ms), ...lines.filter(x => x.who === 'guitar').map(x => x.midi)]);
  add('bass', 'Bass', [...events.filter(e => e.kind === 'bass').map(e => e.m), ...(written || []).map(x => x.midi)]);
  return rows;
}

const TONES = { 1: 'root', 3: '3rd', 5: '5th', 6: '6th', 7: '7th' };
function toneWord(c, midi) {
  const t = toneInfo(c.q, midi - rootOf(c));
  return !t ? 'extra note' : TONES[t.degree] ? TONES[t.degree] : t.label;
}
const OTHER = { tune: 'the tune', voices: 'the singers', guitar: 'the guitar' };
const REASON = {
  over: () => 'It would sound above the tune and hide it.', rub: who => 'It would rub against ' + (OTHER[who] || 'the tune') + '.',
  same: who => (who === 'guitar' ? 'The guitar' : who === 'voices' ? 'A singer' : 'The tune') + ' already has that note.', low: () => 'It would sit too close to the bass.',
};
/* What the band is doing, most telling first: [{ text, bar?, chord? }]. named: the chords as the sheet spells them. */
export function bandNotes({ events, lines, named, opts, meter, solo = '', mine = null, written = null }) {
  const out = [], sits = sitting(opts.sitOut), barOf = t => 1 + Math.floor((t + EPS) / meter);
  const covered = id => events.some(e => e.cover === id), player = opts.compTone === 'guitar' ? 'guitar' : 'piano';
  if (sits.has('bass')) out.push({ text: mine === 'bass' ? 'The bass part is yours, so nobody else plays it.' :
    covered('bass') ? (player === 'guitar' ? 'No bass player, so the guitar’s low strings play the bass notes.' : 'No bass player, so the piano’s left hand plays the low notes.') : 'No bass player.' });
  if (sits.has('chords')) out.push({ text: mine === 'chords' ? 'The chords are yours, so nobody else plays them.' :
    covered('chords') ? 'No chord player, so the bass adds the 3rd of each chord. That note tells you major or minor.' : 'No chord player.' });
  if (sits.has('drums')) out.push({ text: events.some(e => e.time) ? 'No drummer, so short, soft chords mark the beats where the hi-hat would close.' : 'No drummer. Listen to the bass for the beat.' });
  if (solo && !sits.has('chords')) out.push({ text: 'The piano plays a written part for two hands (' + solo + '), with the tune on top.' });
  if (!opts.adaptiveBand) { out.push({ text: 'Responsive band is off, so everyone plays a plain pattern and nobody makes room.' }); return out; }
  if (opts.compTone === 'both' && !sits.has('chords') && !solo) out.push({ text: 'The guitar keeps the beat with small shapes. The piano plays less often, so there is only one busy chord player.' });
  const down = new Set(events.filter(e => e.moved).map(e => barOf(e.t)));
  if (down.size) out.push({ text: 'The tune is low here, so the bass drops an octave in ' + count(down.size, 'bar') + '.', bar: [...down][0] });

  // Notes left out, one example for each reason.
  const hits = events.filter(e => e.kind === 'pno' && !e.cover), thin = hits.filter(e => e.room?.left.length), moved = hits.filter(e => e.room?.octave);
  const chairs = opts.compTone === 'both' ? 'The chord players leave' : player === 'guitar' ? 'The guitar leaves' : 'The piano leaves';
  if (thin.length) {
    out.push({ text: chairs + ' notes out ' + (thin.length === 1 ? 'once' : thin.length + ' times') + ' to make room (of ' + hits.length + ' chords played).' });
    const seen = new Set();
    for (const e of thin) for (const x of e.room.left) {
      const key = x.why + (x.who || '');
      if (seen.has(key) || seen.size > 2 || !REASON[x.why] || e.ms.some(m => mod(m - x.midi, 12) === 0)) continue;
      seen.add(key);
      out.push({ bar: barOf(e.t), chord: chordName(named[e.ci]), text: (e.player === 'guitar' && opts.compTone === 'both' ? 'the guitar has ' : '') + 'no ' + toneWord(named[e.ci], x.midi) + '. ' + REASON[x.why](x.who) });
    }
  }
  if (moved.length) {
    const lower = moved.filter(e => e.room.octave < 0), most = lower.length * 2 >= moved.length ? lower : moved.filter(e => e.room.octave > 0);
    out.push({ bar: barOf(most[0].t), chord: chordName(named[most[0].ci]), text: 'the same shape an octave ' + (most === lower ? 'lower' : 'higher') + ', where there is more room. This happens ' + (most.length === 1 ? 'once.' : most.length + ' times.') });
  }
  if (!thin.length && !moved.length && hits.length && lines.length) out.push({ text: 'Every chord already leaves room for the tune, so each one is played as the diagram shows.' });
  const reply = events.find(e => e.reply), fill = events.find(e => e.fill);
  if (reply) out.push({ bar: barOf(reply.t), text: 'the tune stops, so the chords answer.' });
  if (fill) out.push({ bar: barOf(fill.t), text: 'a phrase ends, so the drummer plays a fill.' });
  if (opts.bandShape === 'build') out.push({ text: SHAPES.build.about });
  return out;
}

/* state() → null while the band isn't playing, else what the two functions above need. */
export function installEnsemblePanel(root, state) {
  const box = root.querySelector('[data-fb-ensemble]'), doc = root.ownerDocument, map = box.querySelector('[data-fb-ensemble-map]'), notes = box.querySelector('[data-fb-ensemble-notes]');
  const add = (parent, tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; parent.append(n); return n; };
  notes.addEventListener('click', event => {
    const button = event.target.closest('[data-bar]');
    if (button) root.dispatchEvent(new CustomEvent('fakebook:preview-bar', { detail: Number(button.dataset.bar) }));
  });
  const place = midi => 100 * (Math.max(LOW, Math.min(HIGH, midi)) - LOW) / (HIGH - LOW);
  return function update() {
    const now = state();
    map.replaceChildren(); notes.replaceChildren();
    map.hidden = !now.events;
    if (!now.events) { add(notes, 'p', '', now.off); return; }
    const list = add(map, 'ul');
    for (const r of whoPlaysWhere(now)) {
      const li = add(list, 'li'); li.dataset.part = r.id;
      add(li, 'b', '', r.label);
      const track = add(li, 'span', 'fb-ens-track'); track.setAttribute('aria-hidden', 'true');
      for (const [cls, a, b] of [['is-all', r.lo, r.hi], ['is-most', r.from, r.to]]) {
        const bar = add(track, 'i', cls); bar.style.left = place(a).toFixed(1) + '%'; bar.style.width = Math.max(1.4, place(b) - place(a) + 1.4).toFixed(1) + '%';
      }
      add(li, 'small', '', r.lo === r.hi ? spell(r.lo) : spell(r.lo) + ' to ' + spell(r.hi));
    }
    if (now.events.some(e => e.kind === 'drum')) { const li = add(list, 'li'); li.dataset.part = 'drums'; add(li, 'b', '', 'Drums'); add(li, 'span', 'fb-ens-time', 'keep the beat'); }
    const scale = add(map, 'div', 'fb-ens-scale'); scale.setAttribute('aria-hidden', 'true');
    for (let c = LOW; c <= HIGH; c += 12) { const s = add(scale, 'span', c === 60 ? 'is-middle' : '', c === 60 ? 'middle C' : 'C' + (c / 12 - 1)); s.style.left = place(c).toFixed(1) + '%'; }
    const ul = add(notes, 'ul');
    for (const n of bandNotes(now)) {
      const li = add(ul, 'li');
      if (n.bar) {
        const b = add(li, 'button', 'fb-ens-bar', 'Bar ' + n.bar); b.type = 'button'; b.dataset.bar = n.bar;
        b.setAttribute('aria-label', 'Show bar ' + n.bar);
        li.append(n.chord ? ' ' : ': '); if (n.chord) { add(li, 'strong', '', n.chord); li.append(': '); }
      }
      li.append(n.text);
    }
  };
}
