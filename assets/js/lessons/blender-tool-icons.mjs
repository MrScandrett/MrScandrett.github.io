// Keep uncommon camera directions labeled. Give space back to the model for
// controls with a recognizable silhouette or a dedicated sculpt gesture.
const paths = {
  '[data-zoom="in"]': 'M21 21l-6-6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M7 10h6 M10 7v6',
  '[data-zoom="out"]': 'M21 21l-6-6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M7 10h6',
  '[data-fit]': 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M8 8h8v8H8z',
  '[data-sculpt-tool="raise"]': 'M2 19q5 0 7-4t6 0q2 4 7 4 M12 11V3 M8 7l4-4 4 4',
  '[data-sculpt-tool="lower"]': 'M2 15q5 0 7 4t6 0q2-4 7-4 M12 3v9 M8 8l4 4 4-4',
  '[data-sculpt-tool="crease"]': 'M2 14h6l4 7 4-7h6 M12 3v7 M9 7l3 3 3-3',
  '[data-sculpt-tool="smooth"]': 'M2 9q5-6 10 0t10 0 M2 16q5-6 10 0t10 0',
  '[data-sculpt-tool="level"]': 'M2 17h20 M5 12l4-5h6l4 5z',
  '[data-sculpt-symmetry]': 'M12 2v3m0 3v3m0 3v3m0 3v2 M8 6v13H2z M16 6v13h6z',
  '[data-sculpt-orbit]': 'M5 7c-7 7 7 14 14 8s-3-12-11-9 M5 3v5h5 M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
};

export function addBlenderToolIcons(host) {
  const view = host.querySelector('.d3w-view');
  const hint = document.createElement('span');
  hint.className = 'bl-tool-hint';
  hint.setAttribute('aria-hidden', 'true');
  view.append(hint);
  for (const [selector, path] of Object.entries(paths)) {
    const button = host.querySelector('.d3w-stage ' + selector);
    if (!button) continue;
    const label = button.textContent;
    button.classList.add('bl-icon-tool');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
    const caption = document.createElement('span');
    caption.textContent = label;
    button.append(caption);
    for (const event of ['focus', 'pointerenter']) button.addEventListener(event, () => { hint.textContent = label; });
    for (const event of ['blur', 'pointerleave']) button.addEventListener(event, () => { hint.textContent = ''; });
  }
}
