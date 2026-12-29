// Rasoi Rocket: one page in the browser, one endpoint: POST /graph { query: "Name", vars: {} }.
// Errors come back with status 200 and an "errors" list.

var RR_PAGE = 6;

function rrError(message, code, extra) {
  var e = { message: message, code: code || 'BAD_REQUEST' };
  for (var k in extra) e[k] = extra[k];
  return { errors: [e] };
}
function rrCart(ctx) { return cartData(cartView('rocket', ctx.s, ctx.c)); }
function rrAfter(ctx, result) {
  if (result.error) return rrError(result.error, result.conflict ? 'CART_CONFLICT' : result.needArea ? 'NEED_AREA' : 'REFUSED', { cart: rrCart(ctx) });
  return { data: { cart: rrCart(ctx) } };
}
function rrClock(ctx) { return { serverNow: ctx.c.now, dealsEndAt: slotEnd(ctx.c) }; }

/** Restaurants without an area: names and ratings only, no times, fees or prices. */
function rrTeasers(c, v) {
  var q = String(v.q || '').trim().toLowerCase().slice(0, 60);
  return LISTINGS.rocket.filter(function (l) {
    if (v.veg && !l.kitchen.veg) return false;
    if (v.rating && l.rating < 4) return false;
    if (v.offers && !offerLine(l, c)) return false;
    return !q || l.name.toLowerCase().indexOf(q) >= 0 || menuOf(l).dishes.some(function (d) { return dishMatches(d, q); });
  }).map(function (l) {
    return { id: l.id, name: l.name, rating: l.rating, ratings: l.ratings, veg: l.kitchen.veg, style: l.kitchen.style, open: isOpen(l, c),
      openText: openText(l, c), offer: offerLine(l, c), promoted: l.promoted, minutes: null, km: null, priceForTwo: null, deal: 0 };
  });
}

var ROCKET_QUERIES = {
  Boot: function (ctx) {
    var banner = bannerCoupon('rocket', ctx.c);
    return { data: { areas: AREAS.map(function (a) { return { id: a.id, name: a.name }; }), area: ctx.s.area || null, cart: rrCart(ctx), sorts: SORTS,
      banner: banner ? { code: banner.code, words: couponWords(banner) } : null, clock: rrClock(ctx) } };
  },
  SetArea: function (ctx, v) {
    if (!own(AREA_BY_ID, v.area)) return rrError('Choose one of the six areas.');
    ctx.s.area = v.area;
    if (ctx.s.cart) takeSnapshot('rocket', ctx.s, ctx.c);
    return { data: { area: v.area, cart: rrCart(ctx) } };
  },
  Feed: function (ctx, v) {
    var all = ctx.s.area ? browse('rocket', ctx.s.area, ctx.c, v) : rrTeasers(ctx.c, v);
    var from = Math.max(0, toInt(v.after, 0));
    var nodes = all.slice(from, from + RR_PAGE);
    nodes.forEach(function (x) { x.cuisine = CUISINE[x.style]; x.art = coverSvg(LISTINGS.rocket[x.id - 1]); });
    return { data: { total: all.length, nodes: nodes, next: from + RR_PAGE < all.length ? from + RR_PAGE : null, hasArea: !!ctx.s.area, clock: rrClock(ctx) } };
  },
  Restaurant: function (ctx, v) {
    var listing = listingOf('rocket', v.id);
    if (!listing) return rrError('No such restaurant.', 'NOT_FOUND');
    var c = ctx.c, area = ctx.s.area;
    var sections = menuView(listing, c, v.q, v.veg);
    sections.forEach(function (s) {
      s.dishes.forEach(function (d) {
        d.picture = dishSvg(d.art, d.color, listing.name + d.name, 76);
        delete d.art; delete d.color;
        if (!area) {
          d.sizes.forEach(function (z) { z.price = null; z.old = 0; z.deal = 0; });
          d.groups = d.groups.map(function (g) { return { id: g.id, name: g.name, required: g.required, max: g.max, choices: g.choices.map(function (x) { return { id: x.id, name: x.name, price: null }; }) }; });
        }
      });
    });
    var card = area ? cardOf(listing, area, c) : { id: listing.id, name: listing.name, rating: listing.rating, ratings: listing.ratings, veg: listing.kitchen.veg, open: isOpen(listing, c), openText: openText(listing, c), offer: offerLine(listing, c) };
    card.cuisine = CUISINE[listing.kitchen.style];
    var ch = area ? chargesFor(listing, area, c) : null;
    return { data: { restaurant: card, sections: sections, delivers: !area || deliversTo(listing, area), hasArea: !!area,
      fees: ch && { delivery: ch.delivery, freeAbove: ch.freeAbove, packing: ch.packing, busy: ch.busy, rain: ch.rain }, clock: rrClock(ctx) } };
  },
  Deals: function (ctx) {
    var deals = lightningDeals('rocket', ctx.c);
    var rows = Object.keys(deals).map(function (id) {
      var l = LISTINGS.rocket[id - 1], d = menuOf(l).byId[deals[id].dish];
      var p = priceNow(l, d, d.variants[0], ctx.c);
      return { restaurantId: l.id, restaurant: l.name, dish: d.name, pct: deals[id].pct, price: ctx.s.area ? p.price : null, old: ctx.s.area ? p.old : null,
        delivers: !ctx.s.area || deliversTo(l, ctx.s.area) };
    }).filter(function (x) { return x.delivers; });
    return { data: { deals: rows, coupons: couponList('rocket', ctx.s, ctx.c), clock: rrClock(ctx) } };
  },
  Cart: function (ctx) { return { data: { cart: rrCart(ctx) } }; },
  CartAdd: function (ctx, v) { return rrAfter(ctx, cartAdd('rocket', ctx.s, v, ctx.c)); },
  CartQty: function (ctx, v) { return rrAfter(ctx, cartSetQty('rocket', ctx.s, v.line, v.qty, ctx.c)); },
  CartNote: function (ctx, v) {
    if (ctx.s.cart) ctx.s.cart.note = String(v.note || '').slice(0, 200);
    return { data: { cart: rrCart(ctx) } };
  },
  Coupons: function (ctx) { return { data: { coupons: couponList('rocket', ctx.s, ctx.c) } }; },
  ApplyCoupon: function (ctx, v) { return rrAfter(ctx, applyCoupon('rocket', ctx.s, v.code, ctx.c)); },
  RemoveCoupon: function (ctx) { return rrAfter(ctx, removeCoupon('rocket', ctx.s, ctx.c)); },
  Checkout: function (ctx) {
    var v = cartView('rocket', ctx.s, ctx.c);
    if (!v) return { data: { cart: null } };
    return { data: { cart: cartData(v), changes: changesSince(v, ctx.s.cart.snap), tips: TIPS, slots: timeSlots(ctx.c),
      addresses: ADDRESSES.map(function (a) { return { id: a.id, label: a.label, line: a.line + ', ' + AREA_BY_ID[v.area].name }; }) } };
  },
  PlaceOrder: function (ctx, v) {
    var r = placeOrder('rocket', ctx.s, v, ctx.c);
    return r.error ? rrError(r.error, r.changed ? 'BILL_CHANGED' : 'REFUSED') : { data: { number: r.order.number } };
  },
  Orders: function (ctx) { return { data: { orders: ordersOf('rocket', ctx.s).map(function (o) { return orderData(o, ctx.req.now); }) } }; },
  Order: function (ctx, v) {
    var o = orderByNumber('rocket', ctx.s, v.number);
    return o ? { data: { order: orderData(o, ctx.req.now) } } : rrError('No such order.', 'NOT_FOUND');
  }
};

