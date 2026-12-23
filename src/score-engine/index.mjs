import { bindPageTurns } from "./page-turn.mjs";
import {
  EPS, parseStaff, prepare, barIndexOf, barNumber, analyse, playList, clockOf, floorIndex,
  writtenBeat, perfBeat,
} from "./model.mjs";
import { layoutPrefs, saveLayoutPrefs, hiddenStaves, engrave, paginate, eventLabel } from "./engraving.mjs";
import { installListening } from "./listening-panel.mjs";
import { installMap } from "./architecture-panel.mjs";
import { installParts } from "./parts-panel.mjs";
import { installLevels } from "./levels-panel.mjs";
import { installPerformances } from "./performances-panel.mjs";
import { installCoach, beatTools } from "./practice-panel.mjs";
import { phrasesOf, findMotifs } from "./listening.mjs";
import { keysOf } from "./architecture.mjs";
import { audio, context, players, REDRAW_LOOKAHEAD, Player } from "./playback.mjs";
import { el, installPianoRoll, currentPerformanceBeat } from "./piano-roll.mjs";

/* score-engine.js — engraved, playable sheet-music excerpts for lessons.
 *
 * Drop <figure data-score="slug"> into a lesson (slug = a key in data/score-library.json)
 * and load music-notation.js, music-synth.js and this file. The figure gets an engraved
 * score (Bravura outlines from MusicNotation) and a player that sounds it through
 * MusicSynth, lighting each note as it plays. ScoreEngine.render(el, score) does the
 * same for a score object built in JS.
 *
 * Score text, one string per staff (bars split by "|"):
 *   C#5/8.   pitch / duration (1 2 4 8 16 32 64 128) + dots      r/4  rest      R  whole-bar rest
 *   +tr +prall +mord +turn (also +pprall +pmord +dprall, ornaments.mjs)   score.tempos: tempo changes (model.mjs)
 *   (C4 E4 G4)/2   chord        ~ tie to the next note      ^ fermata     s/4  S  hidden (spacer) rests
 *   (B3 D#4 G#4~)/8  tie only the marked notes of a chord (the others are struck again)
 *   !p !mf !f      dynamic for the next note (also sets playback loudness)
 *   For overlapping voices, use staves[].voices = [{ notes, stem: "up"|"down", restStep? }].
 *   Each voice must fill the same bars; ties and beams stay within that voice.
 *   A duration may be left off to repeat the previous one. Write pitches as they sound
 *   (F#4, Bb3); the engine decides which accidentals to print from the key signature.
 *   "n" forces a printed natural (Bn4) where a courtesy natural helps the reader.
 *
 * Whole pieces (staff 1 carries the bar-level marks; every staff must agree on bar count):
 *   |: … :|        repeat barlines (a ":" first or last in a bar)   @1 @2 @1.2   1st/2nd ending
 *   @K:-3          key signature change at the start of this bar     @T:3/4      time change
 *   @C:bass        clef change for this staff before the next note (treble, bass, alto)
 *   @U @D @A       stems (and rests) up, down or automatic from here on in this voice
 *   @B             start a new beam group at the next note
 *   @tieWait       ties may wait through intervening notes for a matching chord
 *   @tieUp @tieDown ties above or below the notes, independently of stems
 * Staff field soundingTranspose: semitones between written and sounding pitch, for staves notated
 *   at written pitch (double bass -12: it sounds an octave below its part). Playback only.
 *   @L:3/2         this bar is incomplete: 3/2 quarter beats long (repeat endings, mid-piece pickups)
 *   @N:12          printed bar number of this bar (numbering continues from it)
 *   @Fine  @DC     Fine at the end of this bar; D.C. al Fine at the end of this bar (back to the top,
 *                  repeats not taken, last endings only, stopping at Fine or, without one, at this bar)
 *   g:C5/16        grace note (sounds just before the next note; takes no time in the bar)
 *   {3 C5/8 D5 E5 }   tuplet: three in the time of two ({6:4 …}, {5:4 …} likewise)
 *   C5/4+tr  +mord  +turn  +.  +>  +-   trill, mordent, turn, staccato, accent, tenuto
 * Score fields for lessons: sections [{ bar, label, name }], guide [{ bars: "1-4", text }],
 *   complete: true (or excerpt: { of, bars }), source.full (link to the complete printed score).
 *
 * npm run check:scores parses every score in the library and every data-score embed.
 */
