// Renders a silky, luminous melted-frost brush ribbon plus two unmistakable top-down sweepers
// in warm ivory club vests (zero palette clash with Vermilion/Indigo stones) with bamboo broom shafts.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

export function drawBrushTrailAndBroom(ctx, state) {
  const trail = state.brushTrail;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  if (trail && trail.length >= 2) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const traceTrail = () => {
      ctx.beginPath();
      ctx.moveTo(worldToCanvasX(trail[0].x), worldToCanvasY(trail[0].y));
      for (let i = 1; i < trail.length; i += 1) {
        ctx.lineTo(worldToCanvasX(trail[i].x), worldToCanvasY(trail[i].y));
      }
    };

    const t0 = trail[0];
    const tEnd = trail[trail.length - 1];
    const ax = worldToCanvasX(t0.x);
    const ay = worldToCanvasY(t0.y);
    const bx = worldToCanvasX(tEnd.x);
    const by = worldToCanvasY(tEnd.y);

    // 1. Atmospheric glacial-cyan frost halo
    const haloGrad = ctx.createLinearGradient(ax, ay, bx, by);
    haloGrad.addColorStop(0, 'rgba(54, 152, 206, 0.14)');
    haloGrad.addColorStop(0.5, 'rgba(66, 166, 222, 0.34)');
    haloGrad.addColorStop(1, 'rgba(78, 186, 240, 0.54)');
    traceTrail();
    ctx.strokeStyle = haloGrad;
    ctx.lineWidth = 30;
    ctx.stroke();

    // 2. Crisp frost-blue sheen
    const midGrad = ctx.createLinearGradient(ax, ay, bx, by);
    midGrad.addColorStop(0, 'rgba(168, 228, 252, 0.28)');
    midGrad.addColorStop(0.6, 'rgba(186, 238, 255, 0.62)');
    midGrad.addColorStop(1, 'rgba(218, 248, 255, 0.86)');
    traceTrail();
    ctx.strokeStyle = midGrad;
    ctx.lineWidth = 19;
    ctx.stroke();

    // 3. Silky melted-silver pure white mirror core
    const coreGrad = ctx.createLinearGradient(ax, ay, bx, by);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
    coreGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.86)');
    coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0.99)');
    traceTrail();
    ctx.strokeStyle = coreGrad;
    ctx.lineWidth = 9.5;
    ctx.stroke();

    // 4. Delicate scattered frost mist crystals along swept flanks
    const n = trail.length;
    for (let i = 4; i < n; i += 4) {
      const pt = trail[i];
      const t = i / (n - 1);
      const cx = worldToCanvasX(pt.x);
      const cy = worldToCanvasY(pt.y);
      const px = -pt.uy;
      const py = pt.ux;
      const side = i % 8 === 0 ? 1 : -1;
      const spread = 10 + ((i * 17) % 10) * 1.1;
      ctx.beginPath();
      ctx.arc(cx + px * side * spread, cy + py * side * spread, 1.3 + (i % 3) * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + 0.52 * t})`;
      ctx.fill();
    }
  }

  // Draw top-down sweepers flanking cleanly outside the stone's path with unmistakable ivory vests & bamboo brooms
  if (state.isSweeping && state.activeStoneId !== null) {
    const stone = state.stones.find((s) => s.id === state.activeStoneId);
    if (stone && stone.active) {
      const speed = Math.hypot(stone.vx, stone.vy);
      if (speed > 0.1) {
        const ux = stone.vx / speed;
        const uy = stone.vy / speed;
        const heading = Math.atan2(uy, ux);
        const sx = worldToCanvasX(stone.x);
        const sy = worldToCanvasY(stone.y);

        // Clean single lead sweeper on the open upper flank (zero crowding against lower guard/unswept arc!)
        drawTopDownSweeper(ctx, sx + ux * 16, sy + uy * 16, heading, -1, stone.team, state.sweepTimeSec * 24);
      }
    }
  }

  ctx.restore();
}

function drawTopDownSweeper(ctx, x, y, heading, side, team, strokePhase) {
  const accent = team === TEAMS.VERMILION ? TEAM_META.vermilion.color : TEAM_META.indigo.color;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);

  // Cleanly spaced off the stone's upper flank so silhouette NEVER overlaps or looks like a stone
  const bodyX = 14;
  const bodyY = side * 56;
  const headX = 36 + Math.sin(strokePhase) * 3;
  const headY = Math.sin(strokePhase) * 8;

  // Soft shadow on ice
  ctx.fillStyle = 'rgba(14, 34, 48, 0.20)';
  ctx.beginPath();
  ctx.ellipse(bodyX + 4, bodyY + 6, 15, 21, side * 0.25, 0, Math.PI * 2);
  ctx.fill();

  const leadHandX = bodyX + 10;
  const leadHandY = bodyY - side * 20;
  const trailHandX = bodyX - 6;
  const trailHandY = bodyY - side * 8;

  // Broom shaft shadow
  ctx.strokeStyle = 'rgba(16, 32, 44, 0.24)';
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(trailHandX + 2, trailHandY + 4);
  ctx.lineTo(headX + 2, headY + 4);
  ctx.stroke();

  // Warm honey-bamboo broom shaft (reads immediately as a broom, not a stone)
  ctx.strokeStyle = '#B87B36';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(trailHandX, trailHandY);
  ctx.lineTo(headX, headY);
  ctx.stroke();
  ctx.strokeStyle = '#F3D284';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(trailHandX, trailHandY);
  ctx.lineTo(headX, headY);
  ctx.stroke();

  // Active broom head + frost cloud directly ahead of stone's running path
  ctx.save();
  ctx.translate(headX, headY);
  const puff = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
  puff.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
  puff.addColorStop(0.55, 'rgba(168, 232, 255, 0.45)');
  puff.addColorStop(1, 'rgba(168, 232, 255, 0)');
  ctx.fillStyle = puff;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#182F42';
  ctx.strokeStyle = '#F6FCFF';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-5, -17, 10, 34, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Warm cream/ivory athletic sleeves reaching to broom shaft (zero clash with dark stones!)
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 8.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bodyX + 4, bodyY - side * 12);
  ctx.lineTo(leadHandX, leadHandY);
  ctx.moveTo(bodyX - 6, bodyY + side * 6);
  ctx.lineTo(trailHandX, trailHandY);
  ctx.stroke();

  // Gloved hands
  ctx.fillStyle = '#2B2420';
  ctx.beginPath();
  ctx.arc(leadHandX, leadHandY, 4.2, 0, Math.PI * 2);
  ctx.arc(trailHandX, trailHandY, 4.0, 0, Math.PI * 2);
  ctx.fill();

  // Sweeper torso in crisp ivory club vest with subtle team-colored shoulder stripe
  ctx.save();
  ctx.translate(bodyX, bodyY);
  ctx.rotate(-side * 0.34);

  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 18, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#F7F0E0';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#4A3E35';
  ctx.stroke();

  // Team-color athletic collar & shoulder stripe
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.5, 14, 0, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(4, 0, 8.2, 0, Math.PI * 2);
  ctx.fillStyle = '#2A221E';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#E8D9BC';
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
