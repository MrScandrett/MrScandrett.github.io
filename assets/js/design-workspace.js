// A common navigation and teaching strip. Editors retain their own document and undo state.
(() => {
  const script = document.currentScript;
  const offline = !script.src;
  const id = offline ? 'photo-editing-workshop' : location.pathname.split('/').pop().replace(/\.html$/, '');
  const guides = {
    'drawing-foundations': ['Draw', 'Choose a sphere and move the light.', 'Find the brightest and darkest areas. Open Sketch and draw those two values first.'],
    'photo-editing-workshop': ['Layer Lab', 'Choose Draw in the workspace list. Use Layer → New Layer before painting.', 'Pick a color and draw. Hide your new layer to compare it with the original.'],
    'vector-drawing-studio': ['Vector', 'Start with a sample and select a shape.', 'Move one point on its outline. Zoom in to see how the curve stays sharp.'],
    'composition-layout-studio': ['Layout', 'Choose a sample poster and change the headline.', 'Run the five-second test. Ask a partner what they read first.'],
    'comics-and-manga': ['Comics', 'Choose a page layout and select a panel.', 'Add art and a speech bubble. Check that the bubbles read in story order.'],
    'perspective-city': ['Perspective', 'Use Box to draw a building on the plan.', 'Draw a second building farther away. Compare their heights in the sketch.'],
    'pivot-stick-animator': ['Animate', 'Move one joint and add a frame.', 'Move it a little farther in the next frame. Play both poses to see the motion.'],
    'pixel-art-sprites': ['Pixel art', 'Choose a color and draw a small silhouette on the grid.', 'Check the preview. Add a contrasting color to make the character easier to recognize.'],
    'sprite-animation': ['Sprites', 'Choose the run cycle and edit one frame.', 'Change the frame rate. Watch what changes even when the drawings stay the same.']
  };
  const guide = guides[id];
  const root = document.querySelector(offline ? '#pe-studio' : '[data-creation-app], [data-perspective-city], #piv-studio-root, [data-px-lab="anim"]');
  if (!guide || !root) return;
  const existing = root.querySelector(':scope > .creation-app-toolbar');
  const bar = existing || document.createElement('div');
  if (!existing) root.before(bar);
  bar.classList.add('ds-strip');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', guide[0] + ' workspace');
  const tools = document.createElement('div');
  tools.className = 'ds-actions';
  tools.innerHTML = `
    ${offline ? '<strong>Layer Lab</strong>' : '<a target="_blank" rel="noopener" aria-label="Open 2D Design Studio in a new tab">2D Studio ↗</a>'}
    <button type="button" data-find>Find tool</button>
    <button type="button" data-guide>Guide</button>
    <button type="button" data-panels hidden>Panels</button>`;
  if (!offline) tools.querySelector('a').href = new URL('../../design-studio.html', script.src);
  bar.prepend(tools);
  const dialog = document.createElement('dialog');
  dialog.className = 'ds-helper';
  dialog.setAttribute('aria-labelledby', 'ds-title');
  dialog.innerHTML = `
    <form method="dialog"><button type="submit">Close</button></form>
    <h2 id="ds-title">${guide[0]}</h2>
    <section data-steps>
      <ol><li>${guide[1]}</li><li>${guide[2]}</li></ol>
      <button type="button" data-size aria-pressed="false">Larger toolbar buttons</button>
      <button type="button" data-reset>Reset workspace view</button>
      <p>Reset changes the toolbar size and opens available panels. Your artwork stays as it is.</p>
    </section>
    <section data-search>
      <label>Find a visible control<input type="search" placeholder="Type a tool name" autocomplete="off"></label>
      <p role="status"></p><div class="ds-matches"></div>
    </section>`;
  bar.append(dialog);
  const get = selector => tools.querySelector(selector) || dialog.querySelector(selector);
  const panel = get('[data-panels]');
  const comics = id === 'comics-and-manga';
  function syncPanels() {
    const dock = root.querySelector('.lls-panels-btn') || root.querySelector('button[data-dock]');
    panel.hidden = !dock && !comics;
    const open = comics ? !root.classList.contains('ds-canvas-only') : dock?.getAttribute('aria-expanded') === 'true';
    panel.setAttribute('aria-expanded', String(open));
    panel.title = open ? 'Hide tool panels' : 'Show tool panels';
    return dock;
  }
  panel.onclick = () => {
    if (comics) {
      root.classList.toggle('ds-canvas-only');
      window.dispatchEvent(new Event('resize'));
    } else syncPanels()?.click();
    syncPanels();
  };
  const observer = new MutationObserver(syncPanels);
  function watchPanels() {
    const dock = syncPanels();
    if (dock) observer.observe(dock, { attributes:true, attributeFilter:['aria-expanded'] });
  }
  watchPanels();
  window.addEventListener('load', watchPanels, { once:true });

  const sizeKey = 'classroomos:design:large-controls';
  function resize(large) {
    bar.classList.toggle('ds-large', large);
    get('[data-size]').setAttribute('aria-pressed', String(large));
    try { localStorage.setItem(sizeKey, String(large)); } catch {}
  }
  try { resize(localStorage.getItem(sizeKey) === 'true'); } catch {}
  get('[data-size]').onclick = () => resize(!bar.classList.contains('ds-large'));
  get('[data-reset]').onclick = () => {
    resize(false);
    if (panel.getAttribute('aria-expanded') === 'false' && !panel.hidden) panel.click();
    dialog.close();
  };

  const input = get('input[type=search]');
  const results = get('.ds-matches');
  let controls = [];
  function render() {
    const query = input.value.toLowerCase().trim();
    const matches = controls.filter(({label}) => label.toLowerCase().includes(query));
    get('[role=status]').textContent = matches.length ? 'Choose a result to highlight it without running it.' : 'No match. Open a panel or menu and try again.';
    results.replaceChildren();
    for (const {target, label} of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => {
        dialog.close();
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'center', inline:'nearest'});
        target.classList.add('ds-found');
        setTimeout(() => target.classList.remove('ds-found'), 3000);
      };
      results.append(button);
    }
  }
  function open(search) {
    get('#ds-title').textContent = guide[0] + (search ? ' · Find tool' : ' · Try this');
    get('[data-steps]').hidden = search;
    get('[data-search]').hidden = !search;
    if (search) {
      input.value = '';
      controls = [...root.querySelectorAll('button, summary, select, input:not([type=hidden])')]
        .filter(el => !el.closest('dialog,.ds-actions,[aria-hidden=true]') && !el.disabled &&
          el.getClientRects().length && getComputedStyle(el).visibility === 'visible')
        .map(target => ({target, label: (target.getAttribute('aria-label') || target.title ||
          target.labels?.[0]?.textContent || (target.matches('button,summary') ? target.textContent : '')).trim()}))
        .filter(item => item.label);
      render();
    }
    dialog.showModal();
    if (search) input.focus();
  }
  input.oninput = render;
  input.onkeydown = event => {
    if (event.key === 'Enter') { event.preventDefault(); results.firstElementChild?.click(); }
  };
  dialog.addEventListener('keydown', event => event.stopPropagation());
  get('[data-find]').onclick = () => open(true);
  get('[data-guide]').onclick = () => open(false);
})();
