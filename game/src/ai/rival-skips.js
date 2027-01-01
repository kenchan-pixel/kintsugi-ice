// Eight distinct AI Rival Skip personalities with guard, draw, freeze, peel, and Kintsugi gold-seam priorities.

export const RIVAL_SKIPS = Object.freeze([
  ['sora', 'SORA TAKAHASHI', 'Draw & Freeze', 14, -6, 12, 0.0014], ['hana', 'HANA MORI', 'Kintsugi Peel', -6, 22, 24, 0.0012],
  ['kenji', 'KENJI SATO', 'Club Master', 10, 14, 18, 0.0007], ['ren', 'REN FUJITA', 'Guard Fortress', 24, -2, 10, 0.0011],
  ['aoi', 'AOI NAKAMURA', 'Seam Surgeon', 6, 10, 30, 0.0009], ['daiki', 'DAIKI KOBAYASHI', 'Heavy Hitter', -10, 28, 16, 0.0013],
  ['yuki', 'YUKI SHIMIZU', 'Steal Artist', 18, 4, 20, 0.0010], ['takeda', 'MASTER TAKEDA', 'Bonspiel Legend', 14, 20, 26, 0.0005],
].map(([id, name, style, guardBias, takeoutBias, seamBias, precisionNoise]) => Object.freeze({ id, name, style, guardBias, takeoutBias, seamBias, precisionNoise })));

export const getRivalSkipById = (id) => RIVAL_SKIPS.find((s) => s.id === id) ?? RIVAL_SKIPS[2];
export const nextRivalSkipId = (id) => RIVAL_SKIPS[(RIVAL_SKIPS.findIndex((s) => s.id === id) + 1) % RIVAL_SKIPS.length].id;
