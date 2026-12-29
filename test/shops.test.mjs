// Each shop through its own calls: every page answers, the cart and coupons work, changes are told, save and load.
import { freshShops, check, same, plain, at, visitor } from './lib.mjs';

const T = at('2026-12-30T13:00:00+05:30');

/** A listing open now, delivering to the area, with a gravy to add. */
export function pick(P, shop, now, area = 'neem') {
  const c = P.clock(now);
  for (const l of P.LISTINGS[shop]) {
    if (!P.isOpen(l, c) || !P.deliversTo(l, area)) continue;
    const d = P.menuOf(l).dishes.find((x) => x.canon === 'pbm' && !P.isSoldOut(l, x, c));
    if (d) return { l, d, spice: 'spice:mild', size: d.variants[0].id };
  }
  throw new Error('no listing to pick at ' + shop);
}

function thali() {
  const s = freshShops(), P = s.parts, me = visitor(s, 'thalitide.localhost');
  const H = 'thalitide.localhost';
  same(me.get('/', T).headers.location, '/area', 'thali starts with the area');
  check(/^tt_sid=s\d+/.test(me.jar.tt_sid ? 'tt_sid=' + me.jar.tt_sid : ''), 'thali sets its cookie');
  same(me.post('/area', 'area=neem&back=//elsewhere.test', T).headers.location, '/restaurants', 'area is taken, no redirect to other hosts');
  for (const p of ['/restaurants', '/restaurants?page=2', '/restaurants?veg=1&rating=1&sort=time', '/restaurants?fast=1&offers=1&price=500', '/restaurants?q=paneer',
    '/area', '/offers', '/orders', '/cart', '/thali.css']) {
    const r = me.get(p, T);
    check(r.status === 200 && r.body.length > 300, 'thali answers ' + p);
    if (!p.endsWith('css')) check(r.body.includes('A made-up shop for tests. Nothing is ordered or paid here.'), 'foot line on ' + p);
    check(r.wait >= 60 && r.wait <= 900, 'wait in range on ' + p);
  }
  check(me.get('/restaurants?q=zzzz', T).body.includes('Nothing matches'), 'empty search says so');
  check(me.get('/restaurants?page=999', T).status === 200, 'a page too far is the last one');
  let all = 0;
  for (const l of P.LISTINGS.thali) { const r = me.get('/r/' + l.id, T); all += r.status === 200 && r.body.includes('class="menu"') ? 1 : 0; }
  same(all, P.LISTINGS.thali.length, 'every restaurant page answers');
  for (const p of ['/r/999', '/r/abc', '/nowhere', '/order/TH-1']) same(me.get(p, T).status, 404, 'not found ' + p);
  same(me.get('/checkout', T).headers.location, '/cart', 'checkout without a cart goes to the cart');

  const a = pick(P, 'thali', T);
  const add = (extra) => me.post('/cart/add', 'listing=' + a.l.id + '&dish=' + a.d.id + '&size=' + a.size + '&qty=1&back=/r/' + a.l.id + extra, T);
  add('');
  check(me.get('/r/' + a.l.id, T).body.includes('Please answer'), 'a required choice is asked for');
  add('&x_spice=' + a.spice);
  check(me.get('/cart', T).body.includes(a.d.name), 'the dish is in the cart');
  // another restaurant: ask before starting a new cart
  const other = P.LISTINGS.thali.find((l) => l.id !== a.l.id && P.isOpen(l, P.clock(T)) && P.deliversTo(l, 'neem'));
  const od = P.menuOf(other).dishes.find((d) => !d.groups.some((g) => g.required) && !P.isSoldOut(other, d, P.clock(T)));
  same(me.post('/cart/add', 'listing=' + other.id + '&dish=' + od.id + '&size=v1&back=/cart', T).headers.location, '/cart/new', 'other restaurant asks first');
  check(me.get('/cart/new', T).body.includes('Your cart holds dishes from'), 'the question names the old cart');
  me.post('/cart/new', 'yes=0', T);
  check(me.get('/cart', T).body.includes(a.d.name), 'no keeps the cart');

  me.post('/coupon', 'code=LEAFCARD', T);
  check(me.get('/cart', T).body.includes('Copper Leaf Bank card'), 'bank coupon is refused in words');
  me.post('/coupon', 'code=nonsense', T);
  check(me.get('/cart', T).body.includes('There is no coupon called NONSENSE'), 'unknown coupon');
  me.post('/cart/qty', 'line=0&qty=4', T);
  me.post('/coupon', 'code=newsail', T);
  let cart = me.get('/cart', T).body;
  check(cart.includes('NEWSAIL</b> applied'), 'first-order coupon is taken');
  me.post('/cart/note', 'note=less+oil+%3Cb%3E', T);
  check(me.get('/cart', T).body.includes('less oil &lt;b&gt;'), 'the note is kept and shown harmlessly');

  // the same bill in cart, checkout and order
  const total = (html) => html.match(/<tr class="total"><th>Total<\/th><td>([^<]+)</)[1];
  const inCart = total(me.get('/cart', T).body);
  const co = me.get('/checkout', T).body;
  same(total(co), inCart, 'checkout shows the cart bill');
  check(!co.includes('things changed'), 'nothing changed yet');

  // later: a new coupon window and rain change something, and checkout says so
  let later = null;
  for (let t = T + 600000; t < T + 9 * 3600000; t += 600000) {
    const body = me.get('/checkout', t).body;
    if (body.includes('things changed') && !body.includes('is closed now') && !body.includes('sold out now')) { later = t; break; }
  }
  check(later !== null, 'checkout tells of a change later on');
  same(me.get('/checkout', T).body.includes('things changed'), false, 'and not at the first time again');

  // save and load
  const text = s.save();
  const s2 = freshShops();
  check(s2.load(text) === true, 'load takes the saved text');
  same(s2.save(), text, 'save after load is the same');
  const me2 = visitor(s2, H); me2.jar.tt_sid = me.jar.tt_sid;
  same(total(me2.get('/cart', T).body), inCart, 'the cart is still there after load');
  check(s2.load('{bad') === false && s2.load('null') === false, 'load refuses nonsense');

  const sent = me.get('/checkout', T).body.match(/name="total" value="(\d+)"/)[1];
  same(me.post('/order', 'address=a1&slot=now&tip=2000&total=1', T).headers.location, '/checkout', 'a stale total is not ordered');
  const res = me.post('/order', 'address=a2&slot=now&tip=2000&total=' + sent, T);
  check(/^\/order\/TH-\d+$/.test(res.headers.location), 'order placed');
  const page = me.get(res.headers.location, T).body;
  check(page.includes('Nothing was ordered and nothing was paid'), 'the order page says it is a test');
  same(total(page), inCart, 'the order shows the same bill');
  check(page.includes('class="now">Placed'), 'first placed');
  check(me.get(res.headers.location, T + 600000).body.includes('class="now">Cooking'), 'then cooking');
  check(me.get(res.headers.location, T + 3 * 3600000).body.includes('class="now">Delivered'), 'then delivered');
  check(me.get('/orders', T).body.includes(res.headers.location), 'my orders lists it');
  check(me.get('/cart', T).body.includes('It is empty'), 'the cart is empty after ordering');
  add('&x_spice=' + a.spice);
  me.post('/cart/qty', 'line=0&qty=4', T);
  me.post('/coupon', 'code=NEWSAIL', T);
  check(me.get('/cart', T).body.includes('first order'), 'first-order coupon is used up');
}

