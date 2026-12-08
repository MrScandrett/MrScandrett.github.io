/* DMX patch maths: the model behind the DMX Lighting & Addressing lab, with no DOM.
 *
 *   DmxPatch.footprint('mover', 'extended')        → 16
 *   DmxPatch.analyze(patch)                        → { issues, fixtures, usage, ok }
 *   DmxPatch.autoPatch(patch, { align: 10 })        → a copy with every fixture addressed
 *   DmxPatch.toDip(37)                             → [true, false, true, false, false, true, false, false, false]
 *   DmxPatch.frameTiming(512)                      → { us: 22760, hz: 43.9… }
 *
 * A patch is a list of fixtures: { label, type, mode, universe, address }.
 * A fixture listens to `address` and the next footprint − 1 slots of its universe.
 * Addresses run 1–512; a fixture may not run off the end of a universe and is never split
 * across two. Two fixtures of the same type and mode at the same address is a deliberate
 * "double" (they move together) and is reported as a note, not an error; any other overlap
 * means one fixture is being driven by another's channels.
 *
 * Tests: node --test tests/dmx-patch.test.mjs
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DmxPatch = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const UNIVERSE_SIZE = 512;
  /* 9 address switches weigh 1, 2, 4 … 256, so they reach 1–511. */
  const DIP_SWITCHES = 9;

  const PROFILES = {
    dimmer: {
      name: 'Conventional light on a dimmer',
      short: 'Dimmer',
      color: '#f0b448',
      modes: { '1ch': { name: '1 channel', channels: ['Intensity'] } },
    },
    par: {
      name: 'LED PAR wash',
      short: 'LED PAR',
      color: '#59c8d8',
      modes: {
        '3ch': { name: '3 ch · RGB', channels: ['Red', 'Green', 'Blue'] },
        '5ch': { name: '5 ch · Dim + RGBW', channels: ['Dimmer', 'Red', 'Green', 'Blue', 'White'] },
        '8ch': { name: '8 ch · Full', channels: ['Dimmer', 'Red', 'Green', 'Blue', 'White', 'Strobe', 'Colour macro', 'Auto program'] },
      },
    },
    ers: {
      name: 'LED ellipsoidal (profile spot)',
      short: 'LED ERS',
      color: '#c48cff',
      modes: {
        hsi: { name: '3 ch · HSI', channels: ['Intensity', 'Hue', 'Saturation'] },
        direct: { name: '6 ch · Direct', channels: ['Intensity', 'Red', 'Lime', 'Amber', 'Cyan', 'Blue'] },
      },
    },
    cyc: {
      name: 'LED cyc / strip light',
      short: 'Cyc strip',
      color: '#7cc6ff',
      modes: {
        '4ch': { name: '4 ch · RGBA', channels: ['Red', 'Green', 'Blue', 'Amber'] },
        '12ch': {
          name: '12 ch · 3 cells',
          channels: ['Cell 1 Red', 'Cell 1 Green', 'Cell 1 Blue', 'Cell 1 Amber',
            'Cell 2 Red', 'Cell 2 Green', 'Cell 2 Blue', 'Cell 2 Amber',
            'Cell 3 Red', 'Cell 3 Green', 'Cell 3 Blue', 'Cell 3 Amber'],
        },
      },
    },
    mover: {
      name: 'Moving-head spot',
      short: 'Mover',
      color: '#ff8aa8',
      modes: {
        basic: {
          name: '12 ch · Basic',
          channels: ['Pan', 'Tilt', 'Pan/tilt speed', 'Dimmer', 'Shutter / strobe', 'Colour wheel',
            'Gobo wheel', 'Gobo rotation', 'Prism', 'Focus', 'Zoom', 'Control'],
        },
        extended: {
          name: '16 ch · Extended',
          channels: ['Pan', 'Pan fine', 'Tilt', 'Tilt fine', 'Pan/tilt speed', 'Dimmer', 'Dimmer fine',
            'Shutter / strobe', 'Colour wheel', 'Gobo wheel', 'Gobo rotation', 'Prism', 'Focus', 'Zoom',
            'Frost', 'Control'],
        },
      },
    },
    hazer: {
      name: 'Hazer',
      short: 'Hazer',
      color: '#9fe0b4',
      modes: { '2ch': { name: '2 ch', channels: ['Haze output', 'Fan speed'] } },
    },
  };

  function profile(type) { return PROFILES[type] || null; }
  function modeOf(type, mode) {
    const p = profile(type);
    if (!p) return null;
    return p.modes[mode] || null;
  }
  function firstMode(type) {
    const p = profile(type);
    return p ? Object.keys(p.modes)[0] : null;
  }
  function channels(type, mode) {
    const m = modeOf(type, mode);
    return m ? m.channels.slice() : [];
  }
  function footprint(type, mode) {
    const m = modeOf(type, mode);
    return m ? m.channels.length : 0;
  }

  function isAddress(a) { return Number.isInteger(a) && a >= 1 && a <= UNIVERSE_SIZE; }
  function universeOf(fix) { return Number.isInteger(fix.universe) && fix.universe >= 1 ? fix.universe : 1; }

  /* The slots a fixture occupies, or null when it has no address yet. */
  function span(fix) {
    if (!fix || !Number.isInteger(fix.address)) return null;
    const size = footprint(fix.type, fix.mode);
    return { universe: universeOf(fix), start: fix.address, end: fix.address + size - 1, size };
  }

  function label(fix, i) { return (fix && fix.label) || ('Fixture ' + (i + 1)); }

  /* Everything a stage manager or programmer would want to know before focus call. */
  function analyze(patch) {
    const list = Array.isArray(patch) ? patch : [];
    const issues = [];
    const fixtures = list.map(function () { return { status: 'ok', notes: [] }; });
    const usage = {};
    function mark(i, status, note) {
      const f = fixtures[i];
      const rank = { ok: 0, note: 1, warn: 2, error: 3 };
      if (rank[status] > rank[f.status]) f.status = status;
      if (note) f.notes.push(note);
    }

    list.forEach(function (fix, i) {
      if (!profile(fix.type) || !modeOf(fix.type, fix.mode)) {
        issues.push({ kind: 'profile', level: 'error', fixtures: [i], message: label(fix, i) + ' has no fixture profile or mode, so the console does not know its channels.' });
        mark(i, 'error', 'Unknown profile or mode');
        return;
      }
      if (fix.address === null || fix.address === undefined || fix.address === '') {
        issues.push({ kind: 'unpatched', level: 'warn', fixtures: [i], message: label(fix, i) + ' is not patched yet. It will stay dark until it has an address.' });
        mark(i, 'warn', 'Not patched');
        return;
      }
      if (!isAddress(fix.address)) {
        issues.push({ kind: 'range', level: 'error', fixtures: [i], message: label(fix, i) + ' is set to ' + fix.address + '. DMX addresses run from 1 to 512.' });
        mark(i, 'error', 'Address outside 1–512');
        return;
      }
      const s = span(fix);
      if (s.end > UNIVERSE_SIZE) {
        issues.push({
          kind: 'range', level: 'error', fixtures: [i], universe: s.universe, channels: [s.start, s.end],
          message: label(fix, i) + ' needs ' + s.size + ' channels from ' + s.start + ', which runs to ' + s.end +
            '. A universe stops at 512. Start it at ' + (UNIVERSE_SIZE - s.size + 1) + ' or lower, or move it to the next universe.',
        });
        mark(i, 'error', 'Runs past 512');
      }
      const u = s.universe;
      usage[u] = usage[u] || new Set();
      for (let a = s.start; a <= Math.min(s.end, UNIVERSE_SIZE); a++) usage[u].add(a);
    });

    for (let i = 0; i < list.length; i++) {
      const a = span(list[i]);
      if (!a || !isAddress(list[i].address) || !modeOf(list[i].type, list[i].mode)) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = span(list[j]);
        if (!b || !isAddress(list[j].address) || !modeOf(list[j].type, list[j].mode)) continue;
        if (a.universe !== b.universe) continue;
        const lo = Math.max(a.start, b.start);
        const hi = Math.min(a.end, b.end);
        if (lo > hi) continue;
        const same = list[i].type === list[j].type && list[i].mode === list[j].mode && a.start === b.start;
        if (same) {
          issues.push({
            kind: 'double', level: 'note', fixtures: [i, j], universe: a.universe, channels: [lo, hi],
            message: label(list[i], i) + ' and ' + label(list[j], j) + ' share address ' + a.start +
              '. Identical fixtures on one address always do the same thing. That is fine if you meant it (a pair of side lights), but you can never control them separately.',
          });
          mark(i, 'note', 'Doubled with ' + label(list[j], j));
          mark(j, 'note', 'Doubled with ' + label(list[i], i));
        } else {
          issues.push({
            kind: 'overlap', level: 'error', fixtures: [i, j], universe: a.universe, channels: [lo, hi],
            message: label(list[i], i) + ' (' + a.start + '–' + a.end + ') and ' + label(list[j], j) + ' (' + b.start + '–' + b.end +
              ') both listen to channel' + (lo === hi ? ' ' + lo : 's ' + lo + '–' + hi) + ' of universe ' + a.universe +
              '. Moving one will twitch the other.',
          });
          mark(i, 'error', 'Overlaps ' + label(list[j], j));
          mark(j, 'error', 'Overlaps ' + label(list[i], i));
        }
      }
    }

    const counts = {};
    Object.keys(usage).forEach(function (u) { counts[u] = usage[u].size; });
    return {
      issues: issues,
      fixtures: fixtures,
      usage: counts,
      ok: !issues.some(function (x) { return x.level === 'error' || x.level === 'warn'; }),
    };
  }

  /* What each of the 512 slots of one universe drives: null, or the list of fixtures on it. */
  function channelMap(patch, universe) {
    const map = new Array(UNIVERSE_SIZE).fill(null);
    (patch || []).forEach(function (fix, i) {
      const s = span(fix);
      if (!s || s.universe !== (universe || 1) || !isAddress(fix.address)) return;
      const names = channels(fix.type, fix.mode);
      for (let k = 0; k < names.length; k++) {
        const a = s.start + k;
        if (a > UNIVERSE_SIZE) break;
        if (!map[a - 1]) map[a - 1] = [];
        map[a - 1].push({ index: i, param: names[k], offset: k + 1 });
      }
    });
    return map;
  }

  /* The fixture and parameter answering a given channel ("What does 43 do?"). */
  function whoIs(patch, universe, address) {
    if (!isAddress(address)) return [];
    return channelMap(patch, universe)[address - 1] || [];
  }

  function alignUp(address, align) {
    if (!(align > 1)) return address;
    return Math.ceil((address - 1) / align) * align + 1;
  }

  /* First start address with `size` free slots in a row, at or after `from`. */
  function nextFree(patch, universe, size, from, align) {
    const map = channelMap(patch, universe);
    let a = alignUp(Math.max(1, from || 1), align);
    while (a + size - 1 <= UNIVERSE_SIZE) {
      let clear = true;
      for (let k = 0; k < size; k++) {
        if (map[a - 1 + k]) { clear = false; a = alignUp(a + k + 1, align); break; }
      }
      if (clear) return a;
    }
    return null;
  }

  /* Address every fixture in list order. Fixtures never straddle two universes: one that
   * would run past 512 starts the next universe instead. `align` starts each fixture on a
   * round number (10 → 1, 11, 21, 31 …), which makes a patch easy to read off a DIP switch. */
  function autoPatch(patch, opts) {
    const o = opts || {};
    const align = o.align > 1 ? Math.floor(o.align) : 1;
    let universe = o.universe || 1;
    let next = o.start || 1;
    return (patch || []).map(function (fix) {
      const copy = Object.assign({}, fix);
      const size = footprint(fix.type, fix.mode);
      if (!size) return copy;
      let at = alignUp(next, align);
      if (at + size - 1 > UNIVERSE_SIZE) { universe += 1; at = 1; }
      copy.universe = universe;
      copy.address = at;
      next = at + size;
      return copy;
    });
  }

  /* DIP switches: switch n (1-based) is worth 2^(n-1). */
  function toDip(address) {
    if (!Number.isInteger(address) || address < 1 || address >= Math.pow(2, DIP_SWITCHES)) return null;
    const bits = [];
    for (let n = 0; n < DIP_SWITCHES; n++) bits.push(((address >> n) & 1) === 1);
    return bits;
  }
  function fromDip(bits) {
    let a = 0;
    (bits || []).forEach(function (on, n) { if (on) a += Math.pow(2, n); });
    return a;
  }

  /* One DMX512 packet: a break, mark-after-break, then the start code and each slot as
   * 11 bits at 250 kbit/s (4 µs a bit = 44 µs a slot). Defaults are typical console values;
   * the standard's minimums are an 88 µs break and an 8 µs MAB. */
  function frameTiming(slots, opts) {
    const o = opts || {};
    const breakUs = o.breakUs === undefined ? 176 : o.breakUs;
    const mabUs = o.mabUs === undefined ? 12 : o.mabUs;
    const n = Math.max(1, Math.min(UNIVERSE_SIZE, Math.round(slots || UNIVERSE_SIZE)));
    const us = breakUs + mabUs + (n + 1) * 44;
    return { slots: n, us: us, hz: 1e6 / us };
  }

  /* The data line: RS-485 allows 32 unit loads per segment; the last device needs a 120 Ω
   * terminator; microphone cable (≈ 45–70 Ω) is not 110–120 Ω data cable. */
  function checkLine(line) {
    const l = line || {};
    const issues = [];
    const devices = Math.max(0, Math.floor(l.devices || 0));
    if (devices > 32) issues.push({ level: 'error', kind: 'loads', message: devices + ' devices on one line. A DMX line drives at most 32. Add a splitter and start a second run.' });
    if (!l.terminated) issues.push({ level: 'warn', kind: 'terminator', message: 'No terminator. The signal bounces back off the open end of the last cable, and the far fixtures flicker or twitch. Plug a 120 Ω terminator into the last DMX out.' });
    if (l.cable === 'mic') issues.push({ level: 'warn', kind: 'cable', message: 'Microphone cable has the wrong impedance for data. It may work on a short run, then fail on the long one. Use cable made for DMX (110–120 Ω).' });
    if (l.split === 'y') issues.push({ level: 'error', kind: 'split', message: 'A Y-cable splits the data into two branches that reflect into each other. Use an opto-splitter: each output is its own clean line.' });
    if ((l.lengthM || 0) > 300) issues.push({ level: 'warn', kind: 'length', message: 'Runs longer than about 300 m (1,000 ft) need a booster or splitter.' });
    return { ok: !issues.length, issues: issues };
  }

  /* The Pirates of Penzance Act I rig, as a school would really hang it. */
  const PIRATES_RIG = [
    { label: 'FOH area 1 warm (DSR)', type: 'dimmer', mode: '1ch', universe: 1, address: 1 },
    { label: 'FOH area 2 warm (DSC)', type: 'dimmer', mode: '1ch', universe: 1, address: 2 },
    { label: 'FOH area 3 warm (DSL)', type: 'dimmer', mode: '1ch', universe: 1, address: 3 },
    { label: 'FOH area 1 cool (DSR)', type: 'dimmer', mode: '1ch', universe: 1, address: 4 },
    { label: 'FOH area 2 cool (DSC)', type: 'dimmer', mode: '1ch', universe: 1, address: 5 },
    { label: 'FOH area 3 cool (DSL)', type: 'dimmer', mode: '1ch', universe: 1, address: 6 },
    { label: 'Ruth song special (DSC)', type: 'ers', mode: 'hsi', universe: 1, address: 11 },
    { label: 'Arch special (R.C.)', type: 'ers', mode: 'hsi', universe: 1, address: 14 },
    { label: 'Side wash SR', type: 'par', mode: '5ch', universe: 1, address: 21 },
    { label: 'Side wash SL', type: 'par', mode: '5ch', universe: 1, address: 26 },
    { label: 'Sea drop cyc 1', type: 'cyc', mode: '4ch', universe: 1, address: 41 },
    { label: 'Sea drop cyc 2', type: 'cyc', mode: '4ch', universe: 1, address: 45 },
    { label: 'Sea drop cyc 3', type: 'cyc', mode: '4ch', universe: 1, address: 49 },
    { label: 'Mover 1 · moonlight gobo', type: 'mover', mode: 'extended', universe: 1, address: 101 },
    { label: 'Mover 2 · cavern', type: 'mover', mode: 'extended', universe: 1, address: 117 },
    { label: 'Sea-mist hazer', type: 'hazer', mode: '2ch', universe: 1, address: 201 },
  ];

  /* The same rig after a rushed load-in: four faults to find. */
  const BROKEN_RIG = PIRATES_RIG.map(function (f) { return Object.assign({}, f); });
  BROKEN_RIG[9].address = 24;    /* side wash SL overlaps side wash SR (21–25) */
  BROKEN_RIG[12].address = 510;  /* cyc 3 runs 510–513, off the end */
  BROKEN_RIG[14].address = 110;  /* mover 2 lands inside mover 1 (101–116) */
  BROKEN_RIG[15].address = null; /* hazer never patched */

  const COLOUR_WHEEL = [
    { name: 'Open', rgb: [255, 248, 232] },
    { name: 'Amber', rgb: [255, 178, 72] },
    { name: 'Moonlight', rgb: [122, 186, 255] },
    { name: 'Coral', rgb: [255, 108, 108] },
    { name: 'Emerald', rgb: [96, 224, 152] },
    { name: 'Lavender', rgb: [198, 146, 255] },
    { name: 'Magenta', rgb: [255, 102, 204] },
    { name: 'Deep Blue', rgb: [64, 112, 255] },
  ];

  /* Clean 2-universe musical rig (~34 fixtures; Universe 1 fills near 512, movers spill cleanly to Universe 2). */
  const MULTI_UNIVERSE_RIG = autoPatch([
    { label: 'FOH warm 1', type: 'dimmer', mode: '1ch' },
    { label: 'FOH warm 2', type: 'dimmer', mode: '1ch' },
    { label: 'FOH warm 3', type: 'dimmer', mode: '1ch' },
    { label: 'FOH warm 4', type: 'dimmer', mode: '1ch' },
    { label: 'FOH cool 1', type: 'dimmer', mode: '1ch' },
    { label: 'FOH cool 2', type: 'dimmer', mode: '1ch' },
    { label: 'FOH cool 3', type: 'dimmer', mode: '1ch' },
    { label: 'FOH cool 4', type: 'dimmer', mode: '1ch' },
    { label: 'Center special', type: 'ers', mode: 'direct' },
    { label: 'DSR special', type: 'ers', mode: 'direct' },
    { label: 'DSL special', type: 'ers', mode: 'direct' },
    { label: 'Arch special', type: 'ers', mode: 'hsi' },
    { label: 'Side wash SR 1', type: 'par', mode: '8ch' },
    { label: 'Side wash SL 1', type: 'par', mode: '8ch' },
    { label: 'Side wash SR 2', type: 'par', mode: '8ch' },
    { label: 'Side wash SL 2', type: 'par', mode: '8ch' },
    { label: 'Backlight wash 1', type: 'par', mode: '8ch' },
    { label: 'Backlight wash 2', type: 'par', mode: '8ch' },
    { label: 'Cyc strip 1', type: 'cyc', mode: '12ch' },
    { label: 'Cyc strip 2', type: 'cyc', mode: '12ch' },
    { label: 'Cyc strip 3', type: 'cyc', mode: '12ch' },
    { label: 'Cyc strip 4', type: 'cyc', mode: '12ch' },
    { label: 'Mover 1 · FOH spot', type: 'mover', mode: 'extended' },
    { label: 'Mover 2 · FOH spot', type: 'mover', mode: 'extended' },
    { label: 'Mover 3 · USR beam', type: 'mover', mode: 'extended' },
    { label: 'Mover 4 · USL beam', type: 'mover', mode: 'extended' },
    { label: 'Mover 5 · Center air', type: 'mover', mode: 'extended' },
    { label: 'Mover 6 · DS apron', type: 'mover', mode: 'extended' },
    { label: 'Mover 7 · Deck SR', type: 'mover', mode: 'extended' },
    { label: 'Mover 8 · Deck SL', type: 'mover', mode: 'extended' },
    { label: 'Mover 9 · Balcony L', type: 'mover', mode: 'extended' },
    { label: 'Mover 10 · Balcony R', type: 'mover', mode: 'extended' },
    { label: 'Mover 11 · Truss C', type: 'mover', mode: 'extended' },
    { label: 'Hazer SR', type: 'hazer', mode: '2ch' },
  ], { align: 16 });

  /* Intentional double: Side wash SR & SL share address 21 so they always mirror. */
  const DOUBLED_RIG = PIRATES_RIG.map(function (f) { return Object.assign({}, f); });
  DOUBLED_RIG[9].address = 21;

  function createUniverseBuffer() {
    return new Uint8Array(UNIVERSE_SIZE);
  }

  function clampByte(v) {
    return Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
  }

  function hsiToRgb(hByte, sByte, iByte) {
    const h = (clampByte(hByte) / 255) * 360;
    const s = clampByte(sByte) / 255;
    const v = clampByte(iByte) / 255;
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function ensureBuffer(buffers, universe) {
    const u = Number.isInteger(universe) && universe >= 1 ? universe : 1;
    if (!buffers[u]) buffers[u] = createUniverseBuffer();
    return buffers[u];
  }

  function writeFixtureParam(buffers, fixture, paramIndex, value) {
    if (!buffers || !fixture || !isAddress(fixture.address)) return false;
    const size = footprint(fixture.type, fixture.mode);
    if (!Number.isInteger(paramIndex) || paramIndex < 0 || paramIndex >= size) return false;
    const slot = fixture.address + paramIndex;
    if (slot > UNIVERSE_SIZE) return false;
    const buf = ensureBuffer(buffers, universeOf(fixture));
    buf[slot - 1] = clampByte(value);
    return true;
  }

  function decodeFixture(fixture, buffers) {
    const size = footprint(fixture && fixture.type, fixture && fixture.mode);
    if (!fixture || !size || !isAddress(fixture.address)) {
      return { active: false, unpatched: true, truncated: false, intensity: 0, rgb: [0, 0, 0], raw: [] };
    }
    const u = universeOf(fixture);
    const buf = buffers && buffers[u] ? buffers[u] : null;
    const s = span(fixture);
    const raw = [];
    for (let k = 0; k < size; k++) {
      const slot = s.start + k;
      raw.push(slot <= UNIVERSE_SIZE && buf ? buf[slot - 1] : 0);
    }
    const truncated = s.end > UNIVERSE_SIZE;
    let intensity = 0;
    let rgb = [0, 0, 0];
    let pan = 0.5;
    let tilt = 0.5;
    let gobo = 0;
    let goboRot = 0;
    let prism = false;
    let zoom = 0.5;
    let strobe = 0;
    let haze = 0;
    let fan = 0;
    let cells = null;

    if (fixture.type === 'dimmer') {
      intensity = raw[0] / 255;
      const lbl = (fixture.label || '').toLowerCase();
      if (lbl.includes('cool')) rgb = [174, 214, 255];
      else if (lbl.includes('warm')) rgb = [255, 214, 152];
      else rgb = [255, 224, 176];
    } else if (fixture.type === 'par') {
      if (fixture.mode === '3ch') {
        rgb = [raw[0], raw[1], raw[2]];
        intensity = Math.max(raw[0], raw[1], raw[2]) / 255;
      } else {
        intensity = raw[0] / 255;
        const w = raw[4] * 0.85;
        rgb = [Math.min(255, Math.round(raw[1] + w)), Math.min(255, Math.round(raw[2] + w)), Math.min(255, Math.round(raw[3] + w))];
        if (fixture.mode === '8ch') strobe = raw[5] / 255;
      }
    } else if (fixture.type === 'ers') {
      intensity = raw[0] / 255;
      if (fixture.mode === 'hsi') {
        rgb = hsiToRgb(raw[1], raw[2], 255);
      } else {
        const r = Math.min(255, Math.round(raw[1] + raw[2] * 0.55 + raw[3] * 0.95));
        const g = Math.min(255, Math.round(raw[2] * 0.95 + raw[3] * 0.58 + raw[4] * 0.72));
        const b = Math.min(255, Math.round(raw[5] + raw[4] * 0.82));
        rgb = [r, g, b];
      }
    } else if (fixture.type === 'cyc') {
      const decodeCell = (off) => [
        Math.min(255, Math.round(raw[off] + raw[off + 3] * 0.9)),
        Math.min(255, Math.round(raw[off + 1] + raw[off + 3] * 0.55)),
        raw[off + 2],
      ];
      if (fixture.mode === '12ch') {
        cells = [decodeCell(0), decodeCell(4), decodeCell(8)];
        rgb = [
          Math.round((cells[0][0] + cells[1][0] + cells[2][0]) / 3),
          Math.round((cells[0][1] + cells[1][1] + cells[2][1]) / 3),
          Math.round((cells[0][2] + cells[1][2] + cells[2][2]) / 3),
        ];
        intensity = Math.max.apply(null, cells.map((c) => Math.max(c[0], c[1], c[2]))) / 255;
      } else {
        const c = decodeCell(0);
        cells = [c];
        rgb = c;
        intensity = Math.max(c[0], c[1], c[2]) / 255;
      }
    } else if (fixture.type === 'mover') {
      if (fixture.mode === 'extended') {
        pan = (raw[0] * 256 + raw[1]) / 65535;
        tilt = (raw[2] * 256 + raw[3]) / 65535;
        intensity = (raw[5] * 256 + raw[6]) / 65535;
        strobe = raw[7] / 255;
        const colourIdx = Math.min(COLOUR_WHEEL.length - 1, Math.floor((raw[8] / 256) * COLOUR_WHEEL.length));
        rgb = COLOUR_WHEEL[colourIdx].rgb.slice();
        gobo = Math.floor((raw[9] / 256) * 5);
        goboRot = raw[10] / 255;
        prism = raw[11] > 127;
        zoom = raw[13] / 255;
      } else {
        pan = raw[0] / 255;
        tilt = raw[1] / 255;
        intensity = raw[3] / 255;
        strobe = raw[4] / 255;
        const colourIdx = Math.min(COLOUR_WHEEL.length - 1, Math.floor((raw[5] / 256) * COLOUR_WHEEL.length));
        rgb = COLOUR_WHEEL[colourIdx].rgb.slice();
        gobo = Math.floor((raw[6] / 256) * 5);
        goboRot = raw[7] / 255;
        prism = raw[8] > 127;
        zoom = raw[10] / 255;
      }
    } else if (fixture.type === 'hazer') {
      haze = raw[0] / 255;
      fan = raw[1] / 255;
      intensity = haze;
      rgb = [185, 224, 240];
    }

    return {
      active: intensity > 0.01 || haze > 0.01,
      unpatched: false,
      truncated: truncated,
      intensity: intensity,
      rgb: rgb,
      pan: pan,
      tilt: tilt,
      gobo: gobo,
      goboRot: goboRot,
      prism: prism,
      zoom: zoom,
      strobe: strobe,
      haze: haze,
      fan: fan,
      cells: cells,
      raw: raw,
    };
  }

  function writeParColor(buffers, f, dim, r, g, b, w) {
    if (f.mode === '3ch') {
      const k = dim / 255;
      writeFixtureParam(buffers, f, 0, Math.round(r * k));
      writeFixtureParam(buffers, f, 1, Math.round(g * k));
      writeFixtureParam(buffers, f, 2, Math.round(b * k));
    } else {
      writeFixtureParam(buffers, f, 0, dim);
      writeFixtureParam(buffers, f, 1, r);
      writeFixtureParam(buffers, f, 2, g);
      writeFixtureParam(buffers, f, 3, b);
      writeFixtureParam(buffers, f, 4, w || 0);
    }
  }

  function writeErsColor(buffers, f, dim, hue, sat) {
    writeFixtureParam(buffers, f, 0, dim);
    if (f.mode === 'hsi') {
      writeFixtureParam(buffers, f, 1, hue);
      writeFixtureParam(buffers, f, 2, sat);
    } else {
      const rgb = hsiToRgb(hue, sat, 255);
      writeFixtureParam(buffers, f, 1, rgb[0]);
      writeFixtureParam(buffers, f, 2, Math.round(rgb[1] * 0.7));
      writeFixtureParam(buffers, f, 3, Math.round(rgb[0] * 0.5));
      writeFixtureParam(buffers, f, 4, Math.round(rgb[2] * 0.4));
      writeFixtureParam(buffers, f, 5, rgb[2]);
    }
  }

  function writeCycColor(buffers, f, r, g, b, a) {
    const cellsCount = f.mode === '12ch' ? 3 : 1;
    for (let c = 0; c < cellsCount; c++) {
      writeFixtureParam(buffers, f, c * 4 + 0, r);
      writeFixtureParam(buffers, f, c * 4 + 1, g);
      writeFixtureParam(buffers, f, c * 4 + 2, b);
      writeFixtureParam(buffers, f, c * 4 + 3, a);
    }
  }

  function writeMoverState(buffers, f, opts) {
    const ext = f.mode === 'extended';
    if (ext) {
      writeFixtureParam(buffers, f, 0, opts.pan ?? 128);
      writeFixtureParam(buffers, f, 1, opts.panFine ?? 0);
      writeFixtureParam(buffers, f, 2, opts.tilt ?? 110);
      writeFixtureParam(buffers, f, 3, opts.tiltFine ?? 0);
      writeFixtureParam(buffers, f, 5, opts.dim ?? 0);
      writeFixtureParam(buffers, f, 8, opts.colour ?? 0);
      writeFixtureParam(buffers, f, 9, opts.gobo ?? 0);
      writeFixtureParam(buffers, f, 10, opts.goboRot ?? 0);
      writeFixtureParam(buffers, f, 11, opts.prism ?? 0);
      writeFixtureParam(buffers, f, 13, opts.zoom ?? 120);
    } else {
      writeFixtureParam(buffers, f, 0, opts.pan ?? 128);
      writeFixtureParam(buffers, f, 1, opts.tilt ?? 110);
      writeFixtureParam(buffers, f, 3, opts.dim ?? 0);
      writeFixtureParam(buffers, f, 5, opts.colour ?? 0);
      writeFixtureParam(buffers, f, 6, opts.gobo ?? 0);
      writeFixtureParam(buffers, f, 7, opts.goboRot ?? 0);
      writeFixtureParam(buffers, f, 8, opts.prism ?? 0);
      writeFixtureParam(buffers, f, 10, opts.zoom ?? 120);
    }
  }

  function applyPresetLook(patch, lookId) {
    const list = Array.isArray(patch) ? patch : [];
    const buffers = { 1: createUniverseBuffer() };
    list.forEach(function (f) { ensureBuffer(buffers, universeOf(f)); });
    if (lookId === 'blackout') return buffers;

    if (lookId === 'test-sl-wash') {
      const pars = list.filter((f) => f.type === 'par');
      const sl = pars.find((f) => /\bsl\b|stage.?left/i.test(f.label || '')) || pars[1] || pars[0];
      const sr = pars.find((f) => f !== sl && /\bsr\b|stage.?right/i.test(f.label || '')) || pars.find((f) => f !== sl);
      if (sr) writeParColor(buffers, sr, 180, 180, 110, 0, 0);
      if (sl) writeParColor(buffers, sl, 230, 210, 40, 20, 0);
      return buffers;
    }

    if (lookId === 'test-mover-color') {
      const movers = list.filter((f) => f.type === 'mover');
      if (movers[1]) {
        writeMoverState(buffers, movers[1], { pan: 128, tilt: 120, dim: 230, colour: 0, zoom: 110 });
      }
      if (movers[0]) {
        writeMoverState(buffers, movers[0], { pan: 128, tilt: 100, dim: 220, colour: 210, gobo: 140, goboRot: 180, prism: 220, zoom: 128 });
      }
      return buffers;
    }

    let ersIdx = 0;
    let parIdx = 0;
    let moverIdx = 0;
    list.forEach(function (f) {
      const lbl = (f.label || '').toLowerCase();
      if (lookId === 'opening') {
        if (f.type === 'dimmer') writeFixtureParam(buffers, f, 0, lbl.includes('cool') ? 115 : 215);
        else if (f.type === 'ers') { writeErsColor(buffers, f, 130, 26, 90); }
        else if (f.type === 'par') {
          if (parIdx % 2 === 0) writeParColor(buffers, f, 185, 255, 165, 65, 40);
          else writeParColor(buffers, f, 170, 70, 185, 245, 25);
          parIdx++;
        } else if (f.type === 'cyc') writeCycColor(buffers, f, 28, 120, 235, 110);
        else if (f.type === 'mover') {
          writeMoverState(buffers, f, { pan: moverIdx % 2 === 0 ? 110 : 146, tilt: 112, dim: 120, colour: 64, zoom: 140 });
          moverIdx++;
        } else if (f.type === 'hazer') {
          writeFixtureParam(buffers, f, 0, 70);
          writeFixtureParam(buffers, f, 1, 110);
        }
      } else if (lookId === 'ruth') {
        if (f.type === 'dimmer') writeFixtureParam(buffers, f, 0, 58);
        else if (f.type === 'ers') {
          const isRuth = lbl.includes('ruth') || ersIdx === 0;
          writeErsColor(buffers, f, isRuth ? 255 : 40, 28, 120);
          ersIdx++;
        } else if (f.type === 'par') writeParColor(buffers, f, 110, 35, 70, 210, 0);
        else if (f.type === 'cyc') writeCycColor(buffers, f, 25, 45, 170, 25);
        else if (f.type === 'mover') {
          if (moverIdx === 0) writeMoverState(buffers, f, { pan: 128, tilt: 122, dim: 145, colour: 64, gobo: 60, zoom: 90 });
          moverIdx++;
        } else if (f.type === 'hazer') {
          writeFixtureParam(buffers, f, 0, 50);
          writeFixtureParam(buffers, f, 1, 90);
        }
      } else if (lookId === 'moonlight') {
        if (f.type === 'ers') writeErsColor(buffers, f, 65, 148, 180);
        else if (f.type === 'par') writeParColor(buffers, f, 125, 20, 95, 240, 10);
        else if (f.type === 'cyc') writeCycColor(buffers, f, 15, 75, 215, 10);
        else if (f.type === 'mover') {
          writeMoverState(buffers, f, {
            pan: moverIdx % 2 === 0 ? 96 : 160, tilt: 98, dim: 240, colour: 72,
            gobo: 110, goboRot: 120, prism: 200, zoom: 165,
          });
          moverIdx++;
        } else if (f.type === 'hazer') {
          writeFixtureParam(buffers, f, 0, 210);
          writeFixtureParam(buffers, f, 1, 170);
        }
      }
    });
    return buffers;
  }

  function detectBufferCollisions(patch, buffers) {
    const list = Array.isArray(patch) ? patch : [];
    if (!buffers) return [];
    const universes = new Set([1]);
    list.forEach((f) => universes.add(universeOf(f)));
    const collisions = [];
    universes.forEach((u) => {
      const buf = buffers[u];
      if (!buf) return;
      const map = channelMap(list, u);
      for (let ch = 1; ch <= UNIVERSE_SIZE; ch++) {
        const val = buf[ch - 1];
        if (!val) continue;
        const owners = map[ch - 1];
        if (!owners || owners.length < 2) continue;
        const first = list[owners[0].index];
        const allDoubled = owners.every((o) => {
          const fx = list[o.index];
          return fx.type === first.type && fx.mode === first.mode && fx.address === first.address;
        });
        if (allDoubled) continue;
        collisions.push({
          universe: u,
          channel: ch,
          value: val,
          owners: owners.map((o) => ({ index: o.index, label: label(list[o.index], o.index), param: o.param })),
        });
      }
    });
    return collisions;
  }

  function dipHintSteps(address) {
    if (!Number.isInteger(address) || address < 1 || address >= Math.pow(2, DIP_SWITCHES)) return [];
    let rem = address;
    const steps = [];
    for (let n = DIP_SWITCHES - 1; n >= 0; n--) {
      const weight = Math.pow(2, n);
      const on = rem >= weight;
      if (on) rem -= weight;
      steps.push({ switchNum: n + 1, weight: weight, on: on, remaining: rem });
    }
    return steps;
  }

  function csvCell(v) {
    const s = String(v === undefined || v === null ? '' : v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCsv(patch, meta) {
    const list = Array.isArray(patch) ? patch : [];
    const m = meta || {};
    const lines = [];
    if (m.production || m.names || m.revision) {
      lines.push(['Production', m.production || '', 'Designer/Programmer', m.names || '', 'Revision', m.revision || ''].map(csvCell).join(','));
    }
    lines.push(['#', 'Fixture', 'Type', 'Mode', 'Universe', 'Start Address', 'Channels', 'DIP Switches ON'].map(csvCell).join(','));
    list.forEach((f, i) => {
      const s = span(f);
      const p = profile(f.type);
      const modeObj = modeOf(f.type, f.mode);
      const dip = Number.isInteger(f.address) ? toDip(f.address) : null;
      const dipList = dip ? dip.map((b, k) => (b ? k + 1 : 0)).filter(Boolean).join(' ') : '—';
      lines.push([
        i + 1,
        label(f, i),
        p ? p.short : f.type,
        modeObj ? modeObj.name : f.mode,
        universeOf(f),
        s ? s.start : '',
        s ? s.start + '-' + s.end : '',
        dipList,
      ].map(csvCell).join(','));
    });
    return lines.join('\n');
  }

  return {
    UNIVERSE_SIZE: UNIVERSE_SIZE,
    DIP_SWITCHES: DIP_SWITCHES,
    PROFILES: PROFILES,
    COLOUR_WHEEL: COLOUR_WHEEL,
    PIRATES_RIG: PIRATES_RIG,
    BROKEN_RIG: BROKEN_RIG,
    MULTI_UNIVERSE_RIG: MULTI_UNIVERSE_RIG,
    DOUBLED_RIG: DOUBLED_RIG,
    profile: profile,
    firstMode: firstMode,
    channels: channels,
    footprint: footprint,
    span: span,
    analyze: analyze,
    channelMap: channelMap,
    whoIs: whoIs,
    nextFree: nextFree,
    autoPatch: autoPatch,
    toDip: toDip,
    fromDip: fromDip,
    frameTiming: frameTiming,
    checkLine: checkLine,
    createUniverseBuffer: createUniverseBuffer,
    clampByte: clampByte,
    hsiToRgb: hsiToRgb,
    writeFixtureParam: writeFixtureParam,
    decodeFixture: decodeFixture,
    applyPresetLook: applyPresetLook,
    detectBufferCollisions: detectBufferCollisions,
    dipHintSteps: dipHintSteps,
    toCsv: toCsv,
  };
}));