function rrShell() {
  return htmlRes(page('Rasoi Rocket', '/rocket.css',
    '<header><div class="logo">RASOI<span>ROCKET</span></div><div id="where" role="button" tabindex="0">Set area</div></header>' +
    '<main id="stage"><div class="spin">Fuelling…</div></main>' +
    '<footer>' + FOOT + '</footer>' +
    '<div id="dock"><div data-go="#/">Explore</div><div data-go="#/deals">Deals</div><div data-go="#/cart">Cart <b id="count"></b></div><div data-go="#/orders">Orders</div></div>' +
    '<div id="layer" hidden></div>' +
    '<div id="cookies" hidden><p>We use cookies to keep your cart in orbit.</p><div class="ok" role="button" tabindex="0">Accept</div><div class="no">Only needed ones</div></div>' +
    '<div id="note" role="status" hidden></div>' +
    '<script src="/rocket.js"></script>'));
}

function rocketShop(req) {
  if (req.path === '/rocket.css') return cssRes(ASSETS['rocket.css']);
  if (req.path === '/rocket.js') return jsRes(ASSETS['rocket.client.js']);
  if (req.path === '/favicon.ico') return respond(204, 'text/plain', '');
  return withSession(req, 'rr_sid', function (s) {
    if (req.path === '/graph') {
      if (req.method !== 'POST') return jsonRes(rrError('Send a POST with a query name.'), 405);
      var body = bodyOf(req);
      if (typeof body.query !== 'string' || !own(ROCKET_QUERIES, body.query)) return jsonRes(rrError('Unknown query.', 'UNKNOWN_QUERY'));
      var vars = body.vars && typeof body.vars === 'object' ? body.vars : {};
      return jsonRes(ROCKET_QUERIES[body.query]({ req: req, s: s, c: clock(req.now) }, vars));
    }
    var res = rrShell();
    if (req.path !== '/') res.status = 404;
    return res;
  });
}
