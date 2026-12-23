(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Shared state across missions so Mission 08 can summarize the live build
  const state = {
    chassis: { l: 140, w: 120, clear: 10, battPos: 50, ok: true },
    printing: { layer: 0.24, walls: 3, infill: 25, orient: 'flat', slicePct: 85, minutes: 48, grams: 14 },
    pen: { joint: 'butt', force: 2.0, deflectionDeg: 8.4, pass: false },
    gears: { driver: 12, driven: 36, ratio: 3.0, task: 'ramp', climbs: true },
    servo: { angle: 90, arm: 25, load: 100, momentNm: 0.025, safe: true },
    integration: { done: 4, total: 8, fault: 'nominal' },
    effector: { type: 'grip', reach: 100, jaw: 45, offset: 0, passes: 3, trialAnim: 1 }
  };

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function prepareCanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(logicalW * dpr);
    const targetH = Math.round(logicalH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  /* ── MISSION 01: CHASSIS ───────────────────────────────────────── */
  function chassis() {
    const l = +$('[data-rb="length"]').value;
    const w = +$('[data-rb="width"]').value;
    const clear = +$('[data-rb="clearance"]').value;
    const battInput = $('[data-rb="batt-pos"]');
    const battPos = battInput ? +battInput.value : 50;

    $('#rb-length').textContent = l;
    $('#rb-width').textContent = w;
    $('#rb-clearance').textContent = clear;
    if ($('#rb-batt-pos')) $('#rb-batt-pos').textContent = battPos;

    const { ok, issues } = window.RobotBuildPhysics.evaluateChassis({
      length: l,
      width: w,
      clearance: clear,
      battPos
    });

    state.chassis = { l, w, clear, battPos, ok };

    $('#rb-chassis-readout').innerHTML =
      `Footprint: ${l} × ${w} mm · Ground clearance: ${clear} mm · CoM: ${battPos}% from rear<br>` +
      `<strong class="${ok ? 'rb-ok' : 'rb-warn'}">${
        ok
          ? 'Constraint check: ready to print 100% paper fit-check.'
          : 'Revise: ' + issues.join('; ') + '.'
      }</strong>`;

    const v = $('#rb-boardviz');
    if (v) {
      v.style.width = Math.min(100, (l / 150) * 100) + '%';
      v.style.aspectRatio = `${l}/${w}`;
    }

    drawChassisCanvas();
    updateSpecTable();
  }

  function drawChassisCanvas() {
    const canvas = $('#rb-chassis-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 330;
    const ctx = prepareCanvas(canvas, W, H);
    const { l, w, clear, battPos, ok } = state.chassis;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    // Left viewport: Top view (scale: 1.45 px per mm)
    const scale = 1.42;
    const cx = 195;
    const cy = 165;
    const maxPx = 150 * scale;

    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('TOP VIEW (150 × 150 mm RULE BOX)', 24, 24);

    // 150x150 rule box
    ctx.save();
    ctx.strokeStyle = '#f2bd3f';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(cx - maxPx / 2, cy - maxPx / 2, maxPx, maxPx);
    ctx.restore();

    const plateW = l * scale;
    const plateH = w * scale;
    const px = cx - plateW / 2;
    const py = cy - plateH / 2;

    // Wheels (4-wheel differential drive)
    const wheelL = Math.min(48, plateW * 0.34);
    const wheelT = 14;
    const axleX1 = px + plateW * 0.22;
    const axleX2 = px + plateW * 0.78;

    ctx.fillStyle = '#243137';
    ctx.strokeStyle = '#9aa9aa';
    ctx.lineWidth = 1.5;
    [
      [axleX1 - wheelL / 2, py - wheelT - 3],
      [axleX2 - wheelL / 2, py - wheelT - 3],
      [axleX1 - wheelL / 2, py + plateH + 3],
      [axleX2 - wheelL / 2, py + plateH + 3]
    ].forEach(([wx, wy]) => {
      roundRect(ctx, wx, wy, wheelL, wheelT, 4);
      ctx.fill();
      ctx.stroke();
    });

    // Chassis plate
    ctx.fillStyle = '#203640';
    ctx.strokeStyle = l <= 150 && w <= 150 ? '#57c7e8' : '#e05a47';
    ctx.lineWidth = 3;
    roundRect(ctx, px, py, plateW, plateH, 12);
    ctx.fill();
    ctx.stroke();

    // Wheelbase stability zone (green shaded rectangle between front and rear axles)
    const stabLeft = axleX1 + 6;
    const stabRight = axleX2 - 6;
    ctx.fillStyle = 'rgba(57, 116, 90, 0.25)';
    ctx.strokeStyle = '#5cd69a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(stabLeft, py + 12, Math.max(10, stabRight - stabLeft), plateH - 24);
    ctx.strokeRect(stabLeft, py + 12, Math.max(10, stabRight - stabLeft), plateH - 24);

    // Controller board
    const ctrlW = Math.min(54, plateW * 0.32);
    const ctrlH = Math.min(46, plateH * 0.44);
    ctx.fillStyle = '#147a9b';
    ctx.strokeStyle = '#bceeff';
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx - ctrlW * 0.3, cy - ctrlH / 2, ctrlW, ctrlH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('UNO', cx + ctrlW * 0.2, cy + 3);

    // Battery pack (movable along length)
    const battW = Math.min(46, plateW * 0.28);
    const battH = Math.min(42, plateH * 0.4);
    const battCenterX = px + 22 + ((plateW - 44) * battPos) / 100;
    ctx.fillStyle = '#b95832';
    ctx.strokeStyle = '#ffd6b8';
    roundRect(ctx, battCenterX - battW / 2, cy - battH / 2, battW, battH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BATT', battCenterX, cy + 3);

    // Front Ultrasonic Sensor + Sight Cone
    const sensX = px + plateW - 14;
    ctx.fillStyle = '#705589';
    ctx.strokeStyle = '#e5d4f5';
    roundRect(ctx, sensX, cy - 16, 12, 32, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(157, 226, 239, 0.14)';
    ctx.beginPath();
    ctx.moveTo(sensX + 12, cy);
    ctx.lineTo(sensX + 58, cy - 28);
    ctx.lineTo(sensX + 58, cy + 28);
    ctx.closePath();
    ctx.fill();

    // Combined Center of Mass (⊕)
    const comX = px + plateW * (0.28 + 0.44 * (battPos / 100));
    const comOk = battPos >= 32 && battPos <= 68;
    ctx.strokeStyle = comOk ? '#90e2b7' : '#ff7b6b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(comX, cy, 8, 0, Math.PI * 2);
    ctx.moveTo(comX - 12, cy);
    ctx.lineTo(comX + 12, cy);
    ctx.moveTo(comX, cy - 12);
    ctx.lineTo(comX, cy + 12);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#d4e4e8';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Footprint: ${l} × ${w} mm`, 24, H - 16);

    // Right viewport: Side view & ground clearance check
    const sx = 390;
    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('SIDE VIEW & CLEARANCE', sx, 24);

    const groundY = 250;
    ctx.strokeStyle = '#8aa2ac';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, groundY);
    ctx.lineTo(W - 20, groundY);
    ctx.stroke();

    // 7 mm floor threshold bump
    const bumpH = 7 * 2.2;
    ctx.fillStyle = '#b95832';
    ctx.fillRect(sx + 95, groundY - bumpH, 22, bumpH);
    ctx.fillStyle = '#ffd6b8';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText('7mm seam', sx + 82, groundY + 16);

    const clearPx = clear * 2.2;
    const sideW = Math.min(185, l * 1.15);
    const sideX = sx + 20;
    const plateBottomY = groundY - clearPx;
    const plateTopY = plateBottomY - 12;

    // Side chassis plate
    ctx.fillStyle = '#203640';
    ctx.strokeStyle = clear >= 8 ? '#90e2b7' : '#ff7b6b';
    ctx.lineWidth = 2.5;
    ctx.fillRect(sideX, plateTopY, sideW, 12);
    ctx.strokeRect(sideX, plateTopY, sideW, 12);

    // Side wheels
    const wheelR = 28;
    const wheelCY = groundY - wheelR;
    [sideX + sideW * 0.22, sideX + sideW * 0.78].forEach((wx) => {
      ctx.fillStyle = '#182226';
      ctx.strokeStyle = '#b9c2c1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wheelCY, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2bd3f';
      ctx.beginPath();
      ctx.arc(wx, wheelCY, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Side battery & controller blocks
    const sideBattX = sideX + 12 + ((sideW - 48) * battPos) / 100;
    ctx.fillStyle = '#b95832';
    ctx.fillRect(sideBattX, plateTopY - 24, 34, 24);
    ctx.fillStyle = '#147a9b';
    ctx.fillRect(sideX + sideW * 0.45, plateTopY - 30, 40, 30);

    // Clearance status badge
    ctx.fillStyle = ok ? '#90e2b7' : '#ffd66f';
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Clearance: ${clear} mm (${clear >= 8 ? 'CLEARS SEAM' : 'STRIKES SEAM'})`, sx, H - 16);
  }

  /* ── MISSION 02: PRINT PLAN (SLICER) ───────────────────────────── */
  function printPlan() {
    const layer = +$('[data-rb="layer"]').value;
    const infill = +$('[data-rb="infill"]').value;
    const orient = $('[data-rb="orientation"]').value;
    const wallsInput = $('[data-rb="walls"]');
    const walls = wallsInput ? +wallsInput.value : 3;
    const sliceInput = $('[data-rb="slice-pct"]');
    const slicePct = sliceInput ? +sliceInput.value : 85;

    $('#rb-layer').textContent = layer.toFixed(2);
    $('#rb-infill').textContent = infill;
    if ($('#rb-walls')) $('#rb-walls').textContent = walls;
    if ($('#rb-slice-pct')) $('#rb-slice-pct').textContent = slicePct;

    const { minutes, grams, note } = window.RobotBuildPhysics.evaluatePrint({
      layer,
      walls,
      infill,
      orient,
      slicePct
    });

    state.printing = { layer, walls, infill, orient, slicePct, minutes, grams };

    $('#rb-print-readout').textContent =
      `${layer.toFixed(2)} mm layers · ${walls} walls · ${infill}% infill · ${orient} (${minutes} min, ~${grams} g PLA): ${note}. Inspect every axle hole and mounting face in layer preview.`;

    drawSlicerCanvas();
    updateSpecTable();
  }

  function drawSlicerCanvas() {
    const canvas = $('#rb-slicer-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 310;
    const ctx = prepareCanvas(canvas, W, H);
    const { layer, walls, infill, orient, slicePct, minutes, grams } = state.printing;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    // Left side: Build plate elevation & layer stack
    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`LAYER STACK (${slicePct}% SCRUBBED)`, 22, 24);

    const bedY = 250;
    ctx.fillStyle = '#2d3f47';
    ctx.fillRect(24, bedY, 270, 12);

    const stepPx = Math.max(3, Math.round(layer * 22));
    const maxH = orient === 'flat' ? 120 : orient === 'edge' ? 175 : 155;
    const activeH = Math.round((maxH * slicePct) / 100);

    // Draw support material if tilted
    if (orient === 'tilted') {
      ctx.strokeStyle = '#b95832';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      for (let x = 75; x <= 225; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, bedY);
        ctx.lineTo(x, bedY - Math.min(activeH, 68));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Draw stacked layers
    for (let yOff = stepPx; yOff <= activeH; yOff += stepPx) {
      const y = bedY - yOff;
      let x0 = 60;
      let x1 = 240;
      if (orient === 'flat') {
        if (yOff > 42) x1 = 120;
      } else if (orient === 'edge') {
        x0 = 105;
        x1 = 195;
      } else {
        const shift = Math.round(yOff * 0.35);
        x0 = 65 + shift;
        x1 = 175 + shift;
      }
      const isTopActive = yOff + stepPx > activeH;
      ctx.strokeStyle = isTopActive ? '#f2bd3f' : '#147a9b';
      ctx.lineWidth = Math.max(2, stepPx - 1);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#d4e4e8';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Est: ${minutes} min · ${grams} g PLA`, 24, H - 16);

    // Right side: Cross-section toolpath & hole tolerance inspector
    const rx = 335;
    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('TOOLPATH CROSS-SECTION & HOLE FIT', rx, 24);

    const boxX = rx;
    const boxY = 44;
    const boxW = 255;
    const boxH = 190;

    // Infill grid inside slice
    ctx.save();
    roundRect(ctx, boxX, boxY, boxW, boxH, 10);
    ctx.clip();
    ctx.fillStyle = '#16242b';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    const spacing = Math.max(8, Math.round(48 - infill * 0.62));
    ctx.strokeStyle = 'rgba(242, 189, 63, 0.65)';
    ctx.lineWidth = 1.6;
    for (let d = -boxH; d < boxW + boxH; d += spacing) {
      ctx.beginPath();
      ctx.moveTo(boxX + d, boxY);
      ctx.lineTo(boxX + d - boxH, boxY + boxH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(boxX + d - boxH, boxY);
      ctx.lineTo(boxX + d, boxY + boxH);
      ctx.stroke();
    }
    ctx.restore();

    // Wall perimeter loops
    for (let wIdx = 0; wIdx < walls; wIdx++) {
      const inset = wIdx * 4.5;
      ctx.strokeStyle = wIdx === 0 ? '#57c7e8' : '#147a9b';
      ctx.lineWidth = 2.6;
      roundRect(ctx, boxX + inset, boxY + inset, boxW - inset * 2, boxH - inset * 2, Math.max(2, 10 - inset));
      ctx.stroke();
    }

    // Mounting / axle hole in the slice
    const hcx = boxX + boxW / 2;
    const hcy = boxY + boxH / 2;
    const hr = 32;
    ctx.fillStyle = '#0f181c';
    ctx.beginPath();
    ctx.arc(hcx, hcy, hr + walls * 3, 0, Math.PI * 2);
    ctx.fill();

    for (let wIdx = 0; wIdx < walls; wIdx++) {
      ctx.strokeStyle = wIdx === 0 ? '#90e2b7' : '#147a9b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(hcx, hcy, hr + wIdx * 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Show bridging droop if flat horizontal hole
    if (orient === 'flat') {
      ctx.strokeStyle = '#ff7b6b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hcx - hr + 6, hcy - hr + 7);
      ctx.lineTo(hcx + hr - 6, hcy - hr + 7);
      ctx.stroke();
    }

    ctx.fillStyle = '#d4e4e8';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(
      orient === 'edge' ? 'Vertical hole: crisp concentric walls' : 'Horizontal hole: test +0.3 mm clearance',
      rx,
      H - 16
    );
  }

  /* ── MISSION 03: 3D PEN JOINT LOAD TEST ────────────────────────── */
  function joints() {
    const active = $('[data-joint][aria-pressed="true"]');
    const type = active?.dataset.joint || 'butt';
    const forceInput = $('[data-rb="pen-force"]');
    const force = forceInput ? +forceInput.value : 2.0;
    if ($('#rb-pen-force')) $('#rb-pen-force').textContent = force.toFixed(1);

    const spans = { butt: 28, lap: 62, gusset: 88 };
    $('#rb-joint-bar').style.width = spans[type] + '%';
    const jointVal = $('#rb-joint-val');
    if (jointVal) {
      const labels = { butt: 'Butt seam (Weak)', lap: 'Lap joint (Moderate)', gusset: 'Gusset (Strongest)' };
      jointVal.textContent = labels[type] || type;
    }

    const { deflectionDeg, pass } = window.RobotBuildPhysics.evaluatePenJoint({
      joint: type,
      force
    });

    state.pen = { joint: type, force, deflectionDeg, pass };

    const descriptions = {
      butt: 'Butt joint: quick, but the narrow seam carries the whole bending load.',
      lap: 'Lap joint: more bonded area and a longer load path across the corner.',
      gusset: 'Triangulated gusset: best for resisting a sideways bend without filling the whole part.'
    };

    $('#rb-joint-readout').innerHTML =
      `${descriptions[type]}<br>` +
      `At ${force.toFixed(1)} N push → sight-line tilt ≈ <strong>${deflectionDeg}°</strong> ` +
      `(<strong class="${pass ? 'rb-ok' : 'rb-warn'}">${pass ? 'survives 3-trial push test' : 'excessive flex—reinforce corner'}</strong>).`;

    drawPenCanvas();
    updateSpecTable();
  }

  function drawPenCanvas() {
    const canvas = $('#rb-pen-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 290;
    const ctx = prepareCanvas(canvas, W, H);
    const { joint, force, deflectionDeg, pass } = state.pen;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`3D-PEN MOUNT LOAD TEST (${joint.toUpperCase()} · ${force.toFixed(1)} N SIDE PUSH)`, 22, 24);

    const baseX = 110;
    const baseY = 230;

    // Chassis base plate
    ctx.fillStyle = '#253840';
    ctx.strokeStyle = '#75878d';
    ctx.lineWidth = 2;
    roundRect(ctx, baseX, baseY, 340, 22, 5);
    ctx.fill();
    ctx.stroke();

    // Vertical post anchored at (pivotX, baseY)
    const pivotX = 240;
    const pivotY = baseY;
    const rad = (deflectionDeg * Math.PI) / 180;

    // Stress glow at corner
    const stressRadius = joint === 'butt' ? 32 : joint === 'lap' ? 22 : 14;
    const grad = ctx.createRadialGradient(pivotX, pivotY, 2, pivotX, pivotY, stressRadius);
    grad.addColorStop(0, pass ? 'rgba(144,226,183,0.55)' : 'rgba(255,107,90,0.75)');
    grad.addColorStop(1, 'rgba(15,24,28,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, stressRadius, 0, Math.PI * 2);
    ctx.fill();

    // Reinforcements
    if (joint === 'lap') {
      ctx.fillStyle = '#f2bd3f';
      roundRect(ctx, pivotX - 24, pivotY - 46, 48, 52, 6);
      ctx.fill();
    } else if (joint === 'gusset') {
      ctx.fillStyle = '#39745a';
      ctx.strokeStyle = '#f2bd3f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pivotX - 75, pivotY);
      ctx.lineTo(pivotX, pivotY - 95);
      ctx.lineTo(pivotX, pivotY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f2bd3f';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY - 4, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deflected vertical post & sensor head
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(-rad);

    ctx.fillStyle = '#147a9b';
    ctx.strokeStyle = '#bceeff';
    ctx.lineWidth = 2;
    roundRect(ctx, -10, -145, 20, 145, 6);
    ctx.fill();
    ctx.stroke();

    // Sensor head
    ctx.fillStyle = '#705589';
    roundRect(ctx, -16, -172, 36, 28, 5);
    ctx.fill();

    // Deflected sight cone
    ctx.fillStyle = pass ? 'rgba(144,226,183,0.18)' : 'rgba(255,123,107,0.22)';
    ctx.beginPath();
    ctx.moveTo(20, -158);
    ctx.lineTo(250, -205);
    ctx.lineTo(250, -110);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Push arrow from right
    const arrowY = pivotY - 140;
    ctx.strokeStyle = '#b95832';
    ctx.fillStyle = '#b95832';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX + 115, arrowY);
    ctx.lineTo(pivotX + 28, arrowY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pivotX + 22, arrowY);
    ctx.lineTo(pivotX + 34, arrowY - 7);
    ctx.lineTo(pivotX + 34, arrowY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd6b8';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`${force.toFixed(1)} N push`, pivotX + 42, arrowY - 10);

    ctx.fillStyle = pass ? '#90e2b7' : '#ffd66f';
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Sight-line deflection: ${deflectionDeg}° (${pass ? 'AIM STABLE' : 'AIM DRIFTS OFF TARGET'})`,
      22,
      H - 16
    );
  }

  /* ── MISSION 04: MECHANISMS & GEARS ────────────────────────────── */
  let gearPhase = 0;

  function gears() {
    const a = +$('[data-rb="driver"]').value;
    const b = +$('[data-rb="driven"]').value;
    const taskSel = $('[data-rb="mech-task"]');
    const task = taskSel ? taskSel.value : 'ramp';

    $('#rb-driver').textContent = a;
    $('#rb-driven').textContent = b;

    const gearEval = window.RobotBuildPhysics.evaluateGears({
      driver: a,
      driven: b,
      task
    });
    const { ratio: r, netTorque, climbs, outputRpm, speedMps, sprintSec, pushFactor, reqNet } = gearEval;

    state.gears = { driver: a, driven: b, ratio: r, task, climbs, outputRpm, speedMps, sprintSec, pushFactor };

    $('#rb-gear-readout').innerHTML =
      `Ratio ${r.toFixed(2)}:1 · ${Math.round(outputRpm)} RPM (${speedMps.toFixed(2)} m/s) · <strong>2 m field sprint ≈ ${sprintSec} s</strong> · net torque @ 85% eff ≈ ${netTorque}× (req ≥ ${reqNet}×).<br>` +
      `<strong class="${climbs ? 'rb-ok' : 'rb-warn'}">${
        climbs
          ? (r < 1 ? 'Fast flat sprint: watch traction and motor heat on heavy defense.' : 'Task check: climbs load cleanly without stalling.')
          : 'Stall warning: net ratio after spur mesh losses is too low—increase driven teeth or reduce driver teeth.'
      }</strong>`;

    $('#rb-torque-bar').style.width = Math.min(100, (r / 4) * 100) + '%';
    const torqueVal = $('#rb-torque-val');
    if (torqueVal) {
      torqueVal.textContent = `${r.toFixed(2)}× ratio (${climbs ? 'Climbs' : 'Stalls'})`;
    }

    drawGearCanvas();
    updateSpecTable();
  }

  function drawSpurGear(ctx, x, y, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    RoboticsVisuals.shadow(ctx, 3, 5, radius + 8, radius + 9);
    ctx.rotate(angle);
    const toothDepth = 5;
    const innerR = radius - toothDepth;
    const outerR = radius + toothDepth * 0.6;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;
      ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.fillStyle = RoboticsVisuals.gradient(ctx, -radius, -radius, radius, radius, ['#fff5cb8c', '#ffffff00', '#142939a0']);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff2bd52'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, innerR * .82, 0, Math.PI * 2); ctx.stroke();

    // Spokes / alignment mark
    ctx.strokeStyle = 'rgba(15,24,28,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(innerR * 0.78, 0);
    ctx.stroke();

    // Center bore
    ctx.fillStyle = '#0f181c';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, radius * 0.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGearCanvas() {
    const canvas = $('#rb-gear-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 300;
    const ctx = prepareCanvas(canvas, W, H);
    const { driver, driven, ratio, task, climbs } = state.gears;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`SPUR GEAR TRAIN (${driver}T → ${driven}T · ${ratio.toFixed(2)}:1)`, 22, 24);

    const r1 = Math.max(20, Math.min(54, driver * 1.35));
    const r2 = Math.max(20, Math.min(78, driven * 1.35));
    const totalSpan = r1 + r2 + 4;
    const gx1 = Math.max(75, 165 - totalSpan * 0.45);
    const gx2 = gx1 + totalSpan;
    const gy = 155;

    drawSpurGear(ctx, gx1, gy, r1, driver, gearPhase, '#147a9b', '#bceeff');
    drawSpurGear(ctx, gx2, gy, r2, driven, -gearPhase * (driver / driven) + Math.PI / driven, '#f2bd3f', '#fff3c8');

    ctx.fillStyle = '#d4e4e8';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Input: 120 RPM`, 22, H - 32);
    ctx.fillText(`Output: ${Math.round(120 / ratio)} RPM`, 165, H - 32);
    ctx.fillStyle = '#9de2ef';
    ctx.fillText(`2 m Sprint: ${state.gears.sprintSec ?? (2.0 / Math.max(0.05, ((120 / ratio) / 60) * Math.PI * 0.06)).toFixed(1)} s (${((120 / ratio) / 60 * Math.PI * 0.06).toFixed(2)} m/s)`, 22, H - 14);

    // Right side: Ramp / Load Dynamometer
    const rx = 365;
    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('LOAD DYNAMOMETER', rx, 24);

    const slopeDeg = task === 'flat' ? 2 : task === 'ramp' ? 16 : 24;
    const slopeRad = (slopeDeg * Math.PI) / 180;
    const rampX0 = rx + 10;
    const rampY0 = 235;
    const rampLen = 215;
    const rampX1 = rampX0 + Math.cos(slopeRad) * rampLen;
    const rampY1 = rampY0 - Math.sin(slopeRad) * rampLen;

    ctx.strokeStyle = '#8aa2ac';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rampX0, rampY0);
    ctx.lineTo(rampX1, rampY1);
    ctx.lineTo(rampX1, rampY0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.stroke();

    // Robot climbing along the ramp
    const progress = climbs ? 0.55 + 0.22 * Math.sin(gearPhase * 0.5) : 0.22;
    const botX = rampX0 + Math.cos(slopeRad) * (rampLen * progress);
    const botY = rampY0 - Math.sin(slopeRad) * (rampLen * progress);

    ctx.save();
    ctx.translate(botX, botY - 12);
    ctx.rotate(-slopeRad);
    ctx.fillStyle = climbs ? '#39745a' : '#b95832';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    roundRect(ctx, -24, -16, 48, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#172126';
    ctx.beginPath();
    ctx.arc(-14, 6, 8, 0, Math.PI * 2);
    ctx.arc(14, 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = climbs ? '#90e2b7' : '#ffd66f';
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    const actSec = state.effector?.type === 'push' ? 1.1 : state.effector?.type === 'scoop' ? 1.6 : 2.2;
    const cycleSec = +((state.gears.sprintSec || 5.3) * 2 + actSec).toFixed(1);
    const estCycles = climbs ? Math.floor(120 / cycleSec) : 0;
    ctx.fillText(climbs ? `CLIMBS · ~${estCycles} cycles / 2 min match` : 'STATUS: MOTOR STALLS ON GRADE', rx, H - 14);
  }

  /* ── MISSION 05: SERVOS ────────────────────────────────────────── */
  function servo() {
    const angle = +$('[data-rb="angle"]').value;
    const arm = +$('[data-rb="arm"]').value;
    const load = +$('[data-rb="load"]').value;

    $('#rb-angle').textContent = angle;
    $('#rb-arm').textContent = arm;
    $('#rb-load').textContent = load;

    const {
      peakMomentNm,
      poseMomentNm,
      safeLimitNm,
      stallLimitNm,
      inStopZone,
      overTorque,
      overStall,
      safe
    } = window.RobotBuildPhysics.evaluateServo({ angle, arm, load });
    const momentNm = peakMomentNm;

    state.servo = { angle, arm, load, momentNm, peakMomentNm, poseMomentNm, safeLimitNm, stallLimitNm, safe };

    $('#rb-servo-readout').innerHTML =
      `Pose ${angle}°: pose load ${poseMomentNm.toFixed(3)} N·m · worst-case horizontal sweep ${peakMomentNm.toFixed(3)} N·m ` +
      `(SG90 safe ≤ ${safeLimitNm.toFixed(3)} N·m, stall ${stallLimitNm.toFixed(3)} N·m).<br>` +
      `<strong class="${safe ? 'rb-ok' : 'rb-warn'}">${
        inStopZone
          ? 'Hard-stop warning: angle is inside collision/binding zone (keep within 20°–160°).'
          : overStall
            ? 'Exceeds SG90 stall torque: motor will lock, strip nylon gears, or brown out 5 V rail.'
            : overTorque
              ? 'Exceeds safe continuous torque margin: shorten horn distance or counterbalance.'
              : 'Safe operating envelope: within mechanical stops and micro-servo torque margin.'
      }</strong>`;

    drawServoCanvas();
    updateSpecTable();
  }

  function drawServoCanvas() {
    const canvas = $('#rb-servo-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 300;
    const ctx = prepareCanvas(canvas, W, H);
    const { angle, arm, load, momentNm, safe } = state.servo;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`SERVO HORN SWEEP (${angle}° · ARM ${arm} mm · LOAD ${load} g)`, 22, 24);

    const sx = 210;
    const sy = 225;
    const arcR = 135;

    // Safe sweep sector (20° to 160°)
    ctx.fillStyle = 'rgba(57, 116, 90, 0.22)';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, arcR, Math.PI + (20 * Math.PI) / 180, Math.PI + (160 * Math.PI) / 180);
    ctx.closePath();
    ctx.fill();

    // Hard stop danger sectors (0–20° and 160–180°)
    ctx.fillStyle = 'rgba(185, 88, 50, 0.38)';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, arcR, Math.PI, Math.PI + (20 * Math.PI) / 180);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, arcR, Math.PI + (160 * Math.PI) / 180, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Servo body
    ctx.fillStyle = '#147a9b';
    ctx.strokeStyle = '#bceeff';
    ctx.lineWidth = 2;
    roundRect(ctx, sx - 45, sy, 90, 46, 6);
    ctx.fill();
    ctx.stroke();

    // Horn arm + suspended mass
    const rad = Math.PI + (angle * Math.PI) / 180;
    const armLenPx = 45 + arm * 1.15;
    const tipX = sx + Math.cos(rad) * armLenPx;
    const tipY = sy + Math.sin(rad) * armLenPx;

    ctx.strokeStyle = '#f2bd3f';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Center spline hub
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Load mass + gravity vector
    const massR = Math.max(10, Math.min(24, 8 + load / 30));
    ctx.fillStyle = '#b95832';
    ctx.strokeStyle = '#ffd6b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tipX, tipY, massR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ff7b6b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY + massR);
    ctx.lineTo(tipX, tipY + massR + 28);
    ctx.stroke();

    // Right side: Torque budget gauge
    const gx = 415;
    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('TORQUE & STOP MARGIN', gx, 24);

    ctx.fillStyle = '#1d2d35';
    roundRect(ctx, gx, 52, 175, 185, 8);
    ctx.fill();

    const safeLimit = state.servo.safeLimitNm || 0.110;
    const stallLimit = state.servo.stallLimitNm || 0.176;
    const poseVal = state.servo.poseMomentNm ?? momentNm;
    const pct = Math.min(100, Math.round((momentNm / stallLimit) * 100));
    ctx.fillStyle = '#d4e4e8';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Peak: ${momentNm.toFixed(3)} N·m`, gx + 14, 78);
    ctx.fillText(`Pose: ${poseVal.toFixed(3)} N·m`, gx + 14, 96);
    ctx.fillText(`Safe ≤ ${safeLimit.toFixed(3)} N·m`, gx + 14, 114);

    ctx.fillStyle = '#0f181c';
    ctx.fillRect(gx + 14, 128, 147, 20);
    ctx.fillStyle = momentNm > safeLimit ? '#b95832' : '#39745a';
    ctx.fillRect(gx + 14, 128, (147 * pct) / 100, 20);

    // Safe limit tick line (~62.5% of stall scale)
    const safeTickX = gx + 14 + Math.round((147 * safeLimit) / stallLimit);
    ctx.strokeStyle = '#ffd66f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(safeTickX, 124);
    ctx.lineTo(safeTickX, 152);
    ctx.stroke();

    ctx.fillStyle = safe ? '#90e2b7' : '#ffd66f';
    ctx.fillText(safe ? 'POSE & TORQUE OK' : 'CHECK LIMIT / LOAD', gx + 14, 180);
    ctx.fillStyle = '#b9c2c1';
    ctx.fillText(`Stall: ${stallLimit.toFixed(3)} N·m (SG90)`, gx + 14, 206);
  }

  /* ── MISSION 06: INTEGRATION & FAULT ISOLATION ─────────────────── */
  function integration() {
    const checks = $$('#rb-integration input');
    const done = checks.filter((x) => x.checked).length;
    const faultSel = $('[data-rb="fault-scenario"]');
    const fault = faultSel ? faultSel.value : 'nominal';

    state.integration = { done, total: checks.length, fault };

    $('#rb-integration-bar').style.width = (done / checks.length) * 100 + '%';
    const intVal = $('#rb-integration-val');
    if (intVal) {
      intVal.textContent = `${done} of ${checks.length} gates passed`;
    }

    const faultNotes = {
      nominal: 'All connected rails nominal. Advance one gate at a time and log each pass.',
      brownout:
        'Symptom: Controller resets when servo/motors start → Isolate: unplug servo/motors (return to Gate 3). Cause: shared 5V rail brownout; feed actuators from a separate regulated supply with common GND.',
      polarity:
        'Symptom: Left wheel spins backward on Forward command → Isolate: test on blocks at Gate 5. Cause: left motor driver phase wires swapped.',
      echo:
        'Symptom: Ultrasonic sensor stuck at 0 cm → Isolate: test sensor alone at Gate 4. Cause: Trig/Echo pins swapped or bracket lip blocking the acoustic cone.',
      bind:
        'Symptom: Servo buzzes and warms up at rest → Isolate: disconnect horn linkage at Gate 5. Cause: horn pressed on off-center, driving against a hard stop.'
    };

    $('#rb-integration-count').innerHTML =
      `<strong>${done} of ${checks.length} gates passed</strong><br>` +
      `<span class="${fault === 'nominal' ? 'rb-ok' : 'rb-warn'}">${faultNotes[fault]}</span>`;

    drawIntegrationCanvas();
    updateSpecTable();
  }

  function drawIntegrationCanvas() {
    const canvas = $('#rb-integration-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 270;
    const ctx = prepareCanvas(canvas, W, H);
    const { done, total, fault } = state.integration;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`LAYERED SYSTEM ARCHITECTURE (${done}/${total} GATES PASSED)`, 22, 24);

    const blocks = [
      { id: 'batt', label: '1. Battery + Switch', sub: '7.4V pack', x: 24, y: 58, w: 125, h: 64, gate: 2 },
      { id: 'ctrl', label: '2. Controller Logic', sub: 'UNO 5V + GND', x: 185, y: 58, w: 135, h: 64, gate: 3 },
      { id: 'sens', label: '3. Ultrasonic Sensor', sub: 'Trig / Echo', x: 365, y: 42, w: 225, h: 48, gate: 4 },
      { id: 'drv', label: '4. Drive + H-Bridge', sub: 'Raised wheels', x: 365, y: 104, w: 225, h: 48, gate: 5 },
      { id: 'srv', label: '5. Servo Mechanism', sub: 'Separate 5V + GND', x: 365, y: 166, w: 225, h: 48, gate: 6 }
    ];

    const faultMap = {
      nominal: null,
      brownout: 'srv',
      polarity: 'drv',
      echo: 'sens',
      bind: 'srv'
    };
    const faultyId = faultMap[fault];

    // Wires
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#b95832';
    ctx.beginPath();
    ctx.moveTo(149, 90);
    ctx.lineTo(185, 90);
    ctx.stroke();

    [
      [320, 75, 365, 66, '#147a9b'],
      [320, 90, 365, 128, '#b95832'],
      [320, 105, 365, 190, '#b95832']
    ].forEach(([x0, y0, x1, y1, col]) => {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    });

    blocks.forEach((b) => {
      const isFault = b.id === faultyId;
      const isPassed = done >= b.gate;
      ctx.fillStyle = isFault ? '#4a1e18' : isPassed ? '#1d3932' : '#1b2930';
      ctx.strokeStyle = isFault ? '#ff7b6b' : isPassed ? '#90e2b7' : '#59727d';
      ctx.lineWidth = isFault ? 3 : 2;
      roundRect(ctx, b.x, b.y, b.w, b.h, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px "IBM Plex Sans", sans-serif';
      ctx.fillText(b.label, b.x + 10, b.y + 22);
      ctx.fillStyle = isFault ? '#ffd66f' : '#b9c2c1';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText(isFault ? '⚠ FAULT ISOLATED HERE' : b.sub, b.x + 10, b.y + 40);
    });

    const railV = fault === 'brownout' ? '3.6V (SAG!)' : '5.0V NOMINAL';
    ctx.fillStyle = fault === 'brownout' ? '#ff7b6b' : '#90e2b7';
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Logic 5V Rail: ${railV}`, 24, H - 16);
  }

  /* ── MISSION 07: END-EFFECTOR 3-TRIAL ARENA ────────────────────── */
  function effector() {
    const type = $('[data-rb="effector"]').value;
    const reach = +$('[data-rb="reach"]').value;
    const jaw = +$('[data-rb="jaw"]').value;
    const offsetInput = $('[data-rb="offset"]');
    const offset = offsetInput ? +offsetInput.value : 0;

    $('#rb-reach').textContent = reach;
    $('#rb-jaw').textContent = jaw;
    if ($('#rb-offset')) $('#rb-offset').textContent = offset;

    // Evaluate 3 trials with realistic placement/heading jitter (-4, 0, +4 mm)
    const { passes, results, summaryReason } = window.RobotBuildPhysics.evaluateEffector({
      type,
      reach,
      jaw,
      offset,
      jitters: [-4, 0, 4]
    });
    state.effector = { type, reach, jaw, offset, passes, results, trialAnim: state.effector.trialAnim || 1 };

    const toolName = type === 'grip' ? 'Gripper' : type === 'push' ? 'Push arm' : 'Scoop';
    const fit =
      type === 'grip'
        ? jaw >= 40
          ? 'jaw opening can surround a 40 mm ball'
          : 'jaw is too narrow for a standard 40 mm ping-pong ball'
        : 'tool does not need to surround the ball';

    $('#rb-effector-readout').innerHTML =
      `${toolName} · ${reach} mm reach · ${jaw} mm width · ${offset} mm offset · ${fit}.<br>` +
      `<strong class="${passes >= 2 ? 'rb-ok' : 'rb-warn'}">3-Trial Score: ${passes}/3 passed (${summaryReason}).</strong>`;

    drawEffectorCanvas();
    updateSpecTable();
  }

  function drawEffectorCanvas() {
    const canvas = $('#rb-effector-canvas');
    if (!canvas) return;
    const W = 620;
    const H = 290;
    const ctx = prepareCanvas(canvas, W, H);
    const { type, reach, jaw, offset, passes, results = [] } = state.effector;

    RoboticsVisuals.floor(ctx, W, H, { step: 20, frame: true });

    ctx.fillStyle = '#9de2ef';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('100 mm START-TO-BALL ARENA (40 mm PING-PONG BALL)', 22, 24);

    const startX = 115;
    const ballStartX = startX + 100 * 1.9;
    const goalX = startX + 165 * 1.9;
    const midY = 152;

    // Start line, 100 mm ball line, and Goal zone
    ctx.strokeStyle = '#57c7e8';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, 46);
    ctx.lineTo(startX, H - 38);
    ctx.moveTo(ballStartX, 46);
    ctx.lineTo(ballStartX, H - 38);
    ctx.stroke();

    ctx.fillStyle = 'rgba(57, 116, 90, 0.25)';
    ctx.fillRect(goalX, 46, 75, H - 84);
    ctx.strokeStyle = '#90e2b7';
    ctx.setLineDash([]);
    ctx.strokeRect(goalX, 46, 75, H - 84);

    ctx.fillStyle = '#b9c2c1';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText('START (0 mm)', startX - 28, H - 22);
    ctx.fillText('BALL (100 mm)', ballStartX - 36, H - 22);
    ctx.fillStyle = '#90e2b7';
    ctx.fillText('GOAL ZONE', goalX + 8, H - 22);

    // Robot nose at startX
    RoboticsVisuals.rover(ctx, startX - 42, midY, 0, 42, {
      body: '#258199', outline: '#b1e1e8', light: '#f2bd3f', car: true
    });

    // End-effector extending by reach
    const reachPx = reach * 1.9;
    const jawPx = jaw * 1.35;
    const tipX = startX + reachPx;

    ctx.strokeStyle = '#147a9b';
    ctx.fillStyle = '#147a9b';
    ctx.lineWidth = 6;
    if (type === 'push') {
      ctx.beginPath();
      ctx.moveTo(startX, midY);
      ctx.lineTo(tipX, midY);
      ctx.moveTo(tipX, midY - jawPx / 2);
      ctx.lineTo(tipX, midY + jawPx / 2);
      ctx.stroke();
    } else if (type === 'scoop') {
      ctx.fillStyle = 'rgba(20, 122, 155, 0.35)';
      roundRect(ctx, tipX - 38, midY - jawPx / 2, 42, jawPx, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      // Gripper fingers
      ctx.beginPath();
      ctx.moveTo(startX, midY);
      ctx.lineTo(tipX - 34, midY);
      ctx.moveTo(tipX - 34, midY - jawPx / 2);
      ctx.lineTo(tipX + 8, midY - jawPx / 2);
      ctx.moveTo(tipX - 34, midY + jawPx / 2);
      ctx.lineTo(tipX + 8, midY + jawPx / 2);
      ctx.stroke();
    }

    // 3 trial balls showing pass/fail
    const jitters = [-4, 0, 4];
    jitters.forEach((j, idx) => {
      const ok = results[idx]?.ok;
      const by = midY + (offset + j) * 1.35;
      const bx = ok ? goalX + 34 : ballStartX + (reach >= 95 ? 24 : 0);

      // Ghost at 100 mm start position
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ballStartX, by, 24, 0, Math.PI * 2);
      ctx.stroke();

      if (idx === 1) {
        ctx.fillStyle = '#f8f7f1';
        ctx.strokeStyle = ok ? '#39745a' : '#b95832';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    ctx.fillStyle = passes >= 2 ? '#90e2b7' : '#ffd66f';
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.fillText(`3-Trial Requirement (≥ 2/3): ${passes}/3 PASSED`, 22, H - 6);
  }

  /* ── MISSION 08: BUILD RECORD & LIVE SPEC TABLE ────────────────── */
  function specRows() {
    return [
      [
        '01 · Chassis',
        `${state.chassis.l} × ${state.chassis.w} mm, ${state.chassis.clear} mm clearance`,
        state.chassis.ok ? 'PASS (fits 150 mm box & stable CoM)' : 'REVISE (check footprint/clearance)'
      ],
      [
        '02 · Print plan',
        `${state.printing.layer.toFixed(2)} mm layer, ${state.printing.walls} walls, ${state.printing.infill}% (${state.printing.orient})`,
        `~${state.printing.minutes} min · ${state.printing.grams} g PLA`
      ],
      [
        '03 · 3D-pen mount',
        `${state.pen.joint} joint @ ${state.pen.force.toFixed(1)} N push`,
        `${state.pen.deflectionDeg}° tilt (${state.pen.pass ? 'PASS' : 'REINFORCE'})`
      ],
      [
        '04 · Mechanism',
        `${state.gears.driver}T → ${state.gears.driven}T (${state.gears.ratio.toFixed(2)}:1)`,
        state.gears.climbs ? 'PASS (climbs load)' : 'STALL RISK'
      ],
      [
        '05 · Servo axis',
        `${state.servo.angle}° pose, ${state.servo.arm} mm arm, ${state.servo.load} g`,
        `${state.servo.momentNm.toFixed(3)} N·m (${state.servo.safe ? 'SAFE' : 'LIMIT WARNING'})` +
          (state.servo.mounted
            ? ` · with tool ${state.servo.mounted.momentNm.toFixed(3)} N·m (${state.servo.mounted.budgetPct}% of budget${state.servo.mounted.withinBudget ? '' : ', OVER'})`
            : '')
      ],
      [
        '06 · Integration',
        `${state.integration.done}/${state.integration.total} bring-up gates checked`,
        state.integration.fault === 'nominal' ? 'Nominal rails' : `Active drill: ${state.integration.fault}`
      ],
      [
        '07 · End-effector',
        `${state.effector.type}, ${state.effector.reach} mm reach, ${state.effector.jaw} mm jaw`,
        `${state.effector.passes}/3 controlled trials passed`
      ]
    ];

  }

  function updateReadinessBadge() {
    const badge = $('#rb-readiness-badge');
    if (!badge) return;
    const readyCount = [
      state.chassis.ok,
      state.printing.walls >= 3 && state.printing.infill >= 20,
      state.pen.pass,
      state.gears.climbs,
      state.servo.safe && (!state.servo.mounted || state.servo.mounted.withinBudget),
      state.integration.done >= 6 && state.integration.fault === 'nominal',
      state.effector.passes >= 2
    ].filter(Boolean).length;
    const sprint = state.gears.sprintSec || (2.0 / Math.max(0.05, ((120 / state.gears.ratio) / 60) * Math.PI * 0.06));
    const actSec = state.effector.type === 'push' ? 1.1 : state.effector.type === 'scoop' ? 1.6 : 2.2;
    const cycleSec = (sprint * 2 + actSec).toFixed(1);
    badge.textContent = `${readyCount}/7 Subsystems Ready · Est. Match Cycle: ${cycleSec} s`;
    badge.dataset.ready = readyCount === 7 ? 'all' : readyCount >= 5 ? 'mid' : 'low';
  }

  /* ── "Your robot": one view of the whole build above every bench ── */
  const benchView = { active: 0, showAll: false };
  let openBench = () => {};
  const twin = window.RobotBuildTwin
    ? window.RobotBuildTwin.create({
        canvas: $('#rb-twin-canvas'),
        status: $('#rb-twin-status'),
        onPick: (idx) => openBench(idx)
      })
    : null;

  function updateMountedServo() {
    const P = window.RobotBuildPhysics;
    if (!P || !P.evaluateMountedServo) return;
    state.servo.mounted = P.evaluateMountedServo({
      arm: state.servo.arm,
      load: state.servo.load,
      type: state.effector.type,
      reach: state.effector.reach
    });
    const note = $('#rb-servo-mounted');
    if (note) {
      const m = state.servo.mounted;
      note.dataset.status = m.status;
      note.textContent =
        `With your Mission 07 ${state.effector.type === 'push' ? 'push arm' : state.effector.type} (${state.effector.reach} mm) on this horn: ` +
        `${m.momentNm.toFixed(3)} N·m, ${m.budgetPct}% of the safe budget` +
        (m.withinBudget ? '.' : ' — over budget.');
    }
  }

  function drawTwin() {
    if (twin) twin.update(state, benchView.active, benchView.showAll);
  }

  function updateSpecTable() {
    updateMountedServo();
    drawTwin();
    updateReadinessBadge();
    const tbody = $('#rb-spec-body');
    if (!tbody) return;
    tbody.innerHTML = specRows()
      .map(
        ([sub, spec, status]) =>
          `<tr><td><strong>${sub}</strong></td><td>${spec}</td><td>${status}</td></tr>`
      )
      .join('');
  }

  function documentBuild() {
    const name = $('[data-rb="robot-name"]').value.trim() || 'Our robot';
    const job = $('[data-rb="robot-job"]').value.trim() || 'a defined task';
    const change = $('[data-rb="robot-change"]').value.trim() || 'the next tested improvement';

    $('#rb-summary').textContent =
      `${name} (${state.chassis.l} × ${state.chassis.w} mm footprint, ${state.chassis.clear} mm clearance) was designed to ${job}. ` +
      `The design uses a ${state.effector.type} end-effector (${state.effector.reach} mm reach, ${state.effector.jaw} mm opening) and a ${state.gears.ratio.toFixed(2)}:1 gear ratio (${state.gears.driver}T driving ${state.gears.driven}T). ` +
      `The estimated servo load moment is ${state.servo.momentNm.toFixed(3)} N·m. The build checklist has ${state.integration.done}/${state.integration.total} gates marked and the model predicts ${state.effector.passes}/3 successful trials. ` +
      `For the next revision, we would ${change}.`;

    updateSpecTable();
  }

  /* ── QUIZ HANDLER ──────────────────────────────────────────────── */
  function initQuiz() {
    $$('.rb-question').forEach((q) => {
      const answer = q.dataset.answer;
      const explanation = q.dataset.explanation || '';
      const feedback = $('.rb-feedback', q);
      $$('.rb-option', q).forEach((btn) => {
        btn.addEventListener('click', () => {
          $$('.rb-option', q).forEach((b) => {
            b.classList.remove('is-correct', 'is-wrong');
          });
          const correct = btn.dataset.choice === answer;
          btn.classList.add(correct ? 'is-correct' : 'is-wrong');
          if (feedback) {
            feedback.textContent = (correct ? 'Correct — ' : 'Try again — ') + explanation;
          }
        });
      });
    });
  }

  /* ── EVENT WIRING & PRESETS ────────────────────────────────────── */
  const handlers = {
    length: chassis,
    width: chassis,
    clearance: chassis,
    'batt-pos': chassis,
    layer: printPlan,
    walls: printPlan,
    infill: printPlan,
    orientation: printPlan,
    'slice-pct': printPlan,
    'pen-force': joints,
    driver: gears,
    driven: gears,
    'mech-task': gears,
    angle: servo,
    arm: servo,
    load: servo,
    'fault-scenario': integration,
    reach: effector,
    jaw: effector,
    offset: effector,
    effector: effector,
    'robot-name': documentBuild,
    'robot-job': documentBuild,
    'robot-change': documentBuild
  };

  const projectFields = $$('[data-rb]').filter(el => Object.hasOwn(handlers, el.dataset.rb));
  const projectGates = $$('[data-build-gate]');
  const jointOptions = $$('[data-joint]');
  const storageKey = 'classroomos:robot-build:v1';
  const projectFormat = 'classroomos-robot-build';
  const projectStatus = $('#rb-project-status');
  const restoreButton = $('#rb-restore-project');
  let previousProject = null;
  let revision = 0;

  function readBuild() {
    return {
      format: projectFormat,
      version: 1,
      fields: Object.fromEntries(projectFields.map(el => [el.dataset.rb, el.value])),
      joint: jointOptions.find(el => el.getAttribute('aria-pressed') === 'true').dataset.joint,
      gates: Object.fromEntries(projectGates.map(el => [el.dataset.buildGate, el.checked]))
    };
  }

  function validateBuild(project) {
    if (project?.format !== projectFormat || project.version !== 1 ||
        !jointOptions.some(el => el.dataset.joint === project.joint)) {
      throw new Error('Invalid build project');
    }
    for (const el of projectFields) {
      const value = project.fields?.[el.dataset.rb];
      if (typeof value !== 'string') throw new Error('Missing build setting');
      if (el.type === 'range') {
        const number = Number(value);
        const steps = (number - Number(el.min)) / Number(el.step || 1);
        if (!value.trim() || !Number.isFinite(number) || number < Number(el.min) ||
            number > Number(el.max) || Math.abs(steps - Math.round(steps)) > 1e-8) {
          throw new Error('Invalid build measurement');
        }
      } else if (el.tagName === 'SELECT') {
        if (![...el.options].some(option => option.value === value)) throw new Error('Invalid build option');
      } else if (value.length > el.maxLength || (el.type === 'text' && /[\r\n]/.test(value))) {
        throw new Error('Invalid build note');
      }
    }
    if (projectGates.some(el => typeof project.gates?.[el.dataset.buildGate] !== 'boolean')) {
      throw new Error('Invalid checklist');
    }
    return project;
  }

  function renderBuild() {
    chassis();
    printPlan();
    joints();
    gears();
    servo();
    integration();
    effector();
    documentBuild();
  }

  function applyBuild(project) {
    for (const el of projectFields) el.value = project.fields[el.dataset.rb];
    for (const el of projectGates) el.checked = project.gates[el.dataset.buildGate];
    for (const el of jointOptions) el.setAttribute('aria-pressed', String(el.dataset.joint === project.joint));
    renderBuild();
    if (twin) twin.reset();
  }

  function announce(message) {
    if (projectStatus.textContent !== message) projectStatus.textContent = message;
  }

  function saveDraft(message = 'Draft saved in this browser.') {
    revision++;
    try {
      localStorage.setItem(storageKey, JSON.stringify(readBuild()));
      announce(message);
    } catch {
      announce('Browser autosave is unavailable. Save a project file to keep your build.');
    }
  }

  function replaceBuild(project, message) {
    previousProject = readBuild();
    restoreButton.hidden = false;
    applyBuild(project);
    saveDraft(message);
  }

  function downloadBuild(data, suffix, type) {
    const name = $('[data-rb="robot-name"]').value.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '') || 'robot-build';
    const url = URL.createObjectURL(new Blob([data], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name + suffix;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadRecord() {
    documentBuild();
    const specs = specRows().map(([subsystem, settings, result]) => subsystem + ' · ' + settings + ' · ' + result);
    const checklist = projectGates.map(el =>
      (el.checked ? '[x] ' : '[ ] ') + el.labels[0].textContent.trim()
    );
    const trials = state.effector.results.map((result, index) =>
      'Trial ' + (index + 1) + ' · ' + (result.ok ? 'Pass' : 'Revise') + ' · ' + result.why
    );
    const record = [
      ($('[data-rb="robot-name"]').value.trim() || 'Robot build') + ' · Build record',
      '',
      'Task',
      $('[data-rb="robot-job"]').value.trim() || 'No task entered.',
      '',
      'Revision note',
      $('[data-rb="robot-change"]').value.trim() || 'No revision entered.',
      '',
      'Engineering summary draft',
      $('#rb-summary').textContent,
      '',
      'Configured specifications and model results',
      ...specs,
      '',
      'Bring-up checklist',
      ...checklist,
      '',
      'End-effector simulation',
      ...trials,
      '',
      'Simulation results are predictions. Record physical test evidence separately.',
      ''
    ].join('\n');
    downloadBuild(record, '-build-record.txt', 'text/plain;charset=utf-8');
    announce('Build record downloaded.');
  }

  const starter = readBuild();
  $('#rb-new-project').addEventListener('click', () => {
    const fields = { ...starter.fields, 'robot-name': '', 'robot-job': '', 'robot-change': '' };
    const gates = Object.fromEntries(projectGates.map(el => [el.dataset.buildGate, false]));
    replaceBuild({ ...starter, fields, gates }, 'New build ready. Restore draft brings back the previous build.');
  });
  $('#rb-save-project').addEventListener('click', () => {
    downloadBuild(JSON.stringify(readBuild(), null, 2), '.robot-build.json', 'application/json');
    announce('Editable build project downloaded.');
  });
  $('#rb-export-record').addEventListener('click', downloadRecord);
  restoreButton.addEventListener('click', () => replaceBuild(previousProject, 'Previous build restored.'));

  const projectFile = $('#rb-project-file');
  let openRequest = 0;
  $('#rb-open-project').addEventListener('click', () => projectFile.click());
  projectFile.addEventListener('change', async () => {
    const file = projectFile.files[0];
    projectFile.value = '';
    if (!file) return;
    const startedAt = revision;
    const request = ++openRequest;
    try {
      if (file.size > 64_000) throw new Error('Build project too large');
      const project = validateBuild(JSON.parse(await file.text()));
      if (request !== openRequest) return;
      if (startedAt !== revision) {
        announce('The build changed while the file was opening. Open it again to replace the draft.');
        return;
      }
      replaceBuild(project, 'Build opened. Restore draft brings back the previous build.');
    } catch {
      if (request === openRequest) announce('Could not open that file. Choose a valid Robot Build Studio project.');
    }
  });

  projectFields.forEach(el => {
    const update = () => {
      handlers[el.dataset.rb]();
      saveDraft();
    };
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  });

  $$('[data-joint]').forEach((b) =>
    b.addEventListener('click', () => {
      $$('[data-joint]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      joints();
      saveDraft();
    })
  );

  // Chassis presets
  const chassisPresets = {
    balanced: { length: 140, width: 120, clearance: 10, 'batt-pos': 50 },
    compact: { length: 115, width: 105, clearance: 12, 'batt-pos': 48 },
    rearheavy: { length: 140, width: 120, clearance: 10, 'batt-pos': 20 },
    oversize: { length: 168, width: 140, clearance: 6, 'batt-pos': 50 }
  };
  $$('[data-chassis-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = chassisPresets[btn.dataset.chassisPreset];
      if (!p) return;
      Object.entries(p).forEach(([k, v]) => {
        const input = $(`[data-rb="${k}"]`);
        if (input) input.value = v;
      });
      chassis();
      saveDraft();
    });
  });

  // Slicer presets
  const printPresets = {
    draft: { layer: 0.28, walls: 2, infill: 15, orientation: 'flat' },
    structural: { layer: 0.2, walls: 4, infill: 30, orientation: 'flat' },
    overkill: { layer: 0.12, walls: 5, infill: 55, orientation: 'tilted' }
  };
  $$('[data-print-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = printPresets[btn.dataset.printPreset];
      if (!p) return;
      Object.entries(p).forEach(([k, v]) => {
        const input = $(`[data-rb="${k}"]`);
        if (input) input.value = v;
      });
      printPlan();
      saveDraft();
    });
  });

  // Gear presets
  const gearPresets = {
    overdrive: { driver: 24, driven: 12 },
    direct: { driver: 20, driven: 20 },
    climber: { driver: 12, driven: 36 },
    winch: { driver: 10, driven: 50 }
  };
  $$('[data-gear-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = gearPresets[btn.dataset.gearPreset];
      if (!p) return;
      $('[data-rb="driver"]').value = p.driver;
      $('[data-rb="driven"]').value = p.driven;
      gears();
      saveDraft();
    });
  });

  // Servo pose presets
  $$('[data-servo-pose]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const angleInput = $('[data-rb="angle"]');
      if (angleInput) {
        angleInput.value = btn.dataset.servoPose;
        servo();
        saveDraft();
      }
    });
  });

  // End-effector trial button
  const runTrialsBtn = $('#rb-run-trials');
  if (runTrialsBtn) {
    runTrialsBtn.addEventListener('click', () => {
      effector();
    });
  }

  projectGates.forEach(el => el.addEventListener('change', () => {
    integration();
    saveDraft();
  }));
  $('#rb-make-summary').addEventListener('click', documentBuild);

  let initialBuild = starter;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) initialBuild = validateBuild(JSON.parse(saved));
  } catch {
    announce('The browser draft could not be loaded. You can open a saved build project.');
  }
  applyBuild(initialBuild);
  initQuiz();
  initBenchTabs();

  function initBenchTabs() {
    const app = $('[data-creation-app]');
    const tabs = $$('[data-bench-tab]');
    const benches = $$('[data-bench]');
    const showAllBtn = $('#rb-show-all-benches');
    if (!app || !tabs.length || !benches.length) return;

    let activeIndex = 0;
    let showAll = false;

    function syncBenches() {
      tabs.forEach((tab, idx) => {
        const selected = idx === activeIndex;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });
      benches.forEach((bench, idx) => {
        bench.classList.toggle('is-hidden-bench', !showAll && idx !== activeIndex);
      });
      if (showAllBtn) {
        showAllBtn.setAttribute('aria-pressed', String(showAll));
        showAllBtn.textContent = showAll ? 'Single Bench View' : 'All 8 Benches';
      }
      if (activeIndex === 3 || showAll) drawGearCanvas();
      benchView.active = activeIndex;
      benchView.showAll = showAll;
      drawTwin();
    }

    function activateBench(idx, shouldScroll = false) {
      activeIndex = Math.max(0, Math.min(benches.length - 1, idx));
      if (showAll) showAll = false;
      syncBenches();
      if (shouldScroll) {
        app.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        tabs[activeIndex]?.focus({ preventScroll: true });
      }
    }

    openBench = (idx) => {
      activateBench(idx, false);
      tabs[activeIndex]?.focus({ preventScroll: true });
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activateBench(idx, false));
      tab.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          e.preventDefault();
          activateBench(next, false);
          tabs[next].focus();
        }
      });
    });

    if (showAllBtn) {
      showAllBtn.addEventListener('click', () => {
        showAll = !showAll;
        syncBenches();
      });
    }

    $$('[data-open-bench]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activateBench(Number(btn.dataset.openBench) || 0, true);
      });
    });

    $$('.rb-route a').forEach((link, idx) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        activateBench(idx, true);
      });
    });

    syncBenches();
  }

  // Gentle animation loop for the meshing gear train (Mission 04)
  if (!reducedMotion && window.SimKit && typeof window.SimKit.loop === 'function') {
    window.SimKit.loop((dt) => {
      gearPhase += dt * 1.8;
      drawGearCanvas();
    }, { el: SimKit.stage('#rb-gear-canvas') });
  }
})();
