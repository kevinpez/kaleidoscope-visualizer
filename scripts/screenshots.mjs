// Makes the pictures in docs/ from the real page, with the demo sound playing: npm run screenshots
// Takes about three minutes. Needs Chrome, Chromium or Edge, like check.mjs.
import { spawn } from 'child_process';
import fs from 'fs'; import http from 'http'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 8990 + Math.floor(Math.random() * 9), sleep = ms => new Promise(r => setTimeout(r, ms));
const files = { '/': 'index.html', '/src/analysis.js': 'src/analysis.js' };
const server = http.createServer((q, r) => {
  const file = files[q.url.split('?')[0]];
  if (!file) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : 'text/html');
  r.end(fs.readFileSync(path.join(here, file)));
}).listen(port, '127.0.0.1');
const exe = [process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'].find(p => p && fs.existsSync(p));
if (!exe) { console.log('No Chrome, Chromium or Edge found. Set CHROME to the path of one.'); process.exit(1); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kaleidoscope-shots-'));
const chrome = spawn(exe, ['--headless=new', `--remote-debugging-port=${port + 100}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio',
  '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  `http://127.0.0.1:${port}/?play=demo&volume=0&scene=glass`]);
process.on('exit', () => chrome.kill());
let tab;
while (!tab) {
  try { tab = (await (await fetch(`http://127.0.0.1:${port + 100}/json`)).json()).find(p => p.type === 'page'); } catch {}
  await sleep(200);
}
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const waits = {};
ws.onmessage = e => { const m = JSON.parse(e.data); waits[m.id]?.(m); };
const send = (method, params = {}) => new Promise(r => { waits[++id] = m => r(m.result); ws.send(JSON.stringify({ id, method, params })); });
const ev = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))?.result?.value;
const save = (name, data) => { fs.writeFileSync(path.join(here, 'docs', name), Buffer.from(data, 'base64')); console.log('wrote docs/' + name); };
for (let ok = false; !ok; await sleep(200)) ok = await ev("window.kaleidoscope?.playing === 'demo'");
// Let the demo reach its drums (bar 5, after about 9 seconds) and switch the mood colors off so every scene shows the first color set.
await ev(`localStorage.clear(); document.getElementById('palettes').querySelector('.swatch').click(); 1`);
await sleep(11000);
// 1: the page as you see it, with the controls open.
await ev(`kaleidoscope.setScene(1); dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' })); 1`);
await sleep(1500);
save('controls.jpg', (await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data);
// 2: the first scene alone.  3: every scene on one sheet.
const sheet = await ev(`(async () => {
  const k = kaleidoscope, wait = ms => new Promise(r => setTimeout(r, ms));
  const cols = 4, w = 480, h = 270, rows = Math.ceil(k.SCENES.length / cols);
  const c = Object.assign(document.createElement('canvas'), { width: cols * w, height: rows * h }), g = c.getContext('2d');
  g.fillStyle = '#08060a'; g.fillRect(0, 0, c.width, c.height);
  let first = '';
  for (let i = 0; i < k.SCENES.length; i++) {
    k.setScene(i + 1);
    for (let n = 0; n < 200 && !(k.stage.now === i && k.stage.iris >= 9); n++) await wait(100);
    await wait(4500);
    // Take it on a beat if one comes soon, when the picture is at its liveliest.
    const from = k.beats; for (let n = 0; n < 40 && k.beats === from; n++) await wait(25);
    await wait(120);
    k.drawOnce(i);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    g.drawImage(k.gl.canvas, x, y, w, h);
    if (i === 0) first = k.gl.canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
    g.font = '600 20px "Segoe UI", system-ui, sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)'; g.fillStyle = '#fff';
    g.strokeText(k.SCENES[i].name, x + 10, y + 27); g.fillText(k.SCENES[i].name, x + 10, y + 27);
  }
  return JSON.stringify({ first, sheet: c.toDataURL('image/jpeg', 0.84).split(',')[1], names: k.SCENES.map(s => s.name) });
})()`);
const made = JSON.parse(sheet);
save('screenshot.jpg', made.first); save('scenes.jpg', made.sheet);
console.log(made.names.length + ' scenes: ' + made.names.join(', '));
chrome.kill(); server.close(); await sleep(700);
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
process.exit(0);
