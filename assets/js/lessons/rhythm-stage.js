(() => {
  const LANES = [80, 240, 400];
  const LANE_KEYS = ['A  ←', 'S  ↓', 'D  →'];
  const themes = {
    drum: ['#ff9364', '#ffda79', '#72e5cb'],
    piano: ['#8bdcff', '#d2c1ff', '#ffaabd'],
    neon: ['#54f9dd', '#ff78cd', '#d8ff72']
  };
  window.drawRhythmStage = function (ctx, g, {
      config, notes, song, tick, ticksPerBeat, endTick, laneGlow, beatPulse,
      flashText, flashTimer, flashColor, lastOffsetMs, TARGET_Y, fallSpeed, perfectWindow
  }) {
    const { W, H } = g;
    const colors = themes[config.theme] || themes.drum;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#10132c');
    bg.addColorStop(1, '#282049');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (song) {
      const spacing = ticksPerBeat * fallSpeed();
      ctx.fillStyle = '#ffffff19';
      for (let y = TARGET_Y + (tick % ticksPerBeat) * fallSpeed() + spacing; y >= 0; y -= spacing)
        ctx.fillRect(0, y, W, 1);
    }
    LANES.forEach((x, i) => {
      const grad = ctx.createLinearGradient(0, 0, 0, TARGET_Y);
      grad.addColorStop(0, colors[i] + '04');
      grad.addColorStop(1, colors[i] + (laneGlow[i] ? '66' : '22'));
      ctx.fillStyle = grad;
      ctx.fillRect(x - 79, 0, 158, H);
      // The edge lights follow the melody and the player's taps.
      const energy = g.reducedMotion ? 0 : beatPulse + laneGlow[i];
      for (let j = 0; j < 16; j++) {
        const width = 3 + energy * .65 * (1 + Math.cos(j * .85 + i));
        ctx.fillStyle = colors[i] + (j < 3 + energy ? '80' : '28');
        ctx.fillRect(x - 74, 218 - j * 13, width, 6);
        ctx.fillRect(x + 74 - width, 218 - j * 13, width, 6);
      }
      ctx.strokeStyle = colors[i] + '88';
      ctx.strokeRect(x - 36, TARGET_Y - 12, 72, 24);
    });

    // Perfect zone band + target line (pulses on the beat)
    const pw = perfectWindow();
    if (g.xray) {
      ctx.fillStyle = 'rgba(134,239,172,0.12)';
      ctx.fillRect(20, TARGET_Y - pw * 2, W - 40, pw * 4);
      ctx.fillStyle = 'rgba(250,204,21,0.18)';
      ctx.fillRect(20, TARGET_Y - pw, W - 40, pw * 2);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(20, TARGET_Y - pw, W - 40, pw * 2);
    }
    ctx.strokeStyle = '#fff3cd';
    ctx.lineWidth = 3 + (g.reducedMotion ? 0 : beatPulse * 0.4);
    ctx.beginPath(); ctx.moveTo(20, TARGET_Y); ctx.lineTo(W - 20, TARGET_Y); ctx.stroke();
    ctx.lineWidth = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    LANES.forEach((x, i) => {
      const pulse = g.reducedMotion ? 0 : laneGlow[i] / 10;
      ctx.fillStyle = colors[i];
      ctx.fillRect(x - 62, 268 + pulse * 4, 124, 26 - pulse * 4);
      ctx.fillStyle = '#10132c';
      ctx.font = 'bold 16px system-ui';
      ctx.fillText(LANE_KEYS[i], x, 281 + pulse * 2);
      if (pulse) {
        ctx.strokeStyle = colors[i];
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.ellipse(x, TARGET_Y, 65 - 31 * pulse, 34 - 22 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, 267);
    ctx.clip();
    notes.forEach(n => {
      const x = LANES[n.lane], color = colors[n.lane];
      ctx.save();
      ctx.translate(x, n.y);
      if (song) {
        const length = Math.max(0, n.beats * ticksPerBeat * fallSpeed() - 16);
        ctx.fillStyle = color + '68';
        ctx.fillRect(-6, -length, 12, length);
        ctx.fillStyle = color;
        ctx.fillRect(-6, -length, 12, 2);
      }
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = config.theme === 'neon' ? 14 : 4;
      ctx.beginPath();
      if (config.theme === 'drum') ctx.ellipse(0, 0, 32, 12, 0, 0, Math.PI * 2);
      else ctx.roundRect(-32, -11, 64, 22, config.theme === 'piano' ? 3 : 11);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffffbb';
      ctx.stroke();
      ctx.fillStyle = '#111831';
      ctx.font = 'bold 15px system-ui';
      ctx.fillText(n.label || ['C','E','G'][n.lane], 0, 0);
      ctx.restore();
    });
    ctx.restore();
    if (song) {
      ctx.fillStyle = '#80ffe6';
      ctx.fillRect(0, 0, W * Math.max(0, tick / endTick), 4);
      if (tick < 0 && g.state === 'playing') {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 27px system-ui';
        ctx.fillText(tick < -4 * ticksPerBeat ? '♪' : Math.ceil(-tick / ticksPerBeat), 30, 42);
      }
    }

    if (flashTimer > 0) {
      ctx.globalAlpha = Math.min(1, flashTimer / 15);
      ctx.font = '800 16px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillStyle = flashColor;
      ctx.fillText(flashText, 160, 42);
      ctx.globalAlpha = 1;
    }

    if (g.xray) {
      const pwMs = Math.round((pw / (fallSpeed() * 60)) * 1000);
      const offTxt = lastOffsetMs == null ? '—' : (lastOffsetMs >= 0 ? `+${lastOffsetMs}` : lastOffsetMs) + ' ms';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`X-RAY · Perfect ±${pw}px (±${pwMs}ms) · Good ±${pw * 2}px · Last: ${offTxt}`, 8, 16);
    }
  };
})();
