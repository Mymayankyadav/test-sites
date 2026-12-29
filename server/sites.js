// What every site in sites/ gets ready-made: accounts with a code, a memory for each browser, each person and the whole site, and rules that can be changed from outside.
export class Refuse { constructor(status, words, more) { this.status = status; this.words = words; this.more = more || {}; } }
const copy = (v) => JSON.parse(JSON.stringify(v)), text = (v) => JSON.stringify(v ?? null);
export const nameOf = (raw) => { const n = String(raw ?? '').trim().toLowerCase().replace(/\s+/g, ' '); return /^[a-z][a-z0-9 .\-]{1,23}$/.test(n) ? n : ''; };

const plainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** The rules a site's feed.json has reached by now: [{ at: '2026-12-30 17:20' (IST), rules: {…}, why }]. Lists of names grow together key by key, null takes a key away. */
export function rulesAt(feed, now) {
  const out = {};
  for (const step of [...(Array.isArray(feed) ? feed : [])].map((f) => ({ ...f, ms: Date.parse(String(f.at).replace(' ', 'T') + ':00+05:30') })).filter((f) => f.ms <= now).sort((a, b) => a.ms - b.ms))
    for (const [k, v] of Object.entries(step.rules || {})) { if (v === null) delete out[k]; else if (plainObject(v) && plainObject(out[k])) { out[k] = { ...out[k], ...v }; for (const [x, y] of Object.entries(v)) if (y === null) delete out[k][x]; } else out[k] = v; }
  return out;
}

/** One call of a page. box is what the store had, the answer says what to keep: { status, data, session, people, shared, mail, turns }. */
export function runSite(site, { method, path, query, body, now, random, rules, box }) {
  const s = box.session ? copy(box.session.data) : { browser: {} }, people = {}, mail = [];
  for (const [n, p] of Object.entries(box.people || {})) people[n] = copy(p.data);
  const shared = box.shared ? copy(box.shared.data) : site.start ? site.start() : {};
  let over = false;
  if (s.person) {
    const p = people[s.person];
    if (!p || now >= s.ends || s.epoch !== p.epoch || (rules.idle && now - s.last > rules.idle * 60000)) { s.person = ''; over = true; } else if (now - s.last > 30000) s.last = now;
  }
  const was = s.person, refuse = (status, words, more) => { throw new Refuse(status, words, more); };
  const send = (to, words) => { if (nameOf(to)) mail.push({ to: nameOf(to), from: site.title, words: String(words).slice(0, 2000), at: now }); };
  const me = () => (s.person ? { name: s.person, since: people[s.person].joined, until: rules.idle ? Math.min(s.ends, now + rules.idle * 60000) : s.ends } : null);
  const accounts = {
    '/me': () => ({}),
    '/signin'() {
      const name = nameOf(body.name); if (!name) refuse(400, 'Take a made-up name with 2 to 24 letters.');
      const p = people[name] = people[name] || { joined: 0, epoch: 1, own: {} }, wait = p.code ? Math.ceil((p.code.sent + 20000 - now) / 1000) : 0;
      s.asked = name; if (wait > 0) return { name, known: !!p.joined, wait };
      p.code = { digits: String(100000 + Math.floor(random() * 900000)), until: now + 300000, tries: 0, sent: now };
      send(name, p.code.digits + ' is your code for ' + site.title + '. It works for 5 minutes.'); return { name, known: !!p.joined, wait: 0 };
    },
    '/code'() {
      const name = s.asked, p = people[name]; let words = '';
      if (!p || !p.code) words = 'Ask for a code first.'; else if (now > p.code.until) { p.code = null; words = 'This code is too old. Ask for a new one.'; }
      else if (String(body.code ?? '').replace(/\D/g, '') !== p.code.digits) { if (++p.code.tries >= 5) { p.code = null; words = 'Too many wrong codes. Ask for a new one.'; } else words = 'That is not the code. ' + (5 - p.code.tries) + ' tries left.'; }
      if (words) return { refused: 403, error: words, again: !p || !p.code };
      const fresh = !p.joined; if (fresh) p.joined = now; p.code = null; delete s.asked;
      Object.assign(s, { person: name, epoch: p.epoch, ends: now + rules.minutes * 60000, last: now });
      if (site.arrive) site.arrive({ browser: s.browser, person: p.own, who: name, now, fresh }); return { fresh };
    },
    '/signout'() { if (s.person && body.everywhere) people[s.person].epoch++; s.person = ''; return {}; }
  };
  let status = 200, data = {}, kept = true;
  try {
    if (accounts[path] && (path === '/me' || method === 'POST')) data = accounts[path]();
    else data = site.call({ method, path, query, body, now, random, rules, who: s.person || '', browser: s.browser, person: s.person ? people[s.person].own : null, shared, refuse, mail: send,
      need: () => s.person || refuse(401, over ? 'You were signed out. Sign in again to go on.' : 'Sign in to go on.', { needSignIn: true }) }) || {};
    if (data.refused) { status = data.refused; delete data.refused; }
  } catch (e) { if (!(e instanceof Refuse)) throw e; status = e.status; data = { error: e.words, ...e.more }; kept = false; }
  const old = box.session ? box.session.data : { browser: {} };
  if (!kept) { mail.length = 0; s.browser = copy(old.browser || {}); }
  const changed = Object.entries(people).filter(([n, p]) => kept && text(p) !== text(((box.people || {})[n] || {}).data)).map(([n, p]) => ({ name: n, version: ((box.people || {})[n] || {}).version || 0, data: p }));
  return { status, data: { ...data, me: me(), over }, session: text(s) !== text(old) ? s : null, people: changed, mail, turns: !!s.person && s.person !== was,
    shared: kept && text(shared) !== text(box.shared ? box.shared.data : null) && (box.shared || text(shared) !== text(site.start ? site.start() : {})) ? { version: box.shared ? box.shared.version : 0, data: shared } : null };
}
