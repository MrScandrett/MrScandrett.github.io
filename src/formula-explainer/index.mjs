import { COLOR_MAP, STROKE_HEX, normalizeSymbolKey, escapeHtml, ROLE_LABELS, ROLE_ORDER, mathHtml } from "./symbols.mjs";
import { fmtNum } from "./format.mjs";
import { FORMULA_CATALOG, physics, matchPhysics } from "./catalog.mjs";
import { constantOrigins } from "./constants.mjs";
import {
  tokenizeExpression, extractLegend, plainItalics, findFormulaExprElement, collectProse,
  mineNotes, describeGenericToken,
} from "./tokens.mjs";
import {
  drawCalcCurve, drawStokes3D, drawStokes2D, drawPipeFlow, drawInverseSquare,
  drawWaveOptics, drawGenericScaling,
} from "./drawing.mjs";
import { buildAutoCalc, labNudge, labWith, labUnit, sliderTitle, singularOne } from "./calculator.mjs";
import { SCENES, registerScene } from "./scenes.mjs";

/* ==========================================================================
   ClassroomOS Interactive Formula Explainer (Site-Wide Engine)
   Makes formulas hoverable/focusable/clickable down to every variable,
   subscript, constant, and operator, paired with a live explanation panel,
   "What If?" parameter slider, and interactive 3D + 2D canvas visualizer.
   Auto-loaded by assets/js/page-modules.js when formula markup is present.
   ========================================================================== */
