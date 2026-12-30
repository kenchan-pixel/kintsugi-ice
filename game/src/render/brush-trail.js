// Renders the luminous silver-white swept brush trail and animated curling broom ahead of the sliding stone.
// Visually distinct in color, width, and cross-hatch bristle texture from the dark dashed unswept prediction arc.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

export function drawBrushTrailAndBroom(ctx, state) {
  const trail = state.brushTrail;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  if (trail && trail.length >= 2) {
    // 1. Wide feathered icy-blue frost aura
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(worldToCanvasX(trail[0].x), worldToCanvasY(trail[0].y));
    for (let i = 1; i < trail.length; i += 1) {
      ctx.lineTo(worldToCanvasX(trail[i].x), worldToCanvasY(trail[i].y));
    }
    ctx.strokeStyle = 'rgba(110, 192, 232, 0.42)';
    ctx.lineWidth = 30;
    ctx.stroke();

    // 2. Mid silver-cyan contrast edge so the bright frost ribbon pops clearly at 768x480
    ctx.strokeStyle = 'rgba(72, 152, 194, 0.36)';
    ctx.lineWidth = 21;
    ctx.stroke();

    // 3. Luminous silver-white polished frost ribbon core
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 13;
    ctx.stroke();

    // 4. Soft parallel feathered bristle sheen streaks along the swept frost ribbon
    ctx.strokeStyle = 'rgba(156, 222, 248, 0.50)';
    ctx.lineWidth = 2.2;
    for (let i = 2; i < trail.length - 1; i += 5) {
      const pt = trail[i];
      const cx = worldToCanvasX(pt.x);
      const cy = worldToCanvasY(pt.y);
      const px = -pt.uy;
      const py = pt.ux;
      const halfSpan = 10 + 2 * Math.abs(pt.phase);
      ctx.beginPath();
      ctx.moveTo(cx - px * halfSpan - pt.ux * 4, cy - py * halfSpan - pt.uy * 4);
      ctx.lineTo(cx + px * halfSpan + pt.ux * 4, cy + py * halfSpan + pt.uy * 4);
      ctx.stroke();
    }

    // 5. Fine frost mist flecks along the outer edges of the swept corridor
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 3; i < trail.length; i += 5) {
      const pt = trail[i];
      const side = i % 2 === 0 ? 1 : -1;
      const fx = worldToCanvasX(pt.x) + (-pt.uy) * side * (11 + (i % 4) * 2.2);
      const fy = worldToCanvasY(pt.y) + pt.ux * side * (11 + (i % 4) * 2.2);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw active curling broom head + handle sweeping right in front of the sliding stone
  if (state.isSweeping && state.activeStoneId !== null) {
    const stone = state.stones.find((s) => s.id === state.activeStoneId);
    if (stone && stone.active) {
      const speed = Math.hypot(stone.vx, stone.vy);
      if (speed > 0.1) {
        const ux = stone.vx / speed;
        const uy = stone.vy / speed;
        const px = -uy;
        const py = ux;
        const strokeOffset = Math.sin(state.sweepTimeSec * 28) * 14;
        const headX = worldToCanvasX(stone.x) + ux * 38 + px * strokeOffset;
        const headY = worldToCanvasY(stone.y) + uy * 38 + py * strokeOffset;
        const heading = Math.atan2(uy, ux);

        ctx.save();
        ctx.translate(headX, headY);
        ctx.rotate(heading);

        // Fresh frost puff under broom pad
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fill();

        // Broom shadow
        ctx.fillStyle = 'rgba(18, 32, 42, 0.30)';
        ctx.beginPath();
        ctx.roundRect(-5, -18 + 4, 14, 38, 4);
        ctx.fill();

        // Broom handle extending off to the side
        ctx.strokeStyle = '#3B281E';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(26, -64);
        ctx.stroke();

        // Gold ferrule band on handle
        ctx.strokeStyle = '#E8BE54';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(6, -10);
        ctx.lineTo(9, -18);
        ctx.stroke();

        // High-contrast carbon-blue broom head pad
        ctx.fillStyle = '#18344A';
        ctx.strokeStyle = '#E8F7FF';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-6, -19, 13, 38, 4);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
    }
  }

  ctx.restore();
}
