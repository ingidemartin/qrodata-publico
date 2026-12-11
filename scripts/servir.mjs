// Servidor estático local para probar: node servir.mjs <carpeta> <puerto>
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path';
const root = path.resolve(process.argv[2] || '.'); const port = +process.argv[3] || 8787;
const T = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.geojson':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.svg':'image/svg+xml','.css':'text/css'};
http.createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
  try { const b = await readFile(f); r.writeHead(200, {'Content-Type': T[path.extname(f)] || 'application/octet-stream'}).end(b); }
  catch { r.writeHead(404).end('404'); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
