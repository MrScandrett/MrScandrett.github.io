// Mount the same editor markup and controller as standalone Workbench.
const tools = document.querySelector('#ms-tools');
try {
  const response = await fetch('workbench.html');
  if (!response.ok) throw Error('Editor unavailable');
  const source = new DOMParser().parseFromString(await response.text(), 'text/html');
  const editor = source.querySelector('main.wb');
  editor.querySelector('#wb-title').textContent = 'Model Studio';
  editor.querySelector('#wb-tab-objects').textContent = 'Scene';
  editor.querySelector('button[data-mobile-panel="objects"]').textContent = 'Scene';
  editor.querySelector('#wb-help-title').textContent = 'Getting around Model Studio';
  editor.querySelector('.wb-statusbar > span').textContent = 'Model Studio';
  editor.querySelector('.wb-objects-heading h2').textContent = 'Scene hierarchy';
  const browse = document.createElement('button');
  browse.textContent = 'All studios';
  browse.onclick = () => tools.showModal();
  editor.querySelector('.wb-identity a').replaceWith(browse);
  const history = document.createElement('button');
  history.id = 'ms-history';
  history.textContent = 'History';
  editor.querySelector('#wb-focus').replaceWith(history);
  editor.append(tools, document.querySelector('#ms-steps'));
  document.querySelector('#ms-loading').replaceWith(editor);
  // The shared fullscreen script resolves URLs from document.currentScript.
  const controls = document.createElement('script');
  controls.src = 'assets/js/creation-app.js';
  document.head.append(controls);
  await import('./workbench/workbench.mjs');
} catch (error) {
  console.error(error);
  document.querySelector('#ms-loading')?.remove();
  document.body.append(tools);
  tools.open = true;
  tools.querySelector('form').textContent = 'Scene editor unavailable. Open Workbench below to keep designing.';
}
