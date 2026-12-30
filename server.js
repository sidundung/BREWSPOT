/* Server statis lokal tanpa paket tambahan. Jalankan: node server.js */
'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const rootDirectory = __dirname;
const port = process.env.PORT ? Number(process.env.PORT) : 8000;
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT harus berupa bilangan bulat 1–65535.');
}
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }); response.end('Method not allowed'); return;
  }
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.includes('\0')) throw new Error('Invalid path');
    const file = path.resolve(rootDirectory, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(rootDirectory + path.sep)) {
      response.writeHead(403); response.end('Forbidden'); return;
    }
    const info = await fs.stat(file);
    if (!info.isFile()) { response.writeHead(404); response.end('Not found'); return; }
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'text/plain; charset=utf-8',
      'Content-Length': info.size, 'X-Content-Type-Options': 'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : await fs.readFile(file));
  } catch (error) {
    if (!response.headersSent) response.writeHead(error.code === 'ENOENT' ? 404 : 400);
    response.end('Berkas tidak ditemukan atau permintaan tidak valid.');
  }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} sedang dipakai. Tutup server lain atau pilih PORT berbeda.` : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`BREWSPOT tersedia di http://localhost:${port}`);
  console.log('Tekan Ctrl+C untuk menghentikan server. Peta dasar memerlukan internet.');
});
