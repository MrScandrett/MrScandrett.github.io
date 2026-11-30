/* Original scenic drops drawn in a common 1024 × 576 design space. */
function look(label, paint, params = []) {
  return {
    label, group: 'Newsies Jr. · New York, 1899', still: true, params,
    draw(ctx, w, h, t, p) {
      ctx.save();
      ctx.scale(w / 1024, h / 576);
      paint(ctx, p);
      ctx.restore();
    },
  };
}

function sky(c, top, bottom) {
  const wash = c.createLinearGradient(0, 0, 0, 500);
  wash.addColorStop(0, top);
  wash.addColorStop(1, bottom);
  c.fillStyle = wash;
  c.fillRect(0, 0, 1024, 576);
}

function rooftops(c) {
  sky(c, '#536383', '#f6bb80');
  for (let i = 0; i < 24; i++) {
    const y = 255 + Math.sin(i * 4) * 48;
    c.fillStyle = '#786e76';
    c.fillRect(i * 45, y, 48, 400);
    c.fillRect(i * 45 + 12, y - 15, 8, 18);
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 156 - 15, y = 320 + Math.cos(i * 3) * 45;
    c.fillStyle = i % 2 ? '#68453e' : '#533e40';
    c.fillRect(x, y, 150, 320);
    c.fillStyle = '#352e35';
    c.fillRect(x - 3, y, 156, 9);
    c.fillRect(x + 26, y - 29, 15, 29);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 4; col++) {
        c.fillStyle = (row + col + i) % 5 ? '#352f38' : '#ecbd7e';
        c.fillRect(x + 12 + col * 35, y + 21 + row * 54, 17, 33);
      }
    }
  }
  c.fillStyle = '#44373a';
  c.fillRect(153, 229, 74, 84);
  c.fillRect(159, 312, 7, 27);
  c.fillRect(213, 312, 7, 27);
  c.beginPath(); c.moveTo(145, 230); c.lineTo(190, 206); c.lineTo(235, 230); c.fill();
}

function bridge(c) {
  sky(c, '#17283e', '#db9d85');
  c.fillStyle = '#304758';
  c.fillRect(0, 424, 1024, 152);
  for (let i = 0; i < 84; i++) {
    c.fillStyle = i % 3 ? '#50616a' : '#99817a';
    c.fillRect(i * 137 % 1024, 435 + i * 23 % 140, 11 + i % 42, 2);
  }
  c.fillStyle = c.strokeStyle = '#27313d';
  for (const x of [206, 736]) {
    c.fillRect(x, 171, 82, 17);
    for (const dx of [0, 34, 70]) {
      c.fillRect(x + dx, 156, 12, 269);
    }
  }
  for (const [start, end, left, right, sag] of [[-240, 247, 180, 180, 145], [247, 777, 180, 180, 148], [777, 1264, 180, 180, 145]]) {
    const cableY = t => left * (1 - t) + right * t + 4 * sag * t * (1 - t);
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(start, left);
    c.quadraticCurveTo((start + end) / 2, (left + right) / 2 + 2 * sag, end, right); c.stroke();
    c.lineWidth = 2;
    for (let x = start + 14; x < end; x += 14) {
      c.beginPath(); c.moveTo(x, cableY((x - start) / (end - start))); c.lineTo(x, 350); c.stroke();
    }
  }
  c.fillRect(0, 349, 1024, 13);
}

function frontPage(c, p) {
  c.fillStyle = '#decda8'; c.fillRect(0, 0, 1024, 576);
  c.fillStyle = '#342e28'; c.textAlign = 'center';
  c.font = 'bold 64px Georgia, serif'; c.fillText('The Evening Bulletin', 512, 80);
  c.font = '20px Georgia, serif'; c.fillText('NEW YORK CITY     •     JULY 1899', 512, 117);
  c.fillRect(32, 128, 960, 4);
  c.font = 'bold 78px Georgia, serif'; c.fillText(p.headline, 512, 220, 952);
  c.fillRect(32, 239, 960, 2);
  for (let col = 0; col < 5; col++) {
    const x = 34 + col * 194;
    for (let row = 0; row < 35; row++) {
      c.fillRect(x, 262 + row * 9, 174 - (row % 7 === 6 ? 55 : (col + row) % 11), 3);
    }
  }
}

export const newsiesLooks = {
  newsiesRoof: look('Tenement rooftops at dawn', rooftops),
  newsiesBridge: look('Brooklyn Bridge at dusk', bridge),
  newsiesPaper: look('Strike edition front page', frontPage, [
    { key: 'headline', label: 'Headline', type: 'text', def: 'NEWSBOYS ON STRIKE' },
  ]),
};
