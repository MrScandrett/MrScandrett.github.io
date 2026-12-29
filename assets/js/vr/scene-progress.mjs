// Only store progress, never project titles, student names or device preferences.
export const keys = {
  'solar-walk':'classroomos:solar-walk:v1',
  'steam-gallery':'classroomos:steam-gallery:v1',
  'bark-park':'barkpark_save_v1'
};
export function readProgress(id) {
  try {
    const value = JSON.parse(localStorage.getItem(keys[id]));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
export function saveProgress(id, value) {
  try {
    localStorage.setItem(keys[id], JSON.stringify(value));
    return true;
  } catch { return false; }
}
export function anglesFor(data, i) {
  const row = data.views?.[i];
  return new Set(Array.isArray(row) ? row.filter(v => [0,1,2].includes(v)) : []);
}
export function resumePlanet(logs, last) {
  if (Number.isInteger(last) && logs[last]?.size < 3) return last;
  return Math.max(0, logs.findIndex(row => row.size < 3));
}
export function restorePicks(wings, data) {
  const picks = new Map();
  if (Array.isArray(data.picks)) for (const wing of wings) {
    const match = wing.works.find(p => typeof p.slug === 'string' && data.picks.includes(p.slug));
    if (match) picks.set(wing, match);
  }
  return picks;
}
export function progressSummary(id) {
  if (!Object.hasOwn(keys,id)) return '';
  const data = readProgress(id);
  if (id === 'solar-walk') {
    const counts = Array.from({length:8}, (_,i) => anglesFor(data,i).size);
    const worlds = counts.filter(n => n===3).length;
    return counts.reduce((a,b)=>a+b,0) + '/24 views · ' + (worlds===8 ? '★ Solar explorer' : worlds ? '★ Planet observer' : 'Log three angles on one planet');
  }
  if (id === 'steam-gallery') {
    const n = Array.isArray(data.picks) ? Math.min(4,new Set(data.picks.filter(s=>typeof s==='string')).size) : 0;
    return n + '/4 picks' + (data.curator === true ? ' · ★ Curator' : n ? ' · ★ Art scout' : '');
  }
  return [data.tagReturned === true ? '★ Tag hero' : data.carrying === true ? 'Return the tag' : 'Find the lost tag',
    data.agility === true ? '★ Agility champion' : 'Try the rails'].join(' · ');
}