(function (root) {
  'use strict';

  function coverageText(model) {
    var sc = model.score, lastNo = barNumber(model, model.count - 1), firstNo = Math.max(1, model.firstBar);
    var secs = Math.round(clockOf(model).total);
    var tempoLabel = /practice/i.test(sc.tempoText || '') ? 'practice tempo' : 'marked tempo';
    var time = ' · about ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + ' at the ' + tempoLabel;
    var repeats = model.order.length > model.count ? ' with repeats' : '';
    if (sc.complete) return 'Complete piece · ' + lastNo + (lastNo === 1 ? ' bar' : ' bars') + repeats + time;
    if (sc.excerpt) return 'Excerpt · ' + (sc.excerpt.label || ('bars ' + (sc.excerpt.bars || (firstNo + '–' + lastNo)))) + (sc.excerpt.of ? ' of ' + sc.excerpt.of : '') + (repeats ? ' (with repeats)' : '');
    return '';
  }

  // Guide entries ({ bars: "5-8", text }) mapped to bar indexes. The most specific entry wins.
  function buildGuide(model) {
    return (model.score.guide || []).map(function (g, k) {
      var m = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(String(g.bars).trim());
      if (!m) throw new Error((model.id || 'score') + ': guide bars must look like "5" or "5-8"');
      var a = barIndexOf(model, +m[1]), b = barIndexOf(model, m[2] ? +m[2] : +m[1], true);
      if (a < 0 || b < 0 || b < a) throw new Error((model.id || 'score') + ': guide bars ' + g.bars + ' are outside the score');
      return { from: a, to: b, text: g.text, label: m[2] ? 'Bars ' + m[1] + '–' + m[2] : (+m[1] === 0 ? 'Pickup' : 'Bar ' + m[1]), k: k };
    });
  }
  function guideFor(guide, bi) {
    var best = null;
    guide.forEach(function (g) { if (bi >= g.from && bi <= g.to && (!best || g.to - g.from <= best.to - best.from)) best = g; });
    return best;
  }

  // ── Figure UI ─────────────────────────────────────────────────────────────
  var LABELS = { piano: 'Piano', strings: 'Strings', organ: 'Organ', ePiano: 'Electric piano', pluck: 'Classical guitar', synth: 'Synth', pad: 'Warm pad', bass: 'Electric bass' };

  // The score edition stays in place until the reader is back on the page. iOS (Safari, and every
  // iOS browser, which are all WebKit) returns from print() and fires afterprint before it draws the
  // pages, so tearing the edition down on afterprint printed the lesson into the score's page count:
  // the lesson, then a run of blank sheets. Cleaning up on the next tap, click or key is safe
  // everywhere, since the portal only shows in print.
  var printScoreCleanup = null;
  function endPrintScore() { if (printScoreCleanup) printScoreCleanup(); }

  // The printed edition's lettering. A long title splits where an edition would break it
  // ("Canon in D" over "for three violins and basso continuo, P. 37"); the arrangement line drops
  // the composer, who is printed on the right.
  function printTitles(score) {
    var title = String(score.title || 'Score').trim(), main = title, sub = '';
    if (title.length > 34) {
      var m = /^(\S+\s.*?)\s+((?:for|from|on|after)\s.+)$/i.exec(title);
      var dot = title.indexOf(' · '), comma = title.lastIndexOf(', ');
      if (dot > 3) { main = title.slice(0, dot); sub = title.slice(dot + 3); }
      else if (m) { main = m[1]; sub = m[2]; } else if (comma > 3) { main = title.slice(0, comma); sub = title.slice(comma + 2); }
    }
    var composer = String(score.composer || '').trim();
    var meta = String(score.subtitle || '').split(/\s+·\s+/).map(function (part) {
      // "Ludwig van Beethoven, 1824" keeps only the year; the name is printed on the right.
      return composer && part.indexOf(composer) === 0 ? part.slice(composer.length).replace(/^[\s,]+/, '') : part;
    }).filter(function (part) { return part && !/^complete\b/i.test(part); }).join(' · ');
    // The credit's first sentence names the edition and its licence; the rest is lesson commentary.
    var label = score.source && score.source.label ? String(score.source.label).trim() : '';
    var credit = label ? 'Source: ' + label.replace(/^(.+?(?:[a-z]{2}|\))\.)\s+[A-Z].*$/, '$1').replace(/\.$/, '') : '';
    return { main: main, sub: sub, meta: meta, composer: composer, credit: credit };
  }

  // A sheet's systems as runs drawn at one scale, 7.5in across: ordinary lines share the edition's
  // width (layout.printWidth), and a line holding a bar too dense for it (a cadenza) is a run of its
  // own, drawn smaller to fit the paper, so one bar never shrinks the whole piece.
  function printRuns(layout, systems) {
    var runs = [], pad = layout.S * 1.8, normal = layout.printWidth;
    systems.forEach(function (system) {
      var width = Math.max(normal, system.right + 1.5 * layout.S), run = runs[runs.length - 1];
      if (!run || width > normal + 0.5 || run.width > normal + 0.5) { run = { systems: [], width: width }; runs.push(run); }
      run.systems.push(system);
    });
    runs.forEach(function (run) {
      var first = run.systems[0], last = run.systems[run.systems.length - 1];
      // The system bound already includes space below the staff. Extending it
      // reaches the next system's bar number, which belongs on the next sheet.
      run.top = first.index === 0 ? 0 : Math.max(0, first.top - pad);
      run.bottom = Math.min(layout.height, last.bottom);
      run.inches = (run.bottom - run.top) * 7.5 / run.width;
    });
    return runs;
  }
  function printInches(layout, systems) {
    return printRuns(layout, systems).reduce(function (sum, run) { return sum + run.inches; }, 0);
  }

  // Systems onto sheets by height (never a fixed count per sheet), within caps.first / caps.rest
  // inches of staves. Returns the systems of each sheet.
  function packPrintSystems(layout, caps) {
    var groups = [];
    layout.systems.forEach(function (system) {
      var group = groups[groups.length - 1];
      if (!group || printInches(layout, group.concat(system)) > (groups.length === 1 ? caps.first : caps.rest)) {
        group = [];
        groups.push(group);
      }
      group.push(system);
    });
    return groups;
  }

  function preparePrintScorePages(score, options) {
    options = options || {};
    // A second Print score (another piece, or the same one again) starts from a fresh edition.
    endPrintScore();
    var model = prepare(score);
    analyse(model);
    if (options.violinPlan) model.violinFingerings = options.violinPlan(model);
    // Engrave at a fixed width so the paper edition does not depend on the learner's screen size or
    // score zoom setting. Large print first (the fake book's engraving: bigger staff, noteheads and
    // letters, fewer bars per line). If a slightly smaller engraving (more bars per line, more lines
    // per sheet) saves paper, use the largest one that prints on the fewest sheets.
    var titles = printTitles(score);
    var legend = options.legend || '';
    var credit = titles.credit;
    // Inches of staves per sheet: US Letter with 0.5in margins is 10in tall; the first sheet carries
    // the title block, later ones a one-line running head. A little slack keeps every sheet one page.
    // Lines are estimated from the text (average glyph widths of the edition serif at each size).
    function lines(text, inchPerChar, width) { return text ? Math.max(1, Math.ceil(text.length * inchPerChar / (width || 7.5))) : 0; }
    var titleIn = 0.12 + lines(titles.main, 0.17) * 0.25 + lines(titles.sub, 0.075) * 0.18 +
      Math.max(lines(titles.meta, 0.068, 5.6), titles.composer ? 1 : 0) * 0.17 + lines(legend + ' · ' + credit, 0.058) * 0.14;
    var caps = { first: 9.8 - titleIn, rest: 9.8 - 0.3 };
    // Large print is never narrower than its widest bar, so smaller trials scale from what it drew.
    // When one bar is far wider than the rest (a cadenza), the edition keeps the ordinary width and
    // only that bar's line is drawn smaller (reading layout, see printRuns).
    var base = 1085, largePrint = engrave(model, base, true), wide = largePrint.width > base * 1.6;
    if (!wide) base = largePrint.width;
    // Smaller trials are set by staff space on paper (S units = one space; 7.5in = 190.5mm): down to
    // 1.7mm, a little under the 1.75mm of most printed music, never below.
    var widths = [base].concat([2.2, 2, 1.85, 1.7].map(function (mm) { return Math.round(190.5 * largePrint.S / mm); })
      .filter(function (width) { return width > base * 1.03; }));
    var layout = null, groups = null, chosen = null, last = null;
    widths.some(function (width, k) {
      var trial = k === 0 && !wide ? largePrint : engrave(model, width, true, false, wide);
      last = trial;
      if (!trial.systems.length) return true;
      trial.printWidth = wide ? width : trial.width;
      var trialGroups = packPrintSystems(trial, caps);
      if (!groups || trialGroups.length < groups.length) { layout = trial; groups = trialGroups; chosen = { width: width, k: k }; }
      return groups.length === 1;
    });
    if (!layout || !layout.systems.length) return false;
    // engrave() writes positions (x, sys, bottom, stem tips) onto the model's shared event objects, so
    // after a later, rejected trial layout.events describe that trial, not the chosen one. Anything that
    // decorates the edition from layout.events (finger numbers) would land on the wrong bar and system.
    // Engrave the chosen width once more so the events match the SVG that prints.
    if (layout !== last) {
      var printWidth = layout.printWidth;
      layout = chosen.k === 0 && !wide ? engrave(model, 1085, true) : engrave(model, chosen.width, true, false, wide);
      layout.printWidth = printWidth;
      groups = packPrintSystems(layout, caps);
    }
    var ns = 'http://www.w3.org/2000/svg';
    var portal = el('main', { class: 'se-print-score-pages', 'aria-hidden': 'true', 'data-contrast-guard-skip': '' });
    // Every browser gets the same 0.5in sheet. Safari ignores the named se-score-page, and the lesson's
    // own wider @page margins made it shrink the page and spill onto an extra blank sheet. This rule
    // comes later in the document, so it wins while the edition is in the page.
    var pageRule = el('style', {}, '@page { size: letter portrait; margin: 0.5in; }');
    portal.appendChild(pageRule);
    var source = document.createElementNS(ns, 'svg');
    source.innerHTML = layout.svg;
    source.querySelectorAll('.se-accidental-back').forEach(function (mask) { mask.style.setProperty('fill', '#fff', 'important'); });
    if (options.decorate) options.decorate(source, layout);
    // Each sheet carries only its systems, rather than a <use> of the whole
    // movement. Large scores otherwise render the full SVG once per page.
    var fragments = Array.from(source.children);
    // The source credit goes under the last system when there's room there, else in the title block.
    var lastUsed = printInches(layout, groups[groups.length - 1]);
    var creditAtEnd = credit && lastUsed + 0.25 <= (groups.length > 1 ? caps.rest : caps.first);
    groups.forEach(function (systems, index) {
      var page = el('section', { class: 'se-print-score-page' });
      var header;
      if (index === 0) {
        // An edition's title block: title, subtitle, then instrumentation left and composer right.
        header = el('header', { class: 'se-print-score-title' });
        header.appendChild(el('h1', {}, titles.main));
        if (titles.sub) header.appendChild(el('p', { class: 'se-print-score-sub' }, titles.sub));
        if (titles.meta || titles.composer) {
          var meta = el('p', { class: 'se-print-score-meta' });
          meta.append(el('span', {}, titles.meta), el('span', { class: 'se-print-score-composer' }, titles.composer));
          header.appendChild(meta);
        }
        var small = [legend, creditAtEnd ? '' : credit].filter(Boolean).join(' · ');
        if (small) header.appendChild(el('p', { class: 'se-print-score-key' }, small));
      } else {
        header = el('header', { class: 'se-print-score-header' });
        header.append(el('span', {}, titles.main), el('span', {}, String(index + 1)));
      }
      page.appendChild(header);
      var cap = index === 0 ? caps.first : caps.rest;
      printRuns(layout, systems).forEach(function (run, r) {
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'se-score');
        if (r === 0) {
          svg.setAttribute('role', 'img');
          svg.setAttribute('aria-label', (score.title || 'Score') + ', page ' + (index + 1));
        } else svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('viewBox', '0 ' + run.top + ' ' + run.width + ' ' + (run.bottom - run.top));
        // Explicit aspect ratio/height avoids the SVG default 300×150 viewport in
        // print engines, and scales an unusually tall orchestral system as a unit.
        svg.style.setProperty('height', Math.min(run.inches, cap) + 'in', 'important');
        svg.setAttribute('preserveAspectRatio', 'xMidYMin meet');
        var firstIndex = run.systems[0].index, lastIndex = run.systems[run.systems.length - 1].index;
        fragments.forEach(function (fragment) {
          var system = fragment.getAttribute('data-se-system');
          var from = fragment.getAttribute('data-se-from'), to = fragment.getAttribute('data-se-to');
          var belongs = system !== null ? +system >= firstIndex && +system <= lastIndex :
            from !== null ? (+from >= firstIndex && +from <= lastIndex) || (+to >= firstIndex && +to <= lastIndex) : fragment.tagName.toLowerCase() === 'defs';
          if (belongs) svg.appendChild(fragment.cloneNode(true));
        });
        // Keep glyph references local to the sheet, including while the screen
        // edition remains in the DOM. Every page can render independently.
        var idMap = {}, suffix = '-print-' + index + (r ? '-' + r : '');
        svg.querySelectorAll('[id]').forEach(function (node) { var id = node.id; node.id = idMap[id] = id + suffix; });
        svg.querySelectorAll('use[href]').forEach(function (use) {
          var id = use.getAttribute('href').slice(1);
          if (idMap[id]) use.setAttribute('href', '#' + idMap[id]);
        });
        page.appendChild(svg);
      });
      if (creditAtEnd && index === groups.length - 1) page.appendChild(el('p', { class: 'se-print-score-credit' }, credit));
      portal.appendChild(page);
    });
    document.body.appendChild(portal);
    document.body.classList.add('se-print-score-active');
    var armed = false;
    function cleanup() {
      document.body.classList.remove('se-print-score-active');
      portal.remove();
      root.removeEventListener('afterprint', arm);
      ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (type) { root.removeEventListener(type, cleanup, true); });
      if (printScoreCleanup === cleanup) printScoreCleanup = null;
    }
    function arm() {
      if (armed) return;
      armed = true;
      // Deferred a tick so the click that opened the print dialog can't end it.
      setTimeout(function () {
        ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (type) { root.addEventListener(type, cleanup, true); });
      }, 0);
    }
    root.addEventListener('afterprint', arm);
    printScoreCleanup = cleanup;
    return true;
  }

  function printScorePages(score, options) {
    if (!preparePrintScorePages(score, options)) return;
    root.print();
  }

  // Piano scores get a "Finger numbers" toggle from score-fingering.js, fetched on first use.
  var fingeringLoad = null;
  function withFingering(use) {
    if (typeof document === 'undefined') return;
    if (root.ScoreFingering) { use(root.ScoreFingering); return; }
    if (!fingeringLoad) fingeringLoad = new Promise(function (resolve) {
      var tag = document.createElement('script');
      tag.src = new URL('score-fingering.js', scriptUrl || location.href).href;
      tag.onload = function () { resolve(root.ScoreFingering); };
      tag.onerror = function () { resolve(null); };
      document.head.appendChild(tag);
    });
    fingeringLoad.then(function (F) { if (F) use(F); });
  }

  function samplerAssetBase() { return scriptUrl || location.href; }

  function settingsHelp(dialog) {
    var active, hideTimer;
    function hide() {
      clearTimeout(hideTimer);
      if (!active) return;
      active.panel.hidePopover();
      active = null;
    }
    function hideSoon() { hideTimer = setTimeout(hide, 180); }
    dialog.addEventListener('close', hide);
    dialog.addEventListener('scroll', hide, { passive: true });
    dialog.addEventListener('click', function (event) {
      if (active && !active.group.contains(event.target)) hide();
    });
    dialog.addEventListener('keydown', function (event) {
      if (active && event.key === 'Escape') {
        event.preventDefault();
        hide();
      }
    });
    return function (control, name, description) {
      var group = el('div', { class: 'se-option-with-help' });
      var panel = el('div', { class: 'se-settings-help', popover: 'manual', role: 'tooltip', id: 'se-settings-help-' + (++settingsHelpId) }, description);
      var trigger = el('button', { type: 'button', class: 'se-settings-help-trigger', 'aria-label': name, 'aria-describedby': panel.id }, '?');
      group.append(control, trigger, panel);
      function show() {
        clearTimeout(hideTimer);
        if (active?.panel === panel) return;
        hide();
        panel.showPopover();
        active = { group: group, panel: panel };
        var anchor = group.getBoundingClientRect();
        var bounds = panel.getBoundingClientRect();
        var viewport = document.documentElement;
        panel.style.left = Math.max(8, Math.min(anchor.left, viewport.clientWidth - bounds.width - 8)) + 'px';
        var below = anchor.bottom + 4;
        var above = anchor.top - bounds.height - 4;
        panel.style.top = (below + bounds.height <= viewport.clientHeight - 8 || above < 8 ? below : above) + 'px';
      }
      group.addEventListener('pointerenter', function (event) { if (event.pointerType !== 'touch') show(); });
      group.addEventListener('pointerleave', function () { if (!group.querySelector(':focus-visible')) hideSoon(); });
      group.addEventListener('focusin', function (event) { if (event.target.matches(':focus-visible')) show(); });
      group.addEventListener('focusout', function (event) { if (!group.contains(event.relatedTarget)) hide(); });
      trigger.addEventListener('click', show);
      return group;
    };
  }
  var settingsHelpId = 0;

  var practiceMemory = new Map();
  var practiceThemeKey = 'classroomos:score-paper';
  var practiceThemes = { light: 'Light', dark: 'Dark', sepia: 'Sepia', contrast: 'High contrast' };

  // Pioneer score view settings: page view or line view, how a page fits the pane, staff size.
  var VIEW_KEY = 'classroomos:score-view';
  var PAGE_SIZES = {
    small: { width: 1800, readable: false, label: 'Small' },
    medium: { width: 1400, readable: false, label: 'Medium' },
    large: { width: 1085, readable: true, label: 'Large print' }
  };
  function readView(defaultLayout) {
    var saved = null;
    try { saved = JSON.parse(root.localStorage.getItem(VIEW_KEY)); } catch (err) { /* private mode */ }
    saved = saved && typeof saved === 'object' ? saved : {};
    var chosen = saved.layout === 'lines' || saved.layout === 'page';
    return {
      layout: chosen ? saved.layout : defaultLayout || 'page',
      // Keep an explicit reading-layout preference across visits.
      chosen: chosen,
      // 'auto' shows the whole page wherever its notes come out big enough to read, else the page's width.
      fit: saved.fit === 'width' || saved.fit === 'page' ? saved.fit : 'auto',
      size: PAGE_SIZES[saved.size] ? saved.size : 'medium'
    };
  }
  function writeView(value) {
    try { root.localStorage.setItem(VIEW_KEY, JSON.stringify(value.chosen ? value : { fit: value.fit, size: value.size })); } catch (err) { /* private mode */ }
  }

  function readPractice(key) {
    if (practiceMemory.has(key)) return practiceMemory.get(key);
    try { return JSON.parse(root.localStorage.getItem(key)); } catch (err) { return null; }
  }

  function writePractice(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
      practiceMemory.delete(key);
      return true;
    } catch (err) {
      practiceMemory.set(key, value);
      return false;
    }
  }

  function installPractice(fig, paper, model, id, displaySettings, jump, currentBar) {
    var marksKey = 'classroomos:score-marks:' + id;
    var positionKey = 'classroomos:score-position:' + id;
    var marks = readPractice(marksKey) || {};
    var lastBar = readPractice(positionKey);
    var selected = 0;
    var button = el('button', { type: 'button', class: 'se-practice', 'aria-haspopup': 'dialog', 'aria-label': 'Practice', title: 'Notes, highlights and checkpoints' });
    button.append(el('span', { class: 'se-narrow-icon', 'aria-hidden': 'true' }, '✎'), el('span', { class: 'se-label' }, 'Practice'));
    var dialog = el('dialog', { class: 'se-practice-dialog', 'aria-label': 'Score practice' });
    var header = el('header', {});
    var heading = el('h3', {}, 'Practice');
    var close = el('button', { type: 'button', autofocus: '' }, 'Close');
    header.append(heading, close);
    var themeLabel = el('label', { class: 'se-practice-theme' }, 'Score paper');
    var theme = el('select', {});
    Object.keys(practiceThemes).forEach(function (name) {
      theme.appendChild(el('option', { value: name }, practiceThemes[name]));
    });
    themeLabel.appendChild(theme);
    displaySettings.appendChild(themeLabel);
    var form = el('form', { class: 'se-practice-form' });
    var measure = el('h4', {}, 'Measure');
    var noteLabel = el('label', {}, 'Measure note');
    var note = el('textarea', { rows: '3', maxlength: '2000' });
    noteLabel.appendChild(note);
    var highlightLabel = el('label', { class: 'se-practice-check' });
    var highlight = el('input', { type: 'checkbox' });
    highlightLabel.append(highlight, document.createTextNode(' Highlight for practice'));
    var checkpointLabel = el('label', { class: 'se-practice-check' });
    var checkpoint = el('input', { type: 'checkbox' });
    checkpointLabel.append(checkpoint, document.createTextNode(' Mark as a checkpoint'));
    var save = el('button', { type: 'submit' }, 'Save measure');
    var feedback = el('p', { role: 'status' });
    form.append(measure, noteLabel, highlightLabel, checkpointLabel, save, feedback);
    var saved = el('section', {});
    var list = el('ul', {});
    var empty = el('p', {}, 'Your saved measures will appear here.');
    saved.append(el('h4', {}, 'Saved measures'), empty, list);
    dialog.append(header, form, saved);
    fig.appendChild(dialog);

    function valid(index) { return Number.isInteger(index) && index >= 0 && index < model.count; }
    function measureLabel(index) {
      var number = barNumber(model, index);
      return number === 0 ? 'Pickup' : 'Bar ' + number;
    }
    function paintMarks() {
      var svg = paper.querySelector('.se-score');
      if (!svg) return;
      var layer = svg.querySelector('.se-practice-marks');
      layer.replaceChildren();
      var rects = svg.querySelectorAll('.se-measure');
      // Draw practice ink below the staff, leaving the measure hit targets intact.
      Object.keys(marks).forEach(function (index) {
        var rect = rects[index], mark = marks[index];
        if (!rect) return;
        var ink = rect.cloneNode();
        ink.removeAttribute('data-measure');
        ink.setAttribute('class', 'se-practice-ink');
        ink.classList.toggle('se-practice-highlight', !!mark.highlight);
        ink.classList.toggle('se-practice-note', !!mark.note);
        ink.classList.toggle('se-practice-checkpoint', !!mark.checkpoint);
        layer.appendChild(ink);
      });
    }
    function applyTheme() {
      var name = readPractice(practiceThemeKey);
      theme.value = Object.hasOwn(practiceThemes, name) ? name : 'light';
      paper.dataset.scorePaper = theme.value;
    }
    function refresh(key) {
      if (key === practiceThemeKey || key === null) applyTheme();
      if (key === marksKey || key === null) {
        marks = readPractice(marksKey) || {};
        paintMarks();
        if (dialog.open) showSaved();
      }
    }
    function preferenceChanged(event) { refresh(event.detail); }
    function storageChanged(event) { refresh(event.key); }
    function publish(key, value) {
      var saved = writePractice(key, value);
      root.dispatchEvent(new CustomEvent('score:practice-change', { detail: key }));
      return saved;
    }
    function showSaved() {
      list.replaceChildren();
      Object.keys(marks).map(Number).filter(valid).sort(function (a, b) { return a - b; }).forEach(function (index) {
        var mark = marks[index];
        var row = el('li', {});
        var kinds = [];
        if (mark.checkpoint) kinds.push('Checkpoint');
        if (mark.highlight) kinds.push('Highlighted');
        if (mark.note) kinds.push('Note');
        var visit = el('button', { type: 'button' }, measureLabel(index) + ' · ' + kinds.join(', '));
        visit.addEventListener('click', function () { dialog.close(); jump(index); });
        row.appendChild(visit);
        if (mark.note) row.appendChild(el('p', {}, mark.note));
        list.appendChild(row);
      });
      empty.hidden = list.childElementCount > 0;
    }
    function showMeasure() {
      var mark = marks[selected] || {};
      measure.textContent = measureLabel(selected);
      note.value = mark.note || '';
      highlight.checked = !!mark.highlight;
      checkpoint.checked = !!mark.checkpoint;
    }
    button.addEventListener('click', function () {
      selected = currentBar();
      marks = readPractice(marksKey) || {};
      showMeasure();
      showSaved();
      feedback.textContent = '';
      dialog.showModal();
    });
    close.addEventListener('click', function () { dialog.close(); });
    // Let the dialog consume Escape before the score or lesson fullscreen handlers.
    dialog.addEventListener('keydown', function (event) { event.stopPropagation(); });
    theme.addEventListener('change', function () {
      publish(practiceThemeKey, theme.value);
    });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      marks = { ...readPractice(marksKey) };
      var annotation = { note: note.value.trim(), highlight: highlight.checked, checkpoint: checkpoint.checked };
      if (annotation.note || annotation.highlight || annotation.checkpoint) marks[selected] = annotation;
      else delete marks[selected];
      feedback.textContent = publish(marksKey, marks) ? measureLabel(selected) + ' updated.' : 'Updated for this visit. Browser storage is unavailable.';
    });
    root.addEventListener('score:practice-change', preferenceChanged);
    root.addEventListener('storage', storageChanged);
    applyTheme();
    return {
      button: button,
      marks: function () { return marks; },
      link: function (coach) {
        var open = el('button', { type: 'button' }, 'Open the practice coach');
        open.addEventListener('click', function () { dialog.close(); coach.open(); });
        saved.append(el('p', {}, 'Highlighted measures and checkpoints are also listed in the practice coach, which loops them with a count-in and raises the speed.'), open);
      },
      start: valid(lastBar) ? lastBar : null,
      paint: paintMarks,
      remember: function (index) {
        if (lastBar === index && readPractice(positionKey) === index) return;
        lastBar = index;
        writePractice(positionKey, index);
      },
      destroy: function () {
        if (dialog.open) dialog.close();
        dialog.remove();
        root.removeEventListener('score:practice-change', preferenceChanged);
        root.removeEventListener('storage', storageChanged);
      }
    };
  }

  function render(fig, score, options) {
    if (fig.scorePlayer && fig.scorePlayer.destroy) fig.scorePlayer.destroy();
    var model;
    try {
      model = prepare(score);
      analyse(model);
    } catch (err) {
      fig.insertBefore(el('p', { class: 'se-error' }, 'Score could not be drawn: ' + err.message), fig.firstChild);
      return null;
    }
    fig.classList.add('se-figure');
    // Programmatically rendered scores do not always have a data-score attribute.
    // Preserve the light paper and matching controls in night mode and every skin.
    fig.setAttribute('data-night-keep', '');
    fig.setAttribute('data-skin-keep', '');
    fig.scoreData = score;
    var head = el('div', { class: 'se-head' });
    var titles = el('div', { class: 'se-titles' });
    titles.appendChild(el('strong', {}, score.title || 'Score'));
    if (score.subtitle) titles.appendChild(el('span', {}, score.subtitle));
    var coverage = coverageText(model);
    if (coverage) titles.appendChild(el('span', { class: 'se-coverage' }, coverage));
    head.appendChild(titles);

    var paper = el('div', { class: 'se-paper' });
    var svgWrap = el('div', { class: 'se-svg' });
    paper.appendChild(svgWrap);

    var dock, closeIfModal, syncPalette;
    var practiceId = /\/lessons\/music\/pioneers\//.test(location.pathname) && (options?.practiceId || score.id);
    var workspace = el('div', { class: practiceId ? 'se-workspace se-reading' : 'se-workspace' });
    var toolbar = el('div', { class: 'se-toolbar' });
    var bar = el('div', { class: 'se-controls', role: 'group', 'aria-label': 'Score player' });
    var settings = el(practiceId ? 'dialog' : 'details', { class: 'se-settings' });
    var settingsLabel = practiceId ? 'Score settings' : 'Sound, display & print';
    var settingsSummary = el(practiceId ? 'button' : 'summary', { title: settingsLabel, 'aria-label': settingsLabel });
    if (practiceId) {
      settingsSummary.type = 'button';
      settingsSummary.className = 'se-settings-button';
      settingsSummary.setAttribute('aria-haspopup', 'dialog');
    }
    settingsSummary.appendChild(el('span', { class: 'se-icon', 'aria-hidden': 'true' }, '⚙'));
    settingsSummary.appendChild(el('span', { class: 'se-label' }, practiceId ? 'Settings' : settingsLabel));
    var settingsBar = el('div', { class: 'se-options se-controls', role: 'group', 'aria-label': 'Sound and notation options' });
    var displaySettings = settingsBar, soundSettings = settingsBar, partSettings = settingsBar;
    var viewColumn, notationColumn, addSettingsHelp;
    if (practiceId) {
      settings.classList.add('se-settings-dialog');
      settings.setAttribute('aria-label', 'Score settings');
      var settingsHeader = el('header', {});
      var dismissSettings = el('button', { type: 'button' }, 'Done');
      settingsHeader.append(el('h3', {}, 'Score settings'), dismissSettings);
      settings.prepend(settingsHeader);
      displaySettings = el('fieldset', { class: 'se-display-settings' });
      displaySettings.appendChild(el('legend', {}, 'Notation'));
      soundSettings = el('fieldset', { class: 'se-sound-settings' });
      soundSettings.appendChild(el('legend', {}, 'Playback'));
      viewColumn = el('div', { class: 'se-settings-column' });
      notationColumn = el('div', { class: 'se-settings-column' });
      viewColumn.appendChild(soundSettings);
      notationColumn.appendChild(displaySettings);
      settingsBar.append(viewColumn, notationColumn);
      if (model.staves.length > 1) {
        partSettings = el('fieldset', { class: 'se-part-settings' });
        partSettings.appendChild(el('legend', {}, 'Parts to hear'));
        notationColumn.appendChild(partSettings);
      }
      // On a wide workspace Settings is a docked palette beside the score: open by default,
      // non-modal, so speed, spacing and notation stay in reach while reading. Narrow
      // screens keep the modal dialog. The choice is remembered per browser.
      var PALETTE_KEY = 'classroomos-score-palette', PALETTE_MIN = 880;
      var paletteOn = false;
      var paletteWanted = function () { try { return root.localStorage.getItem(PALETTE_KEY) !== 'off'; } catch (e) { return true; } };
      var paletteWide = function () { return workspace.clientWidth >= PALETTE_MIN; };
      dock = function (on, remember) {
        if (on === paletteOn) return;
        paletteOn = on;
        if (settings.open) settings.close();
        settings.classList.toggle('se-docked', on);
        workspace.classList.toggle('se-palette-open', on);
        settingsSummary.setAttribute('aria-expanded', String(on));
        dismissSettings.textContent = on ? 'Hide' : 'Done';
        dismissSettings.autofocus = false;
        if (on) settings.show();
        if (remember) { try { root.localStorage.setItem(PALETTE_KEY, on ? 'on' : 'off'); } catch (e) { /* optional */ } }
      };
      closeIfModal = function () { if (!paletteOn) settings.close(); };
      addSettingsHelp = settingsHelp(settings);
      settingsSummary.addEventListener('click', function () {
        if (paletteOn) dock(false, true);
        else if (paletteWide()) dock(true, true);
        else { dismissSettings.autofocus = true; settings.showModal(); }
      });
      dismissSettings.addEventListener('click', function () { if (paletteOn) dock(false, true); else settings.close(); });
      syncPalette = function () {
        var wide = paletteWide();
        if (paletteOn && !wide) dock(false, false);
        else if (!paletteOn && wide && paletteWanted() && !settings.open) dock(true, false);
      };
      settings.addEventListener('keydown', function (event) { event.stopPropagation(); });
    } else {
      settings.appendChild(settingsSummary);
    }
    settings.appendChild(settingsBar);
    var playBtn = el('button', { type: 'button', class: 'se-play', 'aria-pressed': 'false' }, '▶ Play');
    var playIcon = el('span', { class: 'se-narrow-icon', 'aria-hidden': 'true' }, '▶');
    var playLabel = el('span', { class: 'se-label' }, '▶ Play');
    if (practiceId) {
      playBtn.setAttribute('aria-label', 'Play');
      playBtn.replaceChildren(playIcon, playLabel);
    }
    var stopBtn = el('button', { type: 'button', class: 'se-stop', 'aria-label': 'Stop and go back to the start' }, '■');
    var tempoLbl = el('label', { class: 'se-tempo-ctl' });
    tempoLbl.appendChild(el('span', {}, 'Speed'));
    var tempo = el('input', { type: 'range', min: '40', max: '130', step: '5', value: '100', 'aria-label': 'Playback speed, percent of the marked tempo' });
    var tempoOut = el('output', {}, '100%');
    tempoLbl.appendChild(tempo); tempoLbl.appendChild(tempoOut);
    // Only offered where the beat really bends: phrases or a close to shape, by a composer whose style asks for it.
    var rubato = null, rubatoLbl = null, RUBATO_KEY = 'classroomos-score-rubato';
    if (model.timing && (model.timing.bends.length || model.timing.closing.length)) {
      rubato = el('input', { type: 'checkbox' });
      try { rubato.checked = root.localStorage.getItem(RUBATO_KEY) !== 'off'; } catch (err) { rubato.checked = true; }
      rubatoLbl = el('label', { class: 'se-check se-rubato' });
      rubatoLbl.append(rubato, document.createTextNode(model.timing.bends.length ? ' Rubato (the beat gives a little)' : ' Slow down at the end'));
      rubato.addEventListener('change', function () {
        player.setRubato(rubato.checked);
        try { root.localStorage.setItem(RUBATO_KEY, rubato.checked ? 'on' : 'off'); } catch (err) { /* private mode */ }
        updateTimeline(currentPerformanceBeat(player));
      });
    }
    var instLbl = el('label', { class: 'se-inst' });
    instLbl.appendChild(el('span', {}, practiceId ? 'Instrument' : 'Sound'));
    var inst = el('select', { 'aria-label': 'Instrument sound' });
    var auto = el('option', { value: '' }, 'As written');
    inst.appendChild(auto);
    root.MusicSynth.instruments.forEach(function (k) { inst.appendChild(el('option', { value: k }, LABELS[k] || (root.MusicSynth.labels && root.MusicSynth.labels[k]) || k)); });
    instLbl.appendChild(inst);
    var qualityLabel = el('label', {});
    qualityLabel.appendChild(el('span', {}, practiceId ? 'Quality' : 'Playback'));
    var quality = el('select', { 'aria-label': 'Playback sound quality' });
    quality.appendChild(el('option', { value: 'sampled' }, practiceId ? 'Recorded samples' : 'Recorded instruments'));
    quality.appendChild(el('option', { value: 'synth' }, practiceId ? 'Synthesis' : 'Lightweight synthesis'));
    qualityLabel.appendChild(quality); soundSettings.appendChild(qualityLabel);
    if (rubatoLbl) soundSettings.appendChild(rubatoLbl);
    var beatSettings = el('span', { class: 'se-beat-tools' });
    soundSettings.appendChild(beatSettings);
    var sampleCredit = el('p', { class: 'se-sample-credit' });
    sampleCredit.appendChild(el('a', { href: new URL('../audio/instruments/README.md', samplerAssetBase()).href, target: '_blank', rel: 'noopener' }, practiceId ? 'Recording credits' : 'Instrument recordings · sources & licenses'));
    soundSettings.appendChild(sampleCredit);
    var loopLbl = el('label', { class: 'se-check' });
    var loop = el('input', { type: 'checkbox' });
    var loopText = document.createTextNode(' Loop');
    loopLbl.appendChild(loop); loopLbl.appendChild(loopText);
    var clearLoop = el('button', { type: 'button', class: 'se-toggle se-clear-loop', hidden: '' }, 'Clear loop range');
    bar.append(playBtn, stopBtn);
    if (practiceId) qualityLabel.before(tempoLbl, instLbl);
    else { bar.appendChild(tempoLbl); soundSettings.appendChild(instLbl); }
    bar.append(loopLbl, clearLoop);
    var muteBoxes = [], soloBtns = [], partsPanel = null, levels = null, compare = null, coach = null, coaching = false;
    function allParts() {
      muteBoxes.forEach(function (box, idx) { box.checked = true; if (player.mutes[idx]) player.setMuted(idx, false); });
      soloBtns.forEach(function (btn) { btn.setAttribute('aria-pressed', 'false'); btn.classList.remove('is-on'); });
    }
    if (model.staves.length > 1) {
      var partActions = el('div', { class: 'se-part-actions' });
      var allPartsBtn = el('button', { type: 'button', class: 'se-toggle se-parts-all' }, 'All parts');
      allPartsBtn.addEventListener('click', function () {
        partsPanel?.clear();
        allParts();
        if (roll?.open) roll.paint(currentPerformanceBeat(player));
      });
      partActions.appendChild(allPartsBtn);
      partSettings.appendChild(partActions);
      model.staves.forEach(function (st, si) {
        var row = el('div', { class: 'se-part-row' });
        var l = el('label', { class: 'se-check' });
        var cb = el('input', { type: 'checkbox', checked: '' });
        cb.checked = true;
        var staffLabel = st.label || 'Staff ' + (si + 1);
        l.appendChild(cb); l.appendChild(document.createTextNode(' ' + staffLabel));
        var soloBtn = el('button', { type: 'button', class: 'se-toggle se-part-solo', 'aria-pressed': 'false', 'aria-label': 'Solo ' + staffLabel }, 'Solo');
        soloBtn.addEventListener('click', function () {
          partsPanel?.clear();
          var alreadySolo = muteBoxes.every(function (box, idx) { return idx === si ? box.checked : !box.checked; });
          muteBoxes.forEach(function (box, idx) {
            var on = alreadySolo ? true : idx === si;
            box.checked = on;
            player.setMuted(idx, !on);
          });
          soloBtns.forEach(function (btn, idx) {
            var active = !alreadySolo && idx === si;
            btn.setAttribute('aria-pressed', String(active));
            btn.classList.toggle('is-on', active);
          });
          if (roll?.open) roll.paint(currentPerformanceBeat(player));
        });
        row.append(l, soloBtn);
        partSettings.appendChild(row); muteBoxes.push(cb); soloBtns.push(soloBtn);
      });
    }
    var full = el('button', { type: 'button', class: 'se-full', 'aria-label': 'Show the score full screen', 'aria-pressed': 'false', title: 'Full screen' });
    var fullIcon = el('span', { class: 'se-icon', 'aria-hidden': 'true' }, '⛶');
    var fullText = el('span', { class: 'se-label' }, 'Full screen');
    full.append(fullIcon, fullText);
    // Fewer controls: keeps Play, the bar readout and the timeline, and gives the rest of the pane to the score.
    var more = el('button', { type: 'button', class: 'se-more', 'aria-expanded': 'true', 'aria-label': 'Hide extra controls', title: 'Fewer controls, more score' }, '▴');
    var position = el('output', { class: 'se-position', 'aria-live': 'off' }, 'Bar ' + barNumber(model, 0));
    bar.appendChild(position);
    if (!practiceId) bar.appendChild(more);
    var screenFit = false;
    var fitButton = el('button', { type: 'button', class: 'se-toggle se-screen-fit', 'aria-pressed': 'false',
      title: 'Reflow measures to the screen width' }, 'Fit to screen');
    bar.append(fitButton, full);
    var timeline = el('div', { class: 'se-timeline' });
    var elapsed = el('output', { 'aria-live': 'off' }, '0:00');
    var seek = el('input', { type: 'range', min: '0', max: String(model.perfTotal), step: '0.01', value: '0', 'aria-label': 'Playback position' });
    var duration = el('output', { 'aria-live': 'off' });
    timeline.append(elapsed, seek, duration);
    var status = el('p', { class: 'se-status', 'aria-live': 'polite' });
    var help = el('p', { class: 'se-help' }, 'Click a measure to start there, or a note to hear it. Shift-click a second measure to loop the bars between. Keys: Space in the score plays or pauses; [ and ] move a line, − and = zoom, F resets zoom.');
    var guideBox = null, guideNow = null, guideList = null;

    var cap = fig.querySelector('figcaption');
    fig.insertBefore(head, cap);
    fig.insertBefore(workspace, cap);
    // Drag the grip (or use the arrow keys on it) to make the score pane taller or shorter.
    var grip = el('div', { class: 'se-resize', role: 'separator', tabindex: '0', 'aria-orientation': 'horizontal',
      'aria-label': 'Resize the score pane. Up and down arrows change its height; double-click or Home resets it.', title: 'Drag to resize · double-click to reset' });
    workspace.append(toolbar, paper, grip);
    toolbar.append(bar, timeline, practiceId ? settingsSummary : settings);
    if (practiceId) {
      var toolsButton = el('button', { type: 'button', class: 'se-tools-button', 'aria-expanded': 'false' }, 'Tools');
      toolsButton.addEventListener('click', function () {
        var open = toolbar.classList.toggle('se-tools-open');
        toolsButton.setAttribute('aria-expanded', String(open));
      });
      bar.appendChild(toolsButton);
    }
    if (practiceId) { workspace.appendChild(settings); if (root.ResizeObserver) new root.ResizeObserver(function () { syncPalette(); }).observe(workspace); syncPalette(); }
    fig.insertBefore(status, cap);
    fig.insertBefore(help, cap);
    if (score.source) {
      var src = el('p', { class: 'se-source' });
      src.appendChild(document.createTextNode('Notes: ' + (score.source.label || 'source') + (score.source.license ? ' · ' + score.source.license : '') + ' '));
      if (score.source.url) {
        var a = el('a', { href: score.source.url, target: '_blank', rel: 'noopener' }, 'Source ↗');
        src.appendChild(a);
      }
      if (score.source.full) {
        src.appendChild(document.createTextNode(' · '));
        src.appendChild(el('a', { href: score.source.full, target: '_blank', rel: 'noopener', class: 'se-full-score' }, (score.source.fullLabel || 'Complete printed score') + ' ↗'));
      }
      fig.insertBefore(src, cap);
    }

    var player = new Player(fig, model);
    if (rubato) player.setRubato(rubato.checked);
    players.add(player);
    fig.scorePlayer = player;
    function hasDenseNotation() {
      var events = 0;
      return model.staves.some(function (staff) {
        events += staff.bars.reduce(function (count, bar) { return count + bar.events.length; }, 0);
        return events >= 2000;
      });
    }
    var windowed = fig.hasAttribute('data-score-windowed') &&
      (model.count >= 150 || model.count * model.staves.length >= 600 || hasDenseNotation());
    var notationLayer, systemTops, windowStart = -1, windowEnd = -1;
    var scrollFrame = 0;
    var layout = null, eventsByBar = [], eventNodes = [], tabEventNodes = [], cursorColumns = [], cursorTimes = [], lit = new Set(), cursorEl = null, staffScale = 1, screenScale = 1, fitMode = practiceId ? 'reading' : 'fit', lastDrawWidth = null, lastDrawHeight = null;
    function paperWidth() {
      return Math.max(120, Math.round(svgWrap.clientWidth || paper.clientWidth || 640));
    }
    // Page view (pioneer readers): the piece engraved at a fixed letter-page width and laid out on
    // sheets, one sheet filling the pane at a time, like a printed part or MuseScore's page view.
    // Line view is the older layout that reflows lines to the pane. Remembered per browser.
    var view = readView(options && options.defaultLayout), pageZoom = null, pageSnapEls = [], pageIndex = 0;
    function paged() { return !screenFit && !!practiceId && view.layout === 'page' && (view.chosen || (options && options.defaultLayout) === 'page' || (paper.clientWidth || 1e4) >= 600); }
    // Judged from the window rather than the pane, whose height follows the answer. Under about 3.5px between
    // staff lines (a staff 14px tall) notes on neighbouring lines run together.
    function pageFit() {
      if (view.fit !== 'auto' || !layout || !layout.pages) return view.fit === 'width' ? 'width' : 'page';
      var tall = fig.classList.contains('se-expanded') || root.document.fullscreenElement === fig ? root.innerHeight : Math.max(420, Math.min(1100, root.innerHeight - 96));
      var page = layout.pages.page, room = tall - toolbar.offsetHeight - grip.offsetHeight;
      return layout.S * room / (page.height + page.gap) < 3.5 ? 'width' : 'page';
    }
    function pageScale() {
      var pages = layout.pages, pw = Math.max(120, paper.clientWidth - 24), ph = Math.max(160, paper.clientHeight);
      var widthScale = pw / pages.page.width;
      if (pageZoom) return widthScale * pageZoom;
      if (pageFit() === 'width') return widthScale;
      return Math.min(widthScale, ph / (pages.page.height + pages.page.gap));
    }
    function snapping() { return paged() && !pageZoom && pageFit() !== 'width'; }
    function applyPageScale() {
      screenScale = pageScale();
      var pages = layout.pages, svg = svgWrap.querySelector('svg');
      if (pageZoom || pageFit() === 'width') {
        var sheetHeight = Math.ceil((pages.page.height + pages.page.gap) * screenScale);
        workspace.style.setProperty('--se-sheet-workspace-height', (sheetHeight + toolbar.offsetHeight + grip.offsetHeight + 2) + 'px');
      } else {
        workspace.style.removeProperty('--se-sheet-workspace-height');
      }
      if (svg) { svg.setAttribute('width', pages.page.width * screenScale); svg.setAttribute('height', pages.height * screenScale); }
      paper.classList.toggle('se-snap', snapping());
      pageSnapEls.forEach(function (node) { node.remove(); });
      pageSnapEls = pages.sheets.map(function (sheet) {
        var node = el('div', { class: 'se-page-snap', 'aria-hidden': 'true' });
        node.style.top = Math.max(0, (sheet.top - pages.page.gap / 2) * screenScale) + 'px';
        svgWrap.appendChild(node);
        return node;
      });
      updatePager();
    }
    function sheetOfSystem(index) {
      var sheets = layout.pages.sheets;
      for (var k = sheets.length - 1; k >= 0; k--) if (sheets[k].first <= index) return k;
      return 0;
    }
    function currentSheet() {
      if (!layout || !layout.pages) return 0;
      var at = (paper.scrollTop + paper.clientHeight * 0.35) / screenScale, sheets = layout.pages.sheets, k = 0;
      sheets.forEach(function (sheet, i) { if (sheet.top - layout.pages.page.gap / 2 <= at) k = i; });
      return k;
    }
    // A page turn is instant, like turning a printed sheet. turnedByReader pauses Follow.
    function showSheet(k, turnedByReader) {
      var sheets = layout.pages.sheets;
      k = Math.max(0, Math.min(sheets.length - 1, k));
      if (turnedByReader) navigation.pauseFollow();
      paper.scrollTo({ top: Math.max(0, (sheets[k].top - layout.pages.page.gap / 2) * screenScale), behavior: 'instant' });
    }
    var pager = el('div', { class: 'se-pager', role: 'group', 'aria-label': 'Pages', hidden: '' });
    var pagePrev = el('button', { type: 'button', 'aria-label': 'Previous page', title: 'Previous page' }, '‹');
    var pageOut = el('output', { 'aria-live': 'polite' }, '');
    var pageNext = el('button', { type: 'button', 'aria-label': 'Next page', title: 'Next page' }, '›');
    pager.append(pagePrev, pageOut, pageNext);
    pagePrev.addEventListener('click', function () { showSheet(currentSheet() - 1, true); });
    pageNext.addEventListener('click', function () { showSheet(currentSheet() + 1, true); });
    if (practiceId) bindPageTurns(paper, pager, pagePrev, pageNext);
    function updatePager() {
      var on = paged() && !roll?.open && layout && layout.pages;
      pager.hidden = !on;
      if (!on) return;
      var count = layout.pages.sheets.length;
      pageIndex = currentSheet();
      pageOut.textContent = 'Page ' + (pageIndex + 1) + ' / ' + count;
      pagePrev.disabled = pageIndex <= 0;
      pageNext.disabled = pageIndex >= count - 1;
    }
    paper.addEventListener('scroll', function () { if (paged() && layout && layout.pages && currentSheet() !== pageIndex) updatePager(); }, { passive: true });
    function pageMarkup() {
      var pages = layout.pages, p = pages.page, inch = p.inch, esc = root.MusicNotation.escape, out = ['<g class="se-pages" aria-hidden="true">'];
      pages.sheets.forEach(function (sheet, k) {
        out.push('<rect class="se-sheet" x="' + p.x + '" y="' + sheet.top + '" width="' + p.width + '" height="' + sheet.height + '"/>');
        if (pages.sheets.length > 1) out.push('<text class="se-page-number" x="' + (layout.width / 2) + '" y="' + (sheet.top + sheet.height - 0.3 * inch) + '" font-size="' + 0.15 * inch + '" text-anchor="middle">' + (k + 1) + '</text>');
      });
      var top = pages.sheets[0].top + p.marginTop;
      // The header uses the same sheet units as the staves, with room for long titles to wrap.
      out.push('<foreignObject x="0" y="' + top + '" width="' + layout.width +
        '" height="' + (p.title - 0.1 * inch) + '"><div xmlns="http://www.w3.org/1999/xhtml" class="se-page-heading" style="font-size:' + inch + 'px">');
      out.push('<div class="se-page-title">' + esc(score.title || 'Score') + '</div>');
      if (score.subtitle) out.push('<div class="se-page-subtitle">' + esc(score.subtitle) + '</div>');
      if (score.composer) out.push('<div class="se-page-composer">' + esc(score.composer) + '</div>');
      out.push('</div></foreignObject>');
      out.push('</g>');
      return out.join('');
    }
    var syncViewControls = function () {};
    function setView(patch) {
      var sheet = layout && layout.pages ? currentSheet() : -1;
      Object.keys(patch).forEach(function (k) { view[k] = patch[k]; });
      if (patch.layout) view.chosen = true;
      writeView(view);
      pageZoom = null; layout = null; lastDrawWidth = null;
      if (view.layout === 'lines') { staffScale = 1; fitMode = 'reading'; }
      syncViewControls();
      draw();
      if (paged() && sheet >= 0 && !patch.size) showSheet(sheet);
      navigation.refresh();
    }
    // Zoom sets the staff size; the lines reflow so they still fill the paper. Zooming out
    // engraves more bars per line instead of shrinking a fixed page into one corner.
    function engraveWidth(z) { return Math.max(practiceId && fitMode !== 'fit' ? 240 : 280, Math.round(paperWidth() / z)); }
    function drawWidth() { return engraveWidth(staffScale); }
    function displayedScale() {
      if (screenFit) return paperWidth() / layout.width;
      if (!fitMode) return staffScale;
      var widthScale = Math.min(staffScale, paperWidth() / layout.width);
      if (fitMode === 'reading') return Math.min(staffScale, paperWidth() / drawWidth());
      return Math.min(widthScale, Math.max(120, paper.clientHeight - 12) / layout.systems[0].bottom);
    }
    function fitWidth(preset) {
      // Reflow at normal engraving size, then fit the widest bar and one full
      // system. A dense bar on a phone must never disappear beyond the edge.
      if (!isFull() && !document.fullscreenElement?.contains(fig) && !fig.closest('.creation-app-expanded')) {
        var header = document.querySelector('.site-header');
        workspace.style.scrollMarginTop = (header ? Math.max(0, Math.min(100, header.getBoundingClientRect().bottom)) : 8) + 'px';
        workspace.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      if (paged() && preset !== 'reading') { pageZoom = null; if (layout && layout.pages) applyPageScale(); else draw(); return; }
      if (paged()) { view.layout = 'lines'; view.chosen = true; writeView(view); syncViewControls(); }
      staffScale = 1; fitMode = preset === 'reading' ? 'reading' : 'fit'; layout = null; draw();
    }
    function applyScale() { draw(); }
    function measureAt(beat) { return floorIndex(model.barStart, beat + EPS); }
    // The shared ScoreNavigation: song map, measure jump and steps, fast visual zoom,
    // and follow playback inside the paper. Choosing a measure seeks there; playback carries on.
    var sectionStart = {};
    (score.sections || []).forEach(function (sec) { var bi = barIndexOf(model, sec.bar); if (bi >= 0) sectionStart[bi] = sec; });
    var guide = buildGuide(model);
    var selectedBar = 0, loopBars = null;
    var practice = practiceId ? installPractice(fig, paper, model, practiceId, displaySettings,
      function (index) { navigation.go(index, { source: 'practice' }); },
      function () {
        if (!player.playing) return measureAt(writtenBeat(model, player.pos));
        player.pause();
        selectedBar = measureAt(writtenBeat(model, player.pos));
        navigation.select(selectedBar);
        practice.remember(selectedBar);
        return selectedBar;
      }) : null;
    var restoreBar = practice && practice.start;
    var playbackBar = -1, listening = null, map = null, onceTo = null;
    if (practice) bar.appendChild(practice.button);
    function setLoopBars(a, b) {
      if (a > b) { var t = a; a = b; b = t; }
      var from = perfBeat(model, model.barStart[a]);
      var to = perfBeat(model, model.barStart[b], from) + model.staves[0].bars[b].length;
      setLoopRange(from, Math.max(to, from + model.staves[0].bars[a].length), a, b);
    }
    // The range itself in performance beats (a phrase may start on a pickup), and the bars it is named by.
    function setLoopRange(from, to, a, b) {
      // Choosing another range by hand is the end of a practice run.
      if (coach && coach.run && !coaching) coach.end();
      onceTo = null;
      loopBars = { from: a, to: b };
      player.range = { from: from, to: to };
      player.loop = true; loop.checked = true;
      // While playing, notes already queued past the new loop end would ring over the seam.
      if (player.playing) {
        var at = player.beatAt(audio.ctx.currentTime);
        player.halt();
        player.pos = at >= player.range.from - EPS && at < player.range.to - EPS ? at : player.range.from;
        player.play();
      }
      var rangeLabel = 'Loop bars ' + barNumber(model, a) + '–' + barNumber(model, b);
      if (practiceId) { loopLbl.title = rangeLabel; loop.setAttribute('aria-label', rangeLabel); }
      else loopText.textContent = ' ' + rangeLabel;
      clearLoop.hidden = false;
      navigation.refresh();
    }
    function clearLoopRange() {
      if (coach && coach.run && !coaching) { coach.end(); return; }
      loopBars = null; player.range = null;
      loopText.textContent = ' Loop'; clearLoop.hidden = true;
      loopLbl.removeAttribute('title'); loop.removeAttribute('aria-label');
      navigation.refresh();
    }
    var navigation = root.ScoreNavigation({ surface: paper, selector: '.se-measure', scroller: paper, keyScope: fig, ignore: '.se-ev, .se-tab-note',
      ariaLabel: (score.title || 'Score') + ': measures and zoom',
      number: function (i) { return barNumber(model, i); },
      section: function (i) { return sectionStart[i] ? sectionStart[i].label : null; },
      loopRange: function () { return loopBars && player.loop ? [loopBars.from, loopBars.to] : null; },
      onSelect: function (i, m, info) {
        if (info.event && info.event.shiftKey) {
          setLoopBars(selectedBar, i);
          status.textContent = 'Looping bars ' + barNumber(model, loopBars.from) + '–' + barNumber(model, loopBars.to) + '. Press Play.';
          return false;
        }
        selectedBar = i;
        if (practice && !info.preview) {
          restoreBar = null;
          practice.remember(i);
        }
        showGuide(i);
        if (!info.noSeek && !(info.preview && player.playing)) player.seek(model.barStart[i]);
        if (!info.preview) onceTo = null;
        if (!player.playing) { if (levels) levels.at(model.barStart[i], false); if (partsPanel) partsPanel.at(model.barStart[i]); if (listening) listening.at(model.barStart[i], false); if (map) map.at(model.barStart[i], false); }
        position.textContent = 'Bar ' + barNumber(model, i) + ' / ' + barNumber(model, model.count - 1);
        updateTimeline(player.pos);
      },
      fitLabel: 'Reset zoom', fitTitle: 'Restore automatic score zoom (F)',
      zoom: { fit: fitWidth, steps: [0.5, 0.6, 0.75, 0.9, 1, 1.25, 1.5, 2],
        // In page view, zoom scales the sheet (100% = page width) and never reflows it.
        get: function () { return paged() && layout && layout.pages ? screenScale / (Math.max(120, paper.clientWidth - 24) / layout.pages.page.width) : screenScale; },
        set: function (z) {
          if (paged() && layout && layout.pages) { pageZoom = z; applyPageScale(); return; }
          staffScale = z; fitMode = false; layout = null; applyScale();
        } },
      fitRoom: function () { return ((!workspace.classList.contains('se-short') && paper.clientHeight) || root.innerHeight * 0.65) - 8; }
    });
    toolbar.insertBefore(navigation.el, practiceId ? settingsSummary : settings);
    if (practiceId) toolbar.insertBefore(pager, settingsSummary);
    var roll = practiceId ? installPianoRoll(workspace, bar, model, player, function (show) {
      paper.inert = show;
      var beat = writtenBeat(model, currentPerformanceBeat(player));
      updatePager();
      if (show) {
        fig.dispatchEvent(new Event('score:hide-notation'));
        roll.paint(currentPerformanceBeat(player));
        return;
      }
      if (windowed) windowStart = -1;
      draw();
      navigation.go(measureAt(beat), { source: 'view', preview: true, noSeek: true });
      if (windowed && showVisibleNotation()) fig.dispatchEvent(new CustomEvent('score:notation-window'));
      player.ui.light(player.playing ? beat : -1);
      player.ui.cursor(beat);
    }, function () { return { layout: fig.scoreLayout, source: svgWrap.querySelector('.se-score') }; }) : null;
    if (guide.length) {
      guideBox = el('section', { class: 'se-guide', 'aria-label': 'Measure-by-measure guide' });
      guideNow = el('div', { class: 'se-guide-now', 'aria-live': 'polite' });
      var all = el('details', { class: 'se-guide-all' });
      all.appendChild(el('summary', {}, 'Read the whole guide (' + guide.length + (guide.length === 1 ? ' note)' : ' notes)')));
      if (guide.length === 1) all.hidden = true; // the one note is already showing above
      guideList = el('ol', {});
      guide.slice().sort(function (x, y) { return x.from - y.from || y.to - x.to; }).forEach(function (g) {
        var li = el('li', {});
        var jump = el('button', { type: 'button', class: 'se-guide-jump' }, g.label);
        jump.addEventListener('click', function () { navigation.go(g.from, { source: 'goto' }); });
        li.appendChild(jump); li.appendChild(el('span', {}, ' ' + g.text));
        guideList.appendChild(li);
      });
      all.appendChild(guideList);
      guideBox.appendChild(guideNow); guideBox.appendChild(all);
      fig.insertBefore(guideBox, cap);
    }
    // The grade switch goes in at once, so nothing jumps when the analysis arrives.
    if (guideBox && model.count > 1) levels = installLevels(fig, workspace, model, el);
    var shownGuide = -2;
    function showGuide(bi) {
      if (!guideNow) return;
      var g = guideFor(guide, bi), sec = null;
      Object.keys(sectionStart).forEach(function (k) { if (+k <= bi) sec = sectionStart[k]; });
      var key = (g ? g.k : -1) + ':' + (sec ? sec.bar : '');
      if (key === shownGuide) return;
      shownGuide = key;
      guideNow.innerHTML = '';
      var headLine = el('strong', {}, (sec ? (sec.name || 'Section ' + sec.label) + ' · ' : '') + (g ? g.label : 'Bar ' + barNumber(model, bi)));
      guideNow.appendChild(headLine);
      guideNow.appendChild(el('span', {}, g ? g.text : 'No note for this bar yet. Listen to it twice, then describe what changes.'));
    }
    showGuide(0);
    // The phrases and ideas are worked out once the score is up, when the browser has a moment.
    if (guideBox && model.count > 1) (root.requestIdleCallback || function (fn) { return setTimeout(fn, 60); }).call(root, function () {
      if (player.destroyed) return;
      var keys = null;
      try { keys = keysOf(model); } catch (err) { root.console.error('Score keys', err); }
      var controls = {
        keyAt: keys && function (beat) { return keys.keys.find(function (k) { return k.to > beat + 0.02; }) || null; },
        loadTheme: function () { return score.variationOf ? loadScore(score.variationOf).then(function (theme) { var m = prepare(theme); analyse(m); return m; }) : null; },
        beat: function () { return writtenBeat(model, currentPerformanceBeat(player)); },
        goTo: function (beat, bi) {
          if (loopBars) clearLoopRange();
          navigation.go(bi, { source: 'goto' });
          if (Math.abs(beat - model.barStart[bi]) > EPS) player.seek(beat);
        },
        playOnce: function (from, to) {
          if (loopBars) clearLoopRange();
          player.skipCount = true;   // an example to listen to, not something to come in on
          navigation.go(measureAt(from), { source: 'goto' });
          player.seek(from);
          onceTo = player.pos + (to - from);
          if (!player.playing) playBtn.click(); else player.skipCount = false;
        },
        loop: function (from, to, a, b) {
          var start = perfBeat(model, from);
          navigation.go(measureAt(from), { source: 'goto' });
          setLoopRange(start, start + (to - from), a, b);
          player.seek(from);
          if (!player.playing) playBtn.click();
        }
      };
      try { listening = installListening(fig, guideBox, guideBox.querySelector('.se-guide-all'), model, controls, el); } catch (err) { root.console.error('Listening guide', err); }
      if (listening) fig.scoreListening = listening;
      try {
        partsPanel = installParts(fig, guideBox, guideBox.querySelector('.se-listen, .se-guide-all'), model, listening ? listening.motifs : [], {
          beat: controls.beat, goTo: controls.goTo, settings: partSettings,
          focus: function (level) {
            if (!level && !player.focus) return;
            player.setFocus(level);
            if (roll?.open) roll.paint(currentPerformanceBeat(player));
          },
          reset: allParts
        }, el);
        // Ready before the first choice, so a note already ringing when a part is picked falls silent too.
        if (partsPanel) { fig.scoreParts = partsPanel; player.setParts(partsPanel.found); }
      } catch (err) { root.console.error('Listening by part', err); }
      try {
        coach = fig.scoreCoach = installCoach(fig, workspace, paper, guideBox, guideBox.querySelector('.se-listen, .se-guide-all'), model, partsPanel && partsPanel.found, {
          tools: tools, marks: function () { return practice ? practice.marks() : {}; },
          speed: setSpeed,
          play: function (a, b, percent) {
            coaching = true;
            if (player.playing || player.loading) player.halt();
            speedBefore = speedBefore == null ? +tempo.value : speedBefore;
            navigation.go(a, { source: 'goto' });
            setLoopBars(a, b);
            player.pos = player.range.from;
            setSpeed(percent);
            player.breath = true; player.countIn = true; player.onSeam = coach.seam;
            coaching = false;
            player.requestPlay();
          },
          end: function () {
            coaching = true;
            if (player.playing || player.loading) player.halt();
            player.breath = false; player.onSeam = null; player.countIn = tools.get('countIn');
            clearLoopRange(); player.loop = loop.checked = false; navigation.refresh();
            if (speedBefore != null) { setSpeed(speedBefore); speedBefore = null; }
            coaching = false;
          }
        }, el);
        if (practice) practice.link(coach);
      } catch (err) { root.console.error('Practice coach', err); }
      try {
        compare = fig.scoreCompare = installPerformances(fig, guideBox, guideBox.querySelector('.se-listen, .se-guide-all'), model, {
          player: player, base: new URL('../../', scriptUrl || location.href).href, beat: controls.beat, goTo: controls.goTo,
          start: function () { player.requestPlay(); },
          stop: function () { if (coach && coach.run) coach.end(); if (loopBars) clearLoopRange(); if (player.loading) player.stop(); else if (player.playing) player.pause(); },
          rate: function () { return player.rate; },
          show: function (beat, on) {
            // While a recording plays, the computer's place moves with it, so either can take over from the other.
            if (on) player.pos = perfBeat(model, beat, player.pos - 1.5);
            player.ui.light(on ? beat : -1);
            player.ui.cursor(beat);
          },
          changed: function () { player.ui.update(); }
        }, el);
      } catch (err) { root.console.error('Compare performances', err); }
      if (levels) try {
        levels.fill(guideBox, { first: guideBox.querySelector('.se-parts, .se-listen, .se-guide-all'), last: guideBox.querySelector('.se-guide-all') },
          { phrases: listening ? listening.phrases : phrasesOf(model, undefined, controls.keyAt), motifs: listening ? listening.motifs : findMotifs(model), parts: partsPanel && partsPanel.found }, {
            beat: controls.beat, goTo: controls.goTo, playOnce: controls.playOnce,
            playing: function () { return player.playing; }, pause: function () { if (player.playing) player.pause(); },
            secondsPerBeat: function () { return 60 / player.qpm(); }, map: function () { return map; }, no: function (bi) { return barNumber(model, bi); }
          });
      } catch (err) { root.console.error('Reading levels', err); }
      // The map takes longest on a long movement, so it waits for a moment of its own.
      (root.requestIdleCallback || function (fn) { return setTimeout(fn, 60); }).call(root, function () {
        if (player.destroyed) return;
        try { map = installMap(fig, guideBox, guideBox.querySelector('.se-guide-all'), model, listening, keys, controls, el); } catch (err) { root.console.error('Map of the piece', err); }
        if (map) fig.scoreMap = map;
        if (levels) levels.refresh();
      }, { timeout: 1500 });
    }, { timeout: 1200 });
    var noteList = el('ol', { class: 'se-note-list', hidden: '' });
    var noteListToggle = el('button', { type: 'button', class: 'se-note-list-toggle', 'aria-expanded': 'false', 'aria-controls': 'score-notes-' + (score.id || 'score') }, 'Show note list');
    noteList.id = 'score-notes-' + (score.id || 'score');
    var pitchToggle = el('button', { type: 'button', class: 'se-toggle', 'aria-pressed': root.MusicNotation.preferences.pitchNames ? 'true' : 'false' }, 'Pitch names');
    var colorToggle = el('button', { type: 'button', class: 'se-toggle', 'aria-pressed': root.MusicNotation.preferences.noteColors ? 'true' : 'false' }, 'Note colors');
    var printButton = el('button', { type: 'button', class: 'se-toggle se-print-score-button' }, 'Print score');
    printButton.setAttribute('aria-label', 'Print a paginated score of ' + (score.title || 'this piece'));
    printButton.addEventListener('click', function () { printScorePages(score, player.printOptions()); });

    function updatePreferenceButtons() {
      var prefs = root.MusicNotation.preferences;
      pitchToggle.setAttribute('aria-pressed', prefs.pitchNames ? 'true' : 'false');
      colorToggle.setAttribute('aria-pressed', prefs.noteColors ? 'true' : 'false');
      pitchToggle.classList.toggle('is-on', prefs.pitchNames);
      colorToggle.classList.toggle('is-on', prefs.noteColors);
      pitchToggle.textContent = prefs.pitchNames ? '✓ Pitch names' : 'Pitch names';
      colorToggle.textContent = prefs.noteColors ? '✓ Note colors' : 'Note colors';
    }
    var activeNoteButton = null, noteButtonMap = new Map();
    function noteButtons() { return Array.from(noteButtonMap.values()); }
    function updateNoteList(active) {
      if (noteList.hidden) return;
      var next = active ? noteButtonMap.get(active.i) : null;
      if (next === activeNoteButton) return;
      if (activeNoteButton) activeNoteButton.removeAttribute('aria-current');
      if (next) next.setAttribute('aria-current', 'true');
      activeNoteButton = next;
    }
    function renderNoteList() {
      if (!layout || noteList.hasAttribute('hidden')) return;
      noteList.innerHTML = ''; noteButtonMap.clear(); activeNoteButton = null;
      layout.events.filter(function (ev) { return !ev.hidden; }).sort(function (a, b) { return a.abs - b.abs || a.staff - b.staff || a.i - b.i; }).forEach(function (ev, index) {
        var li = document.createElement('li');
        var button = el('button', { type: 'button', 'data-note-index': ev.i, 'aria-label': eventLabel(ev, model) });
        noteButtonMap.set(ev.i, button);
        button.textContent = (index + 1) + '. ' + eventLabel(ev, model);
        button.addEventListener('click', function () { selectEvent(ev); });
        button.addEventListener('keydown', function (e) {
          var buttons = noteButtons(), at = buttons.indexOf(button), next;
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = buttons[Math.min(buttons.length - 1, at + 1)];
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = buttons[Math.max(0, at - 1)];
          if (next) { e.preventDefault(); next.focus(); }
        });
        li.appendChild(button); noteList.appendChild(li);
      });
      updateNoteList(layout.events.find(function (ev) { return lit.has(ev.i); }));
    }

    function indexRenderedNotes() {
      eventNodes = [];
      (notationLayer || svgWrap).querySelectorAll('.se-ev').forEach(function (node) {
        var i = +node.getAttribute('data-i');
        eventNodes[i] = node;
        if (lit.has(i)) node.classList.add('is-on');
      });
      tabEventNodes = [];
      (notationLayer || svgWrap).querySelectorAll('.se-tab-note').forEach(function (node) {
        var i = +node.getAttribute('data-i');
        (tabEventNodes[i] = tabEventNodes[i] || []).push(node);
        if (lit.has(i)) node.classList.add('is-on');
      });
    }

    function showVisibleNotation() {
      if (!notationLayer) return false;
      var height = paper.clientHeight;
      var top = paper.scrollTop / screenScale;
      var bottom = (paper.scrollTop + height) / screenScale;
      var first = Math.max(0, floorIndex(systemTops, top) - 1);
      var last = Math.min(systemTops.length - 1, floorIndex(systemTops, bottom) + 1);
      if (first === windowStart && last === windowEnd) return false;
      windowStart = first; windowEnd = last;
      var ties = layout.ties.filter(function (tie) {
        return tie.from <= last && tie.to >= first;
      });
      notationLayer.innerHTML = layout.notation.slice(first, last + 1).join('') +
        ties.map(function (tie) { return tie.svg; }).join('');
      indexRenderedNotes();
      return true;
    }

    function onPaperScroll() {
      if (roll?.open) return;
      if (!scrollFrame) scrollFrame = requestAnimationFrame(function () {
        scrollFrame = 0;
        if (!roll?.open && showVisibleNotation()) fig.dispatchEvent(new CustomEvent('score:notation-window'));
      });
    }

    function draw() {
      if (player.destroyed) return;
      if (roll?.open) { roll.paint(currentPerformanceBeat(player)); return; }
      var pageMode = paged(), size = PAGE_SIZES[view.size];
      var w = pageMode ? size.width : drawWidth(), room = paper.clientHeight;
      if (pageMode && layout && layout.pages && lastDrawWidth === w && layout.pageSize === view.size) {
        // The sheet is engraved at a fixed width: a resized pane only rescales it.
        lastDrawHeight = room;
        var sheetBefore = currentSheet();
        applyPageScale();
        if (snapping()) showSheet(sheetBefore);
        if (showVisibleNotation()) fig.dispatchEvent(new CustomEvent('score:notation-window'));
        navigation.refresh(); return;
      }
      if (layout && !layout.pages && !pageMode && lastDrawWidth !== null && Math.abs(lastDrawWidth - w) < 2) {
        if (room === lastDrawHeight) return;
        lastDrawHeight = room;
        if (fitMode) {
          screenScale = displayedScale();
          var svg = svgWrap.querySelector('svg');
          svg.setAttribute('width', layout.width * screenScale); svg.setAttribute('height', layout.height * screenScale);
        }
        if (showVisibleNotation()) fig.dispatchEvent(new CustomEvent('score:notation-window'));
        navigation.refresh(); return;
      }
      var readingLayout = screenFit || (practiceId && fitMode !== 'fit' && !pageMode);
      var previousSystem = (readingLayout || pageMode) && layout && paper.scrollTop > 0
        ? layout.systems.findLast(function (system) { return system.top <= (paper.scrollTop + (layout.pages ? paper.clientHeight * 0.35 : 0)) / screenScale; }) : null;
      lastDrawWidth = w; lastDrawHeight = room;
      if (player.playing) player.schedule(REDRAW_LOOKAHEAD);
      if (pageMode) {
        // Engrave once to measure each system, then again with every system moved onto its sheet.
        var plan = paginate(engrave(model, w, size.readable, windowed, 'page'), { title: true });
        layout = engrave(model, w, size.readable, windowed, 'page', plan);
        layout.pages = plan;
        layout.pageSize = view.size;
        screenScale = pageScale();
      } else {
        layout = engrave(model, w, practiceId || fig.hasAttribute('data-score-readable'), windowed, readingLayout);
        screenScale = displayedScale();
      }
      workspace.classList.toggle('se-paged', pageMode);
      syncViewControls();
      var box = pageMode ? { x: layout.pages.page.x, w: layout.pages.page.width } : { x: 0, w: layout.width };
      var label = (score.title || 'Score') + '. ' + model.count + ' bars in ' + model.ts.num + '/' + model.ts.den + (score.keyName ? ', ' + score.keyName : '') + '.';
      // The score is always paper with its own ink, so contrast-guard's text pass stays out: it reads the
      // cursor rect's accent fill without its fill-opacity and would repaint labels under it white.
      svgWrap.innerHTML = '<svg class="se-score" data-contrast-guard-skip role="img" aria-label="' + root.MusicNotation.escape(label) + '" viewBox="' + box.x + ' 0 ' + box.w + ' ' + layout.height + '" width="' + (box.w * screenScale) + '" height="' + (layout.height * screenScale) + '"' + (fig.hasAttribute('data-score-zoom') ? ' style="max-width:none"' : '') + '>' +
        (pageMode ? pageMarkup() : '') + (practice ? '<g class="se-practice-marks" aria-hidden="true"/>' : '') + '<rect class="se-cursor" x="0" y="0" width="' + (layout.S * 0.35) + '" height="0" rx="' + layout.S * 0.15 + '" opacity="0"/>' + layout.svg + (windowed ? '<g class="se-notation-window"/>' : '') + '</svg>';
      pageSnapEls = [];
      if (pageMode) applyPageScale();
      else { paper.classList.remove('se-snap'); updatePager(); }
      if (previousSystem) {
        var nextSystem = layout.systems.findLast(function (system) { return system.first <= previousSystem.first; });
        if (pageMode && snapping()) showSheet(sheetOfSystem(nextSystem.index));
        else paper.scrollTo({ top: nextSystem.top * screenScale, left: 0, behavior: 'instant' });
      }
      // A one-line study doesn't need a 740px reading pane: let the pane shrink to the music.
      // Decided by the piece, never by the drawn size: the fit zoom depends on the pane's height.
      // A page is a page, though: page view keeps its full-height pane.
      workspace.classList.toggle('se-short', model.count <= 4 && !pageMode && !screenFit);
      cursorEl = svgWrap.querySelector('.se-cursor');
      lit = new Set();
      if (windowed) {
        notationLayer = svgWrap.querySelector('.se-notation-window');
        systemTops = layout.systems.map(function (system) { return system.top; });
        windowStart = -1; windowEnd = -1;
        showVisibleNotation();
      } else indexRenderedNotes();
      cursorColumns = [];
      layout.systems.forEach(function (system) {
        system.cols.slice(0, -1).forEach(function (col, i) { cursorColumns.push({ a: col, b: system.cols[i + 1], sys: system }); });
      });
      cursorTimes = cursorColumns.map(function (col) { return col.a.t; });
      // Expose the current engraving to page-specific teaching overlays. The layout
      // is replaced after every reflow/zoom, so consumers should listen for the
      // event instead of retaining references to an older SVG.
      fig.scoreLayout = layout;
      eventsByBar = [];
      layout.events.forEach(function (ev) { (eventsByBar[ev.bar] = eventsByBar[ev.bar] || []).push(ev); });
      fig.dispatchEvent(new CustomEvent('score:draw', { detail: { layout: layout } }));
      var beat = writtenBeat(model, currentPerformanceBeat(player));
      renderNoteList();
      navigation.refresh();
      if (practice) practice.paint();
      if (restoreBar != null && paper.clientWidth > 0) {
        var savedBar = restoreBar;
        restoreBar = null;
        navigation.go(savedBar, { source: 'practice', preview: true });
        beat = model.barStart[savedBar];
      }
      if (player.playing) player.ui.light(beat);
      player.ui.cursor(beat);
      showPassage();
    }

    // A practice run keeps its first bar on screen: after a redraw (full screen, zoom), and as each pass is counted in.
    function showPassage() {
      if (!coach || !coach.run || !loopBars || roll?.open) return;
      var bar = paper.querySelectorAll('.se-measure')[loopBars.from], view = paper.getBoundingClientRect();
      if (!bar || !view.height) return;
      var r = bar.getBoundingClientRect();
      if (r.top < view.top - 4 || r.top > view.bottom - Math.min(r.height, view.height) * 0.8 || r.left < view.left - 4 || r.left > view.right - 40) navigation.go(loopBars.from, { source: 'practice', preview: true, noSeek: true });
    }
    // The computer, or a real recording being compared with it.
    function sounding() { return player.playing || !!(compare && compare.playing); }
    function listeningBeat() { return writtenBeat(model, Math.max(0, player.pos || 0)); }
    player.ui = {
      count: function (now) {
        if (countBadge.hidden !== !now) { countBadge.hidden = !now; if (now) { countBadge.style.top = paper.offsetTop + 8 + 'px'; showPassage(); } }
        if (now && countBadge.textContent !== String(now.n)) countBadge.textContent = now.n;
      },
      ended: function () { forgetPlace(); },
      soundStatus: function (report) {
        status.textContent = !player.samples ? 'Lightweight synthesized playback.' : report.failed ? 'Some recordings are unavailable; synthesis fills the missing notes.' : 'Recorded instrument playback; synthesis covers unsupported sounds and out-of-range notes.';
      },
      update: function () {
        if (compare && !compare.busy) { compare.busy = true; compare.update(); compare.busy = false; }
        var transportText = player.loading ? 'Cancel loading' : sounding() ? '❚❚ Pause' : '▶ Play';
        if (practiceId) {
          playBtn.setAttribute('aria-label', player.loading ? 'Cancel loading' : sounding() ? 'Pause' : 'Play');
          playIcon.textContent = player.loading ? '…' : sounding() ? '❚❚' : '▶';
          playLabel.textContent = transportText;
        } else playBtn.textContent = transportText;
        playBtn.setAttribute('aria-pressed', sounding() ? 'true' : 'false');
        fig.classList.toggle('se-playing', sounding());
        status.setAttribute('aria-live', player.playing ? 'off' : 'polite');
        updateTimeline(player.pos);
        if (roll?.open) roll.paint(currentPerformanceBeat(player));
      },
      light: function (beat) {
        var measure = measureAt(beat);
        // "Hear it" and "This phrase" stop at their end instead of running on.
        if (onceTo != null && player.playing && currentPerformanceBeat(player) > onceTo + 1) onceTo = null;   // moved past it by hand
        if (onceTo != null && player.playing && currentPerformanceBeat(player) >= onceTo - 0.03 * player.qpm() / 60) { onceTo = null; player.pause(); return; }
        if (levels) levels.at(beat >= 0 ? beat : listeningBeat(), beat >= 0 && sounding());
        if (compare) compare.at(beat >= 0 ? beat : listeningBeat());
        if (partsPanel) partsPanel.at(beat >= 0 ? beat : listeningBeat());
        if (listening && beat >= 0) listening.at(beat, sounding());
        else if (listening) listening.at(listeningBeat(), false);
        if (map) map.at(beat >= 0 ? beat : listeningBeat(), beat >= 0 && sounding());
        if (practice && (beat < 0 ? -1 : measure) !== playbackBar) {
          playbackBar = beat < 0 ? -1 : measure;
          if (playbackBar >= 0) practice.remember(playbackBar);
        }
        if (roll?.open) {
          if (beat >= 0) {
            var rollMeasure = Math.max(0, measure);
            showGuide(rollMeasure);
            var rollText = 'Bar ' + barNumber(model, rollMeasure) + ' / ' + barNumber(model, model.count - 1);
            if (position.textContent !== rollText) position.textContent = rollText;
            updateTimeline(currentPerformanceBeat(player));
          }
          return;
        }
        if (!layout) return;
        // Page view: Follow turns to the sheet the music has reached before the measure is marked.
        if (beat >= 0 && layout.pages && snapping() && navigation.following) {
          var playingSystem = layout.systems.findLast(function (system) { return system.first <= measure; });
          var playingSheet = playingSystem ? sheetOfSystem(playingSystem.index) : 0;
          if (playingSheet !== currentSheet()) showSheet(playingSheet);
        }
        navigation.setCurrent(beat < 0 ? -1 : measure);
        if (beat >= 0) showGuide(measure);
        var candidates = beat < 0 ? [] : (eventsByBar[measure] || []);
        var on = candidates.filter(function (ev) {
          return ev.kind === 'note' && !player.mutes[ev.staff] && (!partsPanel || partsPanel.level(ev) > 0) && ev.abs <= beat + EPS && beat < ev.abs + ev.dur - EPS;
        });
        var ids = new Set(on.map(function (e) { return e.i; }));
        lit.forEach(function (i) { if (!ids.has(i)) { if (eventNodes[i]) eventNodes[i].classList.remove('is-on'); (tabEventNodes[i] || []).forEach(function (n) { n.classList.remove('is-on'); }); } });
        ids.forEach(function (i) { if (!lit.has(i)) { if (eventNodes[i]) eventNodes[i].classList.add('is-on'); (tabEventNodes[i] || []).forEach(function (n) { n.classList.add('is-on'); }); } });
        lit = ids;
        if (beat >= 0) {
          var barText = 'Bar ' + barNumber(model, Math.max(0, measure)) + ' / ' + barNumber(model, model.count - 1);
          if (position.textContent !== barText) position.textContent = barText;
          updateTimeline(currentPerformanceBeat(player));
        }
        updateNoteList(on[0]);
        if (on.length) {
          var msg = eventLabel(on[0], model);
          if (status.textContent !== msg) status.textContent = msg;
        }
      },
      cursor: function (beat) {
        if (roll?.open) { roll.paint(currentPerformanceBeat(player)); return; }
        if (!layout || !cursorEl) return;
        var col = cursorColumns[Math.max(0, floorIndex(cursorTimes, beat + EPS))], best = null;
        if (col && beat <= col.b.t + EPS) {
          var f = col.b.t > col.a.t ? Math.max(0, Math.min(1, (beat - col.a.t) / (col.b.t - col.a.t))) : 0;
          best = { x: col.a.x + (col.b.x - col.a.x) * f, sys: col.sys };
        }
        if (!best || (!player.playing && beat <= EPS)) { cursorEl.setAttribute('opacity', '0'); return; }
        cursorEl.setAttribute('x', best.x - layout.S * 0.5);
        cursorEl.setAttribute('y', best.sys.top);
        cursorEl.setAttribute('height', best.sys.bottom - best.sys.top);
        cursorEl.setAttribute('opacity', '1');
      }
    };

    function clockText(beats) {
      var seconds = Math.max(0, Math.round(player.clock.secondsAt(beats) / player.rate));
      return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }
    function updateTimeline(beat) {
      beat = Math.max(0, Math.min(model.perfTotal, beat));
      seek.value = beat;
      var nowText = clockText(beat), endText = clockText(model.perfTotal);
      // Avoid waking page-wide mutation observers for the same time every frame.
      if (elapsed.textContent !== nowText) elapsed.textContent = nowText;
      if (duration.textContent !== endText) duration.textContent = endText;
      var valueText = nowText + ' of ' + endText;
      if (seek.getAttribute('aria-valuetext') !== valueText) seek.setAttribute('aria-valuetext', valueText);
    }
    seek.addEventListener('input', function () {
      var target = +seek.value, was = player.playing;
      if (was) player.halt();
      player.pos = target;
      var written = writtenBeat(model, player.pos);
      player.ui.cursor(written); updateTimeline(player.pos);
      navigation.go(Math.max(0, measureAt(written)), { source: 'timeline', noSeek: true });
      if (was) player.play();
    });
    updateTimeline(0);
    function togglePlay() { if (compare && compare.playing) compare.pause(); else if (player.loading) player.stop(); else if (player.playing) player.pause(); else player.requestPlay(); }
    playBtn.addEventListener('click', togglePlay);
    function onSpace(event) {
      if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest('input, select, textarea, button, summary, a, [contenteditable="true"], [role="slider"]')) return;
      event.preventDefault(); togglePlay();
    }
    fig.addEventListener('keydown', onSpace);
    paper.tabIndex = 0;
    paper.setAttribute('role', 'region');
    paper.setAttribute('aria-label', (score.title || 'Score') + ' notation. Space to play or pause.');
    // Stop means "back to the start", so the saved practice place goes back there too;
    // otherwise the next visit or arrangement would resume where playback was stopped.
    function forgetPlace() {
      restoreBar = null; playbackBar = -1;
      if (practice) practice.remember(measureAt(writtenBeat(model, player.pos)));
    }
    stopBtn.addEventListener('click', function () { player.stop(); navigation.reset(); forgetPlace(); status.textContent = ''; });
    var speedBefore = null, tools = beatTools(player);
    function setSpeed(percent) {
      tempo.value = percent;
      tempoOut.textContent = tempo.value + '%';
      player.rate = +tempo.value / 100;
      updateTimeline(currentPerformanceBeat(player));
    }
    tempo.addEventListener('input', function () { setSpeed(tempo.value); if (coach) coach.retune(+tempo.value); });
    [['countIn', ' Count-in before Play'], ['click', ' Click on the beat']].forEach(function (tool) {
      var label = el('label', { class: 'se-check' }), box = el('input', { type: 'checkbox' });
      function show() { box.checked = tools.get(tool[0]); if (coach && coach.run) player.countIn = true; }
      label.append(box, document.createTextNode(tool[1]));
      box.addEventListener('change', function () { tools.set(tool[0], box.checked); });
      tools.onChange(show); show();
      beatSettings.appendChild(label);
    });
    var countBadge = el('div', { class: 'se-count', 'aria-hidden': 'true', hidden: '' });
    workspace.appendChild(countBadge);
    function changeSound() { player.setSound(inst.value || score.instrument || 'piano', !!inst.value, quality.value === 'sampled'); }
    inst.addEventListener('change', changeSound);
    quality.addEventListener('change', changeSound);
    loop.addEventListener('change', function () { if (coach && coach.run && !loop.checked) coach.end(); player.loop = loop.checked; navigation.refresh(); });
    clearLoop.addEventListener('click', function () { clearLoopRange(); status.textContent = 'Loop range cleared.'; });
    muteBoxes.forEach(function (cb, i) { cb.addEventListener('change', function () {
      partsPanel?.clear();
      player.setMuted(i, !cb.checked);
      soloBtns.forEach(function (btn) { btn.setAttribute('aria-pressed', 'false'); btn.classList.remove('is-on'); });
      if (roll?.open) roll.paint(currentPerformanceBeat(player));
    }); });
    // Full screen uses the Fullscreen API where it exists. iPhone Safari has none for elements (and embedded
    // browsers may refuse it), so the figure becomes a fixed overlay that fills the screen instead.
    var expanded = false, wasFull = false;
    function isFull() { return expanded || document.fullscreenElement === fig; }
    function setExpanded(on) {
      expanded = on;
      fig.classList.toggle('se-expanded', on);
      document.documentElement.classList.toggle('se-expanded-lock', on);
      // The top layer escapes lesson wrappers whose transforms or containment would trap position: fixed.
      if (on && fig.showPopover) {
        fig.setAttribute('popover', 'manual');
        try { fig.showPopover(); } catch (err) { fig.removeAttribute('popover'); }
      } else if (!on && fig.hasAttribute('popover')) {
        try { fig.hidePopover(); } catch (err) { /* already closed */ }
        fig.removeAttribute('popover');
      }
      fullscreenChanged();
    }
    full.addEventListener('click', function () {
      if (player.playing) player.schedule(REDRAW_LOOKAHEAD);
      if (expanded) { setExpanded(false); return; }
      if (document.fullscreenElement === fig) { document.exitFullscreen().catch(function () {}); return; }
      if (fig.requestFullscreen && document.fullscreenEnabled) fig.requestFullscreen().catch(function () { setExpanded(true); });
      else setExpanded(true);
    });
    function setScreenFit(on) {
      screenFit = on;
      fitButton.setAttribute('aria-pressed', String(on));
      lastDrawWidth = null;
      queueDraw();
    }
    fitButton.addEventListener('click', function () {
      setScreenFit(!screenFit);
    });
    function fullscreenChanged() {
      var on = isFull();
      if (on === wasFull) return;
      wasFull = on;
      fullText.textContent = on ? 'Exit full screen' : 'Full screen';
      fullIcon.textContent = on ? '✕' : '⛶';
      full.title = on ? 'Exit full screen (Esc)' : 'Full screen';
      full.setAttribute('aria-pressed', String(on));
      full.setAttribute('aria-label', on ? 'Exit full screen' : 'Show the score full screen');
      queueDraw();
    }
    document.addEventListener('fullscreenchange', fullscreenChanged);
    function onKey(e) {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (!practiceId && settings.open && settings.contains(e.target)) { e.preventDefault(); settings.open = false; settingsSummary.focus(); return; }
      // preventDefault also tells creation-app.js to leave its own expanded workspace alone.
      if (expanded) { e.preventDefault(); setExpanded(false); full.focus({ preventScroll: true }); }
    }
    document.addEventListener('keydown', onKey);
    // The options open as a panel over the score, so close it when the reader goes back to the music.
    function onOutside(e) { if (settings.open && !settings.contains(e.target)) settings.open = false; }
    if (!practiceId) document.addEventListener('pointerdown', onOutside);

    var COMPACT_KEY = 'classroomos:score-compact';
    function setCompact(on, save) {
      workspace.classList.toggle('se-compact', on);
      if (practiceId) {
        more.textContent = 'Focus view';
        more.setAttribute('aria-pressed', String(on));
        more.removeAttribute('aria-expanded');
        more.removeAttribute('aria-label');
        more.title = 'Show a smaller toolbar with more room for notation';
      } else {
        more.textContent = on ? '▾' : '▴';
        more.setAttribute('aria-expanded', String(!on));
        more.setAttribute('aria-label', on ? 'Show all controls' : 'Hide extra controls');
        more.title = on ? 'Show all controls' : 'Fewer controls, more score';
        if (on) settings.open = false;
      }
      if (save) try { root.localStorage.setItem(COMPACT_KEY, on ? '1' : '0'); } catch (err) { /* private mode */ }
    }
    more.addEventListener('click', function () { setCompact(!workspace.classList.contains('se-compact'), true); });
    var compact = false;
    try { compact = root.localStorage.getItem(COMPACT_KEY) === '1'; } catch (err) { /* private mode */ }
    setCompact(compact);

    var HEIGHT_KEY = 'classroomos:score-pane-height';
    function paneMax() { return Math.max(320, Math.round((root.visualViewport ? root.visualViewport.height : root.innerHeight) - 16)); }
    function setPaneHeight(px, save) {
      if (px == null) {
        workspace.style.removeProperty('height'); workspace.style.removeProperty('min-height');
        grip.removeAttribute('aria-valuenow');
        if (save) try { root.localStorage.removeItem(HEIGHT_KEY); } catch (err) { /* private mode */ }
        return;
      }
      px = Math.round(Math.max(240, Math.min(paneMax(), px)));
      workspace.style.height = px + 'px'; workspace.style.minHeight = '0';
      grip.setAttribute('aria-valuemin', '240'); grip.setAttribute('aria-valuemax', String(paneMax())); grip.setAttribute('aria-valuenow', String(px));
      if (save) try { root.localStorage.setItem(HEIGHT_KEY, String(px)); } catch (err) { /* private mode */ }
    }
    try { var savedHeight = +root.localStorage.getItem(HEIGHT_KEY); if (savedHeight > 0) setPaneHeight(savedHeight); } catch (err) { /* private mode */ }
    var dragFrom = null;
    grip.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.preventDefault();
      dragFrom = { y: e.clientY, h: workspace.getBoundingClientRect().height };
      grip.setPointerCapture(e.pointerId);
      workspace.classList.add('se-resizing');
    });
    grip.addEventListener('pointermove', function (e) { if (dragFrom) setPaneHeight(dragFrom.h + e.clientY - dragFrom.y); });
    function endDrag() {
      if (!dragFrom) return;
      dragFrom = null; workspace.classList.remove('se-resizing');
      setPaneHeight(workspace.getBoundingClientRect().height, true);
    }
    grip.addEventListener('pointerup', endDrag);
    grip.addEventListener('pointercancel', endDrag);
    grip.addEventListener('dblclick', function () { setPaneHeight(null, true); });
    grip.addEventListener('keydown', function (e) {
      var h = workspace.getBoundingClientRect().height;
      if (e.key === 'ArrowUp') setPaneHeight(h - 40, true);
      else if (e.key === 'ArrowDown') setPaneHeight(h + 40, true);
      else if (e.key === 'End') setPaneHeight(paneMax(), true);
      else if (e.key === 'Home') setPaneHeight(null, true);
      else return;
      e.preventDefault();
    });

    // Click a note: hear it, and start playback from there next time.
    svgWrap.addEventListener('click', function (e) {
      var g = e.target.closest && e.target.closest('.se-ev, .se-tab-note');
      if (!g || !layout) return;
      var ev = layout.events[+g.getAttribute('data-i')];
      if (!ev || ev.kind !== 'note') return;
      if (e.shiftKey) {
        setLoopBars(selectedBar, measureAt(ev.abs));
        status.textContent = 'Looping bars ' + barNumber(model, loopBars.from) + '–' + barNumber(model, loopBars.to) + '. Press Play.';
        return;
      }
      selectEvent(ev);
    });

    function selectEvent(ev) {
      if (!ev) return;
      var c = context(), st = model.staves[ev.staff];
      if (!player.playing && ev.kind === 'note') ev.pitches.forEach(function (p) {
        root.MusicSynth.startVoice(c, audio.out, player.instOverride ? player.instrument : (st.instrument || player.instrument), p.midi + (Number(score.playbackTranspose) || 0), 0.75, c.currentTime, null, { samples: player.samples, sampleInstrument: player.instOverride ? player.instrument : player.sampleInstrument(ev.staff) }).release(c.currentTime + 0.6);
      });
      player.seek(ev.abs);
      navigation.select(measureAt(ev.abs));
      selectedBar = measureAt(ev.abs); showGuide(selectedBar); updateTimeline(player.pos);
      if (practice) practice.remember(selectedBar);
      position.textContent = 'Bar ' + barNumber(model, selectedBar) + ' / ' + barNumber(model, model.count - 1);
      status.textContent = eventLabel(ev, model) + (player.playing ? ' — playing from here' : ' — press Play to start here');
      updateNoteList(ev);
    }

    pitchToggle.addEventListener('click', function () { root.MusicNotation.setPreferences({ pitchNames: !root.MusicNotation.preferences.pitchNames }); });
    colorToggle.addEventListener('click', function () { root.MusicNotation.setPreferences({ noteColors: !root.MusicNotation.preferences.noteColors }); });
    noteListToggle.addEventListener('click', function () {
      var open = noteList.hasAttribute('hidden');
      if (open) { noteList.removeAttribute('hidden'); renderNoteList(); } else noteList.setAttribute('hidden', '');
      noteListToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      noteListToggle.textContent = open ? 'Hide note list' : 'Show note list';
    });
    var offPreferences = root.MusicNotation.onPreferencesChange(function () { layout = null; updatePreferenceButtons(); requestAnimationFrame(draw); });
    function fingeringSpacingChanged(e) { if (!e.detail.reach) { layout = null; requestAnimationFrame(draw); } }
    root.addEventListener('score-fingering:change', fingeringSpacingChanged);
    updatePreferenceButtons();

    draw();
    if (windowed) paper.addEventListener('scroll', onPaperScroll, { passive: true });
    displaySettings.append(pitchToggle, colorToggle, noteListToggle, printButton);
    if (practiceId) {
      var readingSize = el('button', { type: 'button' }, 'Reading size');
      readingSize.addEventListener('click', function () { closeIfModal(); navigation.fit('reading'); });
      // Page view settings get their own group at the top of the dialog.
      var viewSettings = el('fieldset', { class: 'se-view-settings' });
      viewSettings.appendChild(el('legend', {}, 'View'));
      function choice(label, name, options) {
        var wrap = el('label', { class: 'se-view-choice' });
        var select = el('select', { 'data-view': name });
        options.forEach(function (o) { select.appendChild(el('option', { value: o[0] }, o[1])); });
        select.addEventListener('change', function () { var patch = {}; patch[name] = select.value; setView(patch); });
        wrap.append(el('span', {}, label), select);
        viewSettings.appendChild(wrap);
        return wrap;
      }
      var layoutChoice = choice('Layout', 'layout', [['page', 'Page view'], ['lines', 'Line view']]);
      var fitChoice = choice('Show', 'fit', [['page', 'Whole page'], ['width', 'Page width']]);
      var sizeChoice = choice('Staff size', 'size', Object.keys(PAGE_SIZES).map(function (k) { return [k, PAGE_SIZES[k].label]; }));
      viewSettings.append(more, readingSize);
      viewColumn.prepend(viewSettings);
      syncViewControls = function () {
        var showing = paged() ? 'page' : 'lines';
        layoutChoice.querySelector('select').disabled = screenFit;
        layoutChoice.querySelector('select').value = showing;
        fitChoice.querySelector('select').value = pageFit();
        sizeChoice.querySelector('select').value = view.size;
        fitChoice.hidden = sizeChoice.hidden = showing !== 'page';
        readingSize.hidden = showing === 'page';
      };
      syncViewControls();
      noteListToggle.addEventListener('click', function () {
        closeIfModal();
        if (!noteList.hidden) {
          noteList.scrollIntoView({ block: 'nearest' });
          noteList.querySelector('button')?.focus({ preventScroll: true });
        }
      });
      printButton.addEventListener('click', function () { closeIfModal(); }, { capture: true });
    }
    // Layout: notation size, note spacing, line spacing, and which staves to draw. Shared by every
    // score on the page and by Print score, so a handout can be arranged to fit the paper.
    var layoutSettings = el('fieldset', { class: 'se-view-settings se-layout-settings' });
    // In practice mode the <details> summary already shows this title, so the legend is for assistive tech only.
    layoutSettings.appendChild(el('legend', practiceId ? { class: 'se-sr-only' } : {}, 'Layout and staves'));
    var layoutControls = [];
    function layoutSlider(label, key, min, max) {
      var wrap = el('label', { class: 'se-view-choice se-layout-slider' });
      var out = el('output', {}, '');
      var input = el('input', { type: 'range', min: String(min), max: String(max), step: '5', 'aria-label': label });
      function show() { input.value = String(Math.round(layoutPrefs[key] * 100)); out.textContent = input.value + '%'; }
      input.addEventListener('input', function () { layoutPrefs[key] = input.value / 100; out.textContent = input.value + '%'; });
      input.addEventListener('change', saveLayoutPrefs);
      wrap.append(el('span', {}, label), input, out);
      layoutSettings.appendChild(wrap);
      layoutControls.push(show); show();
    }
    layoutSlider('Notation size', 'scale', 60, 180);
    layoutSlider(practiceId ? 'Note spacing' : 'Note spacing (stretch / squeeze)', 'hgap', 60, 180);
    layoutSlider(practiceId ? 'Staff and line spacing' : 'Space between staves and lines', 'vgap', 40, 180);
    var spreadWrap = el('label', { class: 'se-view-choice' });
    var spreadBox = el('input', { type: 'checkbox' });
    spreadBox.addEventListener('change', function () { layoutPrefs.spread = spreadBox.checked; saveLayoutPrefs(); });
    spreadWrap.append(el('span', {}, practiceId ? 'Fill page height' : 'Spread lines down each page'), spreadBox);
    layoutSettings.appendChild(spreadWrap);
    layoutControls.push(function () { spreadBox.checked = layoutPrefs.spread; });
    if (model.staves.length > 1) {
      var staffBox = el('div', { class: 'se-layout-staves', role: 'group', 'aria-label': 'Staves to show' });
      staffBox.appendChild(el('span', { class: 'se-layout-staves-title' }, practiceId ? 'Visible staves' : 'Show these staves (hidden ones still play)'));
      var staffChecks = model.staves.map(function (st, si) {
        var box = el('input', { type: 'checkbox' });
        var clefName = ({ treble: 'treble', bass: 'bass', alto: 'alto', tenor: 'tenor' })[st.clef] || st.clef;
        var lab = el('label', { class: 'se-layout-staff' });
        lab.append(box, el('span', {}, (st.label || 'Staff ' + (si + 1)) + ' · ' + clefName + ' clef'));
        box.addEventListener('change', function () {
          var hiddenNow = model.staves.map(function (_, i) { return i; }).filter(function (i) { return i === si ? !box.checked : !staffChecks[i].checked; });
          if (hiddenNow.length >= model.staves.length) { box.checked = true; return; }
          if (hiddenNow.length) layoutPrefs.hidden[model.id] = hiddenNow; else delete layoutPrefs.hidden[model.id];
          saveLayoutPrefs();
        });
        staffBox.appendChild(lab);
        return box;
      });
      layoutSettings.appendChild(staffBox);
      layoutControls.push(function () { var hs = hiddenStaves(model); staffChecks.forEach(function (box, i) { box.checked = !hs[i]; }); });
    }
    var layoutReset = el('button', { type: 'button', class: 'se-toggle' }, 'Reset layout');
    layoutReset.addEventListener('click', function () {
      layoutPrefs.scale = layoutPrefs.hgap = layoutPrefs.vgap = 1; layoutPrefs.spread = false; delete layoutPrefs.hidden[model.id];
      saveLayoutPrefs();
    });
    layoutSettings.appendChild(layoutReset);
    layoutControls.forEach(function (f) { f(); });
    function layoutChanged() { layoutControls.forEach(function (f) { f(); }); layout = null; lastDrawWidth = null; requestAnimationFrame(draw); }
    root.addEventListener('score-layout:change', layoutChanged);
    if (practiceId) {
      // Settings is a rail of emoji: each opens only its own group, pressing it again folds the
      // palette back to the rail. The open group is remembered per browser.
      layoutSettings.querySelector('legend').classList.remove('se-sr-only');
      layoutSettings.querySelector('legend').textContent = 'Layout';
      notationColumn.appendChild(layoutSettings);
      var panes = [['sound', '🔊', 'Playback', soundSettings], ['view', '👁️', 'View', viewSettings],
        ['notation', '🎼', 'Notation', displaySettings], ['layout', '📐', 'Layout and staves', layoutSettings]];
      if (partSettings !== settingsBar) panes.push(['parts', '🎚️', 'Parts to hear', partSettings]);
      var PANE_KEY = 'classroomos-score-pane', paneOpen = null;
      try { paneOpen = root.localStorage.getItem(PANE_KEY); } catch (e) { /* optional */ }
      if (!panes.some(function (p) { return p[0] === paneOpen; })) paneOpen = null;
      var rail = el('div', { class: 'se-rail', role: 'toolbar', 'aria-label': 'Settings groups' });
      var railTag = Math.random().toString(36).slice(2, 8);
      var railButtons = panes.map(function (p) {
        p[3].id = 'se-pane-' + p[0] + '-' + railTag;
        var b = el('button', { type: 'button', class: 'se-rail-btn', title: p[2], 'aria-label': p[2], 'aria-controls': p[3].id, 'aria-expanded': 'false' });
        b.appendChild(el('span', { class: 'se-rail-ico', 'aria-hidden': 'true' }, p[1]));
        b.addEventListener('click', function () { showPane(paneOpen === p[0] ? null : p[0], true); });
        rail.appendChild(b);
        return b;
      });
      var railClose = el('button', { type: 'button', class: 'se-rail-btn se-rail-close', title: 'Hide settings', 'aria-label': 'Hide settings' }, '✕');
      railClose.addEventListener('click', function () { dismissSettings.click(); });
      rail.appendChild(railClose);
      var showPane = function (name, remember) {
        paneOpen = name;
        panes.forEach(function (p, i) {
          var on = p[0] === name;
          p[3].hidden = !on;
          railButtons[i].setAttribute('aria-expanded', String(on));
          railButtons[i].classList.toggle('is-on', on);
        });
        settings.classList.toggle('se-rail-collapsed', !name);
        if (remember) { try { if (name) root.localStorage.setItem(PANE_KEY, name); else root.localStorage.removeItem(PANE_KEY); } catch (e) { /* optional */ } }
      };
      settings.classList.add('se-tabbed');
      settingsBar.before(rail);
      showPane(paneOpen, false);
    } else settingsBar.appendChild(layoutSettings);
    var offFingering;
    withFingering(function (F) {
      if (!player.destroyed) offFingering = F.install(fig, score, displaySettings, addSettingsHelp);
    });
    var violinOptions = options?.violinFingering;
    var violinStaves = score.staves.flatMap(function (staff, index) {
      if (violinOptions) return index === 0 ? [index] : [];
      var instrument = staff.instrument || score.instrument;
      return instrument === 'violin' || ((instrument === 'strings' || !instrument) && /\bviolin\b/i.test(staff.label || '')) ? [index] : [];
    });
    var violinPrint;
    player.printOptions = function () {
      var piano = fig.scoreFingeringPrint?.();
      if (!piano || !violinPrint) return violinPrint || piano;
      return Object.assign({}, piano, violinPrint, { note: [piano.note, violinPrint.note].filter(Boolean).join(' '), legend: [piano.legend, violinPrint.legend].filter(Boolean).join(' · ') });
    };
    if (violinStaves.length && (!violinOptions || violinOptions.enabled)) {
      import(new URL('score-violin-fingering.mjs', scriptUrl || location.href).href).then(function (V) {
        if (player.destroyed) return;
        var planned;
        function planViolin(target) {
          return V.plan(target, violinStaves, violinOptions?.position);
        }
        function showViolin(show) {
          if (show && !planned) planned = planViolin(model);
          model.violinFingerings = show ? planned : null;
          violinPrint = show ? { violinPlan: planViolin, note: V.legend, legend: V.printKey } : null;
          layout = null;
          draw();
        }
        if (violinOptions) {
          showViolin(true);
          violinOptions.onPlan?.(model, planned, V.legend);
          return;
        }
        var toggle = el('button', { type: 'button', class: 'se-toggle se-fingering-toggle', 'aria-pressed': 'false' }, 'Violin finger numbers');
        var legend = el('p', { class: 'se-fingering-key', hidden: '' }, V.legend);
        toggle.addEventListener('click', function () {
          var show = toggle.getAttribute('aria-pressed') !== 'true';
          toggle.setAttribute('aria-pressed', String(show));
          toggle.classList.toggle('is-on', show);
          if (!addSettingsHelp) legend.hidden = !show;
          showViolin(show);
        });
        if (addSettingsHelp) displaySettings.appendChild(addSettingsHelp(toggle, 'Violin fingering help', V.legend));
        else displaySettings.append(toggle, legend);
      }).catch(function (error) { console.error('Could not load violin fingerings:', error); });
    }
    fig.insertBefore(noteList, cap);
    var pieceGroup = fig.closest('details.composer-piece-group');
    function onPieceToggle() {
      if (!pieceGroup.open) {
        if (practice) { if (player.loading) player.halt(); else player.pause(); }
        else player.stop();
        status.textContent = '';
      }
      else { layout = null; requestAnimationFrame(draw); }
    }
    if (pieceGroup) pieceGroup.addEventListener('toggle', onPieceToggle);
    var drawFrame = 0;
    function queueDraw() { if (!drawFrame) drawFrame = requestAnimationFrame(function () { drawFrame = 0; draw(); }); }
    var observer;
    if (root.ResizeObserver) { observer = new ResizeObserver(queueDraw); observer.observe(paper); }
    else root.addEventListener('resize', draw);
    player.destroy = function () {
      if (coach) coach.destroy();
      if (compare) compare.destroy();
      player.stop(); player.destroyed = true;
      if (player.strips) player.strips.forEach(function (strip) { strip.nodes.forEach(function (node) { node.disconnect(); }); });
      if (observer) observer.disconnect(); else root.removeEventListener('resize', draw);
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
      if (expanded) { expanded = false; fig.classList.remove('se-expanded'); document.documentElement.classList.remove('se-expanded-lock'); if (fig.hasAttribute('popover')) { try { fig.hidePopover(); } catch (err) { /* closed */ } fig.removeAttribute('popover'); } }
      if (offPreferences) offPreferences();
      if (offFingering) offFingering();
      if (practice) {
        practice.destroy();
        if (settings.open) settings.close();
        settings.remove();
      }
      if (pieceGroup) pieceGroup.removeEventListener('toggle', onPieceToggle);
      navigation.destroy();
      fig.removeEventListener('keydown', onSpace);
      root.removeEventListener('score-fingering:change', fingeringSpacingChanged);
      root.removeEventListener('score-layout:change', layoutChanged);
      if (windowed) paper.removeEventListener('scroll', onPaperScroll);
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(drawFrame);
      players.delete(player);
      if (fig.scorePlayer === player) delete fig.scorePlayer;
    };
    return player;
  }

  // ── Embeds ────────────────────────────────────────────────────────────────
  var scriptUrl = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : null;
  var library = null;
  function loadLibrary() {
    if (!library) {
      var url = new URL('../../data/score-library.json', scriptUrl || location.href);
      library = fetch(url).then(function (r) {
        if (!r.ok) throw new Error('score library ' + r.status);
        return r.json();
      }).catch(function (err) { library = null; throw err; });
    }
    return library;
  }

  // Each piece is also published on its own (data/scores/<id>.json, written by build:dist
  // and served by serve-local.js), so a page with one sonata doesn't download the
  // whole 500 KB library. Any other server falls back to the full library.
  var pieces = Object.create(null);
  // A server without data/scores/ (the dev server's static mirrors, GitHub's raw view) answers 404 for
  // every split file; after the first one, go straight to the library instead of asking again.
  var splitUnavailable = false;
  function fetchScoreAsset(filename) {
    if (splitUnavailable) {
      var skipped = new Error('Split score files are not published here.');
      skipped.status = 404;
      return Promise.reject(skipped);
    }
    var url = new URL('../../data/scores/' + filename + '.json', scriptUrl || location.href);
    return fetch(url).then(function (response) {
      if (!response.ok) {
        if (response.status === 404) splitUnavailable = true;
        var error = new Error('Score request failed (' + response.status + ').');
        error.status = response.status;
        throw error;
      }
      return response.json();
    });
  }
  function loadScore(id) {
    if (!pieces[id]) {
      pieces[id] = fetchScoreAsset(encodeURIComponent(id)).catch(function (error) {
        if (error.status !== 404) throw error;
        return loadLibrary().then(function (lib) { return lib.scores && lib.scores[id]; });
      }).then(function (score) {
        if (!score) throw new Error('Unknown score "' + id + '".');
        return Object.assign({}, score, { id: id });
      }).catch(function (error) {
        delete pieces[id];
        throw error;
      });
    }
    return pieces[id];
  }
  var previews = Object.create(null);
  function loadScorePreview(id) {
    if (!previews[id]) {
      previews[id] = fetchScoreAsset(encodeURIComponent(id) + '.preview').catch(function (error) {
        delete previews[id];
        throw error;
      });
    }
    return previews[id];
  }
  function loadScoreTitles() {
    return fetchScoreAsset('index').catch(function (error) {
      if (error.status !== 404) throw error;
      return loadLibrary().then(function (lib) {
        return Object.fromEntries(Object.entries(lib.scores).map(function (pair) { return [pair[0], pair[1].title]; }));
      });
    });
  }

  function injectCss() {
    // Pages that already link the stylesheet (with or without a ?v= cache key) must not get a second copy.
    if (document.querySelector('link[data-score-css], link[rel="stylesheet"][href*="score-engine.css"]')) return;
    var link = el('link', { rel: 'stylesheet', href: new URL('../css/score-engine.css', scriptUrl || location.href).href, 'data-score-css': '' });
    document.head.appendChild(link);
  }

  function showScoreLoading(fig, id, title) {
    injectCss();
    var panel = el('div', { class: 'se-selection-loading', 'data-no-print': '' });
    var status = el('p', { class: 'se-loading', role: 'status' }, title ? 'Loading ' + title + '…' : 'Loading score…');
    status.prepend(el('span', { class: 'se-spinner', 'aria-hidden': 'true' }));
    panel.appendChild(status);
    fig.insertBefore(panel, fig.firstChild);
    loadScorePreview(id).then(function (score) {
      if (!status.isConnected || fig.closest('[hidden]')) return;
      var model = openingModel(previewStaves(score, 12), 12, id + '-loading');
      var layout = engrave(model, Math.max(280, (panel.clientWidth || 640) - 2));
      var excerpt = model.count === 1 ? 'Opening measure' : 'Opening ' + model.count + ' measures';
      if (score.staves.length > model.staves.length) excerpt += ' · selected parts';
      if (!title) status.lastChild.textContent = 'Loading ' + score.title + '…';
      panel.appendChild(el('p', { class: 'se-preview-caption' }, excerpt));
      var preview = el('div', { class: 'se-selection-preview', tabindex: '0', 'aria-label': excerpt });
      preview.innerHTML = '<svg class="se-score" data-contrast-guard-skip aria-hidden="true" viewBox="0 0 ' +
        layout.width + ' ' + layout.height + '">' + layout.svg + '</svg>';
      panel.appendChild(preview);
    }).catch(function () { /* The full score can still load if the preview is unavailable. */ });
    return panel;
  }

  function afterScorePaint() {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () { setTimeout(resolve, 0); });
    });
  }

  function openScore(fig, title) {
    if (fig.scorePlayer) return Promise.resolve(fig.scorePlayer);
    if (fig.scoreRequest) return fig.scoreRequest;
    var priorError = fig.querySelector(':scope > .se-selection-error');
    if (priorError) priorError.remove();
    var id = fig.getAttribute('data-score');
    var loading = showScoreLoading(fig, id, title);
    fig.scoreRequest = Promise.all([loadScore(id), afterScorePaint()]).then(function (result) {
      if (fig.closest('[hidden]') || !fig.isConnected) return null;
      var group = fig.closest('details.composer-piece-group');
      if (group && !group.open) return null;
      loading.remove();
      var player = render(fig, result[0]);
      if (player) fig.dispatchEvent(new CustomEvent('score:data', { detail: { score: result[0] } }));
      return player;
    }).catch(function () {
      var retry = el('button', { type: 'button' }, 'Retry');
      var error = el('p', { class: 'se-error se-selection-error', role: 'status' }, 'Sheet music could not load. ');
      error.appendChild(retry);
      fig.insertBefore(error, fig.firstChild);
      retry.addEventListener('click', function () { openScore(fig, title); });
      return null;
    }).finally(function () {
      loading.remove();
      fig.scoreRequest = null;
    });
    return fig.scoreRequest;
  }

  function boot() {
    document.querySelectorAll('figure[data-score]').forEach(function (fig) {
      if (fig.closest('.composer-work-panel')) return;
      var group = fig.closest('details.composer-piece-group');
      if (group) {
        group.addEventListener('toggle', function () { if (group.open) openScore(fig); });
        if (!group.open) return;
      }
      if (!fig.closest('[hidden]')) openScore(fig);
    });
  }

  // The first `bars` bars of a score as a model of their own, ending on a plain barline.
  function openingModel(score, bars, suffix) {
    var cut = function (text) { return String(text || '').split('|').slice(0, bars).join('|').replace(/:\s*$/, ''); };
    var copy = JSON.parse(JSON.stringify(score));
    copy.id = (score.id || 'score') + '-' + suffix;
    copy.ending = 'open'; delete copy.sections;
    copy.staves.forEach(function (st) {
      if (st.voices) st.voices.forEach(function (v) { v.notes = cut(v.notes); }); else st.notes = cut(st.notes);
    });
    var model = prepare(copy); analyse(model);
    return model;
  }

  // A small engraving of a score's first bars (shelf covers, previews): cheap even for a whole symphony.
  // A cover is a fixed box, so the preview is always one system of at most two staves: a dozen
  // orchestral staves scaled into a thumbnail is a grey smear, and a second system gets cropped.
  // Ensembles show their two busiest staves in the opening bars (score order kept), so the cover
  // shows the tune rather than resting winds.
  function previewStaves(score, bars) {
    if (score.staves.length <= 2) return score;
    var busy = score.staves.map(function (st, si) {
      var count = 0;
      (st.voices || [{ notes: st.notes }]).forEach(function (voice) {
        try {
          parseStaff(String(voice.notes || '').split('|').slice(0, bars).join('|'), 'preview').forEach(function (bar) {
            bar.events.forEach(function (ev) { if (ev.kind === 'note') count += 1; });
          });
        } catch (err) { /* an unparsable cut just counts as quiet */ }
      });
      return { si: si, count: count };
    });
    var keep = busy.slice().sort(function (a, b) { return b.count - a.count || a.si - b.si; }).slice(0, 2)
      .map(function (b) { return b.si; }).sort(function (a, b) { return a - b; });
    var copy = JSON.parse(JSON.stringify(score));
    // Bar marks (repeats, key and time changes) are read from the first staff; keep them on whichever leads.
    copy.staves = keep.map(function (si) { return copy.staves[si]; });
    copy.grand = false;
    return copy;
  }
  function previewSvg(score, bars, width) {
    bars = Math.max(1, bars || 2);
    var source = previewStaves(score, bars), out = null;
    for (var n = bars; n >= 1; n -= 1) {
      // Justified, so a short opening (one held chord) spans the plate like a full line does.
      try { var model = openingModel(source, n, 'preview'); model.score.justifyLast = true; out = engrave(model, width || 640); } catch (err) { out = null; continue; }
      if (out.systems.length <= 1) break;
    }
    if (!out && source !== score) out = engrave(openingModel(score, bars, 'preview'), width || 640);
    if (!out) throw new Error((score.id || 'score') + ': no preview');
    var sys = out.systems[0], top = 0, height = out.height;
    if (out.systems.length > 1 && sys) { top = Math.max(0, sys.top - out.S); height = out.systems[1].top - top; }
    return '<svg class="se-score" data-contrast-guard-skip aria-hidden="true" viewBox="0 ' + top + ' ' + out.width + ' ' + height + '">' + out.svg + '</svg>';
  }

  // ── Lesson print: the opening lines ───────────────────────────────────────
  // A whole piece squeezed into a lesson page is unreadable, so a printed lesson shows each
  // figure marked data-score-print="opening" as its first one or two lines, in the same
  // large-print engraving as the Print score pages. The complete score stays one button away.
  // Engraving units across the ~6.5in of a lesson column: large print a little under the Print score
  // pages' size (staff spaces about 2mm, against 1.75mm in most printed music), so a handout keeps
  // more bars to a line.
  var OPENING_WIDTH = 1150;
  // The first line or two of a score engraved `width` units across a 6.5in column: up to 3in of
  // paper, re-engraved to end on its own last line (a crop above the next line would clip low notes
  // or catch that line's bar number and high beams).
  function opening(score, total, width, readable) {
    var unitsPerInch = width / 6.5, model = null, layout = null;
    // 16 bars fills two lines with room to spare (8 for a full score, which keeps one); fewer if a cut
    // leaves an ending half-open.
    [score.staves.length > 4 ? 8 : 16, 12, 8, 4, 2].some(function (bars) {
      try {
        model = openingModel(score, Math.min(bars, total), 'print');
        layout = engrave(model, width, readable);
        return layout.systems.length > 0;
      } catch (err) { layout = null; return false; }
    });
    if (!layout) return null;
    var systems = layout.systems, kept = 1, shownBars = 0;
    while (kept < Math.min(2, systems.length) && systems[kept].bottom - systems[0].top <= unitsPerInch * 3) kept += 1;
    systems.slice(0, kept).forEach(function (sys) { sys.cols.forEach(function (c) { if (c.barEnd) shownBars += 1; }); });
    if (kept < systems.length) {
      try {
        var exact = openingModel(score, shownBars, 'print');
        exact.score.justifyLast = true;
        var exactLayout = engrave(exact, width, readable);
        if (exactLayout.systems.length === kept) { model = exact; layout = exactLayout; }
      } catch (err) { /* keep the cropped engraving */ }
    }
    return { model: model, layout: layout, kept: kept, shownBars: shownBars };
  }
  function openingFigure(score, excerpt) {
    var staff = score.staves[0], text = staff.voices ? staff.voices[0].notes : staff.notes;
    var segments = String(text || '').split('|');
    if (segments[segments.length - 1].trim() === '') segments.pop();
    var total = segments.length;
    // Large print first. A full score would fill a page with one system at that size, and a dense
    // piano piece can fit only a bar or two to a line, so those print at ordinary engraving size
    // (staff spaces about 1.6mm, like a study score) to show at least four bars.
    var big = score.staves.length > 4;
    var plan = big ? null : opening(score, total, OPENING_WIDTH, true);
    if (!plan || (plan.shownBars < 4 && plan.shownBars < total)) plan = opening(score, total, 1000, false) || plan;
    if (!plan) return null;
    var model = plan.model, layout = plan.layout, systems = layout.systems, kept = plan.kept, shownBars = plan.shownBars;
    var unitsPerInch = layout.width / 6.5;
    var top = Math.max(0, systems[0].top - layout.S * 1.8);
    var bottom = kept < systems.length ? systems[kept].top : layout.height;
    var first = barNumber(model, 0), last = barNumber(model, shownBars - 1);
    var whole = !excerpt && shownBars >= total;
    var bars = function (a, b) { return a === b ? 'bar ' + a : 'bars ' + a + '–' + b; };
    var box = el('div', { class: 'se-print-opening', 'aria-hidden': 'true' });
    // A tall system (a big orchestra) is narrowed to share its page with the text: 4.5in, or 5.5in
    // for a full score, whose dozen staves would otherwise shrink below a study score's size.
    var inches = (bottom - top) / unitsPerInch, cap = score.staves.length > 8 ? 5.5 : 4.5;
    var fit = inches > cap ? ' style="width:' + Math.round(cap / inches * 100) + '% !important"' : '';
    box.innerHTML = '<svg class="se-score" data-contrast-guard-skip' + fit + ' viewBox="0 ' + top + ' ' + layout.width + ' ' + (bottom - top) + '">' + layout.svg + '</svg>';
    var note = whole ? (total === 1 ? 'The whole passage.' : 'All ' + total + ' bars.') :
      'Opening ' + (first < 1 ? (last < 1 ? 'pickup' : 'pickup and ' + bars(1, last)) : bars(first, last)) + ' · full score: open the piece on screen and choose Print score.';
    if (score.source && score.source.label) note += ' Notes: ' + score.source.label + (score.source.license ? ' · ' + score.source.license : '') + '.';
    box.appendChild(el('p', { class: 'se-print-opening-note' }, note));
    return box;
  }
  function prepareLessonOpenings() {
    return Promise.allSettled(Array.from(document.querySelectorAll('figure[data-score][data-score-print="opening"]'), function (fig) {
      if (fig.scoreData || fig.scorePreviewData) return;
      return loadScorePreview(fig.dataset.score).then(function (preview) {
        fig.scorePreviewData = Object.assign({}, preview, { id: fig.dataset.score });
      });
    }));
  }
  function addPrintOpenings() {
    removePrintOpenings();
    if (document.body.classList.contains('se-print-score-active') || document.body.classList.contains('mz-print-rondo')) return;
    document.querySelectorAll('figure[data-score-print="opening"]').forEach(function (fig) {
      var score = fig.scoreData || fig.scorePreviewData;
      if (!score) return;
      var box = openingFigure(score, !fig.scoreData);
      if (!box) return;
      // Chrome strands a heading above an unbreakable box despite break-after: avoid, so the
      // heading just before the figure prints inside the box (the original is hidden in print).
      var heading = fig.previousElementSibling;
      if (heading && /^H[2-6]$/.test(heading.tagName)) {
        var copy = heading.cloneNode(true);
        copy.removeAttribute('id'); copy.removeAttribute('tabindex');
        box.insertBefore(copy, box.firstChild);
        heading.setAttribute('data-se-print-moved', '');
      }
      var paper = fig.querySelector(':scope > .se-paper');
      var cap = fig.querySelector(':scope > figcaption');
      if (paper) paper.after(box); else fig.insertBefore(box, cap);
      // The player, its guide and help are screen-only, but lesson-print-button.js plans page
      // breaks from the screen layout: a 700px player made the figure look page-sized, so it was
      // marked to split and its title stranded at the foot of a page. Tell the planner to skip them.
      fig.querySelectorAll(':scope > :is(.se-workspace, .se-guide, .se-help, .se-status, .se-source)').forEach(function (part) {
        if (part.hasAttribute('data-no-print')) return;
        part.setAttribute('data-no-print', '');
        part.setAttribute('data-se-print-skip', '');
      });
    });
  }
  function removePrintOpenings() {
    document.querySelectorAll('[data-se-print-skip]').forEach(function (part) {
      part.removeAttribute('data-no-print');
      part.removeAttribute('data-se-print-skip');
    });
    document.querySelectorAll('.se-print-opening').forEach(function (box) { box.remove(); });
    document.querySelectorAll('[data-se-print-moved]').forEach(function (h) { h.removeAttribute('data-se-print-moved'); });
  }
  if (typeof window !== 'undefined' && root === window) {
    // lesson-print-button.js asks for print-only content before it plans page breaks;
    // pages without it get the openings on beforeprint.
    root.addEventListener('classroomos:print-prepare', addPrintOpenings);
    root.addEventListener('beforeprint', function () { if (!root.ClassroomOSPrint) addPrintOpenings(); });
    root.addEventListener('afterprint', removePrintOpenings);
  }

  root.ScoreEngine = { loadLibrary: loadLibrary, loadScore: loadScore, loadScoreTitles: loadScoreTitles,
    openScore: openScore, prepareLessonOpenings: prepareLessonOpenings, showScoreLoading: showScoreLoading, afterScorePaint: afterScorePaint, previewSvg: previewSvg, openingFigure: openingFigure, prepare: prepare, analyse: analyse, playList: playList, clockOf: clockOf, engrave: engrave, paginate: paginate, render: render, printScore: printScorePages, preparePrintScore: preparePrintScorePages, parseStaff: parseStaff,
    barNumber: barNumber, barIndexOf: barIndexOf, buildGuide: buildGuide, coverageText: coverageText, writtenBeat: writtenBeat, perfBeat: perfBeat, Player: Player };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () { if (document.hidden) players.forEach(function (p) { if (p.playing) p.pause(); else if (p.loading) p.halt(); }); });
    root.addEventListener('pagehide', function () { players.forEach(function (p) { p.halt(); }); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
