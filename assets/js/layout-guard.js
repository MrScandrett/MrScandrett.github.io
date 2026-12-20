/* ClassroomOS layout guard: the behaviour every floating menu should have, in one place.
 *
 *   - A menu that opens past a screen edge is nudged back on, and scrolls inside itself if it is too tall.
 *   - A <details> whose body floats over the page (a dropdown) closes on Escape or a press elsewhere,
 *     and Escape puts focus back on its summary. A <details> that unfolds in the page is left alone.
 *   - A row of tabs or tools that scrolls sideways fades at the end that has more, so nobody misses the
 *     buttons past the edge. On phones a section menu that would wrap to four or more lines becomes
 *     one such row. Opt out with data-layout-guard="off" on the row.
 *   - iPhone/iPad: tapping a field with small text no longer zooms the page. Pinch zoom still works.
 *
 * Menus are found by how they already work: a button with aria-controls + aria-expanded, or <details>.
 * Opt out with data-layout-guard="off" on the panel; data-menu-stay on a <details> keeps it open until
 * its own button is pressed. Styles: components/layout-guard.css. Loaded by page-modules.js.
 * Tests: node --test tests/layout-guard.test.mjs, and npm run audit:menus in a browser.
 */
(function (root) {
  'use strict';
  if (root.ClassroomOSLayoutGuard) return;
  var EDGE = 8;       // px kept clear of the screen edge
  var MIN_TALL = 160; // a menu squeezed shorter than this moves up instead

  // Pure: where a panel should go. `r` is its box, `v` the visible screen { left, top, width, height }.
  // Returns null when it already fits, else { x, y, maxWidth, maxHeight } (0 = leave that size alone).
  function place(r, v) {
    var right = v.left + v.width, bottom = v.top + v.height;
    var width = Math.min(r.width, v.width - EDGE * 2);
    var height = Math.min(r.height, v.height - EDGE * 2);
    var x = 0, y = 0, maxHeight = 0;
    if (r.left + width > right - 1) x = right - EDGE - width - r.left;
    if (r.left + x < v.left) x = v.left + EDGE - r.left;
    if (r.top < v.top) y = v.top + EDGE - r.top;
    var room = bottom - EDGE - (r.top + y);
    if (height > room + EDGE - 1) {
      if (room < MIN_TALL) { y += room - Math.min(height, Math.max(MIN_TALL, room)); room = bottom - EDGE - (r.top + y); }
      if (height > room) maxHeight = Math.floor(room);
    } else if (r.height > height) maxHeight = Math.floor(height);
    var maxWidth = r.width > width ? Math.floor(width) : 0;
    if (!x && !y && !maxWidth && !maxHeight) return null;
    return { x: Math.round(x), y: Math.round(y), maxWidth: maxWidth, maxHeight: maxHeight };
  }

  root.ClassroomOSLayoutGuard = { place: place };
  var doc = root.document;
  if (!doc || !doc.addEventListener) return;

  var fitted = new Map(); // panel -> the inline styles we replaced
  var PROPS = ['translate', 'maxWidth', 'maxHeight', 'overflowY', 'overscrollBehavior'];

  function undo(panel) {
    var old = fitted.get(panel);
    if (!old) return;
    PROPS.forEach(function (p) { panel.style[p] = old[p]; });
    fitted.delete(panel);
  }

  function floats(el) {
    var position = root.getComputedStyle(el).position;
    return position === 'absolute' || position === 'fixed';
  }

  function screenBox() {
    var d = doc.documentElement, vv = root.visualViewport;
    // Pinched in: the visible part is a window the reader is moving, so place against the whole screen.
    if (vv && vv.scale < 1.01) return { left: vv.offsetLeft, top: vv.offsetTop, width: Math.min(vv.width, d.clientWidth), height: vv.height };
    return { left: 0, top: 0, width: d.clientWidth, height: root.innerHeight };
  }

  function fit(panel) {
    undo(panel);
    if (!panel.isConnected || panel.closest('[data-layout-guard="off"], .ll-panel') || !floats(panel)) return;
    var r = panel.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var style = root.getComputedStyle(panel);
    var own = style.translate && style.translate !== 'none'; // it positions itself: only cap its height
    var to = place(r, screenBox());
    if (!to || (own && !to.maxHeight)) return;
    var old = {};
    PROPS.forEach(function (p) { old[p] = panel.style[p]; });
    fitted.set(panel, old);
    if (to.maxWidth && !own) panel.style.maxWidth = to.maxWidth + 'px';
    if (to.maxHeight) {
      panel.style.maxHeight = to.maxHeight + 'px';
      panel.style.overflowY = 'auto';
      panel.style.overscrollBehavior = 'contain';
    }
    if ((to.x || to.y) && !own) panel.style.translate = to.x + 'px ' + to.y + 'px';
  }

  // Measure after the page's own handler has run and any opening animation has finished.
  function fitSoon(panel) {
    root.requestAnimationFrame(function () {
      var moving = panel.getAnimations ? panel.getAnimations().filter(function (a) {
        var t = a.effect && a.effect.getComputedTiming();
        return t && t.endTime < 1000;
      }) : [];
      if (!moving.length) { fit(panel); return; }
      Promise.all(moving.map(function (a) { return a.finished.catch(function () {}); })).then(function () { fit(panel); });
    });
  }

  function menuBody(details) {
    if (details.hasAttribute('data-menu-stay')) return null;
    for (var el = details.firstElementChild; el; el = el.nextElementSibling) {
      if (el.localName !== 'summary' && floats(el)) return el;
    }
    return null;
  }

  var openMenus = new Set(); // <details> acting as dropdowns
  doc.addEventListener('toggle', function (event) {
    var details = event.target;
    if (!details || details.localName !== 'details') return;
    if (!details.open) {
      openMenus.delete(details);
      Array.prototype.forEach.call(details.children, undo);
      return;
    }
    var body = menuBody(details);
    if (body) { openMenus.add(details); fitSoon(body); }
  }, true); // toggle doesn't bubble

  function closeOutside(event) {
    openMenus.forEach(function (details) {
      if (!details.isConnected) openMenus.delete(details);
      else if (!details.contains(event.target)) details.open = false;
    });
  }
  doc.addEventListener('pointerdown', closeOutside, true);

  doc.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !openMenus.size) return;
    var last = Array.from(openMenus).pop();
    var hadFocus = last.contains(doc.activeElement);
    last.open = false;
    var summary = last.querySelector('summary');
    if (hadFocus && summary) summary.focus();
  });

  doc.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[aria-controls][aria-expanded], [aria-haspopup][aria-expanded]');
    if (!button) return;
    // A menu button that names no panel nearly always has it right after it.
    var panel = button.hasAttribute('aria-controls') ? doc.getElementById(button.getAttribute('aria-controls')) : button.nextElementSibling;
    if (!panel) return;
    root.requestAnimationFrame(function () {
      if (button.getAttribute('aria-expanded') === 'true') fitSoon(panel); else undo(panel);
    });
  }, true); // capture: some menus stop the click from bubbling

  var timer = 0;
  root.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { idle(scanRows); Array.from(fitted.keys()).forEach(fit); openMenus.forEach(function (d) { var b = menuBody(d); if (b) fit(b); }); }, 120);
  });

  // ── Rows of tabs and tools ──
  var ROWS = 'main nav, main [role="tablist"], main [role="toolbar"], main [class*="toolbar"], main [class*="tabs"], ' +
    'main [class*="chips"], main [class*="-bar"], .ll-lesson-steps, .ll-topbar nav';
  var rows = new Set();
  var narrow = root.matchMedia ? root.matchMedia('(max-width: 600px)') : { matches: false };

  function edges(row) {
    var most = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft); // negative in right-to-left rows
    var more = most < 8 ? '' : x < 4 ? 'end' : x > most - 4 ? 'start' : 'both';
    if (more && root.getComputedStyle(row).direction === 'rtl') more = { start: 'end', end: 'start', both: 'both' }[more];
    if ((row.getAttribute('data-more') || '') === more) return;
    if (more) row.setAttribute('data-more', more); else row.removeAttribute('data-more');
  }

  function lines(nav) { // how many lines a wrapped menu takes
    var tops = new Set();
    Array.prototype.forEach.call(nav.children, function (el) { if (el.offsetHeight) tops.add(Math.round(el.offsetTop / 8)); });
    return tops.size;
  }

  function scanRows() {
    var found = [], fold = [], unfold = [];
    Array.prototype.forEach.call(doc.querySelectorAll(ROWS), function (row) {
      if (!row.clientWidth || row.clientHeight > 420 || row.closest('[data-layout-guard="off"], [data-score], .tl, .ft')) return;
      var folded = row.hasAttribute('data-one-row');
      if (folded && !narrow.matches) { unfold.push(row); return; }
      var style = root.getComputedStyle(row);
      if (!folded && narrow.matches && row.localName === 'nav' && style.display === 'flex' && style.flexWrap === 'wrap' &&
          row.children.length > 4 && !row.querySelector('p, ul, ol, details') && lines(row) > 3) { fold.push(row); return; }
      if (folded || (/auto|scroll/.test(style.overflowX) && row.clientHeight < 160)) found.push(row);
    });
    fold.forEach(function (row) { row.setAttribute('data-one-row', ''); found.push(row); });
    unfold.forEach(function (row) { row.removeAttribute('data-one-row'); row.removeAttribute('data-more'); });
    found.forEach(function (row) {
      if (!rows.has(row)) {
        rows.add(row);
        row.addEventListener('scroll', function () { edges(row); }, { passive: true });
        if (watch) watch.observe(row);
      }
      edges(row);
    });
  }
  var watch = root.ResizeObserver ? new root.ResizeObserver(function (list) {
    list.forEach(function (entry) { edges(entry.target); });
  }) : null;
  var idle = root.requestIdleCallback ? function (fn) { root.requestIdleCallback(fn, { timeout: 1500 }); } : function (fn) { setTimeout(fn, 200); };
  idle(scanRows);
  root.addEventListener('load', function () { setTimeout(function () { idle(scanRows); }, 800); }); // rows built by scripts
  if (narrow.addEventListener) narrow.addEventListener('change', function () { idle(scanRows); });

  // ── The site header ── Its breakpoints count pixels, so they can't know that the reader has enlarged the
  // text. When the row really is too full it gives up, in order: labels, the link list (the menu button has
  // the same links), then Print (the browser has one).
  var bar = doc.querySelector('.site-header .nav-wrap'), barWidth = 0;
  function crowded() {
    var end = bar.getBoundingClientRect().right + 1, boxes = [];
    Array.prototype.forEach.call(bar.children, function (el) {
      var r = el.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) boxes.push(r);
    });
    boxes.sort(function (a, b) { return a.left - b.left; });
    return boxes.some(function (r, i) { return r.right > end || (i && r.left < boxes[i - 1].right - 2); });
  }
  function fitHeader() {
    if (bar.querySelector('.site-nav.is-open')) return;
    bar.removeAttribute('data-tight');
    for (var step = 1; step <= 3 && crowded(); step++) bar.setAttribute('data-tight', '1 2 3'.slice(0, step * 2 - 1));
  }
  if (bar) {
    idle(fitHeader);
    root.addEventListener('load', function () { setTimeout(fitHeader, 900); });
    root.addEventListener('resize', fitHeader); // the row is capped, so its width can hold still while breakpoints pass
    if (root.ResizeObserver) {
      // A 1rem ruler: it changes size when the text does, which the row itself may not.
      var ruler = doc.createElement('span');
      ruler.setAttribute('aria-hidden', 'true');
      ruler.style.cssText = 'position:absolute;left:0;top:0;width:1rem;height:0;visibility:hidden;pointer-events:none';
      doc.querySelector('.site-header').appendChild(ruler);
      var sized = new root.ResizeObserver(function () {
        var now = bar.clientWidth + ruler.offsetWidth / 1000;
        if (now !== barWidth) { barWidth = now; fitHeader(); }
      });
      sized.observe(bar); sized.observe(ruler);
    }
  }

  // iOS zooms in on any field under 16px. maximum-scale=1 switches off only that: Safari has ignored it for
  // pinching since iOS 10. Never set it elsewhere, because Android does obey it and would lose pinch zoom.
  var nav = root.navigator || {};
  var ios = /iP(hone|ad|od)/.test(nav.userAgent || '') || (/Macintosh/.test(nav.userAgent || '') && nav.maxTouchPoints > 1);
  var meta = ios && doc.querySelector('meta[name="viewport"]');
  if (meta && !/maximum-scale/.test(meta.content)) meta.content += ', maximum-scale=1';
})(typeof window !== 'undefined' ? window : globalThis);
