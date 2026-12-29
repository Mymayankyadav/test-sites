import { PHONES, PRICES, COLORS, MEMORY } from './catalog.js';

const byId = Object.fromEntries(PHONES.map((p) => [p.id, p]));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
const positiveMoney = (n, fallback) => Number.isSafeInteger(n) && n >= 0 && n <= 100000000 ? n : fallback;
const timestamp = (v) => typeof v === 'number' ? v : Date.parse(String(v || ''));
const clone = (v) => JSON.parse(JSON.stringify(v));
const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const keyFor = (id, color, memory) => id + ':' + color + ':' + memory;
const statusNames = ['ordered', 'on its way', 'delivered', 'cancelled'];

export default {
  name: 'yantrabazaar', title: 'Yantra Bazaar', words: 'Good tools for your everyday.', keep: 'local',
  rules: {
    prices: {}, stock: {}, gone: [], sale: null, hidden: false, orderStages: {},
    couponEnd: '2027-01-12T23:59:59+05:30', dispatchMinutes: 60, deliveryMinutes: 180
  },
  start: () => ({ inventory: {}, nextOrder: 1001 }),
  arrive({ browser, person }) {
    person.cart = person.cart || [];
    for (const item of browser.cart || []) {
      const existing = person.cart.find((x) => x.key === item.key);
      if (existing) existing.qty = Math.min(5, existing.qty + item.qty);
      else if (person.cart.length < 24) person.cart.push(item);
    }
    if (browser.coupon && !person.coupon) person.coupon = browser.coupon;
    browser.cart = []; browser.coupon = '';
  },
  call(c) {
    const { method, path, query = {}, body = {}, now, rules, who, browser, person, shared, need, refuse, mail } = c;
    const account = person || browser;
    const cart = () => (account.cart = Array.isArray(account.cart) ? account.cart.slice(0, 24) : []);
    const wished = () => person ? (person.wishlist = person.wishlist || []) : [];
    const requirePhone = (id) => byId[String(id)] || refuse(404, 'This phone is not in our catalogue. Try the phone list.');
    const stockOf = (p) => {
      shared.inventory = shared.inventory || {};
      const raw = rules.stock && rules.stock[p.id];
      const target = Number.isInteger(raw) && raw >= 0 ? Math.min(raw, 100000) : p.stock;
      const marker = Number.isInteger(raw) && raw >= 0 ? raw : 'default';
      let v = shared.inventory[p.id];
      if (!v || v.rule !== marker) v = shared.inventory[p.id] = { rule: marker, limit: target, used: 0, batch: (v && v.batch || 0) + 1 };
      else if (!v.batch) v.batch = 1;
      return Math.max(0, v.limit - v.used);
    };
    const selection = (p, rawColor, rawMemory, strict = false) => {
      const color = text(rawColor || COLORS[0].name, 30), memory = Number(rawMemory || MEMORY[0]);
      if (!p.colors.some((x) => x.name === color) || !p.memory.includes(memory)) {
        if (strict) refuse(400, 'Choose one of this phone’s colours and memory sizes.');
        return { color: COLORS[0].name, memory: MEMORY[0] };
      }
      return { color, memory };
    };
    const describe = (p, color = COLORS[0].name, memory = MEMORY[0], visit = false) => {
      const extra = memory === 256 ? 400000 : 0;
      const normal = positiveMoney(rules.prices && rules.prices[p.id], PRICES[p.id]);
      const sale = rules.sale && rules.sale.phone === p.id && timestamp(rules.sale.until) > now && Number.isSafeInteger(rules.sale.paise) && rules.sale.paise >= 0 && rules.sale.paise < normal ? rules.sale : null;
      const hidden = !!rules.hidden && !who, price = (sale ? sale.paise : normal) + extra;
      const gone = Array.isArray(rules.gone) && rules.gone.includes(p.id), stock = stockOf(p);
      browser.seen = browser.seen || {};
      const key = keyFor(p.id, color, memory), previous = browser.seen[key];
      const change = !hidden && Number.isInteger(previous) && previous !== price ? price < previous ? 'lower' : 'higher' : null;
      if (visit && !hidden) browser.seen[key] = price;
      if (person && stock > 0 && !gone && (person.alerts || []).includes(p.id)) {
        person.alerts = person.alerts.filter((id) => id !== p.id);
        mail(who, p.name + ' is back in stock at Yantra Bazaar. This is a made-up stock alert.');
      }
      return {
        id: p.id, name: p.name, brand: p.brand, tagline: p.tagline, description: p.description,
        colors: p.colors, memory: p.memory, specs: p.specs, selectedColor: color, selectedMemory: memory,
        basePrice: hidden ? null : normal + extra, price: hidden ? null : price,
        oldPrice: hidden ? null : Math.max(PRICES[p.id] + 500000, normal) + extra,
        saleUntil: !hidden && sale ? timestamp(sale.until) : null,
        stock, gone, hidden, change, previousPrice: hidden ? null : previous ?? null,
        wished: wished().includes(p.id), notified: !!person && (person.alerts || []).includes(p.id)
      };
    };
    const withoutChoice = (p) => ({ ...p, selectionRequired: true, price: null, basePrice: null, oldPrice: null, saleUntil: null, previousPrice: null, change: null, selectedColor: "", selectedMemory: null });
    const couponFor = (subtotal, code) => {
      if (!code) return { couponState: 'none', couponMessage: '', discount: 0 };
      if (code === 'OLD100' || (['YANTRA500', 'SELECT1000'].includes(code) && timestamp(rules.couponEnd) <= now))
        return { couponState: 'expired', couponMessage: 'This coupon is over. Remove it or try YANTRA500.', discount: 0 };
      const offer = { YANTRA500: [2000000, 50000], SELECT1000: [6000000, 100000] }[code];
      if (!offer) return { couponState: 'invalid', couponMessage: 'We do not know that coupon. Try YANTRA500 or SELECT1000.', discount: 0 };
      if (subtotal < offer[0]) return { couponState: 'not-fit', couponMessage: code + ' needs a phone subtotal of ₹' + (offer[0] / 100).toLocaleString('en-IN') + '.', discount: 0 };
      return { couponState: 'applied', couponMessage: code + ' fits. You save ₹' + (offer[1] / 100).toLocaleString('en-IN') + '.', discount: Math.min(subtotal, offer[1]) };
    };
    const cartView = () => {
      const raw = cart();
      const grouped = {};
      for (const x of raw) grouped[x.id] = (grouped[x.id] || 0) + x.qty;
      const items = raw.map((x) => {
        const p = describe(requirePhone(x.id), x.color, x.memory), visiblePrice = p.price;
        return { key: x.key, id: x.id, name: p.name, color: x.color, memory: x.memory, qty: x.qty,
          price: visiblePrice, quotedPrice: p.hidden ? null : x.quotedPrice,
          lineTotal: visiblePrice === null ? null : visiblePrice * x.qty,
          changed: !p.hidden && visiblePrice !== x.quotedPrice, stock: p.stock, gone: p.gone,
          hidden: p.hidden, unavailable: p.gone || grouped[x.id] > p.stock };
      });
      const hidden = items.some((x) => x.hidden), subtotal = hidden ? null : items.reduce((sum, x) => sum + x.lineTotal, 0);
      const coupon = account.coupon || '';
      const offer = hidden ? { couponState: 'none', couponMessage: 'Sign in to see prices and coupon savings.', discount: null } : couponFor(subtotal, coupon);
      const delivery = hidden ? null : !items.length || subtotal >= 2000000 ? 0 : 9900;
      return { items, count: items.reduce((sum, x) => sum + x.qty, 0), subtotal, ...offer, delivery,
        total: hidden ? null : subtotal - offer.discount + delivery, coupon,
        changed: items.some((x) => x.changed), blocked: hidden || items.some((x) => x.unavailable), now };
    };
    const orderView = (o) => {
      let status = o.cancelled ? 'cancelled' : now >= o.at + Number(rules.deliveryMinutes || 180) * 60000 ? 'delivered' : now >= o.at + Number(rules.dispatchMinutes || 60) * 60000 ? 'on its way' : 'ordered';
      const override = rules.orderStages && rules.orderStages[o.id];
      if (!o.cancelled && statusNames.includes(override)) status = override;
      return { ...clone(o), items: o.items.map(({ stockBatch, ...item }) => ({ ...item })), status, canCancel: status === 'ordered' };
    };
    const orderList = () => ({ orders: (person.orders || []).map(orderView), now });

    if (method === 'GET' && path === '/products') {
      const q = text(query.q, 100).toLowerCase(), brand = text(query.brand, 30);
      let products = PHONES.map((p) => describe(p)).filter((p) =>
        (!q || (p.name + ' ' + p.brand + ' ' + p.tagline).toLowerCase().includes(q)) && (!brand || p.brand === brand) &&
        (!query.min || p.price === null || p.price >= Number(query.min)) && (!query.max || p.price === null || p.price <= Number(query.max)));
      const sort = query.sort || 'featured';
      if (sort === 'price-asc' || sort === 'price-desc') products.sort((a, b) => ((a.price ?? 0) - (b.price ?? 0)) * (sort === 'price-asc' ? 1 : -1));
      if (sort === 'name') products.sort((a, b) => a.name.localeCompare(b.name, 'en'));
      return { products: products.map(withoutChoice), total: products.length, brands: [...new Set(PHONES.map((p) => p.brand))], now, hidden: !!rules.hidden && !who };
    }
    if (method === 'GET' && path === '/product') {
      const p = requirePhone(query.id);
      const colorOkay = p.colors.some((x) => x.name === query.color);
      const memoryOkay = p.memory.includes(Number(query.memory));
      const chosen = colorOkay && memoryOkay;
      const selected = selection(p, query.color, query.memory);
      const product = describe(p, selected.color, selected.memory, chosen);
      return { product: chosen ? { ...product, selectionRequired: false } : { ...withoutChoice(product), selectedColor: colorOkay ? query.color : '', selectedMemory: memoryOkay ? Number(query.memory) : null }, now };
    }
    if (method === 'GET' && path === '/cart') return cartView();
    if (method === 'POST' && path === '/cart/add') {
      if (!body.color || !body.memory) refuse(400, 'Choose both a colour and a memory size before adding this phone.');
      const p = requirePhone(body.id), s = selection(p, body.color, body.memory, true), d = describe(p, s.color, s.memory);
      if (d.hidden) need();
      if (d.gone) refuse(409, 'This phone is no longer sold. Choose another phone.');
      const qty = Number(body.qty ?? 1);
      if (!Number.isInteger(qty) || qty < 1 || qty > 5) refuse(400, 'Choose a quantity from 1 to 5.');
      const list = cart(), key = keyFor(p.id, s.color, s.memory), current = list.find((x) => x.key === key);
      const already = list.filter((x) => x.id === p.id).reduce((sum, x) => sum + x.qty, 0);
      if (already + qty > d.stock) refuse(409, d.stock ? 'Only ' + d.stock + ' left. Reduce the quantity.' : 'Sold out. Choose Tell me for a stock alert.');
      if (current && current.qty + qty > 5) refuse(400, 'At most five of one colour and memory per cart.');
      if (!current && list.length >= 24) refuse(400, 'Your cart holds up to 24 choices. Remove one first.');
      if (current) current.qty += qty;
      else list.push({ key, id: p.id, color: s.color, memory: s.memory, qty, quotedPrice: d.price });
      return { ...cartView(), message: p.name + ' is in your cart.' };
    }
    if (method === 'POST' && path === '/cart/update') {
      const list = cart(), item = list.find((x) => x.key === body.key), qty = Number(body.qty);
      if (!item) refuse(404, 'That choice is no longer in your cart.');
      if (!Number.isInteger(qty) || qty < 0 || qty > 5) refuse(400, 'Choose a quantity from 0 to 5.');
      if (qty === 0) account.cart = list.filter((x) => x.key !== item.key);
      else {
        const d = describe(requirePhone(item.id), item.color, item.memory), others = list.filter((x) => x.id === item.id && x !== item).reduce((n, x) => n + x.qty, 0);
        if (d.gone || qty + others > d.stock) refuse(409, 'That quantity is not available. Remove it or choose fewer.');
        item.qty = qty;
      }
      return cartView();
    }
    if (method === 'POST' && path === '/cart/coupon') { account.coupon = text(body.code, 24).toUpperCase(); return cartView(); }
    if (method === 'POST' && path === '/cart/accept') {
      const view = cartView();
      if (view.blocked) refuse(409, 'A phone cannot be ordered. Check the stock and sign in to see member prices.');
      for (const x of cart()) x.quotedPrice = view.items.find((item) => item.key === x.key).price;
      return { ...cartView(), message: 'The current prices are accepted.' };
    }
    if (method === 'GET' && path === '/wishlist') { need(); return { products: wished().map((id) => withoutChoice(describe(byId[id]))).filter(Boolean), now }; }
    if (method === 'POST' && path === '/wishlist') {
      need(); const p = requirePhone(body.id), list = wished();
      person.wishlist = list.includes(p.id) ? list.filter((id) => id !== p.id) : [...list, p.id];
      return { wished: person.wishlist.includes(p.id), products: person.wishlist.map((id) => withoutChoice(describe(byId[id]))), now };
    }
    if (method === 'POST' && path === '/notify') {
      need(); const p = requirePhone(body.id), d = describe(p);
      if (d.gone) refuse(409, 'This phone is no longer sold, so we cannot offer a stock alert.');
      if (d.stock > 0) refuse(409, 'This phone is in stock now. You can add it to your cart.');
      person.alerts = [...new Set([...(person.alerts || []), p.id])];
      return { notified: true, message: 'We will put a stock alert in your postbox when you next visit after it returns.', now };
    }
    if (method === 'POST' && path === '/checkout') {
      need();
      const view = cartView();
      if (!view.items.length) refuse(400, 'Your cart is empty. Choose a phone first.');
      if (view.blocked) refuse(409, 'A phone is no longer available. Update your cart before ordering.');
      if (view.changed) refuse(409, 'A price changed. Review and accept the new prices in your cart.', { priceChanged: true, cart: view });
      const name = text(body.name, 60), address = text(body.address, 180), place = text(body.place, 60), pin = text(body.pin, 6);
      const fields = {};
      if (name.length < 2) fields.name = 'Write a made-up name with at least two letters.';
      if (address.length < 6) fields.address = 'Write a made-up address with at least six letters.';
      if (place.length < 2) fields.place = 'Write a made-up town or city.';
      if (!/^\d{6}$/.test(pin)) fields.pin = 'Write six digits for the made-up PIN.';
      if (Object.keys(fields).length) refuse(400, 'Check the marked delivery details.', { fields });
      const order = {
        id: 'YB-' + shared.nextOrder++, at: now,
        items: view.items.map(({ id, name, color, memory, qty, price, lineTotal }) => ({ id, name, color, memory, qty, price, lineTotal, stockBatch: shared.inventory[id].batch })),
        subtotal: view.subtotal, discount: view.discount, delivery: view.delivery, total: view.total,
        coupon: view.couponState === 'applied' ? view.coupon : '', address: { name, address, place, pin }, cancelled: false
      };
      for (const x of view.items) shared.inventory[x.id].used += x.qty;
      person.orders = [order, ...(person.orders || [])].slice(0, 40);
      account.cart = []; account.coupon = '';
      mail(who, 'Your made-up Yantra Bazaar order ' + order.id + ' is placed. Total ₹' + (order.total / 100).toLocaleString('en-IN') + '. Nothing was charged.');
      return { order: orderView(order), now };
    }
    if (method === 'GET' && path === '/orders') { need(); return orderList(); }
    if (method === 'POST' && path === '/orders/cancel') {
      need(); const order = (person.orders || []).find((o) => o.id === body.id);
      if (!order) refuse(404, 'That order is not in your account.');
      if (orderView(order).status === 'cancelled') return orderList();
      if (!orderView(order).canCancel) refuse(409, 'This order has left the shop and cannot be cancelled.');
      order.cancelled = true; order.cancelledAt = now;
      for (const item of order.items) {
        stockOf(requirePhone(item.id));
        const allocation = shared.inventory[item.id];
        // A new external stock target is a new batch. Cancelling an older
        // allocation must not release units sold from the newer batch.
        if ((item.stockBatch || 1) === allocation.batch) allocation.used = Math.max(0, allocation.used - item.qty);
      }
      mail(who, 'Your made-up order ' + order.id + ' is cancelled. No money was taken.');
      return { ...orderList(), message: 'The order is cancelled. No money was taken.' };
    }
    refuse(404, 'This page is not available. Try the phone list.');
  }
};
