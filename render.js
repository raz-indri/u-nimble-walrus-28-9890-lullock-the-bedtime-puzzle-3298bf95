// render.js — drawing the night on the canvas.
// One clear job: turn the game state (sky, rings, dim, breath) into pixels.
// Everything is drawn in code — no images — in a calm low-contrast palette
// that stays readable as the scene darkens.

import { brightness, skyColors } from './dim.js';
import { breathLabel } from './breath.js';

function lanternColor(glow) {
  // Warm amber, brighter while a ring sits near its mark.
  const base = 150 + Math.round(105 * glow);
  return `rgba(255, ${base}, 120, ${0.75 + 0.25 * glow})`;
}

export function drawScene(ctx, w, h, state) {
  const { sky, puzzle, dim, breath, mode } = state;
  const bright = brightness(dim);
  const colors = skyColors(dim);

  // Sky gradient, deep indigo fading toward near-black as the night deepens.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, colors.top);
  grad.addColorStop(1, colors.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Stars, fading a little with the dimming, twinkling slowly.
  for (const s of sky.stars) {
    const tw = 0.45 + 0.35 * Math.sin(s.twinkle);
    ctx.fillStyle = `rgba(220, 224, 255, ${(tw * bright).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // A soft moon, low and quiet, dimming with the rest of the sky.
  const moonHalo = ctx.createRadialGradient(w - 150, 110, 10, w - 150, 110, 90);
  moonHalo.addColorStop(0, `rgba(235, 230, 205, ${(0.22 * bright).toFixed(3)})`);
  moonHalo.addColorStop(1, 'rgba(235, 230, 205, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(w - 150, 110, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(235, 230, 205, ${(0.5 * bright).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(w - 150, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(200, 195, 170, ${(0.35 * bright).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(w - 165, 100, 9, 0, Math.PI * 2);
  ctx.arc(w - 138, 122, 6, 0, Math.PI * 2);
  ctx.fill();

  // Fireflies drifting low across the scene.
  for (const f of sky.fireflies) {
    const glow = 0.35 + 0.3 * Math.sin(f.phase * 2);
    ctx.fillStyle = `rgba(190, 230, 160, ${(glow * bright).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = w / 2;
  const cy = h / 2 + 18;

  if (mode === 'breath' || mode === 'close') {
    drawBreath(ctx, w, h, cx, cy, breath, bright, mode);
    return;
  }

  // Title, always soft, always the same quiet words.
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(232, 228, 248, ${(0.9 * bright + 0.1).toFixed(3)})`;
  ctx.font = '34px Georgia, serif';
  ctx.fillText('Lullock', cx, 74);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = `rgba(198, 192, 224, ${(0.75 * bright + 0.1).toFixed(3)})`;
  ctx.fillText('a lantern-constellation wind-down', cx, 102);

  // The constellation marks: faint star-points the lanterns must meet.
  for (const ring of puzzle.rings) {
    const mx = cx + Math.cos(ring.target) * ring.radius;
    const my = cy + Math.sin(ring.target) * ring.radius;
    ctx.strokeStyle = `rgba(190, 200, 255, ${(0.4 * bright + 0.08).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(210, 215, 255, ${(0.55 * bright + 0.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // The three rings and their lanterns.
  for (const ring of puzzle.rings) {
    const selected = puzzle.selected === ring.index && !ring.settled;
    const alpha = ring.settled ? 0.85 : 0.55 + 0.3 * ring.glow;
    ctx.strokeStyle = `rgba(150, 160, 220, ${(alpha * bright).toFixed(3)})`;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    if (selected) {
      ctx.strokeStyle = `rgba(255, 220, 150, ${(0.35 * bright).toFixed(3)})`;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const off of ring.lanterns) {
      const a = ring.angle + off;
      const lx = cx + Math.cos(a) * ring.radius;
      const ly = cy + Math.sin(a) * ring.radius;
      const glowR = 10 + ring.glow * 12;
      const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, glowR + 10);
      halo.addColorStop(0, `rgba(255, 200, 110, ${(0.5 * (0.4 + ring.glow)).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, glowR + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lanternColor(ring.glow);
      ctx.beginPath();
      ctx.arc(lx, ly, 6 + ring.glow * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The quiet centre: a small lantern that holds the whole puzzle together.
  ctx.fillStyle = `rgba(255, 214, 140, ${(0.8 * bright + 0.1).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(40, 30, 70, 0.9)`;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Gentle guidance line, different once a ring is ready to settle.
  ctx.textAlign = 'center';
  ctx.font = '17px Georgia, serif';
  const sel = puzzle.rings[puzzle.selected];
  const ready = sel && !sel.settled && puzzle.rings[puzzle.selected].glow > 0.6;
  ctx.fillStyle = `rgba(226, 222, 245, ${(0.85 * bright + 0.1).toFixed(3)})`;
  if (ready) {
    ctx.fillText('the lanterns meet the stars — press space to settle the ring', cx, h - 96);
  } else if (puzzle.settledCount > 0) {
    ctx.fillText('so slowly… turn the next ring until its lanterns meet the stars', cx, h - 96);
  } else {
    ctx.fillText('turn a ring until its lanterns meet the stars, then settle it', cx, h - 96);
  }

  // Three small moths show how far the night has deepened — no numbers, ever.
  for (let i = 0; i < 3; i++) {
    const mx = cx - 24 + i * 24;
    const my = h - 62;
    ctx.fillStyle = i < puzzle.settledCount
      ? `rgba(255, 210, 130, 0.9)`
      : `rgba(160, 155, 200, ${(0.35 * bright + 0.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx - 4, my, 4, 0, Math.PI * 2);
    ctx.arc(mx + 4, my, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBreath(ctx, w, h, cx, cy, breath, bright, mode) {
  const haloR = 60 + breath.halo * 130;
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR + 60);
  halo.addColorStop(0, `rgba(180, 200, 255, ${0.28 + breath.halo * 0.22})`);
  halo.addColorStop(1, 'rgba(180, 200, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR + 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 226, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240, 236, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(238, 234, 252, 0.92)';
  ctx.font = '30px Georgia, serif';
  ctx.fillText(breathLabel(breath), cx, cy - haloR - 34);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = 'rgba(198, 192, 224, 0.75)';
  if (mode === 'breath') {
    ctx.fillText('let the halo grow as you breathe in, and settle as you breathe out', cx, h - 96);
  } else {
    ctx.fillText('press any key, or click, to begin again', cx, h - 96);
  }
}
