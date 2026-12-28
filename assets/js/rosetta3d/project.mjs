// Four little-endian bytes give the UTF-8 manifest size. The packed GLB follows
// directly so large characters need no base64 conversion.
import { validateScene } from './scene.mjs';

const format = 'classroomos-game3d';
const maxHeader = 4 * 1024 * 1024;
const maxModel = 60 * 1024 * 1024;
function checkModel(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12 || bytes.length > maxModel ||
      String.fromCharCode(...bytes.subarray(0, 4)) !== 'glTF' ||
      new DataView(bytes.buffer, bytes.byteOffset).getUint32(8, true) !== bytes.length)
    throw new Error('The character file is missing or damaged.');
}

// A portable world uses numbered links, never the creator's local storage keys.
export function collectWorld(id, scene, resolve) {
  const ids = new Map([[id, 'level-0']]), scenes = [scene];
  for (const current of scenes) {
    for (const goal of current.zones) {
      const target = goal.destination;
      if (!target || ids.has(target)) continue;
      const next = resolve(target);
      if (!next) throw new Error('Choose a new destination for “' + goal.label + '” in ' + current.name + '.');
      if (scenes.length >= 30) throw new Error('A project can contain up to 30 linked levels.');
      ids.set(target, 'level-' + scenes.length);
      scenes.push(next);
    }
  }
  return scenes.map(current => relink(current, ids));
}

function relink(scene, ids) {
  return { ...scene, zones: scene.zones.map(goal => {
    if (!goal.destination) return goal;
    if (!ids.has(goal.destination)) throw new Error('A level link is missing from this project.');
    return { ...goal, destination: ids.get(goal.destination) };
  }) };
}

export function restoreWorld(scenes, makeId) {
  const ids = new Map(scenes.map((_, i) => ['level-' + i, makeId(i)]));
  return new Map(scenes.map((scene, i) => [ids.get('level-' + i), relink(scene, ids)]));
}

export function packProject(scene, character, settings, linked = []) {
  const { bytes, filename, slots, height, turn = 0 } = character;
  checkModel(bytes);
  const levels = [scene, ...linked].map(validateScene);
  const multi = levels.length > 1 || scene.zones.some(z => z.destination);
  const header = new TextEncoder().encode(JSON.stringify({
    format, ...(multi ? { version: 2, levels } : { version: 1, scene: levels[0] }), character: { filename, slots, height, turn }, settings
  }));
  if (header.length > maxHeader) throw new Error('The linked levels exceed the 4 MB project data limit.');
  const prefix = new DataView(new ArrayBuffer(4));
  prefix.setUint32(0, header.length, true);
  return new Blob([prefix, header, bytes], { type: 'application/octet-stream' });
}

export async function unpackProject(file) {
  if (file.size < 16 || file.size > 4 + maxHeader + maxModel) throw new Error('Invalid project size.');
  const length = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0, true);
  if (!length || length > maxHeader || length + 16 > file.size) throw new Error('Incomplete project.');
  const data = JSON.parse(await file.slice(4, 4 + length).text());
  if (data?.format !== format || ![1, 2].includes(data.version)) throw new Error('Unknown project format or version.');
  const { character: c, settings } = data;
  if (!c || typeof c.filename !== 'string' || !Number.isFinite(c.height) ||
      ![0, 90, 180, 270].includes(c.turn) || !settings || typeof settings !== 'object')
    throw new Error('Invalid project settings.');
  const raw = data.version === 2 ? data.levels : [data.scene];
  if (!Array.isArray(raw) || !raw.length || raw.length > 30) throw new Error('Invalid project level count.');
  const levels = raw.map(validateScene);
  const verified = collectWorld('level-0', levels[0], key => /^level-(0|[1-9][0-9]*)$/.test(key) && levels[Number(key.slice(6))]);
  if (verified.length !== levels.length) throw new Error('Project contains unreachable levels.');
  const scene = verified[0];
  const bytes = new Uint8Array(await file.slice(4 + length).arrayBuffer());
  checkModel(bytes);
  return { scene, levels: verified, character: { bytes, filename: c.filename.slice(0, 255), height: c.height, turn: c.turn, slots: c.slots }, settings };
}
