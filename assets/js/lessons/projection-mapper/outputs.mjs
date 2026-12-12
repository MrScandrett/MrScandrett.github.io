// Overlap is measured as a fraction of one projector's width.
export function outputSlice(width, height, rig, side) {
  const span = rig.dual ? Math.round(width / (2 - rig.overlap / 100)) : width;
  return {
    width: span, height,
    origin: side ? (width - span - rig.x) / width : 0,
    scale: span / width,
    y: side ? rig.y / height : 0,
    seam: rig.dual ? (2 * span - width) / span : 0,
    side, gamma: rig.gamma
  };
}

export function followPlan(cues, index, now) {
  const cue = cues[index], next = cues[index + 1];
  if (!next || !Number.isFinite(cue?.hold) || cue.hold < 0) return null;
  return {cue, next, due: now + cue.fade + cue.hold};
}
