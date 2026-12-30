// Kintsugi Ice entry hand-in script (Node 22, standard library only).
// Copies static game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output)
// and emits a deterministic dossier.json verified against the bounty caps.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const BOUNTY_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryDeterministically(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    const stat = lstatSync(srcPath);
    if (stat.isDirectory()) {
      copyDirectoryDeterministically(srcPath, dstPath);
    } else if (stat.isFile()) {
      cpSync(srcPath, dstPath);
    }
  }
}

function handInKintsugiIce(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectoryDeterministically(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  const shotsDst = join(OUTPUT_DIR, 'screenshots');
  mkdirSync(shotsDst, { recursive: true });
  if (existsSync(shotsSrc)) {
    copyDirectoryDeterministically(shotsSrc, shotsDst);
  }
  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, BOUNTY_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Kintsugi Ice dossier refused (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handInKintsugiIce();
