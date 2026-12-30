(function () {
  'use strict';
  var data = window.BiblePathway;
  if (!data || document.documentElement.dataset.biblePathwayNav === 'ready') return;
  document.documentElement.dataset.biblePathwayNav = 'ready';

  var here = location.pathname.split('/').pop() || '';
  var current = data.lessons.find(function (lesson) { return lesson.href === here; });

  function lesson(id) { return data.lessons.find(function (item) { return item.id === id; }); }
  function label(kind) {
    return { core: 'Core route', extension: 'Optional extension', 'book-study': 'Book study', capstone: 'Whole-Bible capstone' }[kind] || kind;
  }
  function link(item, className, prefix) {
    if (!item) return null;
    var a = document.createElement('a');
    a.href = item.href;
    a.className = className || '';
    if (prefix) {
      var small = document.createElement('small'); small.textContent = prefix; a.appendChild(small);
    }
    var strong = document.createElement('strong'); strong.textContent = item.title; a.appendChild(strong);
    return a;
  }

  function step(word, item) {
    return word + ({ extension: ' · optional', 'book-study': ' · book study' }[item.kind] || '');
  }

  function routeEdge(route, direction) {
    var routeId = direction === 'previous' ? route.previousRoute : route.nextRoute;
    var adjacent = data.routes[routeId];
    if (!adjacent) return null;
    var id = direction === 'previous' ? adjacent.items[adjacent.items.length - 1] : adjacent.items[0];
    return lesson(id);
  }

  function buildLessonNav() {
    if (!current) return;
    var main = document.querySelector('main') || document.querySelector('.cl-page');
    if (!main) return;
    var old = main.querySelector('.bpl-nav');
    if (old) old.remove();

    var route = data.routes[current.route];
    var index = route.items.indexOf(current.id);
    // Previous and next walk the one lesson order, so they match the shelf box below.
    var place = data.lessons.indexOf(current);
    var previous = data.lessons[place - 1] || null;
    var next = data.lessons[place + 1] || null;
    // A core lesson followed by an optional one also offers the shorter way on.
    var coreNext = index < route.items.length - 1 ? lesson(route.items[index + 1]) : routeEdge(route, 'next');
    if (current.kind !== 'core' || coreNext === next) coreNext = null;
    var stage = data.stages[current.stage];

    var section = document.createElement('section');
    section.className = 'bpn';
    section.setAttribute('aria-labelledby', 'bpn-title');
    var header = document.createElement('header');
    header.innerHTML = '<div><p class="bpn-kicker">' + label(current.kind) + ' · Stage ' + stage.number + '</p><h2 id="bpn-title">Where this lesson leads</h2></div>' +
      '<p class="bpn-position">' + route.label + (route.items.length > 1 ? ' · Step ' + (index + 1) + ' of ' + route.items.length : '') + '</p>';
    section.appendChild(header);

    var rail = document.createElement('nav');
    rail.className = 'bpn-rail'; rail.setAttribute('aria-label', 'Bible curriculum route');
    rail.appendChild(link(previous, 'bpn-direction bpn-previous', previous ? step('Previous', previous) : '') || document.createElement('span'));
    var hub = document.createElement('a'); hub.href = 'bible-foundations-pathway.html#bfp-stage-' + current.stage; hub.className = 'bpn-hub'; hub.innerHTML = '<small>All six stages</small><strong>Pathway hub</strong>'; rail.appendChild(hub);
    rail.appendChild(link(next, 'bpn-direction bpn-next', next ? step('Next', next) : '') || document.createElement('span'));
    section.appendChild(rail);

    if (coreNext) {
      var skip = document.createElement('p'); skip.className = 'bpn-core';
      skip.append('Staying on the core route? Go to ');
      skip.appendChild(link(coreNext, ''));
      section.appendChild(skip);
    }

    var ids = (route.returnTo ? [route.returnTo] : []).concat(data.related[current.id] || []).filter(function (id, i, all) {
      return all.indexOf(id) === i && id !== current.id && ![previous, next, coreNext].some(function (item) { return item && item.id === id; });
    });
    if (ids.length) {
      var aside = document.createElement('aside'); aside.className = 'bpn-related';
      var heading = document.createElement('h3'); heading.textContent = route.returnTo && ids[0] === route.returnTo ? 'Return to the core route' : 'Deepen and connect'; aside.appendChild(heading);
      var list = document.createElement('div');
      ids.forEach(function (id) {
        var item = lesson(id); if (!item) return;
        var a = document.createElement('a'); a.href = item.href; a.textContent = item.title; list.appendChild(a);
      });
      aside.appendChild(list); section.appendChild(aside);
    }
    main.appendChild(section);
  }

  function enhanceHub() {
    if (here !== 'bible-foundations-pathway.html') return;
    document.querySelectorAll('#foundation-grid .bfp-foundation').forEach(function (card) {
      var anchor = card.querySelector('.bfp-open-lesson');
      var item = anchor && data.lessons.find(function (candidate) { return candidate.href === anchor.getAttribute('href'); });
      if (!item) return;
      card.dataset.pathwayKind = item.kind;
      var top = card.querySelector('.bfp-foundation-top');
      if (top && !top.querySelector('.bpn-kind')) {
        var badge = document.createElement('em'); badge.className = 'bpn-kind'; badge.textContent = label(item.kind); top.appendChild(badge);
      }
    });


  }

  var style = document.createElement('link');
  style.rel = 'stylesheet'; style.href = new URL('../css/components/bible-pathway-nav.css', document.currentScript.src).href;
  document.head.appendChild(style);
  enhanceHub();
  buildLessonNav();
}());
