/* Fake Book settings: every default, what each setting belongs to, presets, and undo / restore points.
   Pure (no DOM, no storage). index.mjs reads and writes `opts`; recovery-panel.mjs draws the Start tab and undo.

   Three kinds of setting, and the rule for each:
   - WORK is what a student made (chord edits, note edits, fingerings, shapes). No reset touches it except
     "Restore original arrangement", which takes back this tune's chord and note edits and says so.
   - TUNE settings (key, tempo, loop…) mean something only on the tune they were set on.
   - Everything else is a control. */
import { HARMONY_FLAGS } from './reharm.mjs';
import { LEVELS, TAKES } from './reharm-plan.mjs';
import { VOICING } from './voicing.mjs';
import { MELODY, RHYTHM } from './melody.mjs';
import { STYLES } from './band.mjs';
import { SHAPES } from './ensemble-lineup.mjs';
import { INSTR, PLAYERS, MAJOR_KEYS, MINOR_KEYS } from './pitches.mjs';

export const DEFAULTS = {
  pitchEdits:{}, diagramEdits:{}, readingProfiles:{}, chordScale:1, lyricScale:1, pianoStudy:'both', bassStudy:'score',
  drumStudy:'all', sticking:false, solfege:false, breathHints:false, noteRange:'full', fitNotes:true, articulation:'off',
  tune: 'twinkle', highContrast: false, key: null, instr: 'concert', octave: 0, names: false, nameStyle: 'notes', zoom: 1.2,
  melody: 'original', rhythm: 'written', voicing: 'smooth',
  theorySevenths: false, theoryNinths: false, theoryApproach: false, theoryTritone: false, theoryInterval: 'off',
  theorySecondary: false, theoryBorrow: false, theoryColor: false, theoryFlatNine: false, theoryWalk: false, theoryPassing: false, theorySlide: false,
  reharm: 'off', reharmTake: 0,
  style: null, feel: null, tempo: null, mode: 'all', click: 'all', loop: true,
  singerMorph:50, singerConsonants:65, singerBank:'auto', singerStrength:50, singerSupport:65, singerSample:35, singerNatural:75, singerDeEss:70, singerStyle:'neutral', singerStyleAmount:75,
  singerGroup:'solo', singerPartner:'tenor', singerDirection:'below',
  singerFocus:'-1', singerBacking:'u', singerBlend:60,
  singerIdentity:'original', singerIdentityAmount:75,
  singerRegister:'auto', singerTract:'three', singerF4:50, singerF5:50,
  singerSource:'legacy', singerClosure:50, singerVoice:'classic', singerOctave:'0', singerFormant:50, singerBreath:0,
  singerBreathing:35, singerDynamics:55, singerLegato:65, singerCoarticulation:65,
  singerJitter:30, singerShimmer:35,
  singerNasality:60, singerStops:65,
  singerSpeed:5.4, singerGlide:0, singerDiction:50, singerArticulation:50, singerHumanize:0,
  singer: false, singerLevel: 70, singerTone: 50, singerVibrato: 35, singerRoom: 25,
  venue: "club", roomMix: 30, stageWidth: 55, vocalClarity: 55,
  adaptiveBand: true, humanize: 55, compTone:'piano', sitOut: [], bandShape: 'steady', bassTone: 'auto', kitTone: 'auto', lead: 'reed', from: 1, to: 0,
  vol: { melody: 80, piano: 55, bass: 75, drums: 65, click: 60 },
  sheetView: 'lead', showTrebleChords: false, chordSymbols:true, lastBeats:'quarter', beatCounts: 'off', chordLabels: 'letters',
  vStyle:'melody', vPos:'auto', vOpen:'auto', vBoard:true, vColors:true, vFingers:true, vSize:1, vPaper:'student',
  showBass: true, bassFor: 'concert', showFingers: false, showTab: null, tabPos: 'auto', tabLock: false, tabSpan: 0, tabAvoid: false, tabBoard: false, tabColors: false, tabNames: false, tabSize: 1, tabSpace: 1, tabPaper: "student", tabPosKey: null, tabPlan: {}, tabStyle: null, tabPick: false, tabPins: {}, tabPinScope: 'bar', tabOctave: 0, bassLine: 'score', showPos: false, measureShapes: false, saxFingers: false, showAnalysis: false, showLyrics: true, posInst: 'guitar',
  engineInst: 'piano',
  engineMode: 'voicings',
  guitarForm: 'open', guitarVoice: 'manual', guitarMelodyTop: false, guitarArea: 'auto', gripFingers: true, tabSound: false, chordShapes: {}, chordEdits: {}, pianoShapes: {}, saxShapes: {},
  triadInv: 0,
  triadSet: '123',
  lowBass: true,
  shapeSize: 100,
  scaleType: 'ionian',
  showShapes: true,
  follow: true,
  barClick: 'shapes',
  player: '', speedUp: false, recent: [], libView: 'cards',
  preset: 'standard'
};

