/* rosetta3d/level-store.mjs: keeps the levels a student made in this browser. Built-in levels live in starter-levels.mjs.
 * Another tab may be saving too, so every write re-reads the list and changes only its own level. */
import { validateScene } from './scene.mjs';

const KEY = 'classroomos:game-studio-levels:v1';
export const MAX_LEVELS = 30;

const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v?.mine) ? v.mine.filter((l) => typeof l?.id === 'string') : []; } catch { return []; } };
// Browsers allow a site about 5 MB. Sculpted land is big, so stop at half and leave room for everything else students save.
const ROOM = 2.5e6;
const write = (mine) => { try { const text = JSON.stringify({ mine }); if (text.length > ROOM) return false; localStorage.setItem(KEY, text); return true; } catch { return false; } };

export const listLevels = () => read().map((l) => ({ id: l.id, name: String(l.scene?.name || 'Untitled') }));
export function loadLevel(id) {
  const hit = read().find((l) => l.id === id);
  try { return hit ? validateScene(hit.scene) : null; } catch { return null; }
}
/* false when the browser refuses (storage full or blocked), so the page can say so. */
export function saveLevel(id, scene) {
  const mine = read(), at = mine.findIndex((l) => l.id === id), entry = { id, scene, updated: Date.now() };
  if (at >= 0) mine[at] = entry; else if (mine.length >= MAX_LEVELS) return false; else mine.push(entry);
  return write(mine);
}
export const incomingLinks = id => read().filter(entry => entry.id !== id &&
  entry.scene?.zones?.some?.(zone => zone.destination === id)).map(entry => entry.scene.name);
export const deleteLevel = (id) => write(read().filter((l) => l.id !== id));
export const newLevelId = () => `mine-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

// Commit the whole import in one localStorage write, or keep the previous library intact.
export function saveWorld(world) {
  const mine = read();
  if (mine.length + world.size > MAX_LEVELS || mine.some(entry => world.has(entry.id))) return false;
  for (const [id, scene] of world) mine.push({ id, scene, updated: Date.now() });
  return write(mine);
}
