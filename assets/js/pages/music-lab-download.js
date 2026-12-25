/* Music Lab · "Download for Mac". The button is a plain link to the file; with JavaScript it first shows what the app is
   and how to open it the first time, because macOS blocks apps from outside the App Store until you allow them. */
(() => {
  const open = document.getElementById('labMac'), dialog = document.getElementById('labMacDialog');
  if (!open || !dialog?.showModal) return;
  // An iPad calls itself a Mac, but a Mac has no touch screen.
  const mac = /Mac/.test(navigator.platform) && navigator.maxTouchPoints < 2;
  document.getElementById('labMacWarn').hidden = mac;

  open.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    dialog.showModal();
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });      // outside the box
  // Space plays and letters play notes in the studio behind.
  dialog.addEventListener('keydown', event => event.stopPropagation());
})();
