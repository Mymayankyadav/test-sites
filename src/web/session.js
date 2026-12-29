// The cookie that keeps a customer's area and cart. Each shop host has its own.

/** The made-up mail, on the same small server under a name of its own. */
function postboxNear(req) { var port = /:\d+$/.exec(String(req.headers.host || '')); return 'http://postbox.localhost' + (port ? port[0] : '') + '/'; }
var COOKIE_SHOP = { dd_sid: 'dabba', rr_sid: 'rocket', tt_sid: 'thali' };

/** Calls work(session) with the session of the request, and sets the cookie if it is new. */
function withSession(req, cookie, work) {
  var s = sessionFor(req.cookies[cookie]);
  s.data.sid = s.sid;
  var shop = COOKIE_SHOP[cookie], who = personOf(shop, s.data, req.now);
  if (who) { s.data.area = who.area || s.data.area; s.data.cart = who.cart; }
  var res = work(s.data);
  // the account keeps them; signing in or out may have happened in between
  who = s.data.person ? personOf(shop, s.data, req.now) : null;
  if (who) { who.area = s.data.area; who.cart = s.data.cart; s.data.cart = null; }
  if (s.fresh) res.headers['set-cookie'] = cookie + '=' + s.sid + '; Path=/; SameSite=Lax; Max-Age=2592000';
  return res;
}

/** The cart as the one-page shops send it to the browser. */
function cartData(v) {
  if (!v) return null;
  return {
    restaurant: { id: v.listing.id, name: v.listing.name }, area: v.area, minutes: v.minutes, count: v.count,
    lines: v.lines.map(function (l) {
      return { index: l.index, name: l.name, label: l.label, qty: l.qty, unit: l.unit, amount: l.amount, veg: l.dish.veg, soldOut: l.soldOut };
    }),
    note: v.note, typedCoupon: v.typed, coupon: v.bill.coupon, automatic: v.bill.auto, discount: v.bill.discount, couponProblem: v.bill.refusal,
    bill: billLines(v.bill), total: v.bill.total, blocked: v.blocked
  };
}

function orderData(o, now) {
  return { number: o.number, restaurant: o.restaurant, placedAt: dateText(o.placedAt), lines: o.lines, note: o.note, bill: billLines(o.bill),
    tip: o.tip, paid: o.paid, address: o.address, slot: o.slot, status: orderStatus(o, now), steps: ORDER_STEPS,
    notice: 'This is a test shop. Nothing was ordered and nothing was paid.' };
}
