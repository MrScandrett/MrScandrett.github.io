// A lightweight presentation guide for the Bible lesson collection.
// One sticky bar of section chips that follows the reader's place in the lesson,
// with previous/next, larger text and Present. It navigates existing headings and
// leaves every lesson interaction in place.
//
// A lesson that already has its own row of jump links can hand them over with
// <nav data-bcp-sections>: the guide uses those short labels and targets, and
// hides the lesson's row so there is one navigation instead of two (the row
// stays for no-JS readers).
(function () {
  'use strict';
  if (document.querySelector('.bcp-guide')) return;
  var main = document.querySelector('main, .cl-page');
  if (!main || main.dataset.bibleClassroomGuide === 'off') return;

  var headings = Array.prototype.filter.call(main.querySelectorAll('h2'), function (heading) {
    return !heading.closest('nav, [hidden], details:not([open])') && heading.getClientRects().length;
  });
  if (headings.length < 2) return;
  headings.forEach(function (heading, index) {
    if (!heading.id) heading.id = 'bcp-section-' + (index + 1);
  });

  // Short labels and targets from the lesson's own jump row, if it offers them.
  var adopted = main.querySelector('nav[data-bcp-sections]');
  var short = new Map();
  if (adopted) {
    Array.prototype.forEach.call(adopted.querySelectorAll('a[href^="#"]'), function (link) {
      var target = document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));
      if (!target) return;
      var heading = headings.find(function (h) { return h === target || target.contains(h); });
      if (heading && !short.has(heading)) short.set(heading, { label: link.textContent.trim(), target: target });
    });
  }

  var sections = headings.map(function (heading) {
    var full = heading.textContent.trim().replace(/\s+/g, ' ');
    var hit = short.get(heading);
    return { heading: heading, target: hit ? hit.target : heading, label: hit ? hit.label : full, full: full };
  });

  var style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('../css/components/bible-classroom.css', document.currentScript.src).href;
  document.head.appendChild(style);

  var guide = document.createElement('nav');
  guide.className = 'bcp-guide';
  guide.setAttribute('aria-label', 'Lesson sections');
  guide.setAttribute('data-no-print', '');
  guide.innerHTML =
    '<button type="button" class="bcp-step bcp-prev" aria-label="Previous section">‹</button>' +
    '<ol class="bcp-track"></ol>' +
    '<button type="button" class="bcp-step bcp-next" aria-label="Next section">›</button>' +
    '<span class="bcp-progress" aria-hidden="true"></span>' +
    '<span class="bcp-tools">' +
      '<button type="button" class="bcp-size" aria-pressed="false" title="Larger text"><span aria-hidden="true">A</span><span class="bcp-sr">Larger text</span></button>' +
      '<button type="button" class="bcp-present" aria-pressed="false">Present</button>' +
    '</span>' +
    '<span class="bcp-sr bcp-status" role="status" aria-live="polite"></span>';

  var track = guide.querySelector('.bcp-track');
  var chips = sections.map(function (section, i) {
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.className = 'bcp-chip';
    a.href = '#' + section.target.id;
    a.textContent = section.label;
    if (section.label !== section.full) a.title = section.full;
    a.addEventListener('click', function (event) {
      event.preventDefault();
      go(i, true);
    });
    li.appendChild(a);
    track.appendChild(li);
    return a;
  });

  var first = main.querySelector(':scope > .bpl-hero, :scope > .dan-hero, :scope > .prophet-hero, :scope > .bfp-hero, :scope > .gen10-hero') || main.firstElementChild;
  if (adopted) {
    adopted.before(guide);
    adopted.hidden = true;
  } else if (first && first.matches('header, section, .bpl-hero, .gen10-hero')) first.after(guide);
  else main.prepend(guide);
  document.documentElement.classList.add('bcp-on');

  var index = -2; // nothing marked yet; -1 = above the first section
  var presenting = false;
  var focusFrom = null;
  var marked = null;
  var home = document.createComment('Classroom guide position');
  var prev = guide.querySelector('.bcp-prev');
  var next = guide.querySelector('.bcp-next');
  var present = guide.querySelector('.bcp-present');
  var size = guide.querySelector('.bcp-size');
  var progress = guide.querySelector('.bcp-progress');
  var status = guide.querySelector('.bcp-status');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  sections.forEach(function (section) { section.target.classList.add('bcp-target'); });

  // Some lessons scroll an inner panel rather than the page: watch whichever scrolls.
  var scroller = null;
  function findScroller() {
    for (var el = guide.parentElement; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      var oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return document.scrollingElement || document.documentElement;
  }
  function atBottom() {
    if (!scroller || !scroller.isConnected) scroller = findScroller();
    var view = scroller === document.scrollingElement || scroller === document.documentElement ? window.innerHeight : scroller.clientHeight;
    return scroller.scrollHeight > view + 4 && scroller.scrollTop + view >= scroller.scrollHeight - 4;
  }
  function near(i) {
    var top = sections[i].target.getBoundingClientRect().top;
    return Math.abs(top - guide.getBoundingClientRect().bottom) < 48 || atBottom();
  }

  // Keep anchor jumps (chips, hero links, "back to" links) clear of the sticky bar.
  function measure() {
    document.documentElement.style.setProperty('--bcp-offset', (guide.offsetHeight + 16) + 'px');
  }

  function setCurrent(i, announce) {
    if (i === index) return;
    index = i;
    chips.forEach(function (chip, n) {
      if (n === i) chip.setAttribute('aria-current', 'location');
      else chip.removeAttribute('aria-current');
    });
    prev.disabled = i <= 0;
    next.disabled = i >= sections.length - 1;
    progress.textContent = i < 0 ? '' : (i + 1) + ' / ' + sections.length;
    if (announce && i >= 0) status.textContent = sections[i].full + ', section ' + (i + 1) + ' of ' + sections.length;
    if (i >= 0) {
      // Bring the current chip into view inside the track without moving the page.
      var chip = chips[i];
      var left = chip.offsetLeft - (track.clientWidth - chip.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  }

  // While a jump we started is still scrolling, the spy waits and prev/next count
  // from where we are going, not from wherever the smooth scroll has reached.
  var aim = -1;
  var aimTimer = 0;
  function release() { aim = -1; clearTimeout(aimTimer); queueSpy(); }
  function go(to, announce) {
    var i = Math.max(0, Math.min(sections.length - 1, to));
    if (marked) marked.classList.remove('bcp-current');
    marked = presenting ? sections[i].heading : null;
    if (marked) marked.classList.add('bcp-current');
    setCurrent(i, announce);
    aim = i;
    clearTimeout(aimTimer);
    aimTimer = setTimeout(release, 2500);
    sections[i].target.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', '#' + sections[i].target.id);
  }

  // Scroll-spy: the current section is the last one whose start has passed the bar.
  var ticking = false;
  function spy() {
    ticking = false;
    if (aim >= 0) return;
    var line = guide.getBoundingClientRect().bottom + 24;
    var current = -1;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].target.getBoundingClientRect().top <= line) current = i;
      else break;
    }
    // At the very bottom, the last section is current even if it is short.
    if (current >= 0 && atBottom()) current = sections.length - 1;
    setCurrent(current, false);
  }
  function queueSpy() {
    if (!ticking) { ticking = true; requestAnimationFrame(spy); }
  }
  // Capture so scrolling inside an app-shell panel is seen too.
  document.addEventListener('scroll', queueSpy, { capture: true, passive: true });
  document.addEventListener('scrollend', function () { if (aim >= 0 && near(aim)) release(); }, true);
  // The reader taking over the scroll ends our jump at once.
  ['wheel', 'touchstart'].forEach(function (type) {
    window.addEventListener(type, function () { if (aim >= 0) release(); }, { passive: true });
  });
  window.addEventListener('resize', function () { scroller = null; measure(); queueSpy(); });

  function setPresent(on) {
    presenting = on;
    document.documentElement.classList.toggle('bcp-presenting', on);
    present.setAttribute('aria-pressed', String(on));
    present.textContent = on ? 'Exit' : 'Present';
    if (on) {
      focusFrom = document.activeElement;
      guide.parentNode.insertBefore(home, guide);
      document.body.appendChild(guide);
      go(Math.max(0, index));
      next.focus();
    } else {
      if (home.parentNode) home.parentNode.replaceChild(guide, home);
      if (marked) marked.classList.remove('bcp-current');
      marked = null;
      if (focusFrom && focusFrom.isConnected) focusFrom.focus();
    }
    measure();
  }

  function here() { return aim >= 0 ? aim : index; }
  prev.addEventListener('click', function () { go(here() - 1, true); });
  next.addEventListener('click', function () { go(here() + 1, true); });
  present.addEventListener('click', function () { setPresent(!presenting); });
  size.addEventListener('click', function () {
    var enlarged = document.documentElement.classList.toggle('bcp-large');
    size.setAttribute('aria-pressed', String(enlarged));
    size.title = enlarged ? 'Normal text' : 'Larger text';
    size.querySelector('.bcp-sr').textContent = size.title;
    measure();
  });
  guide.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); go(here() + 1, true); }
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); go(here() - 1, true); }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && presenting) setPresent(false);
  });

  style.addEventListener('load', function () { measure(); queueSpy(); });
  if (window.ResizeObserver) new ResizeObserver(measure).observe(guide);
  measure();
  setCurrent(-1, false);
  spy();
}());
