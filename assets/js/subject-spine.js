/* Subject spine: "where this lesson fits" at the end of every lesson.
 *
 * data/subject-spines.json (generated from the shelf order in steam-lessons.html by
 * scripts/build/build-subject-spines.mjs) lists each subject's chapters in teaching order. This
 * finds the current lesson in it and adds a bar after the lesson: the subject and chapter,
 * the previous and next lesson (crossing into the next chapter when this one ends), and a
 * drawer with the whole spine, with lessons this browser has opened ticked (visitor memory,
 * on-device only).
 *
 * Loaded at idle by page-modules.js on every lesson. Mathematics keeps its own richer bar
 * (math-pathway-nav.js). A page opts out with data-spine="off" on <html>, <body> or <main>.
 * Pure helpers (locate, pickSubject) are exported as ClassroomOSSpine for tests:
 * node --test tests/subject-spines.test.mjs
 */
(function (root) {
  'use strict';
  if (root.ClassroomOSSpine) return;

  function folder(page) {
    var parts = String(page).split('/');
    return parts.length > 2 ? parts[1] : '';
  }

  // A lesson can sit on several shelves (Physics of Music is on Physics and Music). Use the
  // shelf whose lessons mostly live in this lesson's own folder, then the first one listed.
  function pickSubject(data, page) {
    var pageIndex = -1;
    for (var i = 0; i < data.pages.length; i++) if (data.pages[i][0] === page) { pageIndex = i; break; }
    if (pageIndex < 0) return null;
    var best = null, bestScore = -1, also = [];
    data.subjects.forEach(function (subject) {
      var has = false, same = 0, total = 0;
      subject.chapters.forEach(function (chapter) {
        chapter.steps.forEach(function (step) {
          total++;
          if (step[0] === pageIndex) has = true;
          if (folder(data.pages[step[0]][0]) === folder(page)) same++;
        });
      });
      if (!has) return;
      also.push(subject);
      var score = total ? same / total : 0;
      if (score > bestScore) { best = subject; bestScore = score; }
    });
    if (!best) return null;
    return { subject: best, pageIndex: pageIndex, also: also.filter(function (s) { return s !== best; }) };
  }

  function locate(data, page) {
    var picked = pickSubject(data, page);
    if (!picked) return null;
    var flat = [];
    picked.subject.chapters.forEach(function (chapter, c) {
      chapter.steps.forEach(function (step, s) {
        flat.push({ chapter: c, index: s, page: data.pages[step[0]][0], title: data.pages[step[0]][1], group: step[1] || '' });
      });
    });
    var at = -1;
    for (var i = 0; i < flat.length; i++) if (flat[i].page === page) { at = i; break; }
    var here = flat[at];
    return {
      subject: picked.subject,
      also: picked.also,
      chapter: picked.subject.chapters[here.chapter],
      chapterIndex: here.chapter,
      position: here.index + 1,
      chapterSize: picked.subject.chapters[here.chapter].steps.length,
      prev: flat[at - 1] || null,
      next: flat[at + 1] || null,
      flat: flat,
      here: here
    };
  }

  var api = { locate: locate, pickSubject: pickSubject };
  root.ClassroomOSSpine = api;
  if (typeof document === 'undefined') return;

  var script = document.currentScript;
  var siteRoot = script && script.src ? new URL('../../', script.src) : new URL('/', location.href);
  var page = decodeURIComponent(location.pathname.slice(siteRoot.pathname.length));
  if (!/^lessons\//.test(page)) return;
  if (document.querySelector('[data-spine="off"], script[src*="math-pathway-nav"], .subject-spine')) return;

  function visited() {
    try {
      var raw = JSON.parse(localStorage.getItem('classroomos:memory:v1'));
      return (raw && raw.lessons) || {};
    } catch (e) { return {}; }
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  var href = function (p) { return new URL(p, siteRoot).href; };
  var chapterName = function (chapter) { return chapter.title + (chapter.grades ? ' (' + chapter.grades + ')' : ''); };

  var CSS =
    '.subject-spine{max-width:960px;margin:2rem auto;padding:1rem 1.25rem;border:1px solid color-mix(in srgb,currentColor 22%,transparent);' +
    'border-radius:14px;background:color-mix(in srgb,var(--accent,currentColor) 6%,var(--surface-elevated,Canvas));color:var(--text-primary,CanvasText);font:inherit;line-height:1.45}' +
    // Its own surface and ink, so a lesson that paints wallpaper or colours every h3 can't hide it.
    '.subject-spine.subject-spine :is(h2,h3,strong,small,span,summary,li){color:inherit}' +
    '.subject-spine-head{display:flex;flex-wrap:wrap;gap:.25rem 1rem;align-items:baseline;justify-content:space-between;margin-bottom:.75rem}' +
    '.subject-spine-head strong{font-size:1rem}.subject-spine-head span,.subject-spine small{font-size:.85rem}' +
    '.subject-spine-head a{color:inherit;font-size:.85rem;padding-block:.4rem}' +
    '.subject-spine-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.6rem}' +
    '.subject-spine-link{display:flex;flex-direction:column;gap:.15rem;padding:.7rem .9rem;border-radius:10px;text-decoration:none;color:inherit;' +
    'border:1px solid color-mix(in srgb,currentColor 18%,transparent);background:color-mix(in srgb,currentColor 4%,transparent)}' +
    '.subject-spine-link:hover,.subject-spine-link:focus-visible{border-color:var(--accent,currentColor)}' +
    '.subject-spine-link.is-next{text-align:right}.subject-spine-link strong{font-size:1rem}' +
    '.subject-spine details{margin-top:.75rem}.subject-spine summary{cursor:pointer;padding-block:.3rem;font-weight:600;font-size:.9rem}' +
    '.subject-spine ol{margin:.5rem 0 0;padding-left:1.4rem}.subject-spine li{margin:.1rem 0}' +
    '.subject-spine li a{color:inherit}.subject-spine li.is-current{font-weight:700}' +
    '.subject-spine h3{font-size:.9rem;margin:.8rem 0 .2rem}.subject-spine .is-done::after{content:" ✓"}' +
    '@media print{.subject-spine{display:none}}';

  function link(step, label, cls, seen) {
    var a = el('a', 'subject-spine-link ' + cls);
    a.href = href(step.page);
    a.append(el('small', '', label + (seen[step.page] ? ' · opened ✓' : '')), el('strong', '', step.title));
    return a;
  }

  function render(data) {
    var spot = locate(data, page);
    if (!spot) return;
    var seen = visited();
    var style = el('style');
    style.textContent = CSS;
    document.head.append(style);

    var nav = el('nav', 'subject-spine');
    nav.setAttribute('aria-label', 'Where this lesson fits in ' + spot.subject.title);
    var head = el('div', 'subject-spine-head');
    var name = el('div');
    name.append(el('strong', '', spot.subject.title + ' · ' + chapterName(spot.chapter)));
    if (location.protocol !== "file:") {
      const badge = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      badge.setAttribute("aria-hidden", "true");
      badge.setAttribute("focusable", "false");
      badge.setAttribute("viewBox", "0 0 32 32");
      badge.style.cssText = "display:inline-block;width:1.35em;height:1.35em;vertical-align:-.3em;margin-inline-end:.4em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round";
      const symbol = document.createElementNS(badge.namespaceURI, "use");
      symbol.setAttribute("href", href('assets/images/themes/department-emblems.svg#' + spot.subject.id));
      badge.append(symbol);
      name.firstChild.prepend(badge);
    }
    name.append(document.createElement('br'));
    name.append(el('span', '', 'Lesson ' + spot.position + ' of ' + spot.chapterSize + ' in this chapter' +
      (spot.here.group ? ' · ' + spot.here.group : '')));
    var shelf = el('a', '', 'See the ' + spot.subject.title + ' shelf');
    shelf.href = href('steam-lessons.html#' + spot.subject.id);
    head.append(name, shelf);
    nav.append(head);

    var links = el('div', 'subject-spine-links');
    if (spot.prev) {
      links.append(link(spot.prev, spot.prev.chapter !== spot.chapterIndex ? '← Previous chapter' : '← Previous lesson', 'is-prev', seen));
    }
    if (spot.next) {
      var nextChapter = spot.subject.chapters[spot.next.chapter];
      links.append(link(spot.next, spot.next.chapter !== spot.chapterIndex ? 'Next chapter: ' + nextChapter.title + ' →' : 'Next lesson →', 'is-next', seen));
    }
    if (links.childNodes.length) nav.append(links);

    var drawer = el('details');
    var opened = spot.flat.filter(function (step) { return seen[step.page]; }).length;
    drawer.append(el('summary', '', 'The whole ' + spot.subject.title + ' spine · ' + opened + ' of ' + spot.flat.length + ' opened'));
    spot.subject.chapters.forEach(function (chapter, c) {
      drawer.append(el('h3', '', chapterName(chapter)));
      var list = el('ol');
      spot.flat.forEach(function (step) {
        if (step.chapter !== c) return;
        var li = el('li', (step.page === page ? 'is-current ' : '') + (seen[step.page] ? 'is-done' : ''));
        var a = el('a', '', step.title);
        a.href = href(step.page);
        if (step.page === page) a.setAttribute('aria-current', 'page');
        li.append(a);
        list.append(li);
      });
      drawer.append(list);
    });
    if (spot.also.length) {
      var also = el('p', '', 'Also on the shelf for: ');
      spot.also.forEach(function (subject, i) {
        var a = el('a', '', subject.title);
        a.href = href('steam-lessons.html#' + subject.id);
        also.append(i ? ', ' : '', a);
      });
      drawer.append(also);
    }
    nav.append(drawer);

    // Where <main> is the sim's flex row (.ll-stage), a block added to it squeezes the sim: use the scrolling column inside.
    var host = document.querySelector('main.ll-stage > .ll-sim, main:not(.ll-stage)') || document.querySelector('main') || document.body;
    // After the lesson, but above a site footer or related-lessons box that sits inside <main>.
    var before = host.querySelector(':scope > .lesson-related, :scope > footer, :scope > .site-footer');
    if (before) host.insertBefore(nav, before);
    else host.append(nav);
  }

  fetch(href('data/subject-spines.json'))
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (data) { if (data) render(data); })
    .catch(function () { /* the lesson works without its spine */ });
}(typeof window !== 'undefined' ? window : globalThis));
