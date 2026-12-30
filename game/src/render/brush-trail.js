// Renders a silky, luminous melted-frost brush ribbon (zero mechanical zipper artifacts)
// plus two expressive top-down sweepers actively brushing ahead of the stone with flying frost mist.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

function drawTopDownSweeper(ctx, x, y, heading, side, team, strokePhase) {
  // side: -1 (top/left flank of stone) or +1 (bottom/right flank of stone)
  const meta = TEAM_META[team];
  const jacket = team === TEAMS.VERMILION ? '#C83226' : '#1B4985';
  const jacketHi = team === TEAMS.VERMILION ? '#EB6052' : '#3C7AD0';
  const jacketDark = team === TEAMS.VERMILION ? '#6E140E' : '#0D2345';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);

  // Position athlete flanking beside the running path, leaning in toward the broom head
  const bodyX = -6;
  const bodyY = side * 46;
  const headX = 36 + Math.sin(strokePhase) * 4;
  const headY = side * 4 + Math.sin(strokePhase) * 10;

  // Soft athlete shadow on ice
  ctx.save();
  ctx.fillStyle = 'rgba(14, 34, 48, 0.24)';
  ctx.beginPath();
  ctx.ellipse(bodyX + 4, bodyY + 6, 18, 22, side * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Broom shaft from hands down to broom pad
  const leadHandX = bodyX + 16;
  const leadHandY = bodyY - side * 16;
  const trailHandX = bodyX - 4;
  const trailHandY = bodyY - side * 6;

  // Broom shaft shadow
  ctx.strokeStyle = 'rgba(16, 32, 44, 0.26)';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(trailHandX + 2, trailHandY + 4);
  ctx.lineTo(headX + 2, headY + 4);
  ctx.stroke();

  // Walnut broom shaft + gold ferrule
  ctx.strokeStyle = '#3F291D';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(trailHandX, trailHandY);
  ctx.lineTo(headX, headY);
  ctx.stroke();

  // Gold grip highlight band
  ctx.strokeStyle = '#EDC454';
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(leadHandX + (headX - leadHandX) * 0.65, leadHandY + (headY - leadHandY) * 0.65);
  ctx.lineTo(leadHandX + (headX - leadHandX) * 0.80, leadHandY + (headY - leadHandY) * 0.80);
  ctx.stroke();

  // Active broom head pad + frost swirl cloud
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(side * 0.14);
  // Frost mist puff kicked up by rapid sweeping
  const puffGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
  puffGrad.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
  puffGrad.addColorStop(0.55, 'rgba(178, 234, 255, 0.42)');
  puffGrad.addColorStop(1, 'rgba(178, 234, 255, 0)');
  ctx.fillStyle = puffGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  // Broom pad
  ctx.fillStyle = '#13283B';
  ctx.strokeStyle = '#F2FAFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-5, -16, 10, 32, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Athlete arms reaching forward onto the shaft
  ctx.strokeStyle = jacket;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bodyX + 4, bodyY - side * 12);
  ctx.lineTo(leadHandX, leadHandY);
  ctx.moveTo(bodyX - 6, bodyY + side * 6);
  ctx.lineTo(trailHandX, trailHandY);
  ctx.stroke();

  // Dark gloved hands gripping the broom
  ctx.fillStyle = '#1B2229';
  ctx.beginPath();
  ctx.arc(leadHandX, leadHandY, 4.5, 0, Math.PI * 2);
  ctx.arc(trailHandX, trailHandY, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Sweeper torso / shoulders (angled athletically along the sheet)
  ctx.save();
  ctx.translate(bodyX, bodyY);
  ctx.rotate(-side * 0.36);

  // Outer jacket shoulders
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 19, 0, 0, Math.PI * 2);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = jacketDark;
  ctx.stroke();

  // Subtle gold club piping along jacket shoulder
  ctx.beginPath();
  ctx.ellipse(-2, 0, 7, 15, 0, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.strokeStyle = '#F0C85A';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Highlight on top shoulder
  ctx.beginPath();
  ctx.ellipse(3, -side * 5, 5, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = jacketHi;
  ctx.fill();

  // Head / knit club cap seen from above
  ctx.beginPath();
  ctx.arc(4, 0, 9.2, 0, Math.PI * 2);
  ctx.fillStyle = '#1F1B1A';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = meta.soft;
  ctx.stroke();

  // Knit cap highlight crown
  ctx.beginPath();
  ctx.arc(2.5, -2.5, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function drawBrushTrailAndBroom(ctx, state) {
  const trail = state.brushTrail;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  if (trail && trail.length >= 2) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Trace ONE continuous smooth path so alpha strokes never overlap into segmented beads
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

    // 1. Wide atmospheric glacial-cyan halo (fades gracefully from tail to bright fresh frost ahead)
    const haloGrad = ctx.createLinearGradient(ax, ay, bx, by);
    haloGrad.addColorStop(0, 'rgba(66, 152, 202, 0.12)');
    haloGrad.addColorStop(0.5, 'rgba(72, 162, 214, 0.30)');
    haloGrad.addColorStop(1, 'rgba(84, 184, 236, 0.48)');
    traceTrail();
    ctx.strokeStyle = haloGrad;
    ctx.lineWidth = 30;
    ctx.stroke();

    // 2. Crisp frost-blue mid sheen
    const midGrad = ctx.createLinearGradient(ax, ay, bx, by);
    midGrad.addColorStop(0, 'rgba(166, 226, 250, 0.25)');
    midGrad.addColorStop(0.6, 'rgba(182, 236, 255, 0.56)');
    midGrad.addColorStop(1, 'rgba(210, 246, 255, 0.80)');
    traceTrail();
    ctx.strokeStyle = midGrad;
    ctx.lineWidth = 19;
    ctx.stroke();

    // 3. Silky melted-silver pure white mirror core
    const coreGrad = ctx.createLinearGradient(ax, ay, bx, by);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    coreGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.82)');
    coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
    traceTrail();
    ctx.strokeStyle = coreGrad;
    ctx.lineWidth = 9.5;
    ctx.stroke();

    // 4. Subtle delicate ice-crystal mist flecks along the swept flanks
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
      ctx.fillStyle = `rgba(255, 255, 255, ${0.32 + 0.52 * t})`;
      ctx.fill();
    }
  }

  // Draw expressive top-down sweeper pair brushing hard ahead of the sliding stone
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

        // Motion energy arcs right in front of the stone's running path
        ctx.save();
        ctx.translate(sx + ux * 34, sy + uy * 34);
        ctx.rotate(heading);
        ctx.strokeStyle = 'rgba(130, 214, 250, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 20, -0.9, 0.9);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(8, 0, 15, -0.85, 0.85);
        ctx.stroke();
        ctx.restore();

        // Lead sweeper (upper flank) + secondary sweeper (lower flank, staggered forward to keep sightlines clean)
        drawTopDownSweeper(ctx, sx + ux * 6, sy + uy * 6, heading, -1, stone.team, state.sweepTimeSec * 24);
        drawTopDownSweeper(ctx, sx + ux * 28, sy + uy * 28, heading, 1, stone.team, state.sweepTimeSec * 24 + Math.PI);
      }
    }
  }

  ctx.restore();
}
