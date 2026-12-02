/* Robot Build Studio · "Your robot" strip.
 * One side view of the whole build, drawn from every bench's numbers, that stays above
 * the benches. The active bench's part is outlined; pressing a part opens its bench.
 * The servo joint carries the Mission 07 tool, so a longer tool shows up as more load
 * at the servo, and the joint turns red when it breaks the SG90 torque budget.
 *
 * RobotBuildTwin.create({ canvas, status, onPick }) → { update(state, activeBench, showAll) }
 * state.servo.mounted is RobotBuildPhysics.evaluateMountedServo(...).
 */
(function (root) {
  'use strict';

  const W = 960;
  const H = 236;
  const GAUGE_W = 262;
  const C = {
    bg: '#0f181c',
    grid: '#1b2a31',
    floor: '#5d7480',
    ink: '#eef5f7',
    muted: '#9fb4bc',
    chassis: '#2a4652',
    chassisEdge: '#7fb7c9',
    wheel: '#0b1215',
    wheelEdge: '#6f8790',
    battery: '#39745a',
    board: '#147a9b',
    sensor: '#c9d6da',
    copper: '#d07a4f',
    yellow: '#f2bd3f',
    green: '#6bc699',
    amber: '#ffb347',
    red: '#ff6b5b',
    horn: '#7fb7f0',
    ball: '#fdfaf0'
  };
  const BENCHES = ['01 Chassis', '02 Print', '03 Pen mount', '04 Gears', '05 Servo', '06 Wiring', '07 Tool', '08 Record'];
  const STATUS_COLOR = { ok: C.green, near: C.amber, over: C.red, stall: C.red };

  function create({ canvas, status, onPick }) {
    if (!canvas) return { update() {}, reset() {} };
    let regions = [];
    let prevMoment = null;
    let lastMoment = null;
    let lastSnapshot = null;
    let lastStatusText = '';

    function prep() {
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      const tw = Math.round(W * dpr);
      const th = Math.round(H * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return ctx;
    }

    function pick(evt) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return -1;
      const x = ((evt.clientX - rect.left) / rect.width) * W;
      const y = ((evt.clientY - rect.top) / rect.height) * H;
      // Smallest region wins, so the servo beats the chassis it sits on.
      let best = -1;
      let bestArea = Infinity;
      for (const r of regions) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && r.w * r.h < bestArea) {
          best = r.bench;
          bestArea = r.w * r.h;
        }
      }
      return best;
    }
    canvas.addEventListener('click', (evt) => {
      const idx = pick(evt);
      if (idx >= 0 && typeof onPick === 'function') onPick(idx);
    });
    canvas.addEventListener('pointermove', (evt) => {
      const idx = pick(evt);
      canvas.style.cursor = idx >= 0 ? 'pointer' : '';
      canvas.title = idx >= 0 ? `Open bench ${BENCHES[idx]}` : '';
    });

    function update(state, activeBench = 0, showAll = false) {
      const mounted = state.servo && state.servo.mounted;
      if (!mounted) return;
      if (lastMoment !== null && Math.abs(mounted.momentNm - lastMoment) > 0.00005) prevMoment = lastMoment;
      lastMoment = mounted.momentNm;
      lastSnapshot = { state, activeBench, showAll };
      draw(state, activeBench, showAll);
      writeStatus(state, mounted);
    }

    function writeStatus(state, m) {
      if (!status) return;
      const tool = toolName(state.effector.type).toLowerCase();
      const delta = prevMoment === null ? 0 : m.momentNm - prevMoment;
      const change =
        Math.abs(delta) < 0.0005 ? '' : ` ${delta > 0 ? '▲ up' : '▼ down'} ${Math.abs(delta).toFixed(3)} N·m since your last change.`;
      const verdict =
        m.status === 'stall'
          ? 'Past stall torque: the servo cannot hold this tool.'
          : m.status === 'over'
            ? 'Over the safe budget: shorten the tool, move the load closer to the shaft, or pick a stronger servo.'
            : m.status === 'near'
              ? 'Close to the limit: little margin left for a heavier ball or a bump.'
              : 'Inside the budget.';
      const text =
        `Servo carries the ${state.effector.reach} mm ${tool}: ${m.momentNm.toFixed(3)} N·m, ` +
        `${m.budgetPct}% of its ${m.safeLimitNm.toFixed(3)} N·m budget.${change} ${verdict}`;
      if (text !== lastStatusText) {
        status.textContent = text;
        status.dataset.status = m.status;
        lastStatusText = text;
      }
      canvas.setAttribute(
        'aria-label',
        `Side view of your robot: ${state.chassis.l} mm chassis, ${state.gears.ratio.toFixed(1)} to 1 gears, ` +
          `${tool} reaching ${state.effector.reach} mm on a servo at ${state.servo.angle} degrees. ${text}`
      );
    }

    function draw(state, activeBench, showAll) {
      const ctx = prep();
      regions = [];
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
      drawGauge(ctx, state.servo.mounted, state);
      drawRobot(ctx, state, activeBench, showAll);
    }

    /* ── Left: servo torque budget ─────────────────────────── */
    function drawGauge(ctx, m, state) {
      const x = 14;
      const col = STATUS_COLOR[m.status];
      ctx.fillStyle = '#152229';
      ctx.fillRect(0, 0, GAUGE_W, H);
      ctx.fillStyle = C.muted;
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('LOAD AT THE SERVO · 05 + 07', x, 20);
      ctx.fillStyle = col;
      ctx.font = '700 25px "IBM Plex Mono", monospace';
      ctx.fillText(`${m.momentNm.toFixed(3)}`, x, 50);
      const numW = ctx.measureText(`${m.momentNm.toFixed(3)}`).width;
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillText(' N·m', x + numW, 50);
      ctx.fillStyle = C.ink;
      ctx.font = '600 11px "IBM Plex Sans", sans-serif';
      const label =
        m.status === 'stall' ? 'PAST STALL' : m.status === 'over' ? 'OVER BUDGET' : m.status === 'near' ? 'NEAR LIMIT' : 'WITHIN BUDGET';
      ctx.fillText(`${m.budgetPct}% of safe budget · ${label}`, x, 68);

      // Stacked bar
      const barX = x;
      const barY = 90;
      const barW = GAUGE_W - 28;
      const barH = 18;
      const max = 0.2;
      const toPx = (nm) => barX + Math.min(1, nm / max) * barW;
      ctx.fillStyle = '#0b1418';
      ctx.fillRect(barX, barY, barW, barH);
      const segColors = { horn: C.horn, tool: C.copper, ball: C.ball };
      let acc = 0;
      for (const p of m.parts) {
        if (p.momentNm <= 0) continue;
        const a = toPx(acc);
        acc += p.momentNm;
        const b = toPx(acc);
        ctx.fillStyle = segColors[p.id];
        ctx.fillRect(a, barY, Math.max(1, b - a), barH);
      }
      // Safe and stall lines
      [
        [m.safeLimitNm, C.yellow, 'safe'],
        [m.stallLimitNm, C.red, 'stall']
      ].forEach(([nm, color, word]) => {
        const lx = toPx(nm);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, barY - 5);
        ctx.lineTo(lx, barY + barH + 5);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(word, lx, barY + barH + 15);
        ctx.textAlign = 'left';
      });
      // Where it was before the last change
      if (prevMoment !== null && Math.abs(prevMoment - m.momentNm) > 0.0005) {
        const gx = toPx(prevMoment);
        ctx.strokeStyle = C.ink;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx, barY - 7);
        ctx.lineTo(gx, barY + barH + 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.ink;
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('before', gx, barY - 9);
        ctx.textAlign = 'left';
      }

      // Breakdown
      const tool = toolName(m.type);
      const rows = [
        ['horn', `Bench load ${Math.round(m.parts[0].grams)} g @ ${m.parts[0].atMm} mm`, m.parts[0].momentNm],
        ['tool', `${tool} ${m.toolG} g @ ${m.parts[1].atMm} mm`, m.parts[1].momentNm],
        ['ball', m.payloadG ? `Ball ${m.payloadG} g @ ${m.parts[2].atMm} mm` : 'Ball rolls on the floor', m.parts[2].momentNm]
      ];
      let ry = barY + barH + 36;
      ctx.font = '500 11px "IBM Plex Sans", sans-serif';
      for (const [id, text, nm] of rows) {
        ctx.fillStyle = segColors[id];
        ctx.fillRect(x, ry - 8, 9, 9);
        ctx.fillStyle = C.ink;
        ctx.fillText(text, x + 15, ry);
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        ctx.fillText(nm.toFixed(3), GAUGE_W - 14, ry);
        ctx.textAlign = 'left';
        ry += 18;
      }
      ctx.fillStyle = C.muted;
      ctx.font = '500 10px "IBM Plex Sans", sans-serif';
      ctx.fillText('Moment = weight × distance from the shaft,', x, ry + 6);
      ctx.fillText('arm held level (the worst case).', x, ry + 19);
      regions.push({ bench: 4, x: 0, y: 0, w: GAUGE_W, h: H });
    }

    /* ── Right: side view of the robot ─────────────────────── */
    function drawRobot(ctx, state, activeBench, showAll) {
      const ch = state.chassis;
      const m = state.servo.mounted;
      const L = ch.l;
      const R = 30; // 60 mm wheels (Mission 04 uses the same wheel)
      const deckBottom = ch.clear;
      const deckTop = ch.clear + 36;
      const towerX0 = L - 36;
      const towerX1 = L - 10;
      const towerTop = deckTop + 34;
      const shaft = { x: L - 18, y: towerTop + 8 };
      const elev = ((90 - state.servo.angle) * Math.PI) / 180;
      const dir = { x: Math.cos(elev), y: Math.sin(elev) };
      const hornTip = { x: shaft.x + dir.x * state.servo.arm, y: shaft.y + dir.y * state.servo.arm };
      const reach = state.effector.reach;
      const tip = { x: hornTip.x + dir.x * reach, y: hornTip.y + dir.y * reach };
      const toolMid = { x: hornTip.x + (dir.x * reach) / 2, y: hornTip.y + (dir.y * reach) / 2 };
      const carries = m.payloadG > 0;

      // Fit: fixed scale unless the build would leave the frame.
      const pts = [
        [0, 0],
        [L, deckTop + 46],
        [tip.x + 24, tip.y + 24],
        [tip.x - 24, tip.y - 24],
        [hornTip.x, hornTip.y]
      ];
      const minX = Math.min(...pts.map((p) => p[0])) - 6;
      const maxX = Math.max(...pts.map((p) => p[0])) + 6;
      const minY = Math.min(0, ...pts.map((p) => p[1])) - 4;
      const maxY = Math.max(...pts.map((p) => p[1])) + 10;
      const areaX = GAUGE_W + 34;
      const areaW = W - areaX - 22;
      const areaTop = 30;
      const areaBottom = H - 22;
      const s = Math.min(1.55, areaW / (maxX - minX), (areaBottom - areaTop) / (maxY - minY));
      const ox = areaX + Math.max(0, (areaW - (maxX - minX) * s) / 2) - minX * s;
      const floorPx = areaBottom + minY * s; // y = 0 in mm
      const X = (mm) => ox + mm * s;
      const Y = (mm) => floorPx - mm * s;

      // Grid + floor
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      for (let gx = Math.ceil(minX / 50) * 50; gx <= maxX; gx += 50) {
        ctx.beginPath();
        ctx.moveTo(X(gx), areaTop - 8);
        ctx.lineTo(X(gx), areaBottom);
        ctx.stroke();
      }
      ctx.strokeStyle = C.floor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(areaX - 10, Y(0));
      ctx.lineTo(W - 8, Y(0));
      ctx.stroke();
      ctx.fillStyle = C.muted;
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.fillText('50 mm grid', W - 74, areaTop - 14);

      const box = (bench, x0, y0, x1, y1) => {
        const r = { bench, x: X(Math.min(x0, x1)), y: Y(Math.max(y0, y1)), w: Math.abs(x1 - x0) * s, h: Math.abs(y1 - y0) * s };
        regions.push(r);
        return r;
      };
      const regs = {};

      // 01 chassis deck
      ctx.fillStyle = C.chassis;
      ctx.strokeStyle = ch.ok ? C.chassisEdge : C.amber;
      ctx.lineWidth = 2;
      ctx.fillRect(X(0), Y(deckTop), L * s, (deckTop - deckBottom) * s);
      ctx.strokeRect(X(0), Y(deckTop), L * s, (deckTop - deckBottom) * s);
      regs[0] = box(0, 0, deckBottom - 2, L, deckTop + 2);
      if (L > 150) {
        ctx.strokeStyle = C.yellow;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(X(150), Y(deckBottom - 6));
        ctx.lineTo(X(150), Y(deckTop + 12));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.yellow;
        ctx.fillText('150 mm rule', X(150) + 4, Y(deckTop + 6));
      }

      // Battery + centre of mass
      const bx = (L * ch.battPos) / 100;
      ctx.fillStyle = C.battery;
      ctx.fillRect(X(bx - 22), Y(deckBottom + 22), 44 * s, 16 * s);
      ctx.fillStyle = C.ink;
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      if (44 * s > 36) ctx.fillText('BATT', X(bx), Y(deckBottom + 11));
      // CoM crosshair: battery dominates, the front tool pulls it forward a little
      const comX = (bx * 160 + (L / 2) * 120 + shaft.x * 30 + toolMid.x * m.toolG) / (160 + 120 + 30 + m.toolG);
      const comY = deckBottom + 18;
      const wheelA = R + 4;
      const wheelB = L - R - 4;
      const comOk = comX > wheelA + 6 && comX < wheelB - 6;
      ctx.strokeStyle = comOk ? C.green : C.red;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(comX), Y(comY), 6, 0, Math.PI * 2);
      ctx.moveTo(X(comX) - 9, Y(comY));
      ctx.lineTo(X(comX) + 9, Y(comY));
      ctx.moveTo(X(comX), Y(comY) - 9);
      ctx.lineTo(X(comX), Y(comY) + 9);
      ctx.stroke();
      ctx.textAlign = 'left';

      // Controller board + sensor
      ctx.fillStyle = C.board;
      ctx.fillRect(X(L * 0.3), Y(deckTop + 5), L * 0.3 * s, 5 * s);
      ctx.fillStyle = C.sensor;
      ctx.beginPath();
      ctx.arc(X(L + 3), Y(deckBottom + 14), 3.5 * s, 0, Math.PI * 2);
      ctx.arc(X(L + 3), Y(deckBottom + 26), 3.5 * s, 0, Math.PI * 2);
      ctx.fill();

      // 04 gears on the rear wheel, then wheels
      [wheelA, wheelB].forEach((wx) => {
        ctx.fillStyle = C.wheel;
        ctx.strokeStyle = C.wheelEdge;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(X(wx), Y(R), R * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      const g = state.gears;
      const drivenR = Math.min(24, g.driven * 0.45);
      const driverR = Math.min(24, g.driver * 0.45);
      const ang = -0.9;
      const dx = wheelA + Math.cos(ang) * (drivenR + driverR);
      const dy = R - Math.sin(ang) * (drivenR + driverR);
      gearCircle(ctx, X(wheelA), Y(R), drivenR * s, g.climbs ? C.yellow : C.amber);
      gearCircle(ctx, X(dx), Y(dy), driverR * s, C.copper);
      ctx.fillStyle = C.ink;
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${g.ratio.toFixed(1)}:1`, X(wheelA), Y(R) + 4);
      ctx.textAlign = 'left';
      regs[3] = box(3, wheelA - R, 0, Math.max(wheelA + R, dx + driverR), R * 2);

      // 02 printed bracket + 03 pen joint at its base
      ctx.fillStyle = state.printing.walls >= 3 && state.printing.infill >= 20 ? '#4f6f7c' : '#6b5a3a';
      ctx.fillRect(X(towerX0), Y(towerTop), (towerX1 - towerX0) * s, (towerTop - deckTop) * s);
      ctx.strokeStyle = '#9db6bf';
      ctx.lineWidth = 1;
      for (let ly = deckTop + 3; ly < towerTop; ly += 3 / Math.max(0.5, state.printing.layer * 4)) {
        ctx.beginPath();
        ctx.moveTo(X(towerX0), Y(ly));
        ctx.lineTo(X(towerX1), Y(ly));
        ctx.globalAlpha = 0.25;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      regs[1] = box(1, towerX0, deckTop + 10, towerX1, towerTop);
      const penCol = state.pen.pass ? C.green : C.amber;
      ctx.fillStyle = penCol;
      ctx.strokeStyle = penCol;
      ctx.lineWidth = 2;
      if (state.pen.joint === 'gusset') {
        ctx.beginPath();
        ctx.moveTo(X(towerX0), Y(deckTop + 16));
        ctx.lineTo(X(towerX0 - 16), Y(deckTop));
        ctx.lineTo(X(towerX0), Y(deckTop));
        ctx.closePath();
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (state.pen.joint === 'lap') {
        ctx.fillRect(X(towerX0 - 8), Y(deckTop + 5), (towerX1 - towerX0 + 16) * s, 5 * s);
      } else {
        ctx.beginPath();
        ctx.moveTo(X(towerX0), Y(deckTop + 1));
        ctx.lineTo(X(towerX1), Y(deckTop + 1));
        ctx.stroke();
      }
      regs[2] = box(2, towerX0 - 18, deckTop - 3, towerX1 + 8, deckTop + 12);

      // 06 wiring: battery → controller → servo
      const wiringOk = state.integration.done >= 6 && state.integration.fault === 'nominal';
      ctx.strokeStyle = state.integration.fault !== 'nominal' ? C.red : wiringOk ? C.green : C.amber;
      ctx.lineWidth = 2;
      if (!wiringOk) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(X(bx), Y(deckBottom + 38));
      ctx.quadraticCurveTo(X(bx), Y(deckTop + 14), X(L * 0.45), Y(deckTop + 10));
      ctx.quadraticCurveTo(X(towerX0 - 6), Y(deckTop + 16), X(towerX0 + 2), Y(towerTop + 4));
      ctx.stroke();
      ctx.setLineDash([]);
      regs[5] = box(5, Math.min(bx, L * 0.3), deckTop + 4, towerX0, deckTop + 20);

      // 07 tool, drawn before the servo so the joint sits on top
      const toolCol = state.effector.passes >= 2 ? C.copper : '#c49377';
      ctx.strokeStyle = toolCol;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(4, 7 * s);
      ctx.beginPath();
      ctx.moveTo(X(hornTip.x), Y(hornTip.y));
      ctx.lineTo(X(tip.x), Y(tip.y));
      ctx.stroke();
      const nx = -dir.y;
      const ny = dir.x;
      const jaw = state.effector.jaw;
      ctx.lineWidth = Math.max(3, 4 * s);
      if (state.effector.type === 'grip') {
        [1, -1].forEach((sgn) => {
          const base = { x: tip.x - dir.x * 14 + nx * sgn * (jaw / 2), y: tip.y - dir.y * 14 + ny * sgn * (jaw / 2) };
          ctx.beginPath();
          ctx.moveTo(X(tip.x - dir.x * 14), Y(tip.y - dir.y * 14));
          ctx.lineTo(X(base.x), Y(base.y));
          ctx.lineTo(X(base.x + dir.x * 30), Y(base.y + dir.y * 30));
          ctx.stroke();
        });
      } else if (state.effector.type === 'scoop') {
        ctx.beginPath();
        ctx.arc(X(tip.x + dir.x * 6), Y(tip.y + dir.y * 6), (jaw / 2) * s, -elev + Math.PI * 0.15, -elev + Math.PI * 0.85);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(X(tip.x + nx * jaw * 0.5), Y(tip.y + ny * jaw * 0.5));
        ctx.lineTo(X(tip.x - nx * jaw * 0.5), Y(tip.y - ny * jaw * 0.5));
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      if (carries) {
        const bc = { x: tip.x + dir.x * 16, y: tip.y + dir.y * 16 };
        ctx.fillStyle = C.ball;
        ctx.beginPath();
        ctx.arc(X(bc.x), Y(bc.y), 20 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      regs[6] = box(6, Math.min(hornTip.x, tip.x) - 22, Math.min(hornTip.y, tip.y) - 22, Math.max(hornTip.x, tip.x) + 36, Math.max(hornTip.y, tip.y) + 22);

      // Weight arrows (length ∝ grams) at the tool's middle and its tip
      weightArrow(ctx, X(toolMid.x), Y(toolMid.y), m.toolG, C.copper, `${m.toolG} g`);
      if (carries) weightArrow(ctx, X(tip.x + dir.x * 16), Y(tip.y + dir.y * 16) + 20 * s, 14, C.ball, '');

      // 05 servo, horn and the joint highlight
      ctx.fillStyle = '#1f6fb2';
      ctx.fillRect(X(shaft.x - 14), Y(towerTop + 16), 26 * s, 16 * s);
      ctx.strokeStyle = C.horn;
      ctx.lineWidth = Math.max(3, 5 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(X(shaft.x), Y(shaft.y));
      ctx.lineTo(X(hornTip.x), Y(hornTip.y));
      ctx.stroke();
      ctx.lineCap = 'butt';
      const jointCol = STATUS_COLOR[m.status];
      const over = m.status === 'over' || m.status === 'stall';
      if (over || m.status === 'near') {
        ctx.fillStyle = over ? 'rgba(255,107,91,0.28)' : 'rgba(255,179,71,0.22)';
        ctx.beginPath();
        ctx.arc(X(shaft.x), Y(shaft.y), over ? 22 : 17, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = jointCol;
      ctx.lineWidth = over ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(X(shaft.x), Y(shaft.y), over ? 13 : 10, 0, Math.PI * 2);
      ctx.stroke();
      // Moment arc, sweeping the way gravity turns the arm
      ctx.lineWidth = 2;
      ctx.beginPath();
      const a0 = -elev;
      ctx.arc(X(shaft.x), Y(shaft.y), 19 + Math.min(14, m.budgetPct / 9), a0 - 0.2, a0 + 0.9);
      ctx.stroke();
      if (over) {
        tag(ctx, X(shaft.x), Y(shaft.y) - 30, m.status === 'stall' ? 'SERVO STALLS' : 'OVER TORQUE BUDGET', C.red, '#2a0f0c');
      }
      regs[4] = box(4, shaft.x - 16, shaft.y - 14, shaft.x + 16, shaft.y + 14);

      // 08 record: the whole robot
      regs[7] = { bench: 7, x: X(-4), y: Y(maxY), w: 0, h: 0 };

      // Bench tags + active outline
      const labelAt = {
        0: [0, deckTop + 18],
        1: [towerX0 - 20, towerTop + 18],
        2: [towerX0 - 42, deckTop - 6],
        3: [wheelA - R, 2 * R + 14],
        4: [shaft.x + 10, shaft.y + 30],
        5: [L * 0.32, deckTop + 32],
        6: [tip.x - 6, tip.y + 40]
      };
      Object.entries(labelAt).forEach(([idx, [lx, ly]]) => {
        const i = Number(idx);
        const active = showAll ? false : i === activeBench;
        smallTag(ctx, X(lx), Y(ly), BENCHES[i].slice(0, 2), active);
      });
      if (!showAll && regs[activeBench]) {
        const r = activeBench === 7 ? { x: X(minX) - 4, y: Y(maxY) - 2, w: (maxX - minX) * s + 8, h: (maxY - minY) * s } : regs[activeBench];
        ctx.strokeStyle = C.yellow;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.yellow;
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.fillText(`ON THE BENCH: ${BENCHES[activeBench].toUpperCase()}`, areaX, 16);
      } else {
        ctx.fillStyle = C.muted;
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.fillText('YOUR ROBOT · press a part to open its bench', areaX, 16);
      }
    }

    root.addEventListener('resize', () => {
      if (lastSnapshot) draw(lastSnapshot.state, lastSnapshot.activeBench, lastSnapshot.showAll);
    });

    // A whole build loaded at once (draft, file, New build) has no "last change" to compare to.
    function reset() {
      prevMoment = null;
      lastStatusText = '';
      if (lastSnapshot) update(lastSnapshot.state, lastSnapshot.activeBench, lastSnapshot.showAll);
    }

    return { update, reset };
  }

  function toolName(type) {
    return type === 'push' ? 'Push arm' : type === 'scoop' ? 'Scoop' : 'Gripper';
  }

  function gearCircle(ctx, x, y, r, color) {
    const teeth = Math.max(8, Math.round(r / 1.6));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 ? r : r * 0.86;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }

  function weightArrow(ctx, x, y, grams, color, text) {
    const len = 10 + Math.min(40, grams * 0.55);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 5, y + len - 6);
    ctx.lineTo(x + 5, y + len - 6);
    ctx.lineTo(x, y + len + 1);
    ctx.closePath();
    ctx.fill();
    if (text) {
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(text, x + 7, y + len - 2);
    }
  }

  function tag(ctx, x, y, text, color, bg) {
    ctx.font = '700 10px "IBM Plex Mono", monospace';
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = bg;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x - w / 2, y - 11, w, 17, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 1);
    ctx.textAlign = 'left';
  }

  function smallTag(ctx, x, y, text, active) {
    ctx.font = '700 9px "IBM Plex Mono", monospace';
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = active ? C.yellow : 'rgba(15,24,28,0.85)';
    ctx.strokeStyle = active ? C.yellow : '#4d6470';
    ctx.lineWidth = 1;
    roundRect(ctx, x, y - 9, w, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#172126' : C.muted;
    ctx.fillText(text, x + 4, y + 1);
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  root.RobotBuildTwin = { create };
})(typeof window !== 'undefined' ? window : globalThis);
