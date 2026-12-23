import { planTiles, TILE_W, TILE_H } from './sphere-layout.mjs';

export const modes = ['Panorama', 'Focus', 'Workspace'];
const clamp = (n, min, max, fallback) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
export function readerState(saved = {}) {
  const index = n => Math.floor(clamp(n, 0, 14, 0));
  return {
    mode: modes.includes(saved?.mode) ? saved.mode : modes[0],
    index: index(saved?.index),
    mark: Number.isInteger(saved?.mark) ? index(saved.mark) : null,
    zoom: clamp(saved?.zoom, 38, 62, 52),
    slots: [0, -48, 48].map((yaw, i) => {
      const slot = saved?.slots?.[i];
      return { yaw: clamp(slot?.yaw, -165, 165, yaw), pitch: clamp(slot?.pitch, -55, 55, 0),
        size: clamp(slot?.size, 20, 58, 40) };
    })
  };
}

export function readerPlan(state, count) {
  const plan = planTiles(count);
  state.index = Math.max(0, Math.min(state.index, plan.length - 1));
  if (state.mode === 'Panorama') return plan;
  const focus = state.mode === 'Focus';
  const first = Math.max(0, Math.min(state.index - 1, count - 3));
  return plan.map(p => {
    if (focus ? p.index !== state.index : p.index < first || p.index >= first + 3) return null;
    // Keep the middle section straight ahead, with its neighbours to either side.
    const slot = count < 3 ? p.index : [1, 0, 2][p.index - first];
    const { yaw, pitch, size } = focus ? { yaw: 0, pitch: 0, size: state.zoom } : state.slots[slot];
    return { ...p, slot, yawCenter: yaw, pitchCenter: pitch,
      yawSpan: size / Math.cos(pitch * Math.PI / 180), pitchSpan: size * TILE_H / TILE_W };
  });
}

export function keyboardRows(shift) {
  const rows = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '.,?!-@/'];
  return [...rows.map(row => [...(shift ? row.toUpperCase() : row)]), ['Shift', 'Space', 'Delete', 'Cancel', 'Done']];
}

export function keyboardKey(rows, u, v) {
  const row = Math.floor((1 - v) * 7) - 1;
  const keys = rows[row];
  return keys?.[Math.floor(u * keys.length)];
}
