// Keep the transport independent of the selected panel and project menus.
export function installWorkspaceBar({ root, views, commandStrip, quickStart }) {
  const doc = root.ownerDocument;
  const buttons = [...views.querySelectorAll('button[data-view]')];
  buttons.forEach((button, index) => {
    const key = String(index + 1);
    button.title = button.textContent + ' (Shift+' + key + ')';
    button.setAttribute('aria-keyshortcuts', 'Shift+' + key);
  });
  views.addEventListener('keydown', event => {
    const index = buttons.indexOf(event.target);
    if (index < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    const next = { ArrowLeft:index - 1, ArrowRight:index + 1, Home:0, End:buttons.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const button = buttons[(next + buttons.length) % buttons.length];
    button.focus();
    button.click();
  });

  const save = doc.createElement('button');
  save.type = 'button';
  save.className = 'daw-btn daw-save-copy';
  save.textContent = 'Save copy';
  save.title = 'Download the editable song and recordings (.mlab.zip)';
  save.dataset.act = 'save-copy';
  commandStrip.querySelector('.daw-file-tools').after(save);

  if (quickStart) {
    quickStart.id = 'daw-sounds';
    const toggle = doc.createElement('button');
    toggle.type = 'button';
    toggle.className = 'daw-btn daw-sound-toggle';
    toggle.textContent = 'Sounds & MIDI';
    toggle.dataset.dock = 'music-sounds';
    toggle.setAttribute('aria-controls', quickStart.id);
    toggle.title = 'Show or hide instrument and MIDI keyboard controls';
    views.after(toggle, quickStart);
  }
}
