/* guitar-guides.js: the Printable guides shelf in the guitar lesson (#guides).
 * One card per guide in guitar-guides-core.js; the page beside them is what prints (worksheet-kit.js makes the paper).
 * #guide-<id> opens a guide directly. */
(() => {
  'use strict';
  const root = document.getElementById('guides');
  const G = window.GuitarGuides, K = window.WorksheetKit, GT = window.GuitarTheory;
  if (!root || !G || !K || !GT) return;
  const list = root.querySelector('[data-guide-list]'), frame = root.querySelector('iframe');
  const ink = root.querySelector('[data-guide-ink]'), printButton = root.querySelector('[data-guide-print]');
  const PREFIX = 'guide-';
  const packButton = root.querySelector('[data-guide-pack]');
  let guide = G.GUIDES[0], pack = false, shown = '', printNext = false;

  // A sheet printed from a test server still has to open on a student's phone.
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  const page = (local ? 'https://mrscandrett.fun' : location.origin) + '/lessons/music/instruments/guitar.html';

  function fit() {
    const doc = frame.contentDocument;
    if (doc && doc.documentElement && frame.clientWidth) doc.documentElement.style.setProperty('--preview', Math.min(1, (frame.clientWidth - 24) / 816).toFixed(3));
  }
  function render() {
    const guides = pack ? G.GUIDES : [guide], key = (pack ? 'pack' : guide.id) + ink.checked;
    if (key === shown) return false;
    shown = key;
    frame.title = (pack ? 'All guides' : guide.title) + ' print preview';
    frame.srcdoc = K.documentHtml(G.printout(GT, guides, page, ink.checked));
    return true;
  }
  function choose(next, all) {
    guide = next;
    pack = !!all;
    list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!pack && b.id === PREFIX + guide.id)));
    return render();
  }
  function print() { frame.contentWindow.focus(); frame.contentWindow.print(); }
  // A page that was just drawn prints when it has loaded.
  function printWhenReady(drawn) { if (drawn) printNext = true; else print(); }
  G.GUIDES.forEach((g, i) => {
    if (!i || G.GUIDES[i - 1].group !== g.group) {
      const group = document.createElement('li'), heading = document.createElement('h3');
      group.className = 'gg-group';
      heading.textContent = g.group;
      group.append(heading);
      list.append(group);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.id = PREFIX + g.id;
    b.className = 'gg-card';
    const name = document.createElement('strong'), about = document.createElement('span');
    name.textContent = g.title;
    about.textContent = g.about;
    b.append(name, about);
    b.addEventListener('click', () => {
      choose(g);
      // On a phone the page sits under the list: bring it up, or a tap seems to do nothing.
      if (frame.getBoundingClientRect().top > innerHeight * 0.6) frame.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    const item = document.createElement('li');
    item.append(b);
    list.append(item);
  });
  frame.addEventListener('load', () => { fit(); if (printNext) { printNext = false; print(); } });
  packButton.textContent = `Print all ${G.GUIDES.length} guides`;
  packButton.addEventListener('click', () => printWhenReady(choose(guide, true)));
  if (window.ResizeObserver) new ResizeObserver(fit).observe(frame);
  ink.addEventListener('change', render);
  printButton.addEventListener('click', () => printWhenReady(choose(guide)));

  const linked = () => G.GUIDES.find(g => location.hash === '#' + PREFIX + g.id);
  window.addEventListener('hashchange', () => { const g = linked(); if (g) choose(g); });
  // A link inside the lesson moves the address without a hashchange (instrument-stations.js).
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#' + PREFIX + '"]'), g = a && G.GUIDES.find(x => a.hash === '#' + PREFIX + x.id);
    if (g) choose(g);
  });
  guide = linked() || guide;
  // The section is put away until someone opens it: draw the page the first time it shows.
  new IntersectionObserver((entries, seen) => {
    if (entries.some(e => e.isIntersecting)) { seen.disconnect(); choose(guide); }
  }).observe(root);
})();
