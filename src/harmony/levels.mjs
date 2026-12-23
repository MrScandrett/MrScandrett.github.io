/* Beginner to Expert: how much of the lesson is on show. Nothing is locked or removed; the page's CSS hides whatever
 * carries a higher data-ch-min than the level in use, and a link into a hidden part turns the level up. */
export const LEVELS = [
  { n: 1, name: 'Beginner', grades: 'K–5', tip: 'Major and minor sounds, three-note chords and simple songs.', next: 'seventh chords, inversions and a listening library' },
  { n: 2, name: 'Intermediate', grades: '6–8', tip: 'Seventh chords, inversions, Roman numerals, progressions and cadences.', next: 'all the modes, 9ths to 13ths, voicings, secondary dominants and key changes' },
  { n: 3, name: 'Advanced', grades: '9–12', tip: 'All seven modes, 9ths to 13ths, voicings, secondary dominants and key changes.', next: 'altered dominants, borrowed chords and tritone substitutes' },
  { n: 4, name: 'Expert', grades: 'Beyond', tip: 'Altered dominants, borrowed chords and tritone substitutes.' }
];
const STORE = 'classroomos:harmony-level:v1';

export function createLevels(page, host, note) {
  let level = 2;
  const listeners = [];
  try {
    const saved = Number(localStorage.getItem(STORE));
    // Someone who has built a loop here before saw the whole page, so nothing disappears on them.
    if (saved >= 1 && saved <= 4) level = saved; else if (localStorage.getItem('classroomos:chord-playground:v1')) level = 4;
  } catch { /* storage is optional */ }
  const buttons = LEVELS.map(l => {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(l.name, Object.assign(document.createElement('small'), { textContent: l.grades }));
    b.title = l.tip;
    b.onclick = () => { set(l.n); try { localStorage.setItem(STORE, String(l.n)); } catch { /* optional */ } };
    return b;
  });
  host.replaceChildren(...buttons);
  function show() {
    page.dataset.chLevel = level;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === level)));
    const now = LEVELS[level - 1];
    note.textContent = now.tip + (now.next ? ' ' + LEVELS[level].name + ' adds ' + now.next + '.' : '');
  }
  function set(n) {
    if (n === level) return;
    level = n;
    show();
    listeners.forEach(fn => fn(level));
  }
  // For this visit only: a link or an example needs more than the chosen level shows.
  const need = n => { if (n > level) set(n); };
  function follow() {
    let target = null;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* not an id */ }
    const hidden = target?.closest('[data-ch-min]');
    if (!hidden || Number(hidden.dataset.chMin) <= level) return;
    need(Number(hidden.dataset.chMin));
    target.scrollIntoView();
  }
  show();
  follow();
  window.addEventListener('hashchange', follow);
  return { get now() { return level; }, need, onChange: fn => listeners.push(fn) };
}
