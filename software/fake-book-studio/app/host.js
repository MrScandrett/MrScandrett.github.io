/**
 * The link between the Fake Book and a desktop window. Runs before the page's own scripts. Only `post()` knows which system it is in.
 *
 * Page → window, as messages:
 *   { type: 'ready' }                    the tunes are loaded
 *   { type: 'tune', title }              the tune on the stand, for the title bar
 *   { type: 'print' }                    print the page as it stands; the window then calls printed()
 *   { type: 'midi' }                     start listening for MIDI keyboards
 * Window → page, as functions on window.FakeBookApp (below). Saving a file is an ordinary web download, which the window turns into a
 * Save window, and choosing one is an ordinary file button.
 */
(() => {
  'use strict';
  const mac = window.webkit?.messageHandlers?.fakebook;
  const windows = window.chrome?.webview;
  const post = (message) => (mac || windows)?.postMessage(message);
  const $ = (selector) => document.querySelector(selector);
  const press = (selector) => $(selector)?.click();
  const typing = () => document.activeElement?.matches?.('textarea, [contenteditable=true], input:not([type=checkbox], [type=radio], [type=range], [type=button])') ?? false;

  /* The website's address for this page. A link shared from the app has to open for someone who doesn't have it. */
  window.FakeBookHost = { page: 'https://mrscandrett.fun/lessons/music/theory/fake-book.html' };

  /* The website's moving backgrounds stay on the website; this tells lesson-layout.js not to fetch them. */
  window.ClassroomOSCanvasBg = {};

  /* Printing. The page builds its paper version on `beforeprint` and clears it on `afterprint`, as in a browser. */
  window.print = () => {
    window.dispatchEvent(new Event('beforeprint'));
    post({ type: 'print' });
  };

  /* MIDI keyboards. The system web view has no Web MIDI, so the window listens and this answers the way a browser would. */
  const inputs = new Map();
  let access = null;
  if (!navigator.requestMIDIAccess) {
    Object.defineProperty(navigator, 'requestMIDIAccess', { configurable: true, value: async () => {
      if (!access) {
        access = { inputs, outputs: new Map(), sysexEnabled: false, onstatechange: null };
        const first = new Promise((resolve) => { access.first = resolve; });
        post({ type: 'midi' });
        await first;
      }
      return access;
    } });
  }

  function openImport() { if (!$('[data-fb-import-card]').open) press('[data-fb-goto-import]'); }
  /** Where an opened file ends up: songs go on the stand, PDFs to their own section, and problems to the import card, which may be folded away. */
  function open(file) {
    const pdf = /\.pdf$/i.test(file.name), note = $('[data-fb-import-feedback]');
    const look = () => {
      if (note.hidden || !note.textContent) return;
      if (note.classList.contains('is-error')) openImport();
      else if (pdf) $('[data-pdf-desk]').scrollIntoView({ block: 'start' });
      else return;
      watch.disconnect();
    };
    const watch = new MutationObserver(look);
    watch.observe(note, { attributes: true, childList: true });
    setTimeout(() => watch.disconnect(), 20000);
    window.FakeBook.importFile(file);
  }

  const COMMANDS = {
    undo: () => (typing() ? document.execCommand('undo') : press('[data-fb-undo]')),
    redo: () => (typing() ? document.execCommand('redo') : press('[data-fb-redo]')),
    play: () => press('[data-fb-play]'),
    find() { $('.fb-library-wrap').open = true; const box = $('[data-fb-library-search]'); box.focus(); box.select(); },
    surprise() { $('.fb-library-wrap').open = true; press('[data-fb-surprise]'); },
    write() { $('.fb-library-wrap').open = true; if ($('[data-fb-compose-open]').getAttribute('aria-expanded') !== 'true') press('[data-fb-compose-open]'); },
    midiFile: () => press('[data-fb-export-midi]'),
    print: () => press('[data-fb-print]'),
    stand: () => press('[data-fb-stand]'),
    settings: () => press('[data-fb-tools]'),
    guide: () => press('[data-fb-guide]'),
  };
  for (const tab of ['start', 'part', 'sheet', 'practice', 'arrange', 'band', 'explore']) {
    COMMANDS[`tab-${tab}`] = () => {
      if ($('[data-fb-dock]').hidden) press('[data-fb-tools]');
      press(`[data-fb-dock-tab="${tab}"]`);
    };
  }

  window.FakeBookApp = {
    command(id) { if (!$('dialog[open]') || typing()) COMMANDS[id]?.(); },
    /** A music file opened from the menu, the Finder or the Dock. */
    openFile(name, base64) {
      open(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], name));
    },
    /** A link made by Share, here or on the website. False when it isn't one. */
    openLink(text) {
      const hash = /fake-book(?:\.html)?(#(?:tune|share)=[\w-]+)/.exec(text)?.[1];
      if (!hash) return false;
      if (location.hash === hash) window.dispatchEvent(new Event('hashchange')); else location.hash = hash;
      return true;
    },
    printed() { window.dispatchEvent(new Event('afterprint')); },
    /** Songs still being written to disk. */
    async settle() { if (window.FakeBook) await window.FakeBook.savedImports(); return true; },
    midiInputs(list) {
      for (const id of [...inputs.keys()]) if (!list.some((port) => port.id === id)) { inputs.get(id).state = 'disconnected'; inputs.delete(id); }
      for (const { id, name } of list) if (!inputs.has(id)) inputs.set(id, { id, name, type: 'input', state: 'connected', connection: 'open', onmidimessage: null });
      access?.first();
      access?.onstatechange?.({});
    },
    midiMessage(id, bytes) { inputs.get(id)?.onmidimessage?.({ data: Uint8Array.from(bytes), timeStamp: performance.now() }); },
  };

  // A file dropped anywhere on the window opens; without this the web view would leave the page to show it.
  window.addEventListener('dragover', (event) => event.preventDefault());
  window.addEventListener('drop', (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && window.FakeBook) open(file);
  });

  document.addEventListener('DOMContentLoaded', () => {
    const root = $('#fakebook'), title = $('[data-fb-library-current]');
    const tune = () => post({ type: 'tune', title: title.textContent });
    const ready = () => {
      if (!root.classList.contains('is-ready')) return;
      watch.disconnect();
      new MutationObserver(tune).observe(title, { childList: true, characterData: true, subtree: true });
      tune();
      post({ type: 'ready' });
    };
    const watch = new MutationObserver(ready);
    watch.observe(root, { attributes: true, attributeFilter: ['class'] });
    ready();
  });
})();
