// Three distinct AI Skip personalities with different guard/draw/takeout/gold-seam tactical priorities.

export const RIVAL_SKIPS = Object.freeze([
  {
    id: 'sora',
    name: 'SORA TAKAHASHI',
    style: 'Draw & Freeze',
    guardBias: 14,
    takeoutBias: -6,
    seamBias: 12,
    precisionNoise: 0.0014,
  },
  {
    id: 'hana',
    name: 'HANA MORI',
    style: 'Kintsugi Take-out',
    guardBias: -6,
    takeoutBias: 20,
    seamBias: 22,
    precisionNoise: 0.0012,
  },
  {
    id: 'kenji',
    name: 'KENJI SATO',
    style: 'Championship Master',
    guardBias: 10,
    takeoutBias: 14,
    seamBias: 18,
    precisionNoise: 0.0007,
  },
]);

export function getRivalSkipById(id) {
  return RIVAL_SKIPS.find((s) => s.id === id) ?? RIVAL_SKIPS[2];
}

export function nextRivalSkipId(currentId) {
  const idx = RIVAL_SKIPS.findIndex((s) => s.id === currentId);
  return RIVAL_SKIPS[(idx + 1) % RIVAL_SKIPS.length].id;
}
