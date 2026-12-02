/**
 * skin-surfaces.js — lets skins reach every page without knowing its classes.
 *
 * Lessons each have their own CSS (.nl-card, .ph-panel, …), so a skin can't
 * list them. This pass looks at what an element *is* on screen and tags it:
 *
 *   data-skin-surface="panel"    a filled or outlined box with rounded corners or a shadow
 *   data-skin-surface="art"      a panel whose own text can't be read on this skin's paper
 *                                (white words on a fill the author drew dark): left as drawn
 *   data-skin-surface="control"  a button, tab or button-like link
 *   data-skin-surface="field"    a text input, select or textarea
 *   data-skin-shape="tile"       on a control: a button holding a layout of its own
 *                                (a calendar day, a card that is a button), not a label
 *   data-skin-shape="liner"      on a panel: it fills the panel around it (within 16px),
 *                                so a skin can skip its frame; "wrap" when it only holds a liner
 *
 * Skin CSS styles those tags. Tags describe the page's own structure, not the
 * skin, so they are made once per element and survive skin switches; nothing
 * is written inline. Loaded by skin-registry.js only while a skin with its own
 * CSS is active, so the default Liquid Glass pays nothing.
 *
 * Opt out with data-skin-keep on any container (photos boards, swatches, a
 * hand-tuned widget). Notation, the Timeline / Family Tree engines, sims'
 * stages and media are always left alone.
 */
