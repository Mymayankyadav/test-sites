// The truth against the shops' own calls: its best order can be rebuilt there to the paisa, and no random order is cheaper.
import { freshShops, check, same, plain, at, visitor } from './lib.mjs';

const HOSTS = { thali: 'thalitide.localhost', dabba: 'dabbadash.localhost', rocket: 'rasoirocket.localhost' };

/** One customer of one shop: fill a cart through the shop's calls and read the total the shop shows. */
export function orderThrough(s, shop, area, now, listing, lines, code) {
  const me = visitor(s, HOSTS[shop]);
  if (shop === 'thali') {
    me.post('/area', 'area=' + area, now);
    for (const l of lines) me.post('/cart/add', new URLSearchParams({ listing, dish: l.dish, size: l.size, extras: l.extras.join(','), qty: l.qty }).toString(), now);
    if (code) me.post('/coupon', 'code=' + code, now);
    const html = me.get('/cart', now).body;
    const m = html.match(/<tr class="total"><th>Total<\/th><td>₹([\d,.]+)</);
    return m ? Math.round(parseFloat(m[1].replace(/,/g, '')) * 100) : null;
  }
  const call = shop === 'dabba'
    ? (name, vars) => me.postJson({ SetArea: '/api/area', CartAdd: '/api/cart', ApplyCoupon: '/api/coupon', Cart: '/api/cart' }[name], vars, now)
    : (name, vars) => me.postJson('/graph', { query: name, vars }, now).data || {};
  call('SetArea', { area });
  for (const l of lines) call('CartAdd', { listing, ...l });
  if (code) call('ApplyCoupon', { code });
  const cart = shop === 'dabba' ? me.json('/api/cart', now).cart : call('Cart', {}).cart;
  return cart ? cart.total : null;
}

