// Bills worked out by hand, in paise. Every coupon kind and its limits.
import { freshShops, check, same, plain, at } from './lib.mjs';

export default function () {
  const P = freshShops().parts;
  // Wednesday 30 December 2026, 15:00 shop time
  const NOON = at('2026-12-30T15:00:00+05:30');
  const listing = { id: 7, name: 'Test Kitchen', shop: 'thali' };
  const charges = { packing: 500, delivery: 2500, freeAbove: 0, smallBelow: 19900, small: 2900, busy: 0, rain: 0, platform: 500 };
  const cp = (o) => Object.assign({ code: 'X', kind: 'flat', running: true, min: 0, first: false, bank: false, member: false, auto: false,
    banner: false, hours: null, days: null, stock: 0, where: 1, shop: 'thali' }, o);
  const item = (unit, qty, o) => Object.assign({ key: 'd' + unit, unit, qty, extra: 0, bogo: false }, o);

  function bill(items, coupons = [], code = '', o = {}) {
    const deal = { listing, c: P.clock(o.now || NOON), charges: Object.assign({}, charges, o.charges), coupons,
      firstUsed: !!o.firstUsed, stockUsed: () => o.stockUsed || 0 };
    return plain(P.makeBill(items, deal, code));
  }
  let n = 0;
  function T(name, b, total, discount, refusal) {
    n++;
    same([b.total, b.discount], [total, discount], 'bill ' + n + ' ' + name);
    check(refusal ? b.refusal.includes(refusal) : !b.refusal, 'bill ' + n + ' ' + name + ' refusal: "' + b.refusal + '"');
    check(b.total === b.dishes + b.packing + b.delivery + b.small + b.busy + b.rain + b.platform + b.gst - b.discount, 'bill ' + n + ' lines add up');
  }
  const two = [item(15000, 2)];            // 30000 dishes, 1000 packing: without coupon 30000+1000+2500+500+1550 = 35550
  const one = [item(10000, 1)];            // small order: 10000+500+2500+2900+500+525 = 16925

  T('plain', bill(two), 35550, 0);
  T('small-order fee', bill(one), 16925, 0);
  T('small fee edge below', bill([item(19800, 1)]), 19800 + 500 + 2500 + 2900 + 500 + 1015, 0);
  T('small fee edge at', bill([item(19900, 1)]), 19900 + 500 + 2500 + 500 + 1020, 0);
  T('gst rounds up', bill([item(20100, 1)]), 20100 + 500 + 2500 + 500 + 1030, 0);
  T('gst rounds half', bill([item(20010, 1)]), 20010 + 500 + 2500 + 500 + 1026, 0);
  T('extras count', bill([item(10000, 2, { extra: 5000 })]), 35550, 0);
  T('two different dishes', bill([item(10000, 1), item(20000, 1)]), 35550, 0);
  T('busy', bill(two, [], '', { charges: { busy: 2500 } }), 38050, 0);
  T('rain', bill(two, [], '', { charges: { rain: 3000 } }), 38550, 0);
  T('free delivery above, reached', bill(two, [], '', { charges: { freeAbove: 29900 } }), 33050, 0);
  T('free delivery above, not reached', bill(two, [], '', { charges: { freeAbove: 39900 } }), 35550, 0);
  T('packing per unit', bill([item(15000, 2)], [], '', { charges: { packing: 2500 } }), 30000 + 5000 + 2500 + 500 + 1750, 0);

  // percent with a cap
  const pct = cp({ kind: 'percent', pct: 50, cap: 7500, min: 14900 });
  T('percent capped', bill(two, [pct], 'X'), 35550 - 7500 - 375, 7500);            // gst on 31000-7500
  T('percent under cap', bill(two, [cp({ kind: 'percent', pct: 10, cap: 7500 })], 'X'), 35550 - 3000 - 150, 3000);
  T('percent exactly cap', bill(two, [cp({ kind: 'percent', pct: 25, cap: 7500 })], 'X'), 35550 - 7500 - 375, 7500);
  T('percent rounding', bill([item(20100, 1)], [cp({ kind: 'percent', pct: 33, cap: 99999 })], 'X'), 24630 - 6633 - 332, 6633);
  T('percent refused below min', bill(one, [pct], 'X'), 16925, 0, 'Add ₹49 more');
  T('percent at min', bill([item(14900, 1)], [pct], 'X'), 14900 + 500 + 2500 + 2900 + 500 + 398 - 7450, 7450);

  // flat
  const flat = cp({ off: 12000, min: 29900 });
  T('flat', bill(two, [flat], 'X'), 35550 - 12000 - 600, 12000);
  T('flat not more than the dishes', bill(one, [cp({ off: 15000 })], 'X'), 16925 - 10000 - 500, 10000);
  T('flat below min', bill([item(10000, 1)], [flat], 'X'), 16925, 0, 'Add ₹199 more');
  T('flat one rupee short', bill([item(29800, 1)], [flat], 'X'), 29800 + 500 + 2500 + 500 + 1515, 0, 'Add ₹1 more');
  T('flat 61 short', bill([item(23800, 1)], [flat], 'X'), 23800 + 500 + 2500 + 500 + 1215, 0, 'Add ₹61 more');

  // free delivery: no change to gst
  const free = cp({ kind: 'freedel', min: 19900 });
  T('freedel', bill(two, [free], 'X'), 35550 - 2500, 2500);
  T('freedel below min', bill(one, [free], 'X'), 16925, 0, 'Add ₹99 more');
  T('freedel when delivery is free anyway', bill(two, [free], 'X', { charges: { freeAbove: 29900 } }), 33050, 0);
  T('freedel long way', bill(two, [free], 'X', { charges: { delivery: 6500 } }), 35550 - 2500, 6500);

  // buy one get one
  const bogo = cp({ kind: 'bogo' });
  const naan = (q, o) => item(5000, q, Object.assign({ bogo: true }, o));
  const naanBase = (q) => { const d = 5000 * q; const pk = 500 * q; const small = d < 19900 ? 2900 : 0; return d + pk + 2500 + 500 + small + Math.round((d + pk) * 0.05); };
  T('bogo one unit gives nothing', bill([naan(1)], [bogo], 'X'), naanBase(1), 0);
  T('bogo two', bill([naan(2)], [bogo], 'X'), naanBase(2) - 5000 - 250, 5000);
  T('bogo three', bill([naan(3)], [bogo], 'X'), naanBase(3) - 5000 - 250, 5000);
  T('bogo four', bill([naan(4)], [bogo], 'X'), naanBase(4) - 10000 - 500, 10000);
  T('bogo across two lines of one dish', bill([naan(1), naan(1)], [bogo], 'X'), naanBase(2) - 5000 - 250, 5000);
  T('bogo not across different dishes', bill([naan(1), naan(1, { key: 'other' })], [bogo], 'X'), naanBase(2), 0);
  T('bogo only marked dishes', bill(two, [bogo], 'X'), 35550, 0);
  T('bogo does not free the extras', bill([naan(2, { extra: 1500 })], [bogo], 'X'), 13000 + 1000 + 2500 + 500 + 2900 + 700 - 5000 - 250, 5000);
  T('bogo below min', bill([naan(2)], [cp({ kind: 'bogo', min: 19900 })], 'X'), naanBase(2), 0, 'Add ₹99 more');

  // who and when
  T('some restaurants only: not this one', bill(two, [cp({ off: 5000, where: 0.000001 })], 'X'), 35550, 0, 'not valid at Test Kitchen');
  T('hours: inside', bill(two, [cp({ off: 5000, hours: [840, 1080] })], 'X'), 35550 - 5250, 5000);
  T('hours: at the start', bill(two, [cp({ off: 5000, hours: [900, 1080] })], 'X'), 35550 - 5250, 5000);
  T('hours: at the end', bill(two, [cp({ off: 5000, hours: [840, 900] })], 'X'), 35550, 0, 'Valid only from 14:00 to 15:00');
  T('hours: later', bill(two, [cp({ off: 5000, hours: [1260, 1440] })], 'X'), 35550, 0, 'Valid only from 21:00 to midnight');
  T('weekday: Wednesday is in', bill(two, [cp({ off: 5000, days: [3] })], 'X'), 35550 - 5250, 5000);
  T('weekday: only Friday', bill(two, [cp({ off: 5000, days: [5] })], 'X'), 35550, 0, 'Valid only on Friday');
  T('first order, new', bill(two, [cp({ off: 5000, first: true })], 'X'), 35550 - 5250, 5000);
  T('first order, used', bill(two, [cp({ off: 5000, first: true })], 'X', { firstUsed: true }), 35550, 0, 'first order');
  T('bank card', bill(two, [cp({ off: 5000, bank: true })], 'X'), 35550, 0, 'Copper Leaf Bank card');
  T('members', bill(two, [cp({ off: 5000, member: true })], 'X'), 35550, 0, 'not a member');
  T('not running', bill(two, [cp({ off: 5000, running: false })], 'X'), 35550, 0, 'not running');
  T('free delivery plus busy and rain', bill(two, [free], 'X', { charges: { busy: 1200, rain: 3000 } }), 35550 - 2500 + 4200, 2500);
  T('unknown code', bill(two, [], 'NOPE'), 35550, 0, 'no coupon called NOPE');

  // limited stock: at 15:00 the window began at 14:00, and coupons go every 14 to 31 minutes
  const stock = cp({ off: 5000, stock: 12 });
  T('stock: still some', bill(two, [stock], 'X'), 35550 - 5250, 5000);
  T('stock: we took the rest', bill(two, [stock], 'X', { stockUsed: 12 }), 35550, 0, 'All gone');
  T('stock: gone by itself', bill(two, [cp({ off: 5000, stock: 1 })], 'X', { now: at('2026-12-30T17:50:00+05:30') }), 35550, 0, 'All gone');

  // automatic coupons
  const house = cp({ code: 'HOUSE', kind: 'percent', pct: 20, cap: 6000, auto: true });
  const lesser = cp({ code: 'LESS', off: 3000 });
  T('auto applies by itself', bill(two, [house]), 35550 - 6000 - 300, 6000);
  T('the best auto wins', bill(two, [cp({ code: 'A', off: 1000, auto: true }), house]), 35550 - 6000 - 300, 6000);
  T('typed beats auto even when worth less', bill(two, [house, lesser], 'LESS'), 35550 - 3000 - 150, 3000);
  T('refused code falls back to auto', bill(two, [house, cp({ code: 'BIG', off: 9000, min: 99900 })], 'BIG'), 35550 - 6300, 6000, 'Add ₹699 more');
  T('auto below its min does nothing', bill(one, [cp({ off: 5000, min: 19900, auto: true })]), 16925, 0);
  T('typed only is not taken by itself', bill(two, [lesser]), 35550, 0);
  check(bill(two, [house]).auto === true && bill(two, [house]).coupon === 'HOUSE', 'auto is marked');
  check(bill(two, [house, lesser], 'LESS').auto === false, 'typed is not marked auto');

  check(P.rupees(124900) === '₹1,249' && P.rupees(12345678) === '₹1,23,456.78' && P.rupees(-505) === '−₹5.05', 'money is written the Indian way');
  check(n >= 60, 'at least 60 bill cases, there are ' + n);

  // every kind of coupon is really in the books of every shop, with its conditions
  for (const shop of ['dabba', 'thali', 'rocket']) {
    const seen = {};
    for (let d = 0; d < 12; d++) for (const h of [12, 15, 19, 22]) {
      for (const c of plain(P.couponsAt(shop, P.clock(at('2027-01-' + String(d + 1).padStart(2, '0') + 'T' + h + ':00:00+05:30'))))) {
        if (!c.running) continue;
        seen[c.kind] = 1;
        for (const f of ['first', 'bank', 'member', 'auto', 'banner', 'hours', 'days']) if (c[f]) seen[f] = 1;
        if (c.stock) seen.stock = 1;
        if (c.where < 1) seen.where = 1;
      }
    }
    for (const f of ['percent', 'flat', 'freedel', 'bogo', 'first', 'bank', 'member', 'auto', 'banner', 'stock', 'where']) check(seen[f], shop + ' has a coupon of kind ' + f);
  }
}
