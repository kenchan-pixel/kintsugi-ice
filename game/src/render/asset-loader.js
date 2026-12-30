// Loads locally baked procedural textures from game/assets/ with zero external network requests.

const ASSET_MANIFEST = Object.freeze({
  iceSurface: './assets/ice-surface.webp',
  rinkFrame: './assets/rink-frame.webp',
  stoneShadow: './assets/stone-shadow.png',
  stoneBase: './assets/stone-base.png',
  handleVermilion: './assets/handle-vermilion.png',
  handleIndigo: './assets/handle-indigo.png',
});

function loadSingleImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadBakedAssets() {
  const entries = Object.entries(ASSET_MANIFEST);
  const loaded = await Promise.all(entries.map(([, src]) => loadSingleImage(src)));
  const assets = {};
  for (let i = 0; i < entries.length; i += 1) {
    assets[entries[i][0]] = loaded[i];
  }
  return assets;
}
