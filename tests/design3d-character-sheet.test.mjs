import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_PROFILE_DEFAULTS, freshState, validateCharacterProfile, validateState } from '../assets/js/design3d/workshops.mjs';
import { decodeShareCode, deleteOcFromRoster, encodeShareCode, listSavedOcs, loadOcFromRoster, saveOcToRoster } from '../assets/js/design3d/character-sheet.mjs';

function memStorage() {
  const data = new Map();
  return {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k)
  };
}

test('character profile migrates cleanly on legacy saves and sanitizes text limits', () => {
  const legacy = freshState('character');
  legacy.version = 1;
  delete legacy.profile;
  assert.deepEqual(validateState(legacy).profile, CHARACTER_PROFILE_DEFAULTS);

  const p = validateCharacterProfile({ name: 'A'.repeat(100), title: 'Sky\nScout', bio: 'B'.repeat(500) });
  assert.equal(p.name.length, 60);
  assert.equal(p.title, 'Sky Scout');
  assert.equal(p.bio.length, 400);
});

test('share codes round-trip full OC state and reject invalid codes', () => {
  const s = freshState('character');
  s.params.artStyle = 4;
  s.params.height = 6.1;
  s.color = '#a67255';
  s.secondary = '#2b5f75';
  s.palette.iris = '#44ddbb';
  s.gear.back = 'wings';
  s.gear.prop = 'staff';
  s.materials.eyeStyle = 'star';
  s.materials.outfitFabric = 'scales';
  s.studio.pose = 'heroic';
  s.studio.lighting = 'cyber';
  s.profile = { name: 'Lyra', title: 'Star Weaver', pronouns: 'she/her', tags: 'magic, sky', bio: 'Maps forgotten constellations.' };

  const code = encodeShareCode(s);
  assert.ok(code.startsWith('OC1:'));
  const back = decodeShareCode(code);
  assert.equal(back.params.artStyle, 4);
  assert.equal(back.params.height, 6.1);
  assert.equal(back.palette.iris, '#44ddbb');
  assert.equal(back.gear.back, 'wings');
  assert.equal(back.gear.prop, 'staff');
  assert.equal(back.materials.eyeStyle, 'star');
  assert.equal(back.materials.outfitFabric, 'scales');
  assert.equal(back.studio.pose, 'heroic');
  assert.equal(back.profile.name, 'Lyra');
  assert.equal(back.profile.bio, 'Maps forgotten constellations.');

  assert.throws(() => decodeShareCode('NOPE:123'), /OC1:/);
  assert.throws(() => decodeShareCode('OC1:%%%notbase64%%%'), /read share code/);
});

test('local OC roster supports save, update-by-name, load and delete', () => {
  const store = memStorage();
  const s1 = freshState('character');
  s1.profile.name = 'Kaelen';
  s1.profile.title = 'Scout';
  s1.gear.headwear = 'goggles';

  const r1 = saveOcToRoster(s1, store);
  assert.equal(r1.roster.length, 1);
  assert.equal(listSavedOcs(store).length, 1);

  const s2 = freshState('character');
  s2.profile.name = 'Mira';
  s2.gear.back = 'cape';
  saveOcToRoster(s2, store);
  assert.equal(listSavedOcs(store).length, 2);

  // Updating Kaelen by name overwrites in place instead of duplicating
  s1.gear.prop = 'sword';
  saveOcToRoster(s1, store);
  assert.equal(listSavedOcs(store).length, 2);

  const loaded = loadOcFromRoster(r1.entry.id, store);
  assert.equal(loaded.profile.name, 'Kaelen');
  assert.equal(loaded.gear.headwear, 'goggles');
  assert.equal(loaded.gear.prop, 'sword');

  const afterDel = deleteOcFromRoster(r1.entry.id, store);
  assert.equal(afterDel.length, 1);
  assert.equal(afterDel[0].name, 'Mira');
});
