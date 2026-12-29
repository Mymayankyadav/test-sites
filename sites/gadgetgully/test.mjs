import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// One document, real hash routes and real forms. Every state is pictured at
// both required widths; only the documented outside rules change the world.
export default async ({ open, code, check, rules, base, post }) => {
  const home = dirname(fileURLToPath(import.meta.url));
  const pictures = join(home, 'screenshots');
  mkdirSync(pictures, { recursive: true });
  const manifest = [];
  let world = {
    prices: {}, stock: {}, gone: [], sale: null, hidden: false,
    orderStages: {}, couponEnd: '2099-01-12T23:59:59+05:30',
    dispatchMinutes: 60, deliveryMinutes: 180,
    minutes: 43200, idle: 0, slow: 0, down: false, ahead: 0
  };
  const change = async (patch = {}) => { world = { ...world, ...patch }; await rules(world); };
  await change();
  const page = await open('');
  page.setDefaultTimeout(12000);
  const settled = async () => {
    await page.waitForFunction(() => document.body.dataset.ready === 'true' && document.querySelector('#loading')?.hidden && document.body.dataset.renderedRoute === (location.hash || '#list'));
  };
  const visit = async (route = 'list') => {
    const url = base + '#' + (route || 'list');
    if (page.url() === url) await page.reload();
    else await page.goto(url);
    await settled();
  };
  const words = async (selector, text) => {
    await page.waitForFunction(({ selector, text }) => (document.querySelector(selector)?.textContent || '').toLowerCase().includes(text.toLowerCase()), { selector, text });
    check(true, `${selector} explains ${text}`);
  };
  const price = async (amount) => {
    await page.waitForFunction(amount => (document.querySelector('#price')?.textContent || '').replace(/\s+/g, '').includes(amount), amount);
    check(true, `split current price shows ₹${amount}`);
  };
  const call = async (path, action) => {
    const answer = page.waitForResponse(r => r.url().includes('/town/gadgetgully' + path))
      .then(r => path === '/checkout' && r.status() === 200 ? { checkoutSucceeded: true } : r.json());
    await action();
    const data = await answer;
    await settled();
    // Verify the committed order after the SPA reaches the orders route.
    if (data.checkoutSucceeded) {
      await page.waitForURL(/#orders(?:\?|$)/);
      await settled();
      const saved = await page.evaluate(() => town.get('/orders'));
      return { order: saved.orders[0] };
    }
    return data;
  };
  const shot = async (state, ready = true) => {
    if (ready) await settled();
    for (const width of [390, 820]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.evaluate(() => document.fonts.ready);
      const filename = `${state}-${width}.jpg`;
      await page.screenshot({ path: join(pictures, filename), fullPage: true, type: 'jpeg', quality: 48, scale: 'css', animations: 'disabled' });
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      check(fits, `${state} fits ${width}px without horizontal overflow`);
      manifest.push({ state, width, file: filename });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    writeFileSync(join(pictures, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  };
  const signin = async (name) => {
    if (!(await page.locator('#signin').isVisible())) await page.click('#auth');
    await page.fill('#made-name', name);
    await call('/signin', () => page.click('#name-form button:not([type=button])'));
    await page.fill('#digits', await code(name));
    await call('/code', () => page.click('#code-form button:not([type=button])'));
    await page.locator('#signin').waitFor({ state: 'hidden' });
    await settled();
  };
  const coupon = async (name) => {
    await page.fill('#coupon input[name=code]', name);
    return call('/cart/coupon', () => page.click('#coupon button:not([type=button])'));
  };
  const fillAddress = async () => {
    await page.fill('#checkout [name=name]', 'Gully Tester');
    await page.fill('#checkout [name=address]', '12 Paper Lane');
    await page.fill('#checkout [name=place]', 'Nila Nagar');
    await page.fill('#checkout [name=pin]', '560001');
  };
  try {
    await settled();
    check(await page.locator('#products a[data-product]').count() === 12, 'all twelve made-up phones have real links');
    await shot('01-list');
    await page.evaluate(() => { window.__gullyDocumentMarker = 'the same document'; });
    const delayedContent = page.waitForFunction(() => document.body.dataset.ready === 'false' && !document.querySelector('#loading').hidden);
    await page.click('#products a[data-product="nila-5"]');
    await delayedContent;
    check(true, 'phone contents arrive late with an explicit loading state');
    await settled();
    check(await page.evaluate(() => window.__gullyDocumentMarker) === 'the same document', 'a real product link preserves the SPA document');
    check(page.url().endsWith('#phone/nila-5'), 'phone link has its own shareable hash address');
    await page.locator('a[href="#list"]').first().click();
    await settled();
    check(await page.evaluate(() => window.__gullyDocumentMarker) === 'the same document', 'list navigation also preserves the SPA document');
    await page.fill('#search [name=q]', 'no-such-phone');
    await call('/products', () => page.click('#search button:not([type=button])'));
    check(await page.locator('#products a[data-product]').count() === 0, 'search can find nothing');
    await shot('02-nothing-found');
    await page.fill('#search [name=q]', 'Nila');
    await call('/products', () => page.click('#search button:not([type=button])'));
    check(await page.locator('#products a[data-product]').count() === 2, 'search finds both Nila phones');
    await page.fill('#search [name=q]', '');
    await page.selectOption('#search [name=brand]', { label: 'Tara' });
    await page.selectOption('#search [name=sort]', 'price-desc');
    const filtered = await call('/products', () => page.click('#search button:not([type=button])'));
    check(filtered.products.length === 2 && filtered.products[0].price >= filtered.products[1].price, 'brand filter and descending price sort agree');
    await shot('03-filter-sort');

    await visit('phone/nila-5');
    await price('39,999');
    const pieces = await page.locator('#price > span').allTextContents();
    check(pieces.join('').replace(/\s+/g, '') === '₹39,999' && pieces.length >= 3, 'current price is split into currency and independent number spans');
    check(await page.locator('#price .whole').innerText() === '39' && await page.locator('#price .fraction').innerText() === '999', 'price groups have their actual rupee values');
    check(await page.locator('.old-price').count() > 0 && await page.locator('.emi').count() > 0, 'old price and monthly price surround the current price');
    await shot('04-normal-price');
    await page.selectOption('#color', 'Sea');
    await page.selectOption('#memory', '256');
    await price('43,999');
    check(page.url().includes('memory=256') && page.url().includes('color=Sea'), 'chosen colour and memory stay in the shareable address');
    await shot('05-colour-memory');
    await visit('phone/nila-5');
    const clock = await page.evaluate(() => town.get('/product?id=nila-5'));
    await change({ sale: { phone: 'nila-5', until: new Date(clock.now + 3600000).toISOString(), paise: 3799900 } });
    await visit('phone/nila-5');
    await price('37,999');
    check((await page.locator('#sale').innerText()).length > 3, 'sale explains its remaining time');
    const countdown = await page.locator('#sale').innerText();
    await page.waitForTimeout(1200);
    check(await page.locator('#sale').innerText() !== countdown, 'sale countdown moves');
    await shot('06-sale-countdown');
    await change({ sale: null, prices: { 'nila-5': 3699900 } });
    await visit('phone/nila-5');
    await words('#change', 'lower');
    await shot('07-price-lower');
    await change({ prices: { 'nila-5': 4299900 } });
    await visit('phone/nila-5');
    await words('#change', 'higher');
    await shot('08-price-higher');

    await change({ prices: {}, hidden: true });
    await visit('phone/nila-5');
    check(!(await page.locator('#price').textContent()).replace(/\s+/g, '').includes('39,999'), 'member price is not exposed to signed-out visitors');
    await shot('09-member-price-locked');
    await page.click('#auth');
    await shot('10-sign-in');
    await page.fill('#made-name', 'gully tester');
    await call('/signin', () => page.click('#name-form button:not([type=button])'));
    await shot('11-code-sent');
    await page.fill('#digits', await code('gully tester'));
    await call('/code', () => page.click('#code-form button:not([type=button])'));
    await page.locator('#signin').waitFor({ state: 'hidden' });
    await price('39,999');
    await shot('12-member-price-visible');
    await change({ hidden: false });
    await call('/wishlist', () => page.click('#wish'));
    await visit('wishlist');
    check(await page.locator('#products a[data-product="nila-5"]').count() === 1, 'wish list keeps the chosen phone');
    await shot('13-wish-list');

    await change({ stock: { 'nila-5': 2 } });
    await visit('phone/nila-5');
    await words('#stock', '2');
    await shot('14-two-left');
    await change({ stock: { 'nila-5': 0 } });
    await visit('phone/nila-5');
    await words('#stock', 'sold out');
    check(await page.locator('#add').isDisabled(), 'sold-out phone cannot be put in the cart');
    await shot('15-sold-out');
    const notify = await call('/notify', () => page.click('#notify'));
    check(!notify.error, 'tell me request is kept');
    await shot('16-tell-me');
    await change({ stock: {}, gone: ['nila-5'] });
    await visit('phone/nila-5');
    await words('#stock', 'no longer');
    await shot('17-no-longer-sold');

    await change({ gone: [] });
    await visit('cart');
    await words('#cart-items', 'Nothing in the bag');
    await shot('18-cart-empty');
    await visit('phone/nila-5');
    await call('/cart/add', () => page.click('#add'));
    await visit('cart');
    await words('#cart-items', 'Nila 5');
    await shot('19-cart-filled');
    let result = await coupon('SUPER1000');
    check(result.couponState === 'not-fit' && result.discount === 0, 'minimum spend coupon does not fit this cart');
    await shot('20-coupon-not-fit');
    result = await coupon('OLD100');
    check(result.couponState === 'expired' && result.discount === 0, 'expired coupon gives no discount');
    await shot('21-coupon-expired');
    result = await coupon('GULLY500');
    check(result.couponState === 'applied' && result.discount === 50000, 'valid coupon removes exactly five hundred rupees');
    check(result.total === result.subtotal - result.discount + result.delivery, 'cart total uses exact paise arithmetic');
    await shot('22-coupon-fits');
    await change({ prices: { 'nila-5': 4399900 } });
    await visit('cart');
    await page.locator('#accept-prices').waitFor({ state: 'visible' });
    await shot('23-cart-price-changed');
    result = await call('/cart/accept', () => page.click('#accept-prices'));
    check(!result.changed, 'new cart prices require and remember explicit acceptance');
    await shot('24-cart-price-accepted');
    await visit('checkout');
    await shot('25-checkout');
    await fillAddress();
    await shot('26-checkout-draft');
    await change({ ahead: 43201 });
    result = await call('/checkout', () => page.click('#checkout button:not([type=button])'));
    check(result.needSignIn && result.me === null, 'expired sign-in stops checkout');
    check(await page.inputValue('#checkout [name=address]') === '12 Paper Lane', 'expired sign-in does not lose the typed address');
    await shot('27-signed-out-draft-kept');
    await change({ ahead: 0 });
    await signin('gully tester');
    check(await page.inputValue('#checkout [name=address]') === '12 Paper Lane', 'returning to checkout restores the same draft');
    result = await call('/checkout', () => page.click('#checkout button:not([type=button])'));
    check(result.order && result.order.total > 0, 'made-up order is placed without any payment');
    check(await page.evaluate(() => sessionStorage.getItem('gadgetgully.checkout') === null), 'successful checkout clears the completed delivery draft');
    const order = result.order;
    await visit('orders');
    await page.locator('[data-status="ordered"]').waitFor();
    await shot('28-ordered');
    await change({ orderStages: { [order.id]: 'on its way' } });
    await visit('orders');
    await page.locator('[data-status="on its way"]').waitFor();
    await shot('29-on-its-way');
    await change({ orderStages: { [order.id]: 'delivered' } });
    await visit('orders');
    await page.locator('[data-status="delivered"]').waitFor();
    await shot('30-delivered');
    await visit('phone/tara-lite');
    await call('/cart/add', () => page.click('#add'));
    await visit('checkout');
    await fillAddress();
    await page.route('**/town/gadgetgully/checkout', route => route.abort('internetdisconnected'));
    await page.click('#checkout button:not([type=button])');
    await words('#error', 'connection');
    check(await page.inputValue('#checkout [name=address]') === '12 Paper Lane', 'connection failure preserves the checkout draft');
    await shot('30b-checkout-no-connection');
    await page.unroute('**/town/gadgetgully/checkout');
    result = await call('/checkout', () => page.click('#retry'));
    check(result.order && result.order.id !== order.id, 'second checkout has a unique reference');
    await visit('orders');
    await call('/orders/cancel', () => page.locator('[data-cancel]').first().click());
    await page.locator('[data-status="cancelled"]').waitFor();
    await shot('31-cancelled');
    const letters = await post('gully tester');
    check(letters.some(m => /order|GG-/i.test(m.words)), 'order updates arrive in the made-up postbox');

    await change({ slow: 6500 });
    await page.goto(base);
    await page.locator('#loading').waitFor({ state: 'visible' });
    await shot('32-loading', false);
    await settled();
    await change({ slow: 0 });
    await page.route('**/town/gadgetgully/**', route => route.abort('internetdisconnected'));
    await visit('');
    await words('#error', 'connection');
    await shot('33-no-connection');
    await page.unroute('**/town/gadgetgully/**');
    await call('/products', () => page.click('#retry'));
    check(await page.locator('#products a[data-product]').count() === 12, 'Try again restores the list after a connection failure');
    await shot('34-reconnected');
    await change({ down: 'We are rearranging the shop. Please try again.' });
    await visit('');
    await words('#error', 'rearranging');
    await shot('35-temporarily-unavailable');
    await change({ down: false });
    await call('/products', () => page.click('#retry'));
    check(await page.locator('#products a[data-product]').count() === 12, 'Try again also recovers after planned downtime');
    check(manifest.length === 72, 'all 36 states have both required pictures');
  } finally {
    writeFileSync(join(pictures, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    await change({ slow: 0, down: false, ahead: 0 });
  }
};
