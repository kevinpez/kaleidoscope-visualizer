// Serves this folder to this computer only and opens the page: npm start
// (node scripts/serve.mjs --no-open leaves the browser alone; PORT=8200 picks another port)
import http from 'http'; import fs from 'fs'; import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +process.env.PORT || 8137, url = `http://localhost:${port}/`;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const server = http.createServer((q, r) => {
  let at;
  try { at = decodeURIComponent(q.url.split('?')[0]); } catch { at = '/\0'; }
  if (at.endsWith('/')) at += 'index.html';
  const file = path.join(root, at);
  // Nothing outside this folder, no hidden files and no local settings.
  if (!file.startsWith(root + path.sep) || at.includes('\0') || at.split('/').some(p => p.startsWith('.') || p.endsWith('.env'))) { r.statusCode = 404; return r.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', types[path.extname(file)] || 'application/octet-stream');
    r.setHeader('cache-control', 'no-store');
    r.end(data);
  });
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Is Kaleidoscope already running? Try ${url}` : e.message); process.exit(1); });
server.listen(port, '127.0.0.1', () => {
  console.log(`Kaleidoscope is running at ${url}\nPress Ctrl+C to stop it.`);
  if (process.argv.includes('--no-open')) return;
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => console.log(`Open ${url} in your browser.`)).unref();
});