export default function () {
  thali();
  onePage('dabba');
  onePage('rocket');
}

function onePage(shop) {
  const s = freshShops(), P = s.parts;
  const host = shop === 'dabba' ? 'dabbadash.localhost' : 'rasoirocket.localhost';
  const me = visitor(s, host);
  const a = pick(P, shop, T);
  // one set of names for both shops' calls
  const paths = { Boot: ['GET', '/api/boot'], SetArea: ['POST', '/api/area'], Feed: ['GET', '/api/restaurants'], Cart: ['GET', '/api/cart'], CartAdd: ['POST', '/api/cart'],
    CartQty: ['POST', '/api/cart/line'], CartNote: ['POST', '/api/cart/note'], Coupons: ['GET', '/api/coupons'], ApplyCoupon: ['POST', '/api/coupon'],
    RemoveCoupon: ['DELETE', '/api/coupon'], Checkout: ['GET', '/api/checkout'], PlaceOrder: ['POST', '/api/orders'], Orders: ['GET', '/api/orders'] };
  const call = (name, vars = {}, now = T) => {
    if (shop === 'rocket') {
      const r = me.postJson('/graph', { query: name, vars }, now);
      return r.errors ? { error: r.errors[0].message, conflict: r.errors[0].code === 'CART_CONFLICT', changed: r.errors[0].code === 'BILL_CHANGED' } : r.data;
    }
    if (name === 'Restaurant') return me.json('/api/restaurants/' + vars.id, now);
    if (name === 'Order') return me.json('/api/orders/' + vars.number, now);
    if (name === 'Deals') return me.json('/api/offers', now);
    const [m, p] = paths[name];
    return JSON.parse(me.call(m, m === 'GET' ? p + '?' + new URLSearchParams(vars) : p, m === 'GET' ? '' : vars, now).body);
  };
  const boot = call('Boot');
  same(boot.areas.length, 6, shop + ' boot has the areas');
  check(Object.keys(me.jar).length === 1, shop + ' sets its cookie');
  if (shop === 'rocket') {
    const r = call('Restaurant', { id: a.l.id });
    check(r.hasArea === false && r.sections.every((x) => x.dishes.every((d) => d.sizes.every((z) => z.price === null))), 'rocket has no prices without an area');
    const f = call('Feed', {});
    check(f.nodes.length === 6 && f.next === 6 && f.nodes.every((n) => n.priceForTwo === null), 'rocket list without area has no prices');
    check(call('Feed', { veg: 1 }).nodes.every((n) => n.veg) && call('Feed', { veg: 1 }).total < f.total, 'veg filter works without an area');
  }
  check(!!call('CartAdd', { listing: a.l.id, dish: a.d.id, size: a.size, extras: [a.spice], qty: 1 }).error, shop + ' no cart before an area');
  call('SetArea', { area: 'neem' });
  check(!!call('SetArea', { area: 'mars' }).error, shop + ' refuses an unknown area');
  if (shop === 'rocket') {
    let from = 0, seen = 0, pages = 0;
    while (from !== null && pages++ < 30) { const f = call('Feed', { after: from }); seen += f.nodes.length; from = f.next; if (from === null) same(seen, f.total, 'the endless list ends with all of them'); }
  } else check(call('Feed', { sort: 'time' }).restaurants.length > 8, 'dabba lists restaurants');
  let all = 0;
  for (const l of P.LISTINGS[shop]) all += call('Restaurant', { id: l.id }).sections.length ? 1 : 0;
  same(all, P.LISTINGS[shop].length, shop + ': every restaurant answers');
  check(!!call('Restaurant', { id: 999 }).error, shop + ' unknown restaurant');
  check(Array.isArray(call('Deals').deals), shop + ' deals answer');
  check(call('CartAdd', { listing: a.l.id, dish: a.d.id, size: a.size, qty: 1 }).error.includes('How hot'), shop + ' asks for the required choice');
  const added = call('CartAdd', { listing: a.l.id, dish: a.d.id, size: a.size, extras: [a.spice], qty: 2 });
  same(added.cart.count, 2, shop + ' cart count');
  const other = P.LISTINGS[shop].find((l) => l.id !== a.l.id && P.isOpen(l, P.clock(T)) && P.deliversTo(l, 'neem'));
  const od = P.menuOf(other).dishes.find((d) => !d.groups.some((g) => g.required) && !P.isSoldOut(other, d, P.clock(T)));
  check(call('CartAdd', { listing: other.id, dish: od.id, size: 'v1', qty: 1 }).conflict === true, shop + ' asks before a new cart');
  check(call('ApplyCoupon', { code: shop === 'dabba' ? 'COPPER20' : 'COPPERFLY' }).error.includes('Copper Leaf Bank'), shop + ' bank coupon refused');
  same(call('CartQty', { line: 0, qty: 4 }).cart.count, 4, shop + ' more of a dish');
  const first = shop === 'dabba' ? 'FIRSTDABBA' : 'MAIDEN';
  same(call('ApplyCoupon', { code: first }).cart.coupon, first, shop + ' first-order coupon taken');
  call('CartNote', { note: 'no onion' });
  check(call('Coupons').coupons.length >= 3, shop + ' lists coupons');
  call('RemoveCoupon', {});
  call('ApplyCoupon', { code: first });
  const cart = call('Cart').cart, co = call('Checkout');
  same(co.cart.total, cart.total, shop + ' checkout has the cart total');
  let changed = false;
  for (let t = T + 600000; t < T + 9 * 3600000 && !changed; t += 600000) changed = call('Checkout', {}, t).changes.length > 0;
  check(changed, shop + ' checkout tells of changes later');
  const s2 = freshShops();
  s2.load(s.save());
  same(s2.save(), s.save(), shop + ' save and load');
  check(call('PlaceOrder', { total: 1 }).changed === true, shop + ' stale total is not ordered');
  const placed = call('PlaceOrder', { total: cart.total, address: 'a1', slot: 'now', tip: 1000 });
  check(/^(DA|RO)-\d+$/.test(placed.number), shop + ' order number ' + placed.number);
  const order = call('Order', { number: placed.number }).order;
  same([order.bill.at(-1).amount, order.tip, order.paid], [cart.total, 1000, cart.total + 1000], shop + ' order has the same bill and the tip');
  check(order.notice.includes('Nothing was ordered'), shop + ' says it is a test');
  same(call('Order', { number: placed.number }, T + 4 * 3600000).order.status.state, 'Delivered', shop + ' tracking moves');
  same(call('Orders').orders.length, 1, shop + ' my orders');
  call('CartAdd', { listing: a.l.id, dish: a.d.id, size: a.size, extras: [a.spice], qty: 4 });
  check(call('ApplyCoupon', { code: first }).error.includes('first order'), shop + ' first-order coupon used up');
  for (const p of ['/', '/search', '/offers', '/orders', '/cart', '/checkout', '/r/1', '/' + shop + '.css', '/' + shop + '.js']) {
    if (shop === 'rocket' && !['/', '/rocket.css', '/rocket.js'].includes(p)) continue;
    const r = me.get(p, T);
    check(r.status === 200 && r.body.length > 500, shop + ' answers ' + p);
  }
  if (shop === 'dabba') {
    check(me.get('/img/d/1/d1.svg', T).body.startsWith('<svg'), 'dish picture');
    check(me.get('/img/r/1.svg', T).body.startsWith('<svg'), 'cover picture');
    same(me.get('/img/d/999/d1.svg', T).status, 404, 'no picture');
  }
  // wrong input never breaks anything
  const post = shop === 'rocket' ? '/graph' : '/api/cart';
  for (const body of ['', '{', 'null', '[1]', '{"query":"toString"}', '{"query":"CartAdd","vars":{"listing":"__proto__","dish":{}}}', '{"listing":1,"dish":"constructor","extras":7}', 'a=%']) {
    check(me.call('POST', post, body, T, 'application/json').status < 500, shop + ' takes bad input ' + body);
  }
}

