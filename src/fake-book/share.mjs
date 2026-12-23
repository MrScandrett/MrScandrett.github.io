// Share links for imported tunes. Imports live only in the browser that made them, so a #tune=import-… link
// opens nothing anywhere else. A share link carries the song itself in the address (#share=…), compressed.
//
// Two kinds of payload:
//   'x'  the score's original MusicXML. The receiver runs it through the same reader as opening the file,
//        so a link can do nothing a file import can't.
//   't'  a lead sheet (melody + chords) for imports with no MusicXML (iReal charts, older imports). Every
//        field is checked and cleaned here, and the page still runs parseTune on the result.
//
// Everything here is pure (no DOM), so Node tests can run it.

export const SHARE_PARAM = 'share';
export const SHARE_VERSION = 1;
// Longest link we hand out. Browsers accept far more, but chat apps and class sites cut long links.
export const MAX_SHARE_LINK = 100000;
const MAX_DECODED = 8 * 1024 * 1024;        // a shared payload never inflates past this

// ---- bytes <-> base64url
function toBase64Url(bytes) {
  var s = '';
  for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(text) {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('This share link is damaged (it has characters a share link never uses).');
  var b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  var s;
  try { s = atob(b64); } catch (e) { throw new Error('This share link is damaged or was cut short. Ask for the link again.'); }
  var out = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function pipeBytes(bytes, stream, limit) {
  var reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [], total = 0;
  for (;;) {
    var r = await reader.read();
    if (r.done) break;
    total += r.value.length;
    if (limit && total > limit) { reader.cancel(); throw new Error('This share link holds more than a song can.'); }
    parts.push(r.value);
  }
  var out = new Uint8Array(total), at = 0;
  parts.forEach(function (p) { out.set(p, at); at += p.length; });
  return out;
}
var canCompress = function () { return typeof CompressionStream === 'function' && typeof DecompressionStream === 'function'; };

// 'z' + deflated JSON where the browser can compress, else 'j' + plain JSON. Both decode everywhere that can.
export async function encodeShare(payload) {
  var bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (canCompress()) return 'z' + toBase64Url(await pipeBytes(bytes, new CompressionStream('deflate-raw')));
  return 'j' + toBase64Url(bytes);
}

export async function decodeShare(text) {
  text = String(text || '');
  if (text.length > 4 * 1024 * 1024) throw new Error('This share link is too long to be a song.');
  var kind = text.charAt(0), bytes = fromBase64Url(text.slice(1));
  if (kind === 'z') {
    if (!canCompress()) throw new Error('This browser is too old to open share links. Try an up-to-date Chrome, Edge, Firefox or Safari.');
    try { bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw'), MAX_DECODED); }
    catch (e) { throw new Error(/more than a song/.test(e.message) ? e.message : 'This share link is damaged or was cut short. Ask for the link again.'); }
  } else if (kind !== 'j') {
    throw new Error('This is not a Fake Book share link.');
  }
  var payload;
  try { payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch (e) { throw new Error('This share link is damaged or was cut short. Ask for the link again.'); }
  if (!payload || typeof payload !== 'object' || payload.v !== SHARE_VERSION || (payload.k !== 'x' && payload.k !== 't')) {
    throw new Error('This share link was made by a newer or different version of the Fake Book.');
  }
  return payload;
}

// Read the share part of a location hash ("#share=z…"), or null.
export function shareFromHash(hash) {
  var m = /(?:^#?|&)share=([A-Za-z0-9_-]+)/.exec(String(hash || ''));
  return m ? m[1] : null;
}

// A stable fingerprint of what was shared (FNV-1a over the payload JSON), so opening the same link twice
// reuses the first import instead of adding a copy.
export function shareKey(payload) {
  var s = JSON.stringify(payload), h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return 'sh' + (h >>> 0).toString(36) + s.length.toString(36);
}

// ---- building payloads from a saved import
var LEAD_FIELDS = ['title', 'composer', 'style', 'key', 'mode', 'meter', 'tempo', 'band', 'feel', 'pickup',
  'melody', 'chords', 'bars', 'sectionsByBar', 'chordsOnly'];

export function leadSheetPayload(raw) {
  var tune = {};
  LEAD_FIELDS.forEach(function (f) { if (raw[f] !== undefined) tune[f] = raw[f]; });
  return { v: SHARE_VERSION, k: 't', tune: tune };
}

// What to put in the link for this import: its MusicXML when it has one, otherwise its lead sheet.
// `notes` says what the receiver won't get.
export function sharePayloads(raw) {
  var out = [];
  if (raw.score && typeof raw.score.musicxml === 'string' && raw.score.musicxml) {
    var part = /· Part (\d+)$/.exec(raw.title || '');
    out.push({
      payload: { v: SHARE_VERSION, k: 'x', title: String(raw.title || '').replace(/ · Part \d+$/, ''), part: part ? Number(part[1]) : 1, x: raw.score.musicxml },
      notes: raw.guitarPro ? ['The original Guitar Pro player is not in the link (send the file itself for that).'] : []
    });
  }
  out.push({
    payload: leadSheetPayload(raw),
    notes: out.length ? ['The score was too long for a link, so it shares as a lead sheet (melody and chords).'] : []
  });
  return out;
}

// ---- checking a received lead sheet
function cleanText(v, max) {
  // Shared text is shown as text, but no song title needs markup or control characters, so drop them.
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
function intIn(v, lo, hi) { return Number.isInteger(v) && v >= lo && v <= hi; }

// Returns the tune fields a received 't' payload may set, or throws with a reason a student can read.
// `styles` is the band table (STYLES) and `mapBandStyle` its fallback, both from band.mjs.
export function cleanLeadSheet(t, styles, mapBandStyle) {
  if (!t || typeof t !== 'object') throw new Error('The shared song is empty.');
  var bad = function (what) { throw new Error('The shared song has an unreadable ' + what + '.'); };
  if (!/^[A-G](#|b)?$/.test(t.key)) bad('key');
  if (t.mode !== 'major' && t.mode !== 'minor') bad('mode');
  if (!Array.isArray(t.meter) || t.meter.length !== 2 || !intIn(t.meter[0], 1, 12) || [2, 4, 8, 16].indexOf(t.meter[1]) < 0) bad('time signature');
  ['melody', 'chords'].forEach(function (f) {
    // Notation is letters, digits, accidentals, rhythm marks and bar lines: nothing that could be markup.
    if (typeof t[f] !== 'string' || !t[f].trim() || t[f].length > 400000 || /[<>&"'`\\\u0000-\u0008]/.test(t[f])) bad(f === 'melody' ? 'melody' : 'chord list');
  });
  var beats = t.meter[0] * 4 / t.meter[1];
  var pickup = Number(t.pickup) || 0;
  if (!(pickup >= 0 && pickup < beats)) bad('pickup');
  // Imports store their bar count; built-in tunes leave it to the melody (one group per bar, after any pickup).
  var bars = t.bars === undefined ? t.melody.split('|').filter(function (g) { return g.trim(); }).length - (pickup ? 1 : 0) : t.bars;
  if (!intIn(bars, 1, 2000)) bad('length');
  var tempo = Number(t.tempo);
  if (!(tempo >= 30 && tempo <= 300)) tempo = 100;
  var band = Object.prototype.hasOwnProperty.call(styles, t.band) ? t.band : mapBandStyle(cleanText(t.style, 60), t.meter);
  var sections = {};
  if (t.sectionsByBar && typeof t.sectionsByBar === 'object' && !Array.isArray(t.sectionsByBar)) {
    Object.keys(t.sectionsByBar).slice(0, 500).forEach(function (k) {
      var n = Number(k);
      if (intIn(n, 1, bars)) { var label = cleanText(t.sectionsByBar[k], 24); if (label) sections[n] = label; }
    });
  }
  return {
    title: cleanText(t.title, 120) || 'Shared song',
    composer: cleanText(t.composer, 120) || 'Unknown composer',
    style: cleanText(t.style, 60) || styles[band].label,
    key: t.key, mode: t.mode, meter: [t.meter[0], t.meter[1]],
    tempo: Math.round(tempo), band: band,
    feel: t.feel === 'swing' || t.feel === 'straight' ? t.feel : styles[band].feel,
    pickup: pickup, melody: t.melody, chords: t.chords, bars: bars,
    sectionsByBar: sections, chordsOnly: t.chordsOnly === true
  };
}

export function cleanScoreTitle(payload) {
  return cleanText(payload.title, 120);
}