(function () {
  if (window.ClassroomOSSkinSurfaces) return;

  var ATTR = "data-skin-surface";
  var KEEP = "[data-skin-keep], [data-score], .fb-shell, .tl, .ft, model-viewer, [data-theme-scope='independent'], .nav-theme-preview, .nav-skin-sample";
  // Layout shells: never a surface themselves, but their contents are.
  var SHELL = ".ll-viewport, .ll-stage, .ll-sim, .ll-topbar";
  var SKIP_TAGS = /^(IMG|SVG|CANVAS|VIDEO|PICTURE|IFRAME|MODEL-VIEWER|SCRIPT|STYLE|LINK|META|NOSCRIPT|TEMPLATE|HTML|BODY|MAIN|BR|HR|PATH|G|OPTION|SOURCE|TRACK|FIGURE|TABLE|THEAD|TBODY|TR|TD|TH)$/;
  var FIELD_TYPES = /^(text|search|email|number|url|tel|password|date|time|datetime-local|month|week)$/;

  function alpha(color) {
    if (!color || color === "transparent") return 0;
    var m = color.match(/(?:rgba?|color)\(([^)]+)\)/);
    if (!m) return 1;
    var parts = m[1].replace(/^srgb\s+/, "").split(/[\s,\/]+/).filter(Boolean);
    return parts.length > 3 ? parseFloat(parts[3]) : 1;
  }

  function rgb(color) {
    var m = color && color.match(/[\d.]+/g);
    return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : null;
  }
  /* color(srgb r g b) and rgb() both parse; values may be 0–1 or 0–255. */
  function norm(c) { return c && Math.max(c[0], c[1], c[2]) <= 1 ? [c[0] * 255, c[1] * 255, c[2] * 255] : c; }
  var styleCache = null;
  function styleFor(el) {
    if (!styleCache) return getComputedStyle(el);
    if (!styleCache.has(el)) styleCache.set(el, getComputedStyle(el));
    return styleCache.get(el);
  }
  function standsOut(el, cs) {
    if (cs.backgroundImage !== "none") return true;
    var own = norm(rgb(cs.backgroundColor));
    for (var p = el.parentElement; p; p = p.parentElement) {
      var pcs = styleFor(p);
      if (pcs.backgroundImage !== "none" && p !== document.body && p !== document.documentElement) return true;
      if (alpha(pcs.backgroundColor) > 0.5) {
        var back = norm(rgb(pcs.backgroundColor));
        if (!own || !back) return true;
        return Math.abs(own[0] - back[0]) + Math.abs(own[1] - back[1]) + Math.abs(own[2] - back[2]) > 9 || alpha(cs.backgroundColor) < 0.95;
      }
    }
    return true;
  }

  /* ── Reading check: never repaint a panel its own text can't be read on ──
   * Skins repaint panels in theme colours (Notebook's paper, Terminal's screen, Blocky's stone)
   * but leave the text inside them alone. A panel the author drew dark on purpose (the starfield
   * shelf on the Lessons page, a game-jam card) has white text written for that dark fill; on
   * paper it disappears. Such a panel is tagged "art" instead: no skin styles it, so it keeps its
   * own fill. The test is the page's real ink against the colour this skin actually paints a
   * panel (measured on a probe), so it holds for every skin and theme. */
  var probeCtx = null;
  function toRGB(value) {
    if (!value || value === "transparent") return null;
    var m = value.match(/^color\(\s*srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i);
    if (m) {
      var a = m[4] === undefined ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
      return [m[1] * 255, m[2] * 255, m[3] * 255, a];
    }
    m = value.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)$/i);
    if (m) {
      var b = m[4] === undefined ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
      return [+m[1], +m[2], +m[3], b];
    }
    try {
      if (!probeCtx) {
        var c = document.createElement("canvas");
        c.width = c.height = 1;
        probeCtx = c.getContext("2d", { willReadFrequently: true });
      }
      probeCtx.clearRect(0, 0, 1, 1);
      probeCtx.fillStyle = "rgba(0, 0, 0, 0)";
      probeCtx.fillStyle = value;
      probeCtx.fillRect(0, 0, 1, 1);
      var px = probeCtx.getImageData(0, 0, 1, 1).data;
      return px[3] ? [px[0] * 255 / px[3], px[1] * 255 / px[3], px[2] * 255 / px[3], px[3] / 255] : null;
    } catch (e) { return null; }
  }
  function over(top, base) {
    if (!top) return base;
    var a = top[3];
    return [top[0] * a + base[0] * (1 - a), top[1] * a + base[1] * (1 - a), top[2] * a + base[2] * (1 - a), 1];
  }
  function lum(c) {
    var ch = [c[0], c[1], c[2]].map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function ratio(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  // What this skin paints a panel, measured on a throwaway panel (cached until the next sync).
  var paperCache = null;
  function paper() {
    if (paperCache) return paperCache;
    var root = getComputedStyle(document.documentElement);
    var base = toRGB(root.getPropertyValue("--bg").trim()) || toRGB(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1];
    base = over(base, [255, 255, 255, 1]);
    var probe = document.createElement("div");
    probe.setAttribute(ATTR, "panel");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;left:-9999px;top:0;width:200px;height:60px;pointer-events:none;";
    document.body.appendChild(probe);
    var painted = toRGB(getComputedStyle(probe).backgroundColor);
    probe.remove();
    paperCache = painted && painted[3] > 0.04 ? over(painted, base) : base;
    return paperCache;
  }

  var MIN_READ = 3;
  // True when a third or more of the panel's own words would be unreadable on the skin's paper.
  // Text inside controls and fields is skipped (skins set their ink), and so is text sitting on a
  // fill of its own inside the panel (a pill, a badge), since the repaint doesn't reach it.
  function wouldHideText(panel) {
    var bg = paper();
    var seen = 0, bad = 0;
    var all = panel.getElementsByTagName("*");
    var list = [panel];
    for (var i = 0; i < all.length && list.length < 400; i++) list.push(all[i]);
    for (var j = 0; j < list.length && seen < 40; j++) {
      var el = list[j];
      if (/^(BUTTON|INPUT|SELECT|TEXTAREA|OPTION|SCRIPT|STYLE|SVG|CANVAS)$/i.test(el.tagName)) continue;
      var hasText = false;
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3 && n.nodeValue.trim()) { hasText = true; break; }
      }
      if (!hasText || !el.getClientRects().length) continue;
      if (el.closest("[" + ATTR + "='control'], [" + ATTR + "='field'], button, [role='button'], [role='tab']") &&
        el.closest("[" + ATTR + "='control'], [" + ATTR + "='field'], button, [role='button'], [role='tab']") !== panel) continue;
      var onOwnFill = false;
      for (var p = el; p && p !== panel; p = p.parentElement) {
        var pcs = styleFor(p);
        // A panel inside gets the same paper; anything else filled is a background of its own.
        if (p.getAttribute(ATTR) === "panel") continue;
        if (alpha(pcs.backgroundColor) > 0.5) { onOwnFill = true; break; }
      }
      if (onOwnFill) continue;
      var cs = styleFor(el);
      if (cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
      var ink = toRGB(cs.color);
      if (!ink || ink[3] < 0.05) continue;
      seen++;
      if (ratio(over(ink, bg), bg) < MIN_READ) bad++;
    }
    return bad > 0 && bad * 3 >= seen;
  }

  // Visible elements that aren't a surface; hidden ones are looked at again later.
  var rejected = typeof WeakSet === "function" ? new WeakSet() : null;

  function classify(el) {
    if (el.nodeType !== 1 || el.hasAttribute(ATTR) || (rejected && rejected.has(el))) return null;
    var kind = judge(el);
    if (!kind && rejected && el.isConnected && el.getClientRects().length) rejected.add(el);
    return kind;
  }

  function judge(el) {
    var tag = el.tagName;
    if (SKIP_TAGS.test(tag) || el.namespaceURI !== "http://www.w3.org/1999/xhtml") return null;
    if (el.closest(KEEP) || el.closest(".brand")) return null;

    if (tag === "INPUT") return FIELD_TYPES.test(el.type || "text") ? "field" : null;
    if (tag === "SELECT" || tag === "TEXTAREA") return "field";

    var cs = styleFor(el);
    if (cs.display === "none" || cs.display === "contents" || cs.visibility === "hidden") return null;
    // Words inside a sentence (glossary terms, inline links) stay text, never become boxes.
    if (cs.display === "inline") return null;
    var rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    var filled = alpha(cs.backgroundColor) > 0.04 || (cs.backgroundImage !== "none" && !/url\(/.test(cs.backgroundImage));
    var outlined = parseFloat(cs.borderTopWidth) >= 1 && alpha(cs.borderTopColor) > 0.08;
    var role = el.getAttribute("role");

    if (tag === "BUTTON" || role === "button" || role === "tab") {
      return rect.height <= 96 && rect.width <= 520 ? "control" : null;
    }
    if (tag === "A" && (filled || outlined) && rect.height >= 24 && rect.height <= 64 && rect.width <= 420) return "control";

    // Anything inside a button or link is part of that control (a shimmer layer, an icon well),
    // never a panel of its own: styling it as one draws a box inside the button.
    if (el.parentElement && el.parentElement.closest("button, a[href], [role='button'], [role='tab']")) return null;

    // Corners and shadows are what skins change, so they can't be the test.
    // A panel is an outlined box, or a filled one that stands out from what's behind it.
    if (!(outlined || (filled && standsOut(el, cs)))) return null;
    if (el.matches(SHELL)) return null;
    if (rect.width < 140 || rect.height < 44) return null;
    if (rect.width > document.documentElement.clientWidth * 0.97) return null;
    if (cs.position === "fixed" && rect.width > window.innerWidth * 0.95) return null;
    return wouldHideText(el) ? "art" : "panel";
  }

  // A button whose contents are laid out (two or more boxed parts, a grid cell, a tall card)
  // is a tile, not a label: skins that draw labelled buttons can draw these as slots instead.
  function isTile(el) {
    if (el.closest("[role='gridcell'], td")) return true;
    if (el.getBoundingClientRect().height > 72) return true;
    var boxed = 0;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
      if (/^(SVG|IMG|I)$/i.test(c.tagName)) continue;
      // Icons (aria-hidden) and screen-reader-only text decorate a label; they don't make it a layout.
      if (c.getAttribute("aria-hidden") === "true") continue;
      var cr = c.getBoundingClientRect();
      if (cr.width <= 1 || cr.height <= 1) continue;
      var d = styleFor(c).display;
      if (d !== "inline" && d !== "contents" && d !== "none" && ++boxed >= 2) return true;
    }
    return false;
  }

  var shaped = typeof WeakSet === "function" ? new WeakSet() : null;
  function presetControl(el) {
    if (el.getAttribute(ATTR) !== "control" || el.hasAttribute("data-skin-shape") || !shaped || shaped.has(el)) return false;
    if (!el.getClientRects().length) return false;
    shaped.add(el);
    return true;
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    var list = [root];
    var all = root.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) list.push(all[i]);
    // Read everything first, then write, so styles are computed once.
    var marks = [];
    styleCache = new WeakMap();
    for (var j = 0; j < list.length; j++) {
      var kind = classify(list[j]);
      if (kind) marks.push([list[j], kind, kind === "control" && isTile(list[j])]);
      // Controls tagged in the page's own markup still need their shape read once.
      else if (presetControl(list[j]) && isTile(list[j])) list[j].setAttribute("data-skin-shape", "tile");
    }
    styleCache = null;
    for (var k = 0; k < marks.length; k++) {
      marks[k][0].setAttribute(ATTR, marks[k][1]);
      if (marks[k][2]) marks[k][0].setAttribute("data-skin-shape", "tile");
    }
    // Document order: a parent panel is shaped before the panels inside it.
    for (var m = 0; m < marks.length; m++) if (marks[m][1] === "panel") lineUp(marks[m][0]);
  }

  // A panel that fills the panel around it (a widget's inner card, a pager page) is a
  // liner, not a new pane: drawing it would stack frames inside frames. A liner that
  // holds another liner is only a wrapper. Skins may draw one frame for the whole stack.
  var LINER_GAP = 16;
  function lineUp(panel) {
    if (panel.hasAttribute("data-skin-shape")) return;
    var parent = panel.parentElement && panel.parentElement.closest("[" + ATTR + "='panel']");
    if (!parent) return;
    var a = panel.getBoundingClientRect(), b = parent.getBoundingClientRect();
    var left = a.left - b.left, right = b.right - a.right;
    if (left < 0 || right < 0 || left > LINER_GAP || right > LINER_GAP || a.height < b.height * 0.6) return;
    panel.setAttribute("data-skin-shape", "liner");
    if (parent.getAttribute("data-skin-shape") === "liner") parent.setAttribute("data-skin-shape", "wrap");
  }

  function active() {
    var html = document.documentElement;
    return html.dataset.skin && html.dataset.skin !== "glass" &&
      !html.matches("[data-theme-scope='independent']") &&
      !document.body.matches("[data-theme-scope='independent']");
  }

  // A new skin or theme paints a different paper: panels and art swap where the text says so.
  function recheckInk() {
    var tagged = document.querySelectorAll("[" + ATTR + "='panel'], [" + ATTR + "='art']");
    if (!tagged.length) return;
    var flips = [];
    styleCache = new WeakMap();
    for (var i = 0; i < tagged.length; i++) {
      var el = tagged[i];
      if (!el.getClientRects().length) continue;
      var kind = wouldHideText(el) ? "art" : "panel";
      if (kind !== el.getAttribute(ATTR)) flips.push([el, kind]);
    }
    styleCache = null;
    for (var k = 0; k < flips.length; k++) flips[k][0].setAttribute(ATTR, flips[k][1]);
  }

  var pending = [];
  var queued = false;
  function flush() {
    queued = false;
    var batch = pending;
    pending = [];
    if (!active()) return;
    for (var i = 0; i < batch.length; i++) if (batch[i].isConnected) scan(batch[i]);
  }
  function queue(el) {
    if (!active() || !el || el.nodeType !== 1) return;
    // A queued ancestor already covers this subtree. Drop queued descendants.
    for (var i = 0; i < pending.length; i++) if (pending[i].contains(el)) return;
    pending = pending.filter(function (item) { return !el.contains(item); });
    pending.push(el);
    if (queued) return;
    queued = true;
    (window.requestIdleCallback || window.requestAnimationFrame)(flush, { timeout: 400 });
  }

  var observer = new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var added = records[i].addedNodes;
      for (var j = 0; j < added.length; j++) if (added[j].nodeType === 1) queue(added[j]);
    }
  });

  function sync() {
    observer.disconnect();
    pending = [];
    paperCache = null;
    if (!active()) return;
    // Theme/viewport changes may make previously rejected boxes into surfaces.
    rejected = typeof WeakSet === "function" ? new WeakSet() : null;
    recheckInk();
    queue(document.body);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function start() {
    sync();
    new MutationObserver(sync).observe(document.documentElement, {
      attributes: true, attributeFilter: ["data-skin", "data-theme", "data-theme-scope"]
    });
    new MutationObserver(sync).observe(document.body, {
      attributes: true, attributeFilter: ["data-theme-scope"]
    });
    // Skin stylesheets commit after data-skin changes, so measure the paper again once they have.
    window.addEventListener("classroomos:skinchange", sync);
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sync, 180);
    });
    // Late layout (fonts, lazy panels, tabs revealed) can turn a 0-size box into a panel.
    window.addEventListener("load", function () { queue(document.body); }, { once: true });
    // Tabs, <details> and "show more" reveal boxes that were display:none at first.
    var clickTimer = 0;
    document.addEventListener("click", function () {
      clearTimeout(clickTimer);
      clickTimer = setTimeout(function () { queue(document.body); }, 180);
    }, true);
  }

  window.ClassroomOSSkinSurfaces = { scan: scan, classify: classify, wouldHideText: wouldHideText, paper: function () { return paper(); } };
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
