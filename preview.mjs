// The internet side on this computer: node preview.mjs [port]. Pages at /test-sites/, the server at /town/, its memory in this process.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { makeTown } from './server/town.js';

const root = dirname(fileURLToPath(import.meta.url)), copy = (v) => JSON.parse(JSON.stringify(v));
/** The same promises as server/town.sql, without a database. */
export function memoryStore() {
  const t = { sessions: {}, people: {}, orders: [], mail: [], stock: {}, rules: {}, shared: {}, number: 20480 };
  return {
    t,
    async open(q) {
      const found = t.sessions[q.session], s = found && found.site === q.site ? found : null, who = [s && s.person, s && s.data.asked, q.name].filter(Boolean);
      return copy({ rules: { ...t.rules['*'], ...t.rules[q.site] }, session: s && { version: s.version, data: s.data }, stock: t.stock[q.site] || {}, shared: t.shared[q.site] || null, number: q.writes ? ++t.number : null,
        people: Object.fromEntries(who.filter((n) => t.people[q.site + '/' + n]).map((n) => [n, t.people[q.site + '/' + n]])),
        orders: t.orders.filter((o) => o.site === q.site && s && (s.person ? o.person === s.person : !o.person && o.session === q.session)).map((o) => o.data) });
    },
    async close(c) {
      const s = c.session, old = s && t.sessions[s.was || s.id];
      if (s && (old ? old.version : 0) !== s.version) return false;
      for (const p of c.people) if (((t.people[c.site + '/' + p.name] || {}).version || 0) !== p.version) return false;
      if (c.shared && ((t.shared[c.site] || {}).version || 0) !== c.shared.version) return false;
      if (c.shared) t.shared[c.site] = { version: c.shared.version + 1, data: copy(c.shared.data) };
      if (s) { if (s.was) delete t.sessions[s.was]; t.sessions[s.id] = { site: c.site, version: s.version + 1, person: s.person, data: copy(s.data) }; }
      for (const p of c.people) t.people[c.site + '/' + p.name] = { version: p.version + 1, data: copy(p.data) };
      for (const o of c.orders) t.orders.push({ site: c.site, person: o.person, session: s ? s.id : '', data: copy(o.data) });
      const k = t.stock[c.site] = t.stock[c.site] || {}; for (const x of c.stock) k[x.key] = (k[x.key] || 0) + x.add;
      for (const m of c.mail) t.mail.unshift({ ...m });
      return true;
    },
    async post(name) { return t.mail.filter((m) => m.to === name).slice(0, 20); }
  };
}
export async function startPreview(port, store = memoryStore(), now = Date.now) {
  vm.runInThisContext(readFileSync(join(root, 'out', 'shops.js'), 'utf8'));
  const { sites } = await import('./server/all-sites.js');
  const town = makeTown({ shops: globalThis.shops, sites, store, now, feed: async (n) => { const f = join(root, 'sites', n, 'feed.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; } }), types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (path.startsWith('/town/')) {
      const body = []; for await (const d of req) body.push(d);
      const r = await town(new Request('http://127.0.0.1' + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(body) }));
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    let file = path.startsWith('/test-sites/') ? join(root, path.slice(12)) : '';
    if (file && !extname(file)) { if (!path.endsWith('/') && existsSync(join(file, 'index.html'))) { res.writeHead(301, { location: path + '/' }); res.end(); return; } file = join(file, 'index.html'); }
    const ok = file && existsSync(file);
    res.writeHead(ok ? 200 : 404, { 'content-type': ok ? types[extname(file)] || 'text/plain' : types['.html'] }); res.end(readFileSync(ok ? file : join(root, '404.html')));
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return { server, store };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { await startPreview(Number(process.argv[2]) || 8098); console.log('http://127.0.0.1:' + (process.argv[2] || 8098) + '/test-sites/'); }
