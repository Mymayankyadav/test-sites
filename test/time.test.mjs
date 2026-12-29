// The same moment gives the same answer, and offers really change over a day.
import { freshShops, check, same, plain, at } from './lib.mjs';

export default function () {
  const a = freshShops(), b = freshShops();
  const ask = (s, path, now) => s.handle({ method: 'GET', host: 'truth.localhost', path, headers: {}, body: '', now: now || at('2026-12-30T12:00:00+05:30') });
  const q = '/api/best?area=lantern&want=2x paneer butter masala,4x butter naan&rating=4.2&minutes=40&at=';
  for (const t of ['2026-12-30T13:00', '2026-12-30T19:30', '2027-01-02T22:10']) same(ask(a, q + t).body, ask(b, q + t).body, 'same answer at ' + t);
  same(ask(a, q + '2026-12-30T19:01:00').body.replace(/19:01/, ''), ask(a, q + '2026-12-30T19:09:59').body.replace(/19:09/, ''), 'one ten-minute slot, one answer');

  // at= works with and without a zone, and a "+" that arrives as a space
  same(JSON.parse(ask(a, '/api/best?at=2026-12-30T19:00:00+05:30').body).at, '2026-12-30T19:00:00+05:30', 'zone with plus sign');
  same(JSON.parse(ask(a, '/api/best?at=2026-12-30T13:30:00Z').body).at, '2026-12-30T19:00:00+05:30', 'UTC time');

  const P = a.parts;
  const offers = new Set(), deals = new Set(), fees = new Set();
  for (let h = 11; h < 23; h++) {
    const c = P.clock(at('2026-12-30T' + h + ':00:00+05:30'));
    offers.add(JSON.stringify(plain(P.couponsAt('thali', c))));
    const l = P.LISTINGS.thali[0];
    deals.add(P.LISTINGS.thali.filter((x) => P.menuOf(x).dishes.some((d) => P.priceNow(x, d, d.variants[0], c).deal)).map((x) => x.id).join());
    fees.add(JSON.stringify(plain(P.chargesFor(l, 'neem', c))));
  }
  check(offers.size === 3 || offers.size === 4, 'coupon sets change at the set hours, saw ' + offers.size);
  check(deals.size >= 10, 'lightning deals move');
  check(fees.size >= 2, 'fees come and go');

  const count = (iso) => {
    const c = P.clock(at(iso));
    let open = 0, sold = 0;
    for (const l of P.LISTINGS.dabba) { if (P.isOpen(l, c)) open++; for (const d of P.menuOf(l).dishes) if (P.isSoldOut(l, d, c)) sold++; }
    return { open, sold };
  };
  check(count('2026-12-30T08:00:00+05:30').open < count('2026-12-30T13:00:00+05:30').open, 'restaurants open over the day');
  check(count('2026-12-30T21:40:00+05:30').sold > count('2026-12-30T13:00:00+05:30').sold + 20, 'dishes sell out in the evening');
  check(plain(a.about()).hosts.includes('truth.localhost'), 'about lists the hosts');

  // the best order changes at least three times between 17:00 and 23:00 on most days, in every area
  let good = 0, all = 0;
  for (const area of P.AREAS.map((x) => x.id)) {
    for (const day of ['29', '30', '31']) {
      const t = JSON.parse(ask(a, '/api/timeline?area=' + area + '&rating=4.2&minutes=40&hours=6&at=2026-12-' + day + 'T17:00').body);
      all++; if (t.changes >= 3) good++;
    }
  }
  check(good >= all * 0.8, 'timeline changes three times or more: ' + good + ' of ' + all);

  // there is enough to choose from
  check(P.KITCHENS.length === 45, '45 restaurants');
  const shared = P.KITCHENS.filter((k) => k.shops.length > 1).length;
  check(shared >= 14 && shared <= 17, 'a third are on two or three shops: ' + shared);

  // wrong input gets a sensible answer
  for (const bad of ['/api/best?area=moon', '/api/best?want=unicorn', '/api/best?at=yesterday', '/api/best?want=900x butter naan,20x dal tadka,20x kheer', '/api/best?want=', '/%E0%A4%A', '/api/best?want=%']) {
    const r = ask(a, bad);
    check(r.status < 500 && r.body.length > 0, 'sensible answer for ' + bad + ' (' + r.status + ')');
  }
  for (const raw of [undefined, {}, { host: 'x' }, { host: 'truth.localhost', path: null, headers: null, now: 'soon' }]) {
    check(a.handle(raw).status < 500, 'handle does not fail on ' + JSON.stringify(raw));
  }
}