(function () {
  'use strict';

  if (window.ClassroomOSFormulaExplainer) return;

  var SCRIPT_URL = (document.currentScript && document.currentScript.src) || '';
  var CSS_PATH = SCRIPT_URL
    ? new URL('../css/components/formula-explainer.css', SCRIPT_URL).href
    : '/assets/css/components/formula-explainer.css';

  function injectStyles() {
    if (document.querySelector('link[data-formula-explainer-css]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_PATH;
    link.setAttribute('data-formula-explainer-css', '1');
    (document.head || document.documentElement).appendChild(link);
  }

  var CONTAINER_SELECTORS = [
    '[data-formula]',
    '.fl-formula-box',
    '.cl-formula-box',
    '.equation-box',
    '.ohm-formula-card',
    '.jcm-eq-card',
    '.iceq-card',
    '.cgi-formula-box',
    '.en-formula-box',
    '.rh-formula-box',
    '.pi-formula-box',
    '.td-formula-box',
    '.ue-formula-box',
    '.fg-formula-box',
    '.ap-formula-box',
    '.nl-formula-box',
    '.pd-formula-box',
    '.ug-formula-box',
    '.mc-formula-box',
    '.ntl-formula-box',
    '.vgb-formula-box',
    '.vgg-formula-box',
    '.al-formula-box',
    '.ldv-formula-box',
    '.ec-formula-box',
    '.ae-equation',
    '.em-formula',
    '.en-formula',
    '.four-formula',
    '.fib-formula',
    '.py-formula',
    '.pn-formula',
    '.music-formula',
    '.acd-equation'
  ];

  var uid = 0;

  // Lessons name their formula blocks many ways (kin-eq, ra-eq, te-formula, k-eq ...).
  // These catch them by naming pattern. Pattern matches go through isSafePatternMatch(),
  // which is much stricter than the explicit list above.
  var PATTERN_SELECTORS = [
    '[class~="equation"]', '[class~="formula"]', '[class~="eq"]',
    '[class$="-eq"]', '[class*="-eq "]',
    '[class$="-eqn"]', '[class*="-eqn "]',
    '[class$="-equation"]', '[class*="-equation "]',
    '[class$="-formula"]', '[class*="-formula "]'
  ];
  var EXPLICIT_QUERY = CONTAINER_SELECTORS.join(', ');
  var PATTERN_QUERY = PATTERN_SELECTORS.join(', ');
  var ALL_QUERY = EXPLICIT_QUERY + ', ' + PATTERN_QUERY;

  // A pattern-matched element is upgraded only when it is plainly one static equation:
  // nothing a lesson script fills in or reads, no controls or pictures, one equals sign.
  function isSafePatternMatch(el) {
    if (/^(?:OUTPUT|INPUT|TEXTAREA|SELECT|BUTTON|A|LABEL|SUMMARY|TD|TH|H1|H2|H3|H4|H5|H6)$/.test(el.tagName)) return false;
    if (el.id || el.querySelector('[id]')) return false;
    if (el.closest('[data-fx-upgraded], button, a, label, summary, nav, header, svg, table, [contenteditable], [aria-live], [data-formula-skip]')) return false;
    if (el.querySelector(ALL_QUERY + ', input, select, textarea, button, a, canvas, svg, img, output, table, ul, ol, p, div, [aria-live]')) return false;
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text || text.length > 110) return false;
    if (/[\\→←↔⇌⟶≠;?∑∫Π∏∇∂‖\[\]{}<>≤≥′^\u0300-\u036f]|\.\.\.|…| \| /.test(text)) return false;
    if (/\bd[a-zθ]\s*\/\s*d[a-zθ]\b/.test(text)) return false; // derivatives
    if (el.querySelector(':not(sub):not(sup):not(em):not(i):not(b):not(strong):not(var):not(br)')) return false;
    var sups = el.querySelectorAll('sup');
    for (var su = 0; su < sups.length; su++) if (/[\/+−-]/.test(sups[su].textContent)) return false;
    var equals = text.match(/[=≈∝]/g);
    return !!equals && equals.length <= 3;
  }

  function isInlineInText(el) {
    var display = window.getComputedStyle ? window.getComputedStyle(el).display : '';
    return display === 'inline';
  }

  // Detect formula ID automatically from text if no explicit data-formula was set
  function matchCatalogId(container, exprText) {
    var explicit = container.getAttribute('data-formula');
    if (explicit && FORMULA_CATALOG[explicit]) return explicit;
    var clean = plainItalics(String(exprText || '')).replace(/^[A-Za-z][A-Za-z ]{0,28}:\s*/, '');
    var norm = normalizeSymbolKey(clean).replace(/\s+/g, '').replace(/⁄/g, '/');
    if (/v_t=2r\^2\(ρ_s[-−]ρ_f\)g\/9η/.test(norm)) return 'stokes-vt';
    if (/η=2r\^2\(ρ_s[-−]ρ_f\)g\/\(9v_t\)/.test(norm)) return 'stokes-eta';
    if (/F(_d)?=6πηrv/.test(norm)) return 'stokes-drag';
    if (/∂v\/∂t/.test(norm) && /∇p/.test(norm)) return 'navier-stokes';
    if (/Re=/.test(norm) && /μ/.test(norm)) return 'reynolds-number';
    if (/G[·⋅×\*]?m_1[·⋅×\*]?m_2\/r\^2/.test(norm)) return 'gravitation';
    if (/n_1[·⋅]?sinθ_1=n_2[·⋅]?sinθ_2/.test(norm)) return 'snells-law';
    return matchPhysics(norm);
  }

  var RECORDS = typeof WeakMap === 'function' ? new WeakMap() : { set: function () {}, get: function () {} };

  function attachExplorer(container) {
    if (!container || container.hasAttribute('data-fx-upgraded')) return;
    if (container.hasAttribute('data-formula-skip')) return;
    var knownExpression = matchPhysics(container.textContent || '');
    if (!knownExpression && !container.matches(EXPLICIT_QUERY)) {
      if (!isSafePatternMatch(container)) return;
      // Take apart only what was fully understood: no chains of steps ("a = b = c"), no
      // leftover symbols, no long sentences, and at least one variable to explain.
      var pre = tokenizeExpression(container);
      var preAtoms = pre.segments.filter(function (sg) { return sg.kind === 'atom'; });
      var hasVariable = preAtoms.some(function (sg) { return !sg.isOp && !sg.isNum; });
      if (pre.chained || pre.unparsed || !hasVariable || preAtoms.length > 24) return;
      if (pre.wordMode && preAtoms.length > 18) return;
    }
    // A formula inside a sentence keeps its place in the text; its panel opens below the paragraph.
    var inline = isInlineInText(container);

    var named = container.getAttribute('data-formula');
    var trusted = !!(knownExpression || (named && FORMULA_CATALOG[named]));
    var exprEl = findFormulaExprElement(container, trusted);
    if (!exprEl) return;

    var rawText = (exprEl.textContent || '').replace(/\s+/g, ' ').trim();
    if (!rawText) return;

    var legendData = extractLegend(container);
    var catalogId = matchCatalogId(container, rawText);
    var catalog = catalogId ? FORMULA_CATALOG[catalogId] : null;
    var parsed = tokenizeExpression(exprEl);
    if (catalog && catalog.tokens) {
      var phraseKeys = Object.keys(catalog.tokens).filter(function (k) {
        return /\s/.test(k) || /^[A-Za-z%ℓ∂][^_^\s]*[A-Za-z]/.test(k);
      }).sort(function (a, b) { return b.length - a.length; });
      if (phraseKeys.length) {
        var phraseSet = {};
        phraseKeys.forEach(function (k) { phraseSet[k] = 1; phraseSet[normalizeSymbolKey(k)] = 1; });
        var segs = parsed.segments;
        for (var si0 = 0; si0 < segs.length; si0++) {
          if (segs[si0].kind !== 'atom' || segs[si0].isOp) continue;
          var bestEnd = -1;
          var bestText = '';
          var bestHtml = '';
          var runTextP = segs[si0].text;
          var runHtmlP = segs[si0].html;
          for (var sj0 = si0 + 1; sj0 < segs.length && sj0 <= si0 + 7; sj0++) {
            var nxt = segs[sj0];
            if (nxt.br) break;
            runTextP += nxt.kind === 'atom' ? nxt.text : nxt.text;
            runHtmlP += nxt.kind === 'atom' ? nxt.html : escapeHtml(nxt.text);
            if (nxt.kind !== 'atom') continue;
            var candText = runTextP.replace(/\s+/g, ' ').trim();
            var candKey = normalizeSymbolKey(candText);
            if (phraseSet[candText] || phraseSet[candKey]) {
              bestEnd = sj0;
              bestText = candText;
              bestHtml = runHtmlP;
            }
          }
          if (bestEnd > si0) {
            var baseSeg = segs[si0];
            baseSeg.text = bestText;
            baseSeg.html = bestHtml;
            baseSeg.key = normalizeSymbolKey(bestText);
            baseSeg.isNum = false;
            segs.splice(si0 + 1, bestEnd - si0);
          }
        }
      }
    }
    var atomTokens = parsed.segments.filter(function (s) { return s.kind === 'atom'; });
    // Second chance by token keys: these are the same however the lesson marked up sub- and superscripts.
    if (!catalog) {
      var byKeys = matchPhysics(atomTokens.map(function (a) { return a.key; }).join(''));
      if (byKeys) { catalogId = byKeys; catalog = FORMULA_CATALOG[byKeys]; }
    }
    // Take apart only what was fully understood. Anything with leftover symbols, a chain
    // of steps, or no variable at all is left exactly as the lesson wrote it.
    var understood = atomTokens.length > 0 && atomTokens.length <= 30 && !parsed.unparsed && !parsed.chained &&
      atomTokens.some(function (sg) { return !sg.isOp && !sg.isNum; });
    if (!catalog && !understood) {
      if (exprEl.className === 'cos-fx-sym' && exprEl.parentNode) {
        while (exprEl.firstChild) exprEl.parentNode.insertBefore(exprEl.firstChild, exprEl);
        exprEl.parentNode.removeChild(exprEl);
      }
      return;
    }
    exprEl.setAttribute('data-fx-expr-mark', '');
    if (!catalog) mineNotes(collectProse(container, exprEl), atomTokens);

    container.setAttribute('data-fx-upgraded', '1');
    container.classList.add('cos-fx-box');
    if (inline) container.classList.add('cos-fx-inline');

    // WCAG: interactive buttons inside role="img" would be hidden from AT; convert to labeled region.
    if (container.getAttribute('role') === 'img') {
      container.setAttribute('role', 'region');
    }

    var legendMap = {};
    legendData.entries.forEach(function (entry) {
      if (entry.key && entry.desc) legendMap[entry.key] = entry.desc;
    });

    // State per box
    var simState = catalog && catalog.initSim ? catalog.initSim() : { scale: 1.0 };
    var uniqueList = [];
    var seenKeys = {};
    var tokenMetadata = [];

    atomTokens.forEach(function (seg, idx) {
      var meta = null;
      if (catalog && catalog.tokens) {
        var keyPrime = seg.key.replace(/′/g, "'");
        var keyNoExp = seg.key.replace(/\^[0-9]+(?:\.[0-9]+)?$/, '');
        var keyNoExpPrime = keyPrime.replace(/\^[0-9]+(?:\.[0-9]+)?$/, '');
        meta = catalog.tokens[seg.key] || catalog.tokens[seg.text] || catalog.tokens[keyPrime] ||
          catalog.tokens[keyNoExp] || catalog.tokens[keyNoExpPrime];
      }
      seg.generic = !meta;
      if (!meta) meta = describeGenericToken(seg, atomTokens, legendMap);
      seg.index = idx;
      seg.meta = meta;
      tokenMetadata.push(meta);
      if (!seenKeys[seg.key]) {
        seenKeys[seg.key] = seg;
        uniqueList.push(seg);
      }
    });

    // Rebuild exprEl with inline .cos-fx-token buttons. A single top-level division is
    // drawn as a real stacked fraction, with the fraction bar standing in for "/".
    exprEl.innerHTML = '';
    exprEl.classList.add('cos-fx-sym');
    exprEl.setAttribute('role', 'group');
    exprEl.setAttribute('aria-label', 'Formula. Each symbol is a button that explains it.');

    var frac = parsed.fraction && !inline && !container.hasAttribute('data-formula-inline') ? parsed.fraction : null;
    var fracEl = null, numEl = null, denEl = null;
    if (frac) {
      exprEl.classList.add('has-frac');
      fracEl = document.createElement('span');
      fracEl.className = 'cos-fx-frac';
      numEl = document.createElement('span');
      numEl.className = 'cos-fx-num';
      denEl = document.createElement('span');
      denEl.className = 'cos-fx-den';
      fracEl.appendChild(numEl);
    }

    var tokenButtons = [];
    parsed.segments.forEach(function (seg, si) {
      var target = exprEl;
      if (frac && si > frac.eq) {
        if (si === frac.eq + 1) {
          exprEl.appendChild(document.createTextNode(' '));
          exprEl.appendChild(fracEl);
        }
        target = si < frac.slash ? numEl : si > frac.slash ? denEl : fracEl;
      }
      if (seg.kind !== 'atom') {
        target.appendChild(seg.br ? document.createElement('br') : document.createTextNode(seg.text));
        return;
      }
      var isBar = !!frac && si === frac.slash;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cos-fx-token' + (seg.meta.colorRole === 'op' ? ' is-operator' : '') + (isBar ? ' cos-fx-bar' : '');
      btn.setAttribute('data-fx-index', String(seg.index));
      btn.setAttribute('data-fx-key', seg.key);
      btn.setAttribute('aria-label', seg.meta.symbol.replace(/_/g, ' ') + ': ' + seg.meta.title);
      btn.style.setProperty('--fx-token-color', COLOR_MAP[seg.meta.colorRole] || COLOR_MAP.neutral);
      btn.innerHTML = isBar ? '<span class="cos-fx-bar-glyph">' + seg.html + '</span>' : seg.html;
      seg.btn = btn;
      tokenButtons.push(btn);
      target.appendChild(btn);
      if (isBar) fracEl.appendChild(denEl);
    });

    // Wire legend entries for bidirectional hover/click sync
    legendData.entries.forEach(function (entry) {
      if (!entry.key) return;
      var matchedSeg = atomTokens.find(function (a) {
        return a.key === entry.key || a.key.replace(/\^[0-9]+$/, '') === entry.key;
      });
      if (!matchedSeg) return;
      entry.el.classList.add('cos-fx-var-item');
      entry.el.setAttribute('tabindex', '0');
      entry.el.setAttribute('role', 'button');
      entry.el.setAttribute('data-fx-key', entry.key);
      entry.el.style.setProperty('--fx-token-color', COLOR_MAP[matchedSeg.meta.colorRole] || COLOR_MAP.neutral);
    });

    // Colour key: what each colour in the formula stands for
    var roleLabels = (catalog && catalog.roleLabels) || {};
    var keyRoles = ROLE_ORDER.filter(function (role) {
      return atomTokens.some(function (a) { return a.meta.colorRole === role; });
    });
    var keyEl = null;
    if (keyRoles.length >= 2) {
      keyEl = document.createElement('div');
      keyEl.className = 'cos-fx-key';
      keyEl.setAttribute('data-no-print', '');
      keyEl.setAttribute('data-no-glossary', '');
      keyEl.setAttribute('role', 'group');
      keyEl.setAttribute('aria-label', 'Colour key');
      keyEl.innerHTML = keyRoles.map(function (role) {
        return '<span class="cos-fx-key-item" style="--fx-token-color: ' + COLOR_MAP[role] + '">' +
          '<span class="cos-fx-swatch" aria-hidden="true"></span>' + escapeHtml(roleLabels[role] || ROLE_LABELS[role]) + '</span>';
      }).join('');
    }

    // Hint bar
    var HINT_IDLE = 'Click any symbol to see what it does';
    var hintBar = document.createElement('div');
    hintBar.className = 'cos-fx-hint';
    hintBar.setAttribute('data-no-print', '');
    hintBar.setAttribute('data-no-glossary', '');
    hintBar.innerHTML =
      '<span class="cos-fx-hint-label"><span class="cos-fx-hint-dot" aria-hidden="true"></span>' +
      '<span class="cos-fx-hint-text">' + HINT_IDLE + '</span></span>' +
      '<button type="button" class="cos-fx-toggle-btn" aria-expanded="false">Explore formula</button>';
    var toggleBtn = hintBar.querySelector('.cos-fx-toggle-btn');
    var hintText = hintBar.querySelector('.cos-fx-hint-text');

    // Inspector panel
    var panel = document.createElement('div');
    panel.id = 'cos-fx-panel-' + (++uid);
    panel.className = 'cos-fx-panel';
    panel.setAttribute('data-no-print', '');
    panel.setAttribute('data-no-glossary', '');
    panel.setAttribute('data-present', 'off');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', (catalog ? catalog.title : 'Formula') + ' explorer');
    panel.hidden = true;
    container.setAttribute('data-fx-panel', panel.id);

    panel.innerHTML =
      '<div class="cos-fx-head">' +
        '<div class="cos-fx-head-left">' +
          '<span class="cos-fx-symbol-pill"></span>' +
          '<div class="cos-fx-head-text">' +
            '<h3 class="cos-fx-title">Formula details</h3>' +
            '<span class="cos-fx-role-badge"></span>' +
          '</div>' +
        '</div>' +
        '<div class="cos-fx-head-actions">' +
          '<button type="button" class="cos-fx-step-btn" data-dir="-1" aria-label="Previous symbol">← Prev</button>' +
          '<span class="cos-fx-step-count" aria-live="polite"></span>' +
          '<button type="button" class="cos-fx-step-btn" data-dir="1" aria-label="Next symbol">Next →</button>' +
          '<button type="button" class="cos-fx-close-btn" aria-label="Close formula explorer">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="cos-fx-grid">' +
        '<div class="cos-fx-copy">' +
          '<div class="cos-fx-block">' +
            '<span class="cos-fx-block-label">What it is</span>' +
            '<p class="cos-fx-meaning"></p>' +
          '</div>' +
          '<details class="cos-fx-block cos-fx-role-details" open>' +
            '<summary>What it does in the formula</summary>' +
            '<p class="cos-fx-eq-role"></p>' +
          '</details>' +
          '<div class="cos-fx-whatif" hidden>' +
            '<span class="cos-fx-block-label">Try it</span>' +
            '<label class="cos-fx-whatif-row">' +
              '<span class="cos-fx-whatif-label"></span>' +
              '<span class="cos-fx-whatif-val"></span>' +
            '</label>' +
            '<input type="range" class="cos-fx-whatif-slider">' +
            '<div class="cos-fx-whatif-readout" aria-live="polite"></div>' +
          '</div>' +
          '<div class="cos-fx-lab" hidden></div>' +
        '</div>' +
        '<div class="cos-fx-visual-col">' +
          '<div class="cos-fx-visual-bar">' +
            '<div class="cos-fx-mode-group" role="group" aria-label="Picture type">' +
              '<button type="button" class="cos-fx-mode-btn" data-mode="3d" aria-pressed="true">3D model</button>' +
              '<button type="button" class="cos-fx-mode-btn" data-mode="2d" aria-pressed="false">Graph</button>' +
            '</div>' +
            '<span class="cos-fx-orbit-hint">Drag to turn the model</span>' +
          '</div>' +
          '<div class="cos-fx-canvas-wrap">' +
            '<canvas class="cos-fx-canvas" width="360" height="225" role="img"></canvas>' +
          '</div>' +
          '<p class="cos-fx-caption"></p>' +
          '<div class="cos-fx-next" role="group" aria-label="What happens if you lower or raise it" hidden></div>' +
        '</div>' +
      '</div>';

    var symPill = panel.querySelector('.cos-fx-symbol-pill');
    var titleEl = panel.querySelector('.cos-fx-title');
    var roleEl = panel.querySelector('.cos-fx-role-badge');
    var stepCount = panel.querySelector('.cos-fx-step-count');
    var meaningEl = panel.querySelector('.cos-fx-meaning');
    var eqRoleEl = panel.querySelector('.cos-fx-eq-role');
    var whatIfBox = panel.querySelector('.cos-fx-whatif');
    var whatIfLabel = panel.querySelector('.cos-fx-whatif-label');
    var whatIfVal = panel.querySelector('.cos-fx-whatif-val');
    var whatIfSlider = panel.querySelector('.cos-fx-whatif-slider');
    var whatIfReadout = panel.querySelector('.cos-fx-whatif-readout');
    var visualBar = panel.querySelector('.cos-fx-visual-bar');
    var canvas = panel.querySelector('.cos-fx-canvas');
    var captionEl = panel.querySelector('.cos-fx-caption');
    var orbitHint = panel.querySelector('.cos-fx-orbit-hint');
    var modeBtns = panel.querySelectorAll('.cos-fx-mode-btn');
    var sliderId = 'cos-fx-slider-' + (++uid);
    whatIfSlider.id = sliderId;
    panel.querySelector('.cos-fx-whatif-row').setAttribute('for', sliderId);

    if (inline) {
      // No key or hint bar inside a sentence. The panel goes after the enclosing block.
      var block = container.parentElement;
      while (block && block !== document.body && window.getComputedStyle(block).display.indexOf('inline') === 0) block = block.parentElement;
      panel.classList.add('cos-fx-panel-detached');
      (block && block !== document.body ? block : container).insertAdjacentElement('afterend', panel);
    } else {
      if (keyEl) container.appendChild(keyEl);
      container.appendChild(hintBar);
      container.appendChild(panel);
      // A lesson box laid out as a flex row or a grid would squeeze the panel into one narrow
      // column (Newton's F = ma box crushed it to 34px). Give the hint bar and panel a full row.
      var hostStyle = window.getComputedStyle(container);
      if (/flex$/.test(hostStyle.display) && hostStyle.flexDirection.indexOf('row') === 0) container.setAttribute('data-fx-flow', 'row');
      else if (/grid$/.test(hostStyle.display)) container.setAttribute('data-fx-flow', 'grid');
    }

    var activeIndex = 0;
    var defaultIdx = 0;
    if (catalog && catalog.defaultToken) {
      var foundDefault = atomTokens.findIndex(function (a) { return a.key === catalog.defaultToken; });
      if (foundDefault >= 0) defaultIdx = foundDefault;
    }

    var isOpen = false;
    var picked = false;
    var viewMode = '3d';
    var yaw = 0.48, pitch = 0.28;
    var rafId = 0;
    var startTime = performance.now();
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function visualOf(seg) {
      return (seg && seg.meta && seg.meta.visualType) || 'role-linear';
    }
    // Only catalog scenes have a real 3D model; generic formulas get the graph alone.
    function has3D(vType) {
      return vType !== 'none' && vType.indexOf('role-') !== 0;
    }
    function nextFrame(fn) {
      // SimKit.frame holds frames while the canvas is off-screen or in a hidden tab.
      return window.SimKit && window.SimKit.frame ? window.SimKit.frame(canvas, fn) : window.requestAnimationFrame(fn);
    }
    function cancelFrame(id) {
      if (window.SimKit && window.SimKit.frame && window.SimKit.frame.cancel) window.SimKit.frame.cancel(canvas, id);
      else window.cancelAnimationFrame(id);
    }

    /* The lab: all sliders at once, the worked answer, Lower / Now / Raise cards, and scene tabs. */
    var calc = catalog ? catalog.calc : buildAutoCalc(parsed);
    var lab = null;
    if (calc) {
      (function () {
        var labEl = panel.querySelector('.cos-fx-lab');
        var nextEl = panel.querySelector('.cos-fx-next');
        var modeGroup = panel.querySelector('.cos-fx-mode-group');
        function paramOf(seg) { return (seg && seg.meta && seg.meta.calcParam) || (seg && seg.calcParam) || ''; }
        var roleOf = {}, tokenOf = {};
        atomTokens.forEach(function (seg, idx) {
          var p = paramOf(seg);
          if (!p || tokenOf[p] !== undefined) return;
          tokenOf[p] = idx;
          roleOf[p] = seg.meta.colorRole || 'neutral';
        });
        var vars = calc.vars.filter(function (v) { return tokenOf[v.param] !== undefined; });
        if (!vars.length) return;
        var start = {};
        vars.forEach(function (v) {
          if (calc.init && calc.init[v.param] !== undefined) simState[v.param] = calc.init[v.param];
          if (simState[v.param] === undefined) simState[v.param] = v.min;
          if (!v.title) v.title = sliderTitle(atomTokens[tokenOf[v.param]].meta.title || '');
        });
        Object.keys(simState).forEach(function (k) { start[k] = simState[k]; });
        var focus = vars[0];
        var sceneNames = (calc.scenes || []).concat(['graph', 'samples', 'bars']).filter(function (name, i, all) { return SCENES[name] && all.indexOf(name) === i; });
        var view = sceneNames[0];
        var labId = 'cos-fx-lab-' + (++uid);

        labEl.hidden = false;
        nextEl.hidden = false;
        panel.classList.add('has-lab');
        panel.querySelector('.cos-fx-role-details').open = false;
        canvas.classList.add('is-2d');
        orbitHint.hidden = true;
        labEl.innerHTML =
          '<div class="cos-fx-lab-head"><span class="cos-fx-block-label">Set the values</span>' +
          '<button type="button" class="cos-fx-lab-reset">Reset</button></div>' +
          vars.map(function (v, i) {
            return '<div class="cos-fx-lab-row" data-param="' + escapeHtml(v.param) + '" style="--fx-token-color: ' + (COLOR_MAP[roleOf[v.param]] || COLOR_MAP.neutral) + '">' +
              '<label for="' + labId + '-' + i + '"><strong class="cos-fx-lab-sym">' + (v.html || mathHtml(v.sym)) + '</strong>' +
              (v.title && v.title !== v.sym ? ' <span class="cos-fx-lab-name">' + mathHtml(v.title) + '</span>' : '') + '</label>' +
              '<output class="cos-fx-lab-val" for="' + labId + '-' + i + '"></output>' +
              '<input type="range" id="' + labId + '-' + i + '" min="' + v.min + '" max="' + v.max + '" step="' + v.step + '">' +
              '</div>';
          }).join('') +
          '<div class="cos-fx-lab-result" aria-live="polite"></div>' +
          (calc.auto ? '<p class="cos-fx-lab-note">Plain numbers, so you can watch the arithmetic. Use the units your lesson gives.</p>' : '');
        modeGroup.setAttribute('aria-label', 'Picture');
        modeGroup.innerHTML = sceneNames.map(function (name) {
          return '<button type="button" class="cos-fx-mode-btn" data-view="' + name + '" aria-pressed="' + (name === view) + '">' + escapeHtml(SCENES[name].label || name) + '</button>';
        }).join('');

        var rows = Array.prototype.slice.call(labEl.querySelectorAll('.cos-fx-lab-row'));
        var resultEl = labEl.querySelector('.cos-fx-lab-result');
        function colorHex(param) { return STROKE_HEX[roleOf[param]] || STROKE_HEX.neutral; }
        var outHtml = calc.outHtml || mathHtml(calc.out[0]);
        function nameHtml(v) { return v.html || mathHtml(v.sym); }
        function env() {
          return { calc: calc, st: simState, focus: focus, color: colorHex,
            low: labNudge(focus, simState[focus.param], -1), high: labNudge(focus, simState[focus.param], 1) };
        }
        function outText(y) { return isFinite(y) ? labUnit(fmtNum(y), calc.out[1]) : 'no answer'; }
        function compare(now, then) {
          if (!isFinite(now) || !isFinite(then)) return '';
          if (Math.abs(then - now) <= 1e-9 * Math.max(1, Math.abs(now))) return 'no change';
          if (Math.abs(then) < 1e-12) return 'drops to zero';
          if (Math.abs(now) < 1e-12 || (now > 0) !== (then > 0)) return then > now ? 'goes up' : 'goes down';
          var r = then / now;
          return '× ' + fmtNum(r) + (r > 1 ? ', bigger' : ', smaller');
        }
        function card(dir, e) {
          var target = dir < 0 ? e.low : e.high;
          var cur = simState[focus.param];
          var name = nameHtml(focus);
          if (target === null) {
            return '<div class="cos-fx-next-card is-end"><span class="cos-fx-next-do">' + (dir < 0 ? '▼ Lower ' : '▲ Raise ') + name + '</span>' +
              '<span class="cos-fx-next-note">Already at the ' + (dir < 0 ? 'bottom' : 'top') + ' of this slider</span></div>';
          }
          var verb = Math.abs(target - cur * 2) < 1e-9 && cur > 0 ? 'Double ' : Math.abs(target - cur / 2) < 1e-9 && cur > 0 ? 'Halve ' : dir < 0 ? 'Lower ' : 'Raise ';
          var now = calc.f(simState), then = calc.f(labWith(simState, focus.param, target));
          return '<button type="button" class="cos-fx-next-card" data-dir="' + dir + '">' +
            '<span class="cos-fx-next-do">' + (dir < 0 ? '▼ ' : '▲ ') + verb + name + ' to ' + mathHtml(labUnit(fmtNum(target), focus.unit)) + '</span>' +
            '<span class="cos-fx-next-out">' + outHtml + ' = ' + mathHtml(outText(then)) + '</span>' +
            '<span class="cos-fx-next-note">' + compare(now, then) + '</span></button>';
        }
        function refresh() {
          var e = env();
          rows.forEach(function (row, i) {
            var v = vars[i];
            row.classList.toggle('is-focus', v === focus);
            var input = row.querySelector('input');
            input.value = String(simState[v.param]);
            // the site's slider skin repaints its filled track when the attribute changes
            input.setAttribute('value', input.value);
            row.querySelector('output').innerHTML = mathHtml(labUnit(fmtNum(simState[v.param]), v.unit));
          });
          var now = calc.f(simState);
          resultEl.innerHTML = calc.work ? outHtml + ' = ' + mathHtml(calc.work(simState)) : mathHtml(calc.line ? singularOne(calc.line(simState)) : calc.out[0] + ' = ' + outText(now));
          nextEl.innerHTML = card(-1, e) +
            '<div class="cos-fx-next-card is-now"><span class="cos-fx-next-do">Now: ' + nameHtml(focus) + ' = ' + mathHtml(labUnit(fmtNum(simState[focus.param]), focus.unit)) + '</span>' +
            '<span class="cos-fx-next-out">' + outHtml + ' = ' + mathHtml(outText(now)) + '</span></div>' +
            card(1, e);
          nextEl.style.setProperty('--fx-token-color', COLOR_MAP[roleOf[focus.param]] || COLOR_MAP.neutral);
          var scene = SCENES[view];
          canvas.style.touchAction = view === 'squares' || (view === 'lever' && simState.th !== undefined) ? 'none' : '';
          var cap = scene.caption ? scene.caption(e) : '';
          captionEl.innerHTML = mathHtml(cap);
          canvas.setAttribute('aria-label', (calc.line ? calc.line(simState) : cap).replace(/_/g, ' '));
          ensureRender();
        }
        function setFocus(param) {
          for (var i = 0; i < vars.length; i++) if (vars[i].param === param) focus = vars[i];
        }

        rows.forEach(function (row, i) {
          var v = vars[i];
          var input = row.querySelector('input');
          // Picking up a slider selects its symbol once; dragging then only changes numbers.
          function pick() { if (focus !== v || activeIndex !== tokenOf[v.param] || !picked) selectToken(tokenOf[v.param], true); }
          input.addEventListener('pointerdown', pick);
          input.addEventListener('focus', pick);
          input.addEventListener('input', function () {
            simState[v.param] = parseFloat(input.value);
            focus = v;
            refresh();
          });
        });
        function changeParameter(param, value) {
          var variable = vars.find(function (v) { return v.param === param; });
          if (!variable) return;
          var snapped = variable.min + Math.round((value - variable.min) / variable.step) * variable.step;
          simState[param] = Math.max(variable.min, Math.min(variable.max, Number(snapped.toFixed(6))));
          focus = variable;
        }
        function dragModel(event) {
          var box = canvas.getBoundingClientRect();
          var x = event.clientX - box.left, y = event.clientY - box.top;
          if (view === 'lever' && simState.th !== undefined) {
            var tip = box.width * (0.20 + 0.46 * simState.r / (simState.r + 0.35));
            changeParameter('th', Math.atan2(Math.max(0, box.height * 0.59 - y), x - tip) * 180 / Math.PI);
          } else if (view === 'squares' && dragStart) {
            changeParameter('a', dragStart.a + (x - dragStart.x) / dragStart.scale);
            changeParameter('b', dragStart.b - (y - dragStart.y) / dragStart.scale);
          } else return;
          refresh();
        }
        var dragStart = null;
        canvas.addEventListener('pointerdown', function (event) {
          if (view !== 'squares' && !(view === 'lever' && simState.th !== undefined)) return;
          var box = canvas.getBoundingClientRect(), a = simState.a, b = simState.b;
          dragStart = { x: event.clientX - box.left, y: event.clientY - box.top, a: a, b: b,
            scale: Math.min((box.width - 24) / (a + 2*b), (box.height - 38) / (2*a + b)) };
          canvas.setPointerCapture(event.pointerId);
          dragModel(event);
        });
        canvas.addEventListener('pointermove', function (event) { if (dragStart) dragModel(event); });
        canvas.addEventListener('lostpointercapture', function () { dragStart = null; });
        nextEl.addEventListener('click', function (ev) {
          var btn = ev.target.closest ? ev.target.closest('button.cos-fx-next-card') : null;
          if (!btn) return;
          var dir = parseInt(btn.getAttribute('data-dir'), 10);
          var target = labNudge(focus, simState[focus.param], dir);
          if (target === null) return;
          simState[focus.param] = target;
          refresh();
          var again = nextEl.querySelector('button.cos-fx-next-card[data-dir="' + dir + '"]') || nextEl.querySelector('button.cos-fx-next-card');
          if (again) again.focus();
        });
        labEl.querySelector('.cos-fx-lab-reset').addEventListener('click', function () {
          Object.keys(start).forEach(function (k) { simState[k] = start[k]; });
          refresh();
        });
        modeGroup.addEventListener('click', function (ev) {
          var btn = ev.target.closest ? ev.target.closest('[data-view]') : null;
          if (!btn) return;
          view = btn.getAttribute('data-view');
          Array.prototype.forEach.call(modeGroup.querySelectorAll('[data-view]'), function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
          refresh();
        });

        lab = {
          // What the formula audit (scripts/audit/audit-formulas.mjs) reads: the live model and its text.
          info: function () {
            return { vars: vars, state: simState, f: calc.f, line: calc.line || null, work: calc.work || null,
              out: calc.out, scenes: sceneNames, result: resultEl.textContent, view: function () { return view; } };
          },
          refresh: refresh,
          select: function (seg) { var p = paramOf(seg); if (p) setFocus(p); refresh(); },
          moving: function () { return SCENES[view].moving; },
          draw: function (ctx, cw, ch, time) {
            var e = env();
            e.time = time;
            SCENES[view].draw(ctx, cw, ch, e);
          }
        };
      })();
    }

    function drawFrame(now) {
      rafId = 0;
      if (panel.hidden) return;
      var seg = atomTokens[activeIndex] || atomTokens[0];
      var vType = visualOf(seg);
      if (!lab && vType === 'none') return;
      var rect = canvas.getBoundingClientRect();
      var cw = Math.max(1, Math.round(rect.width || 360));
      var ch = Math.max(175, Math.round(rect.height || 225));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      var ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(0, 0, cw, ch);

      var accentHex = STROKE_HEX[(seg && seg.meta && seg.meta.colorRole) || 'neutral'] || '#60a5fa';
      var elapsed = reducedMotion ? 0.5 : (now - startTime) * 0.001;
      var mode3d = has3D(vType) && viewMode === '3d';

      if (lab) {
        lab.draw(ctx, cw, ch, elapsed);
      } else if (vType.indexOf('stokes-') === 0) {
        if (mode3d) {
          drawStokes3D(ctx, cw, ch, elapsed, yaw, pitch, vType, simState, accentHex);
        } else {
          drawStokes2D(ctx, cw, ch, vType, simState);
        }
      } else if (vType === 'fluid-ns-3d') {
        drawPipeFlow(ctx, cw, ch, elapsed, yaw, pitch, mode3d, simState, accentHex);
      } else if (vType === 'inverse-square-3d') {
        drawInverseSquare(ctx, cw, ch, yaw, pitch, mode3d, simState, accentHex);
      } else if (vType === 'wave-optics-3d') {
        drawWaveOptics(ctx, cw, ch, yaw, pitch, mode3d, simState, accentHex);
      } else if (vType === 'role-calc' && seg.meta.plot) {
        drawCalcCurve(ctx, cw, ch, seg.meta.plot, simState, accentHex);
      } else {
        drawGenericScaling(ctx, cw, ch, vType, simState, accentHex);
      }
      ctx.restore();

      // Only the moving 3D scenes need a frame loop; graphs redraw when something changes.
      var animated = lab ? lab.moving() : mode3d && (vType.indexOf('stokes-') === 0 || vType === 'fluid-ns-3d');
      if (animated && !reducedMotion && !panel.hidden) rafId = nextFrame(drawFrame);
    }

    function ensureRender() {
      if (panel.hidden || rafId) return;
      drawFrame(performance.now());
    }

    function updateWhatIf(meta) {
      if (!meta.whatIf) {
        whatIfBox.hidden = true;
        return;
      }
      var wi = meta.whatIf;
      whatIfBox.hidden = false;
      whatIfLabel.innerHTML = mathHtml(wi.label);
      whatIfSlider.min = String(wi.min);
      whatIfSlider.max = String(wi.max);
      whatIfSlider.step = String(wi.step);
      var cur = simState[wi.param] !== undefined ? simState[wi.param] : wi.min;
      whatIfSlider.value = String(cur);
      whatIfSlider.setAttribute('value', whatIfSlider.value);
      whatIfVal.innerHTML = mathHtml(wi.format(cur, simState));
      whatIfReadout.innerHTML = mathHtml(wi.summary(simState));
    }

    function hintFor(idx) {
      var meta = atomTokens[idx].meta;
      return '<strong class="cos-fx-hint-sym" style="--fx-token-color: ' + (COLOR_MAP[meta.colorRole] || COLOR_MAP.neutral) + '">' +
        mathHtml(meta.symbol) + '</strong> ' + mathHtml(meta.title);
    }
    function showHint(idx) { hintText.innerHTML = hintFor(idx); }
    function resetHint() { hintText.textContent = isOpen ? 'Click another symbol, or step through with Prev and Next' : HINT_IDLE; }

    function selectToken(idx, shouldOpen) {
      if (idx < 0) idx = atomTokens.length - 1;
      if (idx >= atomTokens.length) idx = 0;
      activeIndex = idx;
      picked = true;

      var seg = atomTokens[idx];
      var meta = seg.meta;
      var color = COLOR_MAP[meta.colorRole] || COLOR_MAP.neutral;
      var vType = visualOf(seg);

      exprEl.classList.add('has-fx-active');
      tokenButtons.forEach(function (b, bi) {
        b.classList.toggle('is-active', bi === idx);
        if (bi === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      legendData.entries.forEach(function (entry) {
        var match = entry.key && (entry.key === seg.key || entry.key === seg.key.replace(/\^[0-9]+$/, ''));
        entry.el.classList.toggle('is-active', !!match);
      });

      panel.style.setProperty('--fx-token-color', color);
      symPill.innerHTML = mathHtml(meta.symbol);
      titleEl.innerHTML = mathHtml(meta.title);
      roleEl.innerHTML = mathHtml(meta.role);
      stepCount.textContent = (idx + 1) + ' of ' + atomTokens.length;
      meaningEl.innerHTML = mathHtml(meta.meaning);
      var origin = constantOrigins.find(function (entry) { return entry[0].test(meta.title); });
      if (origin) meaningEl.appendChild(document.createTextNode(' ' + origin[1]));
      eqRoleEl.innerHTML = mathHtml(meta.equationRole);
      captionEl.innerHTML = mathHtml(meta.caption || '');
      canvas.setAttribute('aria-label', (meta.caption || meta.title).replace(/_/g, ' '));
      if (lab) {
        // The lab stays on screen for every symbol; a variable also takes the focus.
        panel.classList.remove('no-visual');
        visualBar.hidden = false;
        whatIfBox.hidden = true;
        lab.select(seg);
      } else {
        panel.classList.toggle('no-visual', vType === 'none');
        visualBar.hidden = !has3D(vType);
        updateWhatIf(meta);
      }

      if (shouldOpen !== false && !isOpen) {
        isOpen = true;
        var movedOutNow = placePanel();
        panel.hidden = false;
        if (movedOutNow && panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
        toggleBtn.setAttribute('aria-expanded', 'true');
        toggleBtn.textContent = 'Hide explorer';
      }
      resetHint();
      if (isOpen) ensureRender();
    }

    // A formula in a narrow sidebar (A*'s 280px "How A* chooses" card) can't hold the panel's
    // text, sliders and picture, so the panel opens below the first ancestor wide enough for it.
    function placePanel() {
      if (inline) return false;
      // On a phone the thresholds shrink with the screen (Euler's two-column card grid left 148px).
      var vw = window.innerWidth || 1280;
      if (container.getBoundingClientRect().width < Math.min(360, vw * 0.6)) {
        var wide = Math.min(480, vw * 0.75);
        var host = container.parentElement;
        while (host && host !== document.body && host.getBoundingClientRect().width < wide) host = host.parentElement;
        if (host && host !== document.body && host.parentElement && !/^(MAIN|BODY)$/.test(host.tagName)) {
          if (panel.previousElementSibling !== host) host.insertAdjacentElement('afterend', panel);
          panel.classList.add('cos-fx-panel-detached');
          return true;
        }
      }
      if (panel.parentElement !== container) container.appendChild(panel);
      panel.classList.remove('cos-fx-panel-detached');
      return false;
    }

    function setOpen(openState) {
      isOpen = !!openState;
      var movedOut = isOpen && placePanel();
      panel.hidden = !isOpen;
      if (movedOut && panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      toggleBtn.textContent = isOpen ? 'Hide explorer' : 'Explore formula';
      if (isOpen) {
        selectToken(picked ? activeIndex : defaultIdx, true);
      } else {
        exprEl.classList.remove('has-fx-active');
        tokenButtons.forEach(function (b) { b.classList.remove('is-active'); b.removeAttribute('aria-current'); });
        legendData.entries.forEach(function (entry) { entry.el.classList.remove('is-active'); });
        if (rafId) { cancelFrame(rafId); rafId = 0; }
        resetHint();
      }
    }

    // Hover and keyboard focus only name the symbol in the hint line. Selecting takes a click
    // (or Enter/Space), so moving the mouse across the formula never swaps the explanation.
    tokenButtons.forEach(function (btn, idx) {
      btn.addEventListener('mouseenter', function () { showHint(idx); });
      btn.addEventListener('mouseleave', resetHint);
      btn.addEventListener('focus', function () { showHint(idx); });
      btn.addEventListener('blur', resetHint);
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        selectToken(idx, true);
      });
    });

    legendData.entries.forEach(function (entry) {
      if (!entry.key) return;
      var matchedIdx = atomTokens.findIndex(function (a) {
        return a.key === entry.key || a.key.replace(/\^[0-9]+$/, '') === entry.key;
      });
      if (matchedIdx < 0) return;
      var matchedBtn = tokenButtons[matchedIdx];
      entry.el.addEventListener('mouseenter', function () { showHint(matchedIdx); matchedBtn.classList.add('is-peek'); });
      entry.el.addEventListener('mouseleave', function () { resetHint(); matchedBtn.classList.remove('is-peek'); });
      entry.el.addEventListener('click', function () { selectToken(matchedIdx, true); });
      entry.el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectToken(matchedIdx, true);
        }
      });
    });

    toggleBtn.addEventListener('click', function () {
      setOpen(!isOpen);
    });

    panel.querySelector('.cos-fx-close-btn').addEventListener('click', function () {
      setOpen(false);
      (inline ? tokenButtons[activeIndex] : toggleBtn).focus();
    });

    panel.querySelectorAll('.cos-fx-step-btn').forEach(function (stepBtn) {
      stepBtn.addEventListener('click', function () {
        var dir = parseInt(stepBtn.getAttribute('data-dir') || '1', 10);
        selectToken(activeIndex + dir, true);
      });
    });

    whatIfSlider.addEventListener('input', function () {
      var seg = atomTokens[activeIndex];
      if (!seg || !seg.meta || !seg.meta.whatIf) return;
      var wi = seg.meta.whatIf;
      var val = parseFloat(whatIfSlider.value);
      simState[wi.param] = val;
      whatIfVal.innerHTML = mathHtml(wi.format(val, simState));
      whatIfReadout.innerHTML = mathHtml(wi.summary(simState));
      ensureRender();
    });

    modeBtns.forEach(function (mBtn) {
      mBtn.addEventListener('click', function () {
        if (lab) return;
        viewMode = mBtn.getAttribute('data-mode') || '3d';
        modeBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b === mBtn ? 'true' : 'false');
        });
        canvas.classList.toggle('is-2d', viewMode === '2d');
        orbitHint.textContent = viewMode === '3d' ? 'Drag to turn the model' : 'The dot follows the slider';
        ensureRender();
      });
    });

    // Pointer drag-to-orbit on 3D canvas
    var dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', function (e) {
      if (lab || viewMode !== '3d' || !has3D(visualOf(atomTokens[activeIndex]))) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging || viewMode !== '3d') return;
      yaw += (e.clientX - lastX) * 0.012;
      pitch = Math.max(-1.1, Math.min(1.1, pitch + (e.clientY - lastY) * 0.01));
      lastX = e.clientX;
      lastY = e.clientY;
      ensureRender();
    });
    canvas.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointercancel', function () { dragging = false; });

    if (window.ResizeObserver) {
      new window.ResizeObserver(function () { ensureRender(); }).observe(canvas);
    }

    // A formula wider than its box (a stacked fraction can't wrap; a sidebar card is narrow)
    // shrinks to fit, down to a readable floor, instead of spilling out or hiding behind a scrollbar.
    var fitWidth = -1;
    function fitFormula() {
      if (inline) return;
      var avail = exprEl.clientWidth;
      if (!avail || avail === fitWidth) return;
      fitWidth = avail;
      exprEl.style.fontSize = '';
      exprEl.classList.remove('is-linear');
      var base = parseFloat(window.getComputedStyle(exprEl).fontSize) || 16;
      var floor = Math.min(13, base);
      function shrink() {
        var need = exprEl.scrollWidth;
        if (need <= avail + 1) return true;
        var size = Math.max(floor, Math.floor(base * (avail - 4) / need * 10) / 10);
        if (size < base) exprEl.style.fontSize = size + 'px';
        return exprEl.scrollWidth <= avail + 1;
      }
      // Still too wide at the floor: a stacked fraction goes back on one line ("v² / (2μg)"),
      // which can wrap. Only fractions whose bottom is one product or bracket are stacked,
      // so the one-line form means the same thing.
      if (!shrink() && frac) {
        exprEl.style.fontSize = '';
        exprEl.classList.add('is-linear');
        shrink();
      }
    }
    fitFormula();
    if (window.ResizeObserver) {
      new window.ResizeObserver(function () { fitFormula(); }).observe(container);
    }

    RECORDS.set(container, {
      catalogId: catalogId || null,
      title: catalog ? catalog.title : '',
      text: rawText,
      auto: !!(calc && calc.auto),
      inline: inline,
      expr: exprEl,
      panel: panel,
      tokens: atomTokens.map(function (seg) {
        return { key: seg.key, text: seg.text, title: seg.meta.title, role: seg.meta.role, generic: !!seg.generic,
          isOp: !!seg.isOp, isNum: !!seg.isNum, visual: visualOf(seg), param: (seg.meta && seg.meta.calcParam) || seg.calcParam || '' };
      }),
      lab: lab ? lab.info() : null,
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      select: function (i) { selectToken(i, true); },
      draw: function () { if (rafId) { cancelFrame(rafId); rafId = 0; } drawFrame(performance.now()); }
    });

    // Pre-open flagship boxes marked data-formula-open
    if (container.hasAttribute('data-formula-open')) {
      activeIndex = defaultIdx;
      setOpen(true);
    }
  }

  function upgradeAll(root) {
    var scope = root || document;
    var list = scope.querySelectorAll(ALL_QUERY);
    for (var i = 0; i < list.length; i++) {
      attachExplorer(list[i]);
    }
  }

  injectStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { upgradeAll(document); });
  } else {
    upgradeAll(document);
  }

  window.ClassroomOSFormulaExplainer = {
    upgrade: attachExplorer,
    upgradeAll: upgradeAll,
    // inspect(container) → what the engine made of one formula (tokens, lab model, panel), or null.
    inspect: function (el) { return (el && RECORDS.get(el)) || null; },
    buildAutoCalc: buildAutoCalc,
    tokenize: tokenizeExpression,
    fmtNum: fmtNum,
    // define({ id, title, match, init, out, f, line, scenes, tokens }) adds a formula with a lab;
    // registerScene(name, { label, draw(ctx, w, h, env), caption(env) }) adds a picture for it.
    define: physics,
    registerScene: registerScene,
    SCENES: SCENES,
    FORMULA_CATALOG: FORMULA_CATALOG,
    CONTAINER_SELECTORS: CONTAINER_SELECTORS,
    PATTERN_SELECTORS: PATTERN_SELECTORS
  };
})();
