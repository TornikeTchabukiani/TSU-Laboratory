// npm start: აწყობს საიტს და http://localhost:4173 მისამართზე აჩვენებს
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, sep } from 'node:path';
import { build } from './build.mjs';
const OUT = join(import.meta.dirname, '../dist'), PORT = +process.env.PORT || 4173;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml' };
await build();
createServer(async (q, r) => {
  try {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = normalize(join(OUT, p));
    if (f !== OUT && !f.startsWith(OUT + sep)) throw 0;
    if ((await stat(f)).isDirectory()) { if (!p.endsWith('/')) { r.writeHead(301, { location: p + '/' }); return r.end(); } f = join(f, 'index.html'); }
    const b = await readFile(f), t = TYPES[extname(f)] || 'application/octet-stream';
    r.writeHead(200, { 'content-type': t + (/text|json|xml/.test(t) ? '; charset=utf-8' : ''), 'cache-control': 'no-store' }); r.end(b);
  } catch { r.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); r.end(await readFile(join(OUT, '404.html'))); }
}).listen(PORT, '127.0.0.1', () => console.log(`საიტი: http://localhost:${PORT}/\nადმინი: http://localhost:${PORT}/admin/`));