export default function () {
  const s = freshShops(), P = s.parts;
  const rand = (() => { let a = 12345; return () => { a = (Math.imul(a, 1103515245) + 12345) >>> 0; return (a >>> 8) / 16777216; }; })();
  const any = (list) => list[Math.floor(rand() * list.length)];
  const cases = [
    { area: 'neem', iso: '2026-12-30T13:00', want: { pbm: 2, naan: 4 }, rating: 4.2, minutes: 40 },
    { area: 'lantern', iso: '2026-12-30T19:30', want: { pbm: 2, naan: 4 }, rating: 4.2, minutes: 40 },
    { area: 'banyan', iso: '2027-01-01T21:50', want: { pbm: 2, naan: 4 }, rating: 4.2, minutes: 40 },
    { area: 'kiln', iso: '2026-12-31T15:20', want: { dal: 1, jeera: 1, naan: 2 }, rating: 4, minutes: 60, veg: 1 },
    { area: 'neem', iso: '2027-01-02T11:40', want: { pbm: 1, naan: 3 }, rating: 0, minutes: 90 }
  ];
  let driven = 0, beaten = 0;
  for (const q of cases) {
    const now = at(q.iso + ':00+05:30'), c = P.clock(now);
    const wantText = Object.entries(q.want).map(([k, n]) => n + 'x ' + P.CANON[k].names[0]).join(',');
    const answer = JSON.parse(s.handle({ method: 'GET', host: 'truth.localhost', path: '/api/best?area=' + q.area + '&want=' + encodeURIComponent(wantText) +
      '&rating=' + q.rating + '&minutes=' + q.minutes + (q.veg ? '&veg=1' : '') + '&at=' + q.iso, headers: {}, body: '', now }).body);
    if (!check(!!answer.best, 'there is a best order for ' + q.area + ' ' + q.iso)) continue;
    check(answer.next.length === 2 && answer.next.every((n) => n.whyWorse.length > 0 && n.total >= answer.best.total), 'two worse orders with reasons');

    // the best and the next two, rebuilt in the shop itself
    for (const o of [answer.best, ...answer.next]) {
      const lines = o.dishes.map((d) => ({ dish: d.dishId, size: d.size, extras: d.options, qty: d.qty }));
      const code = o.coupon && o.coupon.how !== 'applies by itself' ? o.coupon.code : '';
      same(orderThrough(s, o.shop, q.area, now, o.restaurantId, lines, code), o.total, 'the shop bills the truth the same: ' + o.shop + ' ' + o.restaurant + ' ' + q.iso);
    }

    // random orders that satisfy the wish
    const fits = [];
    for (const shop of Object.keys(HOSTS)) {
      for (const l of P.LISTINGS[shop]) {
        if (l.rating < q.rating || !P.isOpen(l, c) || !P.deliversTo(l, q.area) || P.minutesFor(l, q.area, c) > q.minutes) continue;
        const dishes = P.menuOf(l).dishes.filter((d) => (!q.veg || d.veg) && !P.isSoldOut(l, d, c));
        if (Object.keys(q.want).every((k) => dishes.some((d) => d.variants.some((v) => v.provides[k])))) fits.push({ shop, l, dishes });
      }
    }
    for (let n = 0; n < 70 && fits.length; n++) {
      const f = any(fits), lines = [];
      const line = (d, v) => lines.push({ dish: d.id, size: v.id, qty: 1,
        extras: plain(d.groups).flatMap((g) => g.required ? [g.id + ':' + any(g.choices).id] : rand() < 0.15 ? [g.id + ':' + any(g.choices).id] : []) });
      for (const [key, need] of Object.entries(q.want)) {
        let have = 0;
        while (have < need) {
          const d = any(f.dishes.filter((x) => x.variants.some((v) => v.provides[key])));
          const v = any(d.variants.filter((x) => x.provides[key]));
          line(d, v); have += v.provides[key];
        }
      }
      while (rand() < 0.4) { const d = any(f.dishes); line(d, any(d.variants)); }
      const codes = plain(P.couponsAt(f.shop, c)).map((x) => x.code);
      const total = orderThrough(s, f.shop, q.area, now, f.l.id, lines, rand() < 0.85 ? any(codes) : '');
      if (total === null) { check(false, 'random order got no bill at ' + f.l.name); continue; }
      driven++;
      if (total < answer.best.total) { beaten++; console.log('  cheaper than truth: ' + f.shop + ' ' + f.l.name + ' ' + total + ' < ' + answer.best.total + ' ' + JSON.stringify(lines)); }
    }
  }
  // every single listing against random carts of its own, many of them close to a coupon's minimum
  let carts = 0, cheaper = 0;
  for (const q of [{ area: 'neem', iso: '13:00', want: [['pbm', 2], ['naan', 4]] }, { area: 'kiln', iso: '19:40', want: [['pbm', 1], ['naan', 2]] }, { area: 'banyan', iso: '22:10', want: [['pbm', 2], ['naan', 2]] }]) {
    const c = P.clock(at('2026-12-30T' + q.iso + ':00+05:30'));
    const ranked = P.rankOrders({ area: q.area, want: q.want.map(([key, qty]) => ({ key, qty })), rating: 0, minutes: 0, veg: false }, c);
    for (const r of ranked) {
      const l = r.listing, deal = P.dealFor(l, q.area, c), all = P.orderable(l, c, false);
      for (let n = 0; n < 250; n++) {
        const items = [];
        const put = (o) => items.push({ key: o.key, qty: 1, unit: o.unit, bogo: o.bogo,
          extra: o.extra + o.dish.groups.filter((g) => !g.required).reduce((sum, g) => sum + g.choices.filter(() => rand() < 0.2).slice(0, g.max).reduce((a, x) => a + x.price, 0), 0) });
        for (const [key, need] of q.want) {
          let have = 0;
          while (have < need) { const o = any(all.filter((x) => x.variant.provides[key])); put(o); have += o.variant.provides[key]; }
        }
        while (rand() < 0.35) put(any(all));
        const code = rand() < 0.9 ? any(deal.coupons).code : '';
        carts++;
        if (P.makeBill(items, deal, code).total < r.bill.total) cheaper++;
      }
    }
  }
  check(carts > 5000, 'many carts listing by listing: ' + carts);
  same(cheaper, 0, 'no cart is cheaper than the best at its listing');
  check(driven >= 300, 'at least 300 random orders were driven, ' + driven);
  same(beaten, 0, 'no random order beats the truth');
}
