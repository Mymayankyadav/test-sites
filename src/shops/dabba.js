// Dabba Dash: one page in the browser over a JSON API.

function dbArea(ctx) { return ctx.s.area ? { id: ctx.s.area, name: AREA_BY_ID[ctx.s.area].name } : null; }
function dbCart(ctx) { return cartData(cartView('dabba', ctx.s, ctx.c)); }
function dbFail(error, status, more) {
  var body = { error: error };
  for (var k in more) body[k] = more[k];
  return jsonRes(body, status || 400);
}
/** An answer after a cart change: the error if there is one, else the new cart. */
function dbAfter(ctx, result) {
  if (result.error) return dbFail(result.error, result.conflict ? 409 : 400, { conflict: !!result.conflict, needArea: !!result.needArea, cart: dbCart(ctx) });
  return jsonRes({ cart: dbCart(ctx) });
}

function dbRestaurant(ctx, listing) {
  var c = ctx.c, area = ctx.s.area || AREAS[0].id, ch = chargesFor(listing, area, c);
  var card = cardOf(listing, area, c);
  card.cuisine = CUISINE[listing.kitchen.style];
  var sections = menuView(listing, c, ctx.req.query.q, ctx.req.query.veg === '1');
  sections.forEach(function (s) { s.dishes.forEach(function (d) { d.image = '/img/d/' + listing.id + '/' + d.id + '.svg'; delete d.art; delete d.color; }); });
  return jsonRes({ restaurant: card, delivers: deliversTo(listing, area), sections: sections,
    fees: { delivery: ch.delivery, freeAbove: ch.freeAbove, packing: ch.packing, smallBelow: ch.smallBelow, busy: ch.busy, rain: ch.rain } });
}

function dbApi(ctx) {
  var req = ctx.req, s = ctx.s, c = ctx.c, p = req.parts, m = req.method;
  var what = p[1] || '', body = m === 'GET' ? {} : bodyOf(req);
  // a sign-in that is over is told at the first call that needs one
  if (s.ended && ['cart', 'coupon', 'checkout', 'orders', 'me'].indexOf(what) >= 0) {
    delete s.ended;
    return dbFail('You were signed out. Sign in again to go on.', 401, { needSignIn: true, signedOut: true, cart: null });
  }
  if (what === 'me') return jsonRes({ me: meData('dabba', s, req.now) });
  if (what === 'signin' && m === 'POST') {
    var asked = askCode('dabba', s, body.name, req);
    return asked.error ? dbFail(asked.error, asked.sent ? 429 : 400, { sent: !!asked.sent }) : jsonRes({ name: asked.name, known: asked.known });
  }
  if (what === 'code' && m === 'POST') {
    var given = giveCode('dabba', s, body.code, req);
    return given.error ? dbFail(given.error, 403, { again: !!given.again }) : jsonRes({ me: meData('dabba', s, req.now), fresh: given.fresh, area: dbArea(ctx), cart: dbCart(ctx) });
  }
  if (what === 'signout' && m === 'POST') { signOut('dabba', s, body.everywhere === true); return jsonRes({ me: null, area: dbArea(ctx), cart: null }); }
  if (what === 'boot') {
    var banner = bannerCoupon('dabba', c);
    return jsonRes({ me: meData('dabba', s, req.now), signIn: !!rule('signIn'),  areas: AREAS.map(function (a) { return { id: a.id, name: a.name }; }), area: dbArea(ctx), cart: dbCart(ctx),
      banner: banner ? { code: banner.code, words: couponWords(banner) } : null, sorts: SORTS });
  }
  if (what === 'area' && m === 'POST') {
    if (!own(AREA_BY_ID, body.area)) return dbFail('Choose one of the six areas.');
    s.area = body.area;
    if (s.cart) takeSnapshot('dabba', s, c);
    return jsonRes({ area: dbArea(ctx), cart: dbCart(ctx) });
  }
  if (what === 'restaurants') {
    if (p[2]) { var l = listingOf('dabba', p[2]); return l ? dbRestaurant(ctx, l) : dbFail('No such restaurant.', 404); }
    if (!s.area) return dbFail('Choose a delivery area first.', 400, { needArea: true });
    var cards = browse('dabba', s.area, c, req.query);
    cards.forEach(function (x) { x.image = '/img/r/' + x.id + '.svg'; x.cuisine = CUISINE[x.style]; });
    return jsonRes({ restaurants: cards });
  }
  if (what === 'suggest') return jsonRes({ suggestions: suggest('dabba', s.area || AREAS[0].id, req.query.q) });
  if (what === 'cart') {
    if (m === 'GET') return jsonRes({ cart: dbCart(ctx) });
    if (p[2] === 'line') return dbAfter(ctx, cartSetQty('dabba', s, body.line, body.qty, c));
    if (p[2] === 'note') {
      if (s.cart) s.cart.note = String(body.note || '').slice(0, 200);
      return jsonRes({ cart: dbCart(ctx) });
    }
    return dbAfter(ctx, cartAdd('dabba', s, body, c));
  }
  if (what === 'coupons') return jsonRes({ coupons: couponList('dabba', s, c) });
  if (what === 'coupon') return dbAfter(ctx, m === 'DELETE' ? removeCoupon('dabba', s, c) : applyCoupon('dabba', s, body.code, c));
  if (what === 'offers') {
    var deals = lightningDeals('dabba', c);
    return jsonRes({ coupons: couponList('dabba', s, c), until: timeText(slotEnd(c)), deals: Object.keys(deals).map(function (id) {
      var li = LISTINGS.dabba[id - 1], d = menuOf(li).byId[deals[id].dish];
      return { restaurantId: li.id, restaurant: li.name, dish: d.name, pct: deals[id].pct, delivers: !s.area || deliversTo(li, s.area) };
    }).filter(function (x) { return x.delivers; }) });
  }
  if (what === 'checkout') {
    var v = cartView('dabba', s, c);
    if (!v) return jsonRes({ cart: null });
    return jsonRes({ cart: cartData(v), changes: changesSince(v, s.cart.snap), tips: TIPS, slots: timeSlots(c),
      addresses: ADDRESSES.map(function (a) { return { id: a.id, label: a.label, line: a.line + ', ' + AREA_BY_ID[v.area].name }; }) });
  }
  if (what === 'orders') {
    if (m === 'POST') {
      var r = placeOrder('dabba', s, body, c);
      return r.error ? dbFail(r.error, r.needSignIn ? 401 : 409, { changed: !!r.changed, needSignIn: !!r.needSignIn }) : jsonRes({ number: r.order.number });
    }
    if (p[2]) { var o = orderByNumber('dabba', s, p[2]); return o ? jsonRes({ order: orderData(o, req.now) }) : dbFail('No such order.', 404); }
    return jsonRes({ orders: ordersOf('dabba', s).map(function (x) { return orderData(x, req.now); }) });
  }
  return dbFail('There is no such call.', 404);
}

