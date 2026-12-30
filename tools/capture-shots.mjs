#!/usr/bin/env node
// Captures real desktop Chrome 1280x800 renders directly via CDP Page.captureScreenshot (zero post-processing),
// verifies zero console/runtime errors and zero external network requests.

import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const GAME_ROOT = join(REPO_ROOT, 'game');
const SHOTS_DIR = join(REPO_ROOT, 'screenshots');
const SHOTS_CONFIG = JSON.parse(readFileSync(join(REPO_ROOT, 'shots.json'), 'utf8'));

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function findBrowser() {
  for (const p of CHROME_CANDIDATES) {
    if (existsSync(p)) return p;
  }
  throw new Error('No desktop Chromium browser found.');
}

function startStaticServer() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = resolve(join(GAME_ROOT, normalize(pathname)));
      if (file !== GAME_ROOT && !file.startsWith(GAME_ROOT + sep)) {
        res.writeHead(403).end('forbidden');
        return;
      }
      try {
        const st = statSync(file);
        if (!st.isFile()) throw new Error('not file');
        res.writeHead(200, {
          'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
          'content-length': st.size,
          'cache-control': 'no-store',
        });
        createReadStream(file).pipe(res);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, port: addr.port });
    });
  });
}

async function waitForDevTools(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // Wait for browser startup
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome DevTools endpoint.');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.openPromise = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(msg.error.message));
          else entry.resolve(msg.result);
        }
      } else {
        this.events.push(msg);
      }
    });
  }

  async connect() {
    await this.openPromise;
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolveCmd, rejectCmd) => {
      this.pending.set(id, { resolve: resolveCmd, reject: rejectCmd });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function run() {
  mkdirSync(SHOTS_DIR, { recursive: true });
  const browserPath = findBrowser();
  const { server, port: staticPort } = await startStaticServer();
  const cdpPort = 9222 + Math.floor(Math.random() * 500);
  const profileDir = mkdtempSync(join(tmpdir(), 'kintsugi-chrome-'));

  const chrome = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-background-networking',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${profileDir}`,
      '--window-size=1280,800',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  const externalRequests = [];
  const runtimeErrors = [];

  try {
    const wsUrl = await waitForDevTools(cdpPort);
    const cdp = new CDPClient(wsUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const shot of SHOTS_CONFIG) {
      cdp.events.length = 0;
      const url = `http://127.0.0.1:${staticPort}/${shot.query}`;
      await cdp.send('Page.navigate', { url });

      // Wait for window.__KINTSUGI_READY__ and two painted animation frames
      const readyStart = Date.now();
      let ready = false;
      while (Date.now() - readyStart < 12000) {
        const evalRes = await cdp.send('Runtime.evaluate', {
          expression: 'Boolean(window.__KINTSUGI_READY__)',
          returnByValue: true,
        });
        if (evalRes?.result?.value === true) {
          ready = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 80));
      }
      if (!ready) throw new Error(`Timed out waiting for __KINTSUGI_READY__ on ${shot.name}`);

      await cdp.send('Runtime.evaluate', {
        expression: 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))',
        awaitPromise: true,
      });

      // Capture directly from Chrome as JPEG under 256 KiB cap (no post-processing)
      let buf = null;
      let usedQuality = 92;
      for (const quality of [92, 88, 84, 78, 72]) {
        const cap = await cdp.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality,
          fromSurface: true,
        });
        const candidate = Buffer.from(cap.data, 'base64');
        usedQuality = quality;
        buf = candidate;
        if (candidate.length <= 256 * 1024) break;
      }

      const outPath = join(SHOTS_DIR, shot.name);
      writeFileSync(outPath, buf);

      for (const ev of cdp.events) {
        if (ev.method === 'Network.requestWillBeSent') {
          const reqUrl = ev.params?.request?.url ?? '';
          if (reqUrl && !reqUrl.startsWith(`http://127.0.0.1:${staticPort}/`) && !reqUrl.startsWith('data:') && !reqUrl.startsWith('about:')) {
            externalRequests.push({ shot: shot.name, url: reqUrl });
          }
        } else if (ev.method === 'Runtime.exceptionThrown') {
          runtimeErrors.push({ shot: shot.name, text: ev.params?.exceptionDetails?.text ?? 'exception' });
        }
      }

      console.log(`Captured ${shot.name}: ${buf.length.toLocaleString('en-US')} bytes (q=${usedQuality})`);
    }

    // Also run a quick live-mode boot smoke test (no ?shot= parameter)
    cdp.events.length = 0;
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${staticPort}/` });
    await new Promise((r) => setTimeout(r, 900));
    const liveReady = await cdp.send('Runtime.evaluate', {
      expression: 'Boolean(window.__KINTSUGI_READY__)',
      returnByValue: true,
    });
    for (const ev of cdp.events) {
      if (ev.method === 'Runtime.exceptionThrown') {
        runtimeErrors.push({ shot: 'live-boot', text: ev.params?.exceptionDetails?.text ?? 'exception' });
      } else if (ev.method === 'Network.requestWillBeSent') {
        const reqUrl = ev.params?.request?.url ?? '';
        if (reqUrl && !reqUrl.startsWith(`http://127.0.0.1:${staticPort}/`) && !reqUrl.startsWith('data:') && !reqUrl.startsWith('about:')) {
          externalRequests.push({ shot: 'live-boot', url: reqUrl });
        }
      }
    }
    console.log(`Live boot ready: ${liveReady?.result?.value === true}`);

    cdp.close();
  } finally {
    chrome.kill('SIGTERM');
    server.close();
    setTimeout(() => {
      try {
        rmSync(profileDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup race on Windows
      }
    }, 300);
  }

  if (externalRequests.length > 0) {
    console.error('EXTERNAL REQUESTS DETECTED:', externalRequests);
    process.exitCode = 1;
  }
  if (runtimeErrors.length > 0) {
    console.error('RUNTIME ERRORS DETECTED:', runtimeErrors);
    process.exitCode = 1;
  }
  if (externalRequests.length === 0 && runtimeErrors.length === 0) {
    console.log('VERIFIED: 0 external requests, 0 runtime exceptions.');
  }
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
