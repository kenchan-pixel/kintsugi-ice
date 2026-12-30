// Canonical 1:1 world-to-canvas curling sheet geometry shared by physics and Canvas 2D rendering.

export const SHEET_LAYOUT = Object.freeze({
  canvasWidth: 1280,
  canvasHeight: 800,
  iceX: 32,
  iceY: 110,
  iceWidth: 1216,
  iceHeight: 620,
  pxPerMeter: 120,
  originCanvasX: 96,
  originCanvasY: 420,
  deliveryX: 0.0,
  hogX: 0.6,
  teeX: 6.5,
  backX: 8.3,
  halfWidth: 2.4,
  houseR12: 1.8,
  houseR8: 1.2,
  houseR4: 0.6,
  buttonRadius: 0.17,
  stoneRadius: 0.175,
  fixedStep: 1 / 120,
});

export const TEAMS = Object.freeze({
  VERMILION: 'vermilion',
  INDIGO: 'indigo',
});

export const TEAM_META = Object.freeze({
  vermilion: { name: 'VERMILION', short: 'VER', color: '#D93829', dark: '#7A170E', soft: '#F4B6AE' },
  indigo: { name: 'INDIGO', short: 'IND', color: '#1E4E8C', dark: '#0D2547', soft: '#B3CDEE' },
});

export function worldToCanvasX(wx) {
  return SHEET_LAYOUT.originCanvasX + wx * SHEET_LAYOUT.pxPerMeter;
}

export function worldToCanvasY(wy) {
  return SHEET_LAYOUT.originCanvasY + wy * SHEET_LAYOUT.pxPerMeter;
}

export function canvasToWorld(cx, cy) {
  return {
    x: (cx - SHEET_LAYOUT.originCanvasX) / SHEET_LAYOUT.pxPerMeter,
    y: (cy - SHEET_LAYOUT.originCanvasY) / SHEET_LAYOUT.pxPerMeter,
  };
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET_LAYOUT.teeX, stone.y);
}

export function isStoneInHouse(stone) {
  return distanceToButton(stone) <= SHEET_LAYOUT.houseR12 + SHEET_LAYOUT.stoneRadius;
}

export function isStoneOutOfBounds(stone) {
  const r = SHEET_LAYOUT.stoneRadius;
  if (stone.x - r > SHEET_LAYOUT.backX) return true;
  if (Math.abs(stone.y) + r * 0.45 > SHEET_LAYOUT.halfWidth + 0.08) return true;
  return false;
}
