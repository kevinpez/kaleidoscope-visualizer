// Tries this folder's index.html the way the NUC will: node check.mjs
// The committed version runs first, two broken versions must be refused, and then the new one must take over.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs'; import http from 'http'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), port = 8900 + Math.floor(Math.random() * 90);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = fs.readFileSync(path.join(here, 'index.html'), 'utf8');
const git = (...a) => execFileSync('git', ['-C', here, ...a], { encoding: 'utf8', maxBuffer: 1e8 });
// The version before this one: the last commit, or the one before it when nothing is uncommitted.
const [last, older] = git('log', '-2', '--format=%h', '--', 'index.html').trim().split('\n');
let before = git('show', `${git('status', '--porcelain', '--', 'index.html') ? last : older}:index.html`);
if (!before.includes('handOver')) before = page;          // older versions cannot hand over
const swap = (a, b) => { if (!page.includes(a)) throw new Error(`check.mjs is out of date: no "${a}"`); return page.replace(a, b); };
const pages = { before, shader: swap('vec3 look(', 'vec3 loook('), script: swap("'use strict';", "'use strict'; this is broken"), next: page };
let current = 'before';
const reports = [];
const server = http.createServer((q, r) => {
  const at = q.url.split('?')[0], rel = at.match(/^\/releases\/(\w+)\//);
  if (at === '/current.txt') return r.end(current);
  if (at.startsWith('/report/')) { reports.push(decodeURIComponent(q.url)); r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', 'text/html');
  if (rel) return r.end(pages[rel[1]]);
  if (at === '/live.html') return r.end(fs.readFileSync(path.join(here, 'live.html')));
  r.statusCode = 404; r.end();
}).listen(port, '127.0.0.1');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kaleidoscope-check-'));
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const chrome = spawn(exe, ['--headless=new', `--remote-debugging-port=${port + 100}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio',
  '--window-size=960,540', '--autoplay-policy=no-user-gesture-required', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  `http://127.0.0.1:${port}/live.html?play=demo&volume=0`]);
process.on('exit', () => chrome.kill());
async function finish(code) {
  chrome.kill(); server.close(); await sleep(700);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  process.exit(code);
}
setTimeout(() => { console.log('FAILED: took more than 100 seconds;', reports); finish(1); }, 100000);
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
console.log(ok ? 'PASSED' : 'FAILED');
finish(ok ? 0 : 1);
