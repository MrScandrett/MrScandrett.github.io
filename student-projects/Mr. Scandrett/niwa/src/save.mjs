/* save.mjs: the garden between visits. One key in this browser, read back field by field so a damaged save never breaks the page. */
import { newTree, readTree } from './bonsai.mjs';
import { estate } from './estate.mjs';
import { MODELS } from './folds.mjs';
import { COURT, STONES } from './level.mjs';
import { morning } from './sand.mjs';
import { WORDS } from './words.mjs';

export const KEY = 'classroomos:niwa:v1';
const list = (v, ok, most = 99) => (Array.isArray(v) ? v.filter(ok).slice(0, most) : []), num = (v, lo, hi, usual) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : usual);
export function fresh() { return { v: 1, estate: estate(), begun: false, tree: newTree({ day: 14 }), speed: 1, light: 'day', sound: true, songs: [], strokes: morning(STONES, COURT.width, COURT.depth), stones: STONES.map((s) => ({ ...s })), display: null, words: [], folded: [], mended: 0, kirie: null, seasons: [], past: [], at: 0 }; }
export function read(text) {
  const out = fresh(); let s; try { s = JSON.parse(text); } catch { return out; } if (!s || typeof s !== 'object') return out;
  const tree = readTree(s.tree); if (tree) out.tree = tree; out.begun = !!s.begun && !!tree; out.speed = [0, 1, 2, 3].includes(s.speed) ? s.speed : 1; if (['day', 'gold', 'night'].includes(s.light)) out.light = s.light; out.sound = s.sound !== false;
  out.estate = estate(s.estate);
  out.songs = list(s.songs,k=>Number.isInteger(k) && k>=0 && k<=0xffffffff,12);
  if (Array.isArray(s.strokes)) out.strokes = s.strokes;
  if (Array.isArray(s.stones) && s.stones.length === STONES.length && s.stones.every((o) => o && Number.isFinite(o.x) && Number.isFinite(o.z))) out.stones = STONES.map((o, i) => ({ r: o.r, x: num(s.stones[i].x, 0.8, 11.2, o.x), z: num(s.stones[i].z, 0.8, 6.2, o.z) }));
  if (Array.isArray(s.display) && s.display.length === 2 && s.display.every(Number.isFinite)) out.display = [num(s.display[0], 0.7, 11.3, 6), num(s.display[1], 0.7, 6.3, 3)];
  out.words = [...new Set(list(s.words, (w) => Object.hasOwn(WORDS, w)))]; out.folded = [...new Set(list(s.folded, (w) => Object.hasOwn(MODELS, w)))]; out.seasons = [...new Set(list(s.seasons, (w) => ['spring', 'summer', 'autumn', 'winter'].includes(w)))];
  // Gardens from before crafts could be sold kept only a list of what had been made: those pieces become stock.
  if (!Array.isArray(s.estate?.works)) { out.estate.works = out.folded.map((model) => ({ model, size: 'medium', design: 'plain', color: null })); if (Number.isFinite(s.bowl?.seed)) out.estate.bowls = [num(s.bowl.seed, 0, 1, 0.5)]; }
  out.mended = Math.round(num(s.mended, 0, 1e5, 0));
  if (s.kirie && ['fuji', 'momiji', 'sakura'].includes(s.kirie.design)) out.kirie = { design: s.kirie.design, colors: list(s.kirie.colors, (c) => c === -1 || (Number.isInteger(c) && c >= 0 && c < 8), 20) };
  out.past = list(s.past, (p) => p && typeof p.age === 'number', 12).map((p) => ({ species: String(p.species).slice(0, 12), age: num(p.age, 0, 1e6, 0), cause: String(p.cause || '').slice(0, 60) })); out.at = num(s.at, 0, 1e15, 0);
  return out;
}
export const load = () => { try { return read(localStorage.getItem(KEY)); } catch { return fresh(); } };
export const store = (state) => { try { localStorage.setItem(KEY, JSON.stringify({ ...state, at: Date.now() })); return true; } catch { return false; } };
