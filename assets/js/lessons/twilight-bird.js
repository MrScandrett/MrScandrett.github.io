// Coordinates are relative to the center of the 14 px collision circle.
// Keep the silhouette paths cached. Only the joints move during flight.
(() => {
  const ink = '#19203d';
  const body = new Path2D('M-13 -1 Q-9 -9 -3 -9 C1 -16 14 -13 13 -3 C14 6 8 11 0 11 Q-10 11 -13 -1Z');
  const bib = new Path2D('M-9 5 Q-2 7 2 1 Q6 -3 12 0 Q12 10 2 10 Q-6 10 -9 5');
  const wing = new Path2D('M2 2 Q1 -5 -6 -5 Q-11 -5 -17 -8 Q-17 -4 -13 -1 Q-15 0 -15 -1 Q-14 2 -10 3 Q-11 4 -12 4 Q-5 9 2 2Z');
  const coverts = new Path2D('M1 1 Q-1 -4 -7 -4 L-13 -5 Q-10 0 -6 0 L-9 1 Q-6 4 1 1');
  const tail = new Path2D('M0 -3 L-11 -6 Q-10 -1 -6 0 L-10 1 Q-7 5 1 3Z');
  const beak = new Path2D('M11 -5 Q15 -6 19 -2 L11 0Z');
  const crest = new Path2D('M-5 -7 Q-8 -9 -9 -13 L-3 -11 L-5 -15 Q0 -14 3 -10');

  window.drawTwilightBird = function (ctx, tick, age, velocity, resting, stunned, still) {
    function paint(path, color, outline = true) {
      ctx.fillStyle = color;
      ctx.fill(path);
      if (outline) ctx.stroke(path);
    }
    function oval(x, y, rx, ry, color) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    // Quick lift, strong downstroke, then ease into a glide.
    const pulse = Math.min(age / 16, 1);
    const beat = still ? 0 : stunned ? -.55 : resting ? .76 * Math.sin(tick * .34) :
      1.08 * Math.sin(pulse * Math.PI * 2) * (1 - pulse * .24) + .09 * Math.sin(tick * .26);
    const pitch = still ? 0 : resting ? .06 * Math.sin(tick / 12) :
      Math.max(-.38, Math.min(.85, velocity * .068));
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.rotate(pitch);
    ctx.save();
    ctx.translate(-9, 2);
    ctx.rotate(-pitch * .55 - beat * .24);
    paint(tail, '#2680ab');
    ctx.restore();

    function drawWing(far) {
      ctx.save();
      ctx.translate(far ? 0 : -2, far ? -4 : 1);
      ctx.rotate(beat + (far ? .32 : -.08));
      ctx.scale(far ? .79 : 1, .78 + Math.abs(beat) * .22);
      paint(wing, far ? '#22507f' : '#2364a0');
      if (!far) paint(coverts, '#51daf0', false);
      ctx.restore();
    }
    drawWing(true);
    paint(crest, '#49c8d9');
    paint(body, '#38bacc');
    paint(bib, '#ffba54', false);
    oval(4, 6, 5, 2.4, '#ffe5a1');
    paint(beak, '#ffac35');
    oval(6, -5, 4.5, 5, '#fff9e5');
    if (stunned || (!still && tick % 213 >= 207)) {
      oval(6, -4, 3.8, .85, ink);
    } else {
      oval(7.3, -5, 2.9, 3.6, ink);
      oval(8, -6.6, 1, 1, 'white');
    }
    drawWing(false);
    ctx.restore();
  };
})();
