import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Real open-shadow custom elements, hash routes and option sheets. Every state
// is pictured at both widths; only documented outside rules change the world.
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
  const installShadowQuery = () => {
    window.__yantraQuery = (selector, root = document) => {
      const found = root.querySelector(selector);
      if (found) return found;
      for (const child of root.querySelectorAll('*')) {
        if (!child.shadowRoot) continue;
        const nested = window.__yantraQuery(selector, child.shadowRoot);
        if (nested) return nested;
      }
      return null;
    };
  };
  await page.addInitScript(installShadowQuery);
  await page.evaluate(installShadowQuery);
  const settled = async () => {
    await page.waitForFunction(() => document.body.dataset.ready === 'true' && window.__yantraQuery('#loading')?.hidden && document.body.dataset.renderedRoute === (location.hash || '#list'));
  };
  const visit = async (route = 'list') => {
    const url = base + '#' + (route || 'list');
    if (page.url() === url) await page.reload();
    else await page.goto(url);
    await settled();
  };
  const words = async (selector, text) => {
    await page.waitForFunction(({ selector, text }) => (window.__yantraQuery(selector)?.textContent || '').toLowerCase().includes(text.toLowerCase()), { selector, text });
    check(true, `${selector} explains ${text}`);
  };
  const price = async (amount) => {
    await page.waitForFunction(amount => (window.__yantraQuery('#price')?.textContent || '').replace(/\s+/g, '').includes(amount), amount);
    check(true, `selected shadow price shows ₹${amount}`);
  };
  const call = async (path, action) => {
    const answer = page.waitForResponse(r => r.url().includes('/town/yantrabazaar' + path))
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
      const openSheet = await page.locator('dialog[open]').count() > 0;
      await page.screenshot({ path: join(pictures, filename), fullPage: !openSheet, type: 'jpeg', quality: 48, scale: 'css', animations: 'disabled' });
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
    await page.fill('#checkout [name=name]', 'Yantra Tester');
    await page.fill('#checkout [name=address]', '12 Paper Lane');
    await page.fill('#checkout [name=place]', 'Nila Nagar');
    await page.fill('#checkout [name=pin]', '560001');
  };
  try {
    await settled();
    check(await page.locator('#products a[data-product]').count() === 12, 'all twelve made-up phones have real links');
    const roots = await page.evaluate(() => {
      const app = document.querySelector('yantra-app');
      const cards = [...(app?.shadowRoot?.querySelectorAll('yb-phone') || [])];
      return { app: !!app?.shadowRoot, cards: cards.length === 12 && cards.every(x => !!x.shadowRoot), price: cards.every(x => !!x.shadowRoot?.querySelector('yb-price')?.shadowRoot) };
    });
    check(roots.app && roots.cards && roots.price, 'app, all phone cards and all prices are real custom elements with open shadow roots');
    await shot('01-list');
    await page.evaluate(() => { window.__yantraDocumentMarker = 'the same document'; });
    const delayedContent = page.waitForFunction(() => document.body.dataset.ready === 'false' && !window.__yantraQuery('#loading').hidden);
    await page.click('#products a[data-product="nila-5"]');
    await delayedContent;
    check(true, 'phone contents arrive late with an explicit loading state');
    await settled();
    check(await page.evaluate(() => window.__yantraDocumentMarker) === 'the same document', 'a real product link preserves the SPA document');
    check(page.url().endsWith('#phone/nila-5'), 'phone link has its own shareable hash address');
    check(!(await page.locator('#price').innerText()).includes('₹'), 'unselected phone withholds its price');
    await shot('04a-choice-needed');
    await page.click('#choose-options');
    await page.locator('#variant-sheet').waitFor({ state: 'visible' });
    check(await page.inputValue('#color') === '' && await page.inputValue('#memory') === '', 'first option sheet begins with both choices blank');
    await shot('04b-options-sheet');
    await page.selectOption('#color', 'Sea');
    check(!(await page.locator('#price').innerText()).includes('₹'), 'choosing only a colour still withholds the price');
    await shot('04c-colour-only');
    await page.click('#confirm-options');
    await words('#option-hint', 'memory');
    check(await page.locator('#variant-sheet').isVisible(), 'missing memory keeps the option sheet open');
    await shot('04d-memory-required');
    await page.selectOption('#memory', '256');
    await call('/product', () => page.click('#confirm-options'));
    await page.locator('#variant-sheet').waitFor({ state: 'hidden' });
    await price('44,949');
    check(page.url().includes('memory=256') && page.url().includes('color=Sea'), 'chosen colour and memory stay in the shareable address');
    check(await page.evaluate(() => window.__yantraQuery('#price')?.getRootNode() instanceof ShadowRoot), 'the selected quote lives inside a shadow root');
    await shot('05-colour-memory');
    await page.locator('a[href="#list"]').first().click();
    await settled();
    check(await page.evaluate(() => window.__yantraDocumentMarker) === 'the same document', 'list navigation also preserves the SPA document');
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
    check(filtered.products.map(x => x.id).join(',') === 'tara-max,tara-lite' && filtered.products.every(x => x.price === null), 'brand filter and descending price sort work while quotes stay withheld');
    await shot('03-filter-sort');

    await visit('phone/nila-5?color=Ink&memory=128');
    await price('40,949');
    await shot('04-normal-price');
    await visit('phone/nila-5?color=Ink&memory=128');
    const clock = await page.evaluate(() => town.get('/product?id=nila-5'));
    await change({ sale: { phone: 'nila-5', until: new Date(clock.now + 3600000).toISOString(), paise: 3799900 } });
    await visit('phone/nila-5?color=Ink&memory=128');
    await price('37,999');
    check((await page.locator('#sale').innerText()).length > 3, 'sale explains its remaining time');
    const countdown = await page.locator('#sale').innerText();
    await page.waitForTimeout(1200);
    check(await page.locator('#sale').innerText() !== countdown, 'sale countdown moves');
    await shot('06-sale-countdown');
    await change({ sale: null, prices: { 'nila-5': 3699900 } });
    await visit('phone/nila-5?color=Ink&memory=128');
    await words('#change', 'lower');
    await shot('07-price-lower');
    await change({ prices: { 'nila-5': 4299900 } });
    await visit('phone/nila-5?color=Ink&memory=128');
    await words('#change', 'higher');
    await shot('08-price-higher');

    await change({ prices: {}, hidden: true });
    await visit('phone/nila-5?color=Ink&memory=128');
    check(!(await page.locator('#price').textContent()).replace(/\s+/g, '').includes('40,949'), 'member price is not exposed to signed-out visitors');
    await shot('09-member-price-locked');
    await page.click('#auth');
    await shot('10-sign-in');
    await page.fill('#made-name', 'yantra tester');
    await call('/signin', () => page.click('#name-form button:not([type=button])'));
    await shot('11-code-sent');
    await page.fill('#digits', await code('yantra tester'));
    await call('/code', () => page.click('#code-form button:not([type=button])'));
    await page.locator('#signin').waitFor({ state: 'hidden' });
    await price('40,949');
    await shot('12-member-price-visible');
    await change({ hidden: false });
    await call('/wishlist', () => page.click('#wish'));
    await visit('wishlist');
    check(await page.locator('#products a[data-product="nila-5"]').count() === 1, 'wish list keeps the chosen phone');
    await shot('13-wish-list');

    await change({ stock: { 'nila-5': 2 } });
    await visit('phone/nila-5?color=Ink&memory=128');
    await words('#stock', '2');
    await shot('14-two-left');
    await change({ stock: { 'nila-5': 0 } });
    await visit('phone/nila-5?color=Ink&memory=128');
    await words('#stock', 'sold out');
    check(await page.locator('#add').isDisabled(), 'sold-out phone cannot be put in the cart');
    await shot('15-sold-out');
    const notify = await call('/notify', () => page.click('#notify'));
    check(!notify.error, 'tell me request is kept');
    await shot('16-tell-me');
    await change({ stock: {}, gone: ['nila-5'] });
    await visit('phone/nila-5?color=Ink&memory=128');
    await words('#stock', 'no longer');
    await shot('17-no-longer-sold');

    await change({ gone: [] });
    await visit('cart');
    await words('#cart-items', 'Nothing in the bag');
    await shot('18-cart-empty');
    await visit('phone/nila-5?color=Ink&memory=128');
    await call('/cart/add', () => page.click('#add'));
    await visit('cart');
    await words('#cart-items', 'Nila 5');
    await shot('19-cart-filled');
    let result = await coupon('SELECT1000');
    check(result.couponState === 'not-fit' && result.discount === 0, 'minimum spend coupon does not fit this cart');
    await shot('20-coupon-not-fit');
    result = await coupon('OLD100');
    check(result.couponState === 'expired' && result.discount === 0, 'expired coupon gives no discount');
    await shot('21-coupon-expired');
    result = await coupon('YANTRA500');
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
    await signin('yantra tester');
    check(await page.inputValue('#checkout [name=address]') === '12 Paper Lane', 'returning to checkout restores the same draft');
    result = await call('/checkout', () => page.click('#checkout button:not([type=button])'));
    check(result.order && result.order.total > 0, 'made-up order is placed without any payment');
    check(await page.evaluate(() => sessionStorage.getItem('yantrabazaar.checkout') === null), 'successful checkout clears the completed delivery draft');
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
    await visit('phone/tara-lite?color=Ink&memory=128');
    await call('/cart/add', () => page.click('#add'));
    await visit('checkout');
    await fillAddress();
    await page.route('**/town/yantrabazaar/checkout', route => route.abort('internetdisconnected'));
    await page.click('#checkout button:not([type=button])');
    await words('#error', 'connection');
    check(await page.inputValue('#checkout [name=address]') === '12 Paper Lane', 'connection failure preserves the checkout draft');
    await shot('30b-checkout-no-connection');
    await page.unroute('**/town/yantrabazaar/checkout');
    result = await call('/checkout', () => page.click('#retry'));
    check(result.order && result.order.id !== order.id, 'second checkout has a unique reference');
    await visit('orders');
    await call('/orders/cancel', () => page.locator('[data-cancel]').first().click());
    await page.locator('[data-status="cancelled"]').waitFor();
    await shot('31-cancelled');
    const letters = await post('yantra tester');
    check(letters.some(m => /order|YB-/i.test(m.words)), 'order updates arrive in the made-up postbox');

    await change({ slow: 6500 });
    await page.goto(base);
    await page.locator('#loading').waitFor({ state: 'visible' });
    await shot('32-loading', false);
    await settled();
    await change({ slow: 0 });
    await page.route('**/town/yantrabazaar/**', route => route.abort('internetdisconnected'));
    await visit('');
    await words('#error', 'connection');
    await shot('33-no-connection');
    await page.unroute('**/town/yantrabazaar/**');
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
    check(manifest.length === 80, 'all 40 states have both required pictures');
  } finally {
    writeFileSync(join(pictures, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    await change({ slow: 0, down: false, ahead: 0 });
  }
};
