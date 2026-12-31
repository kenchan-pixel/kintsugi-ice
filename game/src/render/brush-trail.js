// Renders the silky melted-frost brush ribbon and an articulated, grounded top-down curler sweeping
// ahead of the stone (human shoulder/arm/boot silhouette + warm walnut broom + flying frost spray).

import { SHEET_LAYOUT, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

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
    haloGrad.addColorStop(1, 'rgba(78, 186, 240, 0.56)');
    traceTrail();
    ctx.strokeStyle = haloGrad;
    ctx.lineWidth = 30;
    ctx.stroke();

    // 2. Crisp frost-blue sheen
    const midGrad = ctx.createLinearGradient(ax, ay, bx, by);
    midGrad.addColorStop(0, 'rgba(168, 228, 252, 0.28)');
    midGrad.addColorStop(0.6, 'rgba(186, 238, 255, 0.62)');
    midGrad.addColorStop(1, 'rgba(218, 248, 255, 0.88)');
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

    // 4. Sleek golden fast-lane inlay & badge where the swept rock physically rode a Kintsugi seam
    const seamPts = trail.filter((p) => p.onSeam);
    if (seamPts.length >= 3) {
      ctx.beginPath();
      ctx.moveTo(worldToCanvasX(seamPts[0].x), worldToCanvasY(seamPts[0].y));
      for (let i = 1; i < seamPts.length; i += 1) {
        ctx.lineTo(worldToCanvasX(seamPts[i].x), worldToCanvasY(seamPts[i].y));
      }
      ctx.strokeStyle = 'rgba(255, 206, 48, 0.38)';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = '#E8A30C';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = '#FFFCE6';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      for (const frac of [0.30, 0.68]) {
        const pt = seamPts[Math.min(seamPts.length - 1, Math.floor(seamPts.length * frac))];
        ctx.save();
        ctx.translate(worldToCanvasX(pt.x), worldToCanvasY(pt.y));
        ctx.rotate(Math.atan2(pt.uy, pt.ux));
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-4, -3.5);
        ctx.lineTo(2.5, 0);
        ctx.lineTo(-4, 3.5);
        ctx.stroke();
        ctx.restore();
      }

      if (state.phase === 'sliding') {
        const mid = seamPts[Math.floor(seamPts.length * 0.5)];
        const lx = worldToCanvasX(mid.x);
        const ly = worldToCanvasY(mid.y) - 44;
        ctx.beginPath();
        ctx.roundRect(lx - 74, ly - 12, 148, 24, 7);
        ctx.fillStyle = 'rgba(24, 15, 7, 0.90)';
        ctx.fill();
        ctx.strokeStyle = '#FFD24E';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.font = '900 11.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = '#FFE488';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✦ GOLD FAST LANE', lx, ly);
      }
    }

    // 5. Delicate scattered frost crystals along swept flanks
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

  // Articulated top-down curler sweeping ahead of the stone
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
        drawArticulatedSweeper(ctx, sx + ux * 18, sy + uy * 18, heading, stone.team, state.sweepTimeSec * 24);
      }
    }
  }

  ctx.restore();
}