export const WORK = ['pitchEdits', 'diagramEdits', 'chordEdits', 'chordShapes', 'pianoShapes', 'saxShapes', 'tabPlan', 'tabPins'];
export const TUNE = ['key', 'tempo', 'style', 'feel', 'mode', 'sheetView', 'from', 'to'];
const HARMONY = [...HARMONY_FLAGS, 'theoryInterval', 'reharm', 'reharmTake'];
// Never part of undo or a reset: which tune is open, and what the page keeps for itself.
const APART = ['tune', 'recent', 'libView', 'readingProfiles'];
// A reset leaves these alone: the instrument someone plays, and contrast they may need in order to read.
const PERSONAL = ['player', 'highContrast'];
export const CONTROLS = Object.keys(DEFAULTS).filter(k => ![...WORK, ...TUNE, ...APART].includes(k));

const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const blank = v => v === undefined || (typeof v === 'object' && v !== null && !Object.keys(v).length);   // looking up a tune's picks leaves {} behind
const isMap = value => !!value && typeof value === 'object' && !Array.isArray(value);
const pick = (source, keys) => Object.fromEntries(keys.map(k => [k, copy(source[k])]));

/* ================================================================ what each setting is called */
const NAMES = {
  key: 'Key', tempo: 'Tempo', style: 'Band style', feel: 'Feel', mode: 'What plays', sheetView: 'Sheet view', from: 'Loop', to: 'Loop', loop: 'Loop',
  pitchEdits: 'Note edit', diagramEdits: 'Diagram edit', chordEdits: 'Chord edit', chordShapes: 'Guitar shape', pianoShapes: 'Piano shape',
  saxShapes: 'Fingering choice', tabPlan: 'Tab arrangement', tabPins: 'Tab fingering',
  octave: 'Octave', instr: 'Instrument part', player: 'I play', preset: 'Preset', melody: 'Melody', rhythm: 'Rhythm', voicing: 'Voicing',
  theorySevenths: 'Seventh chords', theoryNinths: 'Dominant ninths', theoryColor: 'Rich extensions', theoryFlatNine: 'Flat-nine dominants',
  theoryApproach: 'ii–V approaches', theorySecondary: 'Secondary dominants', theoryTritone: 'Tritone substitutions',
  theoryBorrow: 'Borrowed minor iv', theoryWalk: 'Walk-up', theoryPassing: 'Passing diminished', theorySlide: 'Half-step slides',
  theoryInterval: 'Melody harmony', reharm: 'Reharmonize', reharmTake: 'Reharmonize: another version',
  names: 'Note names', nameStyle: 'Name style', solfege: 'Movable Do', beatCounts: 'Beat numbers', lastBeats: 'Beat numbers', chordLabels: 'Chord labels',
  chordSymbols: 'Chord symbols', chordScale: 'Chord symbol size', lyricScale: 'Lyric size', zoom: 'Music size', highContrast: 'High contrast',
  showLyrics: 'Lyrics', showTrebleChords: 'Treble chords', showBass: 'Bass clef', bassFor: 'Bass for my instrument', showAnalysis: 'Scales and note degrees',
  showFingers: 'Finger numbers', showTab: 'Guitar tab', showPos: 'Finger positions', measureShapes: 'Chord diagrams', saxFingers: 'Fingerings', noteRange: 'Notes I know', fitNotes: 'Move notes that don’t fit', articulation: 'Articulation',
  posInst: 'Diagrams for', engineInst: 'Diagrams for', engineMode: 'Theory tool', shapeSize: 'Diagram size', showShapes: 'Live shapes',
  follow: 'Follow the music', barClick: 'Bar click', breathHints: 'Breath marks', click: 'Metronome', speedUp: 'Speed trainer',
  pianoStudy: 'Piano practice', bassStudy: 'Bass practice', drumStudy: 'Drum practice', sticking: 'Sticking',
  guitarForm: 'Guitar form', guitarVoice: 'Guitar shape changes', guitarMelodyTop: 'Chord melody grips', guitarArea: 'Where on the neck', gripFingers: 'Finger numbers on guitar shapes', tabSound: 'Play uses the tab', lowBass: 'Bass note on low strings',
  triadInv: 'Triad inversion', triadSet: 'Triad strings', scaleType: 'Scale',
  venue: 'Room', roomMix: 'Room', stageWidth: 'Room', vocalClarity: 'Room', adaptiveBand: 'Band listens to the melody', humanize: 'Human feel',
  compTone: 'Chord player', sitOut: 'Who is in the band', bandShape: 'How the band grows', bassTone: 'Bass sound', kitTone: 'Drum sound', lead: 'Melody sound', bassLine: 'Bass line', vol: 'Volume',
};
export function settingName(key) {
  return NAMES[key] || (/^singer/.test(key) ? 'Singer' : /^tab/.test(key) ? 'Tab options' : /^v[A-Z]/.test(key) ? 'Violin options' : key);
}
const VALUES = {
  chordLabels: { letters: 'Letter names', roman: 'Roman numerals', nashville: 'Nashville numbers', 'letters+roman': 'Letters + Roman numerals', 'letters+nashville': 'Letters + Nashville numbers' },
  theoryInterval: { thirds: 'Melody in 3rds', sixths: 'Melody in 6ths' },
  reharm: { off: 'Reharmonize off', gentle: 'Reharmonize: gentle', colorful: 'Reharmonize: colorful', bold: 'Reharmonize: bold' },
  bandShape: { build: 'Band builds up', steady: 'Band stays steady' },
  compTone: { piano: 'Chords on piano', guitar: 'Chords on guitar', both: 'Chords on piano and guitar' },
  sheetView: { lead: 'Lead sheet view', drums: 'Drum view', arrangement: 'Full score view' },
};
const LABELLED = { voicing: VOICING, melody: MELODY, rhythm: RHYTHM, style: STYLES, instr: INSTR };
const spelled = key => String(key).replace(/b/g, '♭').replace(/#/g, '♯');
// One change in plain words: "Tritone substitutions", "Lyrics off", "Key E♭", "Voicing: Shell".
function describe(key, value) {
  const name = settingName(key);
  if (VALUES[key] && VALUES[key][value]) return VALUES[key][value];
  if (LABELLED[key] && LABELLED[key][value]) return name + ': ' + LABELLED[key][value].label;
  if (key === 'key') return 'Key ' + spelled(value);
  if (key === 'tempo') return 'Tempo ' + value;
  if (/^singer./.test(key) || /^(tab|v)[A-Z]/.test(key)) return name;
  return typeof value === 'boolean' && !value ? name + ' off' : name;
}

/* ================================================================ loading */
const ALLOWED = {
  melody: Object.keys(MELODY), rhythm: Object.keys(RHYTHM), voicing: Object.keys(VOICING), instr: Object.keys(INSTR),
  player: ['', ...Object.keys(PLAYERS)], style: [null, ...Object.keys(STYLES)], key: [null, ...MAJOR_KEYS, ...MINOR_KEYS],
  sheetView: ['lead', 'drums', 'arrangement'], theoryInterval: ['off', 'thirds', 'sixths'],
  reharm: Object.keys(LEVELS), reharmTake: [...Array(TAKES).keys()],
  bandShape: Object.keys(SHAPES), compTone: ['piano', 'guitar', 'both'],
  mode: ['score', 'changes', 'all', 'band', 'trade', 'melody', 'click'],
};
/* Saved settings that this version can't use (an old name, a damaged file) fall back to their default one at a
   time, so one bad value can't stop the page from opening. Unknown keys are dropped. */
export function cleanSettings(saved, keys = Object.keys(DEFAULTS)) {
  const clean = {};
  if (!isMap(saved)) return clean;
  for (const key of keys) {
    const value = saved[key], base = DEFAULTS[key];
    if (value === undefined || base === undefined) continue;
    if (ALLOWED[key] && !ALLOWED[key].includes(value)) continue;
    if (typeof base === 'number' && (typeof value === 'boolean' || value === null || !Number.isFinite(Number(value)))) continue;
    if (isMap(base) && !isMap(value)) continue;
    if (Array.isArray(base) && !Array.isArray(value)) continue;
    if (key === 'tempo' && value !== null && !(value >= 20 && value <= 400)) continue;
    clean[key] = key === 'vol' ? { ...base, ...copy(value) } : copy(value);
  }
  return clean;
}

/* ================================================================ resets */
// Which tune a piece of work belongs to. Note and diagram edits carry the tune id inside a JSON key.
export function workTune(key, sub) {
  if (key !== 'pitchEdits' && key !== 'diagramEdits') return sub;
  try { return JSON.parse(sub)[0]; } catch { return null; }
}
export function workFor(source, tune, keys = WORK) {
  const found = {};
  for (const key of keys) for (const sub of Object.keys(source[key] || {})) {
    const value = source[key][sub];
    if (workTune(key, sub) === tune && !blank(value)) (found[key] ||= {})[sub] = copy(value);
  }
  return found;
}
export const countWork = work => Object.entries(work).reduce((n, [key, map]) =>
  n + Object.values(map).reduce((m, v) => m + (key === 'pitchEdits' || key === 'diagramEdits' ? 1 : Object.keys(v).length), 0), 0);

// The tune as the library gives it. Mirrors what opening a tune sets.
export function tuneDefaults(raw, bars, edited) {
  return {
    key: raw.key, tempo: raw.tempo, style: raw.band, feel: raw.feel, from: 1, to: bars,
    mode: raw.score ? (edited ? 'changes' : 'score') : 'all',
    sheetView: raw.score && raw.score.musicxml && !edited ? 'arrangement' : 'lead',
  };
}
// The starting point for this player on this tune: what "Reset settings" gives and "changes" are counted from.
export function startingPoint(opts, raw, bars) {
  const edited = !!(opts.chordEdits && opts.chordEdits[raw.id]);
  const base = { ...pick(DEFAULTS, CONTROLS), ...tuneDefaults(raw, bars, edited), ...pick(opts, PERSONAL) };
  const player = PLAYERS[opts.player];
  if (player) {
    base.instr = player.instr;
    base.posInst = player.chords;
    base.showTab = player.tab ? true : opts.player === 'violin' ? false : null;
  }
  base.engineInst = base.posInst;
  if (raw.staves && raw.staves.tab) base.guitarVoice = 'tab';
  else if (raw.guitarPro) base.guitarVoice = 'smooth';
  return base;
}
export function clearTheory() {
  return pick(DEFAULTS, HARMONY);
}
// Settings that make this tune sound and read as printed, plus the work maps without this tune's chord and note edits.
export function originalArrangement(opts, raw, bars) {
  const next = { ...clearTheory(), ...tuneDefaults(raw, bars, false), octave: 0, melody: 'original', rhythm: 'written' };
  delete next.from; delete next.to;                       // the loop is practice, not arrangement
  if (!raw.score) { delete next.mode; delete next.sheetView; }
  for (const key of ['chordEdits', 'pitchEdits'])
    next[key] = Object.fromEntries(Object.entries(opts[key] || {}).filter(([sub]) => workTune(key, sub) !== raw.id));
  return next;
}

/* What differs from the starting point, one row per name: [{ label, keys }].
   Only settings a person can see: the chip's keys all go back together. */
const UNSEEN = ['preset', 'reharmTake', 'engineInst', 'engineMode', 'scaleType', 'triadInv', 'triadSet', 'tabPosKey', 'tabPinScope', 'tabPick', 'lastBeats', 'barClick',
  ...PERSONAL];
export function changesFrom(opts, base) {
  const rows = new Map();
  for (const key of Object.keys(base)) {
    if (UNSEEN.includes(key) || same(opts[key] ?? null, base[key] ?? null)) continue;
    const name = settingName(key), row = rows.get(name);
    if (row) row.keys.push(key); else rows.set(name, { name, label: describe(key, opts[key]), keys: [key] });
  }
  return [...rows.values()];
}

/* One value in words, for "Key: F → E♭". null means the page should use the control's own words for it.
   other: the value beside it, so a volume change names only the players that moved. */
const PERCENT = ['zoom', 'chordScale', 'lyricScale', 'tabSize', 'tabSpace', 'vSize'];
const PLAYER_WORDS = { chords: 'chords', bass: 'bass', drums: 'drums' };
export function valueName(key, value, other) {
  if (value === null || value === undefined || value === 'auto') return 'Automatic';
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (LABELLED[key] && LABELLED[key][value]) return LABELLED[key][value].label;
  if (key === 'key') return spelled(value);
  if (key === 'tempo') return value + ' beats a minute';
  if (PERCENT.includes(key)) return Math.round(value * 100) + '%';
  if (key === 'sitOut') return value.length ? 'No ' + value.map(p => PLAYER_WORDS[p] || p).join(', no ') : 'Everyone';
  if (key === 'vol') return Object.keys(value).filter(part => !other || value[part] !== other[part])
    .map(part => ({ piano: 'chords' }[part] || part) + ' ' + value[part]).join(', ');
  return null;
}

/* How this tune differs from its original: { rows, work, changed }. "Restore original arrangement" puts all of it back.
   A new tempo, who plays, the view and the octave are part of ordinary practice, so on their own they don't count as changed. */
const EVERYDAY = ['tempo', 'mode', 'sheetView', 'octave'];
export function fromOriginal(opts, raw, bars) {
  const { chordEdits, pitchEdits, ...first } = originalArrangement(opts, raw, bars);
  const rows = changesFrom(opts, first), work = workFor(opts, raw.id, ['chordEdits', 'pitchEdits']);
  return { rows, work, changed: countWork(work) > 0 || rows.some(row => row.keys.some(k => !EVERYDAY.includes(k))) };
}
// Settings that belong to the tune's arrangement; the rest change how the page looks and sounds.
export const isMusic = key => [...HARMONY, ...TUNE, 'octave', 'melody', 'rhythm'].includes(key) && key !== 'from' && key !== 'to' && key !== 'sheetView';

/* ================================================================ presets */
const PRESET_KEYS = [...HARMONY, 'melody', 'rhythm', 'voicing', 'names', 'nameStyle', 'beatCounts', 'chordLabels', 'chordScale'];
export const PRESETS = {
  beginner: { label: 'Beginner', about: 'The tune’s own chords in root position, with note names, beat numbers and bigger chord symbols.',
    set: { voicing: 'root', names: true, beatCounts: 'quarter', chordScale: 1.25 } },
  standard: { label: 'Standard', about: 'The original melody and chords on a clean lead sheet.', set: {} },
  jazz: { label: 'Jazz', about: 'Sevenths, ninths and richer chord colors, moving smoothly from chord to chord.',
    set: { theorySevenths: true, theoryNinths: true, theoryColor: true } },
  advanced: { label: 'Advanced jazz', about: 'Jazz, plus substitutions, secondary dominants and passing chords in open drop-2 voicings.',
    set: { theorySevenths: true, theoryNinths: true, theoryColor: true, theoryFlatNine: true, theoryApproach: true, theorySecondary: true,
      theoryTritone: true, theoryPassing: true, voicing: 'open' } },
};
export const SETUP_KEYS = CONTROLS.filter(k => k !== 'preset' && k !== 'highContrast');
// setups: the student's own, [{ id, name, settings }]. Their preset id is 'my:' + id.
export function presetSettings(id, setups = []) {
  if (Object.hasOwn(PRESETS, id)) return { ...pick(DEFAULTS, PRESET_KEYS), ...PRESETS[id].set };
  const mine = setups.find(s => 'my:' + s.id === id);
  return mine ? cleanSettings(mine.settings, SETUP_KEYS) : null;
}
// Which preset is on, and whether anything it set has been changed since.
export function presetState(opts, setups = []) {
  const settings = presetSettings(opts.preset, setups);
  if (!settings) return { id: null, label: 'Your own mix', modified: false };
  const label = PRESETS[opts.preset]?.label || setups.find(s => 'my:' + s.id === opts.preset).name;
  return { id: opts.preset, label, modified: Object.keys(settings).some(k => !same(opts[k] ?? null, settings[k] ?? null)) };
}
export function cleanSetups(list) {
  return (Array.isArray(list) ? list : []).filter(s => s && typeof s.id === 'string' && typeof s.name === 'string' && isMap(s.settings))
    .map(s => ({ id: s.id, name: s.name.slice(0, 40), settings: cleanSettings(s.settings, SETUP_KEYS) }));
}

/* ================================================================ restore points (kept between visits) */
export const MAX_POINTS = 8;
export function makePoint(opts, { label, tune, now }) {
  return { id: String(now), at: now, label, tune: tune.id, title: tune.title,
    settings: pick(opts, [...CONTROLS, ...TUNE]), work: workFor(opts, tune.id) };
}
// Newest first. A point that would repeat the newest one is skipped; an older repeat gives up its place.
export function addPoint(points, point) {
  const last = points[0], body = p => [p.tune, p.settings, p.work];
  return last && same(body(last), body(point)) ? points : [point, ...points.filter(p => !same(body(p), body(point)))].slice(0, MAX_POINTS);
}
export function cleanPoints(list) {
  return (Array.isArray(list) ? list : []).filter(p => p && Number.isFinite(p.at) && typeof p.label === 'string' && typeof p.tune === 'string' && isMap(p.settings))
    .map(p => ({ id: String(p.id), at: p.at, label: p.label, tune: p.tune, title: String(p.title || ''),
      settings: cleanSettings(p.settings, [...CONTROLS, ...TUNE]),
      work: Object.fromEntries(WORK.filter(k => isMap(p.work?.[k])).map(k => [k, copy(p.work[k])])) })).slice(0, MAX_POINTS);
}
/* Going back to a point. Key, tempo and the like only return on the tune they came from, and work is only ever
   added back where it is missing: an older point can't delete or overwrite anything made since. */
export function restorePoint(opts, point, tune) {
  const next = pick(point.settings, Object.keys(point.settings).filter(k => point.tune === tune || !TUNE.includes(k)));
  for (const [key, map] of Object.entries(point.work)) {
    const now = opts[key] || {}, missing = Object.keys(map).filter(sub => !workFor({ [key]: now }, workTune(key, sub), [key])[key]?.[sub]);
    if (missing.length) next[key] = { ...copy(now), ...pick(map, missing) };
  }
  return next;
}

/* ================================================================ undo and redo
   Settings are written from about eighty places, so nothing reports a change. Instead `commit` compares the
   settings with how they were last time and records what moved: any control, present or future, is undoable. */
function difference(before, after) {
  const list = [];
  for (const key of Object.keys(DEFAULTS)) {
    if (APART.includes(key) || same(before[key], after[key])) continue;
    if (!isMap(DEFAULTS[key])) { list.push({ key, before: before[key], after: after[key] }); continue; }
    const a = before[key] || {}, b = after[key] || {};
    for (const sub of new Set([...Object.keys(a), ...Object.keys(b)]))
      if (!same(a[sub], b[sub]) && !(blank(a[sub]) && blank(b[sub]))) list.push({ key, sub, before: a[sub], after: b[sub] });
  }
  return list;
}
const reaches = (change, entry, tune) => entry.tune === tune || !(TUNE.includes(change.key) || WORK.includes(change.key));
function nameOf(changes) {
  const seen = changes.filter(c => !UNSEEN.includes(c.key) || PERSONAL.includes(c.key)), names = [...new Set((seen.length ? seen : changes).map(c => settingName(c.key)))];
  return names.length > 2 ? names[0] + ' and ' + (names.length - 1) + ' more' : names.join(' and ');
}
export function createHistory(read, { limit = 100, clock = Date.now, together = 900 } = {}) {
  let base = null, past = [], future = [], last = 0;
  const now = () => pick(read(), Object.keys(DEFAULTS));
  function rebase() { base = now(); }
  // Record whatever changed since last time. A dragged slider is one step, not fifty.
  function commit(label) {
    const next = now(), at = clock();
    if (!base || base.tune !== next.tune) { base = next; return null; }
    const changes = difference(base, next);
    base = next;
    if (!changes.length) return null;
    const top = past.at(-1), one = changes.length === 1 && typeof changes[0].after === 'number' ? changes[0] : null;
    if (one && !label && !future.length && at - last < together && top && top.tune === next.tune && top.changes.length === 1 &&
        top.changes[0].key === one.key && top.changes[0].sub === one.sub) {
      top.changes[0].after = one.after;
      last = at;
      if (same(top.changes[0].before, one.after)) past.pop();
      return top;
    }
    const entry = { label: label || nameOf(changes), tune: next.tune, changes };
    past.push(entry);
    if (past.length > limit) past.shift();
    future = [];
    last = at;
    return entry;
  }
  const find = (list, tune) => list.findLastIndex(e => e.changes.some(c => reaches(c, e, tune)));
  // Moves the newest step that means something on this tune across, and returns the settings to put in place.
  function move(from, to, side) {
    const current = read(), i = find(from, current.tune);
    if (i < 0) return null;
    const [entry] = from.splice(i, 1), changes = entry.changes.filter(c => reaches(c, entry, current.tune)), next = {};
    for (const c of changes) {
      if (c.sub === undefined) { next[c.key] = copy(c[side]); continue; }
      next[c.key] ||= copy(current[c.key] || {});
      if (c[side] === undefined) delete next[c.key][c.sub]; else next[c.key][c.sub] = copy(c[side]);
    }
    to.push({ ...entry, changes });
    last = 0;
    return { label: entry.label, settings: next };
  }
  const label = list => list[find(list, read().tune)]?.label || '';
  return {
    rebase, commit,
    absorb(key) { if (base) base[key] = copy(read()[key]); },   // the page changed this itself (the speed trainer)
    undo: () => move(past, future, 'before'), redo: () => move(future, past, 'after'),
    undoLabel: () => label(past), redoLabel: () => label(future),
  };
}
