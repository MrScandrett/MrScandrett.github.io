// Only take over a background pan. Never turn a second finger into a drafting action.
export function bindSheetPinch(sheet, canPinch, change, endPan) {
  const touches = new Map();
  let previous;
  function measure() {
    const [a,b] = touches.values();
    return { x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2,
      distance:Math.max(1, Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)) };
  }
  function handle(event) {
    if (event.pointerType !== 'touch') return;
    if (event.type === 'lostpointercapture' && event.target !== sheet) return;
    const id = event.pointerId;
    if (event.type === 'pointerdown') {
      if (event.isPrimary) {
        touches.clear();
        previous = null;
        touches.set(id,event);
        return;
      }
      sheet.setPointerCapture(id);
      if (touches.size === 1 && !previous && canPinch()) {
        touches.set(id,event);
        previous = measure();
        endPan();
      }
    } else if (event.type === 'pointermove') {
      if (touches.has(id)) {
        touches.set(id,event);
        if (!previous) return;
        if (touches.size === 2) {
          const next = measure();
          change(previous,next,next.distance / previous.distance);
          previous = next;
        }
      }
    } else {
      const tracked = touches.delete(id);
      const pinching = !!previous;
      if (!touches.size) previous = null;
      if (event.type === 'lostpointercapture' || (tracked && !pinching)) return;
    }
    event.stopImmediatePropagation();
  }
  for (const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
    sheet.addEventListener(type,handle,true);
}