function drawArticulatedSweeper(ctx, x, y, heading, team, strokePhase) {
  const isVerm = team === TEAMS.VERMILION;
  const jacket = isVerm ? '#B82E22' : '#1A457C';
  const jacketDark = isVerm ? '#5E130C' : '#0B203E';
  const jacketHi = isVerm ? '#E25848' : '#356EB8';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);

  // Positioned cleanly above the running corridor (never touching or overlapping the stone silhouette)
  const torsoX = 12;
  const torsoY = -58;
  const padX = 36 + Math.sin(strokePhase) * 3;
  const padY = Math.sin(strokePhase) * 7;

  // Grounded boot stride + soft ice shadow beneath athlete
  ctx.fillStyle = 'rgba(14, 34, 48, 0.22)';
  ctx.beginPath();
  ctx.ellipse(torsoX + 2, torsoY + 7, 22, 14, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Striding curling shoes peeking cleanly beneath shoulders (gives immediate human-athlete read!)
  ctx.fillStyle = '#1E2226';
  ctx.strokeStyle = '#D4DCE2';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(torsoX - 20, torsoY - 8, 12, 6, 3);
  ctx.roundRect(torsoX + 8, torsoY - 12, 12, 6, 3);
  ctx.fill();
  ctx.stroke();

  // Active broom head + bright white frost-spray chevrons directly ahead of the stone
  ctx.save();
  ctx.translate(padX, padY);
  const puff = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  puff.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
  puff.addColorStop(0.55, 'rgba(164, 232, 255, 0.50)');
  puff.addColorStop(1, 'rgba(164, 232, 255, 0)');
  ctx.fillStyle = puff;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  // Tactile bristle sweep motion chevrons right at broom contact
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 19, -0.55, 0.55);
  ctx.moveTo(-10, -14);
  ctx.lineTo(-4, -19);
  ctx.moveTo(-10, 14);
  ctx.lineTo(-4, 19);
  ctx.stroke();

  // Sculpted broom pad
  ctx.fillStyle = '#172C3D';
  ctx.strokeStyle = '#F6FCFF';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-5, -17, 10, 34, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Angled warm walnut/bamboo broom shaft extending cleanly from hands into the broom pad
  const leadHandX = torsoX + 16;
  const leadHandY = torsoY + 24;
  const trailHandX = torsoX - 4;
  const trailHandY = torsoY + 13;

  ctx.strokeStyle = 'rgba(14, 30, 42, 0.24)';
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(trailHandX + 2, trailHandY + 4);
  ctx.lineTo(padX + 2, padY + 4);
  ctx.stroke();

  ctx.strokeStyle = '#8C5824';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(trailHandX - 5, trailHandY - 5);
  ctx.lineTo(padX, padY);
  ctx.stroke();
  ctx.strokeStyle = '#F2CF7C';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(trailHandX - 4, trailHandY - 4);
  ctx.lineTo(padX, padY);
  ctx.stroke();

  // Articulated arms reaching forward onto the broom shaft (human silhouette, distinct from circular stones!)
  ctx.strokeStyle = jacket;
  ctx.lineWidth = 7.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // Front arm (shoulder -> elbow -> lead hand)
  ctx.moveTo(torsoX + 12, torsoY + 4);
  ctx.lineTo(torsoX + 18, torsoY + 14);
  ctx.lineTo(leadHandX, leadHandY);
  // Back arm (shoulder -> elbow -> trail hand)
  ctx.moveTo(torsoX - 11, torsoY + 5);
  ctx.lineTo(torsoX - 12, torsoY + 14);
  ctx.lineTo(trailHandX, trailHandY);
  ctx.stroke();

  // Subtle gold cuff rings & dark gloved hands gripping shaft
  ctx.fillStyle = '#1C1B1A';
  ctx.strokeStyle = '#F0C758';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(leadHandX, leadHandY, 4.0, 0, Math.PI * 2);
  ctx.arc(trailHandX, trailHandY, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Broad athletic jacket shoulders (distinct rectangular-trapezoid human torso, NOT a round egg!)
  ctx.save();
  ctx.translate(torsoX, torsoY);
  ctx.rotate(0.28);

  ctx.beginPath();
  ctx.roundRect(-16, -9, 32, 18, 8);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = jacketDark;
  ctx.stroke();

  // Cream-gold athletic yoke / shoulder stripe linking to Kyoto club palette
  ctx.fillStyle = jacketHi;
  ctx.beginPath();
  ctx.roundRect(-13, -7, 26, 6, 3);
  ctx.fill();

  ctx.strokeStyle = '#F5CF62';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(13, 0);
  ctx.stroke();

  // Distinct dark head + light neck collar looking down at the broom pad
  ctx.beginPath();
  ctx.arc(2, 3, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = '#1F1A17';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#F3E5C8';
  ctx.stroke();

  // Hair sheen
  ctx.beginPath();
  ctx.arc(0.5, 1.5, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fill();

  ctx.restore();
  ctx.restore();
}
