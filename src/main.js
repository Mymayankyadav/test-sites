// The one interface: handle(request), save(), load(text), about().

var VERSION = '1.0.0';
var SHOP_HANDLERS = Object.create(null);   // host -> { handle(req), wait: [lo, hi] }
function register(host, handler, wait) { SHOP_HANDLERS[host] = { handle: handler, wait: wait }; }

register('truth.localhost', truthShop, [60, 150]);
register('thalitide.localhost', thaliShop, [120, 700]);
register('dabbadash.localhost', dabbaShop, [90, 500]);
register('rasoirocket.localhost', rocketShop, [200, 900]);

register('postbox.localhost', postboxShop, [60, 200]);

/** How long a server would take: fixed by what is asked and in which ten minutes. */
function waitFor(req, range) {
  var staticFile = /\.(css|js)$/.test(req.path);
  var lo = staticFile ? 60 : range[0], hi = staticFile ? 140 : range[1];
  return Math.max(60, Math.min(900, Math.round(lo + roll('wait', req.host, req.method, req.path, clock(req.now).slot) * (hi - lo))));
}

function handle(raw) {
  var res, req;
  try {
    req = readRequest(raw);
    var shop = SHOP_HANDLERS[req.host];
    if (!shop) res = respond(404, 'text/plain; charset=utf-8', 'No shop at this address.');
    else res = shop.handle(req);
    res.wait = shop ? waitFor(req, shop.wait) : 60;
  } catch (e) {
    res = respond(500, 'text/plain; charset=utf-8', 'Something went wrong in the shop. ' + String(e && e.message));
    res.wait = 100;
  }
  return res;
}

globalThis.shops = {
  handle: handle,
  save: function () { return saveState(); },
  load: function (text) { return loadState(text); },
  about: function () { return { hosts: Object.keys(SHOP_HANDLERS), version: VERSION }; },
  // for the tests only: the parts the shops are made of
  parts: null
};
