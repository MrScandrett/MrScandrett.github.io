/* Fake Book · "Get the Mac app". The link is the file itself; with JavaScript it first shows what the app is and how to open it the
   first time, because macOS blocks apps from outside the App Store until you allow them. */
(() => {
  const open = document.getElementById('fbMac'), dialog = document.getElementById('fbMacDialog');
  if (!open || !dialog?.showModal) return;
  // An iPad calls itself a Mac, but a Mac has no touch screen.
  document.getElementById('fbMacWarn').hidden = /Mac/.test(navigator.platform) && navigator.maxTouchPoints < 2;
  open.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    dialog.showModal();
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });      // outside the box
  dialog.addEventListener('keydown', event => event.stopPropagation());                             // Space plays the tune behind
})();
