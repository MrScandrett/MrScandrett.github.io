/* Shared course tools. Everything essential remains readable without JavaScript. */
(() => {
  'use strict';
  const key = 'classroomos-web-design-v1';
  const slug = location.pathname.split('/').pop().replace('.html', '');
  let progress = {};
  let storageAvailable = true;
  try { const saved = JSON.parse(localStorage.getItem(key) || '{}'); if (saved && typeof saved === 'object' && !Array.isArray(saved)) progress = saved; }
  catch { storageAvailable = false; }
  const boxes = [...document.querySelectorAll('[data-web-check]')];
  const lessonItems = [...document.querySelectorAll('[data-web-lesson]')];
  let activeFilter = 'all';
  function applyRouteFilter() {
    lessonItems.forEach(el => {
      const stage = el.dataset.webStage || 'build';
      const done = el.classList.contains('is-complete');
      const show = activeFilter === 'all'
        || (activeFilter === 'done' && done)
        || (activeFilter === 'todo' && !done)
        || activeFilter === stage;
      el.hidden = !show;
    });
  }
  function update() {
    const complete = boxes.filter(box => box.checked).length;
    document.querySelectorAll('[data-web-progress]').forEach(el => { el.textContent = `${complete} of ${boxes.length} checkpoints checked. ${storageAvailable ? 'Saved in this browser.' : 'Storage unavailable; keep a written record.'}`; });
    document.querySelectorAll('[data-web-meter]').forEach(el => { el.max = boxes.length || 1; el.value = complete; });
    let completedLessons = 0;
    let firstIncompleteLink = null;
    lessonItems.forEach(el => {
      const saved = progress[el.dataset.webLesson];
      const done = saved && saved.total > 0 && Object.values(saved.checks || {}).filter(Boolean).length >= saved.total;
      if (done) completedLessons += 1;
      else if (!firstIncompleteLink) firstIncompleteLink = el.querySelector('a[href]');
      el.classList.toggle('is-complete', Boolean(done));
      el.classList.remove('is-next');
      const status = el.querySelector('[data-web-lesson-status]');
      if (status) status.textContent = done ? '✓ Complete' : (el.dataset.webLesson === 'web-vscode-guide' ? 'Recommended starter' : 'Ready');
    });
    if (firstIncompleteLink) {
      firstIncompleteLink.closest('[data-web-lesson]')?.classList.add('is-next');
    }
    document.querySelectorAll('[data-course-meter]').forEach(el => { el.max = lessonItems.length || 1; el.value = completedLessons; });
    document.querySelectorAll('[data-course-progress]').forEach(el => {
      el.textContent = `${completedLessons} / ${lessonItems.length} lessons complete`;
    });
    const jumpCta = document.querySelector('[data-course-continue]');
    if (jumpCta && firstIncompleteLink) {
      jumpCta.href = firstIncompleteLink.getAttribute('href');
      jumpCta.textContent = completedLessons > 0 ? `Continue: ${firstIncompleteLink.textContent} →` : `Start Lesson 01 →`;
    } else if (jumpCta && lessonItems.length) {
      jumpCta.textContent = 'All lessons complete ✓';
    }
    applyRouteFilter();
  }
  document.querySelectorAll('[data-route-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.routeFilter;
      document.querySelectorAll('[data-route-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyRouteFilter();
    });
  });
  boxes.forEach(box => {
    box.checked = Boolean(progress[slug]?.checks?.[box.dataset.webCheck]);
    box.addEventListener('change', () => {
      progress[slug] = { total: boxes.length, checks: Object.fromEntries(boxes.map(item => [item.dataset.webCheck, item.checked])) };
      try { localStorage.setItem(key, JSON.stringify(progress)); } catch { storageAvailable = false; }
      update();
    });
  });
  document.querySelectorAll('[data-web-reset]').forEach(button => button.addEventListener('click', () => {
    boxes.forEach(box => { box.checked = false; });
    delete progress[slug];
    try { localStorage.setItem(key, JSON.stringify(progress)); } catch { storageAvailable = false; }
    update();
  }));
  document.querySelectorAll('[data-web-print]').forEach(button => button.addEventListener('click', () => window.print()));
  document.querySelectorAll('pre').forEach(pre => {
    if (pre.closest('.web-code-peek, [data-web-blocks]')) return;
    const source = pre.querySelector('code') || pre;
    const value = source.textContent;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'web-copy'; button.textContent = 'Copy code';
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; }
      catch { const range = document.createRange(); range.selectNodeContents(source); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); button.textContent = 'Selected — press Ctrl/Cmd+C'; }
      window.setTimeout(() => { button.textContent = 'Copy code'; }, 2500);
    });
    pre.before(button);
  });
  const demo = document.querySelector('[data-web-demo]');
  if (demo) {
    let likes = 0;
    const style = document.querySelector('[data-demo-style]');
    const behavior = document.querySelector('[data-demo-behavior]');
    const like = document.querySelector('[data-demo-like]');
    const peekCode = document.querySelector('[data-demo-code]');
    const peekTabs = [...document.querySelectorAll('[data-demo-peek]')];
    const snippets = {
      html: `<h2>My creation station</h2>\n<p>A place for the things I make.</p>\n<div class="web-demo-work">\n  <span>Games</span> <span>Simulations</span> <span>Art</span>\n</div>\n<button id="like">Appreciate this site: 0</button>`,
      css: `.web-demo-page {\n  background: #f4f8f8;\n  border-top: 6px solid #c2431c;\n}\n.web-demo-work { display: flex; gap: 10px; }\n.web-demo-work span { border: 1px solid #c3d2d6; }`,
      js: `let likes = 0;\nbutton.addEventListener('click', () => {\n  likes += 1;\n  count.textContent = likes;\n});`
    };
    let activePeek = 'html';
    function renderPeek() {
      if (!peekCode) return;
      peekCode.textContent = snippets[activePeek];
      const isOff = (activePeek === 'css' && !style.checked) || (activePeek === 'js' && !behavior.checked);
      peekCode.closest('pre')?.classList.toggle('is-off', isOff);
      peekTabs.forEach(tab => {
        const key = tab.dataset.demoPeek;
        tab.setAttribute('aria-selected', String(key === activePeek));
        tab.classList.toggle('is-off', (key === 'css' && !style.checked) || (key === 'js' && !behavior.checked));
      });
    }
    peekTabs.forEach(tab => tab.addEventListener('click', () => { activePeek = tab.dataset.demoPeek; renderPeek(); }));
    function render() {
      demo.classList.toggle('is-styled', style.checked);
      like.disabled = !behavior.checked;
      document.querySelector('[data-demo-explain]').textContent = `${style.checked ? 'CSS gives the page its layout and colors.' : 'HTML still gives the page structure without CSS.'} ${behavior.checked ? 'JavaScript responds to the button.' : 'Turn on JavaScript to connect the button to an event.'}`;
      renderPeek();
    }
    style.addEventListener('change', () => { activePeek = 'css'; render(); });
    behavior.addEventListener('change', () => { activePeek = 'js'; render(); });
    like.addEventListener('click', () => { likes += 1; document.querySelector('[data-demo-count]').textContent = String(likes); });
    render();
  }
  update();
})();
