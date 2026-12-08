// Take the four dossier screenshots with the headless shell over CDP.
// Serves game/ on localhost:8080, loads each shots.json URL, waits for
// window.__shotReady, and saves a JPEG into screenshots/.
// Usage: node screenshot.mjs
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const GAME = join(ROOT, 'game');
const SHOTS = JSON.parse(readFileSync(join(ROOT, 'shots.json'), 'utf8')).shots;
const SHELL = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = 8080;
const CDP_PORT = 9222;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };

// A tiny static server for game/ (same job as serve.ts, kept here so the
// screenshot run is one command).
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(GAME, path === '/' ? 'index.html' : path);
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(SHELL, [
  '--headless', '--no-sandbox', '--disable-dev-shm-usage',
  `--remote-debugging-port=${CDP_PORT}`,
  '--window-size=720,1200',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(path) {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}${path}`);
      if (res.ok) return await res.json();
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error(`CDP did not answer ${path}`);
}

const targets = await getJson('/json/list');
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('no page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 1;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text || ''));
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push('console.error: ' + msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    consoleErrors.push('log: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 1200, deviceScaleFactor: 1, mobile: false });

mkdirSync(join(ROOT, 'screenshots'), { recursive: true });
let failed = false;
for (const shot of SHOTS) {
  consoleErrors.length = 0;
  const url = `http://127.0.0.1:${PORT}/index.html${shot.url}`;
  await send('Page.navigate', { url });
  // Wait for the scene to stage itself and paint twice.
  let ready = false;
  for (let i = 0; i < 90; i++) {
    await sleep(2000);
    const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (r?.result?.value === true) { ready = true; break; }
  }
  if (!ready) {
    console.log(`shot ${shot.file}: TIMEOUT waiting for __shotReady`);
    failed = true;
    continue;
  }
  const shotRes = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  const file = join(ROOT, 'screenshots', shot.file);
  writeFileSync(file, Buffer.from(shotRes.data, 'base64'));
  const size = statSync(file).size;
  console.log(`shot ${shot.file}: ${(size / 1024).toFixed(1)} KiB ${size > 262144 ? 'TOO BIG' : 'ok'} errors=${consoleErrors.length}`);
  for (const e of consoleErrors) console.log('  ' + e);
  if (size > 262144) failed = true;
  if (consoleErrors.length > 0) failed = true;
}

ws.close();
chrome.kill();
server.close();
process.exit(failed ? 1 : 0);
