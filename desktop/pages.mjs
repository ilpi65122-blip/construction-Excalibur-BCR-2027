// Serves the built website and CRM screens on this PC only, and passes /api/ on to their service,
// as nginx does on the server (deploy/nginx-www.conf; CRM deploy/nginx-crm.conf). HUB-0016.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
};

function passOn(req, res, port) {
  const headers = { ...req.headers, 'x-forwarded-for': '127.0.0.1' };
  const onward = request({ host: '127.0.0.1', port, path: req.url, method: req.method, headers }, (r) => {
    res.writeHead(r.statusCode ?? 502, r.headers);
    r.pipe(res);
  });
  onward.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(onward);
}

function sendFile(req, res, { dir, singlePage }) {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    return res.writeHead(400).end();
  }
  const base = normalize(dir + sep);
  let file = normalize(join(base, path));
  if (!file.startsWith(base)) return res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  let status = 200;
  if (!existsSync(file)) {
    status = singlePage ? 200 : 404;
    file = join(base, singlePage ? 'index.html' : '404.html');
  }
  res.writeHead(status, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache', // a new version shows at once after the next start
  });
  createReadStream(file).pipe(res);
}

for (const site of JSON.parse(process.env.PAGES)) {
  const server = () =>
    createServer((req, res) =>
      req.url.startsWith('/api/') ? passOn(req, res, site.api) : sendFile(req, res, site),
    );
  server().listen(site.port, '127.0.0.1');
  // "localhost" can mean ::1 too; a PC without IPv6 simply goes without it.
  server()
    .on('error', (e) => console.error(`::1 port ${site.port}: ${e.code}`))
    .listen(site.port, '::1');
}
