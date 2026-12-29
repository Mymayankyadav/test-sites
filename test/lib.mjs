// Loads out/shops.js into an empty context (no Node things in it) and counts what is right.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const source = readFileSync(join(root, 'out', 'shops.js'), 'utf8');

export function freshShops() {
  const ctx = vm.createContext({});
  vm.runInContext('delete globalThis.Date.now; Date.now = function () { throw new Error("Date.now used"); }; Math.random = function () { throw new Error("Math.random used"); };', ctx);
  vm.runInContext(source, ctx, { filename: 'shops.js' });
  return ctx.shops;
}
/** Plain copy, so that objects from the other context compare as ordinary ones. */
export const plain = (v) => JSON.parse(JSON.stringify(v));

export const results = { right: 0, wrong: 0 };
export function check(ok, what) {
  if (ok) results.right++;
  else { results.wrong++; if (results.wrong <= 40) console.log('  WRONG: ' + what); }
  return ok;
}
export function same(a, b, what) { return check(JSON.stringify(a) === JSON.stringify(b), what + ' (got ' + JSON.stringify(a) + ', wanted ' + JSON.stringify(b) + ')'); }

export const at = (iso) => Date.parse(iso);

/** A customer with a cookie jar, talking to one shop. */
export function visitor(shops, host) {
  const jar = {};
  const v = {
    jar,
    call(method, path, body, now, type) {
      const headers = { cookie: Object.entries(jar).map(([k, x]) => k + '=' + x).join('; ') };
      if (body !== undefined && body !== '') headers['content-type'] = type || (typeof body === 'string' ? 'application/x-www-form-urlencoded' : 'application/json');
      const res = shops.handle({ method, host, path, headers, body: body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body), now });
      const set = res.headers['set-cookie'];
      if (set) { const [k, x] = set.split(';')[0].split('='); jar[k] = x; }
      return res;
    },
    get(path, now) { return v.call('GET', path, '', now); },
    post(path, body, now) { return v.call('POST', path, body, now); },
    json(path, now) { return JSON.parse(v.get(path, now).body); },
    postJson(path, body, now) { return JSON.parse(v.post(path, body, now).body); }
  };
  return v;
}
