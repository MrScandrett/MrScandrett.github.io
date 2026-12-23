// Clip starts are beats. Source offsets, lengths and fades are seconds.
export function crossfade(clips, left, secondsPerBeat, buffers) {
  const right = clips.filter(c => c.type === 'audio' && c.start > left.start && !c.muted)
    .sort((a,b) => a.start - b.start)[0];
  if (!right || left.muted) return {error:'Select the first of two unmuted audio clips on one track.'};
  const source = buffers.get(left.bufferId)?.buffer;
  if (!source || !buffers.has(right.bufferId)) return {error:'Restore both audio files before crossfading.'};
  const overlap = left.duration - (right.start - left.start) * secondsPerBeat;
  if (overlap < -1e-6) return {error:'Close the gap first. Drag the second clip to touch or overlap the first.'};
  const limit = Math.min(left.duration, right.duration) / 2;
  if (overlap > limit + 1e-6) return {error:'Reduce the overlap to half the shorter clip or less.'};

  // At a butt edit, reveal trimmed source audio without moving either performance.
  const tail = Math.max(0, source.duration - left.offset - left.duration);
  const room = Math.min(right.offset, right.start * secondsPerBeat);
  const extra = overlap > 1e-6 ? 0 : Math.min(.05, limit, tail + room);
  const length = Math.min(limit, overlap + extra);
  if (length < .012) return {error:'Overlap the clips by at least 12 ms or leave more trimmed audio at the cut.'};
  const before = Math.min(room, Math.max(extra / 2, extra - tail));
  const after = extra - before;
  const start = right.start - before / secondsPerBeat;
  const end = left.start + (left.duration + after) / secondsPerBeat;
  if (clips.some(c => c !== left && c !== right && !c.muted &&
    c.start < end - 1e-6 && c.start + c.duration / secondsPerBeat > start + 1e-6))
    return {error:'Move or mute the third clip at this edit first.'};
  left.duration += after;
  right.start = Math.max(0, start);
  right.offset -= before;
  right.duration += before;
  left.fadeOut = right.fadeIn = length;
  return {length};
}

export function envelope(clip, fraction) {
  const t = fraction * clip.duration;
  return (clip.gain ?? 1) * Math.min(1,
    clip.fadeIn > 0 ? t / Math.min(clip.duration / 2, clip.fadeIn) : 1,
    clip.fadeOut > 0 ? (clip.duration - t) / Math.min(clip.duration / 2, clip.fadeOut) : 1);
}
