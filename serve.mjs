// A small server for trying: node serve.mjs 8099, then http://dabbadash.localhost:8099/
// CLOCK=2026-12-30T19:00:00+05:30 starts the clock there. NOWAIT=1 answers without the pretend delay.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

/** Starts a server around a shops object. now() gives the time each request is answered for. */
export function startServer(shops, port, now, noWait) {
  const server = createServer((req, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (d) => { if (body.length < 1e5) body += d; });
    req.on('end', () => {
      const out = shops.handle({ method: req.method, host: req.headers.host, path: req.url, headers: req.headers, body, now: now() });
      setTimeout(() => { res.writeHead(out.status, out.headers); res.end(out.body); }, noWait ? 0 : out.wait);
    });
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const root = dirname(fileURLToPath(import.meta.url));
  vm.runInThisContext(readFileSync(join(root, 'out', 'shops.js'), 'utf8'), { filename: 'shops.js' });
  const port = Number(process.argv[2]) || 8099;
  const offset = process.env.CLOCK ? Date.parse(process.env.CLOCK) - Date.now() : 0;
  await startServer(globalThis.shops, port, () => Date.now() + offset, !!process.env.NOWAIT);
  console.log('shops on port ' + port);
}
