import {identities} from './singer-identity.mjs';
import {prepareConsonants,consonantLayer} from './consonants.mjs';
import {analyzeVowel,useVowel,hasVowel,libraryReady,prepareLibrary} from './vowel-samples.mjs';
import {installSingerPresets} from './singer-presets.mjs';
import {vocalStyles} from './vocal-styles.mjs';
import {createVenue,vocalSpace,rooms,roomFor as venueFor} from './venue.mjs';
import {playBand,guitarShapes,sitting,PLAYERS_IN_BAND} from './ensemble-lineup.mjs';
import {installEnsemblePanel} from './ensemble-panel.mjs';
import {planPhrases} from './vocal-phrases.mjs';
import {singGroup,vocalLines} from './vocal-ensemble.mjs';
import {singers,singerShift,vocalRange} from './singer.mjs';
import {chordAttacks, swingBeat, readyForAttack} from './performance.mjs';
import {upright, percussion, prepareRhythm, rhythmVoice, vocalBank} from './rhythm-sounds.mjs';
import {leadBank, requestsFor} from './recordings.mjs';
import {installTheoryGuide} from './theory-guide.mjs';
import {installReharmPanel} from './reharm-panel.mjs';
import { planReharm, suggest, whyChange, TAKES } from './reharm-plan.mjs';
import {chartEntry} from './charts.mjs';
import {phrasePicture} from './setting-pictures.mjs';
import {identify,interval,strings,sounding,pc as pitchClass} from './diagram-voices.mjs';
import {snapshot,studyPreset,studyHint,syllable,bassStudy,drumAllowed} from './learning.mjs';
import { condense, pairStops } from './violin-condense.mjs';
import { arrangeViolin, violinStyles } from './violin-styles.mjs';
import { violinGuide, violinBoard, explain, fingerText } from './violin-guide.mjs';
import { voiceMap, positionCues, tabMetrics } from './tab-display.mjs';
import { planHands, suggestHand } from './left-hand.mjs';
import { styleTips } from './tab-styles.mjs';
import { GREATS, ideasIn, jazzChords } from './guitar-greats.mjs';
import { holdGrip } from './guitar-hand.mjs';
import { profileOf, rangeOf, fitPhrases, movedCount, placeTune, easiestKey, LEVELS } from './instruments.mjs';
import { CHARTS, planFingers, drawFingering } from './fingerings.mjs';
import { ARTICULATION, articulateLine, planBreaths } from './articulation.mjs';
import { planGrips, cagedForm, STYLES as GRIP_STYLES, FORMS } from './guitar-grips.mjs';
import { arrangeOnsets, checkTab, cleanPlan, editSection, joinSection, renameSection, splitSection, suggestPlan } from './tab-arrange.mjs';
import { drawNeck } from './neck.mjs';
import {GAP, captionMetrics, diagramScaleFor, fitRow, roomFor, placeRow} from './diagram-layout.mjs';
import {beamLine, stemTip, textEm, springOf, setBar, setLine, breakLines} from './engrave.mjs';
import {paginate, fitLabels, handoutHeader, installHandouts, printFooter} from './handouts.mjs';
import {scorePages} from './score-print.mjs';
import {installPhrase} from './phrase.mjs';
import {collections, previewMarkup} from './library.mjs';
import { DEFAULTS, cleanSettings } from './settings.mjs';
import { installRecovery } from './recovery-panel.mjs';
import { installGuide } from './guide-panel.mjs';
import { grades, focuses, profile, createCoach } from './repertoire.mjs';
import {
  LETTERS, NAT, ACC, EPS, mod, near, pitch, spellAt, respell, shiftPitch, noteName,
  parseKey, keyPc, keySig, keyAcc, keyLabel, shiftBetween, shiftKey, MAJOR_KEYS,
  MINOR_KEYS, INSTR, PLAYERS, CLICK_NAMES,
} from "./pitches.mjs";
import {
  Q, TRIADS, chordLabelEm, triadQuality, triadDegree, triadSteps, chordTones, chordAt, chordPitch, chordName,
  toneInfo, chordRecipe, chordSignature, realbookChord, functionName, nashvilleParts, mapQuality, formatDisplayQuality, parseChordBar,
  shiftChord,
} from "./chords.mjs";
import { parseTune, clone, MELODY, RHYTHM } from "./melody.mjs";
import { arrangePiano, handsAt } from "./piano-arrange.mjs";
import { pianoFollow, VOICING, LED, SOLO, rootPosition, rotate, voiceChords, voiceMoves, averageMove, tendencies, describeVoicing, intervalVoice } from "./voicing.mjs";
import { harmonize, HARMONY_FLAGS } from "./reharm.mjs";
import { BASE, decompose, layoutBars } from "./measures.mjs";
import { STYLES, mapBandStyle, restBarFor, songToTune, musicxmlToTune, DRUMS, BOSSA_RIM } from "./band.mjs";
import { scoreStrums } from "./strums.mjs";
import {
  SHARE_PARAM, MAX_SHARE_LINK, encodeShare, decodeShare, shareFromHash, shareKey, sharePayloads, cleanLeadSheet, cleanScoreTitle,
} from "./share.mjs";

/* fake-book.js — Fake Book lesson: public-domain lead sheets you can transpose,
 * vary (melodic inversion, retrograde, passing tones, skeleton, chord tones;
 * dotted, snapped, pushed and driven rhythms), voice (chord inversions, smooth
 * voice leading, shells) and play along with (metronome + generated band).
 *
 * Tunes: data/fake-book.json (its "format" block documents the notation).
 * Engraving: assets/js/music-notation.js (Bravura glyphs).
 * Drums: assets/js/drum-engine.js. Melody, piano and bass are small Web Audio synths.
 */
(function () {
  'use strict';

  var MN = window.MusicNotation;
  var PT = window.PianoTheory;
  var GT = window.GuitarTheory;
  var TA = window.TriadAssistantTheory;
  var root = document.getElementById('fakebook');
  if (!root || !MN) return;
  var DATA_URL = root.getAttribute('data-src') || '../../data/fake-book.json';
  var STORE = 'fakebook:v1';
  var IMPORT_STORE = 'fakebook:imports:v1';

  // Shared with the named heads in pioneer lesson scores.
  var NAME_COLORS = MN.namedHeadColors;
  // What the sheet prints for a chord: main (letters, or '') plus fn (the Roman/Nashville label, or '').
  function sheetChordLabels(c, key) {
    var style = opts.chordLabels, letters = realbookChord(chordName(c));
    if (style === 'roman') return { main: '', fn: functionName(c, key, style) };
    if (/nashville$/.test(style)) {
      var parts = nashvilleParts(c, key);
      return { main: style === 'nashville' ? '' : letters, fn: parts.base + parts.sup + parts.bass, parts: parts };
    }
    if (style === 'letters+roman') return { main: letters, fn: functionName(c, key, 'roman') };
    return { main: letters, fn: '' };
  }
  const RAISED = 0.64;                                    // size of a raised Nashville extension, against its number
  function fnLabelEm(lab) {
    const p = lab.parts;
    return p ? chordLabelEm(p.base + p.bass, true) + chordLabelEm(p.sup, true) * RAISED : chordLabelEm(lab.fn, true);
  }
  // dy rather than baseline-shift: Firefox and the PDF export ignore baseline-shift.
  function fnLabelMarkup(lab, size) {
    const p = lab.parts;
    if (!p || !p.sup) return MN.escape(lab.fn);
    const up = (size * 0.36).toFixed(1);
    return MN.escape(p.base) + '<tspan class="fb-fn-sup" dx="' + (size * 0.04).toFixed(1) + '" dy="-' + up + '" font-size="' + (size * RAISED).toFixed(1) + '">' + MN.escape(p.sup) + '</tspan>' +
      (p.bass ? '<tspan dy="' + up + '">' + MN.escape(p.bass) + '</tspan>' : '');
  }
  /* ================================================================ state */
  var newcomer, guide, opts = load(), coach, settingsHistory;   // newcomer: nothing saved in this browser yet
  if (opts.beatCounts === true) opts.beatCounts = 'all';
  else if (!/^(quarter|eighth|all|written)$/.test(opts.beatCounts)) opts.beatCounts = 'off';
  if (!/^(letters|roman|nashville|letters\+roman|letters\+nashville)$/.test(opts.chordLabels)) opts.chordLabels = 'letters';
  var defaultTunes = [], importedTunes = [];
  var tunes = [], tune = null, view = null, chordSel = 0;

  // Imports live in IndexedDB: full scores carry their MusicXML, and localStorage's ~5 MB (shared by the
  // whole site) filled after about 20 scores. The old localStorage list moves over on first load.
  // localStorage stays as the fallback where IndexedDB can't open.
  var importsInLocalStorage = false, importSaves = Promise.resolve(true);
  function importStore(json) {             // json given: write it; otherwise read the saved JSON
    return new Promise(function (ok, fail) {
      if (!window.indexedDB) { fail(new Error('IndexedDB is unavailable')); return; }
      var open = indexedDB.open('fakebook-imports', 1);
      open.onupgradeneeded = function () { open.result.createObjectStore('imports'); };
      open.onerror = function () { fail(open.error); };
      open.onsuccess = function () {
        var db = open.result, value;
        try {
          var tx = db.transaction('imports', json ? 'readwrite' : 'readonly');
          var req = json ? tx.objectStore('imports').put(json, 'tunes') : tx.objectStore('imports').get('tunes');
          req.onsuccess = function () { value = req.result; };
          tx.oncomplete = function () { db.close(); ok(value); };
          tx.onerror = tx.onabort = function () { db.close(); fail(tx.error || req.error); };
        } catch (e) { db.close(); fail(e); }   // otherwise this save, and every one queued after it, never settles
      };
    });
  }
  function parseImportList(json) {
    try { var list = JSON.parse(json || '[]'); } catch (e) { return []; }
    if (!Array.isArray(list)) return [];
    if (MX && MX.repairMetadata) list.forEach(function (tune) {
      try { MX.repairMetadata(tune); } catch (e) { /* Keep an unreadable score's saved fields. */ }
    });
    return list;
  }
  function loadImports() {
    var legacy = [];
    try { legacy = parseImportList(localStorage.getItem(IMPORT_STORE)); } catch (e) { /* storage unavailable */ }
    return importStore().then(function (json) {
      var list = parseImportList(json), have = {};
      list.forEach(function (t) { have[t.id] = true; });
      var moved = legacy.filter(function (t) { return t && !have[t.id]; });
      var forget = function () { try { localStorage.removeItem(IMPORT_STORE); } catch (e) { /* ignore */ } return list; };
      if (!moved.length) return forget();
      list = list.concat(moved);
      return importStore(JSON.stringify(list)).then(forget, function () { return list; });
    }).catch(function () {
      importsInLocalStorage = true;
      return legacy;
    });
  }
  // Resolves true once saved, false if the browser refused (storage full or blocked).
  function saveImports() {
    var json = JSON.stringify(importedTunes);
    importSaves = importSaves.then(function () {
      if (importsInLocalStorage) { localStorage.setItem(IMPORT_STORE, json); return true; }
      return importStore(json).then(function () { return true; });
    }).catch(function (e) {
      console.warn('[fake-book] could not save imports:', e);
      return false;
    });
    return importSaves;
  }

  function load() {
    var o = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || 'null');
      newcomer = !s;
      Object.assign(o, cleanSettings(s));
    } catch (e) { /* storage unavailable */ }
    o.engineInst = o.posInst;
    return o;
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(coach ? coach.persist() : opts)); } catch (e) { /* ignore */ }
    if (settingsHistory) settingsHistory.changed();
    if (guide) guide.changed();
  }
  // Undo, resets, presets and restore points: put these settings in place and redraw whatever shows them.
  function putSettings(next) {
    var practicing = el('[data-rep-exit]');
    if (!practicing.hidden) practicing.click();               // guided practice is borrowing some of these settings
    phraseCoach.cancel();
    Object.assign(opts, next);
    var edited = opts.chordEdits && opts.chordEdits[tune.id];
    if (!tune.raw.score && (opts.mode === 'score' || opts.mode === 'changes')) opts.mode = 'all';
    if (opts.mode === 'changes' && !tune.chords.length && !edited) opts.mode = 'score';
    if (opts.sheetView === 'arrangement' && !(tune.raw.score && tune.raw.score.musicxml)) opts.sheetView = 'lead';
    if (!styleFitsTune(opts.style)) opts.style = tune.raw.band;
    root.classList.toggle('fb-contrast', !!opts.highContrast);
    el('[data-reading-contrast]').checked = !!opts.highContrast;
    scoreNav.setFollow(opts.follow !== false);
    syncControls(); refresh(); syncChordEditor(Number(el('[data-fb-edit-bar]').value)); syncSaxKey(); renderBarPop();
    paintLoop(); rebuildLiveClicks(); warmRecordings(); respin();
  }

  // The "I play" instrument, while the sheet is still written for it.
  function myInstrument() {
    var pl = PLAYERS[opts.player];
    return pl && pl.instr === opts.instr && profileOf(opts.player) ? opts.player : null;
  }
  // Which fingering chart goes under the notes. A sheet for horns in general keeps the saxophone's.
  function chartId() {
    var id = myInstrument();
    return id && profileOf(id).chart || (opts.instr === 'f' ? 'horn' : 'sax');
  }
  // How to finger one written note: the student's pick, else the one planned for it in the tune, else the usual one.
  function fingeringOf(midi, name, plan) {
    var chart = chartId(), pick = saxShapeIndex(midi);
    if (chart === 'sax') {
      var f = window.FakeBookSax.fingering(midi, pick || 0);
      return Object.assign({}, f, { svg: window.FakeBookSax.draw(midi, name, pick || 0), label: f.name + ' fingering' });
    }
    var list = CHARTS[chart].list(midi), shift = 0;
    [12, -12, 24, -24].forEach(function (k) { if (!list.length) { list = CHARTS[chart].list(midi + k); shift = list.length ? k : 0; } });
    if (!list.length) return { svg: drawFingering(chart, null, name), label: 'No fingering on this chart', tip: 'This note is outside the chart.', index: 0, count: 1, shift: 0 };
    var auto = plan && !shift ? plan.index : 0, index = pick === null ? auto : Math.min(pick, list.length - 1);
    var use = plan && !shift && index === plan.index ? plan : list[index];
    return { svg: drawFingering(chart, use, name), label: use.name, tip: use.tip, index: index, auto: auto, count: list.length, shift: shift };
  }
  function planFor(events) {
    var at = [], notes = [];
    events.forEach(function (e, i) { var p = e.p || (e.ps && e.ps[0]); if (p) { at.push(i); notes.push({ start: e.start, dur: e.dur, midi: p.midi }); } });
    return planFingers(chartId(), notes).reduce(function (all, f, i) { all[at[i]] = f; return all; }, {});
  }
  // Slurs, short notes, bows and breaths for the melody, in the style the student chose.
  function markLine() {
    var id = myInstrument(), voice = opts.player === 'voice', p = id ? profileOf(id) : voice ? { family: 'voice', air: 1 } : null;
    view.artic = null; view.breaths = new Set();
    if (!p || tune.chordsOnly) return;
    var at = [], notes = [], words = voice && hasLyrics() ? tune.lyrics.verses[0].bySrc : null;
    view.written.forEach(function (e, i) {
      if (!e.p) return;
      var next = words && words[view.written[i + 1] && view.written[i + 1].src], syl = words && words[e.src];
      at.push(i); notes.push({ start: e.start, dur: e.dur, midi: e.p.midi, wordEnd: !(next && next.extend) && !(syl && syl.hyphen) });
    });
    var breaths = [];
    if (opts.breathHints && (p.family === 'wind' || voice))
      breaths = planBreaths(notes, { seconds: ({ start: 4.5, easy: 6 }[opts.noteRange] || 7.5) * p.air, spb: 60 / (opts.tempo || 100), bar: tune.M });
    // A rest is its own breath mark; the comma is for a breath the player has to make room for.
    breaths.forEach(function (i) { if (notes[i + 1].start - notes[i].start - notes[i].dur < .45) view.breaths.add(at[i]); });
    if (opts.articulation !== 'off' && (p.family === 'wind' || p.family === 'bow')) {
      var beat = tune.meter[1] === 8 && tune.meter[0] % 3 === 0 ? 1.5 : 1;
      view.artic = {};
      articulateLine(notes, { style: opts.articulation, family: p.family, beat: beat, bar: tune.M, breaths: new Set(breaths) }).forEach(function (m, i) { view.artic[at[i]] = m; });
    } else if (view.breaths.size) {
      view.artic = {};
      view.breaths.forEach(function (i) { view.artic[i] = { length: .86 }; });
    }
  }
  // The easiest key for this instrument, or null when the tune is already in one.
  var easyCache = {}, breathTimer = 0;
  function easyKey() {
    var id = myInstrument();
    if (!id || !tune || tune.chordsOnly || opts.mode === 'score') return null;
    var list = tune.key.minor ? MINOR_KEYS : MAJOR_KEYS, range = rangeOf(id, opts.noteRange), ins = INSTR[opts.instr];
    var memo = [tune.id, id, opts.noteRange, opts.key].join('|');
    if (memo in easyCache) return easyCache[memo];
    var events = tune.events.filter(function (e) { return e.p; });
    if (!events.length) return null;
    return easyCache[memo] = easiestKey(id, list.map(function (k) {
      var concert = parseKey(k, tune.key.minor), written = shiftKey(concert, ins.letters, ins.semis), move = shiftBetween(tune.key, written).semis, away = Math.abs(shiftBetween(tune.key, concert).semis);
      var placed = placeTune(events.map(function (e) { return { start: e.start, dur: e.dur, midi: e.p.midi + move }; }), profileOf(id).center || ins.center, range);
      return { key: k, notes: placed.notes, moved: placed.moved, sharps: keySig(written), away: away, written: keyLabel(written), label: keyLabel(concert) };
    }), opts.key, opts.noteRange);
  }

  function computeView() {
    var t = tune;
    var ev = opts.mode === 'score' ? clone(t.events) : RHYTHM[opts.rhythm].fn(MELODY[opts.melody].fn(clone(t.events), Object.assign({}, t)), t);
    var concertKey = parseKey(opts.key, t.key.minor);
    const violin = opts.posInst === 'violin' && opts.instr === 'concert' && !opts.saxFingers && !t.chordsOnly && opts.sheetView === 'lead';
    var mine = myInstrument(), ins = violin ? {...INSTR.concert,range:[55,93]} : INSTR[opts.instr];
    if (mine) ins = {...ins, range: rangeOf(mine, opts.noteRange), center: profileOf(mine).center || ins.center};
    var writtenKey = shiftKey(concertKey, ins.letters, ins.semis);
    var cs = shiftBetween(t.key, concertKey), ws = shiftBetween(t.key, writtenKey);
    var cFlat = keySig(concertKey) < 0, wFlat = keySig(writtenKey) < 0;
    function shifted(list, sh, flat) {
      return list.map(function (e) { return { start: e.start, dur: e.dur, src: e.src, p: e.p ? shiftPitch(e.p, sh.letters, sh.semis, flat) : null }; });
    }
    // Octaves to move the melody before the octave setting: centered on `center`, or left where it is in the score.
    function baseOctave(out, center) {
      if (opts.mode === 'score') return 0;
      var w = 0, sum = 0;
      out.forEach(function (e) { if (e.p) { sum += e.p.midi * e.dur; w += e.dur; } });
      return w ? Math.round((center - sum / w) / 12) : 0;
    }
    // Keep the lowest and highest note inside the instrument's range: clamp `want` to the octaves that fit.
    function fitOctave(out, want, range) {
      if (!range) return want;
      var lo = Infinity, hi = -Infinity;
      out.forEach(function (e) { if (e.p) { lo = Math.min(lo, e.p.midi); hi = Math.max(hi, e.p.midi); } });
      if (lo > hi) return want;
      var kLo = Math.ceil((range[0] - lo) / 12), kHi = Math.floor((range[1] - hi) / 12);
      if (kLo > kHi) return Math.round(((range[0] + range[1]) / 2 - (lo + hi) / 2) / 12);   // wider than the horn: best effort
      return Math.max(kLo, Math.min(kHi, want));
    }
    function octaves(out, k) {
      if (k) out.forEach(function (e) { if (e.p) e.p = pitch(e.p.dia + 7 * k, e.p.a); });
      return out;
    }
    var cOut = shifted(ev, cs, cFlat), wOut = shifted(ev, ws, wFlat);
    var cBase = baseOctave(cOut, ins.sound), wBase = baseOctave(wOut, ins.center);
    var wWant = wBase + opts.octave, wK = fitOctave(wOut, wWant, ins.range);
    // The sounding line follows the written one, so what you hear is what the sheet shows.
    var cK = ins.range ? wK + (ws.semis - cs.semis - ins.semis) / 12 : cBase + opts.octave;
    octaves(cOut, cK); octaves(wOut, wK);
    // A tune wider than the instrument: move parts of it by an octave, changing at rests and long notes where it can.
    var notesMoved = 0;
    if (mine && opts.fitNotes !== false && opts.mode !== 'score') {
      var at = [];
      wOut.forEach(function (e, i) { if (e.p) at.push(i); });
      var moves = fitPhrases(at.map(function (i) { return { start: wOut[i].start, dur: wOut[i].dur, midi: wOut[i].p.midi }; }), ins.range);
      notesMoved = movedCount(moves);
      moves.forEach(function (k, n) { if (k) [cOut[at[n]], wOut[at[n]]].forEach(function (e) { e.p = pitch(e.p.dia + 7 * k, e.p.a); }); });
    }
    // Both staves on one violin staff: the bass line joins the melody before anything is drawn, fingered or played.
    const both = violin && violinStyle() === 'both' ? condense(wOut, t.staves.bass.events.map(function (e) {
      return { start: e.start, dur: e.dur, bar: barAtTime(e.start).bar, p: shiftPitch(e.ps[0], ws.letters, ws.semis, wFlat) };
    }), window.FakeBookMelody, function (p, midi) { return pitch(p.dia + 7 * Math.round((midi - p.midi) / 12), p.a); }, opts.vPos) : null;
    if (both) {
      ev = wOut = both.events;
      cOut = wOut.map(function (e) { return Object.assign({}, e); });
    }
    // Store staff steps and alterations relative to the key, so edits transpose.
    const baseNotes=wOut.map(e=>e.p), pitchKeys=[];
    const variant=opts.mode==='score'?['original','written']:[opts.melody,opts.rhythm];
    if (both) variant.push('both');
    const signature=keySig(writtenKey);
    wOut.forEach((event,i)=>{
      if(!event.p)return;
      const key=JSON.stringify([t.id,...variant,i,event.start,ev[i].p.midi]);
      pitchKeys[i]=key;
      const change=opts.pitchEdits[key];
      if(!change)return;
      const dia=event.p.dia+change.steps;
      const edited=pitch(dia,Math.max(-2,Math.min(2,keyAcc(signature,mod(dia,7))+change.alter)));
      const sound=cOut[i].p;
      cOut[i].p=shiftPitch(sound,change.steps,edited.midi-event.p.midi,cFlat);
      event.p=edited;
    });
    var octaveShift = wK - wBase;                 // octaves from the original, for the second voice
    var octaveLimited = !!ins.range && wK !== wWant, octaveOut = 0;
    if (ins.range) wOut.forEach(function (e) { if (e.p && (e.p.midi < ins.range[0] || e.p.midi > ins.range[1])) octaveOut++; });
    var savedEdits = opts.chordEdits && opts.chordEdits[t.id] || {}, edits = {};
    Object.keys(savedEdits).forEach(function (bar) {
      var edit = savedEdits[bar];
      if (Number(bar) < 1 || Number(bar) > t.bars) return;
      try {
        edits[bar] = { key: parseKey(edit.key, t.key.minor), chords: parseChordBar(edit.text, t, Number(bar)) };
      } catch (err) { /* A library update may change measure lengths. */ }
    });
    // The whole-tune plan works around the student's own bars and a written bass line that will be heard.
    var around = { locked: {}, bass: t.staves.bass && opts.bassLine !== 'band' ? t.staves.bass.events.map(function (e) {
      return { start: e.start, dur: e.dur, pcs: e.ps.map(function (p) { return mod(p.midi, 12); }) };
    }) : null };
    Object.keys(edits).forEach(function (bar) { around.locked[bar] = edits[bar].chords.map(function (c) { return shiftChord(c, edits[bar].key, t.key); }); });
    var baseChords = harmonize(t, opts, around).filter(function (c) {
      return !edits[c.bar];
    });
    function moveChords(key) {
      var chords = baseChords.map(function (c) { return shiftChord(c, t.key, key); });
      Object.keys(edits).forEach(function (bar) {
        var edit = edits[bar];
        edit.chords.forEach(function (c) { chords.push(shiftChord(c, edit.key, key)); });
      });
      return chords.sort(function (a, b) { return a.start - b.start; });
    }
    view = {
      baseNotes,pitchKeys,around,reharm: planReharm(t, opts, around).changes,concertKey: concertKey, writtenKey: writtenKey, editedBars: new Set(Object.keys(edits).map(Number)),
      concert: cOut,
      written: wOut,
      octaveLimited: octaveLimited, octaveOut: octaveOut, notesMoved: notesMoved,
      concertChords: moveChords(concertKey),
      writtenChords: moveChords(writtenKey)
    };
    const trebleEdits=new Map();
    if(t.staves.treble)wOut.forEach((n,i)=>{if(n.p && n.p!==baseNotes[i])trebleEdits.set(n.start,i);});
    if (t.staves.treble) view.treble = t.staves.treble.map(function (e) {
      var ps = e.ps.map(function (p) {
        var q = shiftPitch(p, ws.letters, ws.semis, wFlat);
        return pitch(q.dia + 7 * wK, q.a);
      });
      const i=trebleEdits.get(e.start);
      if(i>=0 && baseNotes[i] && ps.at(-1)?.midi===baseNotes[i].midi)ps[ps.length-1]=wOut[i].p;
      return { start: e.start, dur: e.dur, p: ps[ps.length - 1], ps: ps };
    });
    view.pianoLine = opts.voicing==='melodyTop' && opts.posInst==='piano' && opts.instr==='concert' && opts.sheetView==='lead' && cOut.some(e=>e.p)
      ? pianoFollow(view.concertChords,cOut) : null;
    // Block chords, two-hand ballad and stride: a part for each hand, on two staves.
    if (opts.voicing!=='melodyTop' && SOLO.includes(opts.voicing) && opts.posInst==='piano' && opts.instr==='concert' && opts.sheetView==='lead' && !scoreTiming() && view.concertChords.length)
      view.pianoLine = arrangePiano(opts.voicing,view.concertChords,cOut,t,concertKey);
    if (view.pianoLine) view.voicings = view.pianoLine.voicings; else planVoicings();
    // Chord melody: each grip carries the tune's note on top (the note sounding where the chord starts, else the
    // chord's first melody note), and the planner keeps those grips moving smoothly.
    var melodyTop = opts.guitarMelodyTop && opts.posInst === 'guitar';
    view.guitarGrips = window.FakeBookGuitarVoice && GT ? planGrips(view.concertChords.map(function (c) {
      var g = { rootPC: mod(NAT[c.root.l] + c.root.a, 12), type: chordTypeOf(c), bassPC: c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null };
      if (melodyTop) { var m = melodyUnder(c); if (m != null) g.melody = m; }
      return g;
    }), melodyTop && (!opts.guitarVoice || opts.guitarVoice === 'manual' || opts.guitarVoice === 'tab') ? 'smooth' : opts.guitarVoice || 'manual', { area: gripArea(), GV: window.FakeBookGuitarVoice, GT }) : [];
    // Imported bass-clef staff and tab: concert pitch (they're for piano, bass and guitar), moved with the key.
    view.bass = null; view.bassHorn = null; view.tab = null;
    if (t.staves.bass) {
      var bl = t.staves.bass.events.map(function (e) {
        return { start: e.start, dur: e.dur, ps: e.ps.map(function (p) { return shiftPitch(p, cs.letters, cs.semis, cFlat); }) };
      });
      var bsum = 0, bw = 0;
      bl.forEach(function (e) { e.ps.forEach(function (p) { bsum += p.midi * e.dur; bw += e.dur; }); });
      // Keep it as written unless it would sit far off the bass staff (average below C2 or above E4).
      var bmean = bw ? bsum / bw : 50, bk = 0;
      while (bmean + 12 * bk < 36) bk++;
      while (bmean + 12 * bk > 64) bk--;
      bl.forEach(function (e) { if (bk) e.ps = e.ps.map(function (p) { return pitch(p.dia + 7 * bk, p.a); }); e.p = e.ps[0]; });
      view.bass = bl;
      // The same line written for a treble-clef player (sax, trumpet, flute...): the instrument's transposition and key,
      // then the lowest octave that sits inside its range (and the Octave setting on top, kept inside the range).
      // Drawing only: what you hear still comes from view.bass.
      if (ins.clef === 'treble') {
        var hl = t.staves.bass.events.map(function (e) {
          return { start: e.start, dur: e.dur, ps: e.ps.map(function (p) { return shiftPitch(p, ws.letters, ws.semis, wFlat); }) };
        });
        var hlo = Infinity, hhi = -Infinity;
        hl.forEach(function (e) { e.ps.forEach(function (p) { hlo = Math.min(hlo, p.midi); hhi = Math.max(hhi, p.midi); }); });
        if (hlo <= hhi) {
          var floor = ins.range ? ins.range[0] : 60, hk = Math.ceil((floor - hlo) / 12);
          if (ins.range) hk = Math.max(hk, Math.min(hk + opts.octave, Math.floor((ins.range[1] - hhi) / 12)));
          hl.forEach(function (e) { if (hk) e.ps = e.ps.map(function (p) { return pitch(p.dia + 7 * hk, p.a); }); e.p = e.ps[0]; });
          view.bassHorn = hl;
        }
      }
    }
    if (opts.player==='bass' && opts.bassStudy!=='score' && view.concertChords.length) {
      view.bass=bassStudy(view.concertChords,opts.bassStudy);
      view.bassHorn=null;
    }
    view.scoreBass = view.bass;                    // what the band's bass plays, even while a left hand is drawn on this staff
    var hands = view.pianoLine && view.pianoLine.left ? view.pianoLine : null;
    if (hands) {
      view.bass = hands.left.map(function (h) { return handEvent(h, hands.style === 'block' ? cOut : null); });
      view.bassHorn = null;
    }
    // A second right-hand voice (the figure under a piano melody): written pitch, same key and instrument as the melody.
    view.voice2 = null;
    if (t.staves.voice2) view.voice2 = t.staves.voice2.events.map(function (e) {
      var ps = e.ps.map(function (p) { var q = shiftPitch(p, ws.letters, ws.semis, wFlat); return octaveShift ? pitch(q.dia + 7 * octaveShift, q.a) : q; });
      return { start: e.start, dur: e.dur, ps: ps, p: ps[0] };
    });
    if (hands) view.voice2 = hands.inner.length ? hands.inner.map(function (h) { return handEvent(h); }) : null;
    view.harmony = null;
    if (!view.pianoLine && (opts.theoryInterval === 'thirds' || opts.theoryInterval === 'sixths')) {
      view.voice2 = intervalVoice(wOut, writtenKey, opts.theoryInterval, view.writtenChords);
      view.harmony = intervalVoice(cOut, concertKey, opts.theoryInterval, view.concertChords);
    }
    // Section tags: the score's own, the arrangement plan's while its tab shows, and key changes,
    // spelled in the key the sheet is written in.
    var planned = tabOn() && canArrange() ? tabPlan() : [];
    if (t.keyChanges.length || planned.length || t.planTagged) {
      var secs = Object.assign({}, t.baseSections);
      planned.forEach(function (s) { secs[s.from] = planLabel(s); });
      t.planTagged = planned.length > 0;
      t.keyChanges.forEach(function (kc) {
        var wk = shiftKey(kc.key, ws.letters, ws.semis);
        secs[kc.bar] = (planned.some(function (s) { return s.from === kc.bar; }) ? secs[kc.bar] + ' · ' : '') + 'Key: ' + LETTERS[wk.l] + ACC[wk.a] + (wk.minor ? ' minor' : ' major');
      });
      t.sectionsByBar = secs;
      t.hasSections = Object.keys(secs).length > 0;
    }
    view.tabInfo = null;
    view.tabLines = 6;
    view.tabGrips = null; view.guitarLine = null;
    view.tabOnsets = null; view.tabBaseOnsets = null; view.tabTuning = null; view.tabPinInfo = null; view.tabPositions = null;
    view.tabShift = null; view.tabWant = null; view.tabShort = 0;
    var tabPos = tabPosition(concertKey);
    if (t.staves.tab) {
      view.tab = moveTab(t.staves.tab, cs.semis); view.tabLines = t.staves.tab.lines; view.tabShiftSemis = cs.semis;
      var capo = t.staves.tab.capo || 0;
      var rawTuning = t.staves.tab.tuning || window.FakeBookTab.STANDARD;
      var soundingTuning = capo ? rawTuning.map(function (m) { return m + capo; }) : rawTuning;
      if (tabOn() && window.FakeBookTab && t.staves.tab.lines === 6) {
        var played = view.tab.filter(function (e) { return e.f.length; });
        var tabOnsets = played.map(function (e) {
          return { start: e.start, ms: e.f.map(function (sf) { return soundingTuning[sf[0] - 1] + sf[1]; }) };
        });
        view.tabOnsets = view.tabBaseOnsets = tabOnsets; view.tabTuning = soundingTuning;
        // As written, the imported tab stays put except where a pick or an octave needs it to move.
        var asWritten = tabPos === 'auto';
        if (!asWritten || tabPins().length || tabOctave() || opts.tabAvoid || opts.tabSpan) {
          var rerouted = routeTab(tabOnsets, soundingTuning, tabPos, asWritten ? played.map(function (e) { return e.f; }) : null);
          view.tab = rerouted.res.events;
          if (!asWritten) view.tabInfo = { generated: true, refingered: true, source: 'guitar', dropped: rerouted.res.dropped, total: rerouted.res.total };
        }
      }
      // The imported tab is the authority on how each chord is fingered: diagrams follow it.
      if (window.FakeBookGuitarVoice) view.tabGrips = window.FakeBookGuitarVoice.fromTab(view.concertChords.map(function (c) {
        return { start: c.start, dur: c.dur, rootPC: mod(NAT[c.root.l] + c.root.a, 12), type: chordTypeOf(c), bassPC: c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null };
      }), view.tab, soundingTuning);
    }
    else if (tabOn() && window.FakeBookTab) generateTab(t, cs, cFlat, tabPos);
    view.leftHands = view.tabOnsets ? planHands(view.tab, tabPos) : [];
    view.neckCues = positionCues(view.leftHands);
    view.tabVoices = (view.tab || []).map((e,i) => voiceMap(e,view.tabOnsets?.[i],view.tabTuning));
    if (view.tabOnsets) view.tabPositions = window.FakeBookTab.keyPositions(view.tabOnsets, keyPc(concertKey), { tuning: view.tabTuning });
    const scope = [t.id,opts.key,opts.octave,opts.melody,opts.rhythm].join('|');
    if (scope!==violinScope) { violinCursor=0; violinPins={}; violinScope=scope; }
    view.violin = violin ? violinGuide(view.concert,window.FakeBookMelody,opts.vPos,opts.vOpen,violinPins,both ? cOut.map(e=>e.under?.keys) : []) : null;
    if (view.violin && violinStyle()!=='melody') {
      if (both) pairStops(view.violin,view.concert,both,window.FakeBookMelody);
      else arrangeViolin(view.violin,view.concert,view.concertChords,concertKey,violinStyle(),window.FakeBookMelody);
      view.voice2=null;
      view.harmony=view.concert.map((e,i)=>({p:view.violin.byIndex[i]?.lower?.p}));
    }
    view.pos = null;
    if (posOn() && window.FakeBookPosition) {
      var pm = [];
      view.concert.forEach(function (e) {
        if (!e.p) return;
        var pbar = e.start < 0 ? 0 : Math.floor(e.start / t.M + EPS) + 1;
        if (t.scoreBars) {
          var sbar = t.scoreBars.filter(function (x) { return e.start >= x.start - EPS && e.start < x.start + x.len - EPS; })[0];
          if (sbar) pbar = sbar.bar;
        }
        pm.push({ bar: pbar, midi: e.p.midi, name: noteName(e.p) });
      });
      view.pos = window.FakeBookPosition.plan(opts.posInst, pm,
        opts.posInst === 'violin' || opts.tabPos === 'reroute' ? 'auto' : (opts.tabPos || 'auto'),
        view.violin?.steps.map(s=>s.spot));
    }
    var chart = opts.saxFingers && chartId() !== 'sax';
    view.fingers = chart ? planFor(view.written) : null;
    view.bassFingers = chart && chartId() === 'bass' && view.bass ? planFor(view.bass) : null;
    markLine();
  }
  // Melody + bass line needs a bass line: a tune without one shows its melody, and the choice waits for a tune that has one.
  // One moment of a piano hand, spelled for the staff. A left hand doubling the tune is spelled like the tune.
  function handEvent(h, tuneNotes) {
    var c = view.concertChords[h.ci], e = tuneNotes && tuneNotes.find(function (x) { return x.p && near(x.start, h.start); });
    var ps = e ? [pitch(e.p.dia - 7, e.p.a)] : h.notes.map(function (m) { return handPitch(c, m); });
    return { start: h.start, dur: h.dur, ps: ps, p: ps[0] };
  }
  // The staff is for reading at the keyboard: a double flat or sharp is written as the plain key it is.
  function handPitch(c, m) {
    var p = c && chordPitch(c, m);
    return p && Math.abs(p.a) < 2 ? p : respell(m, keySig(view.concertKey) < 0);
  }
  function violinStyle() { return opts.vStyle === 'both' && !tune.staves.bass ? 'melody' : opts.vStyle; }
  // Finger positions: one small fingerboard per measure under the staff, in place of tab.
  function posOn() { return !!opts.showPos && opts.posInst !== 'piano' && !tune.chordsOnly && opts.sheetView !== 'drums'; }
  // Imported charts default to tab. The written chord view only defaults to tab if the source has it.
  function tabOn() {
    if (opts.showTab != null) return !!opts.showTab;
    return !!(tune && tune.raw.imported && (tune.staves.tab || tune.staves.gtr || !showTrebleChords()));
  }
  // Lyrics: sung words aligned to each melody note under the staff.
  function hasLyrics() { return !!(tune && tune.lyrics && tune.lyrics.verses && tune.lyrics.verses.length && !tune.chordsOnly); }
  function lyricsOn() { return opts.showLyrics !== false && hasLyrics() && opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement'; }

  // Tab for a song that came without any: the guitar part's own notes, or else an arrangement of the
  // melody (Tab style: melody alone, over a bass line, or chord melody), fingered by FakeBookTab
  // (fewest hand shifts, or near the chosen position) around the player's pinned fingerings.
  function generateTab(t, cs, cFlat, position) {
    var onsets = [], byStart = {}, source;
    var at = function (start) {
      var k = start.toFixed(3);
      if (!byStart[k]) { byStart[k] = { start: start, ms: [], mel: null, low: [] }; onsets.push(byStart[k]); }
      return byStart[k];
    };
    if (t.staves.gtr) {
      source = 'guitar';
      t.staves.gtr.events.forEach(function (e) {
        var o = at(e.start);
        e.ps.forEach(function (p) { o.ms.push(shiftPitch(p, cs.letters, cs.semis, cFlat).midi + t.staves.gtr.written); });
      });
      onsets.forEach(function (o) { o.ms.sort(function (a, b) { return b - a; }); });
    } else {
      source = 'arrangement';
      var chords = view.concertChords.map(function (c) {
        return { start: c.start, dur: c.dur, rootPC: mod(NAT[c.root.l] + c.root.a, 12), bassPC: c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null, type: chordTypeOf(c) };
      });
      if (tabSections().some(function (s) { return GREATS.includes(s.style || tabStyle()); }))
        jazzChords(view.concertChords, view.concertKey, view.concert).forEach(function (j, i) { chords[i].jazz = j; });
      var lines = tabLines();
      // The bass: the score's bass line, else (when asked for) each chord's root on the low strings.
      var bass = lines.bass.length ? lines.bass : chords.map(function (c) {
        return { start: c.start, bar: barAtTime(c.start).bar, midi: 40 + mod((c.bassPC === null ? c.rootPC : c.bassPC) - 4, 12) };
      });
      onsets = arrangeOnsets({ melody: lines.melody, bass: bass, chords: chords, sections: tabSections(), style: tabStyle(), position: position, meter: t.meter,
        barStart: function (bar) { var sb = t.scoreBars && t.scoreBars.filter(function (x) { return x.bar === bar; })[0]; return sb ? sb.start : (bar - 1) * t.M; },
        fits: function (a, b) { return window.FakeBookTab.choices({ ms: [a, b] }, { maxFret: 22 }).some(function (c) { return c.notes === 2; }); } });
    }
    onsets.sort(function (a, b) { return a.start - b.start; });
    view.tabBaseOnsets = onsets; view.tabTuning = window.FakeBookTab.STANDARD;
    var routed = routeTab(onsets, window.FakeBookTab.STANDARD, position, null);
    // A planned grip that came through as planned keeps its fingers and rings until the hand lets go.
    view.tab = routed.res.events.map(function (e, i) {
      var o = view.tabOnsets[i];
      return o && o.grip && window.FakeBookTab.key(o.grip) === window.FakeBookTab.key(e.f) ? Object.assign({}, e, { fingers: o.fingers, hold: o.hold }) : e;
    });
    view.tabInfo = { generated: true, source: source, style: source === 'arrangement' ? tabStyle() : null, dropped: routed.res.dropped, total: routed.res.total };
    if (soloTab()) followSolo();
    view.guitarLine = guitarLine();
    if (source === 'arrangement') view.tabInfo.check = checkTab({ melody: lines.melody, bass: lines.bass, tab: view.tab, tuning: view.tabTuning, sections: tabSections(), style: tabStyle() });
  }
  function gripArea() { return opts.guitarArea === 'auto' || opts.guitarArea == null ? 'auto' : Number(opts.guitarArea); }
  // Solo guitar on the sheet: the chord diagrams show the grips the tab plays.
  function soloTab() { return !!(view && view.tabInfo && view.tabInfo.source === 'arrangement' && ['solo', 'wes', 'wesArc', 'evans'].includes(tabStyle())); }
  function followSolo() {
    view.concertChords.forEach(function (c, ci) {
      var e = view.tab.find(function (x) { return near(x.start, c.start); });
      if (!e || e.f.length < 3) return;
      var frets = [null, null, null, null, null, null];
      e.f.forEach(function (sf) { frets[6 - sf[0]] = sf[1]; });
      var hand = holdGrip(frets);
      if (hand && e.fingers) hand = Object.assign({}, hand, { fingers: frets.map(function (f, s) { return f === null ? null : f ? e.fingers[6 - s] : 0; }) });
      view.guitarGrips[ci] = { frets: frets, notes: window.FakeBookGuitarVoice.pitches(frets), hand: hand, source: 'solo', style: tabStyle() };
    });
  }
  // What the worked-out tab sounds like: each string's note with how long it rings, and which band parts it replaces.
  function guitarLine() {
    var tuneEnd = tune.len, next = {}, out = [];
    var styleAt = function (start) {
      var bar = barAtTime(start).bar, s = tabPlan().find(function (x) { return bar <= x.to; });
      return view.tabInfo.source === 'guitar' ? 'solo' : s && s.style || tabStyle();
    };
    for (var i = view.tab.length - 1; i >= 0; i--) {
      var e = view.tab[i], m = view.concert.find(function (x) { return x.p && near(x.start, e.start); }), c = chordAt(view.concertChords, Math.max(0, e.start));
      var rest = e.hold !== undefined ? e.hold : c ? c.start + c.dur : tuneEnd;
      var notes = e.f.map(function (sf) {
        var end = Math.min(next[sf[0]] === undefined ? tuneEnd : next[sf[0]], Math.max(rest, e.start + .25), e.start + 6);
        next[sf[0]] = e.start;
        return { string: sf[0], midi: view.tabTuning[sf[0] - 1] + sf[1] - 12, end: end };
      }).sort(function (a, b) { return a.midi - b.midi; });
      var top = notes[notes.length - 1], tuneNote = m && top && mod(top.midi - m.p.midi, 12) === 0 ? top : null;
      if (tuneNote) tuneNote.end = Math.min(tuneNote.end, e.start + m.dur);
      // A solo built in stages changes texture inside one style: the band keeps playing chords until the guitar takes them over.
      var stage = (view.tabOnsets[i] || {}).stage;
      out.unshift({ start: e.start, tune: tuneNote, under: notes.filter(function (n) { return n !== tuneNote; }), style: stage === 'single' ? 'melody' : stage === 'octaves' ? 'wesOctaves' : stage ? 'wes' : styleAt(e.start) });
    }
    return out;
  }
  // Play uses the tab: only a tab worked out from the lead sheet, and only while it is on the sheet.
  function tabSounds() { return !!(opts.tabSound && view && view.guitarLine && tabOn() && opts.sheetView === 'lead' && !scoreTiming()); }
  var OWN_CHORDS = ['solo', 'chord', 'triads', 'jazz', 'fingerstyle', 'classical', 'travis', 'wes', 'evans'], OWN_BASS = ['solo', 'chord', 'bass', 'lower', 'fingerstyle', 'classical', 'travis'];
  // The score's two lines at concert pitch, with the bar each note is in: what an arrangement works from.
  function tabLines() {
    var note = function (start, midi, dur) { return { start: start, midi: midi, dur: dur, bar: barAtTime(start).bar }; };
    return { melody: view.concert.filter(function (e) { return e.p; }).map(function (e) { return note(e.start, e.p.midi, e.dur); }),
      bass: (view.scoreBass || []).map(function (e) { return note(e.start, e.ps[0].midi); }) };
  }
  // The arrangement plan for this tune (empty until the player makes one), and the sections to arrange.
  function tabPlan() { return tune ? cleanPlan(opts.tabPlan && opts.tabPlan[opts.tune], tune.bars) : []; }
  // Only a tab worked out here can be planned; an imported tab or guitar part is already an arrangement.
  function canArrange() { return !!tune && !tune.staves.tab && !tune.staves.gtr && !tune.chordsOnly; }
  // later: redraw after a moment. A text box saves as it loses focus, often to a click on a button that a redraw would replace.
  var planTimer = 0;
  function setTabPlan(plan, later) {
    var all = Object.assign({}, opts.tabPlan || {});
    if (plan.length) all[opts.tune] = plan; else delete all[opts.tune];
    opts.tabPlan = all;
    save();
    clearTimeout(planTimer);
    if (later) planTimer = setTimeout(refresh, 250); else refresh();
  }
  function tabSections() { var plan = tabPlan(); return plan.length ? plan : cleanPlan([{ from: 1 }], tune.bars); }
  /* ---- Plan the arrangement: the tune cut into sections, each with its own way of being played.
     tab-arrange.mjs owns the plan and does the arranging; this only draws it. ---- */
  var PLAN_NAMES = { melody: 'Melody', bass: 'Melody + bass', lower: 'Bass line only', chord: 'Melody + bass + inner notes', solo: 'Solo guitar', doubles: 'Double stops', triads: 'Triads',
    fingerstyle: 'Fingerstyle', classical: 'Classical', jazz: 'Jazz', travis: 'Travis picking',
    wes: 'Wes: block chords', wesOctaves: 'Wes: octaves', wesArc: 'Wes: whole solo', evans: 'Bill Evans on guitar' };
  var planAt = 0, planTune = null, planSize = 4;
  // "What's happening here": the ideas a style named after a player really used in this tune, and the bars to look in.
  function renderIdeas() {
    var box = el('[data-fb-ideas]'), style = tabStyle(), on = tabOn() && opts.sheetView === 'lead' && view && view.tabInfo && view.tabInfo.source === 'arrangement' && GREATS.includes(style);
    if (!box) return;
    box.hidden = !on;
    if (!on) return;
    var esc = MN.escape, evans = style === 'evans', found = ideasIn(style, view.tabOnsets);
    var spell = function (c, notes) { return notes.map(function (m) { return noteName(chordPitch(c, m)); }).join(' '); };
    // The first chord with all four notes, side by side as a pianist holds it, then in the order the guitar has them.
    var example = '';
    if (evans) view.tab.some(function (e, i) {
      var c = view.tabOnsets[i].idea === 'rootless' && e.f.length === 4 && chordAt(view.concertChords, e.start);
      if (!c) return false;
      var low = e.f.map(function (sf) { return view.tabTuning[sf[0] - 1] + sf[1] - 12; }).sort(function (a, b) { return a - b; });
      if (low.some(function (m) { return mod(m, 12) === mod(NAT[c.root.l] + c.root.a, 12); })) return false;   // the tune itself is on the root here
      var close = [low[0]].concat(low.slice(1).map(function (m) { return low[0] + mod(m - low[0], 12); })).sort(function (a, b) { return a - b; });
      example = ' ' + chordName(c) + ' in bar ' + barAtTime(e.start).bar + ': ' + spell(c, close) + ' on piano, ' + spell(c, low) + ' from the lowest string up.';
      return true;
    });
    el('[data-ideas-title]').textContent = evans ? 'Bill Evans’s ideas in this tab' : 'Wes Montgomery’s ideas in this tab';
    el('[data-ideas-body]').innerHTML = '<ul>' + found.map(function (x) {
      var bars = Array.from(new Set(x.starts.map(function (s) { return barAtTime(s).bar; }))), some = bars.slice(0, 6);
      var whereIs = function (list) { var n = list.filter(Boolean); return [n.length < list.length ? 'Pickup' : '', n.length ? (n.length === 1 ? 'bar ' : 'bars ') + n.join(', ') : ''].filter(Boolean).join(', ').replace(/^b/, 'B'); };
      return '<li><b>' + esc(x.name) + '</b> <span>' + whereIs(some) + (bars.length > 6 ? ' and more' : '') + '</span><br>' + esc(x.why + (x.idea === 'rootless' ? example : '')) + '</li>';
    }).join('') + '</ul><p>This applies his techniques to the tune. It is not a transcription of a recording.</p>';
  }
  function planLabel(s) { return s.name + ' · ' + PLAN_NAMES[s.style || tabStyle()]; }
  function planBars(s) { return s.from === s.to ? 'Bar ' + s.from : 'Bars ' + s.from + '–' + s.to; }
  function renderPlan() {
    var box = el('[data-fb-plan]');
    if (!box) return;
    var check = view && view.tabInfo && view.tabInfo.check;
    box.hidden = !tabOn() || !check || opts.sheetView !== 'lead';
    if (box.hidden) return;
    if (planTune !== opts.tune) { planTune = opts.tune; planAt = 0; }
    var esc = MN.escape, plan = tabPlan(), missing = check.flatMap(function (c) { return c.missing; });
    var played = check.reduce(function (n, c) { return n + c.played; }, 0), total = check.reduce(function (n, c) { return n + c.total; }, 0);
    planAt = Math.min(planAt, Math.max(0, plan.length - 1));
    var tally = el('[data-plan-tally]');
    tally.textContent = missing.length ? missing.length + ' of ' + total + ' planned notes missing' : 'All ' + total + ' planned notes are in the tab';
    tally.classList.toggle('is-warn', missing.length > 0);
    // Keep the reader's place: a control that caused the redraw gets its focus back.
    var focus = document.activeElement && box.contains(document.activeElement) && document.activeElement.getAttribute('data-plan-key');
    var option = function (v, label, now) { return '<option value="' + v + '"' + (String(now) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>'; };
    var button = function (act, label, off) { return '<button type="button" class="fb-tab-pick-act" data-plan-act="' + act + '" data-plan-key="' + act + '"' + (off ? ' disabled' : '') + '>' + label + '</button>'; };
    var html = '<p class="fb-plan-check">' + (missing.length ?
      'These beats lose a note. Press one to see it, then try another octave or a simpler way of playing that section.' :
      'Checked fret by fret: the tab plays ' + played + ' of ' + total + ' notes these settings ask for. Some are moved by an octave to fit the guitar.') + '</p>';
    if (missing.length) {
      var bars = {};
      missing.forEach(function (m) { (bars[m.bar] = bars[m.bar] || []).push(m.voice); });
      html += '<div class="fb-plan-missing">' + Object.keys(bars).map(function (b) {
        var voices = bars[b], n = voices.length;
        return '<button type="button" class="fb-tab-pick-act" data-plan-bar="' + b + '">Bar ' + b + ': ' + n + ' ' +
          (voices.every(function (v) { return v === voices[0]; }) ? voices[0] + ' ' : '') + 'note' + (n === 1 ? '' : 's') + '</button>';
      }).join('') + '</div>';
    }
    if (!plan.length) {
      html += '<p>Cut the piece into sections, then choose how each one is played: melody alone for a hard passage, melody and bass where it lies well, or only the bass line for a second guitar.</p>' +
        '<div class="fb-plan-row"><label>Section length <select data-plan-size data-plan-key="size">' + [2, 4, 8].map(function (n) { return option(n, n + ' bars', planSize); }).join('') + '</select></label>' +
        button('start', 'Make sections') + '</div>';
    } else {
      var s = plan[planAt], twins = plan.filter(function (x) { return x.name === s.name; }), auto = 'Same as Style menu (' + PLAN_NAMES[tabStyle()] + ')';
      var kind = s.style || tabStyle(), hasMel = kind !== 'lower', hasBass = /^(bass|chord|lower)$/.test(kind);
      html += '<div class="fb-plan-strip" role="group" aria-label="Sections">' + plan.map(function (x, i) {
        var c = check[i], short = c ? c.missing.length : 0;
        return '<button type="button" class="fb-plan-sec' + (x.name === s.name ? ' is-twin' : '') + (x.status ? ' is-' + x.status : '') + '" data-plan-sec="' + i + '" data-plan-key="sec' + i + '" aria-pressed="' + (i === planAt) + '">' +
          '<b>' + esc(x.name) + '</b><span>' + planBars(x) + '</span><small>' + PLAN_NAMES[x.style || tabStyle()] + '</small>' +
          '<small>' + (short ? '⚠ ' + short + ' missing' : x.status === 'ready' ? '✓ Ready' : x.status === 'learning' ? 'Learning' : 'Not started') + '</small></button>';
      }).join('') + '</div>' +
      '<fieldset class="fb-plan-edit"><legend>Section ' + esc(s.name) + ' · ' + planBars(s) + '</legend>' +
      (twins.length > 1 ? '<p>These settings apply to all ' + twins.length + ' sections named ' + esc(s.name) + ' (' + twins.map(planBars).join(', ').toLowerCase() + '). Rename this one to change it alone.</p>' : '') +
      '<div class="fb-plan-row">' +
      '<label>Name <input type="text" maxlength="12" value="' + esc(s.name) + '" data-plan-name data-plan-key="name"></label>' +
      '<label>Plays <select data-plan-set="style" data-plan-key="style">' + option('', auto, s.style) + Object.keys(PLAN_NAMES).map(function (k) { return option(k, PLAN_NAMES[k], s.style); }).join('') + '</select></label>' +
      (hasMel ? '<label>Melody <select data-plan-set="mel" data-plan-key="mel">' + option('auto', 'Auto octave', s.mel) + option('pitch', 'At pitch', s.mel) + option('low', 'Octave lower', s.mel) + '</select></label>' : '') +
      (hasBass ? '<label>Bass <select data-plan-set="bass" data-plan-key="bass">' + option('auto', 'Auto octave', s.bass) + option('pitch', 'At pitch', s.bass) + option('low', 'Octave lower', s.bass) + '</select></label>' : '') +
      '<label>Play near <select data-plan-set="pos" data-plan-key="pos">' + option('auto', 'Same as the whole tab', s.pos) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return option(n, n ? 'Fret ' + n : 'Open position', s.pos); }).join('') + '</select></label>' +
      '<label>Progress <select data-plan-set="status" data-plan-key="status">' + option('', 'Not started', s.status) + option('learning', 'Learning', s.status) + option('ready', 'Ready', s.status) + '</select></label>' +
      '<label class="fb-plan-note">Note for the student <input type="text" maxlength="200" value="' + esc(s.note) + '" data-plan-set="note" data-plan-key="note"></label></div>' +
      '<div class="fb-plan-row">' + button('loop', 'Loop this section') +
      '<label>Split at bar <select data-plan-split data-plan-key="split"' + (s.from === s.to ? ' disabled' : '') + '><option value="">Choose…</option>' +
      Array.from({ length: s.to - s.from }, function (_, i) { return option(s.from + i + 1, String(s.from + i + 1), ''); }).join('') + '</select></label>' +
      button('join', 'Join with next', planAt + 1 >= plan.length) + button('clear', 'Remove plan') + '</div></fieldset>';
    }
    if (planUndo && planUndo.tune === opts.tune) html += '<div class="fb-plan-row">' + button('undo', 'Undo remove') + '</div>';
    el('[data-plan-body]').innerHTML = html;
    var back = focus && box.querySelector('[data-plan-key="' + focus + '"]');
    if (back && !back.disabled) back.focus({ preventScroll: true });
  }
  var planUndo = null;
  function onPlanChange(t) {
    var plan = tabPlan();
    if (t.matches('[data-plan-size]')) { planSize = Number(t.value); return true; }
    if (!plan.length) return false;
    if (t.matches('[data-plan-name]')) {
      if (!t.value.trim()) { t.value = plan[planAt].name; return true; }
      setTabPlan(renameSection(plan, planAt, t.value), true); return true;
    }
    if (t.matches('[data-plan-split]')) { if (t.value) setTabPlan(splitSection(plan, planAt, Number(t.value))); return true; }
    var key = t.getAttribute('data-plan-set');
    if (!key) return false;
    var patch = {}; patch[key] = key === 'pos' && t.value !== 'auto' ? Number(t.value) : t.value;
    setTabPlan(editSection(plan, planAt, patch), key === 'note');
    return true;
  }
  function onPlanClick(t) {
    var sec = t.closest('[data-plan-sec]'), bar = t.closest('[data-plan-bar]'), act = t.closest('[data-plan-act]');
    if (sec) { planAt = Number(sec.getAttribute('data-plan-sec')); renderPlan(); return true; }
    if (bar) {
      var n = Number(bar.getAttribute('data-plan-bar'));
      var i = tabPlan().findIndex(function (s) { return n <= s.to; });
      if (i >= 0) { planAt = i; renderPlan(); }
      if (barEls[n]) barEls[n].scrollIntoView({ block: 'center', inline: 'nearest' });
      return true;
    }
    if (!act) return false;
    var plan = tabPlan(), what = act.getAttribute('data-plan-act');
    if (what === 'start') {
      var lines = tabLines(), at = function (n) { return { bar: n.bar, at: n.start - barAtTime(n.start).from, midi: n.midi }; };
      planUndo = null; planAt = 0;
      setTabPlan(suggestPlan(lines.melody.concat(lines.bass).map(at), tune.bars, planSize));
      var first = el('[data-plan-key="sec0"]'); if (first) first.focus({ preventScroll: true });
    } else if (what === 'join') setTabPlan(joinSection(plan, planAt));
    else if (what === 'clear') { planUndo = { tune: opts.tune, plan: plan }; setTabPlan([]); }
    else if (what === 'undo') { var u = planUndo; planUndo = null; setTabPlan(u.plan); }
    else if (what === 'loop') {
      startBar = 0; opts.from = plan[planAt].from; opts.to = plan[planAt].to; opts.loop = true;
      syncControls(); paintLoop(); save(); respin();
      el('[data-fb-live]').textContent = 'Looping ' + planBars(plan[planAt]).toLowerCase() + '.';
    }
    return true;
  }
  // Tab style for a worked-out arrangement: the melody over the score's bass line when it has one.
  function tabStyle() { return Object.hasOwn(styleTips, opts.tabStyle) || /^(melody|bass|chord)$/.test(opts.tabStyle) ? opts.tabStyle : (view && view.scoreBass ? 'bass' : 'melody'); }

  /* ---- Fingering picks: the player pins tab columns to fingerings of their choice. Pins are kept per
     tune, by beat, with the pitches they played, so they follow the tune into another key. */
  function tabPins() { return (tune && opts.tabPins && opts.tabPins[opts.tune]) || []; }
  function setTabPins(list) {
    var all = Object.assign({}, opts.tabPins || {});
    if (list.length) all[opts.tune] = list; else delete all[opts.tune];
    opts.tabPins = all;
  }
  /* Plans a tab around the pins. original: an imported tab's fingerings, kept wherever the pins allow;
     otherwise the plain plan is the one kept, so a pin only moves the notes it has to. */
  // Octaves come first (Tab octave, then each pick's own octave over its scope); the shifted onsets are
  // what gets fingered and what the chooser offers. Sets view.tabOnsets / tabShift / tabWant / tabShort / tabPinInfo.
  function tabConstraints(position, tuning) {
    var lock = opts.tabLock && typeof position === 'number';
    return { tuning, maxFret: 22, position: position === 'reroute' ? 'auto' : position,
      lock, span: opts.tabSpan || (lock ? 4 : undefined), avoidOpen: opts.tabAvoid };
  }
  function routeTab(onsets, tuning, position, original) {
    var FT = window.FakeBookTab, pins = tabPins();
    var oct = FT.shiftOctaves(onsets, { octave: tabOctave(), pins: pins, spanOf: barSpanAt });
    onsets = oct.onsets;
    var base = tabConstraints(position, tuning);
    onsets = onsets.map(function (o) {
      var pos = o.near === undefined ? position : o.near;
      return o.style === 'chord' && pos >= 3 ? FT.positionChord(o, pos, base) : o;
    });
    // A section's own hand position, unless a pinned fingering says otherwise.
    var near = onsets.map(function (o) { return o.near; });
    base.near = near;
    view.tabOnsets = onsets; view.tabShift = oct.shift; view.tabWant = oct.want; view.tabShort = oct.short;
    // An imported fingering is only worth keeping where its notes are still the ones played.
    if (original) original = original.map(function (f, t) { return oct.shift[t] ? null : f; });

    var keep = original, res = null, info = null;
    // Solo guitar arrives with its grips chosen; they stand unless an octave, a pin or a limit on the hand moves them.
    var planned = !keep && onsets.some(function (o) { return o.grip; });
    if (!keep) {
      res = FT.plan(onsets, planned ? Object.assign({}, base, { keep: onsets.map(function (o, t) { return o.grip && !oct.shift[t] ? o.grip : null; }), stick: 8 }) : base);
      if (!pins.length) return { res: res, pins: null };
      keep = res.events.map(function (e) { return e.f; });
    }
    if (pins.length) info = FT.resolvePins(onsets, pins, { tuning: tuning, maxFret: 22, spanOf: barSpanAt, keep: keep });
    res = FT.plan(onsets, Object.assign({}, base, { fixed: info && info.fixed, near: info ? near.map(function (p, t) { return info.near[t] === undefined ? p : info.near[t]; }) : near, keep: keep, stick: original ? 1 : 0.3 }));
    view.tabPinInfo = info;
    return { res: res, pins: info };
  }
  function tabOctave() { var k = Number(opts.tabOctave) || 0; return Math.max(-1, Math.min(2, k)); }
  var OCT_MARK = { '-2': '15mb', '-1': '8vb', '1': '8va', '2': '15ma', '3': '22ma' };
  function octaveWords(k) { return k > 0 ? (k === 1 ? 'an octave higher' : k + ' octaves higher') : k < 0 ? (k === -1 ? 'an octave lower' : -k + ' octaves lower') : 'as written'; }
  // "Play near" moves with the key: a position chosen in G is the same shape two frets higher in A.
  function tabPosition(concertKey) {
    var p = opts.tabPos;
    if (p === undefined || p === null || p === 'auto' || p === 'reroute') return p || 'auto';
    p = Number(p);
    if (opts.tabPosKey !== null && opts.tabPosKey !== undefined && concertKey) {
      p += mod(keyPc(concertKey) - opts.tabPosKey + 6, 12) - 6;
      if (p < 0) p += 12; else if (p > 12) p -= 12;
    }
    return p;
  }
  // The bar holding a moment of the tune: { bar, from, to } (bar 0 = the pickup).
  function barSpanAt(start) { var b = barAtTime(start); return [b.from, b.to]; }
  function barAtTime(start) {
    var t = tune;
    if (t.scoreBars) {
      var sb = t.scoreBars.filter(function (x) { return start >= x.start - EPS && start < x.start + x.len - EPS; })[0];
      if (sb) return { bar: sb.bar, from: sb.start, to: sb.start + sb.len };
    }
    if (start < 0) return { bar: 0, from: -t.M, to: 0 };                   // count the pickup as the end of a full bar
    var b = Math.floor(start / t.M + EPS);
    return { bar: b + 1, from: b * t.M, to: (b + 1) * t.M };
  }

  // Tab in another key: each note keeps its string if the new fret fits, else moves to the nearest string that has it.
  function moveTab(T, semis) {
    var n = T.lines, capo = T.capo || 0, maxFret = Math.max(12, 22 - capo);
    return T.events.map(function (e) {
      if (!semis) return { start: e.start, dur: e.dur, f: e.f };
      var used = {}, f = [];
      e.f.forEach(function (sf) {
        var midi = T.tuning[sf[0] - 1] + sf[1] + semis, best = null;
        for (var s = 1; s <= n; s++) {
          if (used[s]) continue;
          var fr = midi - T.tuning[s - 1];
          if (fr < 0 || fr > maxFret) continue;
          var cost = Math.abs(fr - sf[1]) + 2 * Math.abs(s - sf[0]);
          if (!best || cost < best.c) best = { s: s, fr: fr, c: cost };
        }
        if (best) { used[best.s] = true; f.push([best.s, best.fr]); }
      });
      return { start: e.start, dur: e.dur, f: f };
    });
  }

  var sheetEl = root.querySelector('[data-fb-sheet]');
  var nowEls = new Set(), nowBarEl = null, barEls = {}, shapeEls = [];
  var highlightSelectors = [
    '.fb-n[data-idx], .fb-sx:not(.fb-sxb)[data-idx], .fb-lyr[data-lyr-idx]',
    '.fb-sxb[data-idx], .fb-bn[data-idx]', '.fb-v2n[data-idx]', '.fb-tn[data-idx]'
  ];
  var highlightNodes = [];

  function indexHighlights() {
    highlightNodes = highlightSelectors.map(function (selector) {
      var nodesByNote = new Map();
      sheetEl.querySelectorAll(selector).forEach(function (node) {
        var lyrics = node.getAttribute('data-lyr-idx');
        var indices = lyrics ? lyrics.split(/\s+/) : [node.getAttribute('data-idx')];
        indices.forEach(function (index) {
          var key = Number(index);
          if (!nodesByNote.has(key)) nodesByNote.set(key, []);
          nodesByNote.get(key).push(node);
        });
      });
      return nodesByNote;
    });
  }
  function txt(x, y, s, cls, extra) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + cls + '"' + (extra || '') + '>' + MN.escape(s) + '</text>'; }
  function line(x1, y1, x2, y2, w, cls) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="currentColor" stroke-width="' + w + '"' + (cls ? ' class="' + cls + '"' : '') + '/>'; }
  function beatCountLabels(out, xAt, y, beats, extraClass, positions, pieces, edges, space = 10, offset = 0) {
    var syllables = ['', 'e', '&', 'a'];
    var qs = positions ? positions.map(function (p) { return Math.round(p * 4); }) : Array.from({ length: beats * 4 }, function (_, i) { return i; });
    // A tied continuation is still counted. Include both ends even when the selected count
    // resolution would normally omit that subdivision, then join their count syllables below.
    (pieces || []).forEach(function (pc) { if (pc.p && (pc.tie || pc.tieFrom)) qs.push(Math.round(pc.rel * 4)); });
    qs = qs.filter(function (q, i) { return q >= 0 && q < beats * 4 && qs.indexOf(q) === i; }).sort(function (a, b) { return a - b; });
    qs.forEach(function (q, i) {
      var beat = Math.floor(q / 4) + 1 + offset;
      const x = xAt(q / 4), main = q % 4 === 0;
      const gap = Math.min(...[qs[i-1], qs[i+1]].filter(v=>v!=null).map(v=>Math.abs(xAt(v/4)-x)));
      const size = Math.min(space * (main ? 1.1 : .88), gap * 1.35);
      out.push(txt(x, y, main ? String(beat) : syllables[q % 4], 'fb-beat-count ' + (extraClass || '') + (main ? (beat === 1 ? ' fb-pulse-number fb-downbeat' : ' fb-pulse-number') : ' fb-subdivision'), ' style="font-size:'+size+'px" text-anchor="middle"'));
    });
    (pieces || []).forEach(function (pc, i) {
      if (!pc.p || !pc.tie) return;
      var next = pieces.slice(i + 1).filter(function (candidate) { return candidate.p && candidate.idx === pc.idx && candidate.tieFrom; })[0];
      // With no later piece in this bar the note is tied over the barline: run the arc to the bar's right edge
      // so it meets the continuation arc that starts the next bar.
      var x1 = xAt(pc.rel), x2 = next ? xAt(next.rel) : edges ? edges.right : xAt(Math.min(beats, pc.rel + Math.max(0.35, (beats - pc.rel) * 0.75)));
      if (x2 <= x1 + 2) return;
      out.push('<path class="fb-count-tie" d="M' + (x1 + 3).toFixed(1) + ' ' + (y + 3).toFixed(1) + ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + (y + 7).toFixed(1) + ' ' + (x2 - 3).toFixed(1) + ' ' + (y + 3).toFixed(1) + '"/>');
    });
    (pieces || []).forEach(function (pc, i) {
      if (!pc.p || !pc.tieFrom) return;
      var previous = pieces.slice(0, i).some(function (candidate) { return candidate.p && candidate.idx === pc.idx && candidate.tie; });
      if (previous) return;
      var x2 = xAt(pc.rel), gap = Math.max(8, Math.abs(xAt(pc.rel + 0.35) - x2));
      var xs = edges ? Math.min(edges.left, x2 - 8) : x2 - gap;
      out.push('<path class="fb-count-tie is-continuation" d="M' + xs.toFixed(1) + ' ' + (y + 3).toFixed(1) + ' Q' + ((xs + x2) / 2).toFixed(1) + ' ' + (y + 7).toFixed(1) + ' ' + (x2 - 3).toFixed(1) + ' ' + (y + 3).toFixed(1) + '"/>');
    });
  }
  function beatGridPositions(mode, beats) {
    if (mode === 'quarter') return Array.from({ length: beats }, function (_, i) { return i; });
    if (mode === 'eighth') return Array.from({ length: beats * 2 }, function (_, i) { return i / 2; });
    return null;
  }

  function renderDrumBarNotes(out, bx, bw, staffTop, SP, drumSet, M, barNum) {
    var pad = 14;
    var usableW = bw - pad * 2;
    var xAt = function (bt) { return bx + pad + (bt / M) * usableW; };
    var hands = [];
    var feet = [];

    var dRows = DRUMS[drumSet] || DRUMS.swing || [];
    dRows.forEach(function (row) {
      var inst = row[0];
      for (var i = 1; i < row.length; i++) {
        var bt = row[i][0];
        if (bt >= M - EPS) continue;
        var x = xAt(bt);
        if (inst === 'ride') hands.push({ x: x, y: staffTop - 3, head: 'x', bt: bt, inst: 'ride' });
        else if (inst === 'snare') hands.push({ x: x, y: staffTop + 18, head: 'o', bt: bt, inst: 'snare' });
        else if (inst === 'rim') hands.push({ x: x, y: staffTop + 18, head: 'x', bt: bt, inst: 'rim' });
        else if (inst === 'hat') {
          if (drumSet === 'rock' || drumSet === 'twobeat' || drumSet === 'bossa') {
            hands.push({ x: x, y: staffTop, head: 'x', bt: bt, inst: 'hat' });
          } else {
            feet.push({ x: x, y: staffTop + 50, head: 'x', bt: bt, inst: 'hat' });
          }
        }
        else if (inst === 'kick') feet.push({ x: x, y: staffTop + 38, head: 'o', bt: bt, inst: 'kick' });
      }
    });

    if (opts.style === 'bossa') {
      var rimHits = BOSSA_RIM[(barNum - 1) % 2] || [];
      rimHits.forEach(function (bt) {
        if (bt < M - EPS) hands.push({ x: xAt(bt), y: staffTop + 18, head: 'x', bt: bt, inst: 'rim' });
      });
    }

    hands=hands.filter(n=>drumAllowed(opts.drumStudy,n.inst,drumSet,n.bt));
    feet=feet.filter(n=>drumAllowed(opts.drumStudy,n.inst,drumSet,n.bt));
    hands.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    feet.sort(function (a, b) { return a.x - b.x || a.y - b.y; });

    var handGroups = {};
    hands.forEach(function (h) {
      var k = Math.round(h.x);
      handGroups[k] = handGroups[k] || [];
      handGroups[k].push(h);
    });

    var handKeys = Object.keys(handGroups).map(Number).sort(function (a, b) { return a - b; });
    var stemTopY = staffTop - 22;

    handKeys.forEach(function (hx) {
      var list = handGroups[hx];
      if (opts.sticking) {
        const sticking = list.map(n=>n.inst==='rim'||n.inst==='snare'?'L':'R').join('+');
        out.push('<text x="'+hx+'" y="'+(staffTop+65)+'" font-size="12" text-anchor="middle" fill="currentColor">'+sticking+'</text>');
      }
      var maxY = Math.max.apply(null, list.map(function (n) { return n.y; }));
      list.forEach(function (n) {
        if (n.head === 'x') {
          out.push('<path d="M' + (hx - 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + 'L' + (hx + 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'M' + (hx - 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'L' + (hx + 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + '" stroke="#1b1410" stroke-width="1.8" stroke-linecap="round"/>');
        } else {
          out.push('<ellipse cx="' + hx.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" rx="4.5" ry="3.3" transform="rotate(-20 ' + hx.toFixed(1) + ' ' + n.y.toFixed(1) + ')" fill="#1b1410"/>');
        }
      });
      out.push('<line class="fb-drum-stem" x1="' + (hx + 4).toFixed(1) + '" y1="' + maxY.toFixed(1) + '" x2="' + (hx + 4).toFixed(1) + '" y2="' + stemTopY.toFixed(1) + '" stroke="#1b1410" stroke-width="1.4"/>');
    });

    for (var bi = 0; bi < handKeys.length - 1; bi++) {
      var x1 = handKeys[bi], x2 = handKeys[bi + 1];
      if (x2 - x1 < usableW / M * 0.75) {
        out.push('<rect class="fb-drum-beam" x="' + (x1 + 3.5).toFixed(1) + '" y="' + stemTopY.toFixed(1) + '" width="' + (x2 - x1 + 1).toFixed(1) + '" height="3.2" fill="#1b1410"/>');
        bi++;
      }
    }

    var footGroups = {};
    feet.forEach(function (f) {
      var k = Math.round(f.x);
      footGroups[k] = footGroups[k] || [];
      footGroups[k].push(f);
    });
    var footKeys = Object.keys(footGroups).map(Number).sort(function (a, b) { return a - b; });
    var stemBotY = staffTop + 44 + 20;

    footKeys.forEach(function (fx) {
      var list = footGroups[fx];
      var minY = Math.min.apply(null, list.map(function (n) { return n.y; }));
      list.forEach(function (n) {
        if (n.head === 'x') {
          out.push('<path d="M' + (fx - 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + 'L' + (fx + 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'M' + (fx - 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'L' + (fx + 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + '" stroke="#1b1410" stroke-width="1.8" stroke-linecap="round"/>');
        } else {
          out.push('<ellipse cx="' + fx.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" rx="4.5" ry="3.3" transform="rotate(-20 ' + fx.toFixed(1) + ' ' + n.y.toFixed(1) + ')" fill="#1b1410"/>');
        }
      });
      out.push('<line class="fb-drum-foot-stem" x1="' + (fx - 4).toFixed(1) + '" y1="' + minY.toFixed(1) + '" x2="' + (fx - 4).toFixed(1) + '" y2="' + stemBotY.toFixed(1) + '" stroke="#1b1410" stroke-width="1.4"/>');
    });
    return hands.concat(feet).map(function (n) { return n.bt; });
  }

  function renderDrumSheet() {
    if (!view || !tune) return;
    var legendEl = el('[data-fb-drum-legend]');
    if (legendEl) legendEl.hidden = false;
    var W = Math.max(260, Math.floor(sheetEl.clientWidth || 900));
    var M = tune.M;
    var styleKey = opts.style || tune.band || 'swing';
    var drumSet = styleKey === 'ballad' ? (M === 3 ? 'ballad3' : 'ballad4') : styleKey;
    var bpl = opts.paperBars || (opts.paperBars === undefined && W < 500 ? 1 : W >= 900 ? 4 : W >= 620 ? 3 : 2);
    var totalBars = tune.bars;
    var systems = [], cur = [];
    for (var b = 1; b <= totalBars; b++) {
      cur.push(b);
      if (cur.length === bpl || b === totalBars) {
        systems.push(cur);
        cur = [];
      }
    }

    var SP = 11;
    var staffH = 4 * SP;
    var rowH = opts.beatCounts !== 'off' ? 168 : 135;
    var headerW = 75;
    var out = [];
    var yTop = 52; // room above the first staff for the tempo line, then bar numbers, then stems

    systems.forEach(function (sys, si) {
      var firstSys = si === 0;
      if (firstSys) out.push('<g class="fb-system fb-drum-system" data-creation-primary>');
      var staffTop = yTop + si * rowH + 24;
      var staffBot = staffTop + staffH;
      var availW = W - headerW - 16;
      var barW = Math.floor(availW / bpl);

      for (var l = 0; l < 5; l++) {
        var ly = staffTop + l * SP;
        out.push('<line class="fb-drum-staffline" x1="10" y1="' + ly + '" x2="' + (headerW + sys.length * barW) + '" y2="' + ly + '" stroke="#3d352b" stroke-width="1.1"/>');
      }

      out.push(MN.clef('percussion', 16, staffBot, SP / 2));

      if (firstSys) {
        out.push('<text class="fb-drum-timesig" x="50" y="' + (staffTop + 18) + '" font-size="22" font-weight="700" font-family="Fraunces, serif" text-anchor="middle" fill="#1f1a14">' + M + '</text>');
        out.push('<text class="fb-drum-timesig" x="50" y="' + (staffTop + 38) + '" font-size="22" font-weight="700" font-family="Fraunces, serif" text-anchor="middle" fill="#1f1a14">4</text>');
        var grooveTitle = (STYLES[opts.style] ? STYLES[opts.style].label : 'Groove') + (opts.feel === 'swing' ? ' (Swing feel)' : ' (Straight)');
        out.push('<text x="' + headerW + '" y="' + (staffTop - 42) + '" font-size="12" font-weight="700" font-family="DM Sans, sans-serif" fill="#7a4508">♩ = ' + opts.tempo + ' · ' + MN.escape(grooveTitle) + '</text>');
      }

      out.push('<line class="fb-drum-barline" x1="' + headerW + '" y1="' + staffTop + '" x2="' + headerW + '" y2="' + staffBot + '" stroke="#1b1410" stroke-width="1.4"/>');

      sys.forEach(function (barNum, bi) {
        var bx = headerW + bi * barW;
        var ex = bx + barW;
        var isLast = barNum === totalBars;

        out.push('<rect class="fb-bar" data-bar="' + barNum + '" x="' + bx + '" y="' + (staffTop - 34) + '" width="' + barW + '" height="' + (staffH + 34 + 26) + '" rx="4"/>');
        out.push('<text class="fb-drum-barnum" x="' + (bx + 4) + '" y="' + (staffTop - 27) + '">' + barNum + '</text>');

        if (tune.sectionsByBar && tune.sectionsByBar[barNum]) {
          var sec = tune.sectionsByBar[barNum];
          out.push('<rect class="fb-sec-bg" x="' + (bx + 22) + '" y="' + (staffTop - 38) + '" width="18" height="15" rx="3"/>');
          out.push('<text class="fb-sec-txt" x="' + (bx + 31) + '" y="' + (staffTop - 26) + '" font-size="10" font-weight="800" text-anchor="middle">' + MN.escape(sec) + '</text>');
        }

        var drumOnsets = renderDrumBarNotes(out, bx, barW, staffTop, SP, drumSet, M, barNum);
        if (opts.beatCounts !== 'off') beatCountLabels(out, function (bt) { return bx + 14 + (bt / M) * (barW - 28); }, staffBot + 34, M, 'fb-drum-count', opts.beatCounts === 'written' ? drumOnsets : beatGridPositions(opts.beatCounts, M));

        if (isLast) {
          out.push('<line class="fb-drum-barline" x1="' + (ex - 8) + '" y1="' + staffTop + '" x2="' + (ex - 8) + '" y2="' + staffBot + '" stroke="#1b1410" stroke-width="1.3"/>');
          out.push('<rect x="' + (ex - 4) + '" y="' + staffTop + '" width="4" height="' + staffH + '" fill="#1b1410"/>');
          out.push('<circle cx="' + (ex - 14) + '" cy="' + (staffTop + 14) + '" r="2" fill="#1b1410"/>');
          out.push('<circle cx="' + (ex - 14) + '" cy="' + (staffTop + 26) + '" r="2" fill="#1b1410"/>');
        } else {
          out.push('<line class="fb-drum-barline" x1="' + ex + '" y1="' + staffTop + '" x2="' + ex + '" y2="' + staffBot + '" stroke="#1b1410" stroke-width="1.3"/>');
        }
      });
      if (firstSys) out.push('</g>');
    });

    var H = yTop + systems.length * rowH + 20;
    sheetEl.innerHTML = '<svg class="fb-drum-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' +
      MN.escape(tune.raw.title + ' drum notation chart, ' + STYLES[opts.style].label + ' groove, ' + tune.meter.join('/') + ' time') + '">' + out.join('') + '</svg>';

    nowEls.clear(); nowBarEl = null; barEls = {}; shapeEls = []; highlightNodes = [];
    sheetEl.querySelectorAll('.fb-bar').forEach(function (r) { barEls[r.getAttribute('data-bar')] = r; });
    scoreNav.refresh();
    paintLoop();
  }

  // Under the sheet: whether the worked-out tab could fit everything on a guitar.
  function renderTabNote() {
    var n = el('[data-fb-tab-note]');
    if (!n) return;
    var info = view.tabInfo, on = tabOn() && opts.sheetView !== 'drums';
    // Octaves asked for that the neck can't reach: say so, rather than quietly playing them elsewhere.
    var short = on && view.tabShort ? view.tabShort + ' beat' + (view.tabShort === 1 ? '' : 's') + ' couldn’t move ' +
      (tabOctave() > 0 || (view.tabWant || []).some(function (w) { return w > 0; }) ? 'up' : 'down') + ' as far as you asked: those notes would be off the end of the neck, so they stay as close as fits.' : '';
    if (!on || !info || !info.dropped) { n.hidden = !short; n.classList.remove('is-warn'); n.textContent = short; return; }
    var share = info.dropped / Math.max(1, info.total);
    n.hidden = false;
    n.classList.toggle('is-warn', share >= 0.05);
    n.textContent = (short ? short + ' ' : '') + (info.refingered ?
      'This position leaves out ' + info.dropped + ' of ' + info.total + ' notes. Try another fret area or As written to restore the original tab.' : share >= 0.05 ?
      'The tab leaves out ' + info.dropped + ' of ' + info.total +
        ' notes that do not fit together on the fretboard. Try Auto or another fret area.' :
      'The tab leaves out ' + info.dropped + ' note' + (info.dropped === 1 ? '' : 's') + ' that don’t fit on a guitar (too low, too high, or too far apart).');
  }

  function canShowTrebleChords() {
    return !!(tune && tune.staves.treble && !(view && view.notesMoved) && INSTR[opts.instr].clef === 'treble' &&
      (opts.mode === 'score' || (opts.melody === 'original' && opts.rhythm === 'written')));
  }

  function showTrebleChords() { return opts.showTrebleChords && canShowTrebleChords(); }

  // Use the written melody before engraving adds accompaniment and fingerings.
  function updateReading() {
    const panel = el('[data-reading]');
    if (!panel || opts.paperBars !== undefined || !view) return;
    panel.hidden = opts.sheetView === 'arrangement';
    const study=el('.fb-study');
    if (study) {
      const who=opts.sheetView==='drums'?'drums':opts.player, settings=el('#fbTools');
      const instrument=el('[data-fb-player]').selectedOptions[0]?.textContent;
      el('[data-study-title]').textContent=who==='drums'?'For the drum view.':who?'For '+instrument+'.':'Choose what you play, and the help for that instrument appears here.';
      el('[data-study-lead]').hidden=who==='drums';
      settings.querySelectorAll('[data-for]').forEach(label=>{
        const instruments=label.dataset.for.split(' ');
        label.hidden=!(instruments.includes(who)||(who!=='drums'&&instruments.includes('lead')));
      });
      settings.querySelectorAll('[data-study]').forEach(input=>{
        const value=opts[input.dataset.study];
        if(input.type==='checkbox') input.checked=!!value; else input.value=value;
      });
      const key=easyKey(), easy=el('[data-fb-easy-key]');
      easy.hidden=!key;
      if(key) { easy.dataset.key=key.key; easy.textContent='Easiest key: '+key.label+(key.written===key.label?'':' (you read '+key.written+')'); }
      el('[data-reading-contrast]').checked=!!opts.highContrast;
      root.classList.toggle('fb-contrast',!!opts.highContrast);
      el('[data-study-hint]').textContent=who==='drums'?'R = right hand, L = left hand. The groove filter changes the drum part in playback and print.':studyHint(who,view);
    }
    const lead = opts.sheetView === 'lead';
    if (panel.hidden) return;
    const text = el('[data-text-score]');
    text.hidden = !lead;
    if (!lead || !text.open || !panel.open) return;
    const region = el('[data-reading-bars]');
    const spell = name => name.replaceAll('♯',' sharp ').replaceAll('♭',' flat ')
      .replaceAll('𝄪',' double sharp ').replaceAll('𝄫',' double flat ').trim();
    const fragment = document.createDocumentFragment();
    function line(tag, value) {
      const node = document.createElement(tag);
      node.textContent = value;
      fragment.append(node);
    }
    line('p', tune.raw.title + ' · Written in ' + spell(keyLabel(view.writtenKey)) + ' · ' +
      tune.meter.join('/') + '. Positions count from 1 in quarter notes. Durations use quarter notes.');
    const chords = new Map();
    for (const c of view.writtenChords) {
      if (!chords.has(c.bar)) chords.set(c.bar, []);
      chords.get(c.bar).push(c);
    }
    const number = n => Number(n.toFixed(3));
    for (const bar of layoutBars(view.written, tune)) {
      line('h3', bar.i ? 'Measure ' + bar.i : 'Pickup');
      const events = [];
      for (const c of chords.get(bar.i) || []) {
        events.push({at:c.start-bar.start, label:'Chord ' + spell(chordName(c))});
      }
      if (!tune.raw.chordsOnly) for (const piece of bar.pieces) {
        const name = piece.rest ? 'Rest' : spell(noteName(piece.p)) + ' octave ' + piece.p.o;
        const duration = piece.real ?? piece.d;
        events.push({at:piece.rel, label:(piece.tieFrom ? 'Hold ' : '') + name +
          ', duration ' + number(duration) + (piece.trip ? ' (triplet)' : '') +
          (piece.tie ? ', tied forward' : '')});
      }
      events.sort((a,b) => a.at-b.at);
      line('p', events.map(e => 'Position ' + number(1 + bar.off + e.at) + ' — ' + e.label).join('. ') || 'No chord change.');
    }
    region.replaceChildren(fragment);
  }

  var shownZoom = 1;          // the Music size drawn, when the one asked for is too big for the page
  // The chord font has no ♭ or ♯, so the browser borrows one, often with wide blank sides. Measure its ink once and draw the
  // letters around it close up: 'before' and 'after' are the blank sides in ems, w the room the sign really needs.
  var signCache = null;
  function signFit() {
    if (signCache) return signCache;
    var plain = { '♭': { before: 0, after: 0, w: 1 }, '♯': { before: 0, after: 0, w: 1 } };
    var c = document.createElement('canvas'), g = c.getContext && c.getContext('2d');
    if (!g || !g.measureText || !document.fonts || !document.fonts.check('100px Realbook')) {
      // Not here yet: draw now, and once more when the lettering has arrived.
      if (g && document.fonts && document.fonts.load && !signFit.waiting) {
        signFit.waiting = true;
        document.fonts.load('100px Realbook').then(function (got) { if (got.length && view && opts.paperBars === undefined) renderSheet(); }, function () {});
      }
      return plain;
    }
    g.font = '100px Realbook, "DM Sans", sans-serif';
    Object.keys(plain).forEach(function (ch) {
      var m = g.measureText(ch), left = -m.actualBoundingBoxLeft / 100, right = (m.width - m.actualBoundingBoxRight) / 100;
      if (left < .01 && right < .01 && m.width > 60) {          // Safari gives the whole width as the ink, so look at the drawing itself
        var edges = inkEdges(g, ch, Math.ceil(m.width));
        if (edges) { left = edges[0] / 100; right = m.width / 100 - edges[1] / 100; }
      }
      var ink = m.width / 100 - left - right;
      if (!(ink > .1 && ink < 1)) return;
      plain[ch] = { before: Math.max(0, left - .05), after: Math.max(0, right - .07), w: 0 };
      plain[ch].w = m.width / 100 - plain[ch].before - plain[ch].after;
    });
    return signCache = plain;
  }
  // The first and last columns a sign puts any ink in.
  function inkEdges(g, ch, width) {
    var font = g.font;
    g.canvas.width = width; g.canvas.height = 200;             // this clears the canvas and its settings
    g.font = font; g.fillText(ch, 0, 130);
    var dots = g.getImageData(0, 0, width, 200).data, first = width, last = -1;
    for (var i = 3; i < dots.length; i += 4) if (dots[i] > 100) { var x = (i >> 2) % width; if (x < first) first = x; if (x > last) last = x; }
    return last < 0 ? null : [first, last + 1];
  }
  function closeSigns(text, fit) {
    var close = 0;
    return text.split(/([♭♯])/).map(function (part) {
      if (!part) return '';
      var f = fit[part], dx = (f ? f.before : 0) + close;
      close = f ? f.after : 0;
      return dx > .01 ? '<tspan dx="' + (-dx).toFixed(2) + 'em">' + part + '</tspan>' : part;
    }).join('');
  }
  function renderSheet(fitted) {
    sheetEl.dispatchEvent(new Event('fakebook:before-render'));
    if (!view) return;
    const colors = el('[data-fb-colors]');
    if (colors) colors.hidden = opts.sheetView !== 'lead';
    colors?.setAttribute('aria-pressed',String(!!opts.names && opts.nameStyle==='notes'));
    const quickBeats=el('[data-quick-beats]'), quickChords=el('[data-quick-chords]');
    if(quickBeats){
      quickBeats.checked=opts.beatCounts!=='off';
      quickBeats.closest('label').hidden=opts.sheetView==='arrangement';
      quickChords.checked=opts.chordSymbols!==false;
      quickChords.closest('label').hidden=opts.sheetView!=='lead'||!view.writtenChords.length;
      el('[data-quick-fingers]').hidden=opts.sheetView!=='lead'||tune.chordsOnly;
    }
    var trebleToggle = el('[data-fb-show-treble-chords]'), hasTrebleChords = canShowTrebleChords();
    var stacked = opts.sheetView === 'lead' && !view.violin?.style && !view.pianoLine && showTrebleChords();
    root.classList.toggle('has-treble-chords', stacked);
    if (trebleToggle) {
      trebleToggle.closest('label').hidden = !hasTrebleChords || opts.sheetView === 'drums';
      trebleToggle.checked = !!opts.showTrebleChords && opts.sheetView === 'lead';
    }
    updateReading();
    var sizeControl = el('[data-fb-sheet-size]');
    if (sizeControl) syncSheetSize();
    hideBarPop();
    root.classList.toggle('is-original-score', opts.sheetView === 'arrangement' && !!(tune.raw.score && tune.raw.score.musicxml));
    if (opts.sheetView === 'arrangement' && tune.raw.score && tune.raw.score.musicxml) {
      var arrangementLegend = el('[data-fb-drum-legend]');
      if (arrangementLegend) arrangementLegend.hidden = true;
      nowEls.clear(); nowBarEl = null; barEls = {}; highlightNodes = [];
      window.FakeBookArrangement.render(sheetEl, tune.raw.score.musicxml, opts.zoom || 1);
      scoreNav.refresh();
      return;
    }
    window.FakeBookArrangement.cancel(sheetEl);
    var legendEl = el('[data-fb-drum-legend]');
    if (opts.sheetView === 'drums') {
      if (legendEl) legendEl.hidden = false;
      renderDrumSheet();
      return;
    }
    if (legendEl) legendEl.hidden = true;
    var W = Math.max(260, Math.floor(sheetEl.clientWidth || 900));
    var compact = opts.paperBars === undefined && W < 900;
    var touchScore = opts.paperBars === undefined && (compact || window.matchMedia?.('(pointer: coarse)').matches);
    // Zoom: zooming out shrinks the notation and fits more bars on each line (an overview of a long song).
    var zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, opts.zoom || 1));
    if (opts.paperBars === undefined) opts.zoom = zoom;       // an older save may hold a size too small to read
    var fitZoom = typeof fitted === 'number' ? fitted : zoom;
    shownZoom = fitZoom;
    var S = (compact ? 9.5 : W >= 900 ? 10 : W >= 620 ? 9 : 7) * fitZoom;
    // Aids around the staff stop shrinking before their text does: words keep a readable size on the screen.
    var screen = opts.paperBars === undefined, U = screen ? Math.max(S, 8) : S;
    var t = tune, M = t.M, ins = INSTR[opts.instr], C = MN.clefs[ins.clef];
    var sig = keySig(view.writtenKey), bars = layoutBars(stacked ? view.treble : view.written, t);
    if (stacked) {
      var melodyIdx = 0;
      bars.forEach(function (b) { b.pieces.forEach(function (pc) {
        if (!pc.p) return;
        var onset = b.start + pc.rel;
        while (melodyIdx + 1 < view.written.length && view.written[melodyIdx + 1].start <= onset + EPS) melodyIdx++;
        var melody = view.written[melodyIdx];
        pc.staffIdx = pc.idx;
        pc.ps = view.treble[pc.idx].ps;
        pc.idx = melody && melody.p && melody.p.midi === pc.p.midi &&
          onset >= melody.start - EPS && onset < melody.start + melody.dur - EPS ? melodyIdx : -1;
        pc.melodyOnset = pc.idx >= 0 && near(onset, melody.start);
      }); });
    }
    if (view.violin?.style || (view.pianoLine && opts.instr==='concert')) {
      bars.forEach(b=>b.pieces.forEach(pc=>{
        if (!pc.p) return;
        const lower=view.violin?.byIndex[pc.idx]?.lower;
        if (lower) pc.ps=[lower.p,pc.p];
        const grip=view.pianoLine?.byNote.get(view.concert[pc.idx]);
        const event=view.concert[pc.idx], ruled=view.pianoLine?.left && !view.pianoLine.passing?.has(event) &&
          view.pianoLine.attacks.find(a=>a.hand==='right' && near(a.start,event.start));
        if (grip) pc.ps=grip.slice(0,-1).map(m=>ruled ? handPitch(view.concertChords[ruled.ci],m) : respell(m,sig<0)).concat(pc.p);
      }));
    }
    // Four bars a line, as the phrase goes, if they fit; more when the page is only an overview.
    var most = opts.paperLimit || (screen && W < 500 ? 2 : screen && fitZoom < .85 ? 8 : 4);
    var systems = [], cur = [];
    var half = S / 2, headW = 295 * S / 250, wholeW = 426 * S / 250;
    // Note names: 'under' prints each letter beneath its staff; 'notes' (default) puts it in a coloured badge on the head, MuseScore-style.
    var namesUnder = !!opts.names && opts.nameStyle === 'under', namesOn = !!opts.names && !namesUnder;
    // The same named heads are used in the pioneer lesson scores.
    function plainHead(p,base,x,y) {
      var glyph = MN.glyph(base >= 4 ? 'whole' : base >= 2 ? 'half' : 'quarter',x,y,S,'fb-head');
      return opts.practiceColors ? '<g style="color:'+NAME_COLORS[p.l]+'">'+glyph+'</g>' : glyph;
    }
    var headWidth = function (base) { return namesOn ? (base >= 4 ? 2.1 : 1.84) * S : base === 4 ? wholeW : headW; };
    // ks = the key signature's accidental for this letter on this staff.
    var nameHead = function (p, cx, cy, base, ks) { return MN.namedHead(p, cx, cy, base, ks, S, 'fb-nhead'); };
    var out = [], placed = {}, y = S * 0.6, padL = 1.9 * S, padR = 1.1 * S;
    var stepOf = function (p) { return p.dia - C.bottom; };
    var showV2 = !!view.voice2, v2Placed = {};
    if (showV2) layoutBars(view.voice2, t).forEach(function (vb, i) { bars[i].v2Bar = vb; bars[i].hasV2 = vb.pieces.some(function (pc) { return !pc.rest; }); });
    var chordScale=opts.chordScale||1, lyricScale=opts.lyricScale||1;
    if (screen) { chordScale=Math.max(chordScale, 12/(1.75*S)); lyricScale=Math.max(lyricScale, 10/(1.18*S)); }

    var showLyrics = lyricsOn(), verses = showLyrics ? t.lyrics.verses : [];
    var firstIdxForSrc = {}, firstVerseSrc = [];
    if (showLyrics) {
      view.written.forEach(function (e, idx) {
        if (e.src >= 0 && firstIdxForSrc[e.src] === undefined) firstIdxForSrc[e.src] = idx;
      });
      verses.forEach(function (v, vi) {
        var keys = Object.keys(v.bySrc).map(Number).filter(function (k) { return v.bySrc[k] && v.bySrc[k].text; }).sort(function (a, b) { return a - b; });
        firstVerseSrc[vi] = keys.length ? keys[0] : -1;
      });
    }
    // Finger numbers over the melody: one right-hand route through the whole tune (FakeBookMelody's
    // five-finger positions), so each bar's first finger follows from the last bar's. Suggestions only.
    var fingerAt = {};
    const vPaper = opts.paperBars !== undefined;
    const vHints = view.violin && (!vPaper || opts.vPaper !== 'plain');
    const vLabels = vHints && opts.vFingers;
    const vScale = Number(opts.vSize)||1;
    if (!view.violin && opts.showFingers && window.FakeBookMelody && opts.sheetView !== 'drums') {
      var fingerPcs = [];
      bars.forEach(function (fb) { fb.pieces.forEach(function (fp) {
        if (fp.p && !fp.tieFrom && (!stacked || fp.melodyOnset)) fingerPcs.push(fp);
      }); });
      var fingerPlan = window.FakeBookMelody.pianoFive(fingerPcs.map(function (fp) { return { dia: fp.p.dia, midi: fp.p.midi, name: fp.p.l }; }), 'right');
      fingerPcs.forEach(function (fp, fi) { if (fingerPlan[fi]) fingerAt[fp.idx] = fingerPlan[fi].finger; });
    }
    // A change of meter (a 2/4 bar in a 4/4 song) prints a real time signature at the start of its bar, on every staff.
    if (t.scoreBars) bars.forEach(function (b) {
      var sbi = -1;
      t.scoreBars.forEach(function (x, xi) { if (x.bar === b.i && sbi < 0) sbi = xi; });
      var sb = t.scoreBars[sbi], prevSb = sbi > 0 ? t.scoreBars[sbi - 1] : null;
      if (sb && prevSb && prevSb.meter.join('/') !== sb.meter.join('/')) { b.tsMeter = sb.meter; b.tsW = (String(sb.meter[0]).length > 1 ? 3.4 : 2.4) * S; }
    });
    var marks = t.marks || {}, markAt = function (start) { return marks[(+start).toFixed(3)] || null; };
    var hasStrokes = Object.keys(marks).some(function (k) { return marks[k].st; });
    var f1 = function (n) { return n.toFixed(1); };
    var restDot = function (x, mid) { return '<circle class="fb-rest" cx="' + f1(x + 1.5 * S) + '" cy="' + f1(mid - .5 * S) + '" r="' + (.17 * S).toFixed(2) + '"/>'; };
    // Beams for a run of notes: xs their stems, short true where a note is a sixteenth. dy steps toward the heads.
    var drawBeams = function (beam, xs, short, up) {
      var th = .48 * S, dir = up ? 1 : -1;
      var bar = function (a, c, dy) {
        var y1 = beam.at(a) + dir * dy, y2 = beam.at(c) + dir * dy, t = dir * th, e = .06 * S;
        out.push('<path class="fb-beam" d="M' + f1(a - e) + ' ' + f1(y1) + 'L' + f1(c + e) + ' ' + f1(y2) + 'V' + f1(y2 + t) + 'L' + f1(a - e) + ' ' + f1(y1 + t) + 'Z"/>');
      };
      bar(xs[0], xs[xs.length - 1], 0);
      xs.forEach(function (x, i) {
        if (!short[i]) return;
        if (short[i + 1]) bar(x, xs[i + 1], .75 * S);
        else if (!short[i - 1]) bar(i ? x - 1.1 * S : x, i ? x : x + 1.1 * S, .75 * S);
      });
    };
    // A tie swells in the middle and thins to points, like a slur.
    var drawTie = function (x1, x2, y, dir) {
      var w = x2 - x1, h = Math.min(1.25, .7 + w / S * .06) * S, y0 = y + dir * .55 * S, xa = x1 + w * .28, xb = x2 - w * .28;
      return '<path class="fb-tie" d="M' + f1(x1) + ' ' + f1(y0) + 'C' + f1(xa) + ' ' + f1(y0 + dir * h) + ' ' + f1(xb) + ' ' + f1(y0 + dir * h) + ' ' + f1(x2) + ' ' + f1(y0) +
        'C' + f1(xb) + ' ' + f1(y0 + dir * (h - .3 * S)) + ' ' + f1(xa) + ' ' + f1(y0 + dir * (h - .3 * S)) + ' ' + f1(x1) + ' ' + f1(y0) + 'Z" fill="currentColor"/>';
    };
    // Suggested articulation belongs to the single melody line.
    var line1 = !stacked && view.artic || null, slurs = !!line1 && Object.keys(line1).some(function (i) { return line1[i].slur; });
    // ⊓ down stroke / V up stroke, the top of the mark at y (guitar books print them over staff and tab).
    var strokeMark = function (dir, cx, y) {
      var h = 0.85 * S, sw = (0.13 * S).toFixed(2);
      if (dir === 'd') return '<g class="fb-stroke"><title>Down ' + (line1 ? 'bow' : 'stroke') + '</title><path d="M' + f1(cx - 0.55 * S) + ' ' + f1(y + h) + 'V' + f1(y) + 'H' + f1(cx + 0.55 * S) + 'V' + f1(y + h) + '" fill="none" stroke="currentColor" stroke-width="' + sw + '"/>' +
        '<rect x="' + f1(cx - 0.55 * S) + '" y="' + f1(y) + '" width="' + f1(1.1 * S) + '" height="' + f1(0.24 * S) + '" fill="currentColor"/></g>';
      return '<g class="fb-stroke"><title>Up ' + (line1 ? 'bow' : 'stroke') + '</title><path d="M' + f1(cx - 0.45 * S) + ' ' + f1(y) + 'L' + f1(cx) + ' ' + f1(y + h) + 'L' + f1(cx + 0.45 * S) + ' ' + f1(y) + '" fill="none" stroke="currentColor" stroke-width="' + sw + '"/></g>';
    };
    // A rolled chord: a wavy line beside it, the arrow pointing the way the roll travels (up = low note first).
    var rollMark = function (dir, x, y1, y2) {
      var amp = 0.26 * S, step = 0.45 * S, d = 'M' + f1(x) + ' ' + f1(y1 + (dir === 'u' ? 0.4 * S : 0)), k = 0;
      for (var yy = y1 + (dir === 'u' ? 0.4 * S : 0); yy < y2 - (dir === 'd' ? 0.4 * S : 0) - 1e-6; yy += step, k++) d += 'L' + f1(x + (k % 2 ? -amp : amp)) + ' ' + f1(Math.min(y2, yy + step));
      var head = dir === 'u' ? 'M' + f1(x - 0.4 * S) + ' ' + f1(y1 + 0.55 * S) + 'L' + f1(x) + ' ' + f1(y1) + 'L' + f1(x + 0.4 * S) + ' ' + f1(y1 + 0.55 * S)
        : 'M' + f1(x - 0.4 * S) + ' ' + f1(y2 - 0.55 * S) + 'L' + f1(x) + ' ' + f1(y2) + 'L' + f1(x + 0.4 * S) + ' ' + f1(y2 - 0.55 * S);
      return '<g class="fb-roll"><title>Rolled chord, ' + (dir === 'u' ? 'lowest' : 'highest') + ' note first</title><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (0.12 * S).toFixed(2) + '"/><path d="' + head + '" fill="none" stroke="currentColor" stroke-width="' + (0.12 * S).toFixed(2) + '"/></g>';
    };
    // Measure: which notes need an accidental, and how much room each piece wants
    // (longer notes get more space, but not proportionally more, as engravers do).
    bars.forEach(function (b) {
      var mem = {}, total = 0;
      var group = [];
      b.stemGroups = [];
      function finishGroup() {
        if (!group.length) return;
        // The note furthest from the middle line decides which way they all point.
        var far = 0;
        group.forEach(function (pc) { [pc.p].concat(pc.ps || []).forEach(function (p) { var d = stepOf(p) - 4; if (Math.abs(d) > Math.abs(far) || (d > 0 && d === -far)) far = d; }); });
        group.forEach(function (pc) { pc.up = b.hasV2 || far < 0; pc.flagUp = pc.up && group.length === 1; });
        b.stemGroups.push(group);
        group = [];
      }
      b.pieces.forEach(function (pc) {
        var base = BASE[pc.d] || [pc.d, 0];
        if (!pc.p || base[0] > 0.5 || (group.length && pc.beam !== group[0].beam)) finishGroup();
        if (pc.p) group.push(pc);
        if (base[0] > 0.5) finishGroup();
      });
      finishGroup();
      b.pieces.forEach(function (pc) {
        pc.acc = 0;
        if (pc.p) {
          var columns = [], steps = [];
          pc.heads = (pc.ps || [pc.p]).slice().sort(function (a, b) { return b.dia - a.dia; }).map(function (p, i) {
            var prev = steps[i - 1], step = stepOf(p);
            var offset = prev && prev.step - step <= 1 && !prev.offset
              ? (pc.up ? 1 : -1) * (headWidth((BASE[pc.d] || [pc.d])[0]) - 0.12 * S) : 0;
            var mk = p.l + ':' + p.o, cur = mem[mk] !== undefined ? mem[mk] : keyAcc(sig, p.l);
            var accidental = -1;
            if (!pc.tieFrom && cur !== p.a) {
              accidental = columns.findIndex(function (lastStep) { return lastStep - step >= 6; });
              if (accidental < 0) accidental = columns.length;
              columns[accidental] = step;
            }
            if (!pc.tieFrom) mem[mk] = p.a;
            var head = { p: p, step: step, offset: offset, accidental: accidental };
            steps.push(head);
            return head;
          });
          pc.leftOffset = Math.min.apply(null, pc.heads.map(function (head) { return head.offset; }));
          pc.rightOffset = Math.max.apply(null, pc.heads.map(function (head) { return head.offset; }));
          pc.acc = columns.length * 1.3 * S - pc.leftOffset + (columns.length && namesOn ? (headWidth((BASE[pc.d] || [pc.d])[0]) - headW) / 2 : 0);
          // Room ahead of the note for its grace notes and a rolled-chord line.
          var pmk = !pc.tieFrom ? markAt(b.start + pc.rel) : null;
          pc.graceW = pmk && pmk.g ? pmk.g.length * 1.15 * S + 0.3 * S : 0;
          pc.rollW = pmk && pmk.ar && pc.heads.length > 1 ? 1.1 * S : 0;
          pc.mk = pmk;
          pc.acc += pc.graceW + pc.rollW;
        }
      });
    });
    var chordsByBar = {};
    chordSymbolX = {};
    view.writtenChords.forEach(function (c, ci) { (chordsByBar[c.bar] = chordsByBar[c.bar] || []).push({ c: c, ci: ci }); });
    // Extra staves from an imported score, drawn under the melody and lined up with it in time.
    var hands = view.pianoLine && view.pianoLine.left;
    var showBass = !!(view.bass && (opts.showBass !== false || hands) && view.violin?.style !== 'both'), showTab = !!(view.tab && tabOn()), showPos = !!view.pos && (!view.violin || !!vHints);
    // "Bass part on my horn's staff": the same line in the instrument's clef, key and transposition (drawing only).
    var bassHorn = !!(showBass && view.bassHorn && opts.bassFor === 'horn'), bassEvents = bassHorn ? view.bassHorn : view.bass;
    var display = tabMetrics(opts);
    // A left hand that shadows a high tune reads better in treble clef than on a ladder of ledger lines.
    var highLeft = hands && hands.length && hands.reduce(function (sum, h) { return sum + h.notes[0]; }, 0) / hands.length > 61;
    var lowClef = bassHorn || highLeft ? ins.clef : 'bass', CB = MN.clefs[lowClef], sigB = bassHorn ? sig : keySig(view.concertKey), tabGap = display.gap * S, tabLines = view.tabLines || 6;
    // Choose fingerings: pickable columns, the pinned ones, and where the hand moves to a new position.
    var tabPick = showTab && opts.paperBars === undefined && tabPickOn(), tabPinned = {}, tabHands = tabPick ? window.FakeBookFingering.handMarks(view.tab) : {};
    if (showTab && view.tabPinInfo) view.tabPinInfo.used.forEach(function (u) { tabPinned[view.tabOnsets[u.index].start.toFixed(3)] = true; });
    // Beats moved by octaves get an 8va / 8vb line over the tab (and a row of room for it).
    var tabShiftAt = {};
    if (showTab && view.tabShift) view.tabOnsets.forEach(function (o, t) { if (view.tabShift[t]) tabShiftAt[o.start.toFixed(3)] = view.tabShift[t]; });
    var tabOctRow = Object.keys(tabShiftAt).length ? 1.3 * S : 0;
    var tabMarkRow = showTab && hasStrokes ? 1.5 * S : 0;               // ⊓ / V strum marks over the tab
    renderTabNote();
    if (showBass) layoutBars(bassEvents, t).forEach(function (bb, i) { bars[i].bassBar = bb; });
    var ksw = Math.max(Math.abs(sig), showBass ? Math.abs(sigB) : 0);
    var bassPlaced = {};
    bassPlacedAll = bassPlaced; lastS = S;
    // A column for every moment something starts, on any staff or in the chord row, so everything on one beat lines up.
    var lyricFont = 1.18 * S * lyricScale, chordFont = 1.75 * S * chordScale;
    var signGaps = signFit(), signsIn = function (text) { return (text.match(/[♭♯]/g) || []).reduce(function (sum, ch) { return sum + 1 - signGaps[ch].w; }, 0); };
    var chordWidth = function (lab) {
      return lab.main ? (chordLabelEm(lab.main) - signsIn(lab.main)) * chordFont + (lab.fn ? 0.45 * S + fnLabelEm(lab) * 1.3 * S * chordScale : 0) : fnLabelEm(lab) * chordFont;
    };
    var shownChords = function (b) { return (chordsByBar[b.i] || []).filter(function (o) { return t.firstSound == null || o.c.start + o.c.dur > t.firstSound + EPS; }); };
    // One verse's syllable under a note, or null: { text, prefix, half } with half its drawn width.
    var syllableAt = function (idx, vi) {
      var src = view.written[idx] ? view.written[idx].src : -1, syl = idx === firstIdxForSrc[src] && verses[vi].bySrc[src];
      if (!syl || !syl.text) return null;
      var prefix = verses.length > 1 && src === firstVerseSrc[vi] ? verses[vi].mark + '. ' : '';
      return { src: src, syl: syl, prefix: prefix, half: Math.max(0.45 * S, textEm(prefix + syl.text) * lyricFont / 2) };
    };
    bars.forEach(function (b) {
      var cols = [], bm = {}, vm = {}, spans = [], lead = padL + (b.tsW || 0);
      var col = function (rel, acc, right) {
        var c = cols.find(function (x) { return near(x.rel, rel); });
        if (!c) cols.push(c = { rel: rel, acc: 0, right: 0, least: 0 });
        c.acc = Math.max(c.acc, acc || 0); c.right = Math.max(c.right, right || 0);
        return c;
      };
      var inkOf = function (pc) { var v = BASE[pc.d] || [pc.d, 0]; return (headW + headWidth(v[0])) / 2 + (v[1] ? .75 * S : 0) + (v[0] <= .5 ? (pc.flagUp ? .8 : .35) * S : 0) + .45 * S; };
      // How many accidentals a chord on another staff puts beside its heads, remembering the ones already in the bar.
      var signs = function (pc, ps, seen, key) {
        var n = 0;
        ps.forEach(function (p) { var mk = p.l + ':' + p.o; if (!pc.tieFrom && (seen[mk] !== undefined ? seen[mk] : keyAcc(key, p.l)) !== p.a) n++; seen[mk] = p.a; });
        return n ? (n > 1 ? 2.4 : 1.3) * S : 0;
      };
      b.pieces.forEach(function (pc) {
        var c = col(pc.rel, pc.acc, pc.rest ? 1.5 * S : inkOf(pc) + (pc.rightOffset || 0));
        if (vLabels && pc.p) c.least = 3.8 * S * vScale;
      });
      if (b.bassBar) b.bassBar.pieces.forEach(function (pc) { if (pc.rest) { if (!pc.whole) col(pc.rel, 0, 1.5 * S); } else col(pc.rel, signs(pc, bassEvents[pc.idx].ps, bm, sigB), inkOf(pc)); });
      if (b.v2Bar) b.v2Bar.pieces.forEach(function (pc) { if (!pc.rest) col(pc.rel, signs(pc, view.voice2[pc.idx].ps, vm, sig), inkOf(pc)); });
      if (showTab) view.tab.forEach(function (event) {
        if (event.start >= b.start-EPS && event.start < b.start+b.len-EPS && event.f.length) { var c = col(event.start-b.start); c.least = Math.max(c.least, S*display.width); }
      });
      var names = shownChords(b).filter(function (o) { return o.c.start >= b.start - EPS && o.c.start < b.start + b.len - EPS; });
      names.forEach(function (o) { col(o.c.start - b.start); });
      cols.sort(function (a, c) { return a.rel - c.rel; });
      cols.forEach(function (c, i) {
        c.len = (i + 1 < cols.length ? cols[i + 1].rel : b.len) - c.rel;
        c.spring = springOf(b.pieces[0].whole && cols.length === 1 ? 1 : c.len, S);
        c.least = Math.max(c.least, c.acc + c.right);
      });
      var place = function (rel) { return cols.findIndex(function (c) { return near(c.rel, rel); }); };
      if (opts.chordSymbols !== false) names.forEach(function (o, i) {
        var w = chordWidth(sheetChordLabels(o.c, view.writtenKey));
        spans.push(names[i + 1] ? { from: place(o.c.start - b.start), to: place(names[i + 1].c.start - b.start), need: w + .6 * S } : { from: place(o.c.start - b.start), to: -1, need: w - .2 * S });
      });
      verses.forEach(function (v, vi) {
        var words = b.pieces.filter(function (pc) { return pc.p && !pc.tieFrom && (!stacked || pc.melodyOnset); })
          .map(function (pc) { return { at: place(pc.rel), word: syllableAt(pc.idx, vi) }; }).filter(function (x) { return x.word; });
        words.forEach(function (x, i) {
          var next = words[i + 1], gap = (x.word.syl.hyphen ? .75 : .4) * S;
          if (!i && !x.at) lead = Math.max(lead, x.word.half - headW / 2 + .3 * S - cols[0].acc);
          spans.push(next ? { from: x.at, to: next.at, need: x.word.half + next.word.half + gap } : { from: x.at, to: -1, need: headW / 2 + x.word.half + gap / 2 });
        });
      });
      b.cols = b.slots = cols; b.spans = spans; b.lead = lead; b.tail = padR; b.floor = b.i === 0 ? 0 : 9 * S; b.room = 0;
    });

    const diagrams = opts.measureShapes && !opts.saxFingers;
    const headerOf = first => (.4 + 3.3 + .9 + (first ? 2.6 : 0) + ksw * 1.05) * S;
    const lineRoom = W - headerOf(true) - 2;
    // Past 100 %, the music stops growing when its longest bar fills a line: any bigger and that bar's
    // notes and words would be squeezed into each other.
    if (screen && fitZoom > 1) {
      const longest = Math.max(...bars.map(b => setBar(b, .85).total));
      if (longest > lineRoom + 1) { renderSheet(Math.max(1, Math.min(fitZoom - 0.05, fitZoom * lineRoom / longest))); return; }
    }
    const shapePlan = planShapes(bars, U, lineRoom - S);
    if (shapePlan) bars.forEach(b => { b.room = S + 1 + roomFor(b.shapeCells, lineRoom - S - 1, shapePlan.scale); });
    if (opts.paperBars) {                          // a teacher asked for exactly this many
      const full = bars.filter(b => b.i > 0);
      for (let i = 0; i < full.length; i += opts.paperBars) systems.push(full.slice(i, i + opts.paperBars));
      if (bars[0].i === 0) (systems[0] || (systems[0] = [])).unshift(bars[0]);
    } else systems = breakLines(bars, { first: lineRoom, rest: W - headerOf(false) - 2, max: most }).map(([a, z]) => bars.slice(a, z));
    var stretches = [];

    systems.forEach(function (sys, si) {
      var first = si === 0;
      var hx = 0.4 * S, header = headerOf(first);
      var avail = W - header - 2, usual = stretches.length ? stretches.reduce((a, b) => a + b) / stretches.length : 1.6;
      // A line of chords with no notes reads as a grid: the same width for every bar, if the names allow it.
      if (sys.length > 1 && sys.every(b => b.pieces.every(pc => pc.whole)) && sys.every(b => setBar(b, 0).total <= avail / Math.max(sys.length, most === 4 ? 4 : 1)))
        sys.forEach(b => { b.room = avail / Math.max(sys.length, si === systems.length - 1 ? Math.min(most, 4) : 1); });
      // Every line fills the page but a short last one, which keeps the spacing of the lines above.
      var set = setLine(sys, avail, si && si === systems.length - 1 ? Math.max(1.4, usual) : Infinity);
      if (set.bars.reduce((sum, x) => sum + x.total, 0) > avail * .8) set = setLine(sys, avail);
      stretches.push(Math.min(3, set.stretch));
      var weights = set.bars.map(x => x.total * set.squeeze), unit = 1;
      // vertical extents
      var top = 8, bottom = 0;
      sys.forEach(function (b) {
        b.pieces.forEach(function (pc) {
          if (!pc.p) return;
          var hi = pc.heads[0].step, lo = pc.heads[pc.heads.length - 1].step;
          var up = pc.up, hasStem = BASE[pc.d][0] < 4;
          top = Math.max(top, (up && hasStem ? hi + 7 : hi) + (pc.trip && up ? 3 : 0), pc.heads[0].accidental >= 0 ? hi + 3 : 0);
          bottom = Math.min(bottom, (!up && hasStem ? lo - 7 : lo) - (pc.trip && !up ? 3 : 0));
        });
      });
      sys.forEach(function (b) {
        if (!b.v2Bar) return;
        b.v2Bar.pieces.forEach(function (pc) {
          if (!pc.p) return;
          view.voice2[pc.idx].ps.forEach(function (p) { var st = stepOf(p); top = Math.max(top, st + 1); bottom = Math.min(bottom, (BASE[pc.d][0] < 4 ? st - 7 : st) - 1); });
        });
      });
      var sysStart = sys[0].start, sysEnd = sys[sys.length - 1].start + sys[sys.length - 1].len;
      var sysDyn = (t.dynamics || []).filter(function (d) { return d.start >= sysStart - EPS && d.start < sysEnd - EPS; });
      var dynY = 0, noteTop = (top - 8) * half, noteBot = -bottom * half + (sysDyn.length ? 2.3 * S : 0);
      var bowRow = line1 && sys.some(function (b) { return b.pieces.some(function (pc) { return line1[pc.idx] && line1[pc.idx].bowMark && !pc.tieFrom; }); });
      var strokeRow = bowRow ? 1.6 * S : hasStrokes && !showTab && sys.some(function (b) { return b.pieces.some(function (pc) { return pc.mk && pc.mk.st; }); }) ? 1.6 * S : 0;
      const fingerRow = Object.keys(fingerAt).length > 0;
      let previousFinger;
      if (fingerRow) noteTop += 1.55*S;
      if (slurs) { noteTop += 1.1 * S; noteBot += .9 * S; }
      var secH = sys.some(function (b) { return b.section; }) ? 2.3 * S : 0;
      var staffTop = y + (chordScale-1)*2*S + (touchScore ? Math.max(44, 3.6 * S) : 3.6 * S) + secH + noteTop + strokeRow, staffBot = staffTop + 4 * S;
      var chordBase = staffTop - noteTop - strokeRow - 1.4 * S;
      const fingerY = chordBase + strokeRow + 1.32*S;
      dynY = staffBot - bottom * half + 1.9 * S;
      const violinY=staffBot+noteBot+1.85*S*vScale;
      if (vLabels) noteBot+=(view.violin.style?3.45:2)*S*vScale;
      var lyricRowH = 1.65 * S * lyricScale, lyricTop = (lyricScale-1)*S + staffBot + noteBot + (namesUnder ? 3.8 : 2.2) * S;
      var lyricH = showLyrics ? verses.length * lyricRowH + 0.4 * S : 0;
      var rowsBottom = staffBot + noteBot + (namesUnder && !showLyrics ? 2.6 : 1.4) * S + lyricH, bassTop = 0, bassBot = 0, tabTop = 0;
      if (showBass) {
        var btop = 8, bbot = 0, bchord = 0;
        sys.forEach(function (b) {
          b.bassBar.pieces.forEach(function (pc) {
            if (!pc.p) return;
            bassEvents[pc.idx].ps.forEach(function (p) { var st = p.dia - CB.bottom; btop = Math.max(btop, st + 1); bbot = Math.min(bbot, st - 1); });
            bchord = Math.max(bchord, bassEvents[pc.idx].ps.length);
          });
        });
        bassTop = staffBot + noteBot + (namesUnder ? 3.6 : 2.2) * S + lyricH + Math.max(0, btop - 8) * half;
        bassBot = bassTop + 4 * S;
        rowsBottom = bassBot - bbot * half + 1.2 * S + (namesUnder ? (bchord + 0.4) * 1.25 * S : 0);
      }
      if (showTab) {
        tabTop = (showBass ? rowsBottom + 0.8 * S : staffBot + noteBot + (namesUnder ? 3.8 : 2.4) * S + lyricH) + tabOctRow + tabMarkRow + (display.scale-1)*S;
        rowsBottom = tabTop + (tabLines - 1) * tabGap + ((tabPick ? 2.2 : 1.2) + (display.names ? 1.12 : 0) + display.scale-1) * S;      // room for the hand positions
      }
      var helpTop = 0, helpH = 0;
      var posS = U * diagramScale(), POSH = showPos ? window.FakeBookPosition.height(view.pos.inst, posS) : 0, posTop = 0;
      if (showPos) {
        posTop = (showTab || showBass ? rowsBottom : staffBot + noteBot + (namesUnder ? 3.6 : 2.2) * S + lyricH) + 0.4 * S;
        rowsBottom = posTop + POSH + 0.6 * S;
      }
      if (shapesRowOn() || (showPos && opts.showAnalysis)) {
        helpTop = (showPos || showTab || showBass ? rowsBottom : staffBot + noteBot + (namesUnder ? 3.6 : 2.2) * S + lyricH) + S;
        var shapesH = shapePlan ? Math.max.apply(null, sys.map(function (b, k) {
          return b.shapeCells.length ? fitRow(b.shapeCells, weights[k] * unit - S, shapePlan.scale, shapePlan.head, shapePlan.maxTiers).height : 0;
        })) : 0;
        // The analysis sentence wraps to the bar, so the narrowest bar decides its height.
        var noteFont = screen ? Math.max(S, 11) : S, narrow = Math.min.apply(null, sys.map(function (b, k) { return weights[k] * unit - S; }));
        helpH = shapesH + (showPos && opts.showAnalysis ? Math.max(13 * S, (Math.ceil(130 * 0.6 * noteFont / Math.max(40, narrow)) * 1.3 + 0.8) * noteFont) : 0);
        rowsBottom = helpTop + helpH + U;
      }
      var x = header;
      out.push('<g class="fb-system" data-start-bar="' + sys[0].i + '"' + (si === 0 ? ' data-creation-primary' : '') + '>');
      // bar backgrounds (click / highlight targets)
      var bx = header;
      sys.forEach(function (b, k) {
        var bw = weights[k] * unit;
        b.x = bx; b.w = bw; bx += bw;
        out.push('<rect class="fb-bar" data-bar="' + b.i + '" x="' + b.x.toFixed(1) + '" y="' + (chordBase - 1.6 * S).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (rowsBottom - chordBase + 1.6 * S).toFixed(1) + '" rx="' + (0.6 * S) + '"><title>Bar ' + (b.i || 'pickup') + '</title></rect>');
      });
      for (var li = 0; li < 5; li++) out.push(line(hx, staffTop + li * S, bx, staffTop + li * S, Math.max(1, S * 0.11), 'fb-staffline'));
      out.push(line(hx, staffTop, hx, staffBot, Math.max(1, S * 0.13)));
      out.push(MN.clef(ins.clef, hx + 0.7 * S, staffBot, half, 'fb-clef'));
      var kx = hx + 3.5 * S;
      for (var ki = 0; ki < Math.abs(sig); ki++) {
        var st = sig > 0 ? C.sharp[ki] : C.flat[ki];
        out.push(MN.accidental(sig > 0 ? 1 : -1, kx + ki * 1.05 * S, staffBot - st * half, S, 'fb-keysig'));
      }
      var tx = kx + ksw * 1.05 * S + 1.2 * S;
      if (first) {
        out.push(txt(tx, staffTop + 2 * S, String(t.meter[0]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
        out.push(txt(tx, staffBot, String(t.meter[1]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
      }
      if (showBass) {
        for (var bl = 0; bl < 5; bl++) out.push(line(hx, bassTop + bl * S, bx, bassTop + bl * S, Math.max(1, S * 0.11), 'fb-staffline'));
        out.push(MN.clef(lowClef, hx + 0.7 * S, bassBot, half, 'fb-clef'));
        for (var bki = 0; bki < Math.abs(sigB); bki++) {
          out.push(MN.accidental(sigB > 0 ? 1 : -1, kx + bki * 1.05 * S, bassBot - (sigB > 0 ? CB.sharp[bki] : CB.flat[bki]) * half, S, 'fb-keysig'));
        }
        if (first) {
          out.push(txt(tx, bassTop + 2 * S, String(t.meter[0]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
          out.push(txt(tx, bassBot, String(t.meter[1]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
        }
      }
      if (showTab) {
        var tabBot = tabTop + (tabLines - 1) * tabGap;
        for (var tl = 0; tl < tabLines; tl++) out.push(line(hx, tabTop + tl * tabGap, bx, tabTop + tl * tabGap, Math.max(1, S * 0.1), 'fb-staffline fb-tabline'));
        var tabMid = (tabTop + tabBot) / 2, tabStep = Math.min(1.7 * S, (tabBot - tabTop) / 3);
        ['T', 'A', 'B'].forEach(function (ch, ci) {
          out.push(txt(hx + 1.7 * S, tabMid + (ci - 1) * tabStep + 0.75 * S, ch, 'fb-tab-clef', ' font-size="' + (1.45 * S) + '" text-anchor="middle"'));
        });
      }
      if (showPos) {
        out.push(txt(hx + 1.7 * S, posTop + POSH / 2 + 0.7 * S, window.FakeBookPosition.TAG[view.pos.inst], 'fb-tab-clef', ' font-size="' + (1.05 * S) + '" text-anchor="middle"'));
        out.push(line(hx, posTop, bx, posTop, Math.max(1, S * 0.08), 'fb-pos-rule'));
      }
      var sysBot = showTab ? tabTop + (tabLines - 1) * tabGap : showBass ? bassBot : staffBot;
      if (sysBot !== staffBot) out.push(line(hx, staffTop, hx, sysBot, Math.max(1, S * 0.13)));
      const rowLabel = ' font-size="'+(.93*S)+'"';
      if (fingerRow) out.push(txt(hx,fingerY+.34*S,'RH','fb-row-key fb-hand-key',rowLabel));
      if (opts.beatCounts !== 'off') out.push(txt(hx,rowsBottom+1.65*S,'Count','fb-row-key',rowLabel));
      var firstBar = sys.filter(function (b) { return b.i > 0; })[0];
      if (firstBar && firstBar.i > 1) out.push(txt(hx, chordBase - 1.5 * S + S, String(firstBar.i), 'fb-barnum', ' font-size="' + Math.max(screen ? 10 : 0, 1.05 * S).toFixed(1) + '"'));

      // Minor songs are numbered from their own tonic here (1−), not from the relative major (6−), so say what 1 is.
      if (first && opts.chordSymbols !== false && /nashville$/.test(opts.chordLabels)) {
        out.push(txt(hx, chordBase, '1 = ' + noteName(view.writtenKey), 'fb-row-key fb-nash-key', ' font-size="' + Math.max(screen ? 10 : 0, 1.05 * S).toFixed(1) + '"'));
      }

      var lastChordRight = -Infinity;
      sys.forEach(function (b, k) {
        var lp = b.lead, atX = b.x + lp * set.squeeze;
        b.cols.forEach(function (c, i) { c.x0 = atX; c.head = atX + c.acc * set.squeeze; atX += set.bars[k].w[i] * set.squeeze; });
        b.pieces.forEach(function (pc) { var c = b.cols.find(function (x) { return near(x.rel, pc.rel); }); pc.x0 = c.x0; pc.head = c.head; });
        var xAt = function (rel) {                       // x of the musical time rel, for chord symbols
          var ps = b.slots || b.pieces;
          if (!ps || !ps.length) {
            return b.x + lp + (b.w - lp - padR) * (b.len > 0 ? Math.min(1, Math.max(0, rel / b.len)) : 0);
          }
          for (var i = 0; i < ps.length; i++) {
            if (near(ps[i].rel, rel)) return ps[i].head;
          }
          for (var i = 0; i < ps.length; i++) {
            if (ps[i].rel > rel) {
              if (i === 0) {
                var frac0 = ps[0].rel > EPS ? Math.min(1, Math.max(0, rel / ps[0].rel)) : 0;
                return (b.x + lp) + (ps[0].head - (b.x + lp)) * frac0;
              }
              var a = ps[i - 1];
              var dRel = ps[i].rel - a.rel;
              return dRel > EPS ? a.head + (ps[i].head - a.head) * (rel - a.rel) / dRel : a.head;
            }
          }
          var last = ps[ps.length - 1];
          var lastDur = (last.len || last.real || last.d || (b.len - last.rel));
          var barEnd = b.x + b.w - padR;
          var frac = lastDur > EPS ? Math.min(1, Math.max(0, (rel - last.rel) / lastDur)) : 0;
          return last.head + (barEnd - last.head) * frac;
        };
        if (b.tsMeter) {
          // The new meter, engraved like the opening time signature (and stacked in the tab, as guitar books do).
          var tsx = b.x + 0.35 * S + b.tsW / 2, tsAttrs = ' font-size="' + (2.75 * S) + '" text-anchor="middle"';
          var tsPair = function (top, bot, attrs) { out.push(txt(tsx, top, String(b.tsMeter[0]), 'fb-timesig', attrs)); out.push(txt(tsx, bot, String(b.tsMeter[1]), 'fb-timesig', attrs)); };
          tsPair(staffTop + 2 * S, staffBot, tsAttrs);
          if (showBass) tsPair(bassTop + 2 * S, bassBot, tsAttrs);
          if (showTab) {
            var tabH = (tabLines - 1) * tabGap;
            tsPair(tabTop + tabH / 2 - 0.05 * S, tabTop + tabH - 0.15 * S, ' font-size="' + Math.min(2.75 * S, tabH * 0.55).toFixed(1) + '" text-anchor="middle"');
          }
        }
        if (b.section) {
          // Above the chords, so the first chord of the section stays over its beat.
          var secText = String(b.section), secBoxW = Math.min(W - 2, Math.max(1.7 * S, textEm(secText, 'sans') * 1.05 * S + 0.9 * S));
          var secX = Math.max(1, Math.min(b.x + (k === 0 ? 0.3 * S : 0.1 * S), W - secBoxW - 1)), secY = chordBase - .9 * chordFont - 1.95 * S;
          var secBoxH = 1.6 * S;
          out.push('<g class="fb-section-tag"><rect x="' + secX.toFixed(1) + '" y="' + secY.toFixed(1) + '" width="' + secBoxW.toFixed(1) + '" height="' + secBoxH.toFixed(1) + '" rx="' + (0.35 * S).toFixed(1) + '" class="fb-sec-bg"/><text x="' + (secX + secBoxW / 2).toFixed(1) + '" y="' + (secY + secBoxH * 0.72).toFixed(1) + '" class="fb-sec-txt" font-size="' + (1.1 * S).toFixed(1) + '" text-anchor="middle">' + MN.escape(secText) + '</text></g>');
        }
        // chord symbols
        if (k === 0) lastChordRight = -Infinity;             // kept across bar lines: a long label may reach into the next bar
        // An imported score's opening rests (a count-in, a drum intro) carry no chord name: nothing sounds there yet.
        shownChords(b).forEach(function (o) {
          var cx = xAt(o.c.start - b.start) - 0.4 * S;
          if (cx < lastChordRight + 0.6 * S) {
            cx = lastChordRight + 0.6 * S;
          }
          var lab = sheetChordLabels(o.c, view.writtenKey), labSize = chordFont;
          var shown = lab.main ? closeSigns(MN.escape(lab.main), signGaps) : fnLabelMarkup(lab, labSize);
          var textEstWidth = chordWidth(lab);
          // At the end of a line a long label slides left of its beat rather than off the paper.
          if (k === sys.length - 1 && cx + textEstWidth > bx) cx = Math.min(cx, Math.max(lastChordRight + 0.6 * S, b.x, bx - textEstWidth));
          lastChordRight = cx + textEstWidth;
          chordSymbolX[o.ci] = cx;
          if(opts.chordSymbols===false)return;
          out.push('<text class="fb-chord' + (lab.main ? '' : ' fb-chord-fn') + (o.ci === chordSel ? ' is-sel' : '') + '" data-ci="' + o.ci + '" x="' + cx.toFixed(1) + '" y="' + chordBase.toFixed(1) + '" font-size="' + (1.75 * S * chordScale) + '" tabindex="0" role="button" aria-label="Chord ' + MN.escape(chordName(o.c)) + (lab.fn ? ', ' + MN.escape(lab.fn) : '') + ', bar ' + b.i + '">' + shown + (lab.main && lab.fn ? '<tspan class="fb-fn" dx="' + (0.45 * S).toFixed(1) + '" font-size="' + (1.3 * S * chordScale).toFixed(1) + '">' + fnLabelMarkup(lab, 1.3 * S * chordScale) + '</tspan>' : '') + '</text>');
        });
        // Dynamics under the staff, where each one takes effect.
        sysDyn.forEach(function (d) {
          if (d.start < b.start - EPS || d.start >= b.start + b.len - EPS) return;
          out.push('<text class="fb-dyn" x="' + f1(xAt(d.start - b.start)) + '" y="' + f1(dynY) + '" font-size="' + f1(1.7 * S) + '"><title>Dynamic: ' + MN.escape(d.mark) + '</title>' + MN.escape(d.mark) + '</text>');
        });
        // A second line's head moves right when it is a second or unison under the tune; the tune's dots then clear it too.
        var v2Aside = function (pc, hw) {
          if (!showV2 || !b.v2Bar) return 0;
          var low = b.v2Bar.pieces.find(function (x) { return x.p && near(x.rel, pc.rel); });
          var tune = low && view.written.find(function (e) { return e.p && near(e.start, view.voice2[low.idx].start); });
          var hi = low && Math.max.apply(null, view.voice2[low.idx].ps.map(function (p) { return p.dia; }));
          return tune && Math.abs(tune.p.dia - hi) <= 1 ? hw - 0.1 * S : 0;
        };
        // accidental memory per bar
        var placedBar = [], infoByPiece = new Map();
        b.pieces.forEach(function (pc) {
          var base = BASE[pc.d] || [pc.d, 0], cx;
          if (pc.rest) {
            var mid = staffTop + 2 * S;
            if (opts.breathHints && (pc.whole || pc.d>=1) && (opts.player === 'voice' || (profileOf(opts.player) || {}).family === 'wind')) {
              out.push(txt(pc.whole ? b.x+b.w/2 : pc.head,staffTop-.3*S,'ʼ','fb-breath',' font-size="'+(2*S)+'" aria-label="Breath opportunity"'));
            }
            if (pc.whole || base[0] === 4) {
              cx = pc.whole ? b.x + b.w / 2 : pc.head + 0.6 * S;
              out.push('<rect class="fb-rest" x="' + (cx - 0.6 * S).toFixed(1) + '" y="' + (staffTop + S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>');
            } else if (base[0] === 2) {
              cx = pc.head + 0.6 * S;
              out.push('<rect class="fb-rest" x="' + (cx - 0.6 * S).toFixed(1) + '" y="' + (mid - 0.5 * S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>');
            } else {
              cx = pc.head + 0.2 * S;
              out.push(MN.glyph(base[0] === 1 ? 'restQuarter' : base[0] === 0.5 ? 'rest8' : 'rest16', cx, mid, S, 'fb-restg'));
              if (base[1]) out.push(restDot(cx, mid));
            }
            return;
          }
          var ny = staffBot - stepOf(pc.p) * half, nx = pc.head + headW / 2;
          var hw = headWidth(base[0]);
          var g = ['<g class="fb-n' + (pc.heads.length > 1 ? ' fb-treble-chord' : '') + '" data-idx="' + pc.idx + '">'];
          var ledgers = new Map(), dots = new Set(), namedHeads = [];
          var heads = pc.heads.map(function (head) {
            var px = nx + head.offset, py = staffBot - head.step * half;
            MN.ledgerSteps(head.step).forEach(function (ls) {
              var span = ledgers.get(ls) || [px, px];
              ledgers.set(ls, [Math.min(span[0], px), Math.max(span[1], px)]);
            });
            return { x: px, y: py };
          });
          ledgers.forEach(function (span, ls) {
            var ly = staffBot - ls * half;
            g.push(line(span[0] - hw / 2 - 0.45 * S, ly, span[1] + hw / 2 + 0.45 * S, ly, Math.max(1, S * 0.12)));
          });
          pc.heads.forEach(function (head, i) {
            var xy = heads[i], p = head.p;
            if (head.accidental >= 0) g.push(MN.accidental(p.a, nx + pc.leftOffset - hw / 2 - (head.accidental + 1) * 1.3 * S, xy.y, S));
            if (namesOn) namedHeads.push(nameHead(p, xy.x, xy.y, base[0], keyAcc(sig, p.l)));
            else g.push(plainHead(p,base[0],xy.x - hw / 2, xy.y));
            if (base[1]) {
              var dotStep = head.step + (mod(head.step, 2) === 0 ? 1 : 0);
              while (dots.has(dotStep)) dotStep -= 2;
              dots.add(dotStep);
              g.push('<circle cx="' + (nx + Math.max(pc.rightOffset, v2Aside(pc, hw)) + hw / 2 + 0.5 * S).toFixed(1) + '" cy="' + (staffBot - dotStep * half).toFixed(1) + '" r="' + (0.17 * S).toFixed(2) + '" fill="currentColor"/>');
            }
          });
          if (bowRow && line1[pc.idx] && line1[pc.idx].bowMark && !pc.tieFrom) g.push(strokeMark(line1[pc.idx].bow, nx, chordBase + 0.55 * S));
          if (pc.mk) {
            var mk = pc.mk, yTop = Math.min.apply(null, heads.map(function (h) { return h.y; })), yBot = Math.max.apply(null, heads.map(function (h) { return h.y; }));
            if (mk.st && strokeRow && !bowRow) g.push(strokeMark(mk.st, nx, chordBase + 0.55 * S));
            if (pc.rollW) g.push(rollMark(mk.ar, pc.x0 + pc.graceW + 0.45 * S, yTop - 0.6 * S, yBot + 0.6 * S));
            // Grace notes: small slashed eighths just ahead of the note, a step count away from its top note.
            if (pc.graceW) mk.g.forEach(function (gn, gi) {
              var gStep = pc.heads[0].step + gn.d, gx = pc.x0 + 0.55 * S + gi * 1.15 * S, gy = staffBot - gStep * half, r = 0.4 * S;
              MN.ledgerSteps(gStep).forEach(function (ls) { var ly = staffBot - ls * half; g.push(line(gx - 0.75 * r - 0.35 * S, ly, gx + 0.75 * r + 0.35 * S, ly, Math.max(1, S * 0.1))); });
              var sx = gx + 0.36 * S, sTop = gy - 2.3 * S;
              g.push('<g class="fb-grace"><title>Grace note</title><ellipse cx="' + f1(gx) + '" cy="' + f1(gy) + '" rx="' + f1(r * 1.15) + '" ry="' + f1(r * 0.8) + '" transform="rotate(-20 ' + f1(gx) + ' ' + f1(gy) + ')" fill="currentColor"/>' +
                '<path d="M' + f1(sx) + ' ' + f1(gy) + 'V' + f1(sTop) + 'q' + f1(0.2 * S) + ' ' + f1(0.6 * S) + ' ' + f1(0.75 * S) + ' ' + f1(1.1 * S) + '" fill="none" stroke="currentColor" stroke-width="' + (0.1 * S).toFixed(2) + '"/>' +
                (gn.sl ? '<path d="M' + f1(sx - 0.55 * S) + ' ' + f1(sTop + 1.25 * S) + 'l' + f1(1.1 * S) + ' ' + f1(-0.75 * S) + '" stroke="currentColor" stroke-width="' + (0.1 * S).toFixed(2) + '"/>' : '') + '</g>');
            });
          }
          var info = { pc: pc, x: nx, y: ny, heads: heads, hw: hw, base: base[0], sys: si, g: g, namedHeads: namedHeads };
          placedBar.push(info);
          infoByPiece.set(pc, info);
          var tieIdx = stacked ? pc.staffIdx : pc.idx;
          (placed[tieIdx] = placed[tieIdx] || []).push(info);
          const vStep = vLabels && !pc.tieFrom && (!stacked || pc.melodyOnset) && view.violin.byIndex[pc.idx];
          if (vStep) {
            const n=vStep.spot, color=n && opts.vColors && (!vPaper || opts.vPaper==='color');
            if (vStep.lower) {
              const second=vStep.lower;
              g.push(txt(nx,violinY+1.4*S*vScale,fingerText(second),'fb-vlabel fb-vlower'+(color?' vs'+second.s:''),
                ' font-size="'+(1.12*S*vScale)+'" text-anchor="middle"'));
            }
            g.push('<title>'+MN.escape(explain(n)+(vStep.lower?' with '+explain(vStep.lower):''))+'</title>');
            g.push(txt(nx,violinY,fingerText(n)+(vStep.tricky?'!':''),'fb-vlabel'+(color?' vs'+n.s:''),
              ' font-size="'+(1.12*S*vScale)+'" text-anchor="middle"'));
          }
          if (namesUnder) g.push(txt(nx, staffBot + noteBot + 2.3 * S, pc.heads.map(function (h) { return opts.player==='voice' && opts.solfege ? syllable(h.p,view.writtenKey) : noteName(h.p); }).reverse().join(' '), 'fb-name', ' font-size="' + (1.15 * S) + '" text-anchor="middle"'));
        });
        // stems, flags and beams
        b.stemGroups.forEach(function (group) {
          var gr = group.map(function (pc) { return infoByPiece.get(pc); });
          if (gr[0].base >= 4) return;
          var up = gr[0].pc.up;
          var sx = function (n) { return up ? n.x + n.hw / 2 - 0.06 * S : n.x - n.hw / 2 + 0.06 * S; };
          var stemStart = function (n) { return n.heads[up ? n.heads.length - 1 : 0].y; };
          var stemEnd = function (n) { return n.heads[up ? 0 : n.heads.length - 1].y; };
          if (gr.length === 1) {
            var n = gr[0], tip = stemTip(stemEnd(n), up, S, staffTop + 2 * S);
            n.g.push(line(sx(n), stemStart(n), sx(n), tip, (0.12 * S).toFixed(2), 'fb-stem'));
            if (n.base <= 0.5) n.g.push(MN.glyph('flag' + (n.base === 0.25 ? '16' : '8') + (up ? 'Up' : 'Down'), sx(n), tip, S));
            n.up = up; n.tip = tip;
            return;
          }
          var xs = gr.map(sx), short = gr.map(function (n) { return n.base === 0.25; });
          var beam = beamLine({ xs: xs, ys: gr.map(stemEnd), up: up, S: S, mid: staffTop + 2 * S, sixteenths: short.some(Boolean) });
          gr.forEach(function (n, i) { n.up = up; n.tip = beam.at(xs[i]); n.g.push(line(xs[i], stemStart(n), xs[i], n.tip, (0.12 * S).toFixed(2), 'fb-stem')); });
          drawBeams(beam, xs, short, up);
        });
        placedBar.forEach(function (n) {
          n.g.push.apply(n.g, n.namedHeads);
          // Restart at each system. Repeated notes need only one cue.
          if (!n.pc.tieFrom && (!stacked || n.pc.melodyOnset)) {
            const digit = fingerAt[n.pc.idx];
            if (digit && digit !== previousFinger) {
              n.g.push('<g class="fb-digit"><title>Right hand · '+['','thumb','index','middle','ring','little finger'][digit]+'</title>'+
                txt(n.x, fingerY+.34*S, String(digit), 'fb-finger', ' font-size="' + (1.12*S) + '" text-anchor="middle"')+'</g>');
            }
            previousFinger = digit;
          }
          if(n.pc.idx>=0 && opts.paperBars===undefined){
            const radius=Math.max(9,S*.9);
            n.g.push('<circle class="fb-note-hit" data-pitch-index="'+n.pc.idx+'" cx="'+n.x+'" cy="'+n.y+'" r="'+radius+'" tabindex="0" role="button" aria-label="Edit '+MN.escape(noteName(n.pc.p)+n.pc.p.o)+'" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"/>');
          }
          n.g.push('</g>'); out.push(n.g.join(''));
        });
        // triplets: a 3 over each beat's worth (bracketed when the notes aren't beamed together)
        var trip = [], tripLen = 0;
        b.pieces.forEach(function (pc) {
          if (!pc.trip) { trip = []; tripLen = 0; return; }
          trip.push(pc); tripLen += pc.real;
          if (!near(tripLen, Math.round(tripLen))) return;
          var ns = placedBar.filter(function (n) { return trip.indexOf(n.pc) >= 0; });
          var up = ns.filter(function (n) { return n.up; }).length * 2 >= ns.length;
          var ys = ns.map(function (n) { return n.tip !== undefined ? n.tip : n.y; }).concat(up ? [staffTop + S] : [staffBot - S]);
          var ty = up ? Math.min.apply(null, ys) - 0.7 * S : Math.max.apply(null, ys) + 0.7 * S;
          var x1 = trip[0].head, x2 = trip[trip.length - 1].head + headW, xm = (x1 + x2) / 2;
          if (trip.some(function (pc) { return pc.d > 0.5; }) || trip.some(function (pc) { return pc.rest; })) {
            var hook = up ? 0.6 * S : -0.6 * S;
            out.push('<path class="fb-tuplet-br" d="M' + x1.toFixed(1) + ' ' + (ty + hook).toFixed(1) + ' V' + ty.toFixed(1) + ' H' + (xm - 0.8 * S).toFixed(1) + ' M' + (xm + 0.8 * S).toFixed(1) + ' ' + ty.toFixed(1) + ' H' + x2.toFixed(1) + ' V' + (ty + hook).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="' + (0.1 * S).toFixed(2) + '"/>');
          }
          out.push(txt(xm, ty + 0.45 * S, '3', 'fb-tuplet', ' font-size="' + (1.3 * S) + '" text-anchor="middle"'));
          trip = []; tripLen = 0;
        });
        if (showBass) drawStaffLine(b, xAt, { pieces: b.bassBar.pieces, events: bassEvents, bot: bassBot, top: bassTop, clef: CB, sig: sigB, cls: 'fb-bn', placed: bassPlaced, names: true, bbot: bbot });
        if (showV2 && b.v2Bar) drawStaffLine(b, xAt, { pieces: b.v2Bar.pieces, events: view.voice2, bot: staffBot, top: staffTop, clef: C, sig: sig, cls: 'fb-v2n', placed: v2Placed, over: view.written, up: false, skipRests: true });
        if (showTab) drawTabBar(b, xAt);
        if (showPos && view.pos.bars[b.i]) out.push(window.FakeBookPosition.draw(view.pos.inst, view.pos.bars[b.i], b.x, posTop, b.w, POSH, posS));
        if (shapesRowOn() || (showPos && opts.showAnalysis)) out.push(drawMeasureHelp(b, helpTop, helpH, S, showPos, saxCellsFor(b, placedBar), shapePlan, shapesH, noteFont));
        if (opts.beatCounts !== 'off') beatCountLabels(out, function (rel) { return Math.min(xAt(rel) + headW / 2, b.x + b.w - .5*S); }, rowsBottom + 1.65 * S, Math.floor(b.len + EPS), 'fb-lead-count', opts.beatCounts === 'written' ? b.pieces.map(function (pc) { return pc.rel; }) : beatGridPositions(opts.beatCounts, Math.floor(b.len + EPS)), b.pieces, { left: b.x + 2, right: b.x + b.w - 2 }, S, b.i === 0 && t.meter[1] === 4 ? Math.max(0,t.meter[0]-Math.ceil(b.len)) : 0);
        // bar line (through each staff of the system)
        var last = si === systems.length - 1 && k === sys.length - 1;
        var ex = b.x + b.w;
        var spans = [[staffTop, staffBot]];
        if (showBass) spans.push([bassTop, bassBot]);
        if (showTab) spans.push([tabTop, tabTop + (tabLines - 1) * tabGap]);
        spans.forEach(function (sp) {
          if (last) { out.push(line(ex - 0.9 * S, sp[0], ex - 0.9 * S, sp[1], Math.max(1, S * 0.12))); out.push('<rect x="' + (ex - 0.5 * S).toFixed(1) + '" y="' + sp[0].toFixed(1) + '" width="' + (0.5 * S).toFixed(1) + '" height="' + (sp[1] - sp[0]).toFixed(1) + '" fill="currentColor"/>'); }
          else {
            var next = bars[bars.indexOf(b) + 1];
            if (next && next.section && next.i > 1) out.push(line(ex - .45 * S, sp[0], ex - .45 * S, sp[1], Math.max(1, S * 0.12)));
            out.push(line(ex, sp[0], ex, sp[1], Math.max(1, S * 0.12)));
          }
        });
        b.staffTop = staffTop;
        b.placedBar = placedBar;
      });
      if (showLyrics) {
        var sysNotes = [];
        sys.forEach(function (b) { (b.placedBar || []).forEach(function (n) { sysNotes.push(n); }); });
        verses.forEach(function (v, vi) {
          var vy = lyricTop + vi * lyricRowH, items = [];
          sysNotes.forEach(function (n) {
            if (n.pc.tieFrom || (stacked && !n.pc.melodyOnset)) return;
            var word = syllableAt(n.pc.idx, vi);
            if (!word) return;
            var src = word.src, syl = word.syl, prefix = word.prefix, halfW = word.half;
            var srcSet = [src].concat(syl.extendsTo || []);
            var spanNotes = sysNotes.filter(function (m) {
              var mev = view.written[m.pc.idx];
              return mev && srcSet.indexOf(mev.src) >= 0;
            });
            var lyrIdxs = [];
            view.written.forEach(function (wev, widx) { if (srcSet.indexOf(wev.src) >= 0) lyrIdxs.push(widx); });
            items.push({
              n: n, src: src, syl: syl, prefix: prefix, halfW: halfW,
              x: Math.max(sys[0].x + 0.45 * S + halfW, n.x),
              lastN: spanNotes[spanNotes.length - 1] || n,
              spanCount: spanNotes.length,
              lyrIdxs: lyrIdxs
            });
          });
          for (var ii = 1; ii < items.length; ii++) {
            var prevIt = items[ii - 1], curIt = items[ii];
            var minGap = (prevIt.syl.hyphen ? 0.55 : 0.2) * S;
            var wantX = prevIt.x + prevIt.halfW + minGap + curIt.halfW;
            if (curIt.x < wantX) curIt.x = Math.min(curIt.n.x + 0.8 * S, wantX);
          }
          items.forEach(function (it, idx) {
            var nextIt = items[idx + 1];
            var gLyr = ['<g class="fb-lyr" data-idx="' + it.n.pc.idx + '" data-lyr-idx="' + it.lyrIdxs.join(' ') + '" data-verse="' + MN.escape(v.mark) + '">'];
            gLyr.push('<text class="fb-lyric" x="' + it.x.toFixed(1) + '" y="' + vy.toFixed(1) + '" font-size="' + (1.18 * S * lyricScale).toFixed(1) + '" text-anchor="middle">' +
              (it.prefix ? '<tspan class="fb-lyric-num">' + MN.escape(it.prefix) + '</tspan>' : '') +
              MN.escape(it.syl.text) + '</text>');
            if (it.syl.hyphen) {
              // One hyphen in the middle, or a few spread along a wide gap, so the eye is carried to the rest of the word.
              var from = it.x + it.halfW, gapW = (nextIt ? nextIt.x - nextIt.halfW : bx) - from, many = Math.max(1, Math.round(gapW / (9 * S)));
              for (var h = 0; h < many; h++) gLyr.push('<text class="fb-lyric-hyph" x="' + (gapW < .5 * S && !nextIt ? bx - .45 * S : from + gapW * (h + .5) / many).toFixed(1) + '" y="' + vy.toFixed(1) + '" font-size="' + (1.12 * S * lyricScale).toFixed(1) + '" text-anchor="middle">-</text>');
            } else if (it.spanCount > 1 || (it.syl.extendsTo && it.syl.extendsTo.length)) {
              var ex1 = it.x + it.halfW + 0.22 * S, ex2 = it.lastN.x + it.lastN.hw / 2;
              if (nextIt) ex2 = Math.min(ex2, nextIt.x - nextIt.halfW - 0.25 * S);
              if (ex2 > ex1 + 0.35 * S) gLyr.push(line(ex1, vy, ex2, vy, (0.11 * S).toFixed(2), 'fb-lyric-ext'));
            }
            gLyr.push('</g>');
            out.push(gLyr.join(''));
          });
        });
      }
      out.push('</g>');
      sys.endX = bx; sys.startX = header; sys.staffTop = staffTop;
      y = opts.beatCounts !== 'off' ? rowsBottom + 3 * S : (showBass || showTab || showPos || shapesRowOn() ? rowsBottom + 1.4 * S : staffBot + noteBot + (namesUnder ? 3.4 : 1.8) * S + lyricH + 1.4 * S);

      // One bar of a staff line that sits on the melody's time grid: the bass-clef staff, or the second right-hand voice
      // on the treble staff (cfg.up false: stems down). Notes and chords at the melody's x for the same beat.
      function drawStaffLine(b, xAt, cfg) {
        var mem = {}, infos = [], bp = cfg.pieces, bassTop = cfg.top, bassBot = cfg.bot, CB = cfg.clef, sigB = cfg.sig, bbot = cfg.bbot;
        bp.forEach(function (pc) {
          var base = BASE[pc.d] || [pc.d, 0], hx0 = xAt(pc.rel);
          if (pc.rest) {
            if (cfg.skipRests) return;
            var mid = bassTop + 2 * S, rx;
            if (pc.whole || base[0] === 4) { rx = pc.whole ? b.x + b.w / 2 : hx0 + 0.6 * S; out.push('<rect class="fb-rest" x="' + (rx - 0.6 * S).toFixed(1) + '" y="' + (bassTop + S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>'); }
            else if (base[0] === 2) { rx = hx0 + 0.6 * S; out.push('<rect class="fb-rest" x="' + (rx - 0.6 * S).toFixed(1) + '" y="' + (mid - 0.5 * S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>'); }
            else out.push(MN.glyph(base[0] === 1 ? 'restQuarter' : base[0] === 0.5 ? 'rest8' : 'rest16', hx0 + 0.2 * S, mid, S, 'fb-restg'));
            if (base[1]) out.push(restDot(hx0 + 0.2 * S, mid));
            return;
          }
          var ps = cfg.events[pc.idx].ps, hw = headWidth(base[0]), nx = hx0 + headW / 2;
          var steps = ps.map(function (p) { return p.dia - CB.bottom; });
          var lo = Math.min.apply(null, steps), hi = Math.max.apply(null, steps), up = cfg.up !== undefined ? cfg.up : (lo + hi) / 2 < 4;
          // A second (or unison) under the melody's note: this head moves right, so both can be read.
          var tune1 = cfg.over && cfg.over.find(function (e) { return e.p && near(e.start, cfg.events[pc.idx].start); });
          var aside = tune1 && Math.abs(tune1.p.dia - CB.bottom - hi) <= 1 ? hw - 0.1 * S : 0;
          nx += aside;
          var g = ['<g class="' + cfg.cls + '" data-idx="' + pc.idx + '">'], heads = [], ys = [], prev = null, shifted = false, accN = 0;
          ps.forEach(function (p, i) {
            var st = steps[i], ny = bassBot - st * half;
            MN.ledgerSteps(st).forEach(function (ls) { var ly = bassBot - ls * half; g.push(line(nx - hw / 2 - 0.45 * S, ly, nx + hw / 2 + 0.45 * S, ly, Math.max(1, S * 0.12))); });
            var mk = p.l + ':' + p.o, cur = mem[mk] !== undefined ? mem[mk] : keyAcc(sigB, p.l);
            if (!pc.tieFrom && cur !== p.a) { g.push(MN.accidental(p.a, nx - aside - hw / 2 - 1.3 * S - (accN % 2) * 1.1 * S, bassBot - st * half, S)); accN++; }
            mem[mk] = p.a;
            var off = prev !== null && st - prev === 1 && !shifted ? (up ? hw - 0.1 * S : -(hw - 0.1 * S)) : 0;   // seconds sit side by side
            shifted = off !== 0; prev = st;
            if (namesOn) heads.push(nameHead(p, nx + off, ny, base[0], keyAcc(sigB, p.l)));
            else g.push(plainHead(p,base[0],nx - hw / 2 + off, ny));
            if (base[1]) g.push('<circle cx="' + (nx + hw / 2 + 0.5 * S + Math.max(0, off)).toFixed(1) + '" cy="' + (ny - (mod(st, 2) === 0 ? (aside ? -half : half) : 0)).toFixed(1) + '" r="' + (0.17 * S).toFixed(2) + '" fill="currentColor"/>');
            ys.push(ny);
          });
          if (namesUnder && cfg.names) {
            var nameY = bassBot - bbot * half + 1.9 * S;
            ps.slice().sort(function (a, c) { return c.midi - a.midi; }).forEach(function (p, i) {
              g.push(txt(nx, nameY + i * 1.25 * S, noteName(p), 'fb-name', ' font-size="' + (1.15 * S) + '" text-anchor="middle"'));
            });
          }
          var info = { pc: pc, g: g, heads: heads, x: nx, ys: ys, hw: hw, base: base[0], up: up, cen: (lo + hi) / 2, sys: si };
          infos.push(info);
          (cfg.placed[pc.idx] = cfg.placed[pc.idx] || []).push(info);
        });
        // stems, flags and beams: eighths and sixteenths inside one beat are beamed together, as on the melody staff
        var groups = [], grp = [];
        infos.forEach(function (n, i) {
          var prevN = i ? infos[i - 1] : null;
          var adjacent = prevN && bp.indexOf(n.pc) === bp.indexOf(prevN.pc) + 1;
          if (n.base <= 0.5 && grp.length && adjacent && n.pc.beam === grp[0].pc.beam) grp.push(n);
          else { if (grp.length) groups.push(grp); grp = n.base <= 0.5 ? [n] : []; if (n.base > 0.5) groups.push([n]); }
        });
        if (grp.length) groups.push(grp);
        var sw = (0.12 * S).toFixed(2);
        groups.forEach(function (gr) {
          if (gr[0].base >= 4) return;
          if (gr.length === 1) {
            var n = gr[0], up = n.up, sx = up ? n.x + n.hw / 2 - 0.06 * S : n.x - n.hw / 2 + 0.06 * S;
            var y0 = up ? Math.max.apply(null, n.ys) : Math.min.apply(null, n.ys), tip = stemTip(up ? Math.min.apply(null, n.ys) : Math.max.apply(null, n.ys), up, S, cfg.up === undefined ? bassTop + 2 * S : up ? Infinity : -Infinity);
            n.g.push(line(sx, y0, sx, tip, sw, 'fb-stem'));
            if (n.base <= 0.5) n.g.push(MN.glyph('flag' + (n.base === 0.25 ? '16' : '8') + (up ? 'Up' : 'Down'), sx, tip, S));
            if (n.pc.trip) n.g.push(txt(n.x, up ? tip - 0.5 * S : tip + 1.4 * S, '3', 'fb-tuplet', ' font-size="' + (1.1 * S) + '" text-anchor="middle"'));
            return;
          }
          var gUp = cfg.up !== undefined ? cfg.up : gr.reduce(function (a, n) { return a + n.cen; }, 0) / gr.length < 4;
          var gsx = function (n) { return gUp ? n.x + n.hw / 2 - 0.06 * S : n.x - n.hw / 2 + 0.06 * S; };
          var xs = gr.map(gsx), short = gr.map(function (n) { return n.base === 0.25; });
          var beam = beamLine({ xs: xs, ys: gr.map(function (n) { return gUp ? Math.min.apply(null, n.ys) : Math.max.apply(null, n.ys); }), up: gUp, S: S,
            mid: cfg.up === undefined ? bassTop + 2 * S : gUp ? Infinity : -Infinity, sixteenths: short.some(Boolean) });
          gr.forEach(function (n, i) {
            n.up = gUp;
            n.g.push(line(xs[i], gUp ? Math.max.apply(null, n.ys) : Math.min.apply(null, n.ys), xs[i], beam.at(xs[i]), sw, 'fb-stem'));
          });
          drawBeams(beam, xs, short, gUp);
          var x1 = xs[0], x2 = xs[xs.length - 1], beamY = (beam.y1 + beam.y2) / 2;
          if (gr.some(function (n) { return n.pc.trip; })) out.push(txt((x1 + x2) / 2, gUp ? beamY - 0.6 * S : beamY + 1.7 * S, '3', 'fb-tuplet', ' font-size="' + (1.1 * S) + '" text-anchor="middle"'));
        });
        infos.forEach(function (n) { n.g.push(n.heads.join('')); n.g.push('</g>'); out.push(n.g.join('')); });
      }
      // One bar of tablature: the fret on each string at the moment each note starts. With Choose
      // fingerings on, each column is a button (one tab stop for the whole tab; arrows move along it).
      function drawTabBar(b, xAt) {
        var runs = [];
        view.tab.forEach(function (e, idx) {
          if (e.start < b.start - EPS || e.start >= b.start + b.len - EPS) return;
          var x = xAt(e.start - b.start) + headW / 2, at = e.start.toFixed(3), pinned = !!tabPinned[at], pick = tabPick && e.f.length, k = tabShiftAt[at] || 0;
          var run = runs[runs.length - 1];
          var hand = display.digits && view.leftHands[idx];
          if (k && run && run.k === k) run.x2 = x; else if (k) runs.push({ k: k, x1: x, x2: x }); else runs.push({ k: 0 });
          out.push('<g class="fb-tn' + (e.exception ? ' is-exception' : '') + (pinned ? ' is-pinned' : '') + (pick ? ' fb-tn-pick' : '') + '" data-idx="' + idx + '" data-tab-at="' + at + '"' +
            (pick ? ' role="button" tabindex="-1" aria-haspopup="dialog" aria-keyshortcuts="Enter ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowUp Shift+ArrowDown Delete" aria-label="' + MN.escape(tabColumnLabel(e, pinned, k) + (hand ? '. ' + hand.label + '. ' + hand.tip : '')) + '"' : '') + '>');
          if (e.exception) out.push('<title>' + MN.escape(e.exception) + '</title>');
          if (pick) out.push('<rect class="fb-tn-hit" x="' + (x - 1.3 * S).toFixed(1) + '" y="' + (tabTop - 2 * S).toFixed(1) + '" width="' + (2.6 * S).toFixed(1) + '" height="' + ((tabLines - 1) * tabGap + 4.2 * S).toFixed(1) + '" rx="' + (0.5 * S).toFixed(1) + '"/>');
          if (pinned) out.push('<path class="fb-tab-pin" d="M' + x.toFixed(1) + ' ' + (tabTop - 1.8 * S).toFixed(1) + 'l' + (0.45 * S).toFixed(1) + ' ' + (0.45 * S).toFixed(1) + 'l' + (-0.45 * S).toFixed(1) + ' ' + (0.45 * S).toFixed(1) + 'l' + (-0.45 * S).toFixed(1) + ' ' + (-0.45 * S).toFixed(1) + 'z"><title>Your pick</title></path>');
          var mark = hand?.barre ? 'B' : hand?.tricky ? '!' : tabHands[idx] !== undefined ? window.FakeBookFingering.ROMAN[tabHands[idx]] : '';
          if (tabPick && mark) out.push(txt(x, tabTop + (tabLines - 1) * tabGap + (1.85 + (display.names ? 1.12 : 0) + display.scale-1) * S, mark, 'fb-tab-hand', ' font-size="' + (0.95 * S) + '" text-anchor="middle"'));
          e.f.forEach(function (sf) {
            var ty = tabTop + (sf[0] - 1) * tabGap, label = String(sf[1]), unit = S * display.scale;
            var w = (label.length * .72 + .3) * unit;
            var voice = view.tabVoices[idx]?.[sf[0]], tone = display.colors && voice ? ' voice-' + voice : '';
            var pitch = view.tabTuning?.[sf[0]-1];
            var name = pitch == null ? '' : noteName(respell(pitch+sf[1],sig<0));
            out.push('<rect class="fb-tab-bg" x="' + (x-w/2) + '" y="' + (ty-.62*unit) + '" width="' + w + '" height="' + (1.24*unit) + '"/>');
            var digit = hand && hand.fingers[sf[0]]?.finger;
            if (digit) out.push(txt(x+w/2,ty-.12*unit,String(digit),'fb-hand-digit',' font-size="' + (.87*S) + '"'));
            out.push(txt(x,ty+.45*unit,label,'fb-tab-fret'+tone,' font-size="' + (1.25*unit) + '" text-anchor="middle"'));
            if (display.names && name) out.push(txt(x,ty+.62*unit+.85*S,name,'fb-tab-name'+tone,' font-size="' + (.94*S) + '" text-anchor="middle"'));
          });
          var mk = e.f.length ? markAt(e.start) : null;
          if (mk) {
            var strs = e.f.map(function (sf) { return sf[0]; }), hiS = Math.min.apply(null, strs), loS = Math.max.apply(null, strs);
            if (mk.st && tabMarkRow) out.push(strokeMark(mk.st, x, tabTop - 1.35 * S));
            if (mk.ar && strs.length > 1) out.push(rollMark(mk.ar, x - 1.15 * S, tabTop + (hiS - 1) * tabGap - 0.5 * S, tabTop + (loS - 1) * tabGap + 0.5 * S));
            // Grace notes: small frets just ahead of the note, on their own strings (moved with the key).
            if (mk.g) mk.g.forEach(function (g, gi) {
              if (!g.f) return;
              var gf = g.f[1] + (view.tabShiftSemis || 0);
              if (gf < 0 || gf > 24) return;
              var gx = x - (mk.ar ? 2.5 : 1.7) * S - gi * 1.1 * S, gy = tabTop + (g.f[0] - 1) * tabGap, gl = String(gf), gw = gl.length * 0.55 * S + 0.2 * S;
              out.push('<g class="fb-tab-grace"><title>Grace note</title><rect class="fb-tab-bg" x="' + (gx - gw / 2).toFixed(1) + '" y="' + (gy - 0.48 * S).toFixed(1) + '" width="' + gw.toFixed(1) + '" height="' + (0.96 * S).toFixed(1) + '"/>' +
                txt(gx, gy + 0.33 * S, gl, 'fb-tab-fret fb-tab-grace-fret', ' font-size="' + (0.92 * S).toFixed(1) + '" text-anchor="middle"') + '</g>');
            });
          }
          out.push('</g>');
        });
        // 8va ---┐ over each run of beats moved by the same octaves (8vb under-reads the same way on tab)
        runs.forEach(function (r) {
          if (!r.k) return;
          var y = tabTop - 2.35 * S - tabMarkRow, label = OCT_MARK[r.k] || '', x1 = r.x1 - 0.7 * S, tw = label.length * 0.78 * S, x2 = Math.max(r.x2 + 0.8 * S, x1 + tw + 0.6 * S);
          out.push('<g class="fb-tab-oct"><title>' + MN.escape('Tab ' + octaveWords(r.k) + ' than the staff') + '</title>' +
            txt(x1, y + 0.4 * S, label, 'fb-tab-oct-label', ' font-size="' + (1.3 * S).toFixed(1) + '"') +
            (x2 > x1 + tw + 0.3 * S ? '<path class="fb-tab-oct-line" d="M' + (x1 + tw + 0.25 * S).toFixed(1) + ' ' + y.toFixed(1) + 'H' + x2.toFixed(1) + 'v' + ((r.k > 0 ? 0.55 : -0.55) * S).toFixed(1) + '" stroke-width="' + (0.1 * S).toFixed(2) + '"/>' : '') + '</g>');
        });
      }
    });

    // Slurs, dots and breath commas over the melody, once every note has its place.
    function drawArticulation() {
      var order = Object.keys(line1).map(Number).filter(function (i) { return placed[i]; }).sort(function (a, b) { return a - b; }), open = null;
      var top = function (n) { return Math.min(n.heads[0].y - .5 * S, n.up && n.tip !== undefined ? n.tip : Infinity); };
      var foot = function (n) { return Math.max(n.heads[n.heads.length - 1].y + .5 * S, !n.up && n.tip !== undefined ? n.tip : -Infinity); };
      order.forEach(function (i, k) {
        var m = line1[i], n = placed[i][0], last = placed[i][placed[i].length - 1], stemUp = n.up !== false;
        if (m.slur === 'start') open = [];
        if (m.slur && open) open.push(n);
        if (m.slur === 'end' && open) { drawSlur(open); open = null; }
        if (m.short) out.push('<circle class="fb-stac" cx="' + f1(n.x) + '" cy="' + f1(stemUp ? n.heads[n.heads.length - 1].y + 1.05 * S : n.heads[0].y - 1.05 * S) + '" r="' + f1(.2 * S) + '" fill="currentColor"><title>Short</title></circle>');
        if (view.breaths.has(i)) {
          var after = order[k + 1] !== undefined && placed[order[k + 1]][0], x = after && after.sys === last.sys ? (last.x + after.x) / 2 + .3 * S : systems[last.sys].endX - .6 * S;
          out.push(txt(x, systems[last.sys].staffTop - .3 * S, 'ʼ', 'fb-breath', ' font-size="' + (2 * S) + '" aria-label="Breathe here"'));
        }
      });
      function drawSlur(list) {
        var under = list.every(function (n) { return n.up !== false; }), dir = under ? 1 : -1, sides = [];
        list.forEach(function (n) { var s = sides[sides.length - 1]; if (s && s[0].sys === n.sys) s.push(n); else sides.push([n]); });
        sides.forEach(function (part, p) {
          var edge = function (n) { return (under ? foot(n) : top(n)) + dir * .25 * S; }, a = part[0], z = part[part.length - 1];
          var x1 = p ? systems[a.sys].startX - .8 * S : a.x, x2 = p < sides.length - 1 ? systems[z.sys].endX - .3 * S : z.x, y1 = edge(a), y2 = edge(z);
          if (x2 - x1 < S) return;
          // Tall enough to clear the notes in between, but never a hoop.
          var h = Math.min(1.3 * S, .7 * S + (x2 - x1) * .04);
          part.forEach(function (n) { var u = (n.x - x1) / (x2 - x1); if (u > .08 && u < .92) h = Math.max(h, dir * (edge(n) - y1 - (y2 - y1) * u) / (2 * u * (1 - u))); });
          h = Math.min(h, 4 * S);
          var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          out.push('<path class="fb-slur" d="M' + f1(x1) + ' ' + f1(y1) + 'Q' + f1(mx) + ' ' + f1(my + dir * h * 1) + ' ' + f1(x2) + ' ' + f1(y2) + 'Q' + f1(mx) + ' ' + f1(my + dir * (h - .36 * S)) + ' ' + f1(x1) + ' ' + f1(y1) + 'Z" fill="currentColor"><title>Slur</title></path>');
        });
      }
    }

    // bass-staff and second-voice ties
    [bassPlaced, v2Placed].forEach(function (placedMap) { Object.keys(placedMap).forEach(function (idx) {
      var list = placedMap[idx];
      for (var i = 0; i < list.length - 1; i++) {
        var a = list[i], c = list[i + 1];
        if (!a.pc.tie) continue;
        var dir = a.up ? -1 : 1;
        a.ys.forEach(function (yy, j) {
          var cy = c.ys[j] !== undefined ? c.ys[j] : yy;
          var arc = function (x1, x2, y1) { return drawTie(x1, x2, y1, dir); };
          if (a.sys === c.sys) out.push(arc(a.x + a.hw / 2 - 0.1 * S, c.x - c.hw / 2 + 0.1 * S, yy));
          else { out.push(arc(a.x + a.hw / 2, systems[a.sys].endX - 0.2 * S, yy)); out.push(arc(systems[c.sys].startX - .5 * S, c.x - c.hw / 2, cy)); }
        });
      }
    }); });

    // ties
    Object.keys(placed).forEach(function (idx) {
      var list = placed[idx];
      for (var i = 0; i < list.length - 1; i++) {
        var a = list[i], c = list[i + 1];
        if (!a.pc.tie) continue;
        var dir = a.up !== false ? 1 : -1;
        var arc = function (x1, x2, yy) { return drawTie(x1, x2, yy, dir); };
        a.heads.forEach(function (head, j) {
          var next = c.heads[j];
          if (a.sys === c.sys) out.push(arc(head.x + a.hw / 2 - 0.1 * S, next.x - c.hw / 2 + 0.1 * S, head.y));
          else { out.push(arc(head.x + a.hw / 2, systems[a.sys].endX - 0.2 * S, head.y)); out.push(arc(systems[c.sys].startX - .5 * S, next.x - c.hw / 2, next.y)); }
        });
      }
    });

    if (line1) drawArticulation();

    var H = Math.ceil(y + 0.4 * S);
    sheetEl.innerHTML = '<svg class="fb-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="group" aria-label="' +
      MN.escape(t.raw.title + ' lead sheet, written in ' + keyLabel(view.writtenKey) + ', ' + t.meter.join('/') + ' time') + '">' + out.join('') + '</svg>';
    if (touchScore) expandChordTargets(sheetEl, W);
    sizeMeasureDiagrams(shapePlan);
    if (el('[data-fb-sheet-size]')) syncSheetSize();
    nowEls.clear(); nowBarEl = null; barEls = {};
    shapeEls = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-measure-shape'));
    indexHighlights();
    sheetEl.querySelectorAll('.fb-bar').forEach(function (r) { barEls[r.getAttribute('data-bar')] = r; });
    scoreNav.refresh();
    paintLoop();
    afterTabRender();
    if (opts.paperBars===undefined && typeof previewTarget==='number') revealPreviewBar(previewTarget);
  }

  // Keep the original SVG text for engraving. Adjacent chords share the
  // space between their centres so a close pair never steals the other's taps.
  function expandChordTargets(sheet, width) {
    // Measure every line before changing the DOM to avoid reflow per system.
    const rows = Array.from(sheet.querySelectorAll('.fb-system'), system =>
      Array.from(system.querySelectorAll('text.fb-chord'), text => {
        const x = Number(text.getAttribute('x'));
        const length = text.getComputedTextLength?.() || text.textContent.length * 9;
        return { text, length, center: x + length / 2 };
      }).sort((a,b) => a.center - b.center));
    rows.forEach(labels => {
      labels.forEach(({text, length, center}, i) => {
        const left = i ? (labels[i-1].center + center) / 2 : 0;
        const right = i+1 < labels.length ? (center + labels[i+1].center) / 2 : width;
        const w = Math.min(right-left, Math.max(44, length+8));
        if (w <= 0) return;
        const group = document.createElementNS(text.namespaceURI, 'g');
        const hit = document.createElementNS(text.namespaceURI, 'rect');
        for (const attr of ['class','data-ci','tabindex','role','aria-label']) {
          group.setAttribute(attr, text.getAttribute(attr));
          text.removeAttribute(attr);
        }
        hit.setAttribute('x', Math.max(left, Math.min(center-w/2, right-w)));
        hit.setAttribute('y', Math.max(0, Number(text.getAttribute('y')) - 29));
        hit.setAttribute('width', w);
        hit.setAttribute('height', 44);
        hit.setAttribute('fill', 'transparent');
        hit.setAttribute('aria-hidden', 'true');
        text.replaceWith(group);
        group.append(hit, text);
      });
    });
  }

  /* ================================================================ print notation */
  // Re-engraves the open score at paper width (zoom 1, four bars a line, whatever the screen is),
  // then cuts it between systems into letter pages with a title block. Built-in tunes and imported
  // scores (iReal, MusicXML, extra bass / tab staves) all print through the same path.
  var PRINT_W = 1000;           // engraving width in SVG units
  var SCORE_W = 1300;           // the same for an imported score's own engraving: staves about 6.5 mm tall on paper
  var PAPER_W = 694, PAPER_H = 915;   // letter minus lesson-print.css margins, in CSS px (a little slack)
  var PRINT_HEAD = 100, PRINT_RUN = 30, PRINT_FOOT = 40;
  var printRoot = null, printSerial = 0, openHandouts;

  function systemBands(svg) {
    var groups = svg.querySelectorAll('g.fb-system'), bands = [];
    if (groups.length) {
      Array.prototype.forEach.call(groups, function (g) { var b = g.getBBox(), bar=Number(g.dataset.startBar);
        var boundary=tune.scoreBars?.find(item=>item.bar===bar)?.start ?? (bar-1)*tune.M;
        var turn=tune.sectionsByBar?.[bar] ? .45 : (bar-1)%4===0 ? .12 : 0;
        if (!tune.chordsOnly && view.concert.some(e=>!e.p && e.start<boundary && e.start+e.dur>=boundary-EPS)) turn+=.3;
        if (view.concert.some(e=>e.p && e.start<boundary-EPS && e.start+e.dur>boundary+EPS)) turn-=.6;
        bands.push({ top: b.y - 4, bottom: b.y + b.height + 4, turn:turn }); });
      return bands;
    }
    // Drum chart: no groups, so find the rows by their staff lines.
    var ys = Array.prototype.map.call(svg.querySelectorAll('.fb-drum-staffline'), function (l) { return +l.getAttribute('y1'); })
      .filter(function (y, i, a) { return a.indexOf(y) === i; }).sort(function (a, b) { return a - b; });
    var cur = null;
    ys.forEach(function (y) {
      if (cur && y - cur.last < 30) cur.last = y; else { cur = { first: y, last: y }; bands.push(cur); }
    });
    return bands.map(function (b) { return { top: b.first - 30, bottom: b.last + 40 }; });
  }

  function printPages(svg, extra) {
    const vb=svg.viewBox.baseVal, scale=PAPER_W/vb.width;
    return paginate(systemBands(svg),vb.height,(PAPER_H-PRINT_HEAD-extra)/scale,
      (PAPER_H-PRINT_RUN)/scale,PRINT_FOOT/scale);
  }

  function endPrint() {
    document.body.classList.remove('fb-printing');
    if (printRoot) { printRoot.remove(); printRoot = null; }
  }
  window.addEventListener('afterprint', endPrint);

  // The per-bar diagram rows (sax fingerings, chord shapes) are HTML in a <foreignObject>. Safari lays that
  // out in its own coordinate space, so in a scaled, viewBox-sliced print page the diagrams drift off their
  // notes and onto the next system. In the print clone, redraw each row as native SVG at the same spot.
  function nativizeMeasureRows(c) {
    var NS = 'http://www.w3.org/2000/svg';
    Array.prototype.forEach.call(c.querySelectorAll('foreignObject.fb-measure-help'), function (fo) {
      var div = fo.firstElementChild, row = div && div.querySelector('.fb-measure-row');
      if (!row) return;
      var font = parseFloat(row.style.getPropertyValue('--shape-font')) || 10, head = parseFloat(row.style.getPropertyValue('--shape-head')) || 2.6 * font, x0 = Number(fo.getAttribute('x')) || 0, y0 = Number(fo.getAttribute('y')) || 0;
      var rowPx = parseFloat(row.style.height) || 0, g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'fb-print-shapes');
      Array.prototype.forEach.call(row.querySelectorAll('.fb-measure-shape'), function (sh) {
        var left = parseFloat(sh.style.left) || 0, top = parseFloat(sh.style.top) || 0, w = parseFloat(sh.style.width) || 0, sax = sh.classList.contains('fb-sx');
        var sv = sh.querySelector('svg');
        [['strong', 1, 1], ['.fb-shape-timing', 2.3, 0.9]].forEach(function (part) {
          var lab = sh.querySelector(':scope > ' + part[0]);
          if (!lab || !lab.textContent) return;
          var t = document.createElementNS(NS, 'text');
          t.setAttribute('x', (x0 + left + (sax ? w / 2 : 0)).toFixed(2));
          t.setAttribute('y', (y0 + top + part[1] * font).toFixed(2));
          t.setAttribute('text-anchor', sax ? 'middle' : 'start');
          t.setAttribute('font-size', (part[2] * font).toFixed(2));
          t.setAttribute('font-weight', part[1] === 1 ? '700' : '500');
          t.setAttribute('font-family', 'DM Sans, sans-serif');
          t.setAttribute('fill', '#111');
          // The number of the chord sits in a box, as on screen, so "10 F" can't be read as part of the name.
          var num = part[1] === 1 && lab.firstElementChild, text = lab.textContent;
          if (num && /^\d+$/.test(num.textContent.trim())) {
            var digits = num.textContent.trim(), size = part[2] * font, boxW = (.62 * digits.length + .5) * size, box = document.createElementNS(NS, 'rect'), n1 = t.cloneNode(false);
            box.setAttribute('x', t.getAttribute('x')); box.setAttribute('y', (y0 + top + .1 * font).toFixed(2));
            box.setAttribute('width', boxW.toFixed(2)); box.setAttribute('height', (1.18 * size).toFixed(2)); box.setAttribute('rx', (.18 * size).toFixed(2));
            box.setAttribute('fill', 'none'); box.setAttribute('stroke', '#111'); box.setAttribute('stroke-width', (.08 * size).toFixed(2));
            n1.setAttribute('x', (x0 + left + boxW / 2).toFixed(2)); n1.setAttribute('text-anchor', 'middle'); n1.textContent = digits;
            t.setAttribute('x', (x0 + left + boxW + .35 * size).toFixed(2));
            g.appendChild(box); g.appendChild(n1);
            text = text.replace(/^\s*\d+\s*/, '');
          }
          t.textContent = text;
          g.appendChild(t);
        });
        var vw = sv && parseFloat(sv.style.width), vh = sv && parseFloat(sv.style.height);
        if (!vw || !vh) return;
        var n = sv.cloneNode(true);
        n.removeAttribute('style');
        n.setAttribute('x', (x0 + left + (sax ? (w - vw) / 2 : 0)).toFixed(2));
        n.setAttribute('y', (y0 + top + head).toFixed(2));
        n.setAttribute('width', vw.toFixed(2));
        n.setAttribute('height', vh.toFixed(2));
        g.appendChild(n);
      });
      fo.parentNode.insertBefore(g, fo);
      row.remove();
      if (div.children.length) { fo.setAttribute('y', (y0 + rowPx).toFixed(2)); fo.setAttribute('height', Math.max(0, Number(fo.getAttribute('height')) - rowPx).toFixed(2)); }
      else fo.remove();
    });
  }

  // Builds the print pages. Returns false when there is nothing to print.
  function buildPrintRoot(settings = {}) {
    if (!view || !tune) return false;
    stop();
    endPrint();
    const serial=++printSerial;
    const assignment=handoutHeader(document,settings);
    const extra=(settings.student||settings.date||settings.lines?38:0)+(settings.task?46:0)+
      (settings.notes?76:0)+(settings.lines?54:0);
    opts.paperBars=Number(settings.bars)||0;
    var prevZoom = opts.zoom, prevPick = opts.tabPick, prevStyle = sheetEl.getAttribute('style'), svg, pages, W, clones = [];
    // Paper retains suggested fingers when requested, without interactive targets.
    // Biggest engraving that doesn't add a page: a short tune is blown up to fill the sheet, a long
    // score keeps the size that needs the fewest pages. [engraving width, zoom] from largest to smallest.
    var tries = opts.sheetView === 'drums' ? [[620, 1], [700, 1], [900, 1], [1000, 1]] : [[1000, 2], [1000, 1.75], [1000, 1.5], [700, 1], [900, 1], [1000, 1]];
    const sizes={standard:1,large:1.5,beginner:2};
    if (sizes[settings.size]) tries=opts.sheetView==='drums'
      ? [[Math.round(1000/sizes[settings.size]),1]] : [[1000,sizes[settings.size]]];
    var engrave = function (cfg) {
      opts.zoom = cfg[1];
      sheetEl.style.width = cfg[0] + 'px';
      sheetEl.style.maxWidth = 'none';
      renderSheet();
      svg = sheetEl.querySelector('svg');

      if (svg && opts.sheetView==='lead') {
        let limit=4;
        while (fitLabels(svg,svg.viewBox.baseVal.width) && !Number(settings.bars) && limit>1) {
          const max=Math.max(1,...Array.from(svg.querySelectorAll('.fb-system'),g=>g.querySelectorAll('.fb-bar').length));
          limit=Math.min(limit-1,max-1);
          if (limit<1) break;
          opts.paperLimit=limit;
          renderSheet();
          svg=sheetEl.querySelector('svg');
        }
        delete opts.paperLimit;
        svg.querySelectorAll('.fb-bar,.fb-tn-hit,.fb-tab-hand,.fb-tab-pin').forEach(node=>node.remove());
      }
      pages = svg ? printPages(svg,extra) : null;
    };
    try {
      if (opts.sheetView === 'arrangement' && tune.raw.score && tune.raw.score.musicxml) {
        if (!sheetEl.querySelector('.fb-arrangement-pages svg')) return false;
        // A phone's engraving has a bar or two on a line, which is dozens of pages on paper: engrave it again for paper.
        if (sheetEl.clientWidth < SCORE_W) { sheetEl.style.width = SCORE_W + 'px'; sheetEl.style.maxWidth = 'none'; renderSheet(); }
        var arrSvgs = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-arrangement-pages svg'));
        arrSvgs.forEach(function (arrSvg, i) {
          scorePages(arrSvg, { width: PAPER_W, first: PAPER_H - (i ? PRINT_RUN : PRINT_HEAD + extra), next: PAPER_H - PRINT_RUN,
            footer: i === arrSvgs.length - 1 ? PRINT_FOOT : 0 }).forEach(function (page) { clones.push(page.outerHTML); });
        });
      } else {
        engrave(tries[tries.length - 1]);
        if (!svg) return false;
        var fewest = pages.length;
        for (var k = 0; k < tries.length - 1; k++) {
          engrave(tries[k]);
          if (pages && pages.length <= fewest) break;
          if (k === tries.length - 2) engrave(tries[tries.length - 1]);
        }
        W = svg.viewBox.baseVal.width;
        pages.forEach(function (r) {
          var c = svg.cloneNode(true);
          c.removeAttribute('width'); c.removeAttribute('height');
          c.setAttribute('viewBox', '0 ' + r[0].toFixed(1) + ' ' + W + ' ' + (r[1] - r[0]).toFixed(1));
          c.setAttribute('focusable', 'false');
          c.setAttribute('preserveAspectRatio', 'xMinYMin meet');
          // The page box is usually taller than the slice (it fills whatever the title leaves), and an SVG draws
          // past its viewBox there, so clip to this page's systems or the next page's first one peeks in below.
          var NS = 'http://www.w3.org/2000/svg', cid = 'fb-print-clip-' + serial + '-' + clones.length;
          var cp = document.createElementNS(NS, 'clipPath'), cr = document.createElementNS(NS, 'rect'), cg = document.createElementNS(NS, 'g');
          cp.setAttribute('id', cid);
          cr.setAttribute('x', 0); cr.setAttribute('y', r[0].toFixed(1)); cr.setAttribute('width', W); cr.setAttribute('height', (r[1] - r[0]).toFixed(1));
          cp.appendChild(cr);
          cg.setAttribute('clip-path', 'url(#' + cid + ')');
          while (c.firstChild) cg.appendChild(c.firstChild);
          c.appendChild(cp); c.appendChild(cg);
          // Click targets and playback highlights are screen-only.
          Array.prototype.forEach.call(c.querySelectorAll('.fb-bar, .fb-tn-hit, .fb-tab-hand, .fb-tab-pin'), function (node) { node.remove(); });
          Array.prototype.forEach.call(c.querySelectorAll('.is-sel, .is-now'), function (node) { node.classList.remove('is-sel', 'is-now'); });
          nativizeMeasureRows(c);
          clones.push(c.outerHTML);
        });
      }
    } finally {
      delete opts.paperBars; delete opts.paperLimit;
      opts.zoom = prevZoom;
      opts.tabPick = prevPick;
      if (prevStyle === null) sheetEl.removeAttribute('style'); else sheetEl.setAttribute('style', prevStyle);
      renderSheet();
    }
    var esc = MN.escape;
    var title = el('[data-fb-title]').textContent, by = el('[data-fb-meta]').textContent;
    var keyline = el('[data-fb-keyline]').textContent, source = el('[data-fb-source]').textContent;
    var what = opts.sheetView === 'arrangement' ? 'Original arrangement' : opts.sheetView === 'drums' ? 'Drum notation' : 'Lead sheet · ' + (INSTR[opts.instr] ? INSTR[opts.instr].label : '');
    if (view.pianoLine) what='Piano · '+VOICING[opts.voicing].label;
    if (view.violin) what = 'Violin · '+violinStyles[violinStyle()][0]+' · '+(opts.vPos==='auto'?'Auto position':'Position '+opts.vPos) +
      (opts.vFingers && opts.vPaper!=='plain'?' · String + finger · 0 open · ↓ low · ↑ high · ! challenge':'');
    if (!view.violin && opts.sheetView === 'lead' && tabOn() && view.tab) {
      var styleName = view.tabInfo?.source === 'arrangement' ? el('[data-fb-tab-style]').selectedOptions[0]?.text : '';
      var pos = tabPosition(view.concertKey);
      what = ['Guitar tab',styleName,typeof pos === 'number' ? (pos ? 'Position '+pos : 'Open position') : '',
        prevPick && opts.tabPaper !== 'plain' ? 'Small digits = fingers 1–4' : ''].filter(Boolean).join(' · ');
    }
    var feel = STYLES[opts.style] ? STYLES[opts.style].label : '';
    var tempo = opts.tempo ? 'Tempo ' + opts.tempo + ' BPM' + (feel ? ' · ' + feel : '') : '';
    var count = clones.length;
    // One line under the music: the full source note stays on the lesson page.
    var credit = printFooter({ source: tune.raw && tune.raw.source || source, lyrics: tune.lyrics && tune.lyrics.credit,
      date: new Date().toLocaleDateString() });
    var pg = function (i) { return count > 1 ? '<span class="fb-print-pg">Page ' + (i + 1) + ' of ' + count + '</span>' : ''; };
    var html = clones.map(function (markup, i) {
      var head = i === 0
        ? '<header class="fb-print-title"><h1>' + esc(title) + '</h1>' + pg(i) +
          '<p class="fb-print-by">' + esc(by) + '</p><p class="fb-print-what">' + esc(what) + '</p>' +
          '<p class="fb-print-key">' + esc(keyline) + '</p><p class="fb-print-tempo">' + esc(tempo) + '</p></header>'
        : '<header class="fb-print-run"><strong>' + esc(title) + '</strong>' + pg(i) + '</header>';
      if (!i && markup.includes('fb-digit')) head += '<div class="fb-digit-key">RH · Keep the same finger until it changes. &nbsp; 1 thumb · 2 index · 3 middle · 4 ring · 5 little finger</div>';
      if (!i && markup.includes('fb-pulse-number')) head += '<div class="fb-digit-key">Count aloud · Tap on each numbered beat. Say any letters or &amp; between taps.</div>';
      var foot = i === count - 1
        ? '<footer class="fb-print-foot"><span>' + esc(credit[0]) + '</span><span>' + esc(credit[1]) + '</span></footer>'
        : '';
      return '<section class="fb-print-page">' + head + '<div class="fb-print-score">' + markup + '</div>' + foot + '</section>';
    }).join('');
    printRoot = document.createElement('div');
    printRoot.className = 'fb-print-root';
    printRoot.setAttribute('aria-hidden', 'true');
    printRoot.innerHTML = html;
    if (assignment.childElementCount) printRoot.querySelector('.fb-print-title').after(assignment);
    document.body.appendChild(printRoot);
    document.body.classList.add('fb-printing');
    return true;
  }

  function printNotation() { if (buildPrintRoot()) window.print(); }

  // Browser print (Ctrl/Cmd+P, Safari's Share → Print) bypasses the Print button; without this it prints the
  // live sheet, whose per-bar diagrams drift and whose page chrome comes along. Build the same pages for it.
  window.addEventListener('beforeprint', function () {
    if (document.body.classList.contains('fb-printing')) return;
    try { buildPrintRoot(); } catch (e) { endPrint(); }
  });

  /* ================================================================ audio */
  var ctx = null, master = null, bus = {}, kitBus = null, updateVenue = null;
  // Older iPad Pro models are now tight on Web Audio headroom in Safari.
  // Keep its audio thread clear of the most expensive niceties; notation and musical content
  // stay identical. iPadOS 13+ identifies itself as a Mac, hence the touch-point check.
  var iPadPlayback = /iPad/.test(navigator.userAgent || '') ||
    ((navigator.platform || '') === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iPadPlayback) root.classList.add('fb-ipad-playback');
  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    var kit = window.AudioKit && window.AudioKit.available() ? window.AudioKit : null;
    if (!AC) return false;
    // iPad Safari: Web Audio runs at the hardware rate and a second AudioContext on the page is resampled
    // against the first (wrong pitch/speed or crackle once the output route changes). Share AudioKit's one
    // context (the violin and tap-a-note previews already use it) instead of owning a private one.
    var next = kit ? kit.context({ latencyHint: 'playback' }) : ctx;
    if (!next) {
      // 'playback' asks iOS for bigger hardware buffers: far fewer underruns/crackles than the low-latency default.
      try { next = new AC({ latencyHint: 'playback' }); } catch (e) { next = new AC(); }
    }
    // 'playback' session: the iPad's silent switch must not mute the band.
    try { var session = navigator.audioSession, want = listening ? 'play-and-record' : 'playback'; if (session && session.type !== want) session.type = want; } catch (e) { /* read-only in some builds */ }
    if (next !== ctx) {
      ctx = next; master = null; bus = {};
      var wasRunning = ctx.state === 'running';
      ctx.addEventListener('statechange', function () {
        if (ctx.state === 'running') { wasRunning = true; return; }
        if (!wasRunning || ctx.state === 'closed') return;
        wasRunning = false;
        // A call, Siri or an app switch froze the clock; stop cleanly instead of leaving the playhead running over silence.
        if (P) { stop(); banner('Audio was interrupted (call, Siri or another app). Press Play to carry on.'); }
      });
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ctx.createGain(); master.gain.value = iPadPlayback ? 0.6 : 0.8;
      master.connect(comp);
      // The 4:1 compressor above is a leveller, not a ceiling: stacked voices could still pass 0 dBFS and clip.
      // A fast hard limiter last keeps peaks under it.
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.1;
      // The compressor-as-limiter has attack time and automatic makeup gain, so a loud chord + drum hit can still
      // overshoot full scale and clip the iPad's DAC. A tanh soft clipper last makes the output mathematically
      // incapable of exceeding +/-1: any overshoot is rounded off instead of hard-clipped.
      var clip = ctx.createWaveShaper(), curve = new Float32Array(2049);
      for (var ci = 0; ci < curve.length; ci++) curve[ci] = Math.tanh((ci / 1024 - 1) * 1.2) / Math.tanh(1.2) * 0.98;
      clip.curve = curve;
      comp.connect(limiter); limiter.connect(clip); clip.connect(ctx.destination);
      ['melody', 'singer', 'piano', 'bass', 'drums', 'click'].forEach(function (k) { bus[k] = ctx.createGain(); });
      updateVenue = createVenue(ctx,bus,master,iPadPlayback);
      updateVenue(opts);
      applyVolumes();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function applyVolumes() {
    if (!ctx) return;
    var scale = { singer: 0.5, melody: 0.5, piano: 0.32, bass: 0.6, drums: 0.9, click: opts.click === 'none' ? 0 : 0.7 };
    Object.keys(bus).forEach(function (k) { bus[k].gain.setTargetAtTime(scale[k] * Math.pow(opts.vol[k==='singer'?'melody':k] / 100, 1.5), ctx.currentTime, 0.03); });
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function env(g, t, peak, a, end, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * 0.7, t + a, 0.25);
    g.gain.setTargetAtTime(0.0001, end, rel);
  }
  // Live synth voices. Stacked chord, bass and lead notes on a 2017 iPad Pro overload the mix (and the audio thread),
  // so past the cap, steal the oldest lower-priority accompaniment voice instead of dropping melody notes.
  var activeVoices = [], MAX_LIVE = iPadPlayback ? 18 : 40;
  function trackVoice(g, sources, priority, sample) {
    if (activeVoices.length >= MAX_LIVE) {
      var victimIdx = -1;
      for (var vi = 0; vi < activeVoices.length; vi++) {
        if (victimIdx === -1 || activeVoices[vi].priority < activeVoices[victimIdx].priority) {
          victimIdx = vi;
          if (activeVoices[vi].priority === 0) break;
        }
      }
      var victim = activeVoices.splice(victimIdx >= 0 ? victimIdx : 0, 1)[0];
      if (victim) victim.stop(ctx.currentTime);
    }
    var cleaned = false;
    var entry = {
      priority: priority == null ? 1 : priority,
      stop: function (at) {
        if (cleaned) return;
        cleaned = true;
        var idx = activeVoices.indexOf(entry);
        if (idx >= 0) activeVoices.splice(idx, 1);
        var nowT = Math.max(ctx.currentTime, at == null ? ctx.currentTime : at);
        if (sample) return sample.kill(nowT);
        try {
          g.gain.cancelScheduledValues(nowT);
          g.gain.setTargetAtTime(0.0001, nowT, 0.008);
        } catch (_e) {}
        sources.forEach(function (s) { try { s.stop(nowT + 0.04); } catch (_e) {} });
      }
    };
    activeVoices.push(entry);
    if (sources[0]) {
      const cleanup = sources[0].onended;
      sources[0].onended = function () {
        if (cleanup) cleanup.call(this);
        cleaned = true;
        var idx = activeVoices.indexOf(entry);
        if (idx >= 0) activeVoices.splice(idx, 1);
        try { g.disconnect(); } catch (_e) {}
      };
    }
    return entry;
  }
  function warmRecordings(opening=false) {
    if (!P || el('[data-fb-synth]').checked || opts.mode === 'click') return;
    const loads = [];
    if (opts.singer && hasLyrics()) loads.push(prepareVowels());
    if (P.queue.some(e => e.kind === 'drum' || (e.kind === 'bass' && upright(opts)))) loads.push(prepareRhythm(ctx));
    if (window.MusicSampler) {
      const shift = shiftBetween(tune.key, view.concertKey).semis;
      const prepare = queue => {
        const requests = requestsFor(queue, opts, shift);
        if (requests.length) return window.MusicSampler.prepare(ctx, requests).catch(() => {});
      };
      if (opening) loads.push(prepare(P.queue.filter(e => e.b < P.bodyStart + 1)));
      const all = prepare(P.queue);
      if (!opening) loads.push(all);
    }
    return Promise.all(loads);
  }
  function recorded(bank, out, t, dur, m, vel, priority) {
    if (!window.MusicSampler || el('[data-fb-synth]').checked) return false;
    const voice = window.MusicSampler.startVoice(ctx, out, bank, m, vel * 1.55, t);
    if (!voice) return false;
    trackVoice(voice.env, voice.sources, priority, voice);
    voice.release(t + Math.max(.06, dur));
    return true;
  }
  function voiceLead(out, t, dur, m, vel) {
    if (opts.lead !== 'piano' && recorded(leadBank(opts.lead), out, t, dur * .94, m, vel, 2)) return;
    var end = t + Math.max(0.06, dur * 0.94), g = ctx.createGain();
    if (opts.lead === 'piano') return voicePiano(out, t, dur, m, vel * 1.4, 2);
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter();
    var lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(m) * 0.006, t + 0.35);
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    o1.frequency.value = o2.frequency.value = hz(m);
    if (opts.lead === 'flute') {
      o1.type = 'sine'; o2.type = 'triangle'; o2.detune.value = 4; f.type = 'lowpass'; f.frequency.value = 2600;
    } else {
      o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = -6; f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2400, t + 0.06); f.frequency.setTargetAtTime(1500, t + 0.06, 0.2);
    }
    var mix = ctx.createGain(); mix.gain.value = opts.lead === 'flute' ? 0.7 : 0.35;
    o1.connect(mix); o2.connect(mix); mix.connect(f); f.connect(g); g.connect(out);
    env(g, t, vel, 0.025, end, 0.05);
    var entry = trackVoice(g, [o1, o2, lfo], 2);
    [o1, o2, lfo].forEach(function (o) { o.start(t); o.stop(end + 0.4); });
    return entry;
  }
  function voicePiano(out, t, dur, m, vel, priority) {
    if (recorded('piano', out, t, dur, m, vel, priority ?? 0)) return;
    var end = t + Math.max(0.1, dur), g = ctx.createGain();
    // One oscillator and no per-note filter cuts the live node count by roughly two thirds on
    // iPad. Chords remain pitched and articulated, but leave enough DSP time for drums and bass.
    if (iPadPlayback) {
      var simple = ctx.createOscillator();
      simple.type = 'triangle'; simple.frequency.value = hz(m);
      simple.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.008);
      g.gain.setTargetAtTime(vel * 0.22, t + 0.008, 0.38);
      g.gain.setTargetAtTime(0.0001, end, 0.07);
      var sEntry = trackVoice(g, [simple], priority == null ? 1 : priority);
      simple.start(t); simple.stop(end + 0.45);
      return sEntry;
    }
    var f = ctx.createBiquadFilter(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine'; o1.frequency.value = hz(m); o2.frequency.value = hz(m) * 2; g2.gain.value = 0.25;
    f.type = 'lowpass'; f.frequency.setValueAtTime(4200, t); f.frequency.setTargetAtTime(1600, t, 0.4);
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.006);
    g.gain.setTargetAtTime(vel * 0.25, t + 0.006, 0.45);
    g.gain.setTargetAtTime(0.0001, end, 0.09);
    var pEntry = trackVoice(g, [o1, o2], priority == null ? 1 : priority);
    o1.start(t); o2.start(t); o1.stop(end + 0.6); o2.stop(end + 0.6);
    return pEntry;
  }
  // A plucked string loses its high partials faster than its fundamental.
  function voiceStrum(out,t,dur,m,vel,muted) {
    const string=ctx.createOscillator(), body=ctx.createBiquadFilter(), gain=ctx.createGain();
    const end=t+Math.max(.025,muted?Math.min(.105,dur):dur);
    string.type='sawtooth';
    string.frequency.value=hz(m);
    string.detune.setValueAtTime(5,t);
    string.detune.setTargetAtTime(0,t,.018);
    body.type='lowpass';
    body.frequency.setValueAtTime((muted?1800:3600)+vel*2600,t);
    body.frequency.setTargetAtTime(Math.max(450,hz(m)*1.6),t,muted?.014:.085);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(vel*.76,t+.003);
    gain.gain.setTargetAtTime(0,t+.003,muted?.034:.48);
    gain.gain.setTargetAtTime(0,end,.015);
    string.connect(body); body.connect(gain); gain.connect(out);
    trackVoice(gain,[string],0);
    string.start(t); string.stop(end+.09);
  }
  function voiceBass(out, t, dur, m, vel) {
    if (upright(opts)) {
      if (!el('[data-fb-synth]').checked && rhythmVoice(ctx, out, 'upright', t, vel, trackVoice, m, dur)) return;
    } else if (recorded('bass', out, t, dur * .92, m, vel, 1)) return;
    var end = t + Math.max(0.08, dur * 0.92), g = ctx.createGain(), f = ctx.createBiquadFilter();
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = 'sine'; o2.type = 'triangle'; o1.frequency.value = hz(m); o2.frequency.value = hz(m); g2.gain.value = 0.5;
    f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.setTargetAtTime(500, t, 0.08);
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.008);
    g.gain.setTargetAtTime(vel * 0.45, t + 0.008, 0.2);
    g.gain.setTargetAtTime(0.0001, end, 0.04);
    var bEntry = trackVoice(g, [o1, o2], 1);
    o1.start(t); o2.start(t); o1.stop(end + 0.3); o2.stop(end + 0.3);
    return bEntry;
  }
  function voiceClick(out, t, level) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = level === 2 ? 1900 : 1350;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level === 2 ? 0.3 : 0.2, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
    o.onended = function () { o.disconnect(); g.disconnect(); };
  }

  /* ================================================================ transport */
  var P = null;
  var profilePlayback = new URLSearchParams(location.search).has('profileScore');
  var SWING = 2 / 3;
  function scoreTiming() { return opts.mode === 'score' || opts.mode === 'changes'; }
  function swingOn() { return !scoreTiming() && opts.feel === 'swing'; }
  function sw(b) { return swingOn() ? swingBeat(b, P.bodyStart, SWING) : b; }
  function swInv(x) { return swingOn() ? swingBeat(x, P.bodyStart, SWING, true) : x; }
  function timeAt(b) { return P.anchorTime + (sw(b) - sw(P.anchorBeat)) * P.spb; }
  function beatAt(time) { return swInv(sw(P.anchorBeat) + (time - P.anchorTime) / P.spb); }
  function reanchor(fn) {
    if (!P) { fn(); return; }
    var now = ctx.currentTime, b = beatAt(now);
    fn();
    P.anchorBeat = b; P.anchorTime = now; P.spb = 60 / opts.tempo;
  }

  function loopRange() {
    var from = Math.max(1, Math.min(tune.bars, opts.from || 1));
    var to = Math.max(from, Math.min(tune.bars, opts.to || tune.bars));
    return { from: from, to: to };
  }
  function yours(bar, from) {
    if (opts.mode === 'band') return true;
    return opts.mode === 'trade' && Math.floor((bar - from) / 4) % 2 === 1;
  }

  var startPending = false, playToken = 0, speedUpTimers = [], progTimers = [], progVoices = [];
  var pausedState = null, currentPlayBar = 0, fbStopping = false;
  if (window.AudioKit && window.AudioKit.onStop) {
    window.AudioKit.onStop(function () { if (!fbStopping) stop(); });
  }
  function stopProg() {
    while (progTimers.length) clearTimeout(progTimers.pop());
    var t = ctx ? ctx.currentTime : 0;
    while (progVoices.length) { try { progVoices.pop().stop(t); } catch (_e) {} }
  }
  function play(immediate) {
    phraseCoach?.cancel();
    stopPreview();
    if (window.FakeBookGPPlayer) window.FakeBookGPPlayer.pause();
    stopProg();
    if (!ensureAudio()) return;
    if (window.AudioKit && window.AudioKit.notifyPlay) window.AudioKit.notifyPlay({ source: 'fake-book' });
    // iOS resumes a suspended context asynchronously; anchoring to its frozen clock would make the first notes late (and dropped).
    if (ctx.state !== 'running') {
      if (startPending) return;
      startPending = true;
      var tok = ++playToken;
      var go = function () { startPending = false; if (tok === playToken && ctx.state === 'running') play(immediate); };
      var rp; try { rp = ctx.resume(); } catch (e) { rp = null; }
      if (rp && rp.then) rp.then(go, function () { startPending = false; }); else startPending = false;
      return;
    }
    stop({ internal: true });
    hideBarPop();
    var M = tune.M, r = loopRange();
    // Playing from a clicked bar: the first pass starts there, later passes wrap back to the loop start.
    var sb = startBar >= r.from && startBar <= r.to ? startBar : r.from, first = { from: sb, to: r.to };
    var withPickup = !immediate && first.from === 1 && tune.pickup > 0, noClick = immediate || opts.click === 'none';
    var lanes = {};
    Object.keys(bus).forEach(function (k) { lanes[k] = ctx.createGain(); lanes[k].connect(bus[k]); });
    P = {
      space:vocalSpace(ctx,lanes,bus), lanes: lanes, kit: window.DrumEngine ? window.DrumEngine.create(ctx, lanes.drums) : null,
      spb: 60 / opts.tempo, anchorBeat: 0, anchorTime: ctx.currentTime + (immediate ? 0.02 : 0.12),
      lateEvents: 0,
      queue: [], qi: 0, ui: [], range: r, first: first, chorusLen: passLen(r), firstLen: passLen(first), k: 0,
      bodyStart: noClick ? (withPickup ? tune.pickup : 0) : (withPickup ? 2 : 1) * M, withPickup: withPickup, timer: 0, raf: 0
    };
    currentPlayBar = sb;
    P.scoreLanes = {};
    if (opts.mode === 'score') tune.raw.score.parts.forEach(function (part) {
      var gain = ctx.createGain(); gain.connect(lanes.piano); P.scoreLanes[part.id] = gain;
    });
    updateScoreGains();
    startScoring();
    // count-in bar (stepped in dotted quarters for 6/8), then (for tunes with a pickup) a bar of clicks ending with pickup notes
    var countStep = tune.meter[0] === 6 && tune.meter[1] === 8 ? 1.5 : 1;
    for (var b = noClick ? P.bodyStart : 0; b < P.bodyStart; b += countStep) {
      var nBeat = Math.round((b % M) / countStep);
      P.queue.push({ b: b, kind: 'click', level: near(b % M, 0) ? 2 : 1 });
      P.queue.push({ b: b, kind: 'ui', ui: 'beat', n: nBeat, count: true, label: b < M ? 'Count in: ' + (nBeat + 1) : 'Pickup: the tune starts before bar 1' });
    }
    appendChorus(0);
    const session = P;
    setPlaying(true);
    const opening = warmRecordings(true);
    function begin() {
      // Stop, seek or a new Play can supersede a pending decode.
      if (P !== session) return;
      // Render the first scheduling window off the transport clock. Even a
      // cold SATB render must leave the full lead time for the other players.
      const lead = immediate ? .045 : .12;
      if (opts.singer && hasLyrics() && opts.mode !== 'click') {
        for (const e of P.queue) {
          if (timeAt(e.b)-timeAt(0) >= LOOKAHEAD-lead) break;
          if (e.kind !== 'mel' || yours(e.bar,P.range.from)) continue;
          const sources = [];
          if (singGroup(ctx,P.lanes.singer,timeAt(e.b)-timeAt(0),timeAt(e.b+e.dur)-timeAt(e.b),
              view,e.idx,tune.lyrics.verses[0].bySrc,vocalOptions(),trackVoice,
              source=>sources.push(source),e.phrase)) e.openingSources = sources;
        }
      }
      P.anchorBeat = 0;
      P.anchorTime = ctx.currentTime + lead;
      P.timer = setInterval(tick, 25);
      tick();
      P.raf = requestAnimationFrame(uiLoop);
    }
    if (opening && noClick && !immediate) readyForAttack(opening).then(begin);
    else begin();
  }
  var startBar = 0;
  function passLen(rg) { return scoreTiming() ? scoreRange(rg).len : (rg.to - rg.from + 1) * tune.M; }
  // Where pass k begins on the beat clock, its range and its length (pass 0 may start mid-tune).
  function passInfo(k) {
    var rg = k === 0 ? P.first : P.range;
    return { rg: rg, len: k === 0 ? P.firstLen : P.chorusLen, off: k === 0 ? P.bodyStart : P.bodyStart + P.firstLen + (k - 1) * P.chorusLen, pickup: k === 0 ? P.withPickup : (rg.from === 1 && tune.pickup > 0) };
  }
  var scorePractice = {};
  function scoreRange(r) {
    var bars = tune.raw.score.bars, first = bars.filter(function (b) { return b.bar === r.from; })[0], last = bars.filter(function (b) { return b.bar === r.to; })[0];
    return { start: first.start, len: last.start + last.len - first.start };
  }
  function updateScoreGains() {
    if (!P || !P.scoreLanes) return;
    var solo = Object.keys(scorePractice).some(function (id) { return scorePractice[id].solo; });
    Object.keys(P.scoreLanes).forEach(function (id) {
      var state = scorePractice[id] || {};
      P.scoreLanes[id].gain.setTargetAtTime(state.mute || (solo && !state.solo) ? 0 : 1, ctx.currentTime, 0.01);
    });
  }
  function renderScoreParts() {
    var wrap = el('[data-fb-score-parts]'), score = tune.raw.score;
    if (wrap.querySelector('details')) wrap.dataset.open = wrap.querySelector('details[open]') ? '1' : '0';   // keep it as the reader left it
    wrap.hidden = !score || opts.mode !== 'score';
    wrap.innerHTML = score ? '<details class="fb-voices"' + (wrap.dataset.open === '1' ? ' open' : '') + '><summary>Voices · mute or solo (' + score.parts.length + ')</summary><p>Every written voice sounds on piano; the sheet shows the melody, a bass reduction and tab. Mute a voice to play it yourself, or solo voices to listen closely. Piano volume (Band settings) sets how loud the score is, and Tempo changes speed without changing pitch.</p>' + score.parts.map(function (p, i) {
      var state = scorePractice[p.id] || {};
      return '<fieldset><legend>' + MN.escape(p.label) + '</legend><label><input type="checkbox" data-score-mute="' + i + '"' + (state.mute ? ' checked' : '') + '> Mute</label> <label><input type="checkbox" data-score-solo="' + i + '"' + (state.solo ? ' checked' : '') + '> Solo</label></fieldset>';
    }).join('') + '</details>' : '';
  }
  // How a guitar chord is struck: seconds after the beat for each note of a strummed or rolled chord.
  // A down stroke runs from the lowest string up; an up stroke from the top down. A rolled (arpeggiated) chord
  // spreads wider. Cached per score, since appendScore runs every chorus.
  function appendScore(k) {
    var score = tune.raw.score, pi = passInfo(k), r = pi.rg, span = scoreRange(r), off = pi.off;
    var lo = pi.pickup ? -tune.pickup : span.start, hi = span.start + span.len, add = [];
    if (opts.mode === 'score') {
      var strum = scoreStrums(score);
      score.notes.forEach(function (n, ni) {
        if (n.start + n.dur <= lo + EPS || n.start >= hi - EPS) return;
        var start = Math.max(n.start, lo), ev = { b: off + start - span.start, kind: 'score', part: n.part, m: n.midi, dur: Math.min(n.start + n.dur, hi) - start, vel: n.vel || 1 };
        if (strum[ni] && start === n.start) ev.dt = strum[ni];
        add.push(ev);
      });
      // Grace notes: a quick note just before the beat (slashed) or on it.
      (score.graces || []).forEach(function (g) {
        if (g.start < lo + EPS || g.start >= hi - EPS) return;
        add.push({ b: off + g.start - span.start, kind: 'score', part: g.part, m: g.midi, dur: 0, sec: 0.075, dt: g.slash ? -0.075 : 0, vel: 0.9 });
      });
    }
    if (opts.mode === 'changes') view.concertChords.forEach(function (chord, ci) {
      if (chord.start + chord.dur <= lo + EPS || chord.start >= hi - EPS) return;
      // A reduction is a practice suggestion. Do not add a chord over silent music.
      if (!score.notes.some(function (n) { return n.start < chord.start + chord.dur && n.start + n.dur > chord.start; })) return;
      var grip = gripFor(ci);
      var notes = opts.posInst === 'guitar' && grip && grip.notes && grip.notes.length ? grip.notes : view.voicings[ci];
      var start = Math.max(chord.start, lo), duration = Math.min(chord.start + chord.dur, hi) - start;
      if (notes && notes.length) add.push({ b: off + start - span.start, kind: 'pno', ms: notes, dur: Math.max(.05, duration * .95), vel: .65, ci: ci });
      add.push({ b: off + start - span.start, kind: 'ui', ui: 'chord', ci: ci });
    });
    score.bars.forEach(function (b) {
      if (b.bar < r.from || b.bar > r.to) return;
      add.push({ b: off + b.start - span.start, kind: 'ui', ui: 'bar', bar: b.bar, meter: b.meter });
      for (var bt = 0; bt < b.len - EPS; bt += 4 / b.meter[1]) {
        add.push({ b: off + b.start + bt - span.start, kind: 'ui', ui: 'beat', n: Math.round(bt * b.meter[1] / 4) });
        var beatIndex = Math.round(bt * b.meter[1] / 4);
        var clickOn = opts.click === 'all' || (opts.click === 'one' && beatIndex === 0) ||
          (opts.click === 'backbeat' && (b.meter[0] === 3 ? beatIndex > 0 : beatIndex % 2 === 1)) ||
          (opts.click === 'gap' && Math.floor((b.bar - r.from) / 2) % 2 === 0);
        if (clickOn) add.push({ b: off + b.start + bt - span.start, kind: 'click', level: bt === 0 && opts.click !== 'backbeat' ? 2 : 1 });
      }
    });
    var times = {};
    if (opts.mode === 'score') [view.concert, view.bass || [], view.tab || []].forEach(function (events) { events.forEach(function (e) { if (e.start >= lo - EPS && e.start < hi - EPS) times[e.start] = true; if (e.dur && e.start + e.dur >= lo && e.start + e.dur < hi) times[e.start + e.dur] = true; }); });
    Object.keys(times).forEach(function (t) { add.push({ b: off + Number(t) - span.start, kind: 'ui', ui: 'score-note', start: Number(t) }); });
    if (!opts.loop) add.push({ b: off + pi.len, kind: 'end' });
    P.queue = P.queue.slice(P.qi).concat(add).sort(function (a, b) { return a.b - b.b; }); P.qi = 0;
  }
  /* The band's side of one time through, ready for the queue. Everything here is marked `band`, so a change to who plays
     can swap it while the tune keeps going (updateLiveBand). */
  function bandEvents(k) {
    if (opts.mode === 'melody' || opts.mode === 'click') return [];
    var M = tune.M, pi = passInfo(k), r = pi.rg, off = pi.off, tuneOff = (r.from - 1) * M, mel = view.concert, add = [];
    var g = function (tt) { return off + tt - tuneOff; }, gtr = tabSounds() ? view.guitarLine : null, playsOwn = ownedBy(gtr);
    // With a bass line in the score, the band's bass player can play it instead of making one up.
    var out = bandOut(), scoreBass = !out.has('bass') && writtenBass(), pianoPart = !gtr && !out.has('chords') && view.pianoLine;
    // Export and isolated drum exercises retain the exact written pattern.
    const accompaniment = bandPart(r, k, !!P.ui && opts.sheetView !== 'drums');
    accompaniment.forEach(function (e) {
      if (opts.sheetView==='drums' && e.kind==='drum' && !drumAllowed(opts.drumStudy,e.name,opts.style,e.t%M)) return;
      if (gtr && ((e.kind === 'pno' && playsOwn(OWN_CHORDS, e.t)) || (e.kind === 'bass' && playsOwn(OWN_BASS, e.t)))) return;
      e.b = g(e.t); add.push(e);
    });
    if (gtr) gtr.forEach(function (x) {
      var t = x.start, bar = t < 0 ? 0 : Math.floor(t / M + EPS) + 1, end = tuneOff + pi.len;
      if (t < 0 ? !pi.pickup : (t < tuneOff - EPS || t >= end - EPS)) return;
      add.push({ b: g(t), kind: 'ui', ui: 'score-note', start: t });
      // The student's bars: the whole guitar part is theirs, unless it is only being asked for the tune.
      if (opts.mode === 'band' || yours(bar, P.range.from)) return;
      x.under.forEach(function (n, i) { add.push({ b: g(t), kind: 'pno', guitar: true, ms: [n.midi], dur: Math.max(.1, Math.min(n.end, end) - t), vel: i ? .5 : .62, offset: i * .012 }); });
    });
    if (pianoPart) view.pianoLine.attacks.forEach(a=>{
      if (a.start<0 ? !pi.pickup : (a.start<tuneOff-EPS || a.start>=tuneOff+pi.len-EPS)) return;
      // Locked hands: the left hand doubles the tune, so it rests while the student plays the tune.
      if (view.pianoLine.style==='block' && a.hand==='left' && (opts.mode==='band' || yours(Math.floor(a.start/M+EPS)+1,P.range.from))) return;
      const ms=a.top==null?a.notes:a.notes.slice(0,-1);
      if (ms.length) add.push({b:g(a.start),kind:'pno',hand:a.hand,ms,dur:Math.min(a.end,tuneOff+pi.len)-a.start,vel:a.hand==='right'?.5:.62});
    });
    // Light up both hands, not only the tune.
    if (pianoPart && view.pianoLine.left) new Set([...view.pianoLine.attacks,...mel].map(x=>x.start)).forEach(at=>{
      if (at<0 ? !pi.pickup : (at<tuneOff-EPS || at>=tuneOff+pi.len-EPS)) return;
      add.push({b:g(at),kind:'ui',ui:'score-note',start:at});
    });
    if (scoreBass) {
      var lo = (r.from - 1) * M, hi = r.to * M;
      scoreBass.forEach(function (e) {
        if (e.start < lo - EPS || e.start >= hi - EPS || playsOwn(OWN_BASS, e.start)) return;
        add.push({ b: g(e.start), kind: 'bass', m: e.midi, dur: Math.max(0.1, Math.min(e.end, hi) - e.start - 0.05), vel: 0.75 });
      });
    }
    add.forEach(function (e) { e.band = true; });
    return add;
  }
  // Does the guitar tab that Play uses cover this job (its chords, its bass) at this moment?
  function ownedBy(gtr) {
    return function (list, t) { var x = gtr && gtr.filter(function (y) { return y.start <= t + EPS; }).pop() || gtr && gtr[0]; return !!x && list.indexOf(x.style) >= 0; };
  }
  // Practising one hand at the piano: only that hand sounds.
  function studied(add) {
    if (opts.player!=='piano' || opts.sheetView!=='lead' || opts.pianoStudy==='both') return add;
    const part = opts.pianoStudy==='left'?'bass':'mel';
    return add.filter(e=>['ui','click','end'].includes(e.kind) || (view.pianoLine?.left && e.kind==='pno' ? e.hand===opts.pianoStudy : e.kind===part));
  }
  // Drum exercises always have the whole band.
  function bandOut() { return opts.sheetView === 'drums' ? new Set() : sitting(opts.sitOut); }
  // The score's own bass line as the band plays it, or null when the band makes one up.
  function writtenBass() {
    if (opts.bassLine === 'band' || !view.scoreBass || (view.pianoLine && view.pianoLine.solo && !tabSounds() && !bandOut().has('chords'))) return null;
    return view.scoreBass.map(function (e) {
      var m = e.ps[0].midi;
      while (m < 28) m += 12;
      while (m > 55) m -= 12;
      return { start: e.start, end: e.start + e.dur, midi: m };
    });
  }
  // Every note the band has to leave room for, at the pitch it is heard: the tune (played or sung), the other singers, a harmony line, the guitar tab.
  function heardLines() {
    var gtr = tabSounds() ? view.guitarLine : null, out = [];
    var sung = opts.singer && hasLyrics() && opts.mode !== 'band' ? vocalLines(view, opts) : null;
    view.concert.forEach(function (e, i) {
      if (!e.p) return;
      var add = function (midi, who) { out.push({ start: e.start, end: e.start + e.dur, midi: midi, who: who }); };
      var plucked = gtr && opts.mode !== 'band' && gtr.find(function (x) { return near(x.start, e.start); });
      if (sung && sung[i]) sung[i].forEach(function (m, part) { add(m, part ? 'voices' : 'tune'); });
      else add(plucked && plucked.tune ? plucked.tune.midi : e.p.midi, 'tune');
      if (!gtr && view.harmony && view.harmony[i] && view.harmony[i].p) add(view.harmony[i].p.midi, 'voices');
    });
    if (gtr) gtr.forEach(function (x) { x.under.forEach(function (n) { out.push({ start: x.start, end: n.end, midi: n.midi, who: 'guitar' }); }); });
    return out;
  }
  // Chords, bass and drums for bars r.from to r.to, each made with the others in mind (ensemble-lineup.mjs), in the tune's own beats.
  function bandPart(r, k, live) {
    var out = bandOut(), solo = !tabSounds() && !out.has('chords') && view.pianoLine;
    var events = playBand({
      style: opts.style, meter: tune.M, from: r.from, to: r.to, bars: tune.bars, loop: opts.loop, pass: k, sections: tune.sectionsByBar,
      chords: view.concertChords, voicings: view.voicings, key: view.concertKey, melody: view.concert, pickup: tune.pickup,
      shapes: opts.compTone === 'both' ? view.guitarShapes || (view.guitarShapes = guitarShapes(view.concertChords, view.concertKey)) : null,
      lines: heardLines(), written: writtenBass(), comp: opts.compTone, sitOut: Array.from(out), shape: opts.bandShape, humanize: opts.humanize,
      adaptive: opts.adaptiveBand, live: live, mine: { piano: 'chords', guitar: 'chords', bass: 'bass' }[opts.player] || null,
    });
    // A written piano part replaces the band's chords, and one for a piano on its own is its own bass.
    return solo ? events.filter(function (e) { return e.cover === 'bass' ? !solo.solo : e.kind !== 'pno' && !(solo.solo && e.kind === 'bass'); }) : events;
  }
  function bandChanged() { updateLiveBand(); warmRecordings(); settingPictures(); }
  // Someone joined or left the band while it was playing: swap the notes still to come and keep the tune going.
  function updateLiveBand() {
    if (!P || scoreTiming() || opts.mode === 'melody' || opts.mode === 'click') return;
    var head = P.queue.slice(0, P.qi), edge = P.edge === undefined ? -Infinity : P.edge, next = [];
    for (var k = 0; k <= P.k; k++) { var pi = passInfo(k); if (pi.off + pi.len > edge) next = next.concat(studied(bandEvents(k))); }
    P.queue = head.concat(P.queue.slice(P.qi).filter(function (e) { return !e.band; }).concat(next.filter(function (e) { return e.b >= edge; }))
      .sort(function (a, b) { return a.b - b.b; }));
    P.qi = head.length;
  }
  function appendChorus(k) {
    if (scoreTiming() && tune.raw.score) { appendScore(k); return; }
    var M = tune.M, pi = passInfo(k), r = pi.rg, off = pi.off, tuneOff = (r.from - 1) * M;
    var g = function (tt) { return off + tt - tuneOff; };
    var add = [];
    var mel = view.concert, gtr = tabSounds() ? view.guitarLine : null;
    if (tabOn()) (view.tab || []).forEach(function (e, idx) {
      if (e.start < 0 ? !pi.pickup : (e.start < tuneOff - EPS || e.start >= tuneOff + pi.len - EPS)) return;
      add.push({ b: g(e.start), kind: 'ui', ui: 'neck', idx: idx });
    });
    mel.forEach(function (e, idx) {
      var inPickup = e.start < 0;
      if (inPickup ? !pi.pickup : (e.start < tuneOff - EPS || e.start >= tuneOff + pi.len - EPS)) return;
      var bar = inPickup ? 0 : Math.floor(e.start / M + EPS) + 1;
      add.push({ b: g(e.start), kind: 'ui', ui: 'note', idx: idx });
      if (e.p) {
        var plucked = gtr && gtr.find(function (x) { return near(x.start, e.start); }), sung = plucked && plucked.tune;
        add.push(Object.assign({ b: g(e.start), kind: 'mel', m: e.p.midi, dur: e.dur, bar: bar, idx: idx }, view.artic && view.artic[idx] ? { len: view.artic[idx].length } : {}, sung && !yours(bar, P.range.from) && opts.mode !== 'band' ? { guitar: true, m: sung.midi, dur: Math.max(.1, sung.end - e.start) } : {}));
        if (!gtr && view.harmony && view.harmony[idx].p) add.push({ b: g(e.start), kind: 'harmony', m: view.harmony[idx].p.midi, dur: e.dur, bar: bar });
      }
    });
    if(P.spb && hasLyrics()) {
      const sung=add.filter(e=>e.kind==='mel' && !yours(e.bar,P.range.from));
      const phrases=planPhrases(sung,mel,tune.lyrics.verses[0].bySrc,P.spb,sw);
      for(const event of sung) event.phrase=phrases.get(event.idx);
    }
    for (var bar = r.from; bar <= r.to; bar++) {
      var b0 = g((bar - 1) * M);
      add.push({ b: b0, kind: 'ui', ui: 'bar', bar: bar, yours: yours(bar, P.range.from) });
      var beatSize = tune.meter[0] === 6 && tune.meter[1] === 8 ? 1.5 : 1;
      for (var bt = 0; bt < M; bt += beatSize) {
        add.push({ b: b0 + bt, kind: 'ui', ui: 'beat', n: bt / beatSize });
        var on = opts.click === 'all' || (opts.click === 'one' && bt === 0) ||
          (opts.click === 'backbeat' && (M === 3 ? bt > 0 : bt % 2 === 1)) ||
          (opts.click === 'gap' && Math.floor((bar - r.from) / 2) % 2 === 0);
        if (on) add.push({ b: b0 + bt, kind: 'click', level: bt === 0 && opts.click !== 'backbeat' ? 2 : 1 });
      }
    }
    view.concertChords.forEach(function (c, ci) {
      if (c.start >= tuneOff - EPS && c.start < tuneOff + pi.len - EPS) {
        add.push({ b: g(c.start), kind: 'ui', ui: 'chord', ci: ci });
      }
    });
    add = add.concat(bandEvents(k));
    if (!opts.loop) add.push({ b: off + pi.len, kind: 'end' });
    var rest = P.queue.slice(P.qi).concat(studied(add));
    rest.sort(function (a, b) { return a.b - b.b; });
    P.queue = rest; P.qi = 0;
  }
  // Seconds of music queued ahead. Safari can stall timers for 100ms+ while it repaints the score, so keep a cushion.
  var LOOKAHEAD = iPadPlayback ? 0.65 : 0.4, LATE_DROP = iPadPlayback ? 0.2 : 0.12;
  function tick() {
    if (!P) return;
    var now = ctx.currentTime, horizon = beatAt(now + LOOKAHEAD);
    var cur = passInfo(P.k), chorusEnd = cur.off + cur.len;
    if (opts.loop && horizon > chorusEnd - tune.M - (tune.pickup > 0 && P.range.from === 1 ? tune.pickup : 0)) appendChorus(++P.k);
    // Speed trainer: each new pass starts 4 BPM faster. Notes before the pass boundary fire first, then the
    // clock is re-anchored on the boundary itself, so the change lands exactly on the downbeat.
    var bump = opts.speedUp && opts.loop && P.k > (P.bumped || 0) ? passInfo((P.bumped || 0) + 1).off : null;
    while (P.qi < P.queue.length && P.queue[P.qi].b < horizon) {
      if (bump !== null && P.queue[P.qi].b >= bump) { speedUp(bump); bump = null; horizon = beatAt(now + LOOKAHEAD); continue; }
      fire(P.queue[P.qi++]);
    }
    P.edge = horizon;
  }
  function speedUp(atBeat) {
    var at = timeAt(atBeat);
    P.bumped = (P.bumped || 0) + 1;
    if (opts.tempo >= 240) return;
    opts.tempo = Math.min(240, opts.tempo + 4);
    P.anchorBeat = atBeat; P.anchorTime = at; P.spb = 60 / opts.tempo;
    var delay = Math.max(0, (at - ctx.currentTime) * 1000);
    var shown = opts.tempo;
    var t1 = setTimeout(function () {
      if (!P) return;
      el('[data-fb-tempo]').value = shown; el('[data-fb-tempo-num]').value = shown;
      el('[data-fb-tempo-num]').classList.add('is-bumped');
      var t2 = setTimeout(function () { el('[data-fb-tempo-num]').classList.remove('is-bumped'); }, 900);
      speedUpTimers.push(t2);
      el('[data-fb-live]').textContent = 'Speed trainer: ' + shown + ' BPM.';
    }, delay);
    speedUpTimers.push(t1);
    save();
    if (settingsHistory) settingsHistory.absorb('tempo');
  }
  function fire(e) {
    var now = ctx.currentTime, at = timeAt(e.b) + (e.offset || 0);
    var t = Math.max(now, at), L = P.lanes;
    // A note that missed its slot by more than LATE_DROP would land on top of the next ones; skip it instead of bunching.
    if (now - at > LATE_DROP && (e.kind === 'mel' || e.kind === 'harmony' || e.kind === 'pno' || e.kind === 'bass' || e.kind === 'drum' || e.kind === 'click' || e.kind === 'score')) {
      P.lateEvents++;
      return;
    }
    switch (e.kind) {
      case 'score': {
        var shift = shiftBetween(tune.key, view.concertKey).semis, lane = P.scoreLanes[e.part];
        if (!lane) break;
        var at0 = Math.max(now, t + (e.dt || 0)), until = e.sec ? at0 + e.sec : timeAt(e.b + e.dur);
        voicePiano(lane, at0, Math.max(0.03, until - at0), e.m + shift, 0.32 * (e.vel || 1));
        break;
      }
      case 'harmony':
        if (opts.mode !== 'band' && opts.mode !== 'click' && !yours(e.bar, P.range.from))
          voiceLead(L.melody, t, timeAt(e.b + e.dur) - t, e.m, 0.3);
        break;
      case 'mel':
        if (opts.mode === 'band' || opts.mode === 'click' || yours(e.bar, P.range.from)) {
          // The student's notes: the band stays silent here, and the listener grades what the mic hears.
          if (scorer && opts.mode !== 'click') scorer.expect({ t0: timeAt(e.b), t1: timeAt(e.b + e.dur), midi: e.m, bar: e.bar, idx: e.idx });
          return;
        }
        if (e.openingSources) {
          for (const source of e.openingSources) source.start(t);
          if(e.openingSources.length && opts.vol.melody>0) P.space.sing(t,timeAt(e.b+e.dur),opts.vocalClarity);
          delete e.openingSources;
          break;
        }
        // Use the same relative phrase clock as the pre-rendered opening.
        let voiced=false;
        if (opts.singer && hasLyrics() && singGroup(ctx,L.singer,t-timeAt(0),timeAt(e.b+e.dur)-t,
            view,e.idx,tune.lyrics.verses[0].bySrc,vocalOptions(),trackVoice,source=>{ voiced=true; source.start(t); },e.phrase)) {
          if(voiced && opts.vol.melody>0) P.space.sing(t,timeAt(e.b+e.dur),opts.vocalClarity);
          break;
        }
        if (e.guitar) { voiceStrum(L.melody, t, timeAt(e.b + e.dur) - t, e.m, .42); break; }
        voiceLead(L.melody, t, timeAt(e.b + e.dur * (e.len || 1)) - t, e.m, 0.5); break;
      case 'pno': {
        var end = timeAt(e.b + e.dur);
        for(const {m,delay} of chordAttacks(e,end-t,opts.style)){
          if(e.guitar) voiceStrum(L.piano,t+delay,end-t-delay,m,e.vel*.45,e.muted);
          else voicePiano(L.piano,t+delay,end-t-delay,m,e.vel*.45);
        }
        break;
      }
      case 'bass': voiceBass(L.bass, t, timeAt(e.b + e.dur) - t, e.m, e.vel * 0.7); break;
      case 'drum':
        if (!el('[data-fb-synth]').checked && rhythmVoice(ctx, L.drums, percussion(e.name,opts), t, e.vel, trackVoice, null, null, e.stroke)) break;
        if (P.kit) P.kit.hit(e.name, t, e.vel);
        break;
      case 'click': voiceClick(L.click, t, e.level); break;
      case 'ui': e.t = t; P.ui.push(e); break;
      case 'end': P.ui.push({ t: t, ui: 'end' }); break;
    }
  }
  function uiLoop() {
    if (!P) return;
    var now = ctx.currentTime;
    while (P && P.ui.length && P.ui[0].t <= now) applyUi(P.ui.shift());
    if (P) {
      // Updating notation at 30 fps is visually smooth while halving Safari's style/paint work.
      // Audio remains scheduled against the AudioContext clock and is not throttled here.
      if (iPadPlayback) P.uiTimer = setTimeout(function () { P && (P.raf = requestAnimationFrame(uiLoop)); }, 16);
      else P.raf = requestAnimationFrame(uiLoop);
    }
  }
  function stop(stopOpts) {
    phraseCoach?.cancel();
    stopPreview();
    stopOpts = stopOpts || {};
    if (!stopOpts.internal) {
      startPending = false;
      playToken++;
    }
    if (!stopOpts.keepPaused) pausedState = null;
    stopProg();
    while (speedUpTimers.length) clearTimeout(speedUpTimers.pop());
    if (!P) {
      if (!stopOpts.keepPaused) setPlaying(false);
      return;
    }
    fbStopping = true;
    try {
      finishScoring();
      clearInterval(P.timer); cancelAnimationFrame(P.raf); clearTimeout(P.uiTimer);
      var t = ctx.currentTime;
      activeVoices.slice().forEach(function (v) { v.stop(t); });
      if (P.kit && P.kit.stopAll) P.kit.stopAll(t);
      setTimeout(P.space.dispose,400);
      Object.keys(P.lanes).forEach(function (k) {
        var g = P.lanes[k];
        g.gain.setTargetAtTime(0, t, 0.03);
        setTimeout(function () { try { g.disconnect(); } catch (e) { /* gone */ } }, 400);
      });
      if (profilePlayback) console.info('Fake Book playback', {
        score: tune.raw.title, view: opts.sheetView, follow: opts.follow, lateEvents: P.lateEvents
      });
      P = null;
      setPlaying(false);
      if (!stopOpts.keepPaused) {
        clearNow();
        scoreNav.setCurrent(-1);
        beatDots(-1);
        banner('');
      } else {
        banner('Paused at measure ' + (pausedState ? pausedState.bar : 1) + '. Press Resume to continue.');
      }
    } finally {
      fbStopping = false;
    }
  }

  /* ================================================================ listen to me play */
  // The student's notes are the ones the band leaves silent (Band only / Trade fours). The mic hears them,
  // fake-book-pitch.js grades each against the melody, and the note head on the sheet turns green / amber / red.
  var FP = window.FakeBookPitch, FX = window.FakeBookExport;
  var listener = null, scorer = null, listening = false, lastListenOk = null, liveStamp = 0, listenToken = 0;
  var LISTEN_READY = 'Mic on. Press Play and play the melody; the band is silent where you play. Any octave counts. Sound stays on this device.';
  var LISTEN_WAIT = 'Mic on. Set Play to “Band only” or “Trade fours” to be graded.';

  function listenAllowed() { return opts.mode === 'band' || opts.mode === 'trade'; }
  function listenStatus(msg, bad) {
    var s = el('[data-fb-listen-status]'); if (!s) return;
    s.textContent = msg; s.classList.toggle('is-bad', !!bad); s.hidden = !msg;
  }
  function liveText(msg) { var l = el('[data-fb-listen-live]'); if (l) l.textContent = msg; }
  function syncListen() {
    var box = el('[data-fb-listen]'); if (!box) return;
    box.closest('label').hidden = !FP;
    var ok = listenAllowed();
    if (ok !== lastListenOk) { lastListenOk = ok; if (listening && !P) listenStatus(ok ? LISTEN_READY : LISTEN_WAIT); }
  }
  function setSessionType(type) {
    if (window.AudioKit && window.AudioKit.setSessionType) window.AudioKit.setSessionType(type);
    else { try { var s = navigator.audioSession; if (s && s.type !== type) s.type = type; } catch (e) { /* not supported */ } }
  }
  function setListening(on) {
    var box = el('[data-fb-listen]');
    var tok = ++listenToken;
    if (!on) {
      listening = false; scorer = null;
      if (listener) listener.stop();
      listener = null; clearGrades(); liveText(''); listenStatus('');
      setSessionType('playback');
      return;
    }
    if (!FP || !ensureAudio()) { box.checked = false; listenStatus('This browser cannot listen from here.', true); return; }
    listenStatus('Asking for the microphone…');
    setSessionType('play-and-record');   // iOS: capture needs the record-capable audio session
    var nextListener = FP.createListener(ctx, onMicFrame);
    listener = nextListener;
    nextListener.start().then(function () {
      if (tok !== listenToken) { nextListener.stop(); return; }
      listening = true; lastListenOk = listenAllowed();
      listenStatus(lastListenOk ? LISTEN_READY : LISTEN_WAIT);
      try { if (ctx.state !== 'running') ctx.resume(); } catch (e) { /* user gesture will resume */ }
    }, function (err) {
      if (tok !== listenToken) return;
      listening = false; listener = null; box.checked = false; setSessionType('playback');
      listenStatus(err && err.name === 'NotAllowedError'
        ? 'The microphone is blocked. Allow it from the address bar, then tick the box again.'
        : err && err.name === 'NotFoundError' ? 'No microphone found.' : 'Could not open the microphone.', true);
    });
  }
  function onMicFrame(f) {
    if (scorer) { scorer.feed(f); scorer.poll(ctx.currentTime).forEach(paintGrade); }
    var now = performance.now();
    if (now - liveStamp < 90) return;
    liveStamp = now;
    if (f.midi == null) { liveText('🎤 …'); return; }
    var c = Math.round((f.midi - Math.round(f.midi)) * 100);
    liveText('🎤 ' + FP.nameOf(f.midi) + ' ' + (c > 0 ? '+' : '') + c + '¢');
  }
  function startScoring() {
    scorer = null;
    if (!listening || !listener || !listenAllowed()) return;
    clearGrades();
    scorer = FP.createScorer({ latency: ctx.outputLatency || 0 });
    listenStatus('Listening… play the melody with the band.');
  }
  function paintGrade(r) {
    if (r.note.idx == null) return;
    var cls = 'fb-grade-' + (r.grade === 'silent' ? 'miss' : r.grade);
    sheetEl.querySelectorAll('.fb-n[data-idx="' + r.note.idx + '"]').forEach(function (n) {
      n.classList.remove('fb-grade-hit', 'fb-grade-near', 'fb-grade-miss');
      n.classList.add(cls);
    });
  }
  function clearGrades() {
    sheetEl.querySelectorAll('.fb-n.fb-grade-hit, .fb-n.fb-grade-near, .fb-n.fb-grade-miss').forEach(function (n) {
      n.classList.remove('fb-grade-hit', 'fb-grade-near', 'fb-grade-miss');
    });
  }
  function finishScoring() {
    if (!scorer) return;
    var s = scorer; scorer = null;
    var sum = s.finish(ctx.currentTime);
    if (!sum.total) { listenStatus('Nothing was graded yet. Play along for at least a bar.'); return; }
    if (sum.silent === sum.total) { listenStatus('I could not hear you. Move closer to the mic, turn it up, or use headphones for the band.', true); return; }
    var msg = 'You hit ' + sum.hits + ' of ' + sum.total + ' notes' + (sum.near ? ' (+' + sum.near + ' close)' : '') + ': ' + sum.pct + '%.';
    if (sum.tendency === 'in tune') msg += ' Nicely in tune.';
    else if (sum.tendency) msg += ' You tended to be ' + sum.tendency + ' (' + (sum.avgCents > 0 ? '+' : '') + sum.avgCents + '¢).';
    var key = STORE + ':playalong:' + (tune.raw.title || '');
    try {
      var prev = Number(localStorage.getItem(key));
      if (!prev) msg += ' First score saved.';
      else if (sum.pct > prev) msg += ' New personal best! (was ' + prev + '%)';
      else msg += ' Best: ' + prev + '%.';
      if (!prev || sum.pct > prev) localStorage.setItem(key, String(sum.pct));
    } catch (e) { /* private mode: skip the best */ }
    listenStatus(msg);
  }
  window.addEventListener('pagehide', function () { if (listener) listener.stop(); });

  /* ================================================================ export */
  // Runs the player's own scheduler over the whole tune (no audio) and writes the queue as a .mid, so the file
  // is exactly the band you heard: style, swing, tempo, key, bass line and drums.
  function exportMidi() {
    if (!tune || !view || !FX) return;
    var saved = P, savedMode = opts.mode, bytes = null, tracks = [];
    try {
      if (!scoreTiming()) opts.mode = 'all';                   // melody + whole band, whatever practice mode is on screen
      var r = { from: 1, to: tune.bars }, len = passLen(r), pick = tune.pickup > 0 ? tune.pickup : 0;
      // A pickup sits at the end of a lead-in bar, so bar 1 lands on a bar line in the program that opens the file.
      var lead = Math.ceil(pick / tune.M - EPS) * tune.M;
      P = { queue: [], qi: 0, range: r, first: r, chorusLen: len, firstLen: len, k: 0, bodyStart: lead, withPickup: pick > 0, lanes: {}, scoreLanes: {} };
      appendChorus(0);
      var shift = tune.raw.score ? shiftBetween(tune.key, view.concertKey).semis : 0;
      tracks = FX.fromQueue(P.queue, { lead: opts.lead, shift: shift, parts: tune.raw.score ? tune.raw.score.parts : [] });
      var markers = view.concertChords.map(function (c) { return { b: Math.max(0, c.start + lead), text: chordName(c) }; });
      if (tracks.length) bytes = FX.buildMidi({ title: tune.raw.title, tempo: opts.tempo, meter: tune.meter, warp: sw, markers: markers, tracks: tracks });
    } finally { P = saved; opts.mode = savedMode; }
    var live = el('[data-fb-live]');
    if (!bytes) { banner('Nothing to export for this tune yet.'); return; }
    var name = (tune.raw.title || 'tune').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.mid';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' })); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    var msg = 'Saved ' + name + ': ' + tracks.map(function (t) { return t.name.toLowerCase(); }).join(', ') + ' at ' + opts.tempo + ' BPM. Open it in GarageBand, MuseScore, BandLab or Soundtrap.';
    banner(msg); if (live) live.textContent = msg;
  }

  /* ================================================================ UI */
  var el = function (sel) { return root.querySelector(sel); };
  const singerVoice=el('[data-singer-voice]'), singerOctave=el('[data-singer-octave]');
  const singerPreview=el('[data-singer-preview]');
  const compareOctaves=el('[data-singer-compare]');
  const singerTest=el('[data-singer-test]');
  const testView={
    concert:[64,65,67].map((midi,src)=>({src,start:src,dur:src===2?1.6:1,p:{midi}})),
    concertChords:[{start:0,root:{l:0,a:0},q:''},{start:1,root:{l:3,a:0},q:''},{start:2,root:{l:0,a:0},q:''}]
  };
  const identityTest=el('[data-singer-identity-test]');
  const identitySelect=el('[data-singer-setting="singerIdentity"]');
  for(const [id,profile] of Object.entries(identities)) identitySelect.add(new Option(profile.label,id));
  const registerTest=el('[data-singer-register-test]');
  const registerView={concert:[{src:0,start:0,dur:1.6,p:{midi:60}}],concertChords:[]};
  const effortTest=el('[data-singer-effort-test]');
  const effortView={concert:[{src:0,start:0,dur:3.6,p:{midi:60}}],concertChords:[]};
  const effortLyrics=[{text:'Ah'}];
  const morphTest=el('[data-singer-morph-test]');
  const morphLyrics=['Three','soft','feet'].map(text=>({text}));
  const consonantTest=el('[data-singer-consonant-test]');
  const consonantLyrics=['Moon','sing','tap','pick','back'].map(text=>({text}));
  const linkTest=el('[data-singer-link-test]');
  const linkLyrics=[{text:'My'},{text:'own'},{text:'light',extendsTo:[3,4]},
    {extend:true,from:2},{extend:true,from:2}];
  const vowelTest=el('[data-vowel-test]');
  const vowelView={
    concert:[60,64,67,72,67].map((midi,src)=>({src,start:src,dur:1,p:{midi}})),
    concertChords:[testView.concertChords[0]]
  };
  const vowelLyrics=['Ah','Eh','Ee','Oh','Ooh'].map(text=>({text}));
  const testLyrics=['Six','soft','stars'].map(text=>({text}));
  const checkPreset=installSingerPresets(el,DEFAULTS,opts,settings=>{
    if(audition?.singerLabel) stopPreview();
    Object.assign(opts,settings);
    syncSinger();
    save();
  });
  for(const [label,ids] of [
    ['Natural voices',['classic','bass','baritone','tenor','alto','mezzo','soprano','child','choir']],
    ['Effects',['robot','chipmunk','alien','vintage']]
  ]){
    const group=document.createElement('optgroup');
    group.label=label;
    for(const id of ids) group.append(new Option(singers[id][0],id));
    singerVoice.append(group);
  }
  const styleSelect=el('[data-singer-setting="singerStyle"]');
  for(const [id,style] of Object.entries(vocalStyles)) styleSelect.add(new Option(style.label,id));
  const ensembleControls=root.querySelectorAll('[data-singer-setting]');
  const partner=el('[data-singer-setting="singerPartner"]');
  for(const [id,[label]] of Object.entries(singers)) partner.add(new Option(label,id));
  for(const control of ensembleControls) control.addEventListener('change',()=>{
    if(audition?.singerLabel) stopPreview();
    opts[control.dataset.singerSetting]=control.value;
    if(control.dataset.singerSetting==='singerBank') prepareVowels();
    syncSinger();
    save();
  });
  function knobText(knob){
    return knob.value+(knob.dataset.singerKnob==='singerSpeed'?' Hz':'%');
  }
  const vowelStatus=el('[data-vowel-status]'), vowelReset=el('[data-vowel-reset]');
  let vowelRequest=0, auditionRequest=0, vowelLabel='';
  function vocalOptions(){
    // Live reflections come from the shared venue. Auditions stay dry.
    const settings={...opts,singerRoom:0};
    return el('[data-fb-synth]').checked ? {...settings,singerSample:0,singerConsonants:0} : settings;
  }
  function sampleStatus(){
    const noRecordings=el('[data-fb-synth]').checked || ['robot','vintage'].includes(opts.singerVoice)
      || (!opts.singerSample && !opts.singerConsonants);
    el('[data-singer-knob="singerMorph"]').disabled=noRecordings;
    morphTest.disabled=noRecordings || !window.DaisyBell || !opts.singerLevel;
    vowelReset.disabled=!hasVowel();
    vowelStatus.textContent=el('[data-fb-synth]').checked ? 'Synth only is on. Samples are muted.'
      : !opts.singerSample ? 'Vowel blend is off.'
      : hasVowel() ? vowelLabel
      : libraryReady() && opts.singerBank!=='legacy' ? 'VocalSet ready · 5 vowels, 6 singers'
      : vocalBank(ctx) ? 'SONiVOX Ah and Ooh ready.' : '';
  }
  function prepareVowels(){
    const speech=ctx && vocalOptions().singerConsonants ? prepareConsonants() : null;
    const vowels=prepareVowelBank();
    return speech ? Promise.all([speech,vowels]) : vowels;
  }
  function prepareVowelBank(){
    if(!ctx || !vocalOptions().singerSample || hasVowel()) return;
    const legacy=opts.singerBank==='legacy';
    if(legacy?vocalBank(ctx):libraryReady()) return;
    vowelStatus.textContent='Loading vowel recordings…';
    const load=legacy ? prepareRhythm(ctx) : prepareLibrary();
    return load?.then(async()=>{
      if(!legacy && !libraryReady()) await prepareRhythm(ctx);
      sampleStatus();
      if(!hasVowel() && !vocalBank(ctx) && (legacy || !libraryReady()) && vocalOptions().singerSample)
        vowelStatus.textContent='Samples unavailable. Using synthesis.';
    });
  }
  el('[data-vowel-file]').addEventListener('change',async function(){
    const file=this.files[0];
    if(!file) return;
    this.value='';
    const request=++vowelRequest;
    if(!ensureAudio()) return;
    if(file.size>12*1024*1024){vowelStatus.textContent='Use a clip smaller than 12 MB.';return;}
    vowelStatus.textContent='Checking the vowel…';
    try{
      const audio=await ctx.decodeAudioData(await file.arrayBuffer());
      if(request!==vowelRequest) return;
      const clip=analyzeVowel(audio);
      useVowel(clip);
      vowelLabel=file.name+' · '+Math.round(clip.hz)+' Hz · this tab only';
      if(audition?.singerLabel) stopPreview();
      sampleStatus();
    }catch(error){
      if(request===vowelRequest) vowelStatus.textContent='Could not load this recording. '+error.message;
    }
  });
  vowelReset.addEventListener('click',()=>{
    vowelRequest++;
    useVowel(null);
    if(audition?.singerLabel) stopPreview();
    sampleStatus();
    prepareVowels();
  });
  function syncSinger(){
    updateVenue?.(opts);
    checkPreset();
    sampleStatus();
    consonantTest.disabled=linkTest.disabled=compareOctaves.disabled=vowelTest.disabled=singerTest.disabled=!window.DaisyBell || !opts.singerLevel;
    el('#fbSingerControls').querySelectorAll('[data-singer-knob]').forEach(knob => {
      setSlider(knob, opts[knob.dataset.singerKnob]);
      knob.parentElement.querySelector('output').textContent = knobText(knob);
    });

    const style=vocalStyles[opts.singerStyle] || vocalStyles.neutral;
    el('[data-singer-style-info]').textContent=style.hint;
    el('[data-singer-strength]').style.display=style===vocalStyles.neutral?'none':'';
    for(const control of ensembleControls) control.value=opts[control.dataset.singerSetting];
    for(const field of root.querySelectorAll('[data-singer-for]')){
      const show=field.dataset.singerFor.split(' ').includes(opts.singerGroup);
      field.style.display=show?'':'none';
    }
    const hint=el('[data-singer-group-info]');
    hint.textContent=!view?.concertChords?.length && opts.singerGroup!=='solo'
      ? 'No chord symbols here. The lead sings alone.'
      : ({solo:'',duet:'Both singers sing the lyrics. The partner follows the chords.',
          backing:'Alto and tenor sing the selected vowel behind the lead.',
          satb:'The lead sings soprano. Practice one section or hear all four. Auto fits the soprano line. Very low octaves can silence lower parts.'})[opts.singerGroup];
    const synthetic=['robot','vintage'].includes(opts.singerVoice);
    for(const field of root.querySelectorAll('[data-upper-formant]')) field.hidden=opts.singerTract!=='five';
    el('[data-singer-setting="singerRegister"]').disabled=synthetic;
    identitySelect.disabled=synthetic;
    identityTest.disabled=synthetic || singerTest.disabled;
    el('[data-singer-knob="singerIdentityAmount"]').disabled=synthetic || !Object.hasOwn(identities,opts.singerIdentity);
    registerTest.disabled=synthetic || singerTest.disabled;
    effortTest.disabled=synthetic || singerTest.disabled;
    for(const knob of root.querySelectorAll('[data-effort-control]')) knob.disabled=synthetic;
    for(const knob of root.querySelectorAll('[data-pulse-variation]')) knob.disabled=synthetic || !opts.singerNatural;
    el('[data-singer-closure]').hidden=synthetic || opts.singerSource!=='lf';
    el('[data-singer-setting="singerSource"]').disabled=synthetic;
    el('[data-singer-natural-info]').textContent=synthetic
      ? 'Robot and Vintage Computer keep their mechanical tone. Naturalness still applies to human harmony parts.'
      : 'Naturalness connects sung vowels and adds small changes in breath pressure and tone. Set it to zero to hear the previous sound.';
    singerVoice.value=opts.singerVoice;
    singerOctave.value=opts.singerOctave;
    const range=vocalRange(view?.concert || [],opts);
    el('[data-singer-range]').textContent=range
      ? 'Lead range '+range+' · Octave changes only the singing. Voice changes the tone.'
      : 'Choose a melody to see the sung range.';
    const oct=view?.concert ? singerShift(view.concert,{...opts,singerOctave:'auto'})/12 : 0;
    singerOctave.options[0].textContent='Auto ('+(oct>0?'+':'')+oct+')';
    singerPreview.disabled=!hasLyrics() || !window.DaisyBell || !opts.singerLevel;
  }
  for(const control of [singerVoice,singerOctave]) control.addEventListener('change',()=>{
    if(audition?.singerLabel) stopPreview();
    opts.singerVoice=singerVoice.value;
    opts.singerOctave=singerOctave.value;
    syncSinger();
    save();
  });
  for(const button of [singerPreview,singerTest,vowelTest,compareOctaves,linkTest,effortTest,registerTest,consonantTest,morphTest,identityTest]) button.addEventListener('click',async ()=>{
    const testing=button!==singerPreview;
    let score=testView,lyrics=testLyrics;
    if(!testing){ score=view; lyrics=tune.lyrics?.verses?.[0]?.bySrc; }
    else if(button===registerTest || button===identityTest){ score=registerView; lyrics=effortLyrics; }
    else if(button===effortTest){ score=effortView; lyrics=effortLyrics; }
    else if(button===morphTest) lyrics=morphLyrics;
    else if(button===consonantTest){ score=vowelView; lyrics=consonantLyrics; }
    else if(button===linkTest){ score=vowelView; lyrics=linkLyrics; }
    else if(button===vowelTest){ score=vowelView; lyrics=vowelLyrics; }
    if(audition?.button===button) return stopPreview();
    stop();
    if(!ensureAudio() || (!testing && !hasLyrics())) return;
    el('[data-words-status]').textContent='';
    const request=++auditionRequest;
    const load=prepareVowels();
    if(load) await readyForAttack(load);
    if(request!==auditionRequest || (!testing && score!==view)) return;
    if(button===morphTest && !consonantLayer(vocalOptions(),0) &&
        !(opts.singerSample && (hasVowel() || vocalBank(ctx) || (opts.singerBank!=='legacy' && libraryReady())))){
      el('[data-words-status]').textContent='Recordings unavailable. Try the comparison again after they load.';
      return;
    }
    const beat=testing ? .5 : 60/opts.tempo;
    const output=ctx.createGain();
    output.gain.value=.5;
    output.connect(master);
    const pending=[], excerpt=[];
    let first, end=0;
    for(const [i,note] of score.concert.entries()){
      if(!note.p || !lyrics[note.src]) continue;
      first ??= note.start;
      const offset=(note.start-first)*beat;
      if(offset>=6 || excerpt.length>=8) break;
      const duration=Math.min(note.dur*beat,6-offset);
      excerpt.push({idx:i,offset,dur:duration/beat});
      end=Math.max(end,offset+duration);
    }
    const phrases=planPhrases(excerpt,score.concert,lyrics,beat);
    const takes=button===identityTest
      ? Object.keys(identities).map(singerIdentity=>({singerIdentity,singerIdentityAmount:100,singerGroup:'solo',singerVowel:'A'}))
      : button===morphTest
      ? [0,100].map(singerMorph=>({singerGroup:'solo',singerMorph}))
      : button===registerTest
      ? ['chest','mix','head','falsetto'].map(singerRegister=>({singerRegister,singerGroup:'solo',singerVowel:'A'}))
      : button===compareOctaves
      ? ['-1','0','1'].map(singerOctave=>({singerGroup:'solo',singerOctave}))
      : button===effortTest
        ? [20,80].map(singerStrength=>({singerGroup:'solo',singerVowel:'A',singerStrength}))
        : [{}];
    const spacing=end+.24;
    for(const [pass,overrides] of takes.entries()){
      const settings={...vocalOptions(),...overrides};
      for(const {idx,offset,dur} of excerpt){
        const voice=button===vowelTest
          ? {...settings,singerGroup:'solo',singerVowel:'Aeiou'[idx]} : settings;
        singGroup(ctx,output,pass*spacing+offset,dur*beat,score,idx,lyrics,voice,()=>{},
          (source,delay)=>pending.push({source,delay}),phrases.get(idx));
      }
    }
    end+=spacing*(takes.length-1);
    if(!pending.length){ output.disconnect(); return; }
    if(button===identityTest){
      // Match the four solo Ah takes by attenuation only. The regular
      // performance keeps all of its written and expressive dynamics.
      const audio=pending.map(({source})=>source.buffer.getChannelData(0));
      const levels=audio.map(a=>Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length));
      const target=Math.min(...levels);
      if(target>0) audio.forEach((a,i)=>{
        const trim=target/levels[i];
        for(let j=0;j<a.length;j++) a[j]*=trim;
      });
    }
    const zero=ctx.currentTime+.04;
    for(const {source,delay} of pending) source.start(zero+delay);
    const singerLabel=button.textContent;
    button.textContent='Stop audition';
    button.setAttribute('aria-pressed','true');
    audition={button,singerLabel,output,timer:setTimeout(stopPreview,end*1000+240)};
  });
  el('[data-singer-expand]').addEventListener('click', function () {
    const controls = el('#fbSingerControls');
    controls.hidden = !controls.hidden;
    if(!controls.hidden && ensureAudio()) prepareVowels();
    this.setAttribute('aria-expanded', String(!controls.hidden));
    this.querySelector('[data-singer-arrow]').textContent = controls.hidden ? '▸' : '▾';
    if (guide) guide.changed();                              // its parts join the row of jumps
  });
  var playBtn = el('[data-fb-play]'), pauseBtn = el('[data-fb-pause]'), floatingStop = el('[data-fb-floating-stop]'), dotsEl = el('[data-fb-dots]'), bannerEl = el('[data-fb-banner]');
  var musicScroller = root.closest('.ll-sim') || document.scrollingElement;
  function setPlaying(on) {
    playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    playBtn.querySelector('span').textContent = on ? 'Stop' : 'Play';
    if (pauseBtn) {
      var showPause = on || !!pausedState;
      pauseBtn.hidden = !showPause;
      pauseBtn.setAttribute('aria-pressed', !on && !!pausedState ? 'true' : 'false');
      pauseBtn.textContent = !on && !!pausedState ? 'Resume' : 'Pause';
    }
    if (root.classList.contains('is-playing') !== on) {
      el('[data-fb-live]').textContent = on ? 'Playing ' + tune.raw.title + '.' : pausedState ? 'Music paused.' : 'Music stopped.';
    }
    root.classList.toggle('is-playing', on);
    floatingStop.hidden = !on;
  }
  function clearNow() {
    paintChangesNow(0);
    paintNotesNow(new Set());
    paintBarNow(null);
  }
  function paintNotesNow(nextNodes) {
    nowEls.forEach(function (node) { if (!nextNodes.has(node)) node.classList.remove('is-now'); });
    nextNodes.forEach(function (node) { if (!nowEls.has(node)) node.classList.add('is-now'); });
    nowEls = nextNodes;
  }
  function paintBarNow(node) {
    if (nowBarEl === node) return;
    if (nowBarEl) nowBarEl.classList.remove('is-now');
    if (node) node.classList.add('is-now');
    nowBarEl = node;
  }
  function addHighlight(nodes, lane, index) {
    var matches = highlightNodes[lane] && highlightNodes[lane].get(index);
    if (matches) matches.forEach(function (node) { nodes.add(node); });
  }
  function beatDots(n, count) {
    dotsEl.querySelectorAll('i').forEach(function (d, i) { d.classList.toggle('on', i === n); d.classList.toggle('one', i === 0); });
    dotsEl.classList.toggle('counting', !!count);
  }
  function banner(s) { bannerEl.textContent = s; bannerEl.hidden = !s; }
  function applyUi(e) {
    if (e.ui === 'neck') showNeck(e.idx);
    else if (e.ui === 'beat') { beatDots(e.n, e.count); if (e.label) banner(e.label); }
    else if (e.ui === 'bar') {
      currentPlayBar = e.bar;
      paintBarNow(barEls[e.bar] || null);
      banner(e.yours ? (opts.mode === 'band' ? 'You play the melody' : 'Your four bars: answer or improvise') : '');
      if (e.meter) { dotsEl.innerHTML = new Array(e.meter[0] + 1).join('<i></i>'); banner('Bar ' + e.bar + ' · ' + e.meter.join('/')); }
      paintChangesNow(e.bar);
      scoreNav.setCurrent(barEls[e.bar] ? scoreNav.indexOf(barEls[e.bar]) : -1);
    } else if (e.ui === 'score-note') {
      var notes = new Set();
      [view.concert, view.bass || [], view.voice2 || [], view.tab || []].forEach(function (lane, part) {
        lane.forEach(function (note, i) {
          var end = note.dur ? note.start + note.dur : (lane[i + 1] ? lane[i + 1].start : tune.len);
          if (note.start > e.start + EPS || end <= e.start + EPS) return;
          addHighlight(notes, part, i);
          if (part === 3) showNeck(i);
          if (part === 0) violinCursorAt(i);
          if (part === 0 && melodyView) melodyView.setCursor(i);
        });
      });
      paintNotesNow(notes);
      if (view.pianoLine?.left && opts.engineInst==='piano' && opts.engineMode==='voicings' && visualizersVisible()) {
        const held=handsAt(view.pianoLine,view.concert,e.start), c=chordAt(view.concertChords,Math.max(0,e.start));
        if (held.length) {
          drawPianoVisualizer(held);
          el('[data-fb-live-chordnotes]').textContent=held.map(m=>noteName(handPitch(c,m))).join('  ');
        }
      }
    } else if (e.ui === 'note') {
      var melodyNotes = new Set();
      addHighlight(melodyNotes, 0, e.idx);
      paintNotesNow(melodyNotes);
      const grip=!view.pianoLine?.left && view.pianoLine?.byNote.get(view.concert[e.idx]);
      if (grip && opts.engineInst==='piano' && opts.engineMode==='voicings' && visualizersVisible()) {
        drawPianoVisualizer(grip);
        el('[data-fb-live-chordnotes]').textContent=grip.map(m=>noteName(chordPitch(chordAt(view.concertChords,view.concert[e.idx].start),m,keySig(view.concertKey)<0))).join('  ');
      }
      violinCursorAt(e.idx);
      if (melodyView) melodyView.setCursor(e.idx);
    } else if (e.ui === 'chord') { if (e.ci !== chordSel) { chordSel = e.ci; showChord(false); } }
    else if (e.ui === 'end') stop();
  }
  // ---- liner notes: where the tune comes from and how it is traditionally played
  function renderLiner(liner) {
    var box = el('[data-fb-liner]');
    if (!box) return;
    // Imported charts have no notes: keep the drawer page but say so.
    box.querySelectorAll('.fb-liner-cols, .fb-liner-foot').forEach(function (n) { n.hidden = !liner; });
    el('[data-fb-liner-empty]').hidden = !!liner;
    el('[data-fb-liner-tune]').textContent = tune ? tune.raw.title + (tune.raw.year ? ' · ' + tune.raw.year : '') : '';
    if (!liner) return;
    el('[data-fb-liner-origins]').textContent = liner.origins || '';
    el('[data-fb-liner-tradition]').textContent = liner.tradition || '';
    el('[data-fb-liner-listen]').innerHTML = (liner.listen || []).map(function (r) { return '<li>' + MN.escape(r) + '</li>'; }).join('');
    el('[data-fb-liner-try]').textContent = liner.try || '';
  }

  // ---- chord chart ("the changes"), one cell per bar
  function renderChanges() {
    var list = el('[data-fb-changes]');
    if (!list || !view) return;
    var written = !(opts.instr === 'concert' || opts.instr === 'bass');
    var byBar = {};
    view.concertChords.forEach(function (c, i) {
      (byBar[c.bar] = byBar[c.bar] || []).push(i);
    });
    var first = Math.min(1, Math.min.apply(null, Object.keys(byBar).map(Number).concat([1])));
    var html = [];
    for (var b = first; b <= tune.bars; b++) {
      var cis = byBar[b] || [];
      var cells = cis.length ? cis.map(function (ci) {
        var name = chordName(written ? view.writtenChords[ci] : view.concertChords[ci]);
        return '<button type="button" class="fb-chg-chord" data-chg-ci="' + ci + '">' + MN.escape(name) + '</button>';
      }).join('') : '<span class="fb-chg-same" title="Same chord as before">%</span>';
      html.push('<li class="fb-chg-bar" data-chg-bar="' + b + '"><span class="fb-chg-num">' + (b < 1 ? 'pickup' : b) + '</span>' + cells + '</li>');
    }
    list.innerHTML = html.join('');
    paintChangesLoop();
  }
  function paintChangesNow(bar) {
    var list = el('[data-fb-changes]');
    if (!list) return;
    list.querySelectorAll('.is-now').forEach(function (n) { n.classList.remove('is-now'); });
    var cell = bar && list.querySelector('[data-chg-bar="' + bar + '"]');
    if (!cell) return;
    cell.classList.add('is-now');
    // Keep the playing bar visible inside the drawer without moving the page.
    var box = list.closest('.fb-drawer-body');
    if (!box || !list.offsetParent) return;
    var br = box.getBoundingClientRect(), cr = cell.getBoundingClientRect();
    if (cr.top < br.top || cr.bottom > br.bottom) box.scrollTop += cr.top - br.top - box.clientHeight / 3;
  }
  function paintChangesLoop() {
    var list = el('[data-fb-changes]');
    if (!list || !tune) return;
    var r = loopRange(), full = r.from === 1 && r.to === tune.bars;
    list.querySelectorAll('[data-chg-bar]').forEach(function (li) {
      var b = Number(li.getAttribute('data-chg-bar'));
      li.classList.toggle('in-loop', !full && b >= r.from && b <= r.to);
    });
  }

  // ---- library
  var LIBRARY_CATEGORIES = ['Traditional & folk', 'Hymns & spirituals', 'Classical themes', 'Seasonal songs', 'Early popular & ragtime', 'Jazz standards', 'Jazz practice charts', 'Original exercises', 'Instrument warm-ups'];
  var SEASONAL_GROUPS = new Map([
    ['Christmas (Sacred)', '✝️'], ['Christmas (Secular)', '🎅'],
    ['Hanukkah', ''], ['Passover', ''], ['New Year', ''], ['Spring', ''], ['Other seasonal songs', '']
  ]);
  var FOLK_GROUPS = [
    ['Children’s songs & rounds', ['Round', 'Nursery song', 'French folk song', 'Counting song', 'Sing-along']],
    ['Ballads & airs', ['Folk ballad', 'Farewell ballad', 'Ballad', 'Modal ballad', 'Scottish air']],
    ['American folk, work songs & blues', ['Railroad song', 'Fingerstyle folk', 'Work song', 'Blues folk', 'Folk blues']],
    ['Dance tunes & waltzes', ['Double jig', 'Folk waltz', 'Hora', 'Reel']]
  ];
  // Shelves bigger than one screen split into panels. Each rule is [panel, styles or a style
  // pattern]; the first that fits wins, and the last catches the rest.
  var STYLE_GROUPS = {
    'Hymns & spirituals': [['Hymns', /hymn|shaker/i], ['Spirituals & gospel', /./]],
    'Classical themes': [['Baroque', /baroque/i], ['Classical era', /classical/i], ['Romantic & modern', /./]],
    'Early popular & ragtime': [['Ragtime & early jazz', /ragtime|jazz/i], ['Parlor, music hall & vaudeville', /./]],
    'Jazz standards': null, 'Jazz practice charts': null
  };
  var JAZZ_GROUPS = [
    ['Bossa nova', /bossa/i], ['Jazz waltzes', /waltz/i], ['Blues & early jazz', /blues|dixieland|early jazz/i],
    ['Ballads', /ballad/i], ['Swing & standards', /./]
  ];
  STYLE_GROUPS['Jazz standards'] = STYLE_GROUPS['Jazz practice charts'] = JAZZ_GROUPS;
  var GENRE_SHORT = { 'Traditional & folk': 'Folk', 'Hymns & spirituals': 'Hymns', 'Classical themes': 'Classical',
    'Seasonal songs': 'Seasonal', 'Early popular & ragtime': 'Ragtime', 'Jazz standards': 'Jazz standards',
    'Jazz practice charts': 'Jazz practice', 'Original exercises': 'Exercises', 'Instrument warm-ups': 'Warm-ups' };
  var libOpenGroups = new Set(), libFiltering = false;   // panels a search opened aren't remembered
  var collection = '', libGrade = '', libFocus = '', libQuery = '', libLevel = '', libGenre = '', libHas = { lyrics: false, melody: false }, libraryCategories = [];
  var libListSort = { col: 'title', dir: 1 };
  var LEVEL_RANK = { Beginner: 1, Intermediate: 2, Advanced: 3 };
  var KEY_ORDER = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];
  var libraryCollator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  function libraryCategory(raw) { return raw.category || 'Other tunes'; }
  function libraryYear(raw) {
    if (raw.sortYear !== undefined) return raw.sortYear;
    // Some entries cite both a tune and lyrics or a later recording. Use the
    // first dated event named on the card, and leave century-only dates unplaced.
    var match = /\b(\d{4})(?:s)?\b/.exec(raw.year || '');
    return match ? Number(match[1]) : null;
  }
  function sortLibrarySongs(songs, order) {
    return songs.sort(function (a, b) {
      if (order === 'oldest' || order === 'newest') {
        var aYear = libraryYear(a), bYear = libraryYear(b);
        var unknown = Infinity;
        var dateOrder = order === 'oldest'
          ? (aYear ?? unknown) - (bYear ?? unknown)
          : (bYear ?? -unknown) - (aYear ?? -unknown);
        if (dateOrder) return dateOrder;
      }
      if (order === 'composer') {
        var composerOrder = libraryCollator.compare(a.composer || '', b.composer || '');
        if (composerOrder) return composerOrder;
      }
      return libraryCollator.compare(a.title, b.title) * (order === 'title-desc' ? -1 : 1);
    });
  }
  // "in F", "in Bb minor" and "3/4" in the search box filter by key and meter; the
  // rest is matched word by word. Only a capital letter is read as a key, so
  // "Away in a Manger" still finds the carol.
  function parseLibQuery(q) {
    var out = { key: null, mode: null, meter: null, words: [] };
    var rest = q.replace(/\bin\s+([A-G])(b|#|♭|♯)?(?:\s+(minor|major))?(?=\s|$)/, function (_, letter, acc, mode) {
      out.key = letter + (acc ? (acc === '♭' ? 'b' : acc === '♯' ? '#' : acc) : '');
      out.mode = mode ? mode.toLowerCase() : null;
      return ' ';
    }).replace(/\b(\d{1,2})\/(\d{1,2})\b/, function (_, a, b) { out.meter = [Number(a), Number(b)]; return ' '; });
    out.words = rest.toLowerCase().split(/\s+/).filter(Boolean);
    return out;
  }
  function libMatches(raw, ignoreGenre) {
    if (collection && !collections[collection](raw)) return false;
    if (!ignoreGenre && libGenre && libraryCategory(raw) !== libGenre) return false;
    if (libLevel && raw.level !== libLevel) return false;
    if (libGrade && profile(raw).grade !== Number(libGrade)) return false;
    if (libFocus && !profile(raw).tags.includes(libFocus)) return false;
    if (libHas.lyrics && !raw.lyrics) return false;
    if (libHas.melody && raw.chordsOnly) return false;
    if (!libQuery) return true;
    var q = parseLibQuery(libQuery);
    if (q.key && raw.key !== q.key) return false;
    if (q.mode && (raw.mode || 'major') !== q.mode) return false;
    if (q.meter && !(raw.meter[0] === q.meter[0] && raw.meter[1] === q.meter[1])) return false;
    var lyr = raw.lyrics && raw.lyrics.verses ? 'lyrics vocal ' + raw.lyrics.verses.map(function (v) { return (v.text || '').replace(/-\s*/g, ''); }).join(' ') : '';
    var hay = [raw.title, raw.composer, raw.origin, raw.style, libraryCategory(raw), raw.seasonalGroup, raw.culture, raw.year, raw.level,
      raw.mode, raw.feel, raw.chordsOnly ? 'chords only' : 'melody', lyr].join(' ').toLowerCase();
    return q.words.every(function (w) { return hay.indexOf(w) >= 0; });
  }
  // The flag of the country a tune comes from, or an emoji for what it is when no
  // one place owns it (data/fake-book.json: icon + origin).
  function tuneIcon(raw) {
    return raw.icon ? '<span class="fb-tune-icon" aria-hidden="true">' + MN.escape(raw.icon) + '</span>' : '';
  }
  function shortComposer(c) { return String(c || '').split(/\s*[;(]\s*|\s+[·/]\s+/)[0].trim(); }
  function shortYear(raw) {
    var y = libraryYear(raw);
    if (y !== null) return String(y);
    return raw.year && String(raw.year).length <= 12 && /\d/.test(raw.year) ? String(raw.year) : '';
  }
  function keyText(raw) { return raw.key.replace('b', '♭').replace('#', '♯') + (raw.mode === 'minor' ? 'm' : ''); }
  function genreClass(raw) {
    var i = libraryCategories.indexOf(libraryCategory(raw));
    return i < 0 ? '' : ' fb-g' + (i % 8);
  }
  function levelBadge(level) {
    return level ? '<span class="fb-lv fb-lv-' + level.toLowerCase() + '">' + MN.escape(level) + '</span>' : '';
  }
  function tuneDescription(raw, imported) {
    var playback = raw.score ? 'Full score playback' : raw.chordsOnly ? 'Chords only' : 'Melody + chords';
    var key = raw.key.replace('b', '♭').replace('#', '♯') + (raw.mode === 'minor' ? ' minor' : ' major');
    return [raw.origin, raw.composer, [raw.culture, raw.year].filter(Boolean).join(' · '), raw.style, imported ? raw.bars + ' bars' : raw.level,
      key, raw.meter.join('/') + ' time', playback, raw.lyrics ? 'Lyrics' : ''].filter(Boolean).join(' · ');
  }
  function libraryActions(raw) {
    return '<span class="fb-lib-actions">' + previewButton(raw) +
      '<button type="button" data-inspect="' + MN.escape(raw.id) + '" aria-haspopup="dialog" aria-label="Details for ' +
      MN.escape(raw.title) + '">Info</button></span>';
  }
  function previewButton(raw) {
    return '<button type="button" class="fb-audition" data-audition="' + MN.escape(raw.id) +
      '" aria-label="Preview ' + MN.escape(raw.title) + '" aria-pressed="false">▶</button>';
  }
  var audition = null;
  function stopPreview() {
    auditionRequest++;
    if (!audition) return;
    clearTimeout(audition.timer);
    audition.output.disconnect();
    (audition.cues || []).forEach(clearTimeout);
    audition.button.textContent = audition.singerLabel || (audition.cues ? 'Hear 2 bars' : '▶');
    audition.button.setAttribute('aria-pressed', 'false');
    audition = null;
  }
  function hearTab(button) {
    if (audition && audition.button === button) return stopPreview();
    stop();
    if (!ensureAudio() || !view.tab?.length) return;
    const beat = 60 / opts.tempo, output = ctx.createGain(), cues = [];
    output.connect(master);
    const from = opts.loop ? Math.max(1,opts.from) : 1;
    const start = from === 1 ? -tune.pickup : (from-1)*tune.M;
    const end = Math.min(tune.len, (from+1)*tune.M);
    const zero = ctx.currentTime + .05;
    const next = new Map();
    for (let i=view.tab.length-1; i>=0; i--) {
      const e = view.tab[i];
      if (e.start < start-EPS || e.start >= end-EPS) continue;
      const delay = (e.start-start)*beat;
      cues.push(setTimeout(() => showNeck(i), (delay+.05)*1000));
      for (const [string,fret] of e.f) {
        const duration = Math.min((next.get(string) ?? end)-e.start, tabStyle() === 'classical' ? 3 : 1.4)*beat;
        next.set(string,e.start);
        const osc = ctx.createOscillator(), gain = ctx.createGain(), t = zero+delay;
        osc.type = 'triangle';
        osc.frequency.value = hz(view.tabTuning[string-1]+fret-12);
        osc.connect(gain); gain.connect(output);
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(.14,t+.005);
        gain.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.04,duration));
        osc.start(t); osc.stop(t+duration+.05);
      }
    }
    button.textContent = 'Stop preview';
    button.setAttribute('aria-pressed','true');
    audition = {button, output, cues, timer:setTimeout(stopPreview,(end-start)*beat*1000+120)};
  }
  function previewTune(button) {
    if (audition && audition.button === button) return stopPreview();
    var raw = defaultTunes.find(t => t.id === button.dataset.audition);
    if (!raw) return;
    stop();
    if (!ensureAudio()) return;
    var chart = parseTune(raw), beat = 60 / (raw.tempo || 100);
    var output = ctx.createGain(), end = Math.min(8, (chart.len + chart.pickup) * beat);
    output.connect(master);
    function sound(midi, offset, duration) {
      var delay = (offset + chart.pickup) * beat;
      if (delay >= end) return;
      var start = ctx.currentTime + delay + .03;
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = hz(midi);
      osc.connect(gain); gain.connect(output);
      var until = start + Math.min(duration * beat * .9, end - delay);
      env(gain, start, chart.chordsOnly ? .07 : .18, .009, until, .025);
      osc.start(start); osc.stop(until + .12);
    }
    if (chart.chordsOnly) chart.chords.forEach(c => chordTones(c).forEach(n => sound(60 + n.pc, c.start, c.dur)));
    else chart.events.forEach(e => { if (e.p) sound(e.p.midi, e.start, e.dur); });
    button.textContent = '■';
    button.setAttribute('aria-pressed', 'true');
    audition = { button, output, timer: setTimeout(stopPreview, end * 1000 + 160) };
  }

  function tuneButton(raw, imported) {
    // Hover details: who and when, then level · key · time (· lyrics). The style is
    // already the subgroup heading, so it stays in the tooltip.
    var by = [shortComposer(raw.composer), imported ? '' : shortYear(raw)].filter(Boolean).join(' · ');
    var level = imported ? raw.bars + ' bars'
      : raw.level ? '<span class="fb-lv-dot fb-lv-' + raw.level.toLowerCase() + '"></span>' + MN.escape(raw.level) : '';
    var tags = [level, imported ? '' : 'Grade '+profile(raw).grade+' · '+focuses[profile(raw).focus], keyText(raw), raw.meter.join('/'), raw.lyrics ? '<i class="fb-lyr" title="Lyrics">🎤</i>' : '',
      raw.score ? 'Full score' : ''].filter(Boolean)
      .map(function (part) { return '<span>' + part + '</span>'; }).join('');
    var description = tuneDescription(raw, imported);
    return '<button type="button" class="fb-tune' + (imported ? ' fb-tune-imported' : genreClass(raw)) +
      '" data-tune="' + raw.id + '" aria-pressed="' + (raw.id === (tune ? tune.id : opts.tune) ? 'true' : 'false') +
      '" aria-description="' + MN.escape(description) + '">' +
      '<strong>' + tuneIcon(raw) + MN.escape(raw.title) + '</strong>' +
      // Only the title shows; hover or keyboard focus drops the details below the card.
      '<span class="fb-tune-more" aria-hidden="true">' + (raw.origin ? '<small class="fb-tune-origin">' + MN.escape(raw.origin) + '</small>' : '') +
      '<small class="fb-tune-by">' + MN.escape(by) + '</small>' +
      '<span class="fb-tune-meta">' + tags + '</span></span></button>';
  }
  function tuneGrid(songs) {
    return '<div class="fb-library-grid">' + songs.map(function (raw) {
      return '<div class="fb-tune-item">' + libraryActions(raw) + tuneButton(raw, false) + '</div>';
    }).join('') + '</div>';
  }
  // Subgroups are collapsed panels. The summary names the panel, counts it and previews the first
  // titles, so a student can scan a shelf without opening everything. Panels open by themselves
  // while a search or filter is on, and stay as the student left them otherwise.
  function groupedTunes(category, songs, names, groupFor, fallback, defaultSort, openAll) {
    var groups = new Map(names.map(function (name) { return [name, []]; }));
    if (!groups.has(fallback)) groups.set(fallback, []);
    songs.forEach(function (raw) {
      var name = groupFor(raw);
      groups.get(groups.has(name) ? name : fallback).push(raw);
    });
    var filled = Array.from(groups).filter(function ([, tunes]) { return tunes.length; });
    return filled.map(function ([name, tunes]) {
      var icon = SEASONAL_GROUPS.get(name);
      var key = category + '|' + name;
      var sorted = sortLibrarySongs(tunes, defaultSort);
      var open = openAll || filled.length === 1 || libOpenGroups.has(key);
      return '<details class="fb-library-subgroup" data-group-key="' + MN.escape(key) + '"' + (open ? ' open' : '') + '>' +
        '<summary><span class="fb-sub-name">' + (icon ? '<span aria-hidden="true">' + icon + '</span> ' : '') + MN.escape(name) + '</span>' +
        '<span class="fb-sub-count">' + tunes.length + '</span>' +
        '<span class="fb-sub-peek" aria-hidden="true">' + sorted.slice(0, 5).map(function (raw) { return MN.escape(raw.title); }).join(', ') +
        (sorted.length > 5 ? '…' : '') + '</span></summary>' + tuneGrid(sorted) + '</details>';
    }).join('');
  }
  function categoryTunes(category, songs, openAll) {
    if (category === 'Seasonal songs') {
      return groupedTunes(category, songs, Array.from(SEASONAL_GROUPS.keys()), function (raw) {
        return raw.seasonalGroup;
      }, 'Other seasonal songs', 'oldest', openAll);
    }
    var folk = category === 'Traditional & folk';
    var groups = folk ? FOLK_GROUPS : STYLE_GROUPS[category];
    // A short shelf or search result reads better as one grid than as panels of one or two.
    if (!groups || songs.length <= 8) return tuneGrid(sortLibrarySongs(songs, 'title'));
    return groupedTunes(category, songs, groups.map(function ([name]) { return name; }), function (raw) {
      if (folk && raw.style === 'Folk song') {
        return { twinkle: 'Children’s songs & rounds', 'auld-lang-syne': 'Ballads & airs',
          'railroad-bill': 'American folk, work songs & blues' }[raw.id];
      }
      var group = groups.find(function ([, test]) { return Array.isArray(test) ? test.includes(raw.style) : test.test(raw.style || ''); });
      return group && group[0];
    }, folk ? 'Other folk songs' : 'Other tunes', 'title', openAll);
  }
  var LIST_COLUMNS = [['title', 'Title'], ['composer', 'Composer'], ['style', 'Style'], ['level', 'Level'], ['key', 'Key'], ['meter', 'Time'], ['year', 'Year']];
  function listValue(raw, col) {
    if (col === 'level') return LEVEL_RANK[raw.level] || 9;
    if (col === 'key') return KEY_ORDER.indexOf(raw.key) + (raw.mode === 'minor' ? 0.5 : 0);
    if (col === 'meter') return raw.meter[0] * 100 + raw.meter[1];
    if (col === 'year') { var y = libraryYear(raw); return y === null ? Infinity : y; }
    if (col === 'composer') return shortComposer(raw.composer);
    return raw[col] || '';
  }
  function tuneList(songs) {
    var col = libListSort.col, dir = libListSort.dir;
    var sorted = songs.slice().sort(function (a, b) {
      var x = listValue(a, col), y = listValue(b, col);
      var c = typeof x === 'number' ? (x === y ? 0 : x === Infinity ? 1 : y === Infinity ? -1 : (x - y) * dir)
        : libraryCollator.compare(x, y) * dir;
      return c || libraryCollator.compare(a.title, b.title);
    });
    var current = tune ? tune.id : opts.tune;
    return '<div class="fb-lib-table-wrap"><table class="fb-lib-table"><thead><tr>' + LIST_COLUMNS.map(function ([id, label]) {
      var on = id === col;
      return '<th scope="col" class="fb-col-' + id + '"' + (on ? ' aria-sort="' + (dir > 0 ? 'ascending' : 'descending') + '"' : '') + '>' +
        '<button type="button" data-fb-lsort="' + id + '">' + label + '<span aria-hidden="true">' + (on ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</span></button></th>';
    }).join('') + '</tr></thead><tbody>' + sorted.map(function (raw) {
      return '<tr class="fb-lib-row' + genreClass(raw) + '" data-row-tune="' + raw.id + '">' +
        '<th scope="row" class="fb-col-title">' + libraryActions(raw) + '<button type="button" class="fb-tune-row" data-tune="' + raw.id + '" aria-pressed="' + (raw.id === current) +
        '" aria-description="' + MN.escape(tuneDescription(raw, false)) + '">' + tuneIcon(raw) + MN.escape(raw.title) + (raw.lyrics ? ' <span title="Lyrics">🎤</span>' : '') + '</button></th>' +
        '<td class="fb-col-composer" title="' + MN.escape(raw.composer || '') + '">' + MN.escape(shortComposer(raw.composer)) + '</td>' +
        '<td class="fb-col-style">' + MN.escape(raw.style || '') + '</td>' +
        '<td class="fb-col-level">' + levelBadge(raw.level) + ' · ' + profile(raw).grade + '</td>' +
        '<td class="fb-col-key">' + keyText(raw) + '</td>' +
        '<td class="fb-col-meter">' + raw.meter.join('/') + '</td>' +
        '<td class="fb-col-year">' + MN.escape(shortYear(raw)) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function renderGenreChips(counts, total) {
    var wrap = el('[data-fb-genres]');
    if (!wrap) return;
    wrap.innerHTML = [['', 'All', total]].concat(libraryCategories.map(function (c) { return [c, c, counts[c] || 0]; })).map(function ([value, label, n]) {
      return '<button type="button" class="fb-genre' + (value ? ' fb-g' + (libraryCategories.indexOf(value) % 8) : '') + (n ? '' : ' is-empty') +
        '" data-fb-genre="' + MN.escape(value) + '" aria-pressed="' + (value === libGenre) + '"' + (label !== (GENRE_SHORT[label] || label) ? ' title="' + MN.escape(label) + '"' : '') +
        '>' + MN.escape(GENRE_SHORT[label] || label) + ' <small>' + n + '</small></button>';
    }).join('');
  }
  function syncCatToggles() {
    root.querySelectorAll('[data-fb-library] .fb-lib-cat').forEach(function (cat) {
      var btn = cat.querySelector('[data-fb-cat-toggle]');
      if (!btn) return;
      var all = cat.querySelectorAll('.fb-library-subgroup');
      var anyClosed = Array.prototype.some.call(all, function (d) { return !d.open; });
      btn.textContent = anyClosed ? 'Open all' : 'Close all';
    });
  }
  function renderLibrary() {
    stopPreview();
    var builtInList = el('[data-fb-library]');
    if (builtInList) {
      var filtering = libFiltering = !!(collection || libQuery || libGrade || libFocus || libLevel || libHas.lyrics || libHas.melody), shown = 0;
      var anyFilter = filtering || !!libGenre;
      var unGenred = defaultTunes.filter(function (raw) { return libMatches(raw, true); });
      var counts = {};
      unGenred.forEach(function (raw) { var c = libraryCategory(raw); counts[c] = (counts[c] || 0) + 1; });
      renderGenreChips(counts, unGenred.length);
      var matches = unGenred.filter(function (raw) { return !libGenre || libraryCategory(raw) === libGenre; });
      el('[data-fb-surprise]').disabled = !matches.length;
      shown = matches.length;
      // "Continue" sits on top while browsing everything.
      var recent = anyFilter ? [] : (opts.recent || []).map(function (id) { return defaultTunes.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
      var current = tune ? tune.id : opts.tune;
      var recentHtml = recent.length ? '<div class="fb-recent" role="group" aria-label="Recently played"><span class="fb-lib-filter-label">Recent</span>' +
        recent.map(function (raw) {
          return '<button type="button" class="fb-recent-chip' + genreClass(raw) + '" data-tune="' + raw.id + '" aria-pressed="' + (raw.id === current) +
            '" title="' + MN.escape(raw.title + ' — ' + tuneDescription(raw, false)) + '">' + tuneIcon(raw) + MN.escape(raw.title) + '</button>';
        }).join('') + '</div>' : '';
      var body;
      if (opts.libView === 'list') body = matches.length ? tuneList(matches) : '';
      else {
        body = libraryCategories.map(function (category) {
          var songs = matches.filter(function (raw) { return libraryCategory(raw) === category; });
          if (!songs.length) return '';
          var inner = categoryTunes(category, songs, filtering);
          var panels = inner.indexOf('fb-library-subgroup') >= 0;
          return '<section class="fb-lib-cat" data-category="' + MN.escape(category) + '"><h3 class="fb-lib-cat-head' + genreClass(songs[0]) + '">' + MN.escape(category) +
            ' <small>' + songs.length + ' ' + (songs.length === 1 ? 'tune' : 'tunes') + '</small>' +
            (panels ? '<button type="button" class="fb-quick-tools-link fb-cat-toggle" data-fb-cat-toggle>Open all</button>' : '') + '</h3>' + inner + '</section>';
        }).join('');
      }
      builtInList.innerHTML = recentHtml + body;
      syncCatToggles();
      builtInList.classList.toggle('is-list', opts.libView === 'list');
      var results = el('[data-fb-library-results]');
      if (results) {
        results.textContent = !anyFilter ? '' : shown ? shown + (shown === 1 ? ' tune matches.' : ' tunes match.') : 'No tunes match.';
        results.parentNode.hidden = !anyFilter;
      }
      var clear = el('[data-fb-clear-filters]'); if (clear) clear.hidden = !anyFilter;
      root.querySelectorAll('[data-fb-level]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fb-level') === libLevel)); });
      root.querySelectorAll('button[data-fb-has]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!libHas[b.getAttribute('data-fb-has')])); });
      root.querySelectorAll('[data-fb-lib-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fb-lib-view') === (opts.libView || 'cards'))); });
    }
    var importsWrap = el('[data-fb-imports-wrap]');
    var importsList = el('[data-fb-imports-library]');
    var importsCount = el('[data-fb-imports-count]');
    if (importsWrap && importsList) {
      if (importedTunes.length > 0) {
        importsWrap.hidden = false;
        if (importsCount) importsCount.textContent = String(importedTunes.length);
        importsList.innerHTML = importedTunes.map(function (raw) {
          return '<div class="fb-tune-item">' +
            tuneButton(raw, true) +
            '<button type="button" class="fb-tune-print" data-print-tune="' + raw.id + '" aria-label="Print ' + MN.escape(raw.title) + '" title="Print this score">🖨</button>' +
            '<button type="button" class="fb-tune-share" data-share-tune="' + raw.id + '" aria-label="Share a link to ' + MN.escape(raw.title) + '" title="Copy a link that opens this song on any computer">🔗</button>' +
            '<button type="button" class="fb-tune-remove" data-remove-tune="' + raw.id + '" aria-label="Remove ' + MN.escape(raw.title) + ' from your imports" title="Remove from this browser">✕</button>' +
            '</div>';
        }).join('');
      } else {
        importsWrap.hidden = true;
        importsList.innerHTML = '';
      }
    }
  }

  function removeImported(id) {
    var rem = importedTunes.filter(function (x) { return x.id === id; })[0];
    importedTunes = importedTunes.filter(function (x) { return x.id !== id; });
    saveImports();
    tunes = defaultTunes.concat(importedTunes);
    if (opts.tune === id) {
      var fallbackId = defaultTunes.length ? defaultTunes[0].id : (importedTunes.length ? importedTunes[0].id : null);
      if (fallbackId) selectTune(fallbackId, true);
    }
    renderLibrary();
    importFeedback(rem ? 'Removed "' + rem.title + '" from your imports.' : 'Removed chart.', false);
  }

  function importFeedback(msg, isError) {
    var fb = el('[data-fb-import-feedback]');
    if (!fb) return;
    fb.hidden = !msg;
    fb.textContent = msg || '';
    fb.className = 'fb-import-feedback' + (isError ? ' is-error' : (msg ? ' is-success' : ''));
  }

  function addImports(newTunes, msg) {
    // Reject unsupported symbols before a playlist is saved, even when its first
    // song is valid and an unsupported chord occurs in a later song.
    newTunes.forEach(function (raw) { parseTune(raw); });
    importedTunes = importedTunes.concat(newTunes);
    var saved = saveImports();
    tunes = defaultTunes.concat(importedTunes);
    renderLibrary();
    selectTune(newTunes[0].id, true);
    importFeedback(msg, false);
    saved.then(function (ok) {
      var fb = el('[data-fb-import-feedback]');
      if (ok || !fb || fb.textContent !== msg) return;     // a newer message has replaced this one
      importFeedback(msg + ' But this browser could not save it (storage is full or blocked), so it will be gone when you reload. Remove imports you no longer need to make room.', true);
    });
    var inputEl = el('[data-fb-import-input]');
    if (inputEl) inputEl.value = '';
  }

  var MX = window.FakeBookMusicXML;
  function importMusicXML(promise, fileName, originalGP) {
    if (!MX) { importFeedback('The MusicXML reader is not available. Please refresh the page.', true); return; }
    importFeedback('Reading the score…', false);
    promise.then(function (songs) {
      songs = [].concat(songs);
      var raws = songs.map(function (song) {
        var raw = musicxmlToTune(song, fileName);
        parseTune(raw);                     // throws if anything didn't convert cleanly
        return raw;
      });
      var raw = raws[0], song = songs[0];
      var extras = [raw.staves && raw.staves.bass ? 'bass clef' : '', raw.staves && raw.staves.tab ? 'tab' : ''].filter(Boolean);
      var what = (raw.score ? ' with full score playback and its melody' : ' with its melody') + (extras.length ? (extras.length > 1 ? ', ' : ' and ') + extras.join(' and ') : '');
      if (raws.length === 1) {
        addImports(raws, 'Imported "' + raw.title + '"' + what + ' (' + raw.bars + ' bars).' + (song.warnings.length ? ' ' + song.warnings.join(' ') : ''));
        return;
      }
      // Meter changes (or a very long score): one song per part, in order.
      var notes = [];
      songs.forEach(function (sg) { sg.warnings.slice(1).forEach(function (w) { if (notes.indexOf(w) < 0) notes.push(w); }); });
      addImports(raws, 'Imported "' + raw.title.replace(/ · Part 1$/, '') + '"' + what + ' as ' + raws.length + ' songs, one per part: ' +
        songs.map(function (sg, i) { return 'Part ' + (i + 1) + ' = bars ' + sg.fromBar + '–' + sg.toBar + ' (' + sg.meter.join('/') + ')'; }).join(', ') +
        '. The fake book plays one time signature per song.' + (notes.length ? ' ' + notes.join(' ') : ''));
    }).catch(function (err) {
      console.error('[fake-book] MusicXML import error:', err);
      importFeedback('Could not create a lead sheet: ' + err.message + (originalGP ? '. The original Guitar Pro player can still open this file above; this file has not been saved to Your imports.' : ''), true);
    });
  }
  // What a file really is, from its first bytes. iPad and cloud pickers hand over renamed or extension-less files
  // ("song.gp5 (1)", "Document"), so the name alone can't be trusted.
  function sniffKind(bytes) {
    function ascii(from, to) { var s = ''; for (var i = from; i < Math.min(to, bytes.length); i++) s += String.fromCharCode(bytes[i]); return s; }
    if (ascii(0, 5) === '%PDF-') return 'pdf';
    if (/^FICHIER GUITARE? PRO/.test(ascii(1, 31)) || /^BCF[ZS]/.test(ascii(0, 4))) return 'gp';
    return '';
  }
  function openPDF(file) {
    var desk = window.FakeBookPDFDesk;
    if (!desk || !desk.open) { importFeedback('That is a PDF. Open it with “Open PDF” in the PDF fake book section below (it is for indexing and transcribing, not instant playback).', true); return; }
    importFeedback('That is a PDF, so it opened in the PDF fake book section below. Match its page numbers there, then copy a melody and chords into playable notation. PDFs are not played directly.', false);
    desk.open(file);
  }
  function importFile(file) {
    var name = file.name || '';
    // Read the header first: it decides the reader for PDFs, renamed Guitar Pro files and extension-less picks.
    file.slice(0, 64).arrayBuffer().then(function (head) {
      var kind = sniffKind(new Uint8Array(head));
      if (kind === 'pdf' || /\.pdf$/i.test(name)) { openPDF(file); return; }
      if (kind === 'gp' || /\.(gtp|gp3|gp4|gp5|gpx|gp|gp7|gp8)(\b|$)/i.test(name)) { importGuitarPro(file); return; }
      importScoreOrChart(file);
    }).catch(function () { importFeedback('Could not read “' + name + '”. If it is in iCloud Drive, tap it in Files first so it downloads, then choose it again.', true); });
  }
  function importGuitarPro(file) {
    var gpReader = window.FakeBookGuitarPro || (/\.gtp$/i.test(file.name) ? window.FakeBookGTP : null);
    if (!gpReader || !MX) { importFeedback('The Guitar Pro reader is not available. Please refresh the page.', true); return; }
    if (file.size > 8 * 1024 * 1024) { importFeedback('Guitar Pro files must be smaller than 8 MB.', true); return; }
    importMusicXML(file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), player = window.FakeBookGPPlayer;
      var original = player ? player.encode(bytes) : null;
      // Open the original even if the simplified lead-sheet conversion cannot represent it.
      if (player && !/\.gtp$/i.test(file.name)) player.open(bytes, file.name, original);
      return gpReader.parseFile(bytes, MX).then(function (songs) {
        [].concat(songs).forEach(function (song) {
          if (song.guitarPro && original) {
            song.guitarPro.original = original;
            song.guitarPro.fileName = file.name;
          }
        });
        return songs;
      });
    }), file.name, true);
  }
  function importScoreOrChart(file) {
    file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!MX) { handleImportText(new TextDecoder().decode(bytes)); return; }
      var text = MX.isZip(bytes) ? '' : MX.decodeText(bytes);
      // Binary data decodes to text full of NULs/replacement characters: that is not a chart, so say so plainly.
      if (text && /[\u0000\ufffd]/.test(text.slice(0, 2000)) && !MX.looksLikeIReal(text)) { importFeedback('“' + file.name + '” is not a MusicXML, Guitar Pro, iReal Pro or PDF file this page can read. Export it as MusicXML (.musicxml or .mxl) and try again.', true); return; }
      // iReal links and exports always contain irealb://; anything else that is XML or zipped goes to the score reader.
      if (text && MX.looksLikeIReal(text)) handleImportText(text);
      else if (!text || /\.(musicxml|mxl|xml|mscx|mscz)$/i.test(file.name) || /^\s*(\ufeff)?<\?xml|<score-|<museScore/i.test(text)) importMusicXML(MX.parseFile(bytes, { score: true }), file.name);
      else handleImportText(text);
    }).catch(function () { importFeedback('Could not read the selected file.', true); });
  }

  function handleImportText(text) {
    text = (text || '').trim();
    if (!text) {
      importFeedback('Paste an iReal Pro link (irealb:// or irealbook://), or choose a MusicXML or iReal HTML file.', true);
      return;
    }
    if (MX && !MX.looksLikeIReal(text) && (MX.looksLikeMusicXML(text) || /^\ufeff?<\?xml/.test(text))) {
      importMusicXML(new Promise(function (ok) { ok(MX.parseScore(text)); }), '');
      return;
    }
    if (!window.IReal || typeof window.IReal.parse !== 'function') {
      importFeedback('iReal Pro decoder is not available. Please refresh the page.', true);
      return;
    }
    try {
      var res = window.IReal.parse(text);
      if (!res || !res.songs || !res.songs.length) {
        importFeedback('No iReal Pro songs found in that link or file.', true);
        return;
      }
      var newTunes = res.songs.map(songToTune);
      addImports(newTunes, newTunes.length === 1 ?
        'Imported "' + newTunes[0].title + '" (' + newTunes[0].bars + ' bars, chords only).' :
        'Imported ' + newTunes.length + ' songs' + (res.playlist ? ' from playlist "' + res.playlist + '"' : '') + '.');
    } catch (err) {
      console.error('[fake-book] import error:', err);
      importFeedback('Failed to import: ' + err.message, true);
    }
  }

  function selectTune(id, reset, practice, preserveLink) {
    var raw = tunes.filter(function (x) { return x.id === id; })[0] || tunes[0];
    if (!raw) return;
    var parsed;
    try { parsed = parseTune(raw); } catch (err) {
      // Older saved imports may contain qualities that used to be silently
      // simplified. Keep the rest of the library usable and explain the symbol.
      if (!tune && raw.id !== tunes[0].id) selectTune(tunes[0].id, true);
      importFeedback('Could not open “' + raw.title + '”: ' + err.message, true);
      return;
    }
    var was = !!P;
    stop();
    coach.restore();
    phraseCoach.reset();
    tune = parsed; startBar = 0;
    coach.show(raw,defaultTunes);
    if (window.FakeBookGPPlayer) window.FakeBookGPPlayer.select(raw);
    scorePractice = {};
    if (reset) {
      var hasEdits = opts.chordEdits && opts.chordEdits[raw.id];
      opts.mode = raw.score ? (hasEdits ? 'changes' : 'score') : 'all';
      opts.sheetView = raw.score && raw.score.musicxml && !hasEdits ? 'arrangement' : 'lead';
    }
    if (reset && raw.guitarPro) { opts.guitarVoice = 'smooth'; opts.voicing = 'smooth'; }
    // A score that brings its own tab: chord diagrams default to the frets that tab plays.
    if (reset) {
      if (raw.staves && raw.staves.tab) opts.guitarVoice = 'tab';
      else if (opts.guitarVoice === 'tab') opts.guitarVoice = raw.guitarPro ? 'smooth' : 'manual';
    }
    if (opts.sheetView === 'arrangement' && !(raw.score && raw.score.musicxml)) opts.sheetView = 'lead';
    if (!raw.score && (opts.mode === 'score' || opts.mode === 'changes')) opts.mode = 'all';
    opts.tune = raw.id;
    if (!raw.imported) opts.recent = [raw.id].concat((opts.recent || []).filter(function (id) { return id !== raw.id; })).slice(0, 6);
    if (reset || !opts.key) {
      opts.key = raw.key; opts.from = 1; opts.to = tune.bars; opts.tempo = raw.tempo;
      opts.style = raw.band; opts.feel = raw.feel;
    }
    var pathway = window.BeginnerPianoPath;
    var step = practice && practice.has('bars') && raw.id === pathway?.tune && pathway.current?.mode ? pathway.current : null;
    if (pathway) pathway.showGuide(step);
    if (practice && practice.has('bars')) {
      var bars = Number(practice.get('bars')), key = practice.get('key'), first = Number(practice.get('first'));
      if (Number.isInteger(bars) && bars >= 1 && bars <= tune.bars && MAJOR_KEYS.includes(key)) {
        opts.from = 1; opts.to = bars; opts.loop = true;
        opts.instr = practice.get('part') === 'eb' ? 'eb' : 'concert';
        opts.key = key; opts.octave = 0; opts.mode = 'all'; opts.sheetView = 'lead';
        opts.melody = 'original'; opts.rhythm = 'written'; opts.feel = 'straight';
        if (step) {
          opts.mode = step.mode; opts.lead = 'piano'; opts.names = true; opts.click = 'all';
          opts.player = 'piano'; opts.engineInst = opts.posInst = 'piano';
          opts.showPos = opts.saxFingers = false; opts.showTab = null;
        }
        var tempo = Number(practice.get('tempo'));
        if (tempo >= 30 && tempo <= 220) opts.tempo = tempo;
        computeView();
        var opening = view.written.find(function (event) { return event.p; });
        if (opening && first >= 21 && first <= 108) {
          var octaves = (first - opening.p.midi) / 12;
          if (Number.isInteger(octaves) && Math.abs(octaves) <= 2) opts.octave = octaves;
        }
      }
    }
    if (!styleFitsTune(opts.style)) opts.style = raw.band;
    if (!opts.tempo) opts.tempo = raw.tempo;
    if (!opts.feel) opts.feel = raw.feel;
    root.querySelectorAll('[data-tune]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tune') === raw.id ? 'true' : 'false'); });
    if (!raw.imported && defaultTunes.length) renderLibrary();   // reorder the Continue strip
    chordSel = 0;
    syncControls();
    refresh();
    el('[data-fb-title]').textContent = raw.title;
    var libCur = el('[data-fb-library-current]'); if (libCur) libCur.textContent = raw.title;
    el('[data-fb-meta]').textContent = raw.composer + (raw.year ? ' · ' + raw.year : '');
    el('[data-fb-about]').textContent = raw.about;
    renderLiner(raw.liner);
    el('[data-fb-source]').textContent = raw.source + (tune.lyrics && tune.lyrics.credit ? ' Lyrics: ' + tune.lyrics.credit : '');
    el('[data-fb-live]').textContent = raw.title + ' loaded.';
    if (!preserveLink && !step && history.replaceState && (!location.hash || /tune=/.test(location.hash))) history.replaceState(null, '', '#tune=' + raw.id);
    if (settingsHistory) settingsHistory.opened();
    if (guide) guide.changed();
    if (was) play();
  }

  // ---- controls
  function radios(container, name, defs, current, cards) {
    var group = '';
    if (cards) container.classList.add('fb-cards-pick');
    container.innerHTML = Object.keys(defs).map(function (k) {
      var d = defs[k];
      var head = d.group && d.group !== group ? '<span class="fb-chips-head">' + MN.escape(group = d.group) + '</span>' : '';
      return head + '<label class="fb-chip"><input type="radio" name="' + name + '" value="' + k + '"' + (k === current ? ' checked' : '') + ' /><span>' + (cards ? '<i data-pic></i><strong>' + MN.escape(d.label) + '</strong><small>' + MN.escape(d.short || d.tip) + '</small>' : MN.escape(d.label)) + '</span></label>';
    }).join('');
  }
  // The melody and rhythm cards and the harmony examples show this tune, so redraw them while settings are open.
  var updateTheory = null, updateReharm = null, updateEnsemble = null;
  function settingPictures() {
    var dock = el('#fbTools');
    if (!dock || dock.hidden || !view) return;
    if (!el('#fbPane-band').hidden && updateEnsemble) updateEnsemble();
    if (el('#fbPane-arrange').hidden) return;
    if (updateTheory) { updateTheory(); updateReharm(); }
    var beats = tune.M * 2;
    [['fb-melody', MELODY], ['fb-rhythm', RHYTHM]].forEach(function (pair) {
      root.querySelectorAll('input[name="' + pair[0] + '"]').forEach(function (input) {
        var holder = input.parentNode.querySelector('[data-pic]');
        if (holder) holder.innerHTML = tune.chordsOnly ? '' : phrasePicture(pair[1][input.value].fn(clone(tune.events), Object.assign({}, tune)), beats);
      });
    });
  }
  function keyOptions() {
    var list = tune.key.minor ? MINOR_KEYS : MAJOR_KEYS, sel = el('[data-fb-key]');
    sel.innerHTML = list.map(function (k) {
      var lab = k.replace('b', '♭').replace('#', '♯') + (tune.key.minor ? ' minor' : ' major') + (k === tune.raw.key ? ' (original)' : '');
      return '<option value="' + k + '">' + lab + '</option>';
    }).join('');
    sel.value = opts.key;
    var quick = el('[data-fb-quick-key]');
    if (quick) { quick.innerHTML = sel.innerHTML; quick.value = opts.key; }
  }
  function styleOptions() {
    var sel = el('[data-fb-style]');
    sel.innerHTML = Object.keys(STYLES).filter(function (k) { return styleFitsTune(k); })
      .map(function (k) { return '<option value="' + k + '">' + STYLES[k].label + '</option>'; }).join('');
    sel.value = opts.style;
  }
  function styleFitsTune(k) {
    if (!STYLES[k]) return false;
    if (tune.meter[0] === 6 && tune.meter[1] === 8) return k === 'jig';
    if (k === 'jig') return false;
    if (STYLES[k].meters.indexOf(tune.M) >= 0) return true;
    var hasNative = Object.keys(STYLES).some(function (id) {
      return id !== 'jig' && STYLES[id].meters.indexOf(tune.M) >= 0;
    });
    return !hasNative && STYLES[k].meters.indexOf(4) >= 0;
  }
  // The "I play" picker shows "My own setup" once the key/chord settings no longer match the instrument.
  function playerFits(id) {
    var pl = PLAYERS[id];
    return !!pl && opts.instr === pl.instr && (!opts.saxFingers || !!(profileOf(id) && profileOf(id).chart)) && (opts.posInst || 'guitar') === pl.chords;
  }
  function syncSetup() {
    var sel = el('[data-fb-player]');
    if (!sel) return;
    var custom = !!opts.player && !playerFits(opts.player);
    sel.querySelector('[value="custom"]').hidden = !custom;
    sel.value = custom ? 'custom' : (opts.player || '');
    var twin = el('[data-fb-player-set]');                    // the same picker, inside Settings
    if (twin.innerHTML !== sel.innerHTML) twin.innerHTML = sel.innerHTML;
    twin.value = sel.value;
    el('[data-fb-setup]').classList.toggle('is-asking', !opts.player);
    el('[data-fb-player-ask]').hidden = !!opts.player;
    root.querySelectorAll('[data-fb-speedup]').forEach(function (c) { c.checked = !!opts.speedUp; });
    // Guitar tab is guitar notation: a player who picked a horn, voice or keyboard doesn't need the switch.
    syncTabRow();
  }
  // The Tab switch sits with the other quick toggles; its options row (style, position, octave,
  // fingerings) only shows while tab is on. Players who picked a horn, voice or keyboard don't get the switch.
  function syncTabRow() {
    var row = el('[data-fb-tab-toolbar]'), pill = el('[data-fb-tab-pill]');
    if (!row) return;
    var notation = opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement';
    var custom = !!opts.player && !playerFits(opts.player);
    var wanted = notation && (!opts.player || custom || !!PLAYERS[opts.player].tab || tabOn());
    if (pill) pill.hidden = !wanted;
    row.hidden = !wanted || !tabOn();
  }
  function applyPlayer(id) {
    var pl = PLAYERS[id];
    if (!pl) return;
    if (opts.player && PLAYERS[opts.player]) opts.readingProfiles[opts.player]=snapshot(opts);
    const saved=opts.readingProfiles[id];
    if (opts.player && opts.player!==id) Object.assign(opts,snapshot(DEFAULTS));
    opts.player = id;
    opts.instr = pl.instr;
    opts.saxFingers = false;
    opts.posInst = opts.engineInst = pl.chords;
    if (pl.chords === 'piano' || pl.tab) opts.showPos = false;
    opts.showTab = pl.tab ? true : id==='violin' ? false : null;
    if (saved) Object.assign(opts,snapshot({...DEFAULTS,...saved}));
    opts.sheetView='lead';
    el('[data-study-status]').textContent='';
    syncControls(); refresh(); renderBarPop(); syncSaxKey(); save(); respin();
    el('[data-fb-live]').textContent = 'Music written for ' + el('[data-fb-player]').selectedOptions[0].textContent.replace(/^\W+/, '') + ': ' + INSTR[pl.instr].label + '.';
  }
  function syncVenue() {
    const venue=el('[data-fb-venue]');
    if (!venue.options.length) {
      for (const [id,room] of Object.entries(rooms)) venue.add(new Option(room.label,id));
    }
    const room=venueFor(opts.venue);
    venue.value=Object.hasOwn(rooms,opts.venue) ? opts.venue : 'club';
    el('[data-fb-venue-tip]').textContent = iPadPlayback && room.level
      ? 'Lightweight reflections on this device. The click stays dry.' : room.description;
    for (const slider of root.querySelectorAll('[data-fb-space]')) {
      slider.value=opts[slider.dataset.fbSpace];
      slider.disabled=slider.dataset.fbSpace==='roomMix' && !room.level;
      slider.parentElement.querySelector('output').textContent=slider.disabled ? 'Off' : slider.value+'%';
    }
    updateVenue?.(opts);
  }
  function syncControls() {
    syncVenue();
    keyOptions(); styleOptions();
    el('[data-fb-instr]').value = opts.instr;
    var quickInstr = el('[data-fb-quick-instr]');
    if (quickInstr) { quickInstr.innerHTML = el('[data-fb-instr]').innerHTML; quickInstr.value = opts.instr; }
    el('[data-fb-octave]').value = String(opts.octave);
    root.querySelectorAll('[data-fb-names]').forEach(function (control) { control.checked = !!opts.names; });
    root.querySelectorAll('[data-fb-show-fingers]').forEach(function (control) { control.checked = opts.posInst==='violin' ? opts.vFingers : !!opts.showFingers;
      control.closest('label').title=opts.posInst==='violin'?'Violin string and left-hand finger, 0 for open':'Right-hand finger changes · 1 thumb, 2 index, 3 middle, 4 ring, 5 little finger'; });
    el('[data-fb-beat-counts]').value = /^(quarter|eighth|all|written)$/.test(opts.beatCounts) ? opts.beatCounts : 'off';
    el('[data-fb-chord-labels]').value = opts.chordLabels;
    el('[data-fb-analysis]').checked = !!opts.showAnalysis;
    el('[data-fb-analysis-note]').hidden = !opts.showAnalysis;
    var nsel = el('[data-fb-name-style]'); nsel.value = opts.nameStyle === 'under' ? 'under' : 'notes'; nsel.disabled = !opts.names;
    root.querySelectorAll('[data-fb-show-lyrics]').forEach(function (control) {
      const label = control.closest('label');
      const available = hasLyrics() && opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement';
      control.disabled = !available;
      control.checked = lyricsOn();
      label.title = !hasLyrics() ? 'No lyrics for this tune. Choose Change → Has lyrics.'
        : !available ? 'Switch to Fake Book view to display lyrics.' : 'Lyrics under the melody notes';
      label.hidden = !available && !label.closest('.fb-toggles');
    });
    // Bass clef / tab switches: only for a song whose score came with those staves.
    // Bass clef: only when the score had a bass line. Tab: always (worked out when the file had none).
    var stv = el('[data-fb-staff-toggles]'), hasB = !!tune.staves.bass;
    if (stv) {
      stv.hidden = opts.sheetView === 'drums' || opts.sheetView === 'arrangement';
      el('[data-fb-has="bass"]').hidden = !hasB;
      el('[data-fb-show-bass]').checked = opts.showBass !== false;
      var bh = el('[data-fb-bass-horn]');
      if (bh) { bh.closest('label').hidden = !(hasB && INSTR[opts.instr].clef === 'treble'); bh.checked = opts.bassFor === 'horn'; }
      el('[data-fb-show-tab]').checked = tabOn();
      el('[data-fb-show-pos]').checked = posOn();
      el('[data-fb-show-pos]').disabled = opts.posInst === 'piano' || !!opts.saxFingers;
      el('[data-fb-show-pos]').closest('label').title = opts.posInst === 'piano' ? 'Fingerboard positions are available for guitar and violin.' : '';
      root.querySelectorAll('[data-fb-show-shapes]').forEach(function (control) { control.checked = !!opts.measureShapes && !opts.saxFingers; });
      syncSaxKey();
      var sizeBox = el('[data-fb-diagram-size]');
      if (sizeBox) {
        sizeBox.hidden = !(shapesRowOn() || posOn());
        setSlider(el('[data-fb-shape-size]'), Math.round(diagramScale() * 100));
        el('[data-fb-shape-size-out]').textContent = diagramSizeLabel();
      }
      el('[data-fb-low-bass]').checked = opts.lowBass !== false;
      var pil = el('[data-fb-pos-inst]');
      var chart = chartId(), wind = pil.querySelector('option[value="sax"]'), chartName = chart === 'sax' ? '🎷 Saxophone' : CHARTS[chart].emoji + ' ' + CHARTS[chart].title;
      if (wind.textContent !== chartName) wind.textContent = chartName;
      pil.value = opts.saxFingers ? 'sax' : (opts.posInst || 'guitar');
      pil.closest('label').hidden = false;
      var positionKey = el('[data-fb-position-key]');
      positionKey.hidden = !posOn();
      positionKey.textContent = 'Numbers in dots = fingers; 0 = open string. The outlined dot starts the bar; the dashed ring is the previous bar’s last note. ' + (opts.posInst === 'violin' ? 'Bottom numbers count semitones above the open string. Dotted guides are pitch references, not frets or measured distances. ↓ = low finger; ↑ = high finger.' : 'Bottom numbers = frets. Low E is at the bottom; high e is at the top.');
      syncTabTools();
    }
    syncSinger();
    el('[data-fb-singer]').checked = opts.singer;
    el('[data-singer-info]').textContent = hasLyrics()
      ? 'Sings verse one in place of the melody instrument. Choose Melody + band to hear both singer and band.'
      : 'No aligned lyrics here. The instrument plays the melody. Choose a song marked 🎤 to hear the singer.';
    el('[data-fb-adaptive]').checked = opts.adaptiveBand;
    setSlider(el('[data-fb-humanize]'), opts.humanize);
    el('[data-fb-humanize-value]').textContent = opts.humanize + '%';
    el('[data-fb-comp-tone]').value=opts.compTone || 'piano';
    el('[data-fb-band-shape]').value = opts.bandShape;
    root.querySelectorAll('[data-fb-player-in]').forEach(function (box) { box.checked = !sitting(opts.sitOut).has(box.getAttribute('data-fb-player-in')); });
    el('[data-fb-bass-tone]').value = opts.bassTone || 'auto';
    el('[data-fb-kit-tone]').value = opts.kitTone || 'auto';
    var blw = el('[data-fb-bassline]');
    if (blw) { blw.value = opts.bassLine || 'score'; blw.closest('label').hidden = !hasB; }
    el('[data-fb-tempo]').value = opts.tempo; el('[data-fb-tempo-num]').value = opts.tempo;
    el('[data-fb-feel]').value = opts.feel;
    el('[data-fb-mode]').value = opts.mode;
    el('[data-fb-click]').value = opts.click;
    root.querySelectorAll('[data-fb-click-pattern]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-fb-click-pattern') === opts.click)); });
    var clickBtn = root.querySelector('[data-fb-click-pattern="' + opts.click + '"]'), clickCur = el('[data-fb-click-current]');
    if (clickCur) clickCur.textContent = CLICK_NAMES[opts.click] || (clickBtn ? clickBtn.textContent : 'Every beat');
    syncListen();
    syncChordUndoButton();
    var ct = el('[data-fb-click-toggle]'); if (ct) { ct.setAttribute('aria-pressed', String(opts.click !== 'none')); ct.classList.toggle('is-off', opts.click === 'none'); }
    var hasChords = tune.chords.length || Object.keys(opts.chordEdits && opts.chordEdits[tune.id] || {}).length;
    el('[data-fb-mode] option[value="score"]').disabled = !tune.raw.score;
    el('[data-fb-mode] option[value="changes"]').disabled = !tune.raw.score || !hasChords;
    var mixedMeter = tune.scoreBars && (STYLES[opts.style].meters.indexOf(tune.M) < 0 || tune.scoreBars.some(function (b) { return b.meter.join('/') !== tune.meter.join('/') || (b.bar > 0 && !near(b.len, tune.M)); }));
    el('[data-fb-mode]').querySelectorAll('option').forEach(function (o) { if (o.value !== 'score' && o.value !== 'changes') o.disabled = !!mixedMeter; });
    if (mixedMeter && opts.mode !== 'score' && opts.mode !== 'changes') { opts.mode = 'score'; el('[data-fb-mode]').value = 'score'; }
    syncSetup();
    el('[data-fb-guitar-diagrams]').setAttribute('aria-pressed', String(opts.posInst === 'guitar' && opts.measureShapes && !opts.saxFingers && opts.sheetView === 'lead'));
    renderScoreParts();
    el('[data-fb-loop]').checked = !!opts.loop;
    var r = loopRange();
    ['from', 'to'].forEach(function (k) { var i = el('[data-fb-' + k + ']'); i.max = tune.bars; i.value = r[k]; });
    root.querySelectorAll('[data-fb-vol]').forEach(function (s) { s.value = opts.vol[s.getAttribute('data-fb-vol')]; });
    root.querySelectorAll('input[name="fb-melody"]').forEach(function (i) { i.checked = i.value === opts.melody; });
    root.querySelectorAll('input[name="fb-rhythm"]').forEach(function (i) { i.checked = i.value === opts.rhythm; });
    root.querySelectorAll('input[name="fb-voicing"]').forEach(function (i) { i.checked = i.value === opts.voicing; });
    el('[data-fb-guitar-voice]').value = opts.guitarVoice || 'manual';
    el('[data-fb-guitar-voice]').closest('label').hidden = opts.posInst !== 'guitar';
    el('[data-fb-guitar-area]').value = String(opts.guitarArea);
    el('[data-fb-guitar-area]').closest('label').hidden = opts.posInst !== 'guitar' || !guitarAuto() || soloTab();
    el('[data-fb-grip-fingers]').checked = opts.gripFingers !== false;
    el('[data-fb-grip-fingers]').closest('label').hidden = opts.posInst !== 'guitar';
    root.querySelectorAll('[data-fb-guitar-melody-top]').forEach(function (box) { box.checked = !!opts.guitarMelodyTop; box.closest('label').hidden = opts.posInst !== 'guitar'; });
    var guitarNote = el('[data-fb-guitar-voice-note]');
    guitarNote.hidden = opts.posInst !== 'guitar' || !guitarAuto();
    var missed = melodyTopOn() && view && view.guitarGrips ? view.guitarGrips.filter(function (g) { return g && g.melodyMissed; }).length : 0;
    guitarNote.textContent = soloTab() && opts.posInst === 'guitar' ? (tabStyle() === 'solo' ? 'These are the grips the solo guitar tab plays. Hold each one while the tune moves on the thinner strings.' : 'These are the grips the tab plays, one for each chord. They can add notes the chord symbol does not name, such as a 9th or 13th.') :
      (melodyTopOn() ? 'Chord melody: each grip puts the tune\'s note on its highest string (sometimes an octave down so it fits), with the chord\'s 3rd and 7th underneath. Play the top string louder so the tune sings. ' + (missed ? missed + (missed === 1 ? ' chord has' : ' chords have') + ' no playable grip under its melody note, so ' + (missed === 1 ? 'it shows' : 'they show') + ' a plain grip: try another chord there (press the chord name). ' : '') :
        opts.guitarVoice === 'tab' ? 'Each diagram shows the frets the tab plays under that chord. Chords the tab never grips get a suggested shape. ' : GRIP_STYLES[opts.guitarVoice] ? GRIP_STYLES[opts.guitarVoice] + ' ' : '') +
      'Every shape was checked against a real hand: four fingers, and no stretch wider than a hand can make. They are planned across the whole tune so that each change is easy. To play tune and chords together, show Tab and choose Solo guitar, or a famous player, as its style.';
    el('[data-fb-notation-voicing]').value = opts.voicing;
    el('[data-fb-notation-voicing]').closest('label').hidden = opts.posInst !== 'piano';
    root.querySelectorAll('input[name="fb-melody"], input[name="fb-rhythm"]').forEach(function (i) {
      i.disabled = !!tune.chordsOnly || scoreTiming();
    });
    dotsEl.innerHTML = new Array((tune.meter.join('/') === '6/8' ? 2 : tune.meter[0]) + 1).join('<i></i>');

    // View switcher (Lead sheet vs Drum notation)
    root.querySelectorAll('[data-fb-view]').forEach(function (b) {
      if (b.getAttribute('data-fb-view') === 'arrangement') b.hidden = !(tune.raw.score && tune.raw.score.musicxml);
      var act = b.getAttribute('data-fb-view') === (opts.sheetView || 'lead');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    var dLeg = el('[data-fb-drum-legend]');
    if (dLeg) dLeg.hidden = (opts.sheetView || 'lead') !== 'drums';

    // Theory engine controls
    populateChordSelect();
    root.querySelectorAll('[data-engine-inst]').forEach(function (b) {
      var act = b.getAttribute('data-engine-inst') === (opts.engineInst || 'piano');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    root.querySelectorAll('input[name="fb-engine-mode"]').forEach(function (r) {
      r.checked = r.value === (opts.engineMode || 'voicings');
    });
    root.querySelectorAll('input[name="fb-barclick"]').forEach(function (r) {
      r.checked = r.value === (opts.barClick === 'loop' || opts.barClick === 'off' ? opts.barClick : 'shapes');
    });
    root.querySelectorAll('input[name="fb-triad-inv"]').forEach(function (r) {
      r.checked = Number(r.value) === (Number(opts.triadInv) || 0);
    });
    var tSetEl = el('[data-fb-guitar-triad-set]');
    if (tSetEl) tSetEl.value = opts.triadSet || '123';
    var gFormEl = el('[data-fb-guitar-form-sel]');
    if (gFormEl && opts.guitarForm) gFormEl.value = opts.guitarForm;

    root.querySelectorAll('[data-fb-follow], [data-fb-follow-sync]').forEach(function (cb) {
      cb.checked = opts.follow !== false;
    });
    updateLiveShapesToggle();

    tips();
  }
  function updateLiveShapesToggle() {
    var vis = opts.showShapes !== false;
    var liveVis = el('[data-fb-live-visualizer]');
    if (liveVis) liveVis.hidden = !vis;
    var liveBtn = el('[data-fb-live-toggle]');
    if (liveBtn) {
      liveBtn.setAttribute('aria-pressed', String(vis));
      liveBtn.textContent = vis ? 'Hide shapes' : 'Show shapes';
    }
  }
  function tips() {
    if (tune.chordsOnly) {
      el('[data-fb-melody-tip]').textContent = 'Chords only: this chart has no melody line to transform. Pick a tune labeled Melody + chords to explore melody variations.';
      el('[data-fb-rhythm-tip]').textContent = 'Chords only: the melody line is rests.';
    } else {
      el('[data-fb-melody-tip]').textContent = MELODY[opts.melody].tip;
      el('[data-fb-rhythm-tip]').textContent = RHYTHM[opts.rhythm].tip;
    }
    el('[data-fb-style-tip]').textContent = STYLES[opts.style].tip;
    var ins = INSTR[opts.instr], ks = keyLabel(view ? view.writtenKey : tune.key);
    el('[data-fb-instr-tip]').textContent = ins.who.charAt(0).toUpperCase() + ins.who.slice(1) + '.' +
      (opts.instr === 'concert' || opts.instr === 'bass' ? '' : ' Concert ' + keyLabel(parseKey(opts.key, tune.key.minor)) + ' is written in ' + ks + ' for you.') +
      (realOctave() ? ' ' + realOctave() : '') +
      (view && view.notesMoved ? ' ' + view.notesMoved + (view.notesMoved === 1 ? ' note is' : ' notes are') + ' moved an octave so the tune fits ' + (opts.noteRange === 'full' ? 'your instrument' : LEVELS[opts.noteRange]) + '.' : '') +
      (view && view.octaveOut ? ' In this key the tune is a little wider than the instrument’s range, so ' + view.octaveOut + ' note' + (view.octaveOut === 1 ? '' : 's') + ' sit just outside it (the octave is set to keep that to a minimum). Try another key for a perfect fit.'
        : view && view.octaveLimited ? ' The octave is held where every note stays in this instrument’s range.' : '');
  }
  // Play keeps the melody near the staff's own pitch; some instruments really sound an octave away from that.
  function realOctave() {
    var id = myInstrument(), p = id && profileOf(id), off = p ? Math.round((p.under - INSTR[opts.instr].semis) / 12) : 0;
    return off ? 'A real ' + p.name + ' sounds an octave ' + (off > 0 ? 'lower' : 'higher') + ' than Play does.' : '';
  }
  // The tab toolbar: Style, Play near (the hand positions for this key), and Choose fingerings.
  function showNeck(index) {
    if (opts.tabBoard && view && view.tab && view.tabTuning)
      drawNeck(el('[data-fb-neck]'), view.tab[index], tabPosition(view.concertKey), opts.tabSpan || 4, view.tabTuning,
        view.neckCues[index],opts.tabColors ? view.tabVoices[index] : null);
  }
  function syncTabTools() {
    var tp = el('[data-fb-tab-pos]');
    if (!tp || !tune) return;
    var FT = window.FakeBookTab, FF = window.FakeBookFingering;
    var authoredTab = !!(tune.staves.tab && tune.staves.tab.lines === 6), on = tabOn();
    var cur = view ? tabPosition(view.concertKey) : (opts.tabPos || 'auto');
    var tonic = view ? noteName(view.concertKey) : '';
    var opt = function (v, label) { return '<option value="' + v + '">' + MN.escape(label) + '</option>'; };
    var html = [opt('auto', authoredTab ? 'As written' : 'Auto: fewest shifts')];
    if (authoredTab) html.push(opt('reroute', 'Auto: new fingering'));
    ((view && view.tabPositions) || []).forEach(function (p) {

      // Name the key's root where it anchors the hand: under the 1st or 2nd finger (or in the open shapes).
      var anchor = p.root && (p.fret === 0 ? p.root.fret <= 3 : p.root.fret - p.fret <= 1);
      html.push(opt(String(p.fret), (p.fret ? 'Fret ' + p.fret + ' (pos. ' + FT.ROMAN[p.fret] + ')' : 'Open position') +
        (anchor ? ' · ' + tonic + ' root on ' + (p.root.string === 6 ? 'low E' : 'A') + (p.root.fret ? ' fr. ' + p.root.fret : ' open') : '') +
        (p.fit < 0.995 ? ' · ' + Math.round(p.fit * 100) + '% in reach' : '')));
    });
    if (typeof cur === 'number' && !(view && view.tabPositions && view.tabPositions.some(function (p) { return p.fret === cur; }))) html.push(opt(String(cur), 'Fret ' + cur));
    tp.innerHTML = html.join('');
    tp.value = !authoredTab && cur === 'reroute' ? 'auto' : String(cur);
    var posBox = tp.closest('.fb-tab-pos');
    posBox.hidden = !on || !!(tune.staves.tab && !authoredTab);
    root.querySelectorAll('[data-fb-tab-step]').forEach(function (b) { b.disabled = !view || !view.tabPositions; });
    var octBox = el('.fb-tab-oct'), ko = tabOctave();
    if (octBox) {
      octBox.hidden = !on || !(view && view.tabBaseOnsets);
      el('[data-fb-tab-oct-val]').textContent = ko ? OCT_MARK[ko] + ' (' + octaveWords(ko) + ')' : 'as written';
      el('[data-fb-tab-oct="-1"]').disabled = ko <= -1;
      el('[data-fb-tab-oct="1"]').disabled = ko >= 2;
    }
    // Style: only for an arrangement worked out from the lead sheet (not an imported tab or guitar part).
    var st = el('[data-fb-tab-style]'), arranged = !!(view && view.tabInfo && view.tabInfo.source === 'arrangement');
    el('[data-fb-hear-tab]').hidden = !on || !arranged || !view.tab?.length;
    if (st) { st.value = tabStyle(); st.closest('label').hidden = !on || !arranged; }
    el('[data-fb-tab-sound]').checked = !!opts.tabSound;
    el('[data-fb-tab-sound]').closest('label').hidden = !on || !(view && view.guitarLine) || scoreTiming();
    // Choose fingerings: any six-string tab.
    var pickable = on && !!(view && view.tabOnsets) && !!FF;
    if (fingerAt && !tabPickOn()) hideFingerPop(false);
    var pick = el('[data-fb-tab-pick]');
    var tricky = view?.leftHands?.filter(h => h.tricky).length || 0;
    var jump = el('[data-fb-tricky]');
    jump.hidden = !opts.tabPick || !tricky;
    jump.textContent = 'Next tricky change (' + tricky + ')';
    if (pick) { pick.hidden = !pickable; pick.setAttribute('aria-pressed', String(pickable && !!opts.tabPick)); }
    var bar = el('[data-fb-tab-pick-bar]'), pins = tabPins(), info = view && view.tabPinInfo;
    if (bar) {
      bar.hidden = !pickable || (!opts.tabPick && !pins.length);
      el('[data-fb-pin-clear]').hidden = !pins.length;
      el('[data-fb-pin-clear]').textContent = 'Clear ' + pins.length + ' pick' + (pins.length === 1 ? '' : 's');
      el('[data-fb-pin-undo]').hidden = !pinUndo.some(function (u) { return u.tune === opts.tune; });
      var stale = info ? info.stale.length : 0, summary = el('[data-fb-tab-pick-summary]');
      summary.textContent = !pins.length ? (opts.tabPick ? 'Click a beat in the tab (or Tab to it and press Enter) to choose how it is fingered.' : '') :
        (pins.length - stale) + ' pinned fingering' + (pins.length - stale === 1 ? '' : 's') + ' (◆ above the tab)' +
        (stale ? '. ' + stale + ' pick' + (stale === 1 ? ' is' : 's are') + ' for other notes (another melody, rhythm or tab style) and wait until those notes come back.' : '.');
    }
    syncTabRow();
    renderPlan();
    renderIdeas();
    var reach = el('[data-fb-reach]');
    reach.hidden = posBox.hidden || !view || !view.tabOnsets || !view.tabOnsets.length;
    el('[data-fb-display]').hidden = reach.hidden;
    el('[data-fb-voice-key]').hidden = reach.hidden || !opts.tabColors || !arranged;
    root.querySelectorAll('[data-tab-display]').forEach(function (control) {
      const key = control.dataset.tabDisplay;
      if (control.type === 'checkbox') control.checked = !!opts[key];
      else control.value = String(opts[key]);
      control.disabled = key === 'tabColors' && !arranged;
    });
    reach.querySelectorAll('[data-fb-limit]').forEach(function (input) {
      if (input.type === 'checkbox') input.checked = !!opts[input.dataset.fbLimit];
      else input.value = String(opts.tabSpan || 0);
    });
    var exceptions = (view && view.tab || []).filter(function (e) { return e.exception; });
    var first = Math.max(1, Number(cur) || 1);
    var range = opts.tabLock && typeof cur === 'number' ? 'Frets ' + (cur || (opts.tabAvoid ? 1 : 0)) + '–' + (first + (opts.tabSpan || 4) - 1) : '';
    el('[data-fb-reach-status]').textContent = [range, exceptions.length ? exceptions.length + ' underlined exceptions · first in bar ' + barAtTime(exceptions[0].start).bar : ''].filter(Boolean).join(' · ');
    el('[data-fb-neck]').hidden = reach.hidden || !opts.tabBoard || el('[data-fb-tab-toolbar]').hidden;
    showNeck(0);
    var tabHint = el('[data-fb-tab-toolbar-hint]');
    if (tabHint) tabHint.textContent = !on ? 'Show tab, then choose where to play it.' :
      opts.tabPick && pickable ? 'Small numbers show left-hand fingers (1 index to 4 pinky). Roman numerals show position. B marks a barre and ! marks a tricky change.' :
      arranged && styleTips[tabStyle()] ? styleTips[tabStyle()] :
      authoredTab && cur === 'auto' && !opts.tabSpan && !opts.tabAvoid ? 'Original string and fret choices.' :
      typeof cur === 'number' ? 'Same notes, near this fret. Follows the key when you transpose.' : 'Same notes, different frets when possible.';
  }
  // ◀ ▶ beside Play near: the next hand position down or up the neck that fits this tune and actually
  // changes the tab (neighbouring frets often give the same fingering, which would look like a dead button).
  function stepTabPosition(dir) {
    if (!view || !view.tabPositions || !view.tabOnsets) return;
    var FT = window.FakeBookTab, list = view.tabPositions.filter(function (p) { return opts.tabLock || p.fit >= 0.6; }).map(function (p) { return p.fret; });
    var cur = tabPosition(view.concertKey);
    var sig = function (position) {
      return FT.plan(view.tabOnsets, { tuning: view.tabTuning, maxFret: 22, position: position }).events.map(function (e) { return FT.key(e.f); }).join('|');
    };
    var now = sig(cur === 'reroute' ? 'auto' : cur);
    if (typeof cur !== 'number') {
      // From Auto: start from where the tab's hand mostly is now.
      var hands = (view.tab || []).map(function (e) { return FT.hand(e.f); }).filter(function (h) { return h > 0; }).sort(function (a, b) { return a - b; });
      cur = hands.length ? hands[hands.length >> 1] : 0;
    }
    var ahead = dir > 0 ? list.filter(function (f) { return f > cur; }) : list.filter(function (f) { return f < cur; }).reverse();
    for (var i = 0; i < ahead.length; i++) if (opts.tabLock || sig(ahead[i]) !== now) { setTabPosition(ahead[i]); return; }
    el('[data-fb-live]').textContent = dir > 0 ? 'Already as high on the neck as this tune fits.' : 'Already as low on the neck as it goes.';
    tabStatus(el('[data-fb-live]').textContent);
  }
  function setTabPosition(v) {
    if (!/^\d+$/.test(String(v))) opts.tabLock = false;
    opts.tabPos = String(v);
    opts.tabPosKey = /^\d+$/.test(opts.tabPos) && view ? keyPc(view.concertKey) : null;
    refresh();
    var tp = el('[data-fb-tab-pos]'), o = tp && tp.selectedOptions[0];
    if (o) el('[data-fb-live]').textContent = 'Tab: ' + o.textContent + '.';
  }

  function refresh() {
    if (audition?.cues) stopPreview();
    root.querySelectorAll('[data-fb-theory]').forEach(function (input) {
      var value = opts[input.getAttribute('data-fb-theory')];
      if (input.type === 'checkbox') input.checked = !!value; else input.value = value;
    });
    computeView();
    syncChordEditor();
    syncTabTools();
    feedMelodyView();
    syncViolin();
    renderSheet();
    renderChanges();
    showChord(false);
    tips();
    el('[data-fb-keyline]').textContent = 'Written in ' + keyLabel(view.writtenKey) + ' · ' + tune.meter.join('/') +
      (tune.pickup ? ' · ' + tune.pickup + '-beat pickup' : '') + ' · ' + tune.bars + ' bars' +
      (tune.chordsOnly ? ' · chords only' : (opts.melody !== 'original' || opts.rhythm !== 'written' ? ' · variation: ' + [opts.melody !== 'original' ? MELODY[opts.melody].label : '', opts.rhythm !== 'written' ? RHYTHM[opts.rhythm].label : ''].filter(Boolean).join(' + ') : ''));
    settingPictures();
    save();
  }
  function respin() { if (P) { stop(); play(); } }

  // ---- melody viewer (fake-book-melody.js): where to play the tune on piano or guitar
  var melodyView = window.FakeBookMelody ? window.FakeBookMelody.create(el('[data-fb-melody-view]')) : null;
  var violinCursor = 0, violinScope = '', violinPins = {};
  function syncViolin() {
    const guide = view.violin;
    const panel = el('[data-vguide]');
    panel.hidden = !guide?.steps.length;
    if (panel.hidden) return;
    panel.querySelectorAll('[data-v-pref]').forEach(input=>{
      const value = opts[input.dataset.vPref];
      if (input.type==='checkbox') input.checked=!!value;
      else input.value=String(value);
    });
    el('[data-v-pref="vStyle"]').value=violinStyle();
    el('[data-v-pref="vStyle"] option[value="both"]').disabled=!tune.staves.bass;
    if (guide.style==='both') {
      const out=guide.missing, bars=why=>[...new Set(out.filter(m=>m.why===why).map(m=>m.bar))];
      const list=(why,text)=>{ const b=bars(why); return b.length ? ' '+out.filter(m=>m.why===why).length+' '+text+' (bar'+(b.length>1?'s ':' ')+b.join(', ')+').' : ''; };
      el('[data-v-style-tip]').textContent=violinStyles.both[1]+' '+(guide.total-out.length)+' of '+guide.total+' bass notes are in, '+guide.pairs+' as double stops. Some move by an octave to fit.'+
        (out.length?' Left out:'+list('held','under a held melody note')+list('reach','out of the hand’s reach'):'');
    } else el('[data-v-style-tip]').textContent=violinStyles[violinStyle()][1]+(guide.style?' '+guide.pairs+' double stops. Play single notes where no pair is marked.':'');
    const issues = guide.steps.filter(s=>s.tricky).length;
    const missing = guide.steps.filter(s=>!s.spot).length;
    el('[data-v-summary]').textContent = ' · '+issues+(issues===1?' challenge':' challenges')+(missing?' · '+missing+' outside the range':'');
    el('[data-v-live]').hidden = !opts.vBoard;
    el('[data-v-step="hard"]').disabled = !issues;
    showViolin(Math.min(violinCursor,guide.steps.length-1));
  }
  function showViolin(k) {
    const guide = view?.violin, step = guide?.steps[k];
    if (!step) return;
    violinCursor=k;
    if (!opts.vBoard) return;
    const next=guide.steps[k+1], spot=step.spot;
    const label = s=>noteName(view.concert[s.index].p);
    el('[data-v-board]').innerHTML=violinBoard(spot,next?.spot,step.lower);
    el('[data-v-now]').textContent = beatLabel(view.concert[step.index].start)+' · '+label(step)+' · '+explain(spot)+(step.lower?' + '+noteName(step.lower.p)+' · '+fingerText(step.lower):'');
    const prior=guide.steps[k-1]?.spot;
    el('[data-v-tip]').textContent = !spot ? '' :
      spot.shift ? 'Release finger pressure, move the hand together and check the arrival pitch.' :
      prior && Math.abs(prior.s-spot.s)>1 ? 'Practice the bow crossing on open strings before adding the fingers.' :
      spot.cross ? 'Set the bow angle for the new string before you play.' :
      spot.place ? 'Place finger '+spot.finger+' a half step '+(spot.place==='low'?'lower':'higher')+' than its usual spot.' :
      spot.finger===4 && spot.off===7 ? 'Compare this fourth finger with the next open string.' : '';
    el('[data-v-next]').textContent = (spot?.outside?'Outside selected position. ':'') +
      (next?'Next · '+label(next)+' · '+explain(next.spot):'Last note');
    const select=el('[data-v-choice]');
    select.replaceChildren(new Option('Auto fingering',''));
    step.choices.forEach(n=>select.add(new Option(fingerText(n)+' · position '+n.pos,n.key)));
    select.value = step.pinned ? spot.key : '';
    select.disabled = !step.choices.length;
    el('[data-v-step="-1"]').disabled = k===0;
    el('[data-v-step="1"]').disabled = !next;
  }
  function violinCursorAt(index) {
    const step = view?.violin?.byIndex[index];
    if (step) showViolin(step.number);
  }
  function stepViolin(dir) {
    const steps=view.violin.steps;
    if (dir==='hard') {
      const next=steps.find(s=>s.tricky && s.number>violinCursor) || steps.find(s=>s.tricky);
      if (!next) return;
      showViolin(next.number);
    } else showViolin(violinCursor+Number(dir));
    const step=steps[violinCursor];
    melodyView?.setCursor(step.index);
    violinTone(view.concert[step.index].p.midi,0,.85);
    if (step.lower) violinTone(step.lower.p.midi,0,.85);
    const col=sheetEl.querySelector('.fb-n[data-idx="'+step.index+'"]');
    sheetEl.querySelectorAll('.is-vfocus').forEach(n=>n.classList.remove('is-vfocus'));
    col?.classList.add('is-vfocus');
  }
  function feedMelodyView() {
    if (!melodyView) return;
    var M = tune.M, v1 = hasLyrics() ? tune.lyrics.verses[0].bySrc : null;
    melodyView.setMelody(tune.chordsOnly ? [] : view.concert.map(function (e) {
      var bar = e.start < 0 ? 0 : Math.floor(e.start / M + EPS) + 1;
      if (!e.p) return { start: e.start, dur: e.dur, bar: bar, rest: true };
      var syl = v1 && v1[e.src];
      var lyr = syl ? (syl.extend ? '—' : syl.text + (syl.hyphen ? '-' : '')) : '';
      return { start: e.start, dur: e.dur, bar: bar, midi: e.p.midi, dia: e.p.dia, name: noteName(e.p), lyric: lyr };
    }), view.violin?.steps.map(s=>s.spot));
  }

  // ---- chord engine & visualizers (Piano & Guitar)
  var currentVoicingNotes = [];
  var currentGuitarFrets = [];

  var pianoPatternId = 0;
  function pianoPitchPalette() {
    var prefix = 'fb-piano-pitch-' + (++pianoPatternId) + '-';
    var defs = '<defs>' + NAME_COLORS.map(function (color, i) {
      return '<pattern id="' + prefix + i + '" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="' + color + '"/><path d="M-2 2L2-2M0 8L8 0M6 10L10 6" stroke="#ffffff" stroke-opacity=".6" stroke-width="2"/></pattern>';
    }).join('') + '</defs>';
    return { prefix: prefix, defs: defs, style: function (m, spelled) {
      var pitch = spelled || respell(m);
      return ' style="fill:' + (pitch.a ? 'url(#' + prefix + pitch.l + ')' : NAME_COLORS[pitch.l]) + '"';
    } };
  }

  function visualizersVisible() {
    var dock = el('#fbTools'), pane = el('#fbPane-explore');
    if (dock && !dock.hidden && pane && !pane.hidden) return true;
    var help = el('.fb-instrument-help');
    return !!(help && help.open);
  }
  function drawPianoVisualizer(notes, meta) {
    var kbs = root.querySelectorAll('[data-fb-keys]');
    if (!kbs.length) return;
    meta = meta || {};
    var palette = pianoPitchPalette();
    var lo = Math.min(48,12*Math.floor(Math.min(...notes)/12)), hi = Math.max(84,12*(1+Math.floor(Math.max(...notes)/12))), whites = [], blacks = [], wW = 20, x = 0;
    for (var m = lo; m < hi; m++) {
      var pc = mod(m, 12);
      var isB = [1, 3, 6, 8, 10].indexOf(pc) >= 0;
      var on = notes.indexOf(m) >= 0;
      var info = meta[m] || (on ? { label: noteName(respell(m)), role: pc === meta.rootPC ? 'root' : 'other' } : null);
      var roleCls = info ? (info.role === 'root' ? ' on-root' : info.role === 'third' ? ' on-third' : info.role === 'fifth' ? ' on-fifth' : info.role === 'seventh' ? ' on-seventh' : ' on') : '';

      if (!isB) {
        var keyHtml = '<rect x="' + x + '" y="0" width="' + wW + '" height="100" rx="3" class="fb-wk' + roleCls + '"' + (info ? palette.style(m, info.pitch) : '') + ' data-midi="' + m + '"/>';
        if (info) {
          keyHtml += '<text x="' + (x + wW / 2) + '" y="76" class="fb-key-lbl" data-contrast-guard-skip>' + MN.escape(info.label) + '</text>';
          if (info.finger) keyHtml += '<text x="' + (x + wW / 2) + '" y="92" class="fb-key-finger">' + info.finger + '</text>';
        } else if (pc === 0) {
          keyHtml += '<text x="' + (x + wW / 2) + '" y="92" class="fb-kc">C' + (m / 12 - 1) + '</text>';
        }
        whites.push(keyHtml);
        x += wW;
      } else {
        var bHtml = '<rect x="' + (x - 6.5) + '" y="0" width="13" height="62" rx="2" class="fb-bk' + roleCls + '"' + (info ? palette.style(m, info.pitch) : '') + ' data-midi="' + m + '"/>';
        if (info) {
          bHtml += '<text x="' + x + '" y="52" class="fb-key-lbl" data-contrast-guard-skip font-size="7.5">' + MN.escape(info.label) + '</text>';
        }
        blacks.push(bHtml);
      }
    }
    var svgContent = '<svg viewBox="0 0 ' + x + ' 102" role="img" aria-label="Piano keyboard display; striped keys are accidentals">' + palette.defs + whites.join('') + blacks.join('') + '</svg>';
    kbs.forEach(function (kb, index) {
      kb.innerHTML = svgContent.split(palette.prefix).join(palette.prefix + index + '-');
      kb.querySelectorAll('[data-midi]').forEach(function (k) {
        k.addEventListener('click', function () {
          var mid = Number(k.getAttribute('data-midi'));
          if (window.PianoAudio) window.PianoAudio.tone(PT ? PT.noteFreq(mid - 60) : 440 * Math.pow(2, (mid - 69) / 12));
        });
      });
    });
  }

  function drawGuitarVisualizer(frets, fingers, degrees, rootPC, scaleMap) {
    var gtrs = root.querySelectorAll('[data-fb-fretboard]');
    if (!gtrs.length) return;
    frets = frets || [null, null, null, null, null, null];
    var nutX = 64, fretCount = 12, fretW = 54;
    var totalW = nutX + fretCount * fretW + 20;
    var totalH = 155;
    var strYs = [130, 109, 88, 67, 46, 25]; // Low E (idx 0) to High e (idx 5)
    var strLabels = ['E', 'A', 'D', 'G', 'B', 'e'];
    var strThickness = [3.2, 2.7, 2.2, 1.8, 1.5, 1.2];
    var out = [];

    // Fretboard body
    out.push('<rect class="fb-gtr-bg" x="' + (nutX - 4) + '" y="10" width="' + (fretCount * fretW + 12) + '" height="135" rx="8" fill="#2c1d11"/>');

    // Inlay dots
    [3, 5, 7, 9].forEach(function (f) {
      var dx = nutX + (f - 0.5) * fretW;
      out.push('<circle class="fb-gtr-dot-inlay" cx="' + dx.toFixed(1) + '" cy="77" r="4.5" fill="#f1e0c6" opacity="0.8"/>');
    });
    var d12 = nutX + (12 - 0.5) * fretW;
    out.push('<circle class="fb-gtr-dot-inlay" cx="' + d12.toFixed(1) + '" cy="54" r="4" fill="#f1e0c6" opacity="0.8"/>');
    out.push('<circle class="fb-gtr-dot-inlay" cx="' + d12.toFixed(1) + '" cy="100" r="4" fill="#f1e0c6" opacity="0.8"/>');

    // Fret wires
    for (var f = 1; f <= fretCount; f++) {
      var fx = nutX + f * fretW;
      out.push('<line class="fb-gtr-fretwire" x1="' + fx + '" y1="12" x2="' + fx + '" y2="142" stroke="#c0c6ce" stroke-width="2"/>');
      out.push('<text x="' + (fx - fretW / 2).toFixed(1) + '" y="8" font-size="9" font-family="JetBrains Mono, monospace" fill="#8a7c66" text-anchor="middle">' + f + '</text>');
    }

    // Nut
    out.push('<line class="fb-gtr-nut" x1="' + nutX + '" y1="10" x2="' + nutX + '" y2="144" stroke="#f4ead5" stroke-width="6"/>');

    // Strings
    strYs.forEach(function (sy, sIdx) {
      out.push('<line class="fb-gtr-string" x1="' + nutX + '" y1="' + sy + '" x2="' + (nutX + fretCount * fretW + 4) + '" y2="' + sy + '" stroke="#d4a757" stroke-width="' + strThickness[sIdx] + '"/>');
      out.push('<text class="fb-gtr-str-tag" x="18" y="' + sy + '">' + strLabels[sIdx] + '</text>');
    });

    if (scaleMap) {
      scaleMap.forEach(function (sn) {
        var sy = strYs[sn.string];
        var sx = nutX + (sn.fret - 0.5) * fretW;
        var isR = sn.isRoot;
        var rCls = isR ? ' is-root' : (sn.degree === '3' || sn.degree === '♭3' ? ' is-third' : (sn.degree === '5' ? ' is-fifth' : (sn.degree === '7' || sn.degree === '♭7' ? ' is-seventh' : '')));
        out.push('<circle class="fb-gtr-note-dot' + rCls + '" cx="' + sx.toFixed(1) + '" cy="' + sy + '" r="9.5" data-s="' + sn.string + '" data-f="' + sn.fret + '"/>');
        out.push('<text class="fb-gtr-lbl" x="' + sx.toFixed(1) + '" y="' + sy + '">' + MN.escape(sn.degree) + '</text>');
      });
    } else {
      frets.forEach(function (fVal, sIdx) {
        var sy = strYs[sIdx];
        var openX = 38;
        if (fVal === 0) {
          var deg = degrees && degrees[sIdx];
          out.push('<circle class="fb-gtr-open-marker" cx="' + openX + '" cy="' + sy + '" r="8" data-s="' + sIdx + '" data-f="0"/>');
          out.push('<text class="fb-gtr-lbl" x="' + openX + '" y="' + sy + '" fill="#0284c7" font-size="8.5">' + (deg ? deg.label : strLabels[sIdx]) + '</text>');
        } else if (fVal === 'x' || fVal === null || fVal === undefined) {
          out.push('<line class="fb-gtr-mute-marker" x1="' + (openX - 4.5) + '" y1="' + (sy - 4.5) + '" x2="' + (openX + 4.5) + '" y2="' + (sy + 4.5) + '"/>');
          out.push('<line class="fb-gtr-mute-marker" x1="' + (openX - 4.5) + '" y1="' + (sy + 4.5) + '" x2="' + (openX + 4.5) + '" y2="' + (sy - 4.5) + '"/>');
        } else if (typeof fVal === 'number' && fVal > 0 && fVal <= fretCount) {
          var nx = nutX + (fVal - 0.5) * fretW;
          var deg = degrees && degrees[sIdx];
          var isR = deg && deg.isRoot;
          var roleCls = isR ? ' is-root' : (deg && (deg.label === '3' || deg.label === '♭3') ? ' is-third' : (deg && deg.label === '5' ? ' is-fifth' : (deg && (deg.label === '7' || deg.label === '♭7') ? ' is-seventh' : '')));
          var fNum = fingers && fingers[sIdx];

          out.push('<circle class="fb-gtr-note-dot' + roleCls + '" cx="' + nx.toFixed(1) + '" cy="' + sy + '" r="10" data-s="' + sIdx + '" data-f="' + fVal + '"/>');
          out.push('<text class="fb-gtr-lbl" x="' + nx.toFixed(1) + '" y="' + sy + '">' + (deg ? deg.label : fVal) + '</text>');
          if (fNum && typeof fNum === 'number') {
            out.push('<text class="fb-gtr-finger" x="' + (nx + 7).toFixed(1) + '" y="' + (sy - 7) + '">' + fNum + '</text>');
          }
        }
      });
    }

    // The fretboard owns an explicit high-contrast palette; keep the global theme guard from
    // replacing its dark labels with theme text colors that clash with the marker fills.
    var svgContent = '<svg viewBox="0 0 ' + totalW + ' ' + totalH + '" role="img" aria-label="Guitar fretboard display" data-contrast-guard-skip>' + out.join('') + '</svg>';
    gtrs.forEach(function (gtr) {
      gtr.innerHTML = svgContent;
      gtr.querySelectorAll('[data-s]').forEach(function (dot) {
        dot.addEventListener('click', function () {
          var s = Number(dot.getAttribute('data-s')), f = Number(dot.getAttribute('data-f'));
          if (window.GuitarAudio && GT) window.GuitarAudio.pluck(GT.noteFreq(s, f));
        });
      });
    });
  }

  function getGuitarTriad(rootPC, quality, targetStrings, targetInv) {
    if (!TA) return null;
    var all = [];
    [0, 2, 4, 6, 8, 10].forEach(function (f) {
      var cands = TA.candidates({ root: rootPC, quality: quality }, 'guitar', { rootOnly: false, fret: f });
      (cands || []).forEach(function (c) {
        var sKey = c.notes.map(function (n) { return 6 - n.s; }).sort().join('');
        all.push({ cand: c, sKey: sKey, inv: c.inversion });
      });
    });
    var match = all.find(function (item) {
      return (targetStrings ? item.sKey === targetStrings : true) && item.inv === targetInv;
    });
    if (!match && targetStrings) match = all.find(function (item) { return item.sKey === targetStrings; });
    if (!match) match = all.find(function (item) { return item.inv === targetInv; });
    if (!match) match = all[0];
    return match ? match.cand : null;
  }

  // ---- bar pop-up: every chord in a clicked measure, as piano or guitar shapes
  var barPopBar = null;
  function chordTypeOf(c) {
    return (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };
  }
  function roleOf(iv) {
    return iv === 0 ? 'root' : (iv === 3 || iv === 4) ? 'third' : (iv === 6 || iv === 7 || iv === 8) ? 'fifth' : (iv === 9 || iv === 10 || iv === 11) ? 'seventh' : 'other';
  }
  // Guitar and violin labels come from the chord symbol too: the 𝄫7 of a diminished chord is not its 6th.
  function gripDegrees(rootPC, cType, frets) {
    return GT.computeDegrees(rootPC, cType, frets).map(function (d) {
      var tone = d && toneInfo(cType.suffix, d.iv);
      return tone ? { label: tone.label, role: tone.role, isRoot: d.isRoot, iv: d.iv } : d;
    });
  }
  function violinMap(c) {
    return window.FakeBookViolin.toneMap(Q[c.q].iv, Q[c.q].iv.map(function (iv) { return toneInfo(c.q, iv).label; }));
  }
  // The keys under a chord, cut to the notes it uses (plus a white key either side, and at least eight white keys)
  // so the keyboard is as narrow as it can be and every key can be drawn large enough to read.
  function miniPiano(notes, rootPC, chord) {
    var spelled = function (m) { return chord ? chordPitch(chord, m) : respell(m); };
    var palette = pianoPitchPalette();
    var isBlack = function (m) { return [1, 3, 6, 8, 10].indexOf(mod(m, 12)) >= 0; };
    var lo = Math.min.apply(null, notes), hi = Math.max.apply(null, notes), nWhite = 0, grow = 0;
    while (isBlack(lo)) lo--;
    while (isBlack(hi)) hi++;
    do { lo--; } while (isBlack(lo));
    do { hi++; } while (isBlack(hi));
    for (var c = lo; c <= hi; c++) if (!isBlack(c)) nWhite++;
    while (nWhite < 8) {
      if (grow++ % 2) { do { lo--; } while (isBlack(lo)); } else { do { hi++; } while (isBlack(hi)); }
      nWhite++;
    }
    hi++;                                    // the loop below runs up to, not including, hi
    var wW = 16, x = 0, whites = [], blacks = [];
    for (var m = lo; m < hi; m++) {
      var pc = mod(m, 12), isB = [1, 3, 6, 8, 10].indexOf(pc) >= 0, on = notes.indexOf(m) >= 0;
      var tone = on && chord ? toneInfo(chord.q, m - rootPC) : null;
      var cls = on ? ' on-' + (tone ? tone.role : roleOf(mod(m - rootPC, 12))) : '';
      if (cls === ' on-other') cls = ' on';
      var lbl = on ? '<text x="' + (isB ? x : x + wW / 2) + '" y="' + (isB ? 40 : 60) + '" class="fb-key-lbl" font-size="' + (isB ? 7 : 9) + '" data-contrast-guard-skip>' + MN.escape(noteName(spelled(m))) + '</text>' : '';
      if (!isB) { whites.push('<rect x="' + x + '" y="0" width="' + wW + '" height="70" rx="2" class="fb-wk' + cls + '"' + (on ? palette.style(m, spelled(m)) : '') + '/>' + lbl); x += wW; }
      else blacks.push('<rect x="' + (x - 5) + '" y="0" width="10" height="44" rx="1.5" class="fb-bk' + cls + '"' + (on ? palette.style(m, spelled(m)) : '') + '/>' + lbl);
    }
    return '<svg class="fb-mini-keys" viewBox="0 0 ' + x + ' 72" role="img" aria-label="Piano keys: ' +
      notes.map(function (m) { return noteName(spelled(m)); }).join(' ') + '; striped keys are accidentals">' + palette.defs + whites.join('') + blacks.join('') + '</svg>';
  }
  function diagramPianoNotes(c, ci) {
    if (view.pianoLine) return view.voicings[ci];
    if (pianoShapeIndex(c)) return view.voicings[ci] || rootPosition(c);
    if (opts.engineMode !== 'triads') return view.voicings[ci] || rootPosition(c);
    var pc = mod(NAT[c.root.l] + c.root.a, 12);
    var ivs = violinTones(c, chordTypeOf(c), 'triads').intervals;
    return rotate(ivs.map(function (iv) { return 60 + pc + iv; }), Number(opts.triadInv) || 0);
  }
  // The grip shown for chord ci: what the imported tab plays there when "Match the tab" is on, else the planned grip.
  function gripFor(ci) {
    var c = view && view.concertChords[ci], picked = c && opts.engineMode !== 'triads' ? pickedFrets(c) : null;
    if (picked) return { frets: picked, notes: window.FakeBookGuitarVoice ? window.FakeBookGuitarVoice.pitches(picked) : [], source: 'pick' };
    if (melodyTopOn() || soloTab()) return (view.guitarGrips && view.guitarGrips[ci]) || null;
    return (opts.guitarVoice === 'tab' && view.tabGrips && view.tabGrips[ci]) || (view.guitarGrips && view.guitarGrips[ci]) || null;
  }
  function melodyGripDetail(ci) {
    var g = view.guitarGrips && view.guitarGrips[ci], m = melodyUnder(view.concertChords[ci]);
    if (!g || m == null) return 'Chord melody: no melody note under this chord, so this is a smooth grip.';
    if (g.melodyMissed) return 'No playable grip puts ' + noteName(respell(m, keySig(view.concertKey) < 0)) + ' on top of this chord. Try another chord below.';
    return 'Chord melody: ' + noteName(respell(m, keySig(view.concertKey) < 0)) + ' is the top note' + (g.shift ? ' (an octave ' + (g.shift < 0 ? 'down' : 'up') + ')' : '') + '. ‹ › picks a grip of your own for this chord everywhere.';
  }
  function melodyTopOn() { return !!(opts.guitarMelodyTop && opts.posInst === 'guitar'); }
  // Grips come from the planner (any voice-leading style, or chord melody) rather than one chosen form.
  function guitarAuto() { return melodyTopOn() || (opts.posInst === 'guitar' && soloTab()) || !!(opts.guitarVoice && opts.guitarVoice !== 'manual'); }
  // The melody note a chord's grip should carry on top: the one sounding as the chord starts, else its first one.
  function melodyUnder(c) {
    var end = c.start + c.dur, at = null, first = null;
    (view.concert || []).forEach(function (e) {
      if (!e.p || e.p.midi == null) return;
      if (e.start <= c.start + EPS && e.start + e.dur > c.start + EPS) at = e.p.midi;
      else if (first == null && e.start > c.start && e.start < end - EPS) first = e.p.midi;
    });
    return at != null ? at : first;
  }
  var OPEN_MIDI = [40, 45, 50, 55, 59, 64];
  function bassPCOf(c) { return c && c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null; }
  // Grips on the upper strings float with no fundamental. Put the chord's bass (its root, or the slash
  // bass) on the low E or A string when it sits inside the hand's reach. `always` also adds it under
  // a grip whose bass is already right but starts on the D string or higher (triads).
  function withLowBass(frets, rootPC, bassPC, always) {
    if (opts.lowBass === false) return frets;
    var low = -1, target = bassPC != null ? bassPC : rootPC;
    for (var i = 0; i < 6 && low < 0; i++) if (typeof frets[i] === 'number') low = i;
    if (low < 1) return frets;
    if (mod(OPEN_MIDI[low] + frets[low], 12) === target && !(always && low >= 2)) return frets;
    var fretted = frets.filter(function (f) { return typeof f === 'number' && f > 0; }), best = null;
    [0, 1].forEach(function (s) {
      if (s >= low) return;
      var f0 = mod(target - OPEN_MIDI[s], 12);
      [f0, f0 + 12].forEach(function (f) {
        if (f > 17) return;
        var all = f > 0 ? fretted.concat([f]) : fretted;
        var span = all.length ? Math.max.apply(null, all) - Math.min.apply(null, all) : 0;
        if (span <= 4 && (!best || span < best.span)) best = { s: s, f: f, span: span };
      });
    });
    if (!best) return frets;
    var out = frets.slice();
    out[best.s] = best.f;
    return holdGrip(out) ? out : frets;                      // a bass note is no help if no finger is left for it
  }
  // A triad match plus its bass note, as {s, f, midi} notes low string first.
  function triadNotes(match, rootPC, c) {
    var frets = [null, null, null, null, null, null];
    match.notes.forEach(function (n) { frets[n.s] = n.f; });
    var withBass = withLowBass(frets, rootPC, bassPCOf(c), true), notes = match.notes.slice();
    withBass.forEach(function (f, s) { if (f !== frets[s]) notes.unshift({ s: s, f: f, midi: OPEN_MIDI[s] + f }); });
    return notes;
  }
  function guitarShapeFor(rootPC, cType, ci, ignorePick) {
    var c = view && view.concertChords ? view.concertChords[ci == null ? chordSel : ci] : null;
    if (opts.engineMode === 'triads') {
      var quality = triadQuality(cType.intervals);
      var match = getGuitarTriad(rootPC, quality, opts.triadSet || '123', Number(opts.triadInv) || 0);
      if (!match) return null;
      var frets = [null, null, null, null, null, null];
      match.notes.forEach(function (note) { frets[note.s] = note.f; });
      return { frets: withLowBass(frets, rootPC, bassPCOf(c), true) };
    }

    // A shape picked in "Pick your shapes" beats every automatic choice.
    var picked = c && !ignorePick ? pickedFrets(c) : null;
    if (picked) return { frets: picked, formName: 'your pick', picked: true };
    if (guitarAuto() && view && view.guitarGrips) {
      var grip = gripFor(ci == null ? chordSel : ci);
      if (!grip) return null;
      // A grip lifted from the imported tab is what the tab plays; leave it alone.
      if (grip.source === 'solo') return { frets: grip.frets, formName: 'solo', style: grip.style, hand: grip.hand };
      // CAGED and drop shapes are taught as they are: another bass note would make a different shape.
      if (['caged', 'drop2', 'drop3'].indexOf(opts.guitarVoice) >= 0 && !melodyTopOn()) return { frets: grip.frets, formName: opts.guitarVoice, hand: grip.hand, form: grip.form, rootless: grip.rootless };
      return { frets: grip.source === 'tab' ? grip.frets : withLowBass(grip.frets, rootPC, bassPCOf(c), false), formName: opts.guitarVoice };
    }
    if (!GT) return null;
    var forms = GT.availableForms(rootPC, cType);
    if ((!opts.guitarForm || opts.guitarForm === 'open' || forms.indexOf(opts.guitarForm) < 0) && SO) {
      var key = [rootPC, cType.suffix, bassPCOf(c)].join('|');
      var ordered = shapeOptCache[key] || (shapeOptCache[key] = SO.options(GT, {
        rootPC: rootPC, type: cType, bassPC: bassPCOf(c)
      }));
      if (ordered.length) return { frets: ordered[0].frets, formName: ordered[0].family ? ordered[0].family + ' family' : 'first voicing' };
    }
    var form = forms.indexOf(opts.guitarForm) >= 0 ? opts.guitarForm : forms[0];
    var shape = GT.getChordShape(rootPC, cType, 0, form);
    shape.formName = form;
    // Seven-note chords have no complete grip; take the planner's, which leaves out only a plain 5th or 9th.
    if (!shape.frets.some(Number.isFinite) && window.FakeBookGuitarVoice) {
      var bass = bassPCOf(c), whole = { rootPC: rootPC, type: cType, bassPC: bass === null ? rootPC : bass }, plan = window.FakeBookGuitarVoice.plan;
      var big = plan([whole], 'smooth', GT)[0] || plan([{ rootPC: rootPC, type: cType, bassPC: bass }], 'smooth', GT)[0];
      if (big) shape.frets = big.frets.slice();
    }
    shape.frets = withLowBass(shape.frets, rootPC, bassPCOf(c), false);
    return shape;
  }
  // ---- Pick your shapes (Explore tab, guitar): scroll through every shape of each chord in the tune and
  // keep the one that suits your version. Picks are saved per tune, by chord name, and win over the
  // automatic grips on the sheet, in the bar pop-up, in the big fretboard and when the chord is played.
  var SO = window.FakeBookShapeOptions;
  var shapeOptCache = {};
  function tuneChoices(field) {
    if (!opts[field] || typeof opts[field] !== 'object') opts[field] = {};
    return opts[field][tune.id] || (opts[field][tune.id] = {});
  }
  function pianoShapeIndex(c) {
    var all = opts.pianoShapes && opts.pianoShapes[tune.id];
    return all ? Number(all[savedName(all, c)]) || 0 : 0;
  }
  // The name a student's shape for this chord was saved under. Chord names get tidier over time (Cmmaj7 → Cm(maj7),
  // D/G♭ → D/F♯), so an older name for the same notes still finds it.
  function savedName(saved, c) {
    var name = chordName(c);
    if (Object.prototype.hasOwnProperty.call(saved, name)) return name;
    return Object.keys(saved).find(function (k) { return chordSignature(k) === chordSignature(name); }) || name;
  }
  // The piano's chords, planned around the tune and around any shape the student picked.
  function planVoicings() {
    view.voicings = voiceChords(view.concertChords, opts.voicing, [], { melody: view.concert, key: view.concertKey, fixed: view.concertChords.map(function (c) {
      var index = pianoShapeIndex(c);
      return index > 0 ? voiceChords([c], ['root', 'inv1', 'inv2', 'inv3'][index] || 'root')[0] : null;
    }) });
  }
  // The fingering a student picked for this note in this tune, or null.
  function fingerKey(midi) { return chartId() === 'sax' ? String(midi) : chartId() + ':' + midi; }
  function saxShapeIndex(midi) {
    var all = opts.saxShapes && opts.saxShapes[tune.id], pick = all && all[fingerKey(midi)];
    return pick === undefined || pick === null || !(Number(pick) >= 0) ? null : Number(pick);
  }
  function pickedFrets(c) {
    var all = opts.chordShapes, mine = all && tune && all[tune.id];
    return mine && SO ? SO.fromId(mine[savedName(mine, c)]) : null;
  }
  function setPick(c, id) {
    if (!opts.chordShapes || typeof opts.chordShapes !== 'object') opts.chordShapes = {};
    var mine = opts.chordShapes[tune.id] || (opts.chordShapes[tune.id] = {});
    delete mine[savedName(mine, c)];
    if (id) mine[chordName(c)] = id;
    if (!Object.keys(mine).length) delete opts.chordShapes[tune.id];
  }
  function shapeListFor(c, ci) {
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12), cType = chordTypeOf(c), bassPC = bassPCOf(c);
    var ck = [rootPC, cType.suffix, bassPC].join('|');
    var base = shapeOptCache[ck] || (shapeOptCache[ck] = SO.options(GT, { rootPC: rootPC, type: cType, bassPC: bassPC }));
    var list = base.slice();
    // What the sheet would show with no pick, and what is picked now, always belong in the list.
    var auto = guitarShapeFor(rootPC, cType, ci, true), pick = pickedFrets(c);
    list = SO.withExtras(list, { rootPC: rootPC, type: cType }, [auto, pick]);
    return { list: list, rootPC: rootPC, cType: cType, autoId: auto && auto.frets ? SO.toId(auto.frets) : null, pickId: pick ? SO.toId(pick) : null };
  }
  function uniqueChords() {
    var seen = {}, out = [];
    (view.concertChords || []).forEach(function (c, ci) {
      var key = chordName(c);
      if (seen[key]) { seen[key].count++; return; }
      out.push(seen[key] = { key: key, c: c, ci: ci, count: 1 });
    });
    return out;
  }
  function shapeCardHTML(u) {
    var info = shapeListFor(u.c, u.ci), n = info.list.length;
    var at = info.pickId ? Math.max(0, info.list.findIndex(function (x) { return x.id === info.pickId; })) : 0;
    var cur = info.list[at], chord = { rootPC: info.rootPC, type: info.cType };
    var label = u.key + ', shape ' + (at + 1) + ' of ' + n + ': frets low to high ' + SO.describe(cur.frets);
    var tag = [cur.tag, cur.where].filter(Boolean).join(' · ');
    var picked = !!info.pickId;
    return '<div class="fb-sp-card' + (picked ? ' is-picked' : '') + (u.ci === chordSel ? ' is-sel' : '') + '" data-sp-card="' + MN.escape(u.key) + '" data-sp-ci="' + u.ci + '" data-night-keep>' +
      '<button type="button" class="fb-sp-name" data-sp-select title="Show ' + MN.escape(u.key) + ' above and on the sheet">' + MN.escape(u.key) + '<small>' + u.count + '×</small></button>' +
      '<button type="button" class="fb-sp-dia" data-sp-hear aria-label="Hear ' + MN.escape(label) + '">' + SO.diagram(GT, cur.frets, chord, label) + '</button>' +
      '<div class="fb-sp-nav"><button type="button" data-sp-step="-1" aria-label="Previous shape for ' + MN.escape(u.key) + '"' + (n < 2 ? ' disabled' : '') + '>‹</button>' +
      '<span class="fb-sp-count" aria-live="polite">' + (at + 1) + ' of ' + n + '</span>' +
      '<button type="button" data-sp-step="1" aria-label="Next shape for ' + MN.escape(u.key) + '"' + (n < 2 ? ' disabled' : '') + '>›</button></div>' +
      '<div class="fb-sp-tag">' + MN.escape(tag || ' ') + '</div>' +
      '<div class="fb-sp-state">' + (picked ? '<span class="fb-sp-pill">✓ your pick</span><button type="button" class="fb-sp-reset" data-sp-reset aria-label="Go back to the suggested shape for ' + MN.escape(u.key) + '">reset</button>' : '<span class="fb-sp-auto">' + (info.autoId === cur.id ? 'suggested' : 'automatic grip plays until picked') + '</span>') + '</div></div>';
  }
  var pickerSig = '';
  function syncShapePicker(force) {
    var box = el('[data-fb-shape-picker]');
    if (!box) return;
    var show = !!(SO && GT && view && view.concertChords.length && opts.engineInst === 'guitar' && (opts.engineMode || 'voicings') === 'voicings');
    box.hidden = !show;
    if (!show || !box.open) return;
    var grid = el('[data-fb-shape-grid]');
    var chords = uniqueChords();
    var picks = (opts.chordShapes && tune && opts.chordShapes[tune.id]) || {};
    var sig = [tune.id, opts.key, opts.instr, opts.guitarVoice, opts.guitarForm, opts.lowBass, chords.map(function (u) { return u.key + '*' + u.count; }).join(','), JSON.stringify(picks)].join('|');
    if (force || sig !== pickerSig) {
      pickerSig = sig;
      grid.innerHTML = chords.map(shapeCardHTML).join('');
      var reset = el('[data-fb-shapes-reset]');
      if (reset) reset.hidden = !Object.keys(picks).length;
      var count = el('[data-fb-shape-count]');
      if (count) count.textContent = chords.length + ' chord' + (chords.length === 1 ? '' : 's') + ' · ' + Object.keys(picks).length + ' picked';
    }
    var selKey = view.concertChords[chordSel] ? chordName(view.concertChords[chordSel]) : '';
    grid.querySelectorAll('[data-sp-card]').forEach(function (card) { card.classList.toggle('is-sel', card.getAttribute('data-sp-card') === selKey); });
  }
  function strumShape(frets) {
    if (!window.GuitarAudio || !GT) return;
    var freqs = frets.map(function (f, st) { return typeof f === 'number' ? GT.noteFreq(st, f) : null; }).filter(Boolean);
    if (freqs.length) window.GuitarAudio.strum(freqs);
  }
  // After a pick, bring every view of the chord in line with it.
  function shapesChanged(keepFocus) {
    save();
    showChord(false);
    renderSheet();
    renderBarPop();
    if (keepFocus) {
      var again = el('[data-sp-card="' + keepFocus.key.replace(/["\\]/g, '\\$&') + '"] ' + keepFocus.sel);
      if (again) again.focus({ preventScroll: true });
    }
  }
  function onShapePickerClick(t) {
    var card = t.closest('[data-sp-card]');
    if (!card) return false;
    var key = card.getAttribute('data-sp-card'), u = uniqueChords().filter(function (x) { return x.key === key; })[0];
    if (!u) return true;
    var stepBtn = t.closest('[data-sp-step]');
    if (stepBtn) {
      var dir = Number(stepBtn.getAttribute('data-sp-step')), info = shapeListFor(u.c, u.ci), n = info.list.length;
      var at = info.pickId ? Math.max(0, info.list.findIndex(function (x) { return x.id === info.pickId; })) : 0;
      var next = info.list[(at + dir + n) % n];
      setPick(u.c, next.id);
      chordSel = u.ci;
      strumShape(next.frets);
      shapesChanged({ key: key, sel: '[data-sp-step="' + dir + '"]' });
    } else if (t.closest('[data-sp-reset]')) {
      setPick(u.c, null);
      chordSel = u.ci;
      shapesChanged({ key: key, sel: '[data-sp-hear]' });
    } else if (t.closest('[data-sp-hear]')) {
      chordSel = u.ci;
      var shown = guitarShapeFor(mod(NAT[u.c.root.l] + u.c.root.a, 12), chordTypeOf(u.c), u.ci);
      if (shown) strumShape(shown.frets);
      showChord(false);
    } else if (t.closest('[data-sp-select]')) {
      chordSel = u.ci;
      showChord(true);
    }
    return true;
  }
  function resetShapePicks() {
    if (opts.chordShapes && tune) delete opts.chordShapes[tune.id];
    shapesChanged();
  }
  function guitarFormLabel(rootPC, c, ci) {
    var shape = guitarShapeFor(rootPC, chordTypeOf(c), ci);
    if (shape && shape.picked) return ' · your pick';
    if (shape && shape.formName === 'solo') return ' · ' + (GREATS.includes(shape.style) ? PLAN_NAMES[shape.style] : 'solo guitar');
    if (shape && shape.form) return ' · ' + shape.form + ' shape';
    if (shape && shape.rootless) return ' · ' + el('[data-fb-guitar-voice] option:checked').textContent + ', no root';
    return shape && shape.formName ? ' · ' + (opts.guitarVoice && opts.guitarVoice !== 'manual' ? el('[data-fb-guitar-voice] option:checked').textContent :
      (String(shape.formName).includes('family') || shape.formName === 'first voicing') ? shape.formName : String(shape.formName).toUpperCase() + ' form') : ' · no supported compact grip';
  }
  function miniGuitar(rootPC, cType, ci, given) {
    var shape = given || guitarShapeFor(rootPC, cType, ci);
    if (!shape) return '<span>No supported compact guitar grip.</span>';
    var frets = shape.frets, degs = gripDegrees(rootPC, cType, frets);
    var hand = shape.hand || holdGrip(frets), fingers = opts.gripFingers !== false && hand ? hand.fingers : null, form = shape.form;
    var played = frets.filter(function (f) { return typeof f === 'number' && f > 0; });
    var maxF = played.length ? Math.max.apply(null, played) : 0, minF = played.length ? Math.min.apply(null, played) : 1;
    var base = maxF <= 5 ? 1 : minF, rows = 5, sp = 18, top = 22, left = 18, w = left + sp * 5 + (base > 1 || form ? 38 : 14), h = top + rows * 18 + 20;
    var out = [];
    // Under each string: the finger that presses it (1 index to 4 little), or the string's name.
    ['E', 'A', 'D', 'G', 'B', 'e'].forEach(function (n, st) {
      var finger = fingers && fingers[st];
      if (!fingers || finger) out.push('<text x="' + (left + st * sp) + '" y="' + (h - 5) + '" class="' + (finger ? 'fb-mini-finger' : 'fb-mini-str') + '">' + (finger || n) + '</text>');
    });
    for (var r = 0; r <= rows; r++) out.push('<line x1="' + left + '" x2="' + (left + sp * 5) + '" y1="' + (top + r * 18) + '" y2="' + (top + r * 18) + '" stroke="#8a7c66" stroke-width="' + (r === 0 && base === 1 ? 4 : 1) + '"/>');
    for (var st = 0; st < 6; st++) out.push('<line x1="' + (left + st * sp) + '" x2="' + (left + st * sp) + '" y1="' + top + '" y2="' + (top + rows * 18) + '" stroke="#3d352b" stroke-width="1"/>');
    if (base > 1) out.push('<text x="' + (left + sp * 5 + 11) + '" y="' + (top + 13) + '" class="fb-mini-fr">' + base + 'fr</text>');
    if (form) out.push('<text x="' + (left + sp * 5 + 24) + '" y="' + (top + 50) + '" class="fb-mini-form">' + form + '</text><text x="' + (left + sp * 5 + 24) + '" y="' + (top + 61) + '" class="fb-mini-formword">shape</text>');
    if (hand) hand.barres.forEach(function (bar) {
      var by = top + (bar.fret - base + 0.5) * 18;
      out.push('<line class="fb-mini-barre" x1="' + (left + bar.from * sp) + '" x2="' + (left + bar.to * sp) + '" y1="' + by + '" y2="' + by + '"/>');
    });
    frets.forEach(function (f, i) {
      var sx = left + i * sp;
      if (f === 'x' || f === null || f === undefined) out.push('<text x="' + sx + '" y="' + (top - 7) + '" class="fb-mini-mute">×</text>');
      else if (f === 0) out.push('<circle cx="' + sx + '" cy="' + (top - 10) + '" r="4" fill="none" stroke="#0f5d63" stroke-width="1.5"/>');
      else {
        var cy = top + (f - base + 0.5) * 18, d = degs[i];
        var cls = d ? d.role || roleOf(d.iv) : 'other';
        out.push('<circle cx="' + sx + '" cy="' + cy + '" r="8" class="fb-gtr-note-dot' + (cls === 'other' ? '' : ' is-' + cls) + '"/>');
        if (d) out.push('<text x="' + sx + '" y="' + cy + '" class="fb-gtr-lbl" font-size="8.5">' + MN.escape(d.label) + '</text>');
      }
    });
    return '<svg class="fb-mini-gtr" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Guitar shape, low to high: ' +
      frets.map(function (f) { return f === 'x' || f == null ? 'x' : f; }).join(' ') + (form ? ', ' + form + ' shape' : '') + (fingers && fingers.some(Boolean) ? ', fingers ' + fingers.map(function (k) { return k === null ? 'x' : k || 'open'; }).join(' ') : '') + '">' + out.join('') + '</svg>';
  }
  function barChords(b) {
    var idx = [];
    view.concertChords.forEach(function (c, i) { if (c.bar === b) idx.push(i); });
    if (idx.length) return { idx: idx, held: false };
    var prev = -1;
    view.concertChords.forEach(function (c, i) { if (c.bar < b) prev = i; });
    return { idx: prev >= 0 ? [prev] : [], held: prev >= 0 };
  }
  // One row of diagrams under each bar, all at one scale, each starting at the x of its chord symbol (so
  // it sits on its beat). diagram-layout.mjs does the arithmetic before the bars are spaced.
  // The Diagram size slider (75–200 %) scales them, and the finger-position boards, from Medium.
  // Older saves hold 'small' / 'medium' / 'large'.
  var OLD_SIZES = { small: 80, medium: 100, large: 125 };
  function diagramScale() {
    var v = OLD_SIZES[opts.shapeSize] || Number(opts.shapeSize) || 100;
    return Math.max(75, Math.min(200, v)) / 100;
  }
  var chordSymbolX = {};
  var bassPlacedAll = {}, lastS = 10;       // the bass staff's placed notes and the staff size, for the sax fingering row
  function boxOf(svg) {
    var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg || '');
    return m ? { w: Number(m[1]), h: Number(m[2]) } : { w: 120, h: 40 };
  }
  // What each bar's row will hold (b.shapeCells) and the one scale that suits the tune, before spacing.
  function planShapes(bars, U, line) {
    if (!shapesRowOn()) return null;
    var size = diagramScale(), sax = !!(opts.saxFingers && window.FakeBookSax), cap = captionMetrics(U, size, sax);
    var boxes = [];
    bars.forEach(function (b) {
      if (sax) {
        var low = chartId() === 'bass' && b.bassBar && opts.showBass !== false, plan = low ? view.bassFingers : view.fingers;
        var notes = (low ? b.bassBar : b).pieces.filter(function (pc) { return (pc.p || pc.ps) && !pc.tieFrom; });
        b.shapeCells = notes.map(function (pc) {
          var p = pc.p || pc.ps[0], f = fingeringOf(p.midi, noteName(p), plan && plan[pc.idx]), box = boxOf(f.svg);
          box.label = cap.font * (f.shift ? 3.9 : 1.6);
          return box;
        });
      } else b.shapeCells = barChords(b.i).idx.map(function (ci) {
        var box = boxOf(chordDiagram(ci)), text = shapeCaption(b, ci);
        box.label = cap.font * Math.max((text.heading.length + String(ci + 1).length + 1.6) * 0.66, text.timing.length * 0.56);
        return box;
      });
      boxes = boxes.concat(b.shapeCells);
    });
    if (!boxes.length) return { scale: 1, head: cap.head, font: cap.font, maxTiers: 1 };
    var mid = function (key) { var v = boxes.map(function (x) { return x[key]; }).sort(function (a, c) { return a - c; }); return v[Math.floor(v.length / 2)]; };
    // Small pictures (valves, slide, strings) keep the size they'd have beside a full key chart.
    var base = U * Math.min(12 / (sax ? Math.max(mid('h'), 74) : mid('h')), 12.5 / mid('w'));
    return { scale: diagramScaleFor(sax ? [] : bars.map(function (b) { return b.shapeCells; }), line, base, size),
      base: base, head: cap.head, font: cap.font, maxTiers: sax ? 1 : 3 };
  }
  var sheetSizeFrame = 0, sheetSizeWanted = 1;
  function syncSheetSize() {
    if (sheetSizeFrame) return;                // the slider is ahead of the sheet while it is being dragged
    var z = Math.round((opts.zoom || 1) * 100), got = opts.sheetView === 'lead' ? Math.round(shownZoom * 100) : z;
    setSlider(el('[data-fb-sheet-size]'), z);
    el('[data-fb-sheet-size-out]').textContent = got < z - 2 ? got + '% max' : z + '%';
  }
  // The site paints a slider's filled part from its input events, which setting a value doesn't send.
  function setSlider(input, value) {
    input.value = value;
    input.style.setProperty('--cos-range-progress', (100 * (value - input.min) / (input.max - input.min)).toFixed(1) + '%');
  }
  var shownDiagramSize = 1;
  function diagramSizeLabel() {
    var want = Math.round(diagramScale() * 100), got = Math.round(shownDiagramSize * 100);
    return got < want - 2 && shapesRowOn() ? got + '% max' : want + '%';
  }
  function sizeMeasureDiagrams(plan) {
    shownDiagramSize = plan && plan.base ? plan.scale / plan.base : diagramScale();
    var out = el('[data-fb-shape-size-out]');
    if (out) out.textContent = diagramSizeLabel();
    if (!plan) return;
    sheetEl.querySelectorAll('.fb-measure-row').forEach(function (row) {
      var sax = row.classList.contains('is-sax'), W = Number(row.closest('.fb-measure-help').getAttribute('width'));
      var shapes = Array.from(row.querySelectorAll('.fb-measure-shape'));
      shapes.forEach(function (sh) { sh.style.width = '0'; });      // so scrollWidth is the caption's own width
      var cells = shapes.map(function (sh) {
        var svg = sh.querySelector('svg'), box = boxOf(svg && svg.outerHTML);
        // The caption's real width, now that it can be measured.
        box.label = Math.max.apply(null, Array.from(sh.querySelectorAll(':scope > strong, :scope > .fb-shape-timing'), function (t) { return t.scrollWidth + 1; }));
        return box;
      });
      var fit = fitRow(cells, W, plan.scale, plan.head, plan.maxTiers);
      // A caption wider than planned gets an ellipsis rather than pushing the row past the room it was given.
      if (fit.height > (parseFloat(row.style.height) || 0) + 1) fit = fitRow(cells.map(function (c) { return { w: c.w, h: c.h }; }), W, plan.scale, plan.head, plan.maxTiers);
      var xs = shapes.map(function (sh, i) { return (Number(sh.getAttribute('data-x')) || 0) - (sax ? fit.widths[i] / 2 : 0); });
      var left = placeRow(xs, fit.widths, fit.tiers, W);
      shapes.forEach(function (sh, i) {
        sh.style.left = left[i].toFixed(2) + 'px';
        sh.style.width = fit.widths[i].toFixed(2) + 'px';
        sh.style.top = ((i % fit.tiers) * fit.lineH).toFixed(2) + 'px';
        sh.style.height = (fit.lineH - (fit.tiers > 1 ? GAP : 0)).toFixed(2) + 'px';
        var svg = sh.querySelector('svg');
        if (!svg) return;
        svg.style.setProperty('width', (cells[i].w * fit.scale).toFixed(3) + 'px', 'important');
        svg.style.setProperty('height', (cells[i].h * fit.scale).toFixed(3) + 'px', 'important');
        svg.setAttribute('preserveAspectRatio', 'xMinYMin meet');
      });
    });
  }

  // Sax fingering row: one fingering under each melody note that starts in the bar (not the tied
  // continuations), centred on its notehead. Fingered from the note as written on the page.
  // The notes to finger in a bar: the melody's, plus the bass part when it's written on the horn's staff
  // (kept out of the way of a melody note that falls in the same place).
  function saxCellsFor(b, melodyInfos) {
    // A bass player fingers the bass line, not the tune.
    if (opts.saxFingers && chartId() === 'bass' && b.bassBar && opts.showBass !== false) {
      var own = [];
      b.bassBar.pieces.forEach(function (pc) { (bassPlacedAll[pc.idx] || []).forEach(function (info) { if (info.pc === pc) own.push({ pc: pc, x: info.x, bass: true }); }); });
      return own;
    }
    if (!(opts.saxFingers && b.bassBar && view.bassHorn && opts.bassFor === 'horn' && opts.showBass !== false)) return melodyInfos;
    var extra = [];
    b.bassBar.pieces.forEach(function (pc) {
      (bassPlacedAll[pc.idx] || []).forEach(function (info) {
        if (info.pc !== pc) return;
        var clash = melodyInfos.some(function (m) { return m.pc.p && Math.abs(m.x - info.x) < 2.2 * lastS; });
        if (!clash) extra.push({ pc: pc, x: info.x, bass: true });
      });
    });
    return melodyInfos.concat(extra).sort(function (a, c) { return a.x - c.x; });
  }
  function saxRow(b, S, notes, plan, shapesH) {
    var cells = notes.filter(function (n) { return (n.pc.p || n.pc.ps) && !n.pc.tieFrom; }).map(function (n) {
      var p = n.pc.p || n.pc.ps[0], midi = p.midi, name = noteName(p), plan = n.bass ? view.bassFingers : view.fingers;
      var f = fingeringOf(midi, name, plan && plan[n.pc.idx]);
      var label = name + (f.shift > 0 ? ' 8va' : f.shift < 0 ? ' 8vb' : '');
      return '<div class="fb-measure-shape ' + (n.bass ? 'fb-sx fb-sxb' : 'fb-sx') + '" data-idx="' + n.pc.idx + '" data-fb-sax-midi="' + midi + '" data-x="' + (n.x - (b.x + S / 2)).toFixed(1) + '" role="button" tabindex="0" aria-describedby="fb-shape-hint" aria-keyshortcuts="ArrowLeft ArrowRight" aria-label="' + MN.escape(label + ', ' + f.label + '. Open alternatives.') + '"><strong title="' + MN.escape(label) + '">' + MN.escape(label) + '</strong>' + f.svg + '</div>';
    });
    if (!cells.length) return '<p>' + (tune.chordsOnly ? 'This tune has chords only, no melody to finger.' : 'No new melody notes in this measure.') + '</p>';
    return '<div class="fb-measure-row is-sax" style="height:' + shapesH.toFixed(1) + 'px;--shape-font:' + plan.font.toFixed(2) + 'px;--shape-head:' + plan.head.toFixed(2) + 'px">' + cells.join('') + '</div>';
  }
  function syncSaxKey() {
    var saxKey = el('[data-fb-sax-key]');
    saxKey.hidden = !opts.saxFingers;
    if (chartId() !== 'sax') { var card = CHARTS[chartId()]; saxKey.textContent = card.emoji + ' ' + card.title + ', for the note as written. ' + card.key; return; }
    saxKey.textContent = '🎷 One fingering per melody note, for the note as written (every saxophone fingers a written note the same way). Filled = pressed. Top half, left hand: octave key (thumb) at the left, then 1 · bis · 2 · 3, palm keys at the right and the pinky table below. Bottom half, right hand: side keys at the left, then 1 · 2 · 3 and the pinky keys below. 8va / 8vb: the note is out of the sax’s range, so it’s fingered an octave higher / lower. Hover or focus a fingering, then use the arrows for alternatives.' +
      (opts.instr === 'eb' || opts.instr === 'bb' ? '' : ' The sheet isn’t written for a saxophone yet: under Instrument part, choose E♭ instruments (alto, bari) or B♭ instruments (tenor, soprano) so the notes and fingerings match your horn.');
  }
  function shapesRowOn() { return !!(opts.measureShapes || (opts.saxFingers && window.FakeBookSax)); }

  function diagramKey(ci,instrument=opts.posInst) {
    const c = view.concertChords[ci];
    const place = [tune.id,instrument,ci,c.start], key = JSON.stringify([...place,chordName(c),c.q]);
    if (opts.diagramEdits[key]) return key;
    // An edit saved under an older name for the same chord (see savedName) is still this chord's.
    const start = JSON.stringify(place).slice(0,-1)+',';
    return Object.keys(opts.diagramEdits).find(k=>k.startsWith(start) && chordSignature(JSON.parse(k)[4])===chordSignature(chordName(c))) || key;
  }
  function editDiagram(ci) {
    const c = view.concertChords[ci], guitar = opts.posInst==='guitar', rootPC = pitchClass(c.root);
    const key = diagramKey(ci), saved = opts.diagramEdits[key];
    const initial = saved || (guitar ? guitarShapeFor(rootPC,chordTypeOf(c),ci).frets : diagramPianoNotes(c,ci));
    const values = initial.map(v=>Number.isInteger(v)?v:null);
    const dialog = document.createElement('dialog');
    dialog.className='fb-voices';
    dialog.setAttribute('aria-labelledby','fb-voice-title');
    dialog.innerHTML = '<h2 id="fb-voice-title"></h2><p>Only this diagram changes. The chart and accompaniment stay as written.</p><output aria-live="polite"></output><div class="fb-voice-list"></div><footer><button data-listen>Listen</button><button data-add>Add voice</button><button data-clear>Reset diagram</button><button data-cancel>Cancel</button><button data-apply>Apply</button></footer>';
    dialog.querySelector('h2').textContent = chordName(c)+' · Bar '+c.bar+' · '+keyLabel(view.concertKey);
    const list=dialog.querySelector('.fb-voice-list'), apply=dialog.querySelector('[data-apply]');
    const add=dialog.querySelector('[data-add]');
    const listen=dialog.querySelector('[data-listen]');
    listen.onclick=()=>{
      if(guitar && window.GuitarAudio && GT) return strumShape(values);
      const notes=sounding(values,guitar);
      if(window.PianoAudio) window.PianoAudio.block(notes.map(m=>440*2**((m-69)/12)));
      else if(ensureAudio()) notes.forEach(m=>voicePiano(bus.piano,ctx.currentTime+.02,1.4,m,.3));
    };
    function preview() {
      const notes=sounding(values,guitar), fretted=values.filter(v=>v>0);
      const error=!notes.length?'Keep at least one voice.':guitar && Math.max(...fretted)-Math.min(...fretted)>4?'Keep fretted notes within five frets.':'';
      listen.disabled=apply.disabled=!!error;
      const match=!error && identify(notes,c,view.concertKey);
      dialog.querySelector('output').textContent=error || match.name+'  ·  '+match.roman+'  —  '+notes.map(n=>noteName(chordPitch(match.chord || c,n,keySig(view.concertKey)<0))).join(' ');
    }
    function row(v,i) {
      const label=document.createElement('label'), select=document.createElement('select');
      label.textContent=guitar?['Low E','A','D','G','B','High E'][i]:'Voice '+(i+1);
      select.add(new Option('Omit',''));
      for(let n=guitar?0:21;n<=(guitar?24:108);n++) {
        const midi=guitar?strings[i]+n:n;
        const p=chordPitch(c,midi,keySig(view.concertKey)<0), name=noteName(p)+p.o;
        select.add(new Option((guitar?'Fret '+n+' · ':'')+name+' · '+(toneInfo(c.q,midi-rootPC)?.label || interval(midi-rootPC)),String(n)));
      }
      select.value=v===null?'':String(v);
      select.onchange=()=>{ values[i]=select.value===''?null:Number(select.value); preview(); };
      label.append(select); list.append(label);
      return select;
    }
    values.forEach(row);
    add.hidden=guitar;
    add.onclick=()=>{ values.push(null); row(null,values.length-1).focus(); };
    function finish(reset) {
      if(reset) delete opts.diagramEdits[key]; else opts.diagramEdits[key]=values;
      dialog.close(); save(); renderSheet();
      sheetEl.querySelector('[data-fb-shape-ci="'+ci+'"]')?.focus({preventScroll:true});
    }
    dialog.querySelector('[data-clear]').onclick=()=>finish(true);
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    apply.onclick=()=>finish(false);
    dialog.onclose=()=>dialog.remove();
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    document.body.append(dialog); preview(); dialog.showModal();
  }

  // The drawing for chord ci on the current instrument, as an SVG string.
  function chordDiagram(ci) {
    const c = view.concertChords[ci], edit = opts.diagramEdits[diagramKey(ci)];
    const pitches = edit && sounding(edit,opts.posInst==='guitar');
    const actual = (edit && identify(pitches,c,view.concertKey)?.chord) || c, pc = pitchClass(actual.root);
    if (edit) return opts.posInst==='piano' ? miniPiano(pitches,pc,actual) : miniGuitar(pc,chordTypeOf(actual),ci,{frets:edit});
    if (opts.posInst === 'piano') return miniPiano(diagramPianoNotes(c, ci), pc, c);
    if (opts.posInst === 'violin') return window.FakeBookViolin ? window.FakeBookViolin.mini(pc, violinMap(c)) : null;
    return miniGuitar(pc, chordTypeOf(c), ci);
  }
  // The two lines over a diagram: the chord's name, then when it starts and its lowest note.
  function shapeCaption(b, ci) {
    const c = view.concertChords[ci], held = c.bar !== b.i, edit = opts.diagramEdits[diagramKey(ci)];
    const pitches = edit && sounding(edit,opts.posInst==='guitar'), detected = edit && identify(pitches,c,view.concertKey);
    let timing = held ? 'Held from bar ' + c.bar : 'Beat ' + Number((1 + c.start - b.start).toFixed(3));
    const notes = edit ? pitches : opts.posInst === 'piano' ? diagramPianoNotes(c, ci) : [];
    if (opts.posInst === 'piano' && notes.length) timing += ' · low ' + noteName(chordPitch(c, notes[0]));
    if (opts.engineMode === 'triads' && Q[c.q].iv.length > 3) timing += ' · triad only';
    return { timing, name: detected?.name || chordName(c),
      heading: (detected?.name || chordName(c)) + (opts.instr !== 'concert' && opts.instr !== 'bass' ? ' (concert)' : '') };
  }

  function drawMeasureHelp(b, y, h, S, positions, notes, plan, shapesH, noteFont) {
    var info = barChords(b.i);
    var html = [], chordPCs = [], preferred;
    info.idx.forEach(function (ci) {
      var c = view.concertChords[ci], pc = mod(NAT[c.root.l] + c.root.a, 12);
      if (preferred === undefined) preferred = pc;
      chordPCs = chordPCs.concat(Q[c.q].iv.map(function (iv) { return mod(pc + iv, 12); }));
      if (c.bass) chordPCs.push(mod(NAT[c.bass.l] + c.bass.a, 12));
      if (!opts.measureShapes || opts.saxFingers) return;
      const edit = opts.diagramEdits[diagramKey(ci)], diagram = chordDiagram(ci), caption = shapeCaption(b, ci);
      var sx = !info.held && chordSymbolX[ci] !== undefined ? chordSymbolX[ci] - (b.x + S / 2) : 0;
      var shapeLabel = caption.name + ', ' + opts.posInst + ' chord shape';
      if (edit) shapeLabel += ', edited diagram';
      else if (opts.posInst === 'piano') shapeLabel += ', ' + ['suggested voicing', 'root position', '1st inversion', '2nd inversion', '3rd inversion'][pianoShapeIndex(c)];
      if (opts.posInst === 'guitar') {
        var shownGrip = edit ? {frets:edit} : guitarShapeFor(pc, chordTypeOf(c), ci);
        if (shownGrip) shapeLabel += ', frets low to high ' + SO.describe(shownGrip.frets);
      }
      var timing = caption.timing, heading = caption.heading;
      html.push('<div class="fb-measure-shape fb-chord-shape" data-fb-shape-ci="' + ci + '" data-x="' + sx.toFixed(1) + '" role="button" tabindex="0" aria-describedby="fb-shape-hint" aria-keyshortcuts="ArrowLeft ArrowRight" aria-label="' + MN.escape('Change ' + (ci + 1) + ', bar ' + b.i + ', ' + timing + ', ' + shapeLabel + '. Open alternatives.') + '"><strong title="' + MN.escape('Change ' + (ci + 1) + ' · ' + heading + ' · ' + timing) + '"><span class="fb-change-number">' + (ci + 1) + '</span> ' + MN.escape(heading) + '</strong><span class="fb-shape-timing">' + MN.escape(timing) + '</span>' + (diagram || '<p>No supported shape for this chord.</p>') + '</div>');
    });
    if (opts.saxFingers && window.FakeBookSax) html = [saxRow(b, S, notes || [], plan, shapesH)];
    else if (opts.measureShapes && info.idx.length) html = ['<div class="fb-measure-row" style="height:' + shapesH.toFixed(1) + 'px;--shape-font:' + plan.font.toFixed(2) + 'px;--shape-head:' + plan.head.toFixed(2) + 'px">' + html.join('') + '</div>'];

    if (positions && opts.showAnalysis) {
      var midis = view.concert.filter(function (e) { return e.p && e.start >= b.start - EPS && e.start < b.start + b.len - EPS; }).map(function (e) { return e.p.midi; });
      var fits = window.FakeBookPosition.analyze(midis, chordPCs, preferred);
      var names = ['C','C♯/D♭','D','D♯/E♭','E','F','F♯/G♭','G','G♯/A♭','A','A♯/B♭','B'];
      html.push('<p class="fb-measure-analysis">' + (!midis.length ? 'No melody pitches to analyze.' : !fits.length ? 'Chromatic passage: no single tested scale fits all melody and chord tones.' : 'Possible: ' + fits.slice(0,2).map(function (f) { return names[f.tonic] + ' ' + f.mode; }).join(' / ') + (fits.length > 2 ? ' · +' + (fits.length - 2) + ' alternatives' : '') + '. Degrees (' + names[fits[0].tonic] + '): ' + fits[0].degrees.join('–')) + '</p>');
    }
    return '<foreignObject class="fb-measure-help" x="' + (b.x + S/2) + '" y="' + y + '" width="' + (b.w - S) + '" height="' + h + '"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:' + noteFont + 'px">' + html.join('') + '</div></foreignObject>';
  }

  /* ================================================================ fingering picks (tab)
     Choose fingerings: each tab column is a button. Picking a fingering pins it (FakeBookTab), and the
     notes around it re-route to fit; the ones that moved are outlined and counted. */
  var pinUndo = [], fingerAt = null, fingerList = [], pickFocusAt = null, pickRefocus = null;
  function tabPickOn() {
    return !!(opts.tabPick && view && view.tab && view.tabOnsets && (view.tabLines || 6) === 6 && window.FakeBookFingering &&
      tabOn() && opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement');
  }
  function tabNames() {
    var tun = view.tabTuning || window.FakeBookTab.STANDARD;
    if (tun.join() === window.FakeBookTab.STANDARD.join()) return window.FakeBookFingering.STD_NAMES;
    return tun.map(function (m, i) { var n = noteName(respell(m)); return i === 0 ? 'high ' + n : i === tun.length - 1 ? 'low ' + n : n; });
  }
  function beatLabel(start) { var b = barAtTime(start); return (b.bar < 1 ? 'Pickup' : 'Bar ' + b.bar) + ', ' + window.FakeBookFingering.beatName(start - b.from); }
  function tabColumnLabel(e, pinned, k) {
    return beatLabel(e.start) + ': ' + window.FakeBookFingering.describe(e.f, tabNames()) + (k ? ', ' + octaveWords(k) + ' than written' : '') + (pinned ? '. Your pick' : '') + '. Choose fingering';
  }
  function tabEventAt(at) { return ((view && view.tab) || []).filter(function (e) { return e.f.length && e.start.toFixed(3) === at; })[0] || null; }
  function tabOnsetAt(at) { return ((view && view.tabOnsets) || []).filter(function (o) { return o.start.toFixed(3) === at; })[0] || null; }
  function tabPinAt(at) { return tabPins().filter(function (p) { return Number(p.start).toFixed(3) === at; })[0] || null; }
  function tabChoicesAt(at) {
    var o = tabOnsetAt(at), e = tabEventAt(at);
    return o ? window.FakeBookTab.choices(o, { tuning: view.tabTuning, maxFret: 22, include: e && e.f }) : [];
  }
  function pickCol(at) { return sheetEl.querySelector('.fb-tn-pick[data-tab-at="' + at + '"]'); }
  function tabStatus(msg) { var n = el('[data-fb-tab-pick-status]'); if (n) n.textContent = msg; }

  function tabIndexAt(at) { var os = (view && view.tabOnsets) || []; for (var i = 0; i < os.length; i++) if (os[i].start.toFixed(3) === at) return i; return -1; }
  // Pin a beat to a fingering (f = null un-pins it). scope = how far its hand position (and octave) carries;
  // oct = octaves above the Tab octave for that scope (by default whatever the beat already has).
  function setTabPin(at, f, scope, oct) {
    var FT = window.FakeBookTab, FF = window.FakeBookFingering, before = {};
    view.tab.forEach(function (e) { before[e.start.toFixed(3)] = FT.key(e.f); });
    pinUndo.push({ tune: opts.tune, pins: tabPins().slice(), at: at });
    if (pinUndo.length > 30) pinUndo.shift();
    var old = tabPinAt(at), t = tabIndexAt(at);
    if (oct === undefined) oct = old ? old.oct || 0 : (view.tabWant && t >= 0 ? view.tabWant[t] : 0);
    var list = tabPins().filter(function (p) { return Number(p.start).toFixed(3) !== at; });
    if (f) {
      var pin = { start: Number(at), f: f.map(function (x) { return [x[0], x[1]]; }), ms: FT.pitches(f, view.tabTuning), scope: scope || (old ? old.scope : opts.tabPinScope || 'bar') };
      if (oct) pin.oct = oct;
      list.push(pin);
    }
    list.sort(function (a, b) { return a.start - b.start; });
    setTabPins(list);
    refresh();
    var moved = 0;
    view.tab.forEach(function (e) {
      var k = e.start.toFixed(3);
      if (k === at || before[k] === undefined || before[k] === FT.key(e.f)) return;
      moved++;
      var col = sheetEl.querySelector('.fb-tn[data-tab-at="' + k + '"]');
      if (col) col.classList.add('is-reflow');
    });
    var e = tabEventAt(at), t2 = tabIndexAt(at), k = view.tabShift && t2 >= 0 ? view.tabShift[t2] : 0;
    tabStatus(beatLabel(Number(at)) + (k ? ' (' + octaveWords(k) + ')' : '') + ': ' + (f && e ? FF.describe(e.f, tabNames()) + ' (' + FF.posName(FF.hand(e.f)) + ')' : 'back to automatic') +
      (moved ? '. ' + moved + ' nearby note' + (moved === 1 ? '' : 's') + ' moved to fit (outlined in the tab).' : '. Nothing else had to move.'));
  }
  function undoTabPin() {
    for (var i = pinUndo.length - 1; i >= 0; i--) {
      if (pinUndo[i].tune !== opts.tune) continue;
      var u = pinUndo.splice(i, 1)[0];
      setTabPins(u.pins);
      refresh();
      tabStatus('Undone: ' + beatLabel(Number(u.at)) + ' is back the way it was.');
      return;
    }
  }
  function clearTabPins() {
    if (!tabPins().length) return;
    pinUndo.push({ tune: opts.tune, pins: tabPins().slice(), at: tabPins()[0].start.toFixed(3) });
    setTabPins([]);
    hideFingerPop(false);
    refresh();
    tabStatus('Cleared your picks: the tab is automatic again. Undo brings them back.');
  }
  function setPinScope(v) {
    opts.tabPinScope = v;
    var pin = fingerAt && tabPinAt(fingerAt);
    if (pin && pin.scope !== v) { pickRefocus = 'scope'; setTabPin(fingerAt, pin.f, v); }
    else save();
  }
  // ↑/↓ on a column: the next fingering up or down the neck, pinned straight away.
  function cycleTabPin(at, dir) {
    var FT = window.FakeBookTab, list = tabChoicesAt(at), e = tabEventAt(at);
    if (!e) return;
    var i = list.map(function (c) { return FT.key(c.f); }).indexOf(FT.key(e.f)), j = i + dir;
    if (list.length < 2) { tabStatus(beatLabel(e.start) + ': there is only one way to play this.'); return; }
    if (j < 0 || j >= list.length) { tabStatus(beatLabel(e.start) + ': already the ' + (dir > 0 ? 'highest' : 'lowest') + ' fingering on the neck.'); return; }
    pickRefocus = 'col';
    setTabPin(at, list[j].f);
  }
  // Shift+↑/↓ on a column: the beat (and its pick's scope) up or down an octave, kept near the hand.
  function octaveTabPin(at, dir) {
    var FT = window.FakeBookTab, t = tabIndexAt(at), e = tabEventAt(at);
    if (t < 0 || !e) return;
    var k = view.tabShift ? view.tabShift[t] : 0, target = k + dir, mv = FT.moveOctave(view.tabBaseOnsets[t], target);
    if (mv.k !== target || target - tabOctave() > 3 || target - tabOctave() < -2) { tabStatus(beatLabel(e.start) + ': it can’t go ' + (dir > 0 ? 'higher' : 'lower') + ' on this guitar.'); return; }
    var h = FT.hand(e.f), list = FT.choices(mv.onset, { tuning: view.tabTuning, maxFret: 22 });
    if (!list.length) { tabStatus(beatLabel(e.start) + ': no way to play that an octave ' + (dir > 0 ? 'up' : 'down') + '.'); return; }
    list.sort(function (a, b) { return Math.abs(a.hand - h) - Math.abs(b.hand - h) || a.hand - b.hand; });
    pickRefocus = 'col';
    setTabPin(at, list[0].f, undefined, target - tabOctave());
  }
  function stepTabOctave(dir) {
    var k = Math.max(-1, Math.min(2, tabOctave() + dir));
    if (k === tabOctave()) return;
    opts.tabOctave = k;
    refresh();
    tabStatus('Tab ' + octaveWords(k) + (k ? ' than the staff' : '') + '.' + (view.tabShort ? ' ' + view.tabShort + ' beat' + (view.tabShort === 1 ? '' : 's') + ' stay where they fit on the neck.' : ''));
    el('[data-fb-live]').textContent = el('[data-fb-tab-pick-status]').textContent;
  }
  function toggleTabPick() {
    opts.tabPick = !opts.tabPick;
    if (!opts.tabPick) hideFingerPop(false);
    renderSheet();
    syncTabTools();
    save();
    tabStatus(opts.tabPick ? 'Choose fingerings is on. Click a beat in the tab, or Tab to the tab and use the arrow keys.' : 'Choose fingerings is off. Your picks still shape the tab.');
  }

  function showFingerPop(at, focus) {
    fingerAt = at; pickFocusAt = at;
    renderFingerPop();
    placeFingerPop();
    if (focus) focusFingerOpt();
  }
  function hideFingerPop(refocus) {
    var pop = el('[data-fb-fingerpop]'), at = fingerAt;
    if (pop) pop.hidden = true;
    fingerAt = null;
    sheetEl.querySelectorAll('.fb-tn.is-choosing').forEach(function (n) { n.classList.remove('is-choosing'); n.removeAttribute('aria-expanded'); });
    if (refocus && at && pickCol(at)) pickCol(at).focus({ preventScroll: true });
  }
  function focusFingerOpt() {
    var b = el('[data-fb-finger-opts] [aria-pressed="true"]') || el('[data-fb-finger-opts] button');
    if (b) b.focus({ preventScroll: true });
  }
  function renderFingerPop() {
    var pop = el('[data-fb-fingerpop]'), FF = window.FakeBookFingering, FT = window.FakeBookTab;
    var e = fingerAt && tabPickOn() && tabEventAt(fingerAt);
    if (!pop || !e) { if (pop) pop.hidden = true; fingerAt = null; return; }
    var i = view.tab.indexOf(e), prev = null, next = null;
    for (var q = i - 1; q >= 0 && !prev; q--) if (view.tab[q].f.length) prev = view.tab[q].f;
    for (q = i + 1; q < view.tab.length && !next; q++) if (view.tab[q].f.length) next = view.tab[q].f;
    var cur = FT.key(e.f), pin = tabPinAt(fingerAt), names = tabNames(), flat = keySig(view.concertKey) < 0;
    // Three groups: these notes, then the same beat an octave up and an octave down (where the neck allows).
    var t = tabIndexAt(fingerAt), g = tabOctave(), k = view.tabShift ? view.tabShift[t] : 0;
    var sections = [];
    [0, 1, -1].forEach(function (dk) {
      var target = k + dk, list;
      if (!dk) list = tabChoicesAt(fingerAt);
      else {
        if (target - g > 3 || target - g < -2) return;
        var mv = FT.moveOctave(view.tabBaseOnsets[t], target);
        if (mv.k !== target) return;
        list = FT.choices(mv.onset, { tuning: view.tabTuning, maxFret: 22 });
      }
      if (list.length) sections.push({ dk: dk, oct: dk ? target - g : (view.tabWant ? view.tabWant[t] : 0), target: target, list: list });
    });
    fingerList = [];
    sections.forEach(function (sec) { sec.list.forEach(function (c) { fingerList.push({ c: c, oct: sec.oct, dk: sec.dk }); }); });
    var same = sections[0] && !sections[0].dk ? sections[0].list.length : 0;
    el('[data-fb-finger-title]').textContent = beatLabel(e.start);
    const hand = view.leftHands[i];
    el('[data-fb-hand-advice]').textContent = 'String → finger · ' + hand.label + (hand.tip ? '. ' + hand.tip : '');
    showNeck(i);
    el('[data-fb-finger-notes]').textContent = FT.pitches(e.f, view.tabTuning).reverse().map(function (m) { return noteName(respell(m, flat)); }).join(' + ') +
      (k ? ' (' + OCT_MARK[k] + ')' : '') + ' · ' + (same === 1 ? 'one way to play these notes' : same + ' ways to play these notes');
    var n = 0;
    el('[data-fb-finger-opts]').innerHTML = sections.map(function (sec) {
      var head = !sec.dk ? 'These notes' + (k ? ' · ' + octaveWords(k) + ' than written' : '') :
        (sec.dk > 0 ? 'An octave higher' : 'An octave lower') + ' · ' + (sec.target ? OCT_MARK[sec.target] : 'as written');
      return '<div class="fb-finger-sec' + (sec.dk ? ' is-octave' : '') + '" role="group" aria-label="' + MN.escape(head) + '"><p class="fb-finger-sec-h" aria-hidden="true">' + MN.escape(head) + '</p><div class="fb-finger-grid">' +
        sec.list.map(function (c) { return optHtml(c, n++, sec); }).join('') + '</div></div>';
    }).join('');
    function optHtml(c, j, sec) {
      var now = !sec.dk && FT.key(c.f) === cur, mv = FF.handMove(prev, c.f), then = next ? FF.handMove(c.f, next) : null;
      var suggestion = now ? hand : suggestHand(c.f,view.leftHands[i-1],tabPosition(view.concertKey));
      var tag = now ? (pin ? 'your pick' : 'in the tab now') : '';
      var thenText = then && then.kind === 'shift' ? 'next note: ' + Math.abs(then.frets) + ' fret' + (Math.abs(then.frets) === 1 ? '' : 's') + (then.frets > 0 ? ' up' : ' down') : '';
      return '<button type="button" class="fb-finger-opt is-' + mv.kind + (now ? ' is-now' : '') + '" data-fb-finger-opt="' + j + '" aria-pressed="' + now + '" tabindex="' + (now ? 0 : -1) + '" aria-label="' +
        MN.escape(FF.describe(c.f, names) + '. ' + suggestion.label + '. ' + FF.posName(c.hand) + '. From the last note: ' + mv.text + (thenText ? '; ' + thenText : '') + (c.full ? '' : '. Leaves out a chord tone') + (tag ? '. ' + tag : '')) + '">' +
        FF.miniBoard(c.f, { strings: view.tabTuning.length }) +
        '<strong>' + MN.escape(FF.posName(c.hand)) + '</strong>' +
        '<small>' + MN.escape(suggestion.label) + '</small>' +
        '<small>' + MN.escape(mv.text) + '</small>' +
        (thenText ? '<small class="fb-finger-then">' + MN.escape(thenText) + '</small>' : '') +
        (c.full ? '' : '<small class="fb-finger-thin">fewer notes</small>') +
        (tag ? '<em>' + tag + '</em>' : '') + '</button>';
    }
    if (!el('[data-fb-finger-opts] [tabindex="0"]') && el('[data-fb-finger-opts] button')) el('[data-fb-finger-opts] button').setAttribute('tabindex', '0');
    var scope = pin ? pin.scope : (opts.tabPinScope || 'bar');
    root.querySelectorAll('input[name="fb-pin-scope"]').forEach(function (r) { r.checked = r.value === scope; });
    el('[data-fb-finger-auto]').disabled = !pin;
    var cols = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-tn-pick')), ci = cols.indexOf(pickCol(fingerAt));
    el('[data-fb-finger-step="-1"]').disabled = ci <= 0;
    el('[data-fb-finger-step="1"]').disabled = ci < 0 || ci >= cols.length - 1;
    sheetEl.querySelectorAll('.fb-tn.is-choosing').forEach(function (n) { n.classList.remove('is-choosing'); n.removeAttribute('aria-expanded'); });
    var col = pickCol(fingerAt);
    if (col) { col.classList.add('is-choosing'); col.setAttribute('aria-expanded', 'true'); }
    pop.hidden = false;
  }
  // Under the column (or above it when there's no room below), inside the sheet card.
  function placeFingerPop() {
    var pop = el('[data-fb-fingerpop]'), card = root.querySelector('.fb-sheet-card'), col = fingerAt && pickCol(fingerAt);
    if (!pop || pop.hidden || !card || !col) return;
    var cr = card.getBoundingClientRect(), br = col.getBoundingClientRect();
    var sc = root.closest('.ll-sim'), vb = sc ? sc.getBoundingClientRect().bottom : innerHeight;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(br.left + br.width / 2 - cr.left - pw / 2, card.clientWidth - pw - 8)) + 'px';
    pop.style.top = ((br.bottom + ph + 12 > vb && br.top - cr.top - ph - 6 > 0) ? br.top - cr.top - ph - 6 : br.bottom - cr.top + 6) + 'px';
  }
  // Move the chooser (and the tab's one tab stop) to another column.
  function focusPickCol(col, keepChooser) {
    sheetEl.querySelectorAll('.fb-tn-pick[tabindex="0"]').forEach(function (n) { n.setAttribute('tabindex', '-1'); });
    col.setAttribute('tabindex', '0');
    pickFocusAt = col.getAttribute('data-tab-at');
    col.focus();
    if (keepChooser && fingerAt) showFingerPop(pickFocusAt, false);
  }
  function stepFinger(dir) {
    var cols = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-tn-pick')), i = cols.indexOf(pickCol(fingerAt)), c = cols[i + dir];
    if (!c) return;
    pickFocusAt = c.getAttribute('data-tab-at');
    showFingerPop(pickFocusAt, false);
    c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    placeFingerPop();
    focusFingerOpt();
  }
  // After each engraving: one tab stop for the tab, the chooser re-anchored, focus put back.
  function afterTabRender() {
    var cols = sheetEl.querySelectorAll('.fb-tn-pick');
    if (!cols.length) { if (fingerAt) hideFingerPop(false); pickRefocus = null; return; }
    var target = (pickFocusAt && pickCol(pickFocusAt)) || cols[0];
    target.setAttribute('tabindex', '0');
    if (fingerAt) {
      if (pickCol(fingerAt)) { renderFingerPop(); placeFingerPop(); } else hideFingerPop(false);
    }
    var again = pickRefocus; pickRefocus = null;
    if (again === 'col') target.focus({ preventScroll: true });
    else if (again === 'opt' && fingerAt) focusFingerOpt();
    else if (again === 'scope' && fingerAt) { var r = root.querySelector('input[name="fb-pin-scope"]:checked'); if (r) r.focus({ preventScroll: true }); }
  }

  // Chords that can stand in for a chord without changing what it does in the tune: richer or plainer colours of
  // the same chord, and two classic swaps (ø7 = minor 6th on its ♭3 over the root; °7 = rootless 7♭9 a major 3rd
  // below). Each is [quality text, why, letter steps, semitones, keep the old root in the bass].
  var CHORD_ALTS = {
    '': [['6', 'adds the 6th: sweeter'], ['maj7', 'adds the major 7th: dreamier'], ['add9', 'adds the 9th, stays bright'], ['6/9', '6th + 9th, no 7th']],
    'maj7': [['maj9', 'adds the 9th'], ['6/9', '6th + 9th: the jazz tonic'], ['6', '6th instead of 7th'], ['maj7#11', 'Lydian colour'], ['', 'plain triad']],
    '6': [['6/9', 'adds the 9th'], ['maj7', 'major 7th instead of 6th'], ['maj9', 'major 9th'], ['', 'plain triad']],
    'maj9': [['maj7', 'drop the 9th'], ['6/9', '6th + 9th'], ['maj7#11', 'Lydian colour']],
    '7': [['9', 'adds the 9th'], ['13', 'adds the 13th: the jazz dominant'], ['7sus4', 'suspends the 3rd'], ['7b9', 'darker, pulls to the next chord'], ['7#11', 'Lydian dominant colour']],
    '9': [['7', 'drop the 9th'], ['13', 'adds the 13th'], ['9sus4', 'suspends the 3rd']],
    '13': [['9', 'drop the 13th'], ['7', 'plain seventh'], ['13sus4', 'suspends the 3rd']],
    'm': [['m7', 'adds the ♭7'], ['m6', 'adds the 6th'], ['madd9', 'adds the 9th'], ['m9', 'adds ♭7 and 9th']],
    'm7': [['m9', 'adds the 9th'], ['m11', 'adds the 11th: open, modern'], ['m6', '6th instead of ♭7'], ['m', 'plain triad']],
    'm6': [['m7', '♭7 instead of 6th'], ['m69', 'adds the 9th'], ['mmaj7', 'major 7th: film-noir']],
    'm9': [['m7', 'drop the 9th'], ['m11', 'adds the 11th']],
    'mmaj7': [['m6', '6th instead'], ['mmaj9', 'adds the 9th']],
    'm7b5': [['m6', 'minor 6th on the ♭3, root in the bass: same notes, easier', 2, 3, true], ['m11b5', 'adds the 11th']],
    'dim7': [['7b9', 'rootless 7♭9 a major 3rd below: same notes with a root', -2, -4]],
    'sus4': [['7sus4', 'adds the ♭7'], ['sus2', '2nd instead of 4th']],
    '7sus4': [['9sus4', 'adds the 9th'], ['7', 'resolves the 4th to the 3rd']],
    'sus2': [['add9', 'puts the 3rd back'], ['sus4', '4th instead of 2nd']],
    'aug': [['aug7', 'adds the ♭7'], ['', 'plain triad']]
  };
  // Alternatives for concert chord ci, each with its written-key text (for the chord edit), concert name,
  // whether it holds the melody note, and the guitar grip it would use.
  function chordAlternatives(ci) {
    var c = view.concertChords[ci], w = view.writtenChords[ci];
    if (!c || !w) return [];
    var list = CHORD_ALTS[c.q] || (c.q && /^m(?!aj)/.test(c.q) ? CHORD_ALTS.m7 : c.q && /7|9|11|13/.test(c.q) ? (/maj/.test(c.q) ? CHORD_ALTS.maj7 : CHORD_ALTS['7']) : []);
    var melody = melodyUnder(c), out = [], seen = {};
    seen[chordName(c)] = 1;
    list.forEach(function (a) {
      var move = function (root) { if (!a[2]) return root; var r = pitch(root.l, root.a); var p = spellAt(r.dia + a[2], r.midi + a[3]); return { l: p.l, a: p.a }; };
      var q;
      try { q = mapQuality(a[0]); } catch (e) { return; }
      var alt = { root: move(c.root), q: q, display: formatDisplayQuality(a[0]), bass: a[4] ? c.root : c.bass, start: c.start, dur: c.dur, bar: c.bar };
      var wAlt = { root: move(w.root), q: q, display: alt.display, bass: a[4] ? w.root : w.bass };
      var name = chordName(alt);
      if (seen[name]) return;
      seen[name] = 1;
      var rootPC = mod(NAT[alt.root.l] + alt.root.a, 12), type = chordTypeOf(alt);
      var has = melody != null && Q[q].iv.some(function (iv) { return mod(rootPC + iv - melody, 12) === 0; });
      var grip = null;
      if (opts.posInst === 'guitar' && window.FakeBookGuitarVoice && GT) {
        var g = { rootPC: rootPC, type: type, bassPC: alt.bass ? mod(NAT[alt.bass.l] + alt.bass.a, 12) : null };
        if (melodyTopOn() && melody != null) g.melody = melody;
        grip = window.FakeBookGuitarVoice.plan([g], 'smooth', GT)[0] || null;
      }
      out.push({ chord: alt, name: name, text: chordEditText(chordName(wAlt)), why: a[1], hasMelody: has, grip: grip, rootPC: rootPC, type: type });
    });
    // Chords that hold the melody note come first; they sound right under the tune.
    return out.sort(function (x, y) { return (y.hasMelody ? 1 : 0) - (x.hasMelody ? 1 : 0); });
  }
  // Real reharmonizations for chord ci, as a list in the same form: other chords, or two in its place, each leading on.
  function reharmIdeas(ci) {
    var c = view.concertChords[ci];
    if (!c || c.bar < 1) return [];
    var line = opts.bassLine !== 'band' && view.scoreBass ? view.scoreBass.map(function (e) { return { start: e.start, dur: e.dur, pcs: [mod(e.ps[0].midi, 12)] }; }) : [];
    return suggest({ key: view.concertKey, meter: tune.meter, M: tune.M, events: view.concert }, view.concertChords, ci, { bass: line }).map(function (x) {
      return {
        name: x.parts.map(chordName).join(' '), why: whyChange(x, view.concertKey),
        text: x.parts.map(function (p) { return chordEditText(chordName(shiftChord(p, view.concertKey, view.writtenKey))) + ':' + Number(p.dur.toFixed(8)); }).join(' ')
      };
    });
  }
  // Swap chord ci for an alternative through the normal per-bar chord edit, so Undo and Restore work.
  function applyAlternative(ci, text) {
    var c = view.concertChords[ci];
    if (!c || c.bar < 1) return;
    var chords = view.writtenChords.filter(function (x) { return x.bar === c.bar; });
    var timed = text.indexOf(':') > 0;            // a reharmonization brings its own beats, and may be two chords
    var even = !timed && chords.every(function (x) { return near(x.dur, chords[0].dur); });
    var bar = chords.map(function (x) {
      return x === view.writtenChords[ci] && timed ? text : (x === view.writtenChords[ci] ? text : chordEditText(chordName(x))) + (even ? '' : ':' + Number(x.dur.toFixed(8)));
    }).join(' ');
    if (timed && chords.length === 1 && text.split(' ').length === 1) bar = text.split(':')[0];
    writeBar(c.bar, bar);
    chordSel = ci;
    renderBarPop();
  }
  function writeBar(bar, text) {
    syncChordEditor(bar);
    el('[data-fb-edit-symbols]').value = text;
    saveChordEdit(false);
    var live = el('[data-fb-live]');
    if (live) live.textContent = 'Bar ' + bar + ' now ' + text.replace(/:[\d.]+/g, '') + '. Undo puts it back.';
  }
  function renderBarPop() {
    var pop = el('[data-fb-barpop]');
    if (!pop || barPopBar === null || !view) return;
    var info = barChords(barPopBar), piano = (opts.engineInst || 'piano') === 'piano', violin = opts.engineInst === 'violin' && !!window.FakeBookViolin;
    var written = !(opts.instr === 'concert' || opts.instr === 'bass');
    el('[data-fb-barpop-title]').textContent = (barPopBar < 1 ? 'Pickup' : 'Bar ' + barPopBar) + ' · ' +
      info.idx.map(function (ci) { return chordName(written ? view.writtenChords[ci] : view.concertChords[ci]); }).join('  ') || 'no chord';
    el('[data-fb-barpop-cards]').innerHTML = info.idx.map(function (ci) {
      var c = view.concertChords[ci], rootPC = mod(NAT[c.root.l] + c.root.a, 12);
      var notes = view.voicings[ci] || rootPosition(c);
      // Shapes are concert pitch (what a piano or guitar plays), so name them that way.
      var name = chordName(c);
      return '<button type="button" class="fb-barpop-card" data-chg-ci="' + ci + '" aria-label="Play ' + MN.escape(name) + '">' +
        '<strong>' + MN.escape(name) + '</strong>' +
        (written ? '<em>your chart: ' + MN.escape(chordName(view.writtenChords[ci])) + '</em>' : '') +
        (piano ? miniPiano(notes, rootPC, c) : violin ? window.FakeBookViolin.mini(rootPC, violinMap(c)) : miniGuitar(rootPC, chordTypeOf(c), ci)) +
        '<small>' + MN.escape(piano ? notes.map(function (m) { return noteName(chordPitch(c, m)); }).join(' ') : violin ? Q[c.q].name + ' · first-position tones' : Q[c.q].name + guitarFormLabel(rootPC, c, ci)) + '</small></button>' +
        altRow(ci);
    }).join('');
    el('[data-fb-barpop-note]').textContent = info.held ? 'No new chord here: the chord from bar ' + view.concertChords[info.idx[0]].bar + ' keeps ringing.' :
      (written ? 'Shapes are in concert pitch, as a piano or guitar plays them. ' : '') + 'Click a shape to hear it.' +
      (piano ? '' : violin ? ' Dots are every chord tone in first position; play them one at a time.' : (opts.guitarVoice && opts.guitarVoice !== 'manual' ? ' Connected grips follow How guitar shapes change, in My part.' : ' Pick a different guitar shape in Explore.'));
  }
  function altRow(ci) {
    var c = view.concertChords[ci];
    if (!c || c.bar < 1) return '';
    var alts = chordAlternatives(ci), ideas = reharmIdeas(ci);
    if (!alts.length && !ideas.length) return '';
    var melody = melodyUnder(c), guitar = opts.posInst === 'guitar';
    return (ideas.length ? '<div class="fb-alt-row"><p class="fb-alt-head">Reharmonize this chord</p><div class="fb-alt-list">' + ideas.map(function (a) {
      return '<button type="button" class="fb-alt fb-alt-idea has-melody" data-alt-ci="' + ci + '" data-alt-text="' + MN.escape(a.text) + '" title="Use ' + MN.escape(a.name) + ' here (Undo puts it back)">' +
        '<strong>' + MN.escape(a.name) + '</strong><small>' + MN.escape(a.why) + '</small></button>';
    }).join('') + '</div></div>' : '') + (alts.length ? '<div class="fb-alt-row"><p class="fb-alt-head">Other chords that fit' + (melody != null ? ' <span>(melody ' + MN.escape(noteName(respell(melody, keySig(view.concertKey) < 0))) + ')</span>' : '') + '</p>' +
      '<div class="fb-alt-list">' + alts.map(function (a) {
        var grip = guitar && a.grip ? miniGuitar(a.rootPC, a.type, ci, a.grip) : '';
        var tag = melody == null ? '' : a.hasMelody ? (melodyTopOn() && a.grip && !a.grip.melodyMissed ? 'melody on top' : 'holds the melody') : 'melody not in this chord';
        return '<button type="button" class="fb-alt' + (a.hasMelody ? ' has-melody' : '') + '" data-alt-ci="' + ci + '" data-alt-text="' + MN.escape(a.text) + '" title="Use ' + MN.escape(a.name) + ' here (Undo puts it back)">' +
          '<strong>' + MN.escape(a.name) + '</strong>' + grip + '<small>' + MN.escape(a.why) + '</small>' + (tag ? '<em>' + tag + '</em>' : '') + '</button>';
      }).join('') + '</div></div>' : '');
  }
  function showBarPop(b, barEl) {
    var pop = el('[data-fb-barpop]'), card = root.querySelector('.fb-sheet-card');
    if (!pop || !card || !barEl) return;
    barPopBar = b;
    renderBarPop();
    pop.hidden = false;
    var cr = card.getBoundingClientRect(), br = barEl.getBoundingClientRect();
    var sc = root.closest('.ll-sim'), vb = sc ? sc.getBoundingClientRect().bottom : innerHeight;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(8, Math.min(br.left - cr.left, card.clientWidth - pw - 8));
    var below = br.bottom - cr.top + 6;
    var top = (br.bottom + ph + 12 > vb && br.top - cr.top - ph - 6 > 0) ? br.top - cr.top - ph - 6 : below;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    var first = barChords(b).idx[0];
    if (first !== undefined) { chordSel = first; showChord(!P); }
  }
  function showMeasureTools(b, bar) {
    var tools = el('.fb-bar-actions'), card = el('.fb-sheet-card');
    if (!bar || root.dataset.workspace === 'perform') return;
    tools.querySelector('strong').textContent = 'Bar ' + b;
    tools.hidden = false;
    var box = bar.getBoundingClientRect(), frame = card.getBoundingClientRect();
    tools.style.left = Math.max(4, Math.min(box.left - frame.left, card.clientWidth - tools.offsetWidth - 4)) + 'px';
    var above = box.top - tools.offsetHeight - 5;
    tools.style.top = ((above > el('.fb-transport').getBoundingClientRect().bottom ? above : box.bottom + 5) - frame.top) + 'px';
  }
  function hideBarPop() {
    el('.fb-bar-actions').hidden = true;
    var pop = el('[data-fb-barpop]');
    if (pop) pop.hidden = true;
    barPopBar = null;
  }

  var stripSig = '';
  function populateChordSelect() {
    var sel = el('[data-fb-chord-select]');
    if (!sel || !view) return;
    var chords = view.concertChords || [];
    var names = chords.map(function (c, i) {
      return chordName(opts.instr === 'concert' || opts.instr === 'bass' ? c : view.writtenChords[i]);
    });
    var sig = chords.map(function (c, i) { return c.bar + names[i]; }).join('|');
    if (sig !== stripSig) {
      // Rebuild only when the chord list changes, so a focused chip keeps focus.
      stripSig = sig;
      sel.innerHTML = names.map(function (name, i) {
        return '<option value="' + i + '">Bar ' + chords[i].bar + ': ' + name + '</option>';
      }).join('');
      var strip = el('[data-fb-chord-strip]');
      if (strip) strip.innerHTML = names.map(function (name, i) {
        return '<button type="button" class="fb-strip-chip" data-strip-ci="' + i + '" aria-pressed="false"><small>' +
          (chords[i].bar < 1 ? 'pickup' : 'bar ' + chords[i].bar) + '</small>' + MN.escape(name) + '</button>';
      }).join('');
    }
    sel.value = String(chordSel);
    var stripEl = el('[data-fb-chord-strip]');
    if (!stripEl) return;
    stripEl.querySelectorAll('[data-strip-ci]').forEach(function (b) {
      var on = Number(b.getAttribute('data-strip-ci')) === chordSel;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;
      // Scroll only the strip, never the page.
      if (on && stripEl.offsetParent) {
        var sr = stripEl.getBoundingClientRect(), br = b.getBoundingClientRect();
        if (br.left < sr.left || br.right > sr.right) stripEl.scrollLeft += br.left - sr.left - (sr.width - br.width) / 2;
      }
    });
  }
  function stepChord(delta) {
    if (!view || !view.concertChords.length) return;
    var n = view.concertChords.length;
    chordSel = (chordSel + delta + n) % n;
    showChord(true);
  }

  function populateScaleChips(rootPC, chordQ) {
    var cont = el('[data-fb-scales-list]');
    if (!cont) return;
    var scales = [
      { key: 'ionian', label: 'Major (Ionian)' },
      { key: 'dorian', label: 'Dorian' },
      { key: 'mixolydian', label: 'Mixolydian' },
      { key: 'aeolian', label: 'Minor (Aeolian)' },
      { key: 'majorPent', label: 'Major Pentatonic' },
      { key: 'minorPent', label: 'Minor Pentatonic' },
      { key: 'blues', label: 'Blues' }
    ];
    cont.innerHTML = scales.map(function (s) {
      var chk = s.key === (opts.scaleType || 'ionian') ? ' checked' : '';
      return '<label class="fb-chip"><input type="radio" name="fb-scale-type" value="' + s.key + '"' + chk + ' /><span>' + MN.escape(s.label) + '</span></label>';
    }).join('');
  }

  function showChord(sound) {
    if (!view || !view.concertChords.length) return;
    chordSel = Math.max(0, Math.min(view.concertChords.length - 1, chordSel));
    var c = view.concertChords[chordSel], w = view.writtenChords[chordSel];
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var notes = view.voicings[chordSel] || rootPosition(c);

    currentVoicingNotes = notes;
    // Stopped: choosing a chord or bar moves the melody viewer there too.
    if (!P && melodyView) melodyView.cursorAtBeat(c.start);

    populateChordSelect();

    var writtenChord = chordName(opts.instr === 'concert' || opts.instr === 'bass' ? c : w);
    var mainNameEl = el('[data-fb-chordname]');
    if (mainNameEl) mainNameEl.textContent = writtenChord;

    var liveChordEl = el('[data-fb-live-chordname]');
    if (liveChordEl) {
      liveChordEl.textContent = writtenChord;
      liveChordEl.classList.remove('is-changing');
      void liveChordEl.offsetWidth;
      liveChordEl.classList.add('is-changing');
    }

    var liveNextEl = el('[data-fb-live-chordnext]');
    if (liveNextEl) {
      var allC = view.concertChords || [];
      var allW = view.writtenChords || [];
      if (chordSel < allC.length - 1) {
        var nc = allC[chordSel + 1];
        var nw = allW[chordSel + 1];
        liveNextEl.textContent = chordName(opts.instr === 'concert' || opts.instr === 'bass' ? nc : nw) + ' (bar ' + nc.bar + ')';
      } else if (opts.loop && allC.length > 0) {
        var nc0 = allC[0];
        var nw0 = allW[0];
        liveNextEl.textContent = chordName(opts.instr === 'concert' || opts.instr === 'bass' ? nc0 : nw0) + ' (loop to bar ' + nc0.bar + ')';
      } else {
        liveNextEl.textContent = 'End of chart';
      }
    }
    el('[data-fb-voicing-tip]').textContent = (VOICING[opts.voicing] ? VOICING[opts.voicing].tip : '') + smoothness() +
      (SOLO.indexOf(opts.voicing) >= 0 && !view.pianoLine ? ' It needs the lead sheet at concert pitch, piano diagrams and the band’s steady beat, so for now the chords play the smooth progression.' : '');

    var isPiano = (opts.engineInst || 'piano') === 'piano';
    root.querySelectorAll('[data-fb-keys]').forEach(function (kw) { kw.hidden = !isPiano; });
    root.querySelectorAll('[data-fb-fretboard]').forEach(function (gw) { gw.hidden = isPiano; });

    root.querySelectorAll('[data-engine-inst]').forEach(function (b) {
      var act = b.getAttribute('data-engine-inst') === opts.engineInst;
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    var mode = opts.engineMode || 'voicings';
    root.querySelectorAll('[data-engine-sub]').forEach(function (sc) {
      sc.hidden = sc.getAttribute('data-engine-sub') !== mode;
    });
    root.querySelectorAll('input[name="fb-engine-mode"]').forEach(function (r) {
      r.checked = r.value === mode;
    });

    var drawVis = visualizersVisible();

    var cType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };

    if (opts.engineInst === 'violin' && window.FakeBookViolin) {
      ['[data-fb-guitar-forms]', '[data-fb-voicing]', '[data-fb-guitar-triad-sets]'].forEach(function (sel) { var w = el(sel); if (w) w.hidden = true; });
      if (drawVis) {
        var vTones = violinTones(c, cType, mode);
        var vMap = window.FakeBookViolin.toneMap(vTones.intervals, vTones.labels);
        var vSvg = window.FakeBookViolin.draw(rootPC, vMap, vTones.aria);
        root.querySelectorAll('[data-fb-fretboard]').forEach(function (vw) {
          vw.innerHTML = vSvg;
          vw.querySelectorAll('[data-vm]').forEach(function (dot) {
            dot.addEventListener('click', function () { violinTone(Number(dot.getAttribute('data-vm')), 0, 1); });
          });
        });
      }
      if (mode === 'triads') { var vDesc = el('[data-fb-triad-desc]'); if (vDesc) vDesc.textContent = (violinTones(c, cType, mode)).title; }
      if (mode === 'scales') { populateScaleChips(rootPC, c.q); var vSum = el('[data-fb-scale-summary]'); if (vSum) vSum.textContent = (violinTones(c, cType, mode)).title; }
    } else if (mode === 'voicings') {
      if (isPiano) {
        var formsWrap = el('[data-fb-guitar-forms]');
        if (formsWrap) formsWrap.hidden = true;
        var vWrap = el('[data-fb-voicing]');
        if (vWrap) vWrap.hidden = false;
        if (drawVis) {
          var sortedNotes = notes.slice().sort(function (a, b) { return a - b; });
          var tonePCs = (Q[c.q] ? Q[c.q].iv : [0, 4, 7]).map(function (iv) { return mod(rootPC + iv, 12); });
          var bassPC = sortedNotes.length ? mod(sortedNotes[0], 12) : rootPC;
          var bassInv = Math.max(0, tonePCs.indexOf(bassPC));
          var pFingers = (!view.pianoLine && PT && PT.typicalFingering(rootPC, cType, bassInv, 'rh')) || [];
          var meta = { rootPC: rootPC };
          sortedNotes.forEach(function (m, idx) {
            var iv = mod(m - rootPC, 12);
            var tone = toneInfo(c.q, iv);
            var lbl = tone ? tone.label : PT ? PT.intervalLabel(iv, true) : String(iv);
            var role = tone ? tone.role : 'other';
            meta[m] = { label: lbl, role: role, pitch: chordPitch(c, m), finger: pFingers[idx] || '' };
          });
          drawPianoVisualizer(sortedNotes, meta);
        }
      } else {
        var formsWrap = el('[data-fb-guitar-forms]');
        var formSelEl = el('[data-fb-guitar-form-sel]');
        if (formsWrap) formsWrap.hidden = false;
        if (formSelEl) formSelEl.disabled = !!opts.guitarVoice && opts.guitarVoice !== 'manual';
        var vWrap = el('[data-fb-voicing]');
        if (vWrap) vWrap.hidden = true;
        var forms = GT ? GT.availableForms(rootPC, cType) : ['open'];
        if (formSelEl && opts.guitarVoice && opts.guitarVoice !== 'manual') {
          formSelEl.innerHTML = '<option>' + el('[data-fb-guitar-voice] option:checked').textContent + '</option>';
        } else if (formSelEl) {
          formSelEl.innerHTML = '<option value="open">Familiar start</option>' + forms.map(function (fm) {
            return '<option value="' + fm + '">' + fm.toUpperCase() + ' form</option>';
          }).join('');
          formSelEl.value = forms.indexOf(opts.guitarForm) >= 0 ? opts.guitarForm : 'open';
        }
        var shape = guitarShapeFor(rootPC, cType, chordSel);
        if (!shape) shape = { frets: ['x', 'x', 'x', 'x', 'x', 'x'] };
        var frets = shape.frets;
        currentGuitarFrets = frets;
        if (drawVis) {
          var held = shape.hand || holdGrip(frets), fingers = held && held.fingers;
          var degrees = GT ? gripDegrees(rootPC, cType, frets) : null;
          drawGuitarVisualizer(frets, fingers, degrees, rootPC);
        }
      }
    } else if (mode === 'triads') {
      var triadQ = triadQuality(Q[c.q].iv);
      var inv = Number(opts.triadInv) || 0;
      var triadDesc = el('[data-fb-triad-desc]');
      if (triadDesc) {
        var steps = triadSteps(triadQ).split('-'), order = steps.slice(inv).concat(steps.slice(0, inv)).join('-');   // 1-3-5, 3-5-1, 5-1-3
        triadDesc.textContent = LETTERS[c.root.l] + ACC[c.root.a] + ' ' + triadQ + ' triad · ' + ['Root position', '1st inversion', '2nd inversion'][inv] + ' (' + order + ')' + noThird(c);
      }
      var tSetsWrap = el('[data-fb-guitar-triad-sets]');
      if (tSetsWrap) tSetsWrap.hidden = isPiano;

      var triadIvs = TRIADS[triadQ];
      if (isPiano) {
        var triadMid = triadIvs.map(function (v) { return 60 + rootPC + v; });
        var rotated = rotate(triadMid, inv);
        currentVoicingNotes = rotated;
        if (drawVis) {
          var tCType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (triadQ === 'minor' ? 'm' : triadQ === 'diminished' ? 'dim' : triadQ === 'augmented' ? 'aug' : ''); })) || { suffix: '', name: triadQ, intervals: triadIvs };
          var tFingers = (PT && PT.typicalFingering(rootPC, tCType, inv, 'rh')) || (inv === 1 ? ['1', '2', '5'] : ['1', '3', '5']);
          var tMeta = { rootPC: rootPC };
          rotated.forEach(function (m, idx) {
            var iv = mod(m - rootPC, 12);
            tMeta[m] = {
              label: triadDegree(iv),
              role: roleOf(iv),
              finger: tFingers[idx] || ''
            };
          });
          drawPianoVisualizer(rotated, tMeta);
        }
      } else {
        var tSet = opts.triadSet || '123';
        var tMatch = getGuitarTriad(rootPC, triadQ, tSet, inv);
        var gFrets = [null, null, null, null, null, null];
        var gFingers = [null, null, null, null, null, null];
        var gDegs = [null, null, null, null, null, null];
        if (tMatch) {
          triadNotes(tMatch, rootPC, c).forEach(function (n) {
            gFrets[n.s] = n.f;
            var iv = mod(n.midi - rootPC, 12);
            gDegs[n.s] = { label: triadDegree(iv), isRoot: iv === 0 };
          });
        }
        currentGuitarFrets = gFrets;
        var tHeld = holdGrip(gFrets);
        if (tHeld) gFingers = tHeld.fingers;
        if (drawVis) drawGuitarVisualizer(gFrets, gFingers, gDegs, rootPC);
      }
    } else if (mode === 'scales') {
      populateScaleChips(rootPC, c.q);
      var scaleKey = opts.scaleType || 'ionian';
      var stDef = (GT && GT.SCALE_TYPES.find(function (x) { return x.key === scaleKey; })) || (PT && PT.SCALE_TYPES.find(function (x) { return x.key === scaleKey; })) || { intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'], desc: 'Major scale' };
      var scaleSumm = el('[data-fb-scale-summary]');
      if (scaleSumm) scaleSumm.textContent = (stDef.name || scaleKey) + ' on ' + LETTERS[c.root.l] + ACC[c.root.a] + ': ' + (stDef.desc || '');

      if (isPiano) {
        var scaleNotes = [];
        var sMeta = { rootPC: rootPC };
        for (var oct = 48; oct < 84; oct += 12) {
          stDef.intervals.forEach(function (iv, idx) {
            var m = oct + rootPC + iv;
            if (m < 84) {
              scaleNotes.push(m);
              sMeta[m] = {
                label: (stDef.degrees && stDef.degrees[idx]) || String(idx + 1),
                role: iv === 0 ? 'root' : (iv === 4 || iv === 3) ? 'third' : iv === 7 ? 'fifth' : (iv === 10 || iv === 11) ? 'seventh' : 'other'
              };
            }
          });
        }
        currentVoicingNotes = scaleNotes;
        drawPianoVisualizer(scaleNotes, sMeta);
      } else {
        var scaleMap = [];
        var gTuning = [40, 45, 50, 55, 59, 64];
        gTuning.forEach(function (openMidi, sIdx) {
          for (var f = 0; f <= 12; f++) {
            var m = openMidi + f;
            var iv = mod(m - rootPC, 12);
            var matchIdx = stDef.intervals.indexOf(iv);
            if (matchIdx >= 0) {
              scaleMap.push({
                string: sIdx,
                fret: f,
                isRoot: iv === 0,
                degree: (stDef.degrees && stDef.degrees[matchIdx]) || String(matchIdx + 1)
              });
            }
          }
        });
        drawGuitarVisualizer(null, null, null, rootPC, scaleMap);
      }
    }

    syncShapePicker();
    sheetEl.querySelectorAll('.fb-chord').forEach(function (t) {
      t.classList.toggle('is-sel', Number(t.getAttribute('data-ci')) === chordSel);
    });

    describeShown(c, rootPC, mode);
    if (sound) playActiveChord();
  }
  // The words beside the picture: the chord's name in full, the notes this instrument's shape really plays, and what the
  // chord is made of, marking any tone the shape leaves out (a shell has no 5th; no guitar grip holds a whole 13♯11).
  function describeShown(c, rootPC, mode) {
    var inst = opts.engineInst || 'piano', concert = opts.instr === 'concert' || opts.instr === 'bass', scale = mode === 'scales';
    var notes = inst === 'guitar' && !scale ? fretNotes(currentGuitarFrets)
      : inst === 'violin' && window.FakeBookViolin && !scale ? window.FakeBookViolin.climb(rootPC, violinTones(c, chordTypeOf(c), mode).intervals)
      : scale ? view.voicings[chordSel] || rootPosition(c) : currentVoicingNotes;
    var d = notes.length ? describeVoicing(c, notes) : { bottom: '', spelled: [] }, recipe = chordRecipe(c), name = Q[c.q].name;
    var set = function (sel, text) { var node = el(sel); if (node) node.textContent = text; };
    set('[data-fb-chordinfo]', (concert ? '' : 'Sounds as ' + chordName(c) + ' (concert). ') + name.charAt(0).toUpperCase() + name.slice(1) +
      ' · bar ' + c.bar + (d.bottom && !scale && inst !== 'violin' ? ' · ' + d.bottom + (c.bass ? '' : ' on the bottom') : ''));
    set('[data-fb-chordnotes]', scale || !notes.length ? '' : { piano: 'Piano plays: ', violin: 'Violin plays (one tone at a time): ', guitar: 'Guitar plays: ' }[inst] +
      d.spelled.join('  ') + (concert ? '' : ' (concert)'));
    set('[data-fb-live-chordinfo]', 'Bar ' + c.bar + (d.bottom ? ' · ' + d.bottom : ''));
    set('[data-fb-live-chordnotes]', d.spelled.join('  '));
    describeMoves(c, notes, mode, inst);
    var list = el('[data-fb-recipe]');
    if (!list) return;
    var out = scale || !notes.length ? [] : recipe.filter(function (t) { return !notes.some(function (m) { return mod(m, 12) === t.pc; }); });
    list.innerHTML = recipe.map(function (t) {
      return '<li class="is-' + t.role + (out.indexOf(t) >= 0 ? ' is-out' : '') + '"><b>' + MN.escape(t.label === 'R' ? 'Root' : t.label) + '</b> <span>' + MN.escape(t.note) + '</span></li>';
    }).join('') + (c.bass && !recipe.some(function (t) { return t.pc === bassPCOf(c); }) ? '<li class="is-other"><b>Bass</b> <span>' + MN.escape(noteName(c.bass)) + '</span></li>' : '');
    set('[data-fb-recipe-out]', out.length ? 'Not in this shape: ' + out.map(function (t) { return t.note + ' (' + (t.label === 'R' ? 'root' : t.label) + ')'; }).join(', ') + '.' : '');
  }

  // How far each note travels in this tune, next to what plain root-position chords would ask of the hand.
  function smoothness() {
    if (LED.indexOf(opts.voicing) < 0 || view.pianoLine || view.concertChords.length < 2) return '';
    if (!view.moved) view.moved = [averageMove(view.voicings), averageMove(voiceChords(view.concertChords, 'root'))];
    var now = view.moved[0].toFixed(1), plain = view.moved[1].toFixed(1);
    return Number(now) < Number(plain) ? ' On piano, each note in this tune moves about ' + now + ' half steps at a chord change. In root position it would be ' + plain + '.' : '';
  }
  // Voice leading, note by note: where each note of this shape goes in the next chord's shape.
  function describeMoves(c, notes, mode, inst) {
    var list = el('[data-fb-moves]'), title = el('[data-fb-moves-title]'), last = chordSel === view.concertChords.length - 1;
    if (!list) return;
    var ni = last ? 0 : chordSel + 1, next = view.concertChords[ni], to = [];
    if (mode === 'voicings' && inst !== 'violin' && notes.length && view.concertChords.length > 1) {
      if (inst === 'guitar') {
        var shape = guitarShapeFor(mod(NAT[next.root.l] + next.root.a, 12), chordTypeOf(next), ni);
        to = shape ? fretNotes(shape.frets) : [];
      } else to = view.voicings[ni] || [];
    }
    list.hidden = title.hidden = !to.length;
    if (!to.length) { list.innerHTML = title.textContent = ''; return; }
    var concert = opts.instr === 'concert' || opts.instr === 'bass', tends = tendencies(c, next);
    title.textContent = (last ? 'Back to the start, ' : 'How it moves to ') + chordName(concert ? next : view.writtenChords[ni]) + ' (bar ' + next.bar + ')';
    list.innerHTML = voiceMoves(notes, to).map(function (m) {
      var a = m.from === null ? '' : noteName(chordPitch(c, m.from)), b = m.to === null ? '' : noteName(chordPitch(next, m.to)), d = m.to - m.from, n = Math.abs(d);
      var settles = a && b && tends.some(function (t) { return t.pc === mod(m.from, 12) && t.to.indexOf(d) >= 0; });
      var how = !a ? 'Joins' : !b ? 'Drops out' : !d ? 'Stays' : (d > 0 ? 'Up ' : 'Down ') + (n === 1 ? 'a half step' : n === 2 ? 'a whole step' : n + ' half steps');
      return '<li class="' + (a && b && !d ? 'is-held' : '') + '"><b>' + how + (settles ? ', settles' : '') + '</b> <span>' + MN.escape(!a ? b : !b ? a : !d ? b : a + ' → ' + b) + '</span></li>';
    }).join('');
  }
  function fretNotes(frets) {
    return frets.map(function (f, s) { return Number.isFinite(f) ? OPEN_MIDI[s] + f : null; }).filter(function (m) { return m !== null; }).sort(function (x, y) { return x - y; });
  }

  // What the violin shows for the selected chord: its tones (or the triad's, or the scale's), by mode.
  // A power chord has no 3rd to build a triad from, so say that the triad shown adds one.
  function noThird(c) { return Q[c.q].lo.some(function (d) { return [1, 2, 3, 10].indexOf(d) >= 0; }) ? '' : '. ' + chordName(c) + ' has no 3rd of its own; this triad adds one.'; }
  function violinTones(c, cType, mode) {
    var rootName = LETTERS[c.root.l] + ACC[c.root.a], ivs, labels = null, title;
    if (mode === 'scales') {
      var stDef = (GT && GT.SCALE_TYPES.find(function (x) { return x.key === (opts.scaleType || 'ionian'); })) || (PT && PT.SCALE_TYPES.find(function (x) { return x.key === (opts.scaleType || 'ionian'); })) || { intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'], desc: 'Major scale' };
      ivs = stDef.intervals; labels = stDef.degrees;
      title = (stDef.name || opts.scaleType || 'Scale') + ' on ' + rootName + ' · first position: ' + (stDef.desc || '');
    } else if (mode === 'triads') {
      var q = triadQuality(Q[c.q].iv);
      ivs = TRIADS[q];
      title = rootName + ' ' + q + ' triad · arpeggiate ' + triadSteps(q).replace('1', 'R') + ' across the strings' + noThird(c);
    } else {
      ivs = Q[c.q].iv; labels = ivs.map(function (iv) { return toneInfo(c.q, iv).label; });
      title = chordName(c) + ' chord tones in first position';
    }
    return { intervals: ivs, labels: labels, title: title, aria: 'Violin fingerboard, first position: ' + title };
  }
  // A violin note, through the shared audio kit (the same voice as the Violin lesson).
  function violinTone(midi, delay, dur) {
    if (window.AudioKit && window.MusicSynth) window.AudioKit.note({ instrument: 'violin', midi: midi, velocity: 0.7, delay: delay || 0, duration: dur || 0.9 });
  }
  function playViolin(arp) {
    if (!view || !view.concertChords.length || !window.FakeBookViolin) return false;
    var c = view.concertChords[chordSel], rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var mode = opts.engineMode || 'voicings', vt = violinTones(c, chordTypeOf(c), mode);
    var up = window.FakeBookViolin.climb(rootPC, vt.intervals, mode === 'scales');
    var run = arp || mode === 'scales' ? up.concat(up.slice(0, -1).reverse()) : up;
    run.forEach(function (m, i) { violinTone(m, i * (arp || mode === 'scales' ? 0.2 : 0.09), arp || mode === 'scales' ? 0.35 : 1.4); });
    return true;
  }

  function playActiveChord() {
    if (opts.engineInst === 'violin' && playViolin(false)) return;
    if (!view || !view.concertChords.length) return;
    var c = view.concertChords[chordSel];
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var cType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };
    var notes = currentVoicingNotes.length ? currentVoicingNotes : (view.voicings[chordSel] || rootPosition(c));

    if (opts.engineInst === 'guitar' && GT) {
      if (opts.engineMode === 'triads') {
        var triadQ = triadQuality(Q[c.q].iv);
        var tMatch = getGuitarTriad(rootPC, triadQ, opts.triadSet || '123', Number(opts.triadInv) || 0);
        if (tMatch && window.GuitarAudio) {
          var freqs = triadNotes(tMatch, rootPC, c).map(function (n) { return GT.noteFreq(n.s, n.f); });
          window.GuitarAudio.strum(freqs);
          return;
        }
      }
      var formSel = el('[data-fb-guitar-form-sel]') ? el('[data-fb-guitar-form-sel]').value : 'open';
      var shape = guitarShapeFor(rootPC, cType, chordSel);
      if (!shape) return;
      if (shape && window.GuitarAudio) {
        var freqs = shape.frets.map(function (f, s) { return (typeof f === 'number') ? GT.noteFreq(s, f) : null; }).filter(Boolean);
        window.GuitarAudio.strum(freqs);
        return;
      }
    }

    if (window.PianoAudio) {
      var freqs = notes.slice(0, 5).map(function (m) { return 440 * Math.pow(2, (m - 69) / 12); });
      window.PianoAudio.block(freqs);
    } else if (ensureAudio()) {
      notes.forEach(function (m, i) { voicePiano(bus.piano, ctx.currentTime + 0.02 + i * 0.03, 1.4, m, 0.3); });
    }
  }

  function playActiveArpeggio() {
    if (opts.engineInst === 'violin' && playViolin(true)) return;
    if (!view || !view.concertChords.length) return;
    var c = view.concertChords[chordSel];
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var cType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };
    var notes = currentVoicingNotes.length ? currentVoicingNotes : (view.voicings[chordSel] || rootPosition(c));

    if (opts.engineMode === 'scales') {
      var stKey = opts.scaleType || 'ionian';
      var st = (GT && GT.SCALE_TYPES.find(function (x) { return x.key === stKey; })) || (PT && PT.SCALE_TYPES.find(function (x) { return x.key === stKey; })) || { intervals: [0, 2, 4, 5, 7, 9, 11] };
      var baseMidi = 60 + rootPC;
      var scaleFreqs = st.intervals.map(function (iv) { return 440 * Math.pow(2, (baseMidi + iv - 69) / 12); });
      scaleFreqs.push(440 * Math.pow(2, (baseMidi + 12 - 69) / 12));
      var fullRun = scaleFreqs.concat(scaleFreqs.slice(0, -1).reverse());
      if (opts.engineInst === 'guitar' && window.GuitarAudio) {
        window.GuitarAudio.sequence(fullRun, { interval: 0.18 });
      } else if (window.PianoAudio) {
        window.PianoAudio.broken(fullRun, { interval: 0.18 });
      }
      return;
    }

    if (opts.engineInst === 'guitar' && GT) {
      if (opts.engineMode === 'triads') {
        var triadQ = triadQuality(Q[c.q].iv);
        var tMatch = getGuitarTriad(rootPC, triadQ, opts.triadSet || '123', Number(opts.triadInv) || 0);
        if (tMatch && window.GuitarAudio) {
          var freqs = triadNotes(tMatch, rootPC, c).map(function (n) { return GT.noteFreq(n.s, n.f); });
          window.GuitarAudio.sequence(freqs.concat(freqs.slice(0, -1).reverse()), { interval: 0.22 });
          return;
        }
      }
      var formSel = el('[data-fb-guitar-form-sel]') ? el('[data-fb-guitar-form-sel]').value : 'open';
      var shape = guitarShapeFor(rootPC, cType, chordSel);
      if (!shape) return;
      if (shape && window.GuitarAudio) {
        var freqs = shape.frets.map(function (f, s) { return (typeof f === 'number') ? GT.noteFreq(s, f) : null; }).filter(Boolean);
        window.GuitarAudio.sequence(freqs.concat(freqs.slice(0, -1).reverse()), { interval: 0.22 });
        return;
      }
    }

    var freqs = notes.map(function (m) { return 440 * Math.pow(2, (m - 69) / 12); });
    var run = freqs.concat(freqs.slice(0, -1).reverse());
    if (window.PianoAudio) {
      window.PianoAudio.broken(run, { interval: 0.2 });
    } else if (ensureAudio()) {
      run.forEach(function (f, i) {
        var m = Math.round(69 + 12 * Math.log2(f / 440));
        voicePiano(bus.piano, ctx.currentTime + 0.05 + i * 0.2, 0.45, m, 0.3);
      });
    }
  }

  function playProgression() {
    if (!ensureAudio()) return;
    stop();
    if (window.AudioKit && window.AudioKit.notifyPlay) window.AudioKit.notifyPlay({ source: 'fake-book' });
    var t = ctx.currentTime + 0.05, step = 0.7;
    view.voicings.slice(0, 16).forEach(function (n, i) {
      n.forEach(function (m) {
        var v = voicePiano(bus.piano, t + i * step, step * 0.95, m, 0.28);
        if (v) progVoices.push(v);
      });
      var tm = setTimeout(function () { chordSel = i; showChord(false); }, (t - ctx.currentTime + i * step) * 1000);
      progTimers.push(tm);
    });
  }

  // ---- loop painting
  function paintLoop() {
    var r = loopRange(), full = r.from === 1 && r.to === tune.bars;
    Object.keys(barEls).forEach(function (k) {
      var b = Number(k);
      barEls[k].classList.toggle('in-loop', !full && b >= r.from && b <= r.to);
      barEls[k].classList.toggle('is-start', startBar > 0 && b === startBar);
      barEls[k].classList.toggle('yours', opts.mode === 'trade' && b >= r.from && b <= r.to && yours(b, r.from));
    });
    root.querySelectorAll('[data-loop-edge]').forEach(function (slider) {
      slider.max = tune.bars;
      slider.value = r[slider.dataset.loopEdge];
      slider.previousElementSibling.textContent = slider.value;
      slider.disabled = tune.bars <= 1;
    });
    var selected = startBar || r.from;
    el('[data-fb-ready]').textContent = 'Ready at measure ' + selected;
    el('[data-fb-loop-status]').textContent = full ? (opts.loop ? 'Whole tune, repeating' : 'Whole tune') : (opts.loop ? 'Loop ' : 'Bars ') + r.from + '–' + r.to;
    paintChangesLoop();
    scoreNav.paint();
  }

  /* ================================================================ song map + zoom */
  // The shared ScoreNavigation (score-navigation.js) runs the song map, bar jump, steps, zoom, follow
  // playback and keys; this lesson supplies its bars, sections, loop, start bar and zoom (re-engraving).
  var ZOOM_MIN = 0.6, ZOOM_MAX = 2, ZOOM_STEPS = [0.6, 0.75, 0.9, 1, 1.2, 1.5, 2];
  function barOf(m) { return Number(m.getAttribute('data-bar')) || 0; }
  function showLoopInputs() { var r = loopRange(); el('[data-fb-from]').value = r.from; el('[data-fb-to]').value = r.to; }
  var scoreNav = window.ScoreNavigation({
    surface: sheetEl, selector: '.fb-bar', mount: el('[data-fb-nav]'), scroller: musicScroller, keyScope: root,
    fitKey: 'z', unit: 'Bar', ariaLabel: 'Song map, bar jump and zoom', followToggle: false, follow: opts.follow !== false, markMeasures: false,
    ignore: '.fb-note-hit, .fb-vlabel, .fb-chord, .fb-measure-shape, [data-strip-ci], [data-chg-ci], .fb-tn-pick',
    visible: function () { return !!tune; },
    number: function (i, m) { return barOf(m); },
    section: function (i, m) { return tune && tune.sectionsByBar ? tune.sectionsByBar[barOf(m)] : null; },
    topInset: function () { var tr = el('.fb-transport'); return tr ? tr.getBoundingClientRect().bottom : 0; },
    selectedIndex: function () { return startBar > 0 && barEls[startBar] ? scoreNav.indexOf(barEls[startBar]) : -1; },
    loopRange: function () {
      var r = loopRange();
      if (!tune || (r.from === 1 && r.to === tune.bars) || !barEls[r.from] || !barEls[r.to]) return null;
      return [scoreNav.indexOf(barEls[r.from]), scoreNav.indexOf(barEls[r.to])];
    },
    zoom: { steps: ZOOM_STEPS, get: function () { return opts.zoom || 1; }, set: function (z) { opts.zoom = z; save(); renderSheet(); } },
    // A bar was chosen (clicked, map, Bar #, steps): it becomes the start bar, and playback jumps there.
    onSelect: function (i, bar, info) {
      var b = barOf(bar) || 1, ev = info && info.event;
      if(document.body.classList.contains('fb-dock-open'))revealPreviewBar(b);
      if (info && info.preview) {
        paintBarNow(barEls[b] || null);
        el('[data-fb-ready]').textContent = 'Preview measure ' + b;
        return false;
      }
      var wasPlaying = !!P;
      stop();
      hideBarPop();
      if (ev && ev.shiftKey) {
        opts.to = Math.max(b, loopRange().from); opts.loop = true;
        syncControls(); paintLoop(); save(); return false;
      }
      // Clicking the highlighted bar again (not while playing) clears the selection: back to the start of the tune or loop.
      if (info.source === 'click' && !wasPlaying && startBar === b) {
        phraseCoach.reset(); startBar = 0;
        paintLoop(); save();
        return false;
      }
      phraseCoach.reset();
      startBar = b;
      // Keep the selected start inside the playable range.
      if (b < loopRange().from || b > loopRange().to) {
        opts.from = 1; opts.to = tune.bars; opts.loop = false; syncControls();
      }
      paintLoop(); save();
      if (wasPlaying) play(true);
      else if (info.source === 'click') showMeasureTools(b, barEls[b]);
    }
  });

  var workspace = root.closest('[data-creation-app]');
  function syncScoreScroller() {
    var expanded = workspace && (document.fullscreenElement === workspace || workspace.classList.contains('creation-app-expanded'));
    scoreNav.setScroller(document.body.classList.contains('fb-dock-open') ? el('.fb-sheet-card') : expanded ? workspace : musicScroller);
  }
  document.addEventListener('creation-app-resize', syncScoreScroller);
  // The settings preview uses the same engraving, bar targets and playback cursor.
  let previewTarget=null;
  function revealPreviewBar(bar){
    if(!document.body.classList.contains('fb-dock-open') || !barEls[bar])return;
    previewTarget=bar;
    const card=el('.fb-sheet-card'), bounds=card.getBoundingClientRect();
    const rect=barEls[bar].getBoundingClientRect();
    if(rect.top<bounds.top || rect.bottom>bounds.bottom)
      card.scrollTop+=rect.top-bounds.top-12;
    sheetEl.querySelector('.fb-preview-target')?.classList.remove('fb-preview-target');
    barEls[bar].classList.add('fb-preview-target');
  }
  const previewCard=el('.fb-sheet-card');
  const noteTools=el('[data-note-tools]');
  let activeNote=null;
  function closeNote(){
    activeNote=null;
    noteTools.hidden=true;
    sheetEl.querySelectorAll('.fb-selected-note').forEach(node=>node.classList.remove('fb-selected-note'));
  }
  function selectNote(i,focus=true){
    const p=view.written[i]?.p;
    const hits=sheetEl.querySelectorAll('[data-pitch-index="'+i+'"]');
    if(!p || !hits.length)return closeNote();
    closeNote();
    activeNote=i;
    hits.forEach(node=>node.classList.add('fb-selected-note'));
    noteTools.hidden=false;
    noteTools.querySelector('output').textContent=noteName(p)+p.o;
    noteTools.querySelector('[data-note-step="reset"]').disabled=!opts.pitchEdits[view.pitchKeys[i]];
    if(focus)hits[0].focus({preventScroll:true});
    const rect=hits[0].getBoundingClientRect(),bounds=previewCard.getBoundingClientRect();
    const top=Math.max(bounds.top,noteTools.getBoundingClientRect().bottom);
    if(rect.top<top || rect.bottom>bounds.bottom)previewCard.scrollTop+=rect.top-top-8;
  }
  function stepNote(action){
    if(activeNote===null)return;
    if(action==='done'||action==='Escape'){closeNote();return;}
    const i=activeNote, key=view.pitchKeys[i], p=view.written[i]?.p;
    if(!p || !key)return closeNote();
    const sig=keySig(view.writtenKey), base=view.baseNotes[i];
    const vertical=action==='ArrowUp'?1:action==='ArrowDown'?-1:0;
    const dia=p.dia+vertical;
    const accidental=vertical?keyAcc(sig,mod(dia,7)):p.a+(action==='ArrowRight'?1:-1);
    if(action==='reset')delete opts.pitchEdits[key];
    else {
      const next=pitch(dia,accidental);
      const concert=view.concert[i].p.midi+next.midi-p.midi;
      if(Math.abs(accidental)>1 || next.midi<12 || next.midi>119 || concert<12 || concert>119)return;
      if(next.dia===base.dia && next.a===base.a)delete opts.pitchEdits[key];
      else opts.pitchEdits[key]={steps:dia-base.dia,alter:accidental-keyAcc(sig,next.l)};
    }
    if(opts.mode==='score'){
      opts.mode='all';opts.melody='original';opts.rhythm='written';syncControls();
    }
    refresh();respin();selectNote(i);
    if(!P && window.PianoAudio?.tone && view.concert[i]?.p)window.PianoAudio.tone(440*2**((view.concert[i].p.midi-69)/12));
  }
  sheetEl.addEventListener('click',event=>{
    const hit=event.target.closest('[data-pitch-index]');
    if(!hit || !document.body.classList.contains('fb-dock-open'))return;
    event.preventDefault();event.stopImmediatePropagation();
    selectNote(Number(hit.dataset.pitchIndex));
  },true);
  sheetEl.addEventListener('keydown',event=>{
    const hit=event.target.closest('[data-pitch-index]');
    if(!hit || event.ctrlKey || event.metaKey || event.altKey)return;
    const i=Number(hit.dataset.pitchIndex);
    if(event.key==='Enter'||event.key===' '){
      event.preventDefault();event.stopPropagation();selectNote(i);return;
    }
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Backspace'].includes(event.key))return;
    if(event.key==='Escape' && activeNote===null)return;
    event.preventDefault();event.stopPropagation();
    if(i!==activeNote)selectNote(i);
    stepNote(event.key==='Backspace'?'reset':event.key);
  });
  noteTools.addEventListener('click',event=>{
    const button=event.target.closest('[data-note-step]');
    if(button)stepNote(button.dataset.noteStep);
  });
  root.addEventListener('fakebook:preview',closeNote);
  sheetEl.addEventListener('fakebook:before-render',closeNote);

  previewCard.addEventListener('scroll',()=>{
    if(!previewTarget || !barEls[previewTarget])return;
    const bar=barEls[previewTarget].getBoundingClientRect(), card=previewCard.getBoundingClientRect();
    if(bar.bottom<card.top || bar.top>card.bottom)previewTarget=null;
  },{passive:true});
  root.addEventListener('fakebook:preview',event=>{
    syncScoreScroller();
    previewTarget=event.detail.open ? (startBar || null) : null;
    sheetEl.querySelector('.fb-preview-target')?.classList.remove('fb-preview-target');
    if(previewTarget)revealPreviewBar(previewTarget);
  });
  root.addEventListener('fakebook:preview-bar',event=>{
    previewTarget=event.detail;
    revealPreviewBar(previewTarget);
  });
  el('[data-fb-dock]').addEventListener('change',event=>{
    if(event.target.matches('[data-fb-edit-bar]'))revealPreviewBar(Number(event.target.value));
  });


  // Tools drawer lives in fake-book-layout.js; ask it to open on a tab.
  function openTools(tab, opener) { root.dispatchEvent(new CustomEvent('fakebook:tools', { detail: { tab: tab, opener: opener } })); }
  function chordEditText(text) {
    return text.replace(/[♭♯𝄫𝄪]/gu, function (symbol) {
      return { '♭': 'b', '♯': '#', '𝄫': 'bb', '𝄪': '##' }[symbol];
    }).replace(/(^|[\s/])([a-g])/g, function (_, before, note) { return before + note.toUpperCase(); }).trim();
  }

  var chordUndoStack = [];
  function syncChordUndoButton() {
    var undoBtn = el('[data-fb-edit-undo]');
    if (!undoBtn || !tune) return;
    undoBtn.disabled = !chordUndoStack.some(function (entry) { return entry.tuneId === tune.id; });
  }
  function syncChordEditor(bar) {
    var input = el('[data-fb-edit-bar]');
    var current = bar || (input.dataset.tune === tune.id ? Number(input.value) : 1);
    current = Math.max(1, Math.min(tune.bars, current || 1));
    var key = keyLabel(view.writtenKey);
    var signature = tune.id + ':' + current + ':' + key;
    if (!bar && input.dataset.display === signature) { syncChordUndoButton(); return; }
    input.dataset.tune = tune.id;
    input.dataset.display = signature;
    input.max = tune.bars;
    input.value = current;
    var chords = view.writtenChords.filter(function (c) { return c.bar === current; });
    var even = chords.every(function (c) { return near(c.dur, chords[0].dur); });
    el('[data-fb-edit-symbols]').value = chords.map(function (c) {
      return chordEditText(chordName(c)) + (even ? '' : ':' + Number(c.dur.toFixed(8)));
    }).join(' ');
    el('[data-fb-edit-symbols]').removeAttribute('aria-invalid');
    el('[data-fb-edit-key]').textContent = key;
    var edits = opts.chordEdits && opts.chordEdits[tune.id];
    el('[data-fb-edit-restore]').disabled = !(edits && edits[current]);
    syncChordUndoButton();
    el('[data-fb-edit-status]').textContent = '';
  }

  function undoChordEdit() {
    if (!tune) return;
    var idx = -1;
    for (var i = chordUndoStack.length - 1; i >= 0; i--) {
      if (chordUndoStack[i].tuneId === tune.id) { idx = i; break; }
    }
    if (idx < 0) return;
    var entry = chordUndoStack.splice(idx, 1)[0];
    if (!opts.chordEdits) opts.chordEdits = {};
    var edits = opts.chordEdits[tune.id] || (opts.chordEdits[tune.id] = {});
    if (entry.prev) edits[entry.bar] = entry.prev;
    else delete edits[entry.bar];
    if (!Object.keys(edits).length) delete opts.chordEdits[tune.id];
    syncControls(); refresh(); syncChordEditor(entry.bar); respin(); revealPreviewBar(entry.bar);
    el('[data-fb-edit-status]').textContent = 'Undid chord edit in measure ' + entry.bar + '.';
  }

  function saveChordEdit(restore) {
    var measure = el('[data-fb-edit-bar]'), field = el('[data-fb-edit-symbols]'), status = el('[data-fb-edit-status]');
    if (!measure.reportValidity()) return;
    var bar = Number(measure.value), text = chordEditText(field.value);
    if (!restore) {
      try {
        if (!text) throw new Error('Enter a chord, for example C or Am.');
        parseChordBar(text, tune, bar);
      } catch (err) {
        field.setAttribute('aria-invalid', 'true');
        status.textContent = err.message;
        field.focus();
        return;
      }
    }
    if (!opts.chordEdits) opts.chordEdits = {};
    var edits = opts.chordEdits[tune.id] || (opts.chordEdits[tune.id] = {});
    var prevEntry = edits[bar] ? { text: edits[bar].text, key: edits[bar].key } : null;
    chordUndoStack.push({ tuneId: tune.id, bar: bar, prev: prevEntry });
    if (chordUndoStack.length > 40) chordUndoStack.shift();
    if (restore) delete edits[bar];
    else edits[bar] = { text: text, key: chordEditText(noteName(view.writtenKey)) };
    if (!Object.keys(edits).length) delete opts.chordEdits[tune.id];
    opts.sheetView = 'lead';
    if (tune.raw.score && opts.mode === 'score' && (!restore || tune.chords.length)) opts.mode = 'changes';
    if (opts.mode === 'changes' && !tune.chords.length && !Object.keys(edits).length) opts.mode = 'score';
    syncControls(); refresh(); syncChordEditor(bar); respin(); revealPreviewBar(bar);
    if (restore) field.focus();
    status.textContent = restore ? 'Measure ' + bar + ' restored.' : 'Chords saved in measure ' + bar + '.';
  }

  function modeOk(m) { var o = el('[data-fb-mode] option[value="' + m + '"]'); return !!o && !o.disabled; }
  // Key ◀ ▶ beside the sheet: one half step down or up (the key lists are chromatic), wrapping round.
  function stepKey(dir) {
    var list = tune.key.minor ? MINOR_KEYS : MAJOR_KEYS;
    var i = list.indexOf(opts.key);
    opts.key = list[((i < 0 ? 0 : i) + dir + list.length) % list.length];
    syncControls(); refresh(); respin(); save();
    var live = el('[data-fb-live]');
    if (live) live.textContent = 'Key: ' + el('[data-fb-quick-key]').selectedOptions[0].textContent + '.';
  }

  function updateLiveLoop() {
    if (!P || scoreTiming()) return;
    var curBeat = beatAt(ctx.currentTime);
    var activeK = 0;
    for (var kk = 0; kk <= P.k; kk++) {
      var pi = passInfo(kk);
      if (curBeat >= pi.off - EPS) activeK = kk;
    }
    var cur = passInfo(activeK);
    var head = P.queue.slice(0, P.qi);
    var tail = P.queue.slice(P.qi).filter(function (e) { return e.kind !== 'end'; });
    if (!opts.loop) {
      P.k = activeK;
      tail = tail.filter(function (e) { return e.b < cur.off + cur.len - EPS; });
      tail.push({ b: cur.off + cur.len, kind: 'end' });
    }
    tail.sort(function (a, b) { return a.b - b.b; });
    P.queue = head.concat(tail);
  }

  function rebuildLiveClicks() {
    applyVolumes();
    if (!P || scoreTiming()) return;
    var nowBeat = beatAt(ctx.currentTime);
    var head = P.queue.slice(0, P.qi);
    var tail = P.queue.slice(P.qi).filter(function (e) { return e.kind !== 'click' || e.b < P.bodyStart - EPS; });
    if (opts.click !== 'none' && opts.click !== 'off') {
      var M = tune.M;
      var beatSize = tune.meter[0] === 6 && tune.meter[1] === 8 ? 1.5 : 1;
      for (var kk = 0; kk <= P.k; kk++) {
        var pi = passInfo(kk), r = pi.rg, tuneOff = (r.from - 1) * M;
        var g = function (tt) { return pi.off + tt - tuneOff; };
        for (var bar = r.from; bar <= r.to; bar++) {
          var b0 = g((bar - 1) * M);
          for (var bt = 0; bt < M; bt += beatSize) {
            var pos = b0 + bt;
            if (pos <= nowBeat + 0.02) continue;
            var on = opts.click === 'all' || (opts.click === 'one' && bt === 0) ||
              (opts.click === 'backbeat' && (M === 3 ? bt > 0 : bt % 2 === 1)) ||
              (opts.click === 'gap' && Math.floor((bar - r.from) / 2) % 2 === 0);
            if (on) tail.push({ b: pos, kind: 'click', level: bt === 0 && opts.click !== 'backbeat' ? 2 : 1 });
          }
        }
      }
    }
    tail.sort(function (a, b) { return a.b - b.b; });
    P.queue = head.concat(tail);
  }

  var phraseCoach;
  function selectedPhrase(review) {
    if (!tune || tune.chordsOnly || opts.sheetView !== 'lead') return null;
    const range = loopRange();
    if (!opts.loop || (range.from===1 && range.to===tune.bars)) {
      range.from = startBar || 1;
      range.to = Math.min(tune.bars,range.from+1);
    }
    if (review && review>=range.from && review<=range.to) range.from=range.to=review;
    const segment = tune.scoreBars ? scoreRange(range) : {start:(range.from-1)*tune.M,len:passLen(range)};
    const lo = range.from===1 ? -tune.pickup : segment.start;
    const hi = Math.min(tune.len,segment.start+segment.len);
    const beat = 60/opts.tempo;
    const notes=[];
    view.concert.forEach((event,index)=>{
      if (!event.p || event.start<lo-EPS || event.start>=hi-EPS) return;
      notes.push({index,bar:Math.max(1,barAtTime(event.start).bar),midi:event.p.midi,
        time:(event.start-lo)*beat,dur:Math.min(event.dur,hi-event.start)*beat});
    });
    return notes.length ? {id:tune.id,range,beat,length:(hi-lo)*beat,notes} : null;
  }

  function bind() {
    const study=el('.fb-study');
    function applyStudy(message) {
      stop();
      syncControls(); refresh(); syncSaxKey();
      el('[data-study-status]').textContent=message;
    }
    el('[data-fb-easy-key]').addEventListener('click',event=>{
      opts.key=event.currentTarget.dataset.key; applyStudy('Moved to '+keyLabel(parseKey(opts.key,tune.key.minor))+'.'); respin();
    });
    study.addEventListener('click',event=>{
      const level=event.target.dataset.level;
      if(!level) return;
      if(level==='fade') {
        const aids={names:'Note names',tabNames:'TAB names',showFingers:'Piano fingerings',vFingers:'Violin fingerings',
          tabColors:'TAB colors',vColors:'String colors',saxFingers:'Fingerings',measureShapes:'Chord shapes',showPos:'Position diagrams'};
        const key=Object.keys(aids).find(k=>opts[k] && (!k.startsWith('tab')||tabOn()) && (!k.startsWith('v')||opts.player==='violin'));
        if(key) { opts[key]=false; applyStudy(aids[key]+' hidden.'); }
        else if(opts.beatCounts!=='off') { opts.beatCounts='off'; applyStudy('Beat counts hidden.'); }
        else el('[data-study-status]').textContent='No more hints to remove.';
        return;
      }
      Object.assign(opts,studyPreset(opts.player,level));
      if(opts.player==='bass') opts.bassLine='score';
      applyStudy('Set: '+event.target.textContent.toLowerCase()+'.');
    });
    el('#fbTools').addEventListener('change',event=>{
      const input=event.target,key=input.dataset.study;
      if(!key) return;
      opts[key]=input.type==='checkbox'?input.checked:typeof DEFAULTS[key]==='number'?Number(input.value):input.value;
      if(key==='saxFingers' && input.checked) opts.measureShapes=opts.showPos=false;
      if(key==='bassStudy'){opts.showBass=true;opts.bassLine='score';}
      if(key==='solfege'){opts.names=true;opts.nameStyle='under';}
      if(['drumStudy','pianoStudy','bassStudy'].includes(key)) opts.mode='all';
      applyStudy('Practice settings updated.');
    });
    const contrast = el('[data-reading-contrast]');
    contrast.checked = !!opts.highContrast;
    root.classList.toggle('fb-contrast', contrast.checked);
    contrast.addEventListener('change', () => {
      opts.highContrast = contrast.checked;
      root.classList.toggle('fb-contrast', contrast.checked);
      save();
    });
    el('[data-reading]').addEventListener('toggle', updateReading);
    el('[data-text-score]').addEventListener('toggle', updateReading);
    el('[data-reading-print]').addEventListener('click', () => {
      const dialog = el('[data-handouts]');
      dialog.querySelector('[name="size"]').value = 'large';
      dialog.querySelector('[name="bars"]').value = '0';
      openHandouts(opts.sheetView);
    });
    updateTheory=installTheoryGuide(root,()=>({tune,opts,view}));
    updateReharm=installReharmPanel(root,()=>({tune,opts,view}),{
      // The next version that really is different; some short tunes only have one.
      another(){
        const chart=take=>planReharm(tune,{...opts,reharmTake:take},view.around).chords.map(c=>chordName(c)+c.start).join(), now=chart(opts.reharmTake);
        let take=opts.reharmTake;
        do take=(take+1)%TAKES; while(take!==opts.reharmTake && chart(take)===now);
        if(take===opts.reharmTake)return false;
        opts.reharmTake=take;
        refresh();respin();
        return true;
      },
      keep:(bar,chords)=>writeBar(bar,chords.map(c=>chordEditText(chordName(c))+':'+Number(c.dur.toFixed(8))).join(' ')),
    });
    updateEnsemble=installEnsemblePanel(root,()=>{
      if(!view.concertChords.length)return{off:'This tune has no chords, so there is nothing for the band to play.'};
      if(scoreTiming())return{off:'The score is playing as written. Set Play to Melody + band to hear the band.'};
      if(opts.mode==='melody' || opts.mode==='click')return{off:'The band is resting. Set Play to Melody + band to hear it.'};
      const gtr=tabSounds() ? view.guitarLine : null, owns=ownedBy(gtr), out=bandOut(), part=!gtr && !out.has('chords') && view.pianoLine;
      let events=bandPart({from:1,to:tune.bars},opts.bandShape==='build' ? 1 : 0,opts.sheetView!=='drums').filter(e=>!(gtr && ((e.kind==='pno' && owns(OWN_CHORDS,e.t)) || (e.kind==='bass' && owns(OWN_BASS,e.t)))));
      if(part)events=events.concat(part.attacks.filter(a=>a.notes.length).map(a=>({kind:'pno',cover:'part',t:a.start,ms:a.notes})));
      return{events,lines:heardLines(),written:out.has('bass') ? null : writtenBass(),named:view.writtenChords,opts,meter:tune.M,
        solo:part ? VOICING[opts.voicing].label : '',mine:{piano:'chords',guitar:'chords',bass:'bass'}[opts.player] || null};
    });
    root.addEventListener('fakebook:tab',()=>settingPictures());
    openHandouts=installHandouts(root,settings=>{
      if(settings.chart) return chartEntry(document,settings,{
        title:el('[data-fb-title]').textContent,key:view.concertKey,chords:view.concertChords,
        scales:window.FakeBookScales,
        edit:(ci,instrument)=>opts.diagramEdits[diagramKey(ci,instrument)],
        diagram(c,ci,instrument,notes,change){
          const pc=pitchClass(c.root);
          if(instrument==='piano'){
            const keys=notes || (ci!=null ? diagramPianoNotes(c,ci) : c.iv.map(v=>48+pc+v));
            return miniPiano(keys,pc,c.q===undefined?null:c);
          }
          if(!GT || !SO || c.q===undefined)return '';
          const type=chordTypeOf(c);
          const grip=change?{frets:change}:ci!=null?guitarShapeFor(pc,type,ci):
            SO.options(GT,{rootPC:pc,type,bassPC:null})[0];
          return grip?miniGuitar(pc,type,ci,grip):'';
        }
      });
      try {
        if (!buildPrintRoot(settings)) throw new Error('Wait for the score to finish loading, then try again.');
        return {title:el('[data-fb-title]').textContent,html:printRoot.innerHTML,count:printRoot.children.length};
      } finally { endPrint(); }
    },entries=>{
      endPrint();
      printRoot=document.createElement('div');
      printRoot.className='fb-print-root';
      printRoot.innerHTML=entries.map(entry=>entry.html).join('');
      document.body.appendChild(printRoot);
      document.body.classList.add('fb-printing');
      window.print();
    },window.FakeBookScales,()=>view.concertChords.map(chordName));
    phraseCoach=installPhrase(root,{
      phrase:selectedPhrase,
      stop() {
        stop(); hideBarPop();
        if (!el('[data-rep-exit]').hidden) el('[data-rep-exit]').click();
        if (window.FakeBookGPPlayer) window.FakeBookGPPlayer.pause();
      },
      audio:()=>ensureAudio()?ctx:null,
      connect:out=>out.connect(master),
      tone:(out,time,dur,midi)=>voicePiano(out,time,dur,midi,.22),
      click:voiceClick,
      mark(note) {
        if (!note) { clearNow(); scoreNav.setCurrent(-1); return; }
        const bar=barEls[note.bar];
        paintBarNow(bar||null);
        if (bar) scoreNav.setCurrent(scoreNav.indexOf(bar));
        applyUi({ui:'note',idx:note.index});
      },
      raise() {
        opts.tempo=Math.min(240,opts.tempo+4);
        el('[data-fb-tempo]').value=el('[data-fb-tempo-num]').value=opts.tempo;
        save(); return opts.tempo;
      }
    });
    sheetEl.addEventListener('fakebook:before-render', phraseCoach.cancel);
    el('.fb-library-wrap').addEventListener('toggle', function () { if (!this.open) stopPreview(); });
    const grade = el('[data-rep-grade]'), focus = el('[data-rep-focus]');
    grades.forEach((name,i)=>grade.add(new Option((i+1)+' · '+name,i+1)));
    Object.entries(focuses).forEach(([id,name])=>focus.add(new Option(name,id)));
    el('[data-collection]').onchange = function () { collection = this.value; renderLibrary(); };
    var inspector = el('.fb-inspect');
    inspector.addEventListener('close', stopPreview);
    el('[data-inspect-close]').onclick = () => inspector.close();
    grade.onchange=()=>{libGrade=grade.value;renderLibrary();};
    focus.onchange=()=>{libFocus=focus.value;renderLibrary();};
    coach=createCoach(root,opts,()=>{
      stop();
      scoreNav.setFollow(opts.follow !== false);
      syncControls();
      refresh();
    },id=>{ stop(); selectTune(id,true); });
    settingsHistory=installRecovery(root,{
      saved:()=>coach.persist(), tune:()=>tune, put:putSettings,
      live:text=>{ el('[data-fb-live]').textContent=text; }
    });
    guide=installGuide(root,{ saved:()=>coach.persist(), tune:()=>tune, say:settingsHistory.say, absorb:settingsHistory.absorb, newcomer });

    var shapeBox = el('[data-fb-shape-picker]');
    el('[data-fb-colors]').onclick=()=>{
      opts.names=!(opts.names && opts.nameStyle==='notes');
      opts.nameStyle='notes'; syncControls(); renderSheet(); save();
    };
    if (shapeBox) shapeBox.addEventListener('toggle', function () { syncShapePicker(true); });
    var helpBox = el('.fb-instrument-help');
    if (helpBox) helpBox.addEventListener('toggle', function () { if (helpBox.open) showChord(false); });
    root.addEventListener('fakebook:tab', function (ev) { if (ev.detail.tab === 'explore') setTimeout(function () { showChord(false); }, 0); });
    el('[data-fb-edit-symbols]').addEventListener('input', function (ev) {
      ev.target.removeAttribute('aria-invalid');
      el('[data-fb-edit-status]').textContent = '';
    });
    el('[data-fb-chord-editor]').addEventListener('submit', function (ev) { ev.preventDefault(); if (tune) saveChordEdit(false); });
    root.addEventListener('change', function (ev) {
      var t = ev.target, n = t.name;
      if (t.matches('[data-fb-edit-bar]')) { if (view && t.validity.valid) syncChordEditor(Number(t.value)); return; }
      if (t.matches('[data-score-mute], [data-score-solo]')) {
        var soloControl = t.hasAttribute('data-score-solo'), idx = Number(t.getAttribute(soloControl ? 'data-score-solo' : 'data-score-mute'));
        var id = tune.raw.score.parts[idx].id;
        scorePractice[id] = scorePractice[id] || {}; scorePractice[id][soloControl ? 'solo' : 'mute'] = t.checked; updateScoreGains();
      }
      else if (n === 'fb-melody') { opts.melody = t.value; refresh(); respin(); }
      else if (t.matches('[data-fb-theory]')) {
        opts[t.getAttribute('data-fb-theory')] = t.type === 'checkbox' ? t.checked : t.value;
        // Use the generated band and lead sheet so the selected changes are visible and audible.
        if (opts.mode === 'score') opts.mode = 'all';
        if (opts.sheetView === 'arrangement' || opts.sheetView === 'drums') opts.sheetView = 'lead';
        syncControls(); refresh(); respin();
      }
      else if (n === 'fb-rhythm') { opts.rhythm = t.value; refresh(); respin(); }
      else if (n === 'fb-voicing' || t.matches('[data-fb-notation-voicing]')) { opts.voicing = t.value;
        if (SOLO.includes(opts.voicing)) {
          // These are piano parts for the lead sheet with the band's timing, so go where they can be seen and heard.
          opts.engineMode='voicings'; opts.posInst='piano';
          if (scoreTiming()) opts.mode='all';
          if (opts.sheetView==='arrangement' || opts.sheetView==='drums') opts.sheetView='lead';
        }
        syncControls(); refresh(); renderBarPop(); respin(); }
      else if (n === 'fb-barclick') { opts.barClick = t.value; if (t.value !== 'shapes') hideBarPop(); save(); }
      else if (n === 'fb-engine-mode') { opts.engineMode = t.value; showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (n === 'fb-triad-inv') { opts.triadInv = Number(t.value); showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (n === 'fb-scale-type') { opts.scaleType = t.value; showChord(false); save(); }
      else if (t.matches('[data-fb-chord-select]')) { chordSel = Number(t.value); showChord(true); }
      else if (t.matches('[data-fb-guitar-voice]')) { opts.guitarVoice = t.value; refresh(); syncControls(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-guitar-melody-top]')) { opts.guitarMelodyTop = t.checked; refresh(); syncControls(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-guitar-form-sel]')) { opts.guitarForm = t.value; showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-guitar-triad-set]')) { opts.triadSet = t.value; showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-player], [data-fb-player-set]')) { if (PLAYERS[t.value]) applyPlayer(t.value); }
      else if (t.matches('[data-fb-speedup]')) { opts.speedUp = t.checked; syncSetup(); save(); }
      else if (t.matches('[data-fb-key], [data-fb-quick-key]')) { opts.key = t.value; syncControls(); refresh(); respin(); }
      else if (t.matches('[data-fb-instr], [data-fb-quick-instr]')) { opts.instr = t.value; syncControls(); refresh(); respin(); syncSaxKey(); }
      else if (t.matches('[data-fb-octave]')) { opts.octave = Number(t.value); refresh(); respin(); }
      else if (t.matches('[data-fb-analysis]')) { opts.showAnalysis = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-names]')) { opts.names = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-show-fingers]')) {
        if (view.violin) opts.vFingers=t.checked; else opts.showFingers=t.checked;
        syncControls(); syncViolin(); renderSheet(); save();
      }
      else if (t.matches('[data-v-pref]')) {
        opts[t.dataset.vPref]=t.type==='checkbox'?t.checked:t.value;
        if (t.dataset.vPref==='showPos' && t.checked) opts.showTab=false;
        syncControls(); refresh();
        if (['vStyle','vPos','vOpen'].includes(t.dataset.vPref)) respin();
      }
      else if (t.matches('[data-v-choice]')) {
        const step=view.violin.steps[violinCursor];
        if (t.value) violinPins[step.id]=t.value; else delete violinPins[step.id];
        refresh(); respin();
      }
      else if (t.matches('[data-fb-show-lyrics]')) { opts.showLyrics = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-show-treble-chords]')) {
        opts.showTrebleChords = t.checked;
        if (t.checked) opts.sheetView = 'lead';
        syncControls(); refresh();
      }
      else if (t.matches('[data-quick-chords]')) { opts.chordSymbols=t.checked; renderSheet(); save(); }
      else if (t.matches('[data-fb-beat-counts],[data-quick-beats]')) {
        if(opts.beatCounts!=='off')opts.lastBeats=opts.beatCounts;
        opts.beatCounts=t.matches('[data-quick-beats]')?(t.checked?opts.lastBeats:'off'):t.value;
        el('[data-fb-beat-counts]').value=opts.beatCounts;
        renderSheet(); save();
      }
      else if (t.matches('[data-fb-chord-labels]')) { opts.chordLabels = t.value; renderSheet(); save(); }
      else if (t.matches('[data-fb-name-style]')) { opts.nameStyle = t.value; renderSheet(); save(); }
      else if (t.matches('[data-fb-show-bass]')) { opts.showBass = t.checked; renderSheet(); save(); }
      else if (t.matches('[data-fb-bass-horn]')) { opts.bassFor = t.checked ? 'horn' : 'concert'; renderSheet(); save(); }
      else if (t.matches('[data-fb-show-tab]')) { opts.showTab = t.checked; if (t.checked) opts.showPos = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-low-bass]')) { opts.lowBass = t.checked; showChord(false); refresh(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-show-shapes]')) { opts.measureShapes = t.checked; if (t.checked) opts.saxFingers = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-show-pos]')) { opts.showPos = t.checked; if (t.checked) opts.showTab = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-pos-inst]')) { if (t.value === 'sax') { opts.saxFingers = true; opts.measureShapes = false; } else { opts.saxFingers = false; opts.posInst = opts.engineInst = t.value; } syncControls(); refresh(); renderBarPop(); save(); }
      else if (t.closest('[data-fb-plan]')) { onPlanChange(t); }
      else if (t.matches('[data-tab-display]')) {
        const key = t.dataset.tabDisplay;
        opts[key] = t.type === 'checkbox' ? t.checked : key === 'tabPaper' ? t.value : Number(t.value);
        syncTabTools();
        if (key !== 'tabPaper') renderSheet();
        save();
      }
      else if (t.matches('[data-fb-limit]')) {
        opts[t.dataset.fbLimit] = t.type === 'checkbox' ? t.checked : Number(t.value);
        if (opts.tabLock && typeof tabPosition(view.concertKey) !== 'number') setTabPosition(1);
        else if (t.dataset.fbLimit === 'tabBoard') { syncTabTools(); save(); }
        else refresh();
      }
      else if (t.matches('[data-fb-tab-pos]')) { setTabPosition(t.value); }
      else if (t.matches('[data-fb-tab-style]')) {
        opts.tabStyle = t.value;
        if (t.value === 'solo' || GREATS.includes(t.value)) opts.tabSound = true;           // a solo arrangement is there to be heard
        refresh(); syncControls(); respin();
      }
      else if (t.matches('[data-fb-tab-sound]')) { opts.tabSound = t.checked; save(); respin(); }
      else if (t.matches('[data-fb-guitar-area]')) { opts.guitarArea = t.value === 'auto' ? 'auto' : Number(t.value); refresh(); syncControls(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-grip-fingers]')) { opts.gripFingers = t.checked; renderSheet(); showChord(false); renderBarPop(); save(); }
      else if (n === 'fb-pin-scope') { setPinScope(t.value); }
      else if (t.matches('[data-fb-bassline]')) { opts.bassLine = t.value; if (opts.reharm !== 'off') refresh(); save(); respin(); }
      else if (t.matches('[data-fb-style]')) { opts.style = t.value; opts.feel = STYLES[opts.style].feel; el('[data-fb-feel]').value = opts.feel; tips(); save(); respin(); }
      else if (t.matches('[data-fb-feel]')) { reanchor(function () { opts.feel = t.value; }); save(); }
      else if (t.matches('[data-fb-mode], [data-fb-quick-mode]')) { opts.mode = t.value; syncControls(); refresh(); paintLoop(); save(); respin(); }
      else if (t.matches('[data-fb-click]')) { opts.click = t.value; syncControls(); save(); rebuildLiveClicks(); }
      else if (t.matches('[data-fb-lead]')) { opts.lead = t.value; warmRecordings(); save(); }
      else if (t.matches('[data-fb-comp-tone]')) { opts.compTone=t.value; save(); bandChanged(); }
      else if (t.matches('[data-fb-bass-tone], [data-fb-kit-tone]')) {
        opts[t.matches('[data-fb-bass-tone]') ? 'bassTone' : 'kitTone'] = t.value;
        save(); warmRecordings();
      }
      else if (t.matches('[data-fb-synth]')) { sampleStatus(); prepareVowels(); warmRecordings(); }
      else if (t.matches('[data-fb-listen]')) { setListening(t.checked); }
      else if (t.matches('[data-fb-venue]')) { opts.venue = t.value; syncVenue(); save(); }
      else if (t.matches('[data-fb-adaptive]')) { opts.adaptiveBand = t.checked; save(); bandChanged(); }
      else if (t.matches('[data-fb-player-in]')) {
        const who = t.getAttribute('data-fb-player-in');
        opts.sitOut = PLAYERS_IN_BAND.filter(function (x) { return x === who ? !t.checked : sitting(opts.sitOut).has(x); });
        save(); bandChanged();
      }
      else if (t.matches('[data-fb-band-shape]')) { opts.bandShape = t.value; save(); bandChanged(); }
      else if (t.matches('[data-fb-loop]')) { opts.loop = t.checked; save(); if (scoreTiming()) respin(); else updateLiveLoop(); paintLoop(); }
      else if (t.matches('[data-fb-follow], [data-fb-follow-sync]')) {
        opts.follow = t.checked;
        root.querySelectorAll('[data-fb-follow], [data-fb-follow-sync]').forEach(function (cb) { cb.checked = opts.follow; });
        scoreNav.setFollow(opts.follow);
        save();
      }
      else if (t.matches('[data-loop-edge]')) {
        stop(); hideBarPop(); phraseCoach.reset();
        var range = loopRange(), value = Number(t.value);
        opts.from = t.dataset.loopEdge === 'from' ? value : Math.min(range.from, value);
        opts.to = t.dataset.loopEdge === 'to' ? value : Math.max(range.to, value);
        opts.loop = true;
        startBar = 0;
        syncControls(); paintLoop(); save();
        el('[data-fb-loop-feedback]').textContent = 'Loop set. Press Play when ready.';
      }
      else if (t.matches('[data-fb-from], [data-fb-to]')) {
        opts.from = Number(el('[data-fb-from]').value) || 1; opts.to = Number(el('[data-fb-to]').value) || tune.bars;
        if (opts.to < opts.from) opts.to = opts.from;
        var r = loopRange(); el('[data-fb-from]').value = r.from; el('[data-fb-to]').value = r.to;
        paintLoop(); save(); respin();
      }
    });
    var sizeFrame = 0;
    root.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.matches('[data-loop-edge]')) {
        t.previousElementSibling.textContent = t.value;
        return;
      }
      if (t.matches('[data-fb-library-search]')) { libQuery = t.value.trim(); renderLibrary(); return; }
      if (t.matches('[data-fb-singer], [data-singer-knob]')) {
        if (t.dataset.singerKnob) {
          opts[t.dataset.singerKnob] = Number(t.value);
          t.parentElement.querySelector('output').textContent = knobText(t);
          syncSinger();
        } else opts.singer = t.checked;
        if(opts.singer || ['singerSample','singerConsonants'].includes(t.dataset.singerKnob)) prepareVowels();
        save();
        return;
      }
      if (t.matches('[data-fb-space]')) {
        opts[t.dataset.fbSpace] = Number(t.value);
        syncVenue(); save(); return;
      }
      if (t.matches('[data-fb-humanize]')) {
        opts.humanize = Number(t.value);
        el('[data-fb-humanize-value]').textContent = opts.humanize + '%';
        save();
        return;
      }
      if (t.matches('[data-fb-tempo], [data-fb-tempo-num]')) {
        phraseCoach.cancel();
        var v = Math.max(40, Math.min(240, Number(t.value) || opts.tempo));
        reanchor(function () { opts.tempo = v; });
        if (P) P.spb = 60 / v; else if (opts.breathHints) { clearTimeout(breathTimer); breathTimer = setTimeout(function () { markLine(); renderSheet(); }, 350); }
        el(t.matches('[data-fb-tempo]') ? '[data-fb-tempo-num]' : '[data-fb-tempo]').value = v;
        save();
      } else if (t.matches('[data-fb-vol]')) { opts.vol[t.getAttribute('data-fb-vol')] = Number(t.value); applyVolumes(); save(); }
      else if (t.matches('[data-fb-sheet-size]')) {
        // Like the diagrams: at most one redraw every 40 ms while the slider moves.
        el('[data-fb-sheet-size-out]').textContent = t.value + '%';
        sheetSizeWanted = Number(t.value) / 100;
        if (!sheetSizeFrame) sheetSizeFrame = setTimeout(function () { sheetSizeFrame = 0; scoreNav.setZoom(sheetSizeWanted); }, 40);
      }
      else if (t.matches('[data-fb-shape-size]')) {
        // Redraw at most every 40 ms while the slider is dragged.
        opts.shapeSize = Number(t.value) || 100;
        if (!sizeFrame) sizeFrame = setTimeout(function () { sizeFrame = 0; refresh(); save(); }, 40);
      }
    });
    root.addEventListener('click', function (ev) {
      var t = ev.target;
      var mobileMore = t.closest('[data-fb-mobile-more]');
      if (mobileMore) {
        var mobileTransport = mobileMore.closest('.fb-transport');
        var mobileOpen = !mobileTransport.classList.contains('is-mobile-more-open');
        mobileTransport.classList.toggle('is-mobile-more-open', mobileOpen);
        mobileMore.setAttribute('aria-expanded', String(mobileOpen));
        mobileMore.textContent = mobileOpen ? 'Less' : 'More';
        scoreNav.refresh();    // the map changes width as Bar #, steps and zoom come and go
        return;
      }
      var rem = t.closest('[data-remove-tune]');
      if (rem) {
        ev.stopPropagation();
        if (rem.dataset.confirm === '1') {
          delete rem.dataset.confirm;
          clearTimeout(Number(rem.dataset.confirmTimer || 0));
          removeImported(rem.getAttribute('data-remove-tune'));
        } else {
          rem.dataset.confirm = '1';
          rem.dataset.origLabel = rem.textContent;
          rem.textContent = 'Confirm?';
          rem.classList.add('is-confirming');
          rem.dataset.confirmTimer = String(setTimeout(function () {
            if (!rem.isConnected) return;
            delete rem.dataset.confirm;
            rem.textContent = rem.dataset.origLabel || '✕';
            rem.classList.remove('is-confirming');
          }, 4000));
        }
        return;
      }
      var shr = t.closest('[data-share-tune]');
      if (shr) {
        ev.stopPropagation();
        shareTune(importedTunes.filter(function (r) { return r.id === shr.getAttribute('data-share-tune'); })[0]);
        return;
      }
      var prt = t.closest('[data-print-tune]');
      if (prt) {
        ev.stopPropagation();
        var pid = prt.getAttribute('data-print-tune');
        if (pid !== opts.tune) selectTune(pid, true);
        printNotation();
        return;
      }
      var inspect = t.closest('[data-inspect]');
      if (inspect) {
        var song = defaultTunes.find(item => item.id === inspect.dataset.inspect);
        stopPreview();
        el('#fbInspectTitle').textContent = song.title;
        el('[data-inspect-body]').innerHTML = previewMarkup(song, MN);
        el('.fb-inspect-actions').innerHTML = previewButton(song) +
          '<button type="button" data-open-chart="' + MN.escape(song.id) + '">Open score</button>';
        inspector.showModal();
        return;
      }
      var openChart = t.closest('[data-open-chart]');
      if (openChart) {
        inspector.close();
        el('.fb-library-wrap').open = false;
        selectTune(openChart.dataset.openChart, true);
        el('[data-fb-play]').focus({preventScroll:true});
        return;
      }
      var preview = t.closest('[data-audition]');
      if (preview) { previewTune(preview); return; }
      if (t.closest('[data-bar-dismiss]')) { hideBarPop(); return; }
      if (t.closest('[data-bar-edit]')) { hideBarPop(); el('[data-fb-edit-open]').click(); return; }
      if (t.closest('.fb-bar-actions')) hideBarPop();
      var loopAction = t.closest('[data-fb-loop-action]');
      if (loopAction) {
        phraseCoach.reset();
        stop(); hideBarPop();
        var action = loopAction.getAttribute('data-fb-loop-action'), r = loopRange(), b = startBar || r.from;
        if (action === 'clear') { opts.from = 1; opts.to = tune.bars; opts.loop = false; }
        else if (action === 'end' && b < r.from) {
          el('[data-fb-loop-feedback]').textContent = 'Choose an end at or after measure ' + r.from + '.'; return;
        } else {
          opts.loop = true;
          if (action === 'end') opts.to = b;
          else { opts.from = b; opts.to = action === 'start' ? Math.max(b, r.to) : Math.min(tune.bars, b + Number(action) - 1); }
        }
        syncControls(); paintLoop(); save();
        el('[data-fb-loop-feedback]').textContent = action === 'clear' ? 'Loop cleared. Press Play when ready.' : 'Loop set. Press Play when ready.';
        return;
      }
      if (t.closest('[data-fb-selected-shapes]')) {
        stop(); var selected = startBar || loopRange().from;
        showBarPop(selected, barEls[selected]); return;
      }
      var editButton = t.closest('[data-fb-edit-open]');
      if (editButton) {
        if (editButton.getAttribute('aria-expanded') !== 'true') syncChordEditor(startBar || loopRange().from);
        openTools('arrange', editButton);
        return;
      }
      if (t.closest('[data-fb-edit-restore]')) { saveChordEdit(true); return; }
      if (t.closest('[data-fb-edit-undo]')) { undoChordEdit(); return; }
      if (t.closest('[data-fb-guitar-diagrams]')) {
        opts.measureShapes = !(opts.posInst === 'guitar' && opts.measureShapes && !opts.saxFingers && opts.sheetView === 'lead');
        opts.posInst = opts.engineInst = 'guitar';
        opts.saxFingers = false; opts.sheetView = 'lead';
        syncControls(); refresh(); renderBarPop(); return;
      }
      var keyStep = t.closest('[data-fb-key-step]');
      if (keyStep) { stepKey(Number(keyStep.getAttribute('data-fb-key-step'))); return; }
      var lvl = t.closest('[data-fb-level]');
      if (lvl) { libLevel = lvl.getAttribute('data-fb-level'); renderLibrary(); return; }
      var has = t.closest('button[data-fb-has]');
      if (has) { var hv = has.getAttribute('data-fb-has'); libHas[hv] = !libHas[hv]; renderLibrary(); return; }
      var genre = t.closest('[data-fb-genre]');
      if (genre) { libGenre = genre.getAttribute('data-fb-genre'); renderLibrary(); return; }
      var libView = t.closest('[data-fb-lib-view]');
      if (libView) { opts.libView = libView.getAttribute('data-fb-lib-view'); save(); renderLibrary(); return; }
      var lsort = t.closest('[data-fb-lsort]');
      if (lsort) {
        var col = lsort.getAttribute('data-fb-lsort');
        libListSort = { col: col, dir: libListSort.col === col ? -libListSort.dir : 1 };
        renderLibrary();
        var again = el('[data-fb-lsort="' + col + '"]'); if (again) again.focus();
        return;
      }
      if (t.closest('[data-fb-clear-filters]')) {
        el('[data-collection]').value = collection = '';
        el('[data-rep-grade]').value = libGrade = '';
        el('[data-rep-focus]').value = libFocus = '';
        libQuery = libLevel = libGenre = ''; libHas = { lyrics: false, melody: false };
        var search = el('[data-fb-library-search]'); if (search) { search.value = ''; search.focus(); }
        renderLibrary(); return;
      }
      var catToggle = t.closest('[data-fb-cat-toggle]');
      if (catToggle) {
        var panels = catToggle.closest('.fb-lib-cat').querySelectorAll('.fb-library-subgroup');
        var openThem = Array.prototype.some.call(panels, function (d) { return !d.open; });
        panels.forEach(function (d) { d.open = openThem; });
        return;
      }
      var row = !t.closest('button') && t.closest('[data-row-tune]');
      if (row) { row.querySelector('[data-tune]').click(); return; }
      if (t.closest('[data-fb-surprise]')) {
        var matchingTunes = defaultTunes.filter(raw => libMatches(raw, false));
        var pool = matchingTunes.filter(function (raw) { return raw.id !== opts.tune; });
        if (!pool.length) pool = matchingTunes;
        if (pool.length) {
          root.querySelector('.fb-library-wrap').open = false;
          selectTune(pool[Math.floor(Math.random() * pool.length)].id, true);
        }
        return;
      }
      if (t.closest('[data-fb-print]')) { openHandouts(opts.sheetView); return; }
      if (t.closest('[data-v-step]')) { stepViolin(t.closest('[data-v-step]').dataset.vStep); return; }
      if (t.closest('[data-fb-hear-tab]')) { hearTab(t.closest('[data-fb-hear-tab]')); return; }
      if (t.closest('[data-fb-tricky]')) {
        const indices = view.leftHands.flatMap((h,i) => h.tricky ? [i] : []);
        const index = indices.find(i => view.tab[i].start > Number(pickFocusAt ?? -Infinity) + EPS) ?? indices[0];
        const at = view.tab[index]?.start.toFixed(3), col = at && pickCol(at);
        if (col) {
          focusPickCol(col, false);
          col.scrollIntoView({block:'center',inline:'nearest'});
          showFingerPop(at,true);
        }
        return;
      }
      if (t.closest('[data-fb-plan]') && onPlanClick(t)) return;
      if (t.closest('[data-fb-tab-pick]')) { toggleTabPick(); return; }
      var tabStep = t.closest('[data-fb-tab-step]');
      if (tabStep) { stepTabPosition(Number(tabStep.getAttribute('data-fb-tab-step'))); return; }
      if (t.closest('[data-fb-pin-undo]')) { undoTabPin(); return; }
      var tabOct = t.closest('[data-fb-tab-oct]');
      if (tabOct) { stepTabOctave(Number(tabOct.getAttribute('data-fb-tab-oct'))); return; }
      if (t.closest('[data-fb-pin-clear]')) { clearTabPins(); return; }
      if (onShapePickerClick(t)) return;
      if (t.closest('[data-fb-shapes-reset]')) { resetShapePicks(); return; }
      var vBtn = t.closest('[data-fb-view]');
      if (vBtn) {
        opts.sheetView = vBtn.getAttribute('data-fb-view');
        syncControls();
        renderSheet();
        save();
        return;
      }
      var instBtn = t.closest('[data-engine-inst]');
      if (instBtn) {
        opts.posInst = opts.engineInst = instBtn.getAttribute('data-engine-inst');
        opts.saxFingers = false;
        syncControls();
        showChord(false);
        renderBarPop();
        refresh();
        save();
        return;
      }
      var liveTgl = t.closest('[data-fb-live-toggle]');
      if (liveTgl) {
        opts.showShapes = opts.showShapes === false ? true : false;
        updateLiveShapesToggle();
        save();
        return;
      }
      var tn = t.closest('[data-tune]');
      if (tn && !t.closest('[data-remove-tune], [data-print-tune], [data-share-tune]')) {
        var categoryWrap = tn.closest('.fb-library-group'); if (categoryWrap) categoryWrap.open = false;
        var libWrap = tn.closest('.fb-library-wrap'); if (libWrap) libWrap.open = false;
        selectTune(tn.getAttribute('data-tune'), true);
        return;
      }
      if (t.closest('[data-fb-import-btn]')) {
        var inp = el('[data-fb-import-input]');
        handleImportText(inp ? inp.value : '');
        return;
      }
      if (t.closest('[data-fb-floating-stop]')) { stop(); return; }
      var clickPattern = t.closest('[data-fb-click-pattern]');
      if (clickPattern) {
        opts.click = clickPattern.getAttribute('data-fb-click-pattern');
        if (opts.click !== 'none') opts.clickPrev = opts.click;
        var clickMenu = clickPattern.closest('details'); if (clickMenu) clickMenu.open = false;
        syncControls(); save(); rebuildLiveClicks(); return;
      }
      if (t.closest('[data-fb-click-toggle]')) {
        if (opts.click === 'none') opts.click = opts.clickPrev && opts.clickPrev !== 'none' ? opts.clickPrev : 'all';
        else { opts.clickPrev = opts.click; opts.click = 'none'; }
        syncControls(); save(); rebuildLiveClicks(); return;
      }
      if (t.closest('[data-fb-pause]')) {
        if (P) {
          var rg = loopRange();
          pausedState = { tuneId: tune.id, bar: Math.max(rg.from, Math.min(rg.to, currentPlayBar || startBar || rg.from)) };
          stop({ keepPaused: true });
        } else if (pausedState && pausedState.tuneId === tune.id) {
          var resumeAt = pausedState.bar;
          pausedState = null;
          startBar = resumeAt;
          play(true);
        }
        return;
      }
      if (t.closest('[data-fb-play]')) { if (P) stop(); else { pausedState = null; play(); } return; }
      if (t.closest('[data-fb-export-midi]')) { exportMidi(); return; }
      if (t.closest('[data-fb-share]')) { shareTune(tune && tune.raw); return; }
      if (t.closest('[data-fb-chordplay]')) { playActiveChord(); return; }
      if (t.closest('[data-fb-arpplay]')) { playActiveArpeggio(); return; }
      if (t.closest('[data-fb-progression]')) { playProgression(); return; }
      if (t.closest('[data-fb-tempo-step]')) {
        var v = Math.max(40, Math.min(240, opts.tempo + Number(t.closest('[data-fb-tempo-step]').getAttribute('data-fb-tempo-step'))));
        phraseCoach.cancel();
        reanchor(function () { opts.tempo = v; }); if (P) P.spb = 60 / v;
        el('[data-fb-tempo]').value = v; el('[data-fb-tempo-num]').value = v; save(); return;
      }
      var step = t.closest('[data-fb-chord-step]');
      if (step) { stepChord(Number(step.getAttribute('data-fb-chord-step'))); return; }
      var chip = t.closest('[data-strip-ci]');
      if (chip) { chordSel = Number(chip.getAttribute('data-strip-ci')); showChord(true); return; }
      var alt = t.closest('[data-alt-ci]');
      if (alt) { applyAlternative(Number(alt.getAttribute('data-alt-ci')), alt.getAttribute('data-alt-text')); return; }
      var chg = t.closest('[data-chg-ci]');
      if (chg) { chordSel = Number(chg.getAttribute('data-chg-ci')); showChord(true); return; }
      var ch = t.closest('.fb-chord');
      if (ch) { chordSel = Number(ch.getAttribute('data-ci')); showChord(true); return; }
      if (t.closest('[data-fb-barpop-close]')) { hideBarPop(); return; }
      if (t.closest('[data-fb-barpop-off]')) { opts.barClick = 'off'; hideBarPop(); syncControls(); save(); return; }
      if (ev.scoreNavigation) return;           // a bar: ScoreNavigation's onSelect has it
      if (barPopBar !== null && !t.closest('[data-fb-barpop]')) hideBarPop();
    });
    // The projected diagram is a control. Hover previews it; click, focus or tap exposes
    // the same arrows. Keep the chooser outside the score SVG so it is never clipped.
    var zoomCard = null, zoomTarget = null, zoomFrame = 0, zoomPinned = false, zoomTimer = 0;
    function hideShapeZoom() {
      clearTimeout(zoomTimer);
      if (zoomTarget) zoomTarget.classList.remove('is-zoom-target');
      zoomTarget = null;
      zoomPinned = false;
      if (zoomCard) zoomCard.hidden = true;
    }
    function shapeChoices(shape) {
      var ci = Number(shape.getAttribute('data-fb-shape-ci'));
      if (shape.hasAttribute('data-fb-sax-midi')) {
        var midi = Number(shape.getAttribute('data-fb-sax-midi'));
        var plan = shape.classList.contains('fb-sxb') ? view.bassFingers : view.fingers;
        var f = fingeringOf(midi, '', plan && plan[Number(shape.getAttribute('data-idx'))]);
        return { kind: 'sax', at: f.index, auto: f.auto || 0, count: f.count, label: f.label, detail: f.tip || '', midi: midi };
      }
      var c = view.concertChords[ci];
      if (opts.posInst === 'guitar') {
        var info = shapeListFor(c, ci);
        return { kind: 'guitar', at: Math.max(0, info.list.findIndex(function (x) { return x.id === (info.pickId || info.autoId); })),
          count: info.list.length, label: 'Guitar grip', ci: ci, info: info,
          detail: melodyTopOn() && !info.pickId ? melodyGripDetail(ci) : 'The selected grip is used for this chord throughout the tune.' };
      }
      if (opts.posInst === 'piano') {
        var at = pianoShapeIndex(c), names = ['Suggested voicing', 'Root position', '1st inversion', '2nd inversion', '3rd inversion'];
        return { kind: 'piano', at: at, count: Math.min(5, Q[c.q].iv.length + 1), label: names[at],
          detail: 'The selected inversion is used for this chord throughout the tune.', ci: ci };
      }
      return { kind: 'violin', at: 0, count: 1, label: 'Chord tones', detail: 'First-position tones on the violin.', ci: ci };
    }
    function positionShapeZoom(shape) {
      var r = shape.getBoundingClientRect(), w = zoomCard.offsetWidth, h = zoomCard.offsetHeight;
      zoomCard.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px';
      var preferredTop = r.top - h - 8 >= 8 ? r.top - h - 8 : r.bottom + 8;
      zoomCard.style.top = Math.max(8, Math.min(preferredTop, innerHeight - h - 8)) + 'px';
    }
    function showShapeZoom(shape, pin) {
      var svg = shape.querySelector('svg');
      if (!svg) return hideShapeZoom();
      if (zoomTarget === shape && !pin && zoomCard && !zoomCard.hidden) return;
      clearTimeout(zoomTimer);
      if (!zoomCard) {
        zoomCard = document.createElement('div'); zoomCard.className = 'fb-shape-zoom';
        zoomCard.setAttribute('role', 'group'); zoomCard.setAttribute('aria-label', 'Diagram alternatives');
        zoomCard.addEventListener('pointerenter', function () { clearTimeout(zoomTimer); });
        zoomCard.addEventListener('pointerleave', function () { if (!zoomPinned && !zoomCard.contains(document.activeElement)) hideShapeZoom(); });
        zoomCard.addEventListener('click', function (event) {
          const edit=event.target.closest('[data-edit-voices]');
          if(edit){ hideShapeZoom(); editDiagram(Number(edit.dataset.editVoices)); return; }
          var btn = event.target.closest('[data-fb-shape-step]');
          if (btn) stepProjectedShape(Number(btn.getAttribute('data-fb-shape-step')));
          var alt = event.target.closest('[data-alt-ci]');
          if (alt) {
            var ci = Number(alt.getAttribute('data-alt-ci'));
            applyAlternative(ci, alt.getAttribute('data-alt-text'));
            var again = shapeEls.find(function (x) { return Number(x.getAttribute('data-fb-shape-ci')) === ci; });
            if (again) showShapeZoom(again, true); else hideShapeZoom();
            var first = zoomCard.querySelector('[data-alt-ci]');
            if (first) first.focus({ preventScroll: true });
          }
        });
        document.body.appendChild(zoomCard);
      }
      if (zoomTarget) zoomTarget.classList.remove('is-zoom-target');
      zoomTarget = shape; zoomPinned = zoomPinned || !!pin;
      shape.classList.add('is-zoom-target');
      var choice = shapeChoices(shape), label = shape.querySelector('strong'), big = svg.cloneNode(true);
      const editable=['piano','guitar'].includes(choice.kind);
      if(editable && opts.diagramEdits[diagramKey(choice.ci)]) {
        choice.count=1; choice.at=0; choice.label='Custom'; choice.detail='Reset this diagram to use automatic shapes again.';
      }
      big.removeAttribute('style'); big.removeAttribute('width'); big.removeAttribute('height'); big.setAttribute('aria-hidden', 'true');
      zoomCard.innerHTML = '<strong>' + MN.escape(label ? label.textContent : shape.getAttribute('aria-label').split(',')[0]) + '</strong>' +
        '<div class="fb-shape-zoom-art"></div><div class="fb-shape-zoom-nav">' +
        '<button type="button" data-fb-shape-step="-1" aria-label="Previous ' + choice.kind + ' shape"' + (choice.count < 2 ? ' disabled' : '') + '>‹</button>' +
        '<span role="status">' + MN.escape(choice.label + ' · ' + (choice.at + 1) + ' of ' + choice.count) + '</span>' +
        '<button type="button" data-fb-shape-step="1" aria-label="Next ' + choice.kind + ' shape"' + (choice.count < 2 ? ' disabled' : '') + '>›</button></div>' +
        '<p>' + MN.escape(choice.detail) + '</p>' + (editable?'<button class="fb-edit-voices" data-edit-voices="'+choice.ci+'">Edit voices &amp; intervals</button>':'') + zoomAlternatives(shape);
      zoomCard.querySelector('.fb-shape-zoom-art').appendChild(big);
      var box = svg.viewBox.baseVal;
      var cardWidth = Math.min(310, Math.max(210, innerWidth * .35, box.width * 3.2));
      zoomCard.style.width = cardWidth + 'px';
      big.style.setProperty('width', Math.min(cardWidth - 28, box.width * Math.min(3.2, 250 / box.height)) + 'px', 'important');
      big.style.setProperty('height', 'auto', 'important');
      zoomCard.hidden = false;
      positionShapeZoom(shape);
    }
    // Under a chord diagram: the same "other chords that fit" as the bar popover, as a compact list.
    function zoomAlternatives(shape) {
      var ci = shape.hasAttribute('data-fb-shape-ci') ? Number(shape.getAttribute('data-fb-shape-ci')) : -1;
      if (ci < 0 || !view || !view.concertChords[ci] || view.concertChords[ci].bar < 1) return '';
      var alts = chordAlternatives(ci), ideas = reharmIdeas(ci).slice(0, 4);
      if (!alts.length && !ideas.length) return '';
      return (ideas.length ? '<div class="fb-zoom-alts"><p>Reharmonize it</p>' + ideas.map(function (a) {
        return '<button type="button" class="fb-zoom-alt has-melody" data-alt-ci="' + ci + '" data-alt-text="' + MN.escape(a.text) + '" title="' + MN.escape(a.why) + '">' + MN.escape(a.name) + '</button>';
      }).join('') + '</div>' : '') + (!alts.length ? '' : '<div class="fb-zoom-alts"><p>Try another chord here</p>' + alts.map(function (a) {
        var tag = a.hasMelody ? (melodyTopOn() && a.grip && !a.grip.melodyMissed ? '♪ on top' : '♪ fits') : '';
        return '<button type="button" class="fb-zoom-alt' + (a.hasMelody ? ' has-melody' : '') + '" data-alt-ci="' + ci + '" data-alt-text="' + MN.escape(a.text) + '" title="' + MN.escape(a.why + (a.hasMelody ? '; holds the melody note' : '; does not hold the melody note')) + '">' +
          MN.escape(a.name) + (tag ? ' <em>' + tag + '</em>' : '') + '</button>';
      }).join('') + '</div>');
    }
    function stepProjectedShape(dir) {
      if (!zoomTarget) return;
      var index = shapeEls.indexOf(zoomTarget), choice = shapeChoices(zoomTarget);
      var focusedArrow = zoomCard && zoomCard.contains(document.activeElement);
      if (choice.count < 2) return;
      var next = (choice.at + dir + choice.count) % choice.count;
      if (choice.kind === 'guitar') {
        var c = view.concertChords[choice.ci], picked = choice.info.list[next];
        setPick(c, picked.id); strumShape(picked.frets);
        showChord(false); renderBarPop(); save();
      } else if (choice.kind === 'piano') {
        var chord = view.concertChords[choice.ci], mine = tuneChoices('pianoShapes');
        delete mine[savedName(mine, chord)];
        if (next) mine[chordName(chord)] = next;
        if (view.pianoLine) { opts.voicing='smooth'; syncControls(); refresh(); }
        else planVoicings();
        showChord(false); renderBarPop(); save(); respin();
      } else if (choice.kind === 'sax') {
        var picks = tuneChoices('saxShapes');
        if (next !== choice.auto) picks[fingerKey(choice.midi)] = next; else delete picks[fingerKey(choice.midi)];
        save();
      }
      renderSheet();
      var again = shapeEls[index];
      if (again) {
        showShapeZoom(again, true);
        if (focusedArrow) zoomCard.querySelector('[data-fb-shape-step="' + dir + '"]').focus({ preventScroll: true });
        else again.focus({ preventScroll: true });
      }
    }
    sheetEl.addEventListener('click', function (ev) {
      var shape = ev.target.closest && ev.target.closest('.fb-measure-shape');
      if (!shape) return;
      ev.preventDefault(); ev.stopPropagation();
      showShapeZoom(shape, true);
      shape.focus({ preventScroll: true });
    }, true);
    sheetEl.addEventListener('fakebook:before-render', hideShapeZoom);
    sheetEl.addEventListener('click', function (ev) {
      const label=ev.target.closest?.('.fb-vlabel');
      if (!label || !view.violin || !opts.vBoard) return;
      const index=Number(label.closest('.fb-n').dataset.idx);
      if (!view.violin.byIndex[index]) return;
      ev.stopPropagation();
      violinCursorAt(index);
      stepViolin(0);
    },true);
    // ---- Choose fingerings: click a tab column (or Enter on it) for its chooser; arrows walk the tab.
    sheetEl.addEventListener('click', function (ev) {
      var col = ev.target.closest && ev.target.closest('.fb-tn-pick');
      if (!col) return;
      ev.preventDefault(); ev.stopPropagation();
      var at = col.getAttribute('data-tab-at');
      focusPickCol(col, false);
      if (fingerAt === at) hideFingerPop(false); else showFingerPop(at, false);
    }, true);
    // However a column gets focus, it becomes the tab's one tab stop and the beat the keys act on.
    sheetEl.addEventListener('focusin', function (ev) {
      var col = ev.target.closest && ev.target.closest('.fb-tn-pick');
      if (!col || col.getAttribute('tabindex') === '0') return;
      sheetEl.querySelectorAll('.fb-tn-pick[tabindex="0"]').forEach(function (n) { n.setAttribute('tabindex', '-1'); });
      col.setAttribute('tabindex', '0');
      pickFocusAt = col.getAttribute('data-tab-at');
    });
    sheetEl.addEventListener('keydown', function (ev) {
      var col = ev.target.closest && ev.target.closest('.fb-tn-pick');
      if (!col || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var at = col.getAttribute('data-tab-at'), k = ev.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') {
        var cols = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-tn-pick')), i = cols.indexOf(col);
        var to = cols[k === 'Home' ? 0 : k === 'End' ? cols.length - 1 : i + (k === 'ArrowLeft' ? -1 : 1)];
        if (to) focusPickCol(to, true);
      }
      else if (k === 'Enter' || k === ' ') showFingerPop(at, true);
      else if ((k === 'ArrowUp' || k === 'ArrowDown') && ev.shiftKey) octaveTabPin(at, k === 'ArrowUp' ? 1 : -1);
      else if (k === 'ArrowUp' || k === 'ArrowDown') cycleTabPin(at, k === 'ArrowUp' ? 1 : -1);
      else if (k === 'Delete' || k === 'Backspace') { if (tabPinAt(at)) { pickRefocus = 'col'; setTabPin(at, null); } else tabStatus(beatLabel(Number(at)) + ' is not one of your picks.'); }
      else if (k === 'Escape' && fingerAt) hideFingerPop(true);
      else return;
      ev.preventDefault(); ev.stopPropagation();
    });
    var fingerPop = el('[data-fb-fingerpop]');
    if (fingerPop) {
      fingerPop.addEventListener('click', function (ev) {
        var t = ev.target, b;
        ev.stopPropagation();
        if ((b = t.closest('[data-fb-finger-opt]'))) { var c = fingerList[Number(b.getAttribute('data-fb-finger-opt'))]; if (c) { pickRefocus = 'opt'; setTabPin(fingerAt, c.c.f, undefined, c.oct); } return; }
        if (t.closest('[data-fb-finger-close]')) { hideFingerPop(true); return; }
        if (t.closest('[data-fb-finger-auto]')) { pickRefocus = 'opt'; setTabPin(fingerAt, null); return; }
        if ((b = t.closest('[data-fb-finger-step]'))) stepFinger(Number(b.getAttribute('data-fb-finger-step')));
      });
      fingerPop.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); hideFingerPop(true); return; }
        var opt = ev.target.closest('[data-fb-finger-opt]');
        if (!opt || !/^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(ev.key)) { ev.stopPropagation(); return; }
        var all = Array.prototype.slice.call(fingerPop.querySelectorAll('[data-fb-finger-opt]')), i = all.indexOf(opt);
        var to = all[ev.key === 'Home' ? 0 : ev.key === 'End' ? all.length - 1 : i + (/Left|Up/.test(ev.key) ? -1 : 1)];
        ev.preventDefault(); ev.stopPropagation();
        if (!to) return;
        opt.setAttribute('tabindex', '-1'); to.setAttribute('tabindex', '0'); to.focus();
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && fingerAt) hideFingerPop(true);
    });
    document.addEventListener('pointerdown', function (ev) {
      if (fingerAt && fingerPop && !fingerPop.contains(ev.target) && !(ev.target.closest && ev.target.closest('.fb-tn-pick'))) hideFingerPop(false);
    });
    sheetEl.addEventListener('focusin', function (ev) {
      var shape = ev.target.closest && ev.target.closest('.fb-measure-shape');
      if (shape) showShapeZoom(shape, true);
    });
    sheetEl.addEventListener('keydown', function (ev) {
      var shape = ev.target.closest && ev.target.closest('.fb-measure-shape');
      if (!shape) return;
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); showShapeZoom(shape, true); stepProjectedShape(ev.key === 'ArrowLeft' ? -1 : 1); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); showShapeZoom(shape, true); zoomCard?.querySelector('[data-edit-voices]')?.focus(); }
      else if (ev.key === 'Escape') { hideShapeZoom(); shape.focus({ preventScroll: true }); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') el('.fb-bar-actions').hidden = true;
      if (ev.key === 'Escape' && zoomTarget) hideShapeZoom();
    });
    document.addEventListener('pointerdown', function (ev) {
      if (zoomTarget && !zoomTarget.contains(ev.target) && !(zoomCard && zoomCard.contains(ev.target))) hideShapeZoom();
    });
    sheetEl.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch' || zoomFrame || zoomPinned) return;
      var x = ev.clientX, y = ev.clientY;
      zoomFrame = requestAnimationFrame(function () {
        zoomFrame = 0;
        var hit = null;
        for (var i = 0; i < shapeEls.length && !hit; i++) {
          var r = shapeEls[i].getBoundingClientRect();
          if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && shapeEls[i].querySelector('svg')) hit = shapeEls[i];
        }
        // A diagram already drawn this big gains nothing from the card, which would only cover the music.
        if (hit && hit.querySelector('svg').getBoundingClientRect().width < 170) showShapeZoom(hit, false); else if (!zoomCard || !zoomCard.matches(':hover')) hideShapeZoom();
      });
    });
    sheetEl.addEventListener('pointerleave', function () { if (!zoomPinned) zoomTimer = setTimeout(function () { if (!zoomCard || !zoomCard.matches(':hover')) hideShapeZoom(); }, 180); });
    addEventListener('scroll', function () { if (!zoomPinned) hideShapeZoom(); }, true);
    // Tune picker keys: "/" opens the picker and jumps to search, Enter plays the first
    // match, and the arrows move between tunes (up/down by row in the card grid).
    var libWrap = root.querySelector('.fb-library-wrap'), libSearch = el('[data-fb-library-search]');
    function libTuneButtons() {
      return Array.from(root.querySelectorAll('[data-fb-library] [data-tune]')).filter(function (b) { return b.offsetParent; });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.defaultPrevented || ev.isComposing || ev.repeat || document.querySelector('dialog[open]')) return;
      if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey || !libWrap || !libSearch) return;
      var a = document.activeElement;
      if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      if (!root.isConnected || !root.getClientRects().length) return;
      ev.preventDefault();
      libWrap.open = true;
      libSearch.focus();
      libSearch.select();
    });
    if (libSearch) libSearch.addEventListener('keydown', function (ev) {
      if (ev.defaultPrevented || ev.isComposing || ev.repeat) return;
      if (ev.key === 'Enter') {
        var first = libTuneButtons().filter(function (b) { return !b.classList.contains('fb-recent-chip'); })[0];
        if (first) { ev.preventDefault(); first.click(); }
      } else if (ev.key === 'ArrowDown') {
        var list = libTuneButtons();
        if (list.length) { ev.preventDefault(); list[0].focus(); }
      } else if (ev.key === 'Escape' && libSearch.value) {
        ev.preventDefault(); libSearch.value = ''; libQuery = ''; renderLibrary();
      }
    });
    el('[data-fb-library]').addEventListener('toggle', function (ev) {
      var d = ev.target;
      if (!d.matches || !d.matches('.fb-library-subgroup')) return;
      var key = d.getAttribute('data-group-key');
      if (libFiltering) { syncCatToggles(); return; }
      if (d.open) libOpenGroups.add(key); else libOpenGroups.delete(key);
      syncCatToggles();
    }, true);
    el('[data-fb-library]').addEventListener('keydown', function (ev) {
      var cur = ev.target.closest && ev.target.closest('[data-tune]');
      if (!cur || !/^Arrow(Up|Down|Left|Right)$/.test(ev.key)) return;
      var list = libTuneButtons(), i = list.indexOf(cur), next = null;
      if (ev.key === 'ArrowRight') next = list[i + 1];
      else if (ev.key === 'ArrowLeft') next = list[i - 1];
      else {
        var r = cur.getBoundingClientRect(), down = ev.key === 'ArrowDown', best = Infinity;
        list.forEach(function (b) {
          var q = b.getBoundingClientRect(), dy = down ? q.top - r.top : r.top - q.top;
          if (dy < 4) return;
          var score = dy * 1000 + Math.abs(q.left - r.left);
          if (score < best) { best = score; next = b; }
        });
        if (!next && !down && libSearch) next = libSearch;
      }
      if (next) { ev.preventDefault(); next.focus(); next.scrollIntoView({ block: 'nearest' }); }
    });
    var importInp = el('[data-fb-import-input]');
    if (importInp) {
      importInp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleImportText(importInp.value);
        }
      });
    }
    var gotoImport = el('[data-fb-goto-import]');
    if (gotoImport) {
      gotoImport.addEventListener('click', function () {
        var card = el('[data-fb-import-card]');
        if (!card) return;
        root.querySelector('.fb-library-wrap').open = false;
        card.open = true;
        var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        card.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        // Focusing the paste box pops the on-screen keyboard on iPad/iPhone, and most imports are
        // file picks, not typing. Touch devices land on the card's summary; mice keep the paste box.
        var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
        var target = touch ? card.querySelector('summary') : card.querySelector('[data-fb-import-input]');
        if (target) target.focus({ preventScroll: true });
      });
    }
    var fileInp = el('[data-fb-import-file]');
    if (fileInp) {
      fileInp.addEventListener('change', function () {
        var file = fileInp.files && fileInp.files[0];
        if (!file) return;
        importFile(file);
        fileInp.value = '';
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && barPopBar !== null) { hideBarPop(); ev.stopImmediatePropagation(); }
    }, true);
    root.addEventListener('keydown', function (ev) {
      // Arrow keys walk through the chords from the strip or the step buttons.
      if (ev.target.closest && ev.target.closest('[data-fb-chord-strip], [data-fb-chord-step]') &&
          (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'Home' || ev.key === 'End')) {
        ev.preventDefault();
        if (ev.key === 'Home') { chordSel = 0; showChord(true); }
        else if (ev.key === 'End') { chordSel = view.concertChords.length - 1; showChord(true); }
        else stepChord(ev.key === 'ArrowLeft' ? -1 : 1);
        if (ev.target.closest('[data-fb-chord-strip]')) {
          var focusChip = el('[data-strip-ci="' + chordSel + '"]');
          if (focusChip) focusChip.focus({ preventScroll: true });
        }
        return;
      }
      // In a shape card the arrow keys flip through that chord's shapes.
      var spDia = ev.target.closest && ev.target.closest('[data-sp-hear]');
      if (spDia && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
        ev.preventDefault();
        var spBtn = spDia.closest('[data-sp-card]').querySelector('[data-sp-step="' + (ev.key === 'ArrowLeft' ? -1 : 1) + '"]');
        if (spBtn && !spBtn.disabled) spBtn.click();
        return;
      }
      var ch = ev.target.closest && ev.target.closest('.fb-chord');
      if (ch && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); chordSel = Number(ch.getAttribute('data-ci')); showChord(true); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== ' ' || ev.defaultPrevented || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (document.querySelector('dialog[open]') || (ev.target !== document.body && !root.contains(ev.target))) return;
      if (ev.target.closest('input, select, textarea, button, summary, a, [contenteditable], [role="button"], [role="slider"], [role="tab"], [role="checkbox"]')) return;
      var r = root.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      ev.preventDefault(); if (ev.repeat) return; if (P) stop(); else play();
    });
    // Bars are background rects under the notes, so find them by position, not by the element hit.
    var drag = null;
    function barAt(x, y) {
      for (var k in barEls) {
        var r = barEls[k].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return barEls[k];
      }
      return null;
    }
    sheetEl.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'touch' || ev.button !== 0 || ev.shiftKey) return;
      if (ev.target.closest && ev.target.closest('.fb-note-hit, .fb-chord, .fb-measure-shape, .fb-tn-pick')) return;
      var bar = barAt(ev.clientX, ev.clientY);
      if (bar && barOf(bar)) drag = { from: barOf(bar), to: barOf(bar), moved: false };
    });
    sheetEl.addEventListener('pointermove', function (ev) {
      if (!drag || !(ev.buttons & 1)) return;
      var bar = barAt(ev.clientX, ev.clientY);
      if (!bar || !barOf(bar) || barOf(bar) === drag.to) return;
      drag.to = barOf(bar); drag.moved = true;
      var lo = Math.min(drag.from, drag.to), hi = Math.max(drag.from, drag.to);
      Object.keys(barEls).forEach(function (k) { barEls[k].classList.toggle('in-loop', Number(k) >= lo && Number(k) <= hi); });
      ev.preventDefault();
    });
    addEventListener('pointerup', function () {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.moved) return;
      stop(); hideBarPop();
      phraseCoach.reset();
      opts.from = Math.max(1, Math.min(d.from, d.to)); opts.to = Math.max(d.from, d.to); opts.loop = true; startBar = 0;
      syncControls(); paintLoop(); save();
      el('[data-fb-live]').textContent = 'Loop set: bars ' + opts.from + ' to ' + opts.to + '. Press Play.';
      // The click that ends a drag must not also pick a start bar.
      var swallow = function (e) { e.stopImmediatePropagation(); e.preventDefault(); };
      sheetEl.addEventListener('click', swallow, true);
      setTimeout(function () { sheetEl.removeEventListener('click', swallow, true); }, 0);
    });
    var lastW = 0, rt = 0;
    new ResizeObserver(function () {
      var w = sheetEl.clientWidth;
      if (Math.abs(w - lastW) < 8) return;
      lastW = w;
      clearTimeout(rt);
      rt = setTimeout(function () {
        // Original Arrangement observes its own width and keeps its own zoom.
        if (sheetEl.classList.contains('fb-arrangement')) return;
        // Keep a manually scrolled passage in view when the system breaks change.
        const editing=document.body.classList.contains('fb-dock-open');
        let anchor=null;
        if(editing && previewTarget==null && previewCard.scrollTop>0){
          const top=previewCard.getBoundingClientRect().top;
          const bars=Object.values(barEls);
          let low=0, high=bars.length;
          while(low<high){
            const mid=(low+high)>>1;
            if(bars[mid].getBoundingClientRect().bottom<=top)low=mid+1;
            else high=mid;
          }
          if(bars[low])anchor=barOf(bars[low]);
        }
        renderSheet();
        if(anchor!=null && barEls[anchor]){
          previewCard.scrollTop+=barEls[anchor].getBoundingClientRect().top-previewCard.getBoundingClientRect().top-8;
        }
      }, 120);
    }).observe(sheetEl);
    el('[data-fb-reset-loop]').addEventListener('click', function () { startBar = 0; opts.from = 1; opts.to = tune.bars; syncControls(); paintLoop(); save(); respin(); });
  }

  function initSongComposer() {
    var panel = el('[data-fb-compose-panel]');
    var openBtn = el('[data-fb-compose-open]');
    if (!panel || !openBtn) return;
    var barsWrap = el('[data-fb-compose-bars]');
    var paletteWrap = el('[data-fb-compose-palette]');
    var keySel = el('[data-fb-compose-key]');
    var modeSel = el('[data-fb-compose-mode]');
    var meterSel = el('[data-fb-compose-meter]');
    var styleSel = el('[data-fb-compose-style]');
    var tempoIn = el('[data-fb-compose-tempo]');
    var titleIn = el('[data-fb-compose-title]');
    var composerIn = el('[data-fb-compose-composer]');
    var statusOut = el('[data-fb-compose-status]');
    var draftBars = [
      { chords: 'C', melody: '' },
      { chords: 'Am', melody: '' },
      { chords: 'F', melody: '' },
      { chords: 'G7', melody: '' }
    ];
    var focusedBar = 0;

    function fillKeys() {
      var list = modeSel.value === 'minor' ? MINOR_KEYS : MAJOR_KEYS;
      var cur = keySel.value;
      keySel.innerHTML = list.map(function (k) {
        return '<option value="' + k + '">' + k.replace('b', '♭').replace('#', '♯') + (modeSel.value === 'minor' ? ' minor' : ' major') + '</option>';
      }).join('');
      keySel.value = list.indexOf(cur) >= 0 ? cur : list[0];
    }
    function renderPalette() {
      if (!paletteWrap) return;
      var kObj = parseKey(keySel.value, modeSel.value === 'minor');
      var sig = keySig(kObj);
      var steps = modeSel.value === 'minor'
        ? [[0, 'i', 'm'], [1, 'ii°', 'dim'], [2, 'III', ''], [3, 'iv', 'm'], [4, 'V7', '7'], [5, 'VI', ''], [6, 'VII', '']]
        : [[0, 'I', ''], [1, 'ii', 'm'], [2, 'iii', 'm'], [3, 'IV', ''], [4, 'V7', '7'], [5, 'vi', 'm'], [6, 'vii°', 'dim']];
      var html = steps.map(function (st) {
        var ltr = mod(kObj.l + st[0], 7);
        var acc = keyAcc(sig, ltr);
        var rootTxt = LETTERS[ltr] + ACC[acc] + st[2];
        var rawTok = LETTERS[ltr] + (acc > 0 ? '#' : acc < 0 ? 'b' : '') + st[2];
        return '<button type="button" class="fb-btn fb-btn-small" data-fb-palette-chord="' + MN.escape(rawTok) + '"><small>' + MN.escape(st[1]) + '</small> ' + MN.escape(rootTxt) + '</button>';
      }).join('');
      paletteWrap.innerHTML = html;
    }
    function renderBars() {
      barsWrap.innerHTML = draftBars.map(function (b, i) {
        return '<div class="fb-compose-bar" data-cbar-idx="' + i + '">' +
          '<span class="fb-compose-barnum">Bar ' + (i + 1) + '</span>' +
          '<label class="fb-sr" for="fbComposeChord' + i + '">Bar ' + (i + 1) + ' chords</label>' +
          '<input id="fbComposeChord' + i + '" type="text" data-cbar-chords="' + i + '" value="' + MN.escape(b.chords) + '" placeholder="C G7" />' +
          '<label class="fb-sr" for="fbComposeMel' + i + '">Bar ' + (i + 1) + ' melody (optional)</label>' +
          '<input id="fbComposeMel' + i + '" type="text" data-cbar-mel="' + i + '" value="' + MN.escape(b.melody) + '" placeholder="Melody optional (e.g. C4q D4q E4h)" />' +
          '</div>';
      }).join('');
    }
    fillKeys();
    renderPalette();
    renderBars();

    function setOpen(on) {
      panel.hidden = !on;
      openBtn.setAttribute('aria-expanded', String(on));
      if (on) {
        // The button lives in the tune picker; close it so the composer is what you see.
        var lib = root.querySelector('.fb-library-wrap');
        if (lib) lib.open = false;
        renderPalette(); renderBars();
        titleIn.focus({ preventScroll: true });
        // Scroll once the closed picker has reflowed, or the jump overshoots by its height.
        requestAnimationFrame(function () {
          var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
          panel.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        });
      }
    }
    openBtn.addEventListener('click', function () { setOpen(panel.hidden); });
    el('[data-fb-compose-close]').addEventListener('click', function () {
      setOpen(false);
      var summary = root.querySelector('.fb-library-wrap > summary');
      (summary || openBtn).focus();
    });
    modeSel.addEventListener('change', function () { fillKeys(); renderPalette(); });
    keySel.addEventListener('change', renderPalette);
    paletteWrap.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-fb-palette-chord]');
      if (!btn) return;
      var tok = btn.getAttribute('data-fb-palette-chord');
      var row = draftBars[focusedBar] || draftBars[0];
      var input = barsWrap.querySelector('[data-cbar-chords="' + focusedBar + '"]');
      var cur = (row.chords || '').trim();
      row.chords = cur && cur.split(/\s+/).length < 4 ? cur + ' ' + tok : tok;
      if (input) input.value = row.chords;
    });
    barsWrap.addEventListener('focusin', function (ev) {
      var row = ev.target.closest('[data-cbar-idx]');
      if (row) focusedBar = Number(row.getAttribute('data-cbar-idx')) || 0;
    });
    barsWrap.addEventListener('input', function (ev) {
      var cIdx = ev.target.getAttribute('data-cbar-chords');
      if (cIdx !== null) draftBars[Number(cIdx)].chords = ev.target.value;
      var mIdx = ev.target.getAttribute('data-cbar-mel');
      if (mIdx !== null) draftBars[Number(mIdx)].melody = ev.target.value;
      statusOut.textContent = '';
    });
    el('[data-fb-compose-addbar]').addEventListener('click', function () {
      if (draftBars.length >= 32) { statusOut.textContent = 'Keep composed charts at 32 bars or fewer.'; return; }
      var last = draftBars[draftBars.length - 1];
      draftBars.push({ chords: (last && last.chords) || 'C', melody: '' });
      focusedBar = draftBars.length - 1;
      renderBars();
    });
    el('[data-fb-compose-delbar]').addEventListener('click', function () {
      if (draftBars.length <= 1) { statusOut.textContent = 'Keep at least 1 bar.'; return; }
      draftBars.pop();
      focusedBar = Math.min(focusedBar, draftBars.length - 1);
      renderBars();
    });
    el('[data-fb-compose-from-tune]').addEventListener('click', function () {
      if (!tune) return;
      titleIn.value = (tune.raw.title || 'My song') + ' (Remix)';
      composerIn.value = tune.raw.composer || 'Student composer';
      modeSel.value = tune.key.minor ? 'minor' : 'major';
      fillKeys();
      keySel.value = chordEditText(noteName(view.writtenKey));
      renderPalette();
      meterSel.value = tune.meter.join('/');
      tempoIn.value = String(opts.tempo || tune.raw.tempo || 110);
      styleSel.value = opts.style || tune.raw.band || 'swing';
      draftBars = [];
      for (var bi = 1; bi <= Math.min(16, tune.bars); bi++) {
        var barChords = view.writtenChords.filter(function (c) { return c.bar === bi; }).map(function (c) { return chordEditText(chordName(c)); }).join(' ');
        draftBars.push({ chords: barChords || keySel.value, melody: '' });
      }
      focusedBar = 0;
      renderBars();
      statusOut.textContent = 'Loaded chord template from ' + tune.raw.title + '.';
    });
    el('[data-fb-compose-save]').addEventListener('click', function () {
      try {
        var mParts = (meterSel.value || '4/4').split('/').map(Number);
        var M = mParts[0] * 4 / mParts[1];
        var tempo = Math.max(40, Math.min(240, Number(tempoIn.value) || 110));
        var fallbackChord = keySel.value + (modeSel.value === 'minor' ? 'm' : '');
        var prevChord = fallbackChord;
        var chordList = draftBars.map(function (b) {
          var txt = chordEditText(b.chords || '');
          if (txt) { prevChord = txt.split(/\s+/).pop().split(':')[0]; return txt; }
          return prevChord;
        });
        var restBar = restBarFor(M);
        var hasCustomMelody = draftBars.some(function (b) { return (b.melody || '').trim().length > 0; });
        var melodyStr = draftBars.map(function (b) { return (b.melody || '').trim() || restBar; }).join(' | ');
        var band = styleSel.value || (mParts[0] === 6 && mParts[1] === 8 ? 'jig' : mParts[0] === 3 ? 'waltz' : 'swing');
        var raw = {
          id: 'compose-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          title: (titleIn.value || '').trim() || 'Untitled composition',
          composer: (composerIn.value || '').trim() || 'Student composer',
          year: 'Original song',
          key: keySel.value || 'C',
          mode: modeSel.value === 'minor' ? 'minor' : 'major',
          meter: mParts,
          tempo: tempo,
          band: band,
          feel: (STYLES[band] && STYLES[band].feel) || 'straight',
          style: (STYLES[band] && STYLES[band].label) || 'Composition',
          level: 'Student song',
          pickup: 0,
          bars: draftBars.length,
          melody: melodyStr,
          chords: chordList.join(' | '),
          chordsOnly: !hasCustomMelody,
          imported: true,
          about: draftBars.length + '-bar original composition written in Fake Book.',
          source: 'Written in Fake Book (browser-local).'
        };
        window.FakeBook.saveTranscription(raw);
        setOpen(false);
      } catch (err) {
        statusOut.textContent = err.message || 'Check your chord names or melody tokens.';
      }
    });
  }

  function consumeSongHandoff() {
    if (!/handoff=1/.test(location.hash)) return false;
    var rawJson = null;
    try { rawJson = localStorage.getItem('classroomos:song-handoff:v1'); } catch (_e) {}
    if (!rawJson) return false;
    try { localStorage.removeItem('classroomos:song-handoff:v1'); } catch (_e) {}
    try {
      var spec = JSON.parse(rawJson);
      var meter = Array.isArray(spec.meter) && spec.meter.length === 2 ? spec.meter.map(Number) : [4, 4];
      var M = meter[0] * 4 / meter[1];
      var chordsArr = Array.isArray(spec.chords) ? spec.chords : String(spec.chords || 'C').split('|').map(function (s) { return s.trim(); });
      if (!chordsArr.length) chordsArr = ['C'];
      var barsCount = Math.max(1, Number(spec.bars) || chordsArr.length);
      var restBar = restBarFor(M);
      var melArr = Array.isArray(spec.melody) ? spec.melody : (typeof spec.melody === 'string' && spec.melody.trim() ? spec.melody.split('|').map(function (s) { return s.trim(); }) : null);
      var melodyStr = melArr ? melArr.join(' | ') : new Array(barsCount).fill(restBar).join(' | ');
      var band = mapBandStyle(spec.style || 'rock', meter);
      var raw = {
        id: 'handoff-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: spec.title || 'Music Lab Idea',
        composer: spec.composer || 'Theory & Instrument Lab',
        year: 'From Theory Lab',
        key: spec.key || 'C',
        mode: spec.mode === 'minor' ? 'minor' : 'major',
        meter: meter,
        tempo: Math.max(40, Math.min(240, Number(spec.tempo) || 100)),
        band: band,
        feel: (STYLES[band] && STYLES[band].feel) || 'straight',
        style: spec.style || (STYLES[band] && STYLES[band].label) || 'Song sketch',
        level: 'Imported',
        pickup: 0,
        bars: barsCount,
        melody: melodyStr,
        chords: chordsArr.map(function (c) { return chordEditText(String(c || 'C')); }).join(' | '),
        chordsOnly: !melArr,
        imported: true,
        about: 'Sent from ' + (spec.from || 'Music Theory Lab') + ' for play-along, arrangement and exploration.',
        source: 'Sent from ' + (spec.from || 'Music Theory Lab') + ' (browser-local).'
      };
      parseTune(raw);
      importedTunes.push(raw);
      saveImports();
      tunes = defaultTunes.concat(importedTunes);
      renderLibrary();
      selectTune(raw.id, true);
      importFeedback('Loaded “' + raw.title + '” from ' + (spec.from || 'Music Theory Lab') + '.', false);
      return true;
    } catch (_err) {
      return false;
    }
  }

  /* ======================================================= share links */
  // Imports live only in this browser (IndexedDB), so a #tune=import-… link opens nothing anywhere else.
  // Share puts the song itself in the link (src/fake-book/share.mjs); opening one adds it to the reader's imports.
  function shareNotice(msg, tone, link) {
    var n = el('[data-fb-share-notice]');
    if (!n) return;
    n.textContent = '';
    n.hidden = !msg;
    n.className = 'fb-share-notice' + (tone ? ' is-' + tone : '');
    if (!msg) return;
    var text = document.createElement('p');
    text.textContent = msg;
    n.appendChild(text);
    if (link) {
      var field = document.createElement('input');
      field.type = 'text'; field.readOnly = true; field.value = link; field.className = 'fb-share-link';
      field.setAttribute('aria-label', 'Share link');
      field.addEventListener('focus', function () { field.select(); });
      n.appendChild(field);
    }
    var close = document.createElement('button');
    close.type = 'button'; close.className = 'fb-share-close'; close.textContent = '✕';
    close.setAttribute('aria-label', 'Dismiss this message');
    close.addEventListener('click', function () { n.hidden = true; });
    n.appendChild(close);
  }
  // The Mac app (software/fake-book-studio) names the website's copy, which opens for anyone.
  function pageLink() { return window.FakeBookHost ? window.FakeBookHost.page : location.href.split('#')[0]; }
  function deliverLink(link, about) {
    var copy = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(link) : Promise.reject(new Error('no clipboard'));
    copy.then(function () { shareNotice('Link copied. ' + about, 'success', link); },
      function () { shareNotice('Copy this link. ' + about, 'success', link); });
  }
  function shareTune(raw) {
    if (!raw) return;
    if (!raw.imported) {
      deliverLink(pageLink() + '#tune=' + raw.id, '“' + raw.title + '” is in everyone’s Fake Book, so the link opens it directly.');
      return;
    }
    shareNotice('Making a share link for “' + raw.title + '”…', '');
    var options = sharePayloads(raw), i = 0;
    (function next() {
      if (i >= options.length) {
        shareNotice('“' + raw.title + '” is too long to fit in a link. Send the original file instead: they can open it with Import a song.', 'error');
        return;
      }
      var option = options[i++];
      encodeShare(option.payload).then(function (code) {
        var link = pageLink() + '#' + SHARE_PARAM + '=' + code;
        if (link.length > MAX_SHARE_LINK) { next(); return; }
        deliverLink(link, 'Anyone who opens it gets “' + raw.title + '” added to their own imports.' + (option.notes.length ? ' ' + option.notes.join(' ') : ''));
      }).catch(function (err) { shareNotice('Could not make a share link: ' + err.message, 'error'); });
    })();
  }
  function replaceTuneHash(id) {
    if (history.replaceState) history.replaceState(null, '', '#tune=' + id);
  }
  // Open a #share=… link: reuse the import it made before, or add it to this browser's imports.
  function receiveShare(code) {
    shareNotice('Opening the shared song…', '');
    return decodeShare(code).then(function (payload) {
      var key = shareKey(payload);
      var have = importedTunes.filter(function (r) { return r.shareKey === key; });
      var pick = function (list) {
        var part = payload.k === 'x' && Number(payload.part) > 1 ? list.filter(function (r) { return / · Part (\d+)$/.exec(r.title) && Number(/ · Part (\d+)$/.exec(r.title)[1]) === Number(payload.part); })[0] : null;
        return part || list[0];
      };
      if (have.length) {
        var again = pick(have);
        selectTune(again.id, true);
        replaceTuneHash(again.id);
        shareNotice('“' + again.title + '” is already in your imports from this link, so it opened from there.', 'success');
        return;
      }
      var raws;
      if (payload.k === 'x') {
        if (!MX) throw new Error('The MusicXML reader is not available. Please refresh the page.');
        if (typeof payload.x !== 'string' || !payload.x) throw new Error('The shared score is empty.');
        var title = cleanScoreTitle(payload) || 'Shared score';
        raws = [].concat(MX.parseAll(payload.x, { score: true })).map(function (song) {
          var r = musicxmlToTune(song, title + '.musicxml');
          parseTune(r);
          return r;
        });
      } else {
        var fields = cleanLeadSheet(payload.tune, STYLES, mapBandStyle);
        var raw = Object.assign({
          id: 'import-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
          year: 'Shared lead sheet', level: 'Imported', imported: true,
          about: fields.bars + ' bars' + (fields.chordsOnly ? ' of chords' : '') + ', shared with a Fake Book link.',
          source: 'Shared with a Fake Book link (kept in this browser only).'
        }, fields);
        parseTune(raw);
        raws = [raw];
      }
      if (!raws.length) throw new Error('The shared score has no music in it.');
      raws.forEach(function (r) {
        r.shareKey = key;
        if (payload.k === 'x') r.source = 'Shared with a Fake Book link: ' + r.source.charAt(0).toLowerCase() + r.source.slice(1);
      });
      var chosen = pick(raws);
      addImports(raws, 'Added “' + chosen.title + '” from a share link.');
      if (chosen !== raws[0]) selectTune(chosen.id, true);
      replaceTuneHash(chosen.id);
      shareNotice('Added “' + chosen.title + '” to your imports' + (raws.length > 1 ? ' (as ' + raws.length + ' songs, one per time signature)' : '') +
        '. It stays in this browser; remove it any time from Your imports.', 'success');
    }).catch(function (err) {
      console.error('[fake-book] share link:', err);
      if (history.replaceState) history.replaceState(null, '', '#tune=' + (tune ? tune.id : ''));
      shareNotice('Could not open the shared song: ' + err.message, 'error');
    });
  }
  var recovery = el('.fb-recovery');
  recovery.addEventListener('click', function (event) {
    var action = event.target.dataset.recover;
    if (!action) return;
    recovery.close();
    if (action === 'import') el('[data-fb-goto-import]').click();
    if (action === 'browse') {
      el('.fb-library-wrap').open = true;
      el('[data-fb-library-search]').focus();
    }
  });
  recovery.addEventListener('close', function () {
    if (!recovery.open && new URLSearchParams(location.hash.slice(1)).get('tune') === recovery.dataset.missing) {
      replaceTuneHash(tune.id);
    }
  });
  function missingTune(id) {
    stop();
    recovery.dataset.missing = id;
    el('#fbRecoveryHelp').textContent = /^(import|compose|handoff)-/.test(id)
      ? 'This song is saved in another browser or was removed. In the original browser, use Share next to the song to send a link that includes the music. You can also import the original file here.'
      : 'This link points to a song outside your current library. Check the link or choose another tune.';
    el('[data-recover="continue"]').textContent = 'Continue with “' + tune.raw.title + '”';
    if (!recovery.open) recovery.showModal();
  }

  /* ================================================================ boot */
  radios(el('[data-fb-melody]'), 'fb-melody', MELODY, opts.melody, true);
  radios(el('[data-fb-rhythm]'), 'fb-rhythm', RHYTHM, opts.rhythm, true);
  radios(el('[data-fb-voicing]'), 'fb-voicing', VOICING, opts.voicing);
  el('[data-fb-notation-voicing]').innerHTML = [...new Set(Object.values(VOICING).map(function (v) { return v.group; }))].map(function (group) {
    return '<optgroup label="' + group + '">' + Object.keys(VOICING).filter(function (key) { return VOICING[key].group === group; }).map(function (key) {
      return '<option value="' + key + '">' + VOICING[key].label + '</option>';
    }).join('') + '</optgroup>';
  }).join('');
  el('[data-fb-instr]').innerHTML = Object.keys(INSTR).map(function (k) { return '<option value="' + k + '">' + INSTR[k].label + '</option>'; }).join('');

  Promise.all([fetch(DATA_URL).then(function (r) { return r.json(); }), loadImports()]).then(function (loaded) {
    var data = loaded[0];
    defaultTunes = data.tunes;
    var availableCategories = new Set(defaultTunes.map(libraryCategory));
    libraryCategories = Array.from(new Set(LIBRARY_CATEGORIES.concat(Array.from(availableCategories))))
      .filter(function (category) { return availableCategories.has(category); });
    importedTunes = loaded[1];
    tunes = defaultTunes.concat(importedTunes);
    renderLibrary();
    bind();
    initSongComposer();
    var sharedCode = shareFromHash(location.hash);
    if (!consumeSongHandoff()) {
      var linkedId = (location.hash.match(/tune=([\w-]+)/) || [])[1];
      var startId = linkedId || opts.tune;
      // A saved tune that has since been removed falls back quietly; a link to a missing song says so
      // (below) and keeps the reader on the song they had open.
      if (!tunes.some(function (x) { return x.id === startId; })) startId = tunes.some(function (x) { return x.id === opts.tune; }) ? opts.tune : tunes[0].id;
      var practice = new URLSearchParams(location.hash.slice(1));
      var missing = !!linkedId && linkedId !== startId;
      if (missing) practice = new URLSearchParams();
      selectTune(startId, practice.has('bars') || startId !== opts.tune || !opts.key, practice, missing);
      if (sharedCode) receiveShare(sharedCode);
      else if (linkedId && linkedId !== startId) missingTune(linkedId);
    }
    root.classList.add('is-ready');
    window.addEventListener('hashchange', function () {
      if (recovery.open) recovery.close();
      if (/handoff=1/.test(location.hash) && consumeSongHandoff()) return;
      var code = shareFromHash(location.hash);
      if (code) { receiveShare(code); return; }
      var id = (location.hash.match(/tune=([\w-]+)/) || [])[1];
      var params = new URLSearchParams(location.hash.slice(1));
      if (id && !tunes.some(function (x) { return x.id === id; })) { missingTune(id); return; }
      if (id && (id !== opts.tune || params.has('bars'))) selectTune(id, true, params);
    });
  }).catch(function (err) {
    sheetEl.innerHTML = '<p class="fb-error">The tune library could not load (' + MN.escape(err.message) + '). Open this page from the class site or a local server.</p>';
  });

  // Exposed for tests and for other lessons that want to reuse the tune engine.
  window.FakeBook = {
    stop: stop,
    // Read-only lesson adapter: use the same parser, spelling and labels as the sheet.
    lessonLibrary: function () { return tunes.map(function (raw) { return { id: raw.id, title: raw.title, key: raw.key, mode: raw.mode }; }); },
    lessonChart: function (id, targetKey) {
      var raw = tunes.find(function (item) { return item.id === id; });
      if (!raw) throw new Error('Choose a registered tune.');
      var parsed = parseTune(raw), key = parseKey(targetKey || raw.key, raw.mode === 'minor');
      var sh = shiftBetween(parsed.key, key), flat = keySig(key) < 0;
      var chords = parsed.chords.map(function (c) {
        var copy = Object.assign({}, c);
        copy.root = shiftPitch(pitch(c.root.l + 28, c.root.a), sh.letters, sh.semis, flat);
        if (Math.abs(copy.root.a) > 1) copy.root = respell(copy.root.midi, flat);
        if (c.bass) {
          copy.bass = shiftPitch(pitch(c.bass.l + 28, c.bass.a), sh.letters, sh.semis, flat);
          if (Math.abs(copy.bass.a) > 1) copy.bass = respell(copy.bass.midi, flat);
        }
        return { bar: c.bar, beats: c.dur, letters: chordName(copy), roman: functionName(copy, key, 'roman'), nashville: functionName(copy, key, 'nashville'), notes: chordTones(copy).map(function (tone) { return 60 + tone.pc; }) };
      });
      return { title: raw.title, key: keyLabel(key), meter: raw.meter, pickup: raw.pickup || 0, bars: parsed.bars, source: raw.source || '', chords: chords };
    },
    saveTranscription: function (raw) {
      if (!root.classList.contains('is-ready')) throw new Error('The tune library is still loading. Try again in a moment.');
      parseTune(raw);
      importedTunes = importedTunes.filter(function (x) { return x.id !== raw.id; });
      addImports([raw], 'Saved manual transcription “' + raw.title + '”.');
      return raw.id;
    },
    parseTune: parseTune, melody: MELODY, rhythm: RHYTHM, voiceChords: voiceChords, chordTones: chordTones,
    shiftBetween: shiftBetween, shiftKey: shiftKey, keySig: keySig, parseKey: parseKey, decompose: decompose, layoutBars: layoutBars,
    songToTune: songToTune, musicxmlToTune: musicxmlToTune, importText: handleImportText, importFile: importFile, removeImport: removeImported,
    state: function () { return { opts: opts, tune: tune, view: view, playing: !!P }; },
    // What is actually saved, after any pending writes.
    savedImports: function () {
      return importSaves.then(function () {
        if (!importsInLocalStorage) return importStore().then(parseImportList);
        try { return parseImportList(localStorage.getItem(IMPORT_STORE)); } catch (e) { return []; }
      });
    }
  };
})();