var DB_MARK = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect x="5" y="4" width="18" height="7" rx="3" fill="#c6e84a"/><rect x="5" y="12" width="18" height="6" rx="2" fill="#c6e84a"/><rect x="5" y="19" width="18" height="6" rx="2" fill="#c6e84a"/></svg>';

/** The page every address of the shop shows. at = { base, api, postbox }: where the pages, the server and the made-up mail are. All empty: everything at the root of one address. */
function dbShell(at) {
  at = at || {};
  var b = at.base || '', end = b ? '/' : '', tab = function (p, label) { return '<a href="' + b + p + (p === '/' ? '' : end) + '" data-link>' + label + '</a>'; };
  return page('Dabba Dash', b + '/dabba.css',
    '<header id="top">' + DB_MARK + '<b>Dabba Dash</b><button id="areaBtn" type="button">Choose area ▾</button><button id="meBtn" type="button">Sign in</button></header>' +
    '<main id="view" aria-live="polite"><div class="skel tall"></div><div class="skel"></div></main>' +
    '<footer>' + FOOT + '</footer>' +
    '<div id="cartbar" hidden></div>' +
    '<nav id="tabs">' + tab('/', 'Home') + tab('/search', 'Search') + tab('/offers', 'Offers') + tab('/orders', 'Orders') + '</nav>' +
    '<div id="veil" hidden></div><div id="sheet" role="dialog" aria-modal="true" hidden></div><div id="toast" role="status" hidden></div>' +
    '<script src="' + b + '/dabba.js" data-base="' + esc(b) + '" data-api="' + esc(at.api || '') + '" data-postbox="' + esc(at.postbox || '') + '"></script>', at.head);
}

function dabbaShop(req) {
  var p = req.parts;
  if (req.path === '/dabba.css') return cssRes(ASSETS['dabba.css']);
  if (req.path === '/dabba.js') return jsRes(ASSETS['dabba.client.js']);
  if (req.path === '/favicon.ico') return respond(204, 'text/plain', '');
  if (p[0] === 'img') {
    var l = listingOf('dabba', String(p[2] || '').replace('.svg', ''));
    if (l && p[1] === 'r') return svgRes(coverSvg(l));
    var key = String(p[3] || '').replace('.svg', '');
    var d = l && own(menuOf(l).byId, key) ? menuOf(l).byId[key] : null;
    return d ? svgRes(dishSvg(d.art, d.color, l.name + d.name, 96)) : respond(404, 'text/plain', 'No picture.');
  }
  return withSession(req, 'dd_sid', function (s) {
    if (p[0] === 'api') return dbApi({ req: req, s: s, c: clock(req.now) });
    var known = !p.length || ['search', 'offers', 'orders', 'cart', 'checkout', 'r'].indexOf(p[0]) >= 0;
    var res = htmlRes(dbShell({ postbox: postboxNear(req) }));
    if (!known) res.status = 404;
    return res;
  });
}
