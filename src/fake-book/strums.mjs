var strumCache = { score: null, offsets: null };
function scoreStrums(score) {
  if (strumCache.score === score) return strumCache.offsets;
  var groups = {}, offsets = {};
  score.notes.forEach(function (n, i) {
    if (!n.stroke && !n.roll) return;
    var k = n.part + '@' + n.start.toFixed(4);
    (groups[k] = groups[k] || []).push(i);
  });
  Object.keys(groups).forEach(function (k) {
    var ids = groups[k];
    if (ids.length < 2) return;
    var first = score.notes[ids[0]], upward = first.roll ? first.roll !== 'down' : first.stroke !== 'up';
    var per = first.roll ? Math.min(0.06, 0.3 / ids.length) : 0.011;
    ids.sort(function (a, b) { return (score.notes[a].midi - score.notes[b].midi) * (upward ? 1 : -1); });
    ids.forEach(function (id, pos) { if (pos) offsets[id] = +(pos * per).toFixed(4); });
  });
  strumCache = { score: score, offsets: offsets };
  return offsets;
}

export { scoreStrums };
