export function bindPageTurns(paper, pager, pagePrev, pageNext) {
  // Leave wide sheets to native horizontal scrolling and two fingers to the browser.
  let turnStart;
  paper.addEventListener('touchstart', event => {
    turnStart = !pager.hidden && event.touches.length === 1 &&
      paper.scrollWidth <= paper.clientWidth + 2 && (paper.ownerDocument.defaultView.visualViewport?.scale ?? 1) === 1 &&
      !event.target.closest('button, input, a, [role="button"]') ? event.touches[0] : null;
  }, { passive:true });
  paper.addEventListener('touchcancel', () => { turnStart = null; });
  paper.addEventListener('touchend', event => {
    const start = turnStart;
    turnStart = null;
    if (!start || pager.hidden || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) < 55 || Math.abs(dx) < 2 * Math.abs(end.clientY - start.clientY)) return;
    const button = dx < 0 ? pageNext : pagePrev;
    if (!button.disabled) {
      event.preventDefault();
      button.click();
    }
  }, { passive:false });
}
