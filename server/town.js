// The server of the sites on the internet. It lets the same shops answer that run on the small server (src/), and keeps what they
// remember in a database: one row for each browser that did something, one for each made-up customer, one for each order.
// store: { open, close, post } (restStore below, or the one in memory of preview.mjs).

import { runSite, nameOf, rulesAt } from './sites.js';

const SITES = {
  dabbadash: { host: 'dabbadash.localhost', cookie: 'dd_sid', shop: 'dabba' },
  rasoirocket: { host: 'rasoirocket.localhost', cookie: 'rr_sid', shop: 'rocket' },
  thalitide: { host: 'thalitide.localhost', cookie: 'tt_sid', shop: 'thali' }
};

const CORS = {
  'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-expose-headers': 'x-session', 'access-control-max-age': '86400'
};
const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const text = (v) => JSON.stringify(v ?? null);
const newToken = () => [...crypto.getRandomValues(new Uint8Array(24))].map((n) => n.toString(16).padStart(2, '0')).join('');
const hash = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((n) => n.toString(16).padStart(2, '0')).join('');
/** Is there anything in it that is worth a row? */
const worth = (s) => !!(s && (s.area || s.cart || s.person || s.asked || s.flash || s.pending || s.couponError));

export function makeTown({ shops, sites = {}, feed = async () => [], store, random = Math.random, now = Date.now, pause = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  return async function answer(request) {
    try { return await work(request); } catch (e) { console.error(e); return json(500, { error: 'Something went wrong in the shop. Please try again.' }); }
  };

  async function work(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url), parts = url.pathname.split('/').filter(Boolean);
    const at = parts.findIndex((p) => p in SITES || p in sites || p === 'postbox');
    if (at < 0) return json(404, { error: 'There is no such site.' });
    const name = parts[at], path = '/' + parts.slice(at + 1).join('/') + url.search;
    if (name === 'postbox') {
      const who = shops.parts.nameKey(url.searchParams.get('for'));
      const list = who ? await store.post(who) : [];
      return json(200, { messages: list.map((m) => ({ from: m.from, words: m.words, at: shops.parts.dateText(Number(m.at)) })) });
    }
    const site = SITES[name], own = sites[name], method = request.method, body = method === 'GET' ? '' : (await request.text()).slice(0, own ? 600000 : 20000);
    const token = (/^Bearer ([0-9a-f]{48})$/.exec(request.headers.get('authorization') || '') || [])[1] || '';
    const key = token ? await hash(token) : '';
    const about = nameOf((/"name"\s*:\s*"([^"\\]{1,40})"/.exec(body) || /(?:^|&)name=([^&]{1,40})/.exec(body) || [])[1]);

    for (let turn = 0; turn < 5; turn++) {
      const box = await store.open({ site: name, session: key, name: about, writes: method !== 'GET' });
      if (box.full) return json(429, { error: 'Too many visitors just now. Please try again in a few minutes.' });
      const ahead = ((box.rules || {}).ahead || 0) * 60000, rules = { signIn: true, minutes: 43200, ...(own && own.rules), ...(own && rulesAt(await feed(name), now() + ahead)), ...box.rules };
      if (rules.slow) await pause(Math.min(20000, rules.slow));
      if (rules.down) return json(503, { error: typeof rules.down === 'string' ? rules.down : 'We are mending something. Please come back in a few minutes.' });
      if (own) {
        let given = {}; try { given = body ? JSON.parse(body) : {}; } catch { return json(400, { error: 'The server could not read that.' }); }
        const r = runSite(own, { method, path: '/' + parts.slice(at + 1).map(decodeURIComponent).join('/'), query: Object.fromEntries(url.searchParams), body: given && typeof given === 'object' ? given : {}, now: now() + (rules.ahead || 0) * 60000, random, rules, box });
        let fresh = '';
        const change = { site: name, people: r.people, orders: [], stock: [], mail: r.mail };
        if (r.shared) change.shared = r.shared;
        if (r.session) {
          if (!box.session || r.turns) fresh = newToken();
          change.session = { id: fresh ? await hash(fresh) : key, was: box.session && fresh ? key : '', version: box.session ? box.session.version : 0, person: r.session.person || '', data: r.session };
        }
        if ((change.session || change.shared || change.people.length || change.mail.length) && !(await store.close(change))) { await pause(20 + random() * 80 * (turn + 1)); continue; }
        const answer = json(r.status, r.data); if (fresh) answer.headers.set('x-session', fresh); return answer;
      }
      // the world of one customer: this browser, the customers this call is about, their own orders
      const before = {
        v: 1, nextSid: box.session ? 2 : 1, nextOrder: box.number || 1, sessions: box.session ? { s1: box.session.data } : {}, stockUsed: box.stock || {}, mail: [], rules,
        orders: (box.orders || []).map((o) => ({ ...o, sid: 's1' })), people: { [site.shop]: Object.fromEntries(Object.entries(box.people || {}).map(([n, p]) => [n, p.data])) }
      };
      if (!shops.load(JSON.stringify(before))) throw new Error('state');
      const res = shops.handle({
        method, host: site.host, path, body, now: now() + (rules.ahead || 0) * 60000, chance: random(),
        headers: { cookie: box.session ? site.cookie + '=s1' : '', 'content-type': request.headers.get('content-type') || '' }
      });
      const after = JSON.parse(shops.save());

      const mine = after.sessions.s1, change = { site: name, people: [], orders: [], stock: [], mail: after.mail };
      let fresh = '';
      if (box.session ? text(mine) !== text(box.session.data) : worth(mine)) {
        // a new token when somebody signs in, as every careful site does
        const turns = !box.session || (mine.person && mine.person !== box.session.data.person);
        if (turns) fresh = newToken();
        change.session = { id: fresh ? await hash(fresh) : key, was: box.session && fresh ? key : '', version: box.session ? box.session.version : 0, person: mine.person || '', data: mine };
      }
      for (const [n, p] of Object.entries(after.people[site.shop] || {})) {
        const old = (box.people || {})[n];
        if (!old || text(old.data) !== text(p)) change.people.push({ name: n, version: old ? old.version : 0, data: p });
      }
      const had = new Set(before.orders.map((o) => o.number));
      change.orders = after.orders.filter((o) => !had.has(o.number)).map((o) => ({ number: o.number, person: o.person, data: o }));
      for (const [k, n] of Object.entries(after.stockUsed)) if (n !== (before.stockUsed[k] || 0)) change.stock.push({ key: k, add: n - (before.stockUsed[k] || 0) });

      const quiet = !change.session && !change.people.length && !change.orders.length && !change.stock.length && !change.mail.length;
      if (!quiet && !(await store.close(change))) { await pause(20 + random() * 80 * (turn + 1)); continue; }   // somebody was quicker: once more from the start
      const headers = { ...CORS, 'content-type': res.headers['content-type'], 'cache-control': 'no-store' };
      if (res.headers.location) headers['x-go'] = res.headers.location;
      if (fresh) headers['x-session'] = fresh;
      return new Response(res.status === 204 ? null : res.body, { status: res.status, headers });
    }
    return json(409, { error: 'The shop is busy. Please try again.' });
  }
}

/** The database behind it, through its own address. */
export function restStore(base, key) {
  async function ask(fn, args) {
    const r = await fetch(base + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify(args) });
    if (r.ok) return r.json();
    const words = await r.text();
    if (r.status === 409) return null;
    throw new Error(fn + ' ' + r.status + ' ' + words.slice(0, 300));
  }
  return {
    open: (q) => ask('town_open', { p_site: q.site, p_session: q.session, p_name: q.name, p_writes: q.writes }),
    close: async (c) => (await ask('town_close', { p: c })) === true,
    post: (name) => ask('town_post', { p_name: name })
  };
}

/** The feeds as they lie in the repository now, asked again after a minute. A change needs only a push. */
export function feedsFrom(base) {
  const kept = {};
  return async (name) => {
    const old = kept[name];
    if (old && Date.now() - old.at < 60000) return old.list;
    let list = old ? old.list : [];
    try { const r = await fetch(base + name + '/feed.json', { signal: AbortSignal.timeout(2500) }); if (r.ok) list = await r.json(); else if (r.status === 404) list = []; } catch { /* the older one goes on */ }
    kept[name] = { at: Date.now(), list }; return list;
  };
}
