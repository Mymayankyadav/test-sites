// Coupons. Each shop has its own; their numbers and whether they run change at 11:00, 14:00, 18:00 and 21:00.
// Kinds: percent (with cap), flat, freedel, bogo. Conditions: min, only some restaurants, hours, weekdays,
// first order, a bank card nobody has, a membership nobody has, a limited stock.

var BANK = 'Copper Leaf Bank';

// code, kind, options. "runs" = chance to be on in a window; value lists are drawn per window.
var COUPON_BOOK = {
  dabba: [
    { code: 'DABBA50', kind: 'percent', pct: [50], cap: [6000, 7500, 9000], min: [14900], runs: 0.85 },
    { code: 'TIFFIN125', kind: 'flat', off: [10000, 12500, 15000], min: [44900, 54900, 59900], runs: 0.8 },
    { code: 'SKIPFEE', kind: 'freedel', min: [19900, 29900], runs: 0.7 },
    { code: 'FIRSTDABBA', kind: 'percent', pct: [60], cap: [12000], min: [19900], first: true, runs: 1 },
    { code: 'TWINSTEEL', kind: 'bogo', min: [19900], where: 0.6, runs: 0.55 },
    { code: 'COPPER20', kind: 'percent', pct: [20], cap: [25000], min: [39900], bank: true, runs: 1 },
    { code: 'LAST12', kind: 'flat', off: [14000, 17500], min: [39900], stock: 12, runs: 0.6 },
    { code: 'RAINCHECK', kind: 'flat', off: [7000, 9000, 11000], min: [34900], banner: true, runs: 0.6 },
    { code: 'CLUBDABBA', kind: 'percent', pct: [35], cap: [30000], min: [29900], member: true, runs: 1 },
    { code: 'HOUSE', kind: 'percent', pct: [10, 15, 20], cap: [6000, 8000, 10000], min: [24900], where: 0.3, auto: true, runs: 0.9, title: 'Kitchen offer' }
  ],
  thali: [
    { code: 'HIGHTIDE', kind: 'percent', pct: [30, 40], cap: [8000, 11000, 13000], min: [29900], runs: 0.8 },
    { code: 'SAND100', kind: 'flat', off: [8000, 10000, 13000], min: [49900, 59900], runs: 0.85 },
    { code: 'FERRY', kind: 'freedel', min: [24900, 34900], runs: 0.65 },
    { code: 'NEWSAIL', kind: 'percent', pct: [40], cap: [15000], min: [19900], first: true, runs: 1 },
    { code: 'LOWTIDE', kind: 'percent', pct: [25], cap: [12000], min: [19900], hours: [840, 1080], runs: 1 },
    { code: 'TWOSHELLS', kind: 'bogo', min: [14900], where: 0.5, runs: 0.5 },
    { code: 'LEAFCARD', kind: 'flat', off: [20000], min: [59900], bank: true, runs: 1 },
    { code: 'PEARL', kind: 'flat', off: [12000, 16000], min: [44900], stock: 12, where: 0.7, runs: 0.55 },
    { code: 'MOONRISE', kind: 'percent', pct: [45], cap: [10000, 14000], min: [24900], hours: [1260, 1440], banner: true, runs: 0.8 },
    { code: 'HARBOURCLUB', kind: 'percent', pct: [30], cap: [25000], min: [24900], member: true, runs: 1 },
    { code: 'WEEKWAVE', kind: 'flat', off: [7500], min: [29900], days: [1, 2, 3], runs: 1 },
    { code: 'HOUSE', kind: 'percent', pct: [12, 18], cap: [7000, 9000], min: [19900], where: 0.3, auto: true, runs: 0.85, title: 'Restaurant offer' }
  ],
  rocket: [
    { code: 'LIFTOFF', kind: 'percent', pct: [50], cap: [8000, 10000, 12000], min: [24900], runs: 0.75 },
    { code: 'ORBIT150', kind: 'flat', off: [12000, 15000, 18000], min: [59900, 69900], runs: 0.75 },
    { code: 'ZEROG', kind: 'freedel', min: [14900, 39900], auto: true, runs: 0.35, title: 'Free delivery' },
    { code: 'MAIDEN', kind: 'flat', off: [12500], min: [24900], first: true, runs: 1 },
    { code: 'BOOSTER', kind: 'bogo', min: [9900], where: 0.45, runs: 0.55 },
    { code: 'COPPERFLY', kind: 'percent', pct: [30], cap: [20000], min: [34900], bank: true, runs: 1 },
    { code: 'COMET12', kind: 'percent', pct: [40], cap: [18000], min: [34900], stock: 12, runs: 0.55 },
    { code: 'NIGHTSKY', kind: 'flat', off: [9000, 12000], min: [39900], banner: true, hours: [1080, 1440], runs: 0.7 },
    { code: 'WEEKENDER', kind: 'percent', pct: [25], cap: [15000], min: [29900], days: [5, 6, 0], runs: 1 },
    { code: 'CREW', kind: 'flat', off: [15000], min: [29900], member: true, runs: 1 },
    { code: 'HOUSE', kind: 'percent', pct: [10, 20], cap: [5000, 9000], min: [19900], where: 0.28, auto: true, runs: 0.85, title: 'Kitchen offer' }
  ]
};

