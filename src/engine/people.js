// Made-up customers: a name, and a code that arrives in the postbox. No password, nothing real.
// state.people[shop][name] = { name, joined, epoch, area, cart, code }; state.mail = [{ to, from, words, at }].
// state.rules can be changed from outside: signIn (order only when signed in), minutes (how long a sign-in lasts).

var SHOP_NAMES = { dabba: 'Dabba Dash', rocket: 'Rasoi Rocket', thali: 'Thali Tide' };
var RULES = { signIn: false, minutes: 43200 };
function rule(name) { return own(state.rules, name) ? state.rules[name] : RULES[name]; }

function nameKey(raw) {
  var n = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return /^[a-z][a-z0-9 .\-]{1,23}$/.test(n) ? n : '';
}
function peopleOf(shop) { if (!own(state.people, shop)) state.people[shop] = {}; return state.people[shop]; }

/** Who is signed in, or null. A sign-in that is over is ended here, and the session remembers that it was. */
function personOf(shop, session, now) {
  if (!session.person) return null;
  var p = own(peopleOf(shop), session.person) ? peopleOf(shop)[session.person] : null;
  if (p && now < session.ends && session.epoch === p.epoch) return p;
  session.person = ''; session.cart = null; session.ended = true;
  return null;
}

function askCode(shop, session, raw, req) {
  var name = nameKey(raw);
  if (!name) return { error: 'Take a made-up name with 2 to 24 letters.' };
  var people = peopleOf(shop);
  if (!own(people, name)) people[name] = { name: name, joined: 0, epoch: 1, area: '', cart: null, code: null };
  var p = people[name];
  var wait = p.code ? Math.ceil((p.code.sent + 20000 - req.now) / 1000) : 0;
  if (wait > 0) { session.asked = name; return { error: 'A code is on its way. You can ask for a new one in ' + wait + ' seconds.', sent: true }; }
  p.code = { digits: String(100000 + Math.floor(req.chance * 900000)), until: req.now + 300000, tries: 0, sent: req.now };
  session.asked = name;
  state.mail.push({ to: name, from: SHOP_NAMES[shop], words: p.code.digits + ' is your code for ' + SHOP_NAMES[shop] + '. It works for 5 minutes.', at: req.now });
  if (state.mail.length > 200) state.mail.shift();
  return { ok: true, name: name, known: !!p.joined };
}

function giveCode(shop, session, raw, req) {
  var name = session.asked, p = name && own(peopleOf(shop), name) ? peopleOf(shop)[name] : null;
  if (!p || !p.code) return { error: 'Ask for a code first.', again: true };
  if (req.now > p.code.until) { p.code = null; return { error: 'This code is too old. Ask for a new one.', again: true }; }
  if (String(raw || '').replace(/\D/g, '') !== p.code.digits) {
    if (++p.code.tries >= 5) { p.code = null; return { error: 'Too many wrong codes. Ask for a new one.', again: true }; }
    return { error: 'That is not the code. ' + (5 - p.code.tries) + ' tries left.' };
  }
  p.code = null;
  var fresh = !p.joined;
  if (fresh) p.joined = req.now;
  delete session.asked; delete session.ended;
  session.person = name; session.epoch = p.epoch; session.ends = req.now + rule('minutes') * 60000;
  // what was put into the cart before signing in comes along; with an empty one, the cart of the account is back
  if (!session.cart) session.cart = p.cart;
  if (!session.area) session.area = p.area;
  return { ok: true, name: name, fresh: fresh };
}

function signOut(shop, session, everywhere) {
  var p = session.person && own(peopleOf(shop), session.person) ? peopleOf(shop)[session.person] : null;
  if (p) { p.area = session.area; p.cart = session.cart; if (everywhere) p.epoch++; }
  session.person = ''; session.cart = null; delete session.ended;
  return { ok: true };
}

function meData(shop, session, now) {
  var p = personOf(shop, session, now);
  return p ? { name: p.name, since: dateText(p.joined), until: dateText(session.ends), orders: ordersOf(shop, session).length } : null;
}
