// Spatial Ice Topography: outer frost drag, venue-specific sheet fall/drift, dynamic stone burn-in tracks,
// and live broadcast Ice-Reader telemetry ([I] key overlay).

const RINK_TOPO = Object.freeze({
  kyoto: { fallY: 0.004, frostEdge: 0.10, label: 'KEEN · FALL +1cm' },
  sapporo: { fallY: -0.006, frostEdge: 0.08, label: 'FAST · FALL -2cm' },
  hokkaido: { fallY: 0.009, frostEdge: 0.16, label: 'FROST · SWING +3cm' },
  kanazawa: { fallY: 0.002, frostEdge: 0.07, label: 'GOLD KEEN · TRUE' },
  nagano: { fallY: -0.005, frostEdge: 0.12, label: 'ARENA · LATE BREAK' },
  otaru: { fallY: 0.011, frostEdge: 0.18, label: 'HEAVY FROST · +3cm' },
});

export function sampleIceSheetCondition(x, y, rinkId = 'kyoto', burnTracks = null) {
  const topo = RINK_TOPO[rinkId] ?? RINK_TOPO.kyoto;
  const edgeRatio = Math.max(0, (Math.abs(y) - 1.25) / 1.15);
  let frictionMult = 1 + edgeRatio * edgeRatio * topo.frostEdge;
  if (burnTracks?.length) {
    let polish = 0;
    for (let i = 0; i < burnTracks.length; i += 1) {
      const bt = burnTracks[i];
      if (Math.abs(bt.x - x) < 0.45 && Math.abs(bt.y - y) < 0.24) polish = Math.min(0.06, polish + 0.015);
    }
    frictionMult -= polish;
  }
  return { frictionMult, driftAccelY: topo.fallY, isFrostBand: edgeRatio > 0.25 };
}

export function recordBurnTrack(burnTracks, stone) {
  if (!burnTracks || stone.x < 1.2 || stone.x > 7.8) return;
  const last = burnTracks[burnTracks.length - 1];
  if (last && Math.hypot(stone.x - last.x, stone.y - last.y) < 0.48) return;
  burnTracks.push({ x: stone.x, y: stone.y });
  if (burnTracks.length > 64) burnTracks.shift();
}

export function describeIceCondition(rinkId = 'kyoto') {
  return (RINK_TOPO[rinkId] ?? RINK_TOPO.kyoto).label;
}