var couponCache = {};
/** The coupons of a shop in the window of the moment, with their numbers filled in. */
function couponsAt(shop, c) {
  var key = shop + '|' + c.windowDay + '|' + c.window;
  if (couponCache[key]) return couponCache[key];
  var out = COUPON_BOOK[shop].map(function (t) {
    var r = rng('coupon', shop, t.code, c.windowDay, c.window);
    var cp = { code: t.code, kind: t.kind, running: r() < t.runs, min: r.pick(t.min), first: !!t.first, bank: !!t.bank,
      member: !!t.member, auto: !!t.auto, banner: !!t.banner, hours: t.hours || null, days: t.days || null,
      stock: t.stock || 0, where: t.where || 1, title: t.title || t.code, shop: shop };
    if (t.pct) cp.pct = r.pick(t.pct);
    if (t.cap) cp.cap = r.pick(t.cap);
    if (t.off) cp.off = r.pick(t.off);
    return cp;
  });
  if (Object.keys(couponCache).length > 400) couponCache = {};
  couponCache[key] = out;
  return out;
}
function couponByCode(shop, code, c) {
  var want = String(code || '').trim().toUpperCase();
  return couponsAt(shop, c).filter(function (cp) { return cp.code === want; })[0] || null;
}
function couponFitsKitchen(cp, listing) { return cp.where >= 1 || roll('where', cp.shop, cp.code, listing.id) < cp.where; }

/** How many of a limited coupon are left: they go while the window runs, and our own orders take some. */
function couponLeft(cp, c, usedByUs) {
  var start = [660, 840, 1080, 1260][c.window];
  var passed = (c.day - c.windowDay) * 1440 + c.min - start;
  var pace = 14 + Math.floor(roll('pace', cp.shop, c.windowDay, c.window) * 18);   // minutes per coupon
  return Math.max(0, cp.stock - Math.floor(passed / pace) - (usedByUs || 0));
}
function stockKey(cp, c) { return cp.shop + '|' + cp.code + '|' + c.windowDay + '|' + c.window; }

function couponWords(cp) {
  var s = cp.kind === 'percent' ? cp.pct + '% off, up to ' + rupees(cp.cap)
    : cp.kind === 'flat' ? rupees(cp.off) + ' off'
      : cp.kind === 'freedel' ? 'Free delivery'
        : 'Buy one, get one on breads and marked snacks';
  var cond = ['on dishes worth ' + rupees(cp.min) + ' or more'];
  if (cp.where < 1) cond.push('only at some restaurants');
  if (cp.hours) cond.push('only ' + hhmm(cp.hours[0]) + ' to ' + (cp.hours[1] >= 1440 ? 'midnight' : hhmm(cp.hours[1])));
  if (cp.days) cond.push('only ' + cp.days.map(function (d) { return DAY_NAMES[d]; }).join(', '));
  if (cp.first) cond.push('first order in this shop only');
  if (cp.bank) cond.push('pay with a ' + BANK + ' card');
  if (cp.member) cond.push('members only');
  if (cp.stock) cond.push('limited stock');
  return s + ' ' + cond.join(', ') + '.';
}

/** Why a coupon cannot be used, or '' if it can. facts = { listing, c, dishes (paise), firstUsed, stockUsed } */
function couponRefusal(cp, facts) {
  var c = facts.c;
  if (!cp.running) return cp.code + ' is not running right now.';
  if (cp.bank) return 'This needs a ' + BANK + ' card. You have none saved.';
  if (cp.member) return 'This one is for members. You are not a member.';
  if (!couponFitsKitchen(cp, facts.listing)) return cp.code + ' is not valid at ' + facts.listing.name + '.';
  if (cp.hours && !(c.min >= cp.hours[0] && c.min < cp.hours[1])) return 'Valid only from ' + hhmm(cp.hours[0]) + ' to ' + (cp.hours[1] >= 1440 ? 'midnight' : hhmm(cp.hours[1])) + '.';
  if (cp.days && cp.days.indexOf(c.weekday) < 0) return 'Valid only on ' + cp.days.map(function (d) { return DAY_NAMES[d]; }).join(', ') + '.';
  if (cp.first && facts.firstUsed) return 'Only for a first order here. You have ordered already.';
  if (cp.stock && couponLeft(cp, c, facts.stockUsed) <= 0) return 'All gone. ' + cp.code + ' has run out.';
  if (facts.dishes < cp.min) return 'Add ' + rupees(cp.min - facts.dishes) + ' more to use ' + cp.code + '.';
  return '';
}
