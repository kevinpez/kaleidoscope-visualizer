// Tries the page in a real browser, the way a running screen will take it: npm run check
// The version before runs first, two broken versions must be refused, and then the new one must take over.
// Every scene has to build and draw, and the demo sound has to play. Needs Chrome, Chromium or Edge; nothing is installed.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs'; import http from 'http'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8900 + Math.floor(Math.random() * 90);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const read = file => fs.readFileSync(path.join(here, file), 'utf8');
const page = read('index.html'), analysis = read('src/analysis.js');
const git = (...a) => execFileSync('git', ['-C', here, ...a], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
// The version before this one: the last commit, or the one before it when nothing is uncommitted.
// Without git history (a downloaded copy) the new version stands in for it.
let before = { page, analysis };
try {
  const files = ['index.html', 'src/analysis.js'];
  const [last, older] = git('log', '-2', '--format=%h', '--', ...files).trim().split('\n');
  const rev = git('status', '--porcelain', '--', ...files) ? last : older;
  const old = rev && git('show', `${rev}:index.html`);
  if (old && old.includes('handOver')) {          // older versions cannot hand over
    let its = '';
    try { its = git('show', `${rev}:src/analysis.js`); } catch { /* that version was one file */ }
    before = { page: old, analysis: its };
  }
} catch { /* no git here */ }
const swap = (a, b) => { if (!page.includes(a)) throw new Error(`check.mjs is out of date: no "${a}"`); return page.replace(a, b); };
const pages = {
  before,
  shader: { page: swap('vec3 look(', 'vec3 loook('), analysis },
  script: { page: swap("'use strict';", "'use strict'; this is broken"), analysis },
  next: { page, analysis },
};
let current = 'before';
const reports = [];
const server = http.createServer((q, r) => {
  const at = q.url.split('?')[0], rel = at.match(/^\/releases\/(\w+)\/(.*)$/);
  if (at === '/current.txt') return r.end(current);
  if (at.startsWith('/report/')) { reports.push(decodeURIComponent(q.url)); r.statusCode = 404; return r.end(); }
  if (rel && rel[2] === 'src/analysis.js' && pages[rel[1]]) { r.setHeader('content-type', 'text/javascript'); return r.end(pages[rel[1]].analysis); }
  r.setHeader('content-type', 'text/html');
  if (rel && pages[rel[1]]) return r.end(pages[rel[1]].page);
  if (at === '/live.html') return r.end(read('live.html'));
  r.statusCode = 404; r.end();
}).listen(port, '127.0.0.1');
const exe = [process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'].find(p => p && fs.existsSync(p));
if (!exe) { console.log('FAILED: no Chrome, Chromium or Edge found. Set CHROME to the path of one.'); process.exit(1); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kaleidoscope-check-'));
// A computer without graphics hardware (the check on GitHub) draws in software: a small picture, and more time.
const software = !!process.env.CI, limit = software ? 480 : 140;
const chrome = spawn(exe, ['--headless=new', `--remote-debugging-port=${port + 100}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio',
  `--window-size=${software ? '320,180' : '960,540'}`, '--autoplay-policy=no-user-gesture-required',
  ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  ...(software ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : []),
  `http://127.0.0.1:${port}/live.html?play=demo&volume=0`]);
process.on('exit', () => chrome.kill());
async function finish(code) {
  chrome.kill(); server.close(); await sleep(700);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  process.exit(code);
}
setTimeout(() => { console.log(`FAILED: took more than ${limit} seconds;`, reports); finish(1); }, limit * 1000);
let tab;
while (!tab) {
  try { tab = (await (await fetch(`http://127.0.0.1:${port + 100}/json`)).json()).find(p => p.type === 'page' && p.url.includes('live.html')); } catch {}
  await sleep(200);
}
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const waits = {};
ws.onmessage = e => { const m = JSON.parse(e.data); waits[m.id]?.(m.result); };
const ev = expression => new Promise(r => {
  waits[++id] = m => { if (!m || m.exceptionDetails) console.log('page said:', JSON.stringify(m).slice(0, 600)); r(m?.result?.value); };
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});
for (let ready = false; !ready; await sleep(100)) ready = await ev("typeof look === 'function' && document.readyState === 'complete'");
// The longest time the running picture stood still.
await ev(`window.gap = 0; { let was = -1, at = 0; setInterval(() => {
  const n = shown?.contentWindow.kaleidoscope?.frames;
  if (n !== was) { if (was >= 0) gap = Math.max(gap, performance.now() - at); was = n; at = performance.now(); }
}, 10); } 1`);
let ok = true;
for (const [v, want] of [['before', 'good'], ['shader', 'refused'], ['script', 'refused'], ['next', 'good']]) {
  const t = Date.now(); let got;
  current = v; await ev('gap = 0');
  while (!(got = reports.find(x => x.split(/[/?]/)[3] === v))) await sleep(100);
  await sleep(100);
  const state = JSON.parse(await ev(`(() => { if (!shown) return '{}'; const k = shown.contentWindow.kaleidoscope;
    return JSON.stringify({ v: version, frames: document.querySelectorAll('iframe').length, gap: Math.round(gap), scene: k.handOver().scene, playing: k.playing }); })()`));
  const good = got.startsWith(`/report/${want}/`) && state.v === (want === 'good' ? v : 'before') && state.frames === 1 && state.playing === 'demo';
  ok &&= good;
  console.log(`${good ? 'ok ' : 'BAD'} ${v}: ${got.split('/')[2]} in ${((Date.now() - t) / 1000).toFixed(1)} s, showing "${state.v}" (${state.scene}), longest pause ${state.gap} ms. ${got.slice(got.indexOf('?') + 1).split('\n')[0].slice(0, 140)}`);
}
// The new version on its own: the sound analysis must be at work. The demo has drums from its fifth bar on.
if (ok) {
  const heard = JSON.parse(await ev(`(async () => { const k = shown.contentWindow.kaleidoscope, from = k.beats; let top = 0, bass = 0;
    for (let i = 0; i < 240 && !(k.beats - from >= 2 && top > 0.5); i++) { await new Promise(r => setTimeout(r, 100)); top = Math.max(top, ...k.spectrum); bass = Math.max(bass, k.levels.bass); }
    return JSON.stringify({ beats: k.beats - from, top, bass, energy: k.mood.energy }); })()`));
  const good = heard.beats >= 2 && heard.top > 0.5 && heard.bass > 0.3;
  ok &&= good;
  console.log(`${good ? 'ok ' : 'BAD'} sound: ${heard.beats} beats, loudest pitch ${heard.top.toFixed(2)}, bass ${heard.bass.toFixed(2)}, energy ${heard.energy.toFixed(2)}`);
}
console.log(ok ? 'PASSED' : 'FAILED');
finish(ok ? 0 : 1);
