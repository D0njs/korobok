// Простой сервер для проверки на этом компьютере: node tests/serve.mjs [порт]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
export function serve(port = 8123) {
  return new Promise(ok => {
    const s = createServer(async (q, r) => {
      const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^([\\/]|\.\.)+/, '');
      try {
        const body = await readFile(join(root, p || 'index.html'));
        r.writeHead(200, { 'content-type': types[extname(p || 'index.html')] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(body);
      } catch { r.writeHead(404); r.end('404'); }
    }).listen(port, '127.0.0.1', () => ok(s));
  });
}
if (process.argv[1] && process.argv[1].endsWith('serve.mjs')) { const p = +process.argv[2] || 8123; serve(p).then(() => console.log('http://localhost:' + p)); }
