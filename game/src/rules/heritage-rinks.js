// Six playable Heritage Curling Rinks with distinct ice physics (friction, curl, pebble wear, seam carry)
// and atmospheric palettes (ice glaze tint, lantern reflections, and venue signage).

export const HERITAGE_RINKS = Object.freeze([
  ['kyoto', 'KYOTO CEDAR HALL', 'KYOTO CEDAR HALL', 'KYOTO', 1.0, 1.0, 1.0, 1.0, null, 'rgba(255,198,108,0.08)', 'rgba(64,112,122,0.14)'],
  ['sapporo', 'SAPPORO MIDNIGHT LANTERN', 'SAPPORO MIDNIGHT', 'SAPPORO', 0.93, 1.05, 0.85, 1.08, 'rgba(16,36,70,0.34)', 'rgba(255,194,78,0.28)', 'rgba(182,214,238,0.18)'],
  ['hokkaido', 'HOKKAIDO FROZEN LOCH', 'HOKKAIDO LOCH', 'HOKKAIDO', 1.04, 1.18, 1.15, 1.02, 'rgba(64,148,192,0.16)', 'rgba(168,224,255,0.14)', 'rgba(32,92,128,0.16)'],
  ['kanazawa', 'KANAZAWA GOLD-LEAF CLUB', 'KANAZAWA CLUB', 'KANAZAWA', 0.97, 0.96, 0.95, 1.22, 'rgba(176,134,48,0.09)', 'rgba(255,214,96,0.16)', 'rgba(138,98,24,0.15)'],
  ['nagano', 'NAGANO CHAMPIONSHIP SHEET', 'NAGANO ARENA', 'NAGANO', 0.98, 1.10, 1.25, 1.0, 'rgba(38,96,114,0.10)', 'rgba(235,244,255,0.10)', 'rgba(42,86,98,0.15)'],
  ['otaru', 'OTARU HARBOUR FROST', 'OTARU HARBOUR', 'OTARU', 1.07, 1.12, 1.30, 1.05, 'rgba(44,88,108,0.14)', 'rgba(255,192,112,0.12)', 'rgba(48,86,102,0.16)'],
].map(([id, name, subtitle, shortName, frictionScale, curlScale, pebbleWearScale, seamCarryScale, iceTint, railGlow, crestColor]) =>
  Object.freeze({ id, name, subtitle, shortName, frictionScale, curlScale, pebbleWearScale, seamCarryScale, iceTint, railGlow, crestColor }),
));

export function getHeritageRinkById(id) {
  return HERITAGE_RINKS.find((r) => r.id === id) ?? HERITAGE_RINKS[0];
}

export function nextHeritageRinkId(currentId) {
  const idx = HERITAGE_RINKS.findIndex((r) => r.id === currentId);
  return HERITAGE_RINKS[(idx + 1) % HERITAGE_RINKS.length].id;
}
