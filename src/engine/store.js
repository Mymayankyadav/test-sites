// State: sessions with their area and cart, orders, coupon stock we used. save() and load() carry all of it.

var state;
function freshState() { return { v: 1, nextSid: 1, nextOrder: 1001, sessions: {}, orders: [], stockUsed: {}, people: {}, mail: [], rules: {} }; }
state = freshState();

function saveState() { return JSON.stringify(state); }
function loadState(text) {
  var data;
  try { data = JSON.parse(text); } catch (e) { return false; }
  if (!data || data.v !== 1 || typeof data.sessions !== 'object' || !Array.isArray(data.orders)) return false;
  state = data;
  // a state kept before there were accounts
  if (!state.people) state.people = {};
  if (!state.mail) state.mail = [];
  if (!state.rules) state.rules = {};
  return true;
}

/** The session of a cookie value, made new if there is none. */
function sessionFor(sid) {
  if (sid && /^s\d+$/.test(sid) && own(state.sessions, sid)) return { sid: sid, data: state.sessions[sid], fresh: false };
  pruneSessions();
  var id = 's' + state.nextSid++;
  state.sessions[id] = { area: '', cart: null };
  return { sid: id, data: state.sessions[id], fresh: true };
}

/** A caller without cookies makes a session every time; the empty old ones are dropped. */
function pruneSessions() {
  var ids = Object.keys(state.sessions);
  if (ids.length < 300) return;
  var ordered = {};
  state.orders.forEach(function (o) { ordered[o.sid] = 1; });
  ids.slice(0, 150).forEach(function (id) { if (!state.sessions[id].cart && !ordered[id]) delete state.sessions[id]; });
}

function firstOrderUsed(shop) { return state.orders.some(function (o) { return o.shop === shop; }); }

/** Everything the bill needs to know about a listing, an area and a moment. */
function dealFor(listing, areaId, c) {
  return {
    listing: listing, c: c, charges: chargesFor(listing, areaId, c), coupons: couponsAt(listing.shop, c),
    firstUsed: firstOrderUsed(listing.shop),
    stockUsed: function (cp) { return cp.stock ? state.stockUsed[stockKey(cp, c)] || 0 : 0; }
  };
}

/** Check a choice of size and extras; returns { variant, picks, extra, label } or { error }. */
function resolveChoice(dish, variantId, extras) {
  var variant = null;
  if (!variantId && dish.variants.length === 1) variant = dish.variants[0];
  dish.variants.forEach(function (v) { if (v.id === variantId) variant = v; });
  if (!variant) return { error: 'Choose a size for ' + dish.name + '.' };
  var asked = (Array.isArray(extras) ? extras : String(extras || '').split(',')).filter(Boolean).map(String);
  var picks = [], extra = 0, names = [];
  for (var g = 0; g < dish.groups.length; g++) {
    var group = dish.groups[g], count = 0;
    for (var i = 0; i < group.choices.length; i++) {
      var ch = group.choices[i], id = group.id + ':' + ch.id;
      if (asked.indexOf(id) < 0) continue;
      count++; picks.push(id); extra += ch.price; names.push(ch.name);
    }
    if (group.required && count === 0) return { error: 'Please answer "' + group.name + '" for ' + dish.name + '.' };
    if (count > group.max) return { error: 'At most ' + group.max + ' in "' + group.name + '".' };
  }
  if (variant.label) names.unshift(variant.label);
  return { variant: variant, picks: picks, extra: extra, label: names.join(', ') };
}

var MAX_QTY = 20;

/** Put dishes into the cart. args = { listing, dish, size, extras, qty, replace } */
function cartAdd(shop, session, args, c) {
  var listing = listingOf(shop, args.listing);
  if (!listing) return { error: 'That restaurant does not exist.' };
  var area = session.area;
  if (!area) return { error: 'Choose a delivery area first.', needArea: true };
  if (!deliversTo(listing, area)) return { error: listing.name + ' does not deliver to ' + AREA_BY_ID[area].name + '.' };
  if (!isOpen(listing, c)) return { error: listing.name + ' is closed now.' };
  var menu = menuOf(listing), dish = own(menu.byId, args.dish) ? menu.byId[args.dish] : null;
  if (!dish) return { error: 'That dish does not exist.' };
  if (isSoldOut(listing, dish, c)) return { error: dish.name + ' is sold out.' };
  var choice = resolveChoice(dish, args.size, args.extras);
  if (choice.error) return { error: choice.error };
  var qty = Math.max(1, Math.min(MAX_QTY, toInt(args.qty, 1)));
  var cart = session.cart;
  if (cart && cart.listing !== listing.id && cart.lines.length) {
    if (!args.replace) {
      var other = listingOf(shop, cart.listing);
      return { error: 'Your cart holds dishes from ' + other.name + '. Start a new one?', conflict: true, other: other.name };
    }
    cart = null;
  }
  if (!cart || cart.listing !== listing.id) cart = session.cart = { listing: listing.id, lines: [], note: '', coupon: '', snap: null };
  var key = dish.id + '|' + choice.variant.id + '|' + choice.picks.join(',');
  var line = cart.lines.filter(function (l) { return l.key === key; })[0];
  if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
  else cart.lines.push({ key: key, dish: dish.id, size: choice.variant.id, picks: choice.picks, label: choice.label, qty: qty });
  takeSnapshot(shop, session, c);
  return { ok: true };
}

function cartSetQty(shop, session, index, qty, c) {
  var cart = session.cart;
  var i = toInt(index, -1);
  if (!cart || !cart.lines[i]) return { error: 'That line is not in the cart.' };
  var n = Math.max(0, Math.min(MAX_QTY, toInt(qty, cart.lines[i].qty)));
  if (n === 0) cart.lines.splice(i, 1); else cart.lines[i].qty = n;
  if (!cart.lines.length) session.cart = null; else takeSnapshot(shop, session, c);
  return { ok: true };
}

/** Everything about the cart at this moment, with the bill. null if there is no cart. */
function cartView(shop, session, c) {
  var cart = session.cart;
  if (!cart || !cart.lines.length || !session.area) return null;
  var listing = listingOf(shop, cart.listing);
  if (!listing) return null;
  var menu = menuOf(listing), items = [], lines = [], blocked = [];
  cart.lines.forEach(function (l, i) {
    var dish = menu.byId[l.dish];
    var choice = resolveChoice(dish, l.size, l.picks);
    var price = priceNow(listing, dish, choice.variant, c);
    var soldOut = isSoldOut(listing, dish, c);
    if (soldOut) blocked.push(dish.name + ' is sold out now. Take it out to go on.');
    items.push({ key: dish.id + '|' + choice.variant.id, qty: l.qty, unit: price.price, extra: choice.extra, bogo: dish.bogo });
    lines.push({ index: i, key: l.key, dish: dish, name: dish.name, label: l.label, qty: l.qty, unit: price.price + choice.extra,
      amount: (price.price + choice.extra) * l.qty, soldOut: soldOut });
  });
  if (!isOpen(listing, c)) blocked.push(listing.name + ' is closed now.');
  if (!deliversTo(listing, session.area)) blocked.push(listing.name + ' does not deliver to ' + AREA_BY_ID[session.area].name + '.');
  var bill = makeBill(items, dealFor(listing, session.area, c), cart.coupon);
  return { listing: listing, area: session.area, lines: lines, items: items, note: cart.note, typed: cart.coupon,
    bill: bill, blocked: blocked, minutes: minutesFor(listing, session.area, c),
    count: cart.lines.reduce(function (n, l) { return n + l.qty; }, 0) };
}

/** Remember what the customer last saw, so checkout can say what changed. A dish keeps the price it went in with. */
function takeSnapshot(shop, session, c) {
  var v = cartView(shop, session, c);
  if (!v) return;
  session.cart.snap = snapshotOf(v, session.cart);
}
function snapshotOf(v, cart) {
  var old = cart.snap ? cart.snap.prices : {}, prices = {};
  v.lines.forEach(function (l, i) { var k = cart.lines[i].key; prices[k] = own(old, k) ? old[k] : l.unit; });
  var b = v.bill;
  return { prices: prices, coupon: b.coupon, discount: b.discount, delivery: b.delivery, busy: b.busy, rain: b.rain, total: b.total, area: v.area };
}
/** What is different from what was last seen, as sentences. */
function changesSince(v, snap) {
  var out = [];
  if (!snap) return out;
  v.lines.forEach(function (l, i) {
    var was = snap.prices[l.key];
    if (was !== undefined && was !== l.unit) out.push(l.name + ' was ' + rupees(was) + ', now ' + rupees(l.unit) + '.');
  });
  var b = v.bill;
  if (snap.coupon !== b.coupon || snap.discount !== b.discount) {
    out.push(!b.coupon ? 'The offer ' + snap.coupon + ' no longer applies.' : !snap.coupon ? 'A new offer applies: ' + b.coupon + '.'
      : 'The discount changed from ' + rupees(snap.discount) + ' (' + snap.coupon + ') to ' + rupees(b.discount) + ' (' + b.coupon + ').');
  }
  if (snap.delivery !== b.delivery) out.push('Delivery fee changed from ' + rupees(snap.delivery) + ' to ' + rupees(b.delivery) + '.');
  if (snap.busy !== b.busy) out.push(b.busy ? 'A busy-hour fee of ' + rupees(b.busy) + ' applies now.' : 'The busy-hour fee is gone.');
  if (snap.rain !== b.rain) out.push(b.rain ? 'It is raining: a rain fee of ' + rupees(b.rain) + ' applies.' : 'The rain fee is gone.');
  return out;
}

function applyCoupon(shop, session, code, c) {
  var v = cartView(shop, session, c);
  if (!v) return { error: 'Your cart is empty.' };
  var want = String(code || '').trim().toUpperCase().slice(0, 20);
  if (!want) return { error: 'Type a coupon code.' };
  var deal = dealFor(v.listing, session.area, c);
  var cp = couponByCode(shop, want, c);
  var refusal = cp ? refusalFor(cp, sumItems(v.items), deal) : 'There is no coupon called ' + want + '.';
  if (refusal) return { error: refusal };
  session.cart.coupon = want;
  takeSnapshot(shop, session, c);
  return { ok: true, code: want };
}
function removeCoupon(shop, session, c) {
  if (session.cart) { session.cart.coupon = ''; takeSnapshot(shop, session, c); }
  return { ok: true };
}

/** The coupons to show in the list (banner-only ones are left out), each with what would happen now. */
function couponList(shop, session, c) {
  var v = cartView(shop, session, c);
  var listing = v ? v.listing : null;
  return couponsAt(shop, c).filter(function (cp) { return cp.running && !cp.banner && (!listing || couponFitsKitchen(cp, listing)); })
    .map(function (cp) {
      var why = '';
      if (v) why = refusalFor(cp, sumItems(v.items), dealFor(v.listing, session.area, c));
      var left = cp.stock ? couponLeft(cp, c, state.stockUsed[stockKey(cp, c)]) : null;
      return { code: cp.code, title: cp.title, words: couponWords(cp), auto: cp.auto, refusal: why, left: left, applied: !!v && v.bill.coupon === cp.code };
    });
}
function bannerCoupon(shop, c) {
  return couponsAt(shop, c).filter(function (cp) { return cp.running && cp.banner && (!cp.hours || (c.min >= cp.hours[0] && c.min < cp.hours[1])); })[0] || null;
}

var ADDRESSES = [
  { id: 'a1', label: 'Home', line: 'Flat 4B, Sample Residency' },
  { id: 'a2', label: 'Desk', line: 'Desk 17, Placeholder Works, 2nd floor' }
];
var TIPS = [0, 1000, 2000, 3000, 5000];

function timeSlots(c) {
  var out = [{ id: 'now', label: 'As soon as possible' }];
  var next = Math.ceil((c.min + 60) / 30) * 30;
  for (var i = 0; i < 4; i++) { var t = next + i * 30; out.push({ id: hhmm(t), label: hhmm(t) + ' to ' + hhmm(t + 30) }); }
  return out;
}

/** Place the order. args = { total (the total the customer saw), address, slot, tip } */
function placeOrder(shop, session, args, c) {
  if (rule('signIn') && !session.person) return { error: 'Sign in to place your order.', needSignIn: true };
  var v = cartView(shop, session, c);
  if (!v) return { error: 'Your cart is empty.' };
  if (v.blocked.length) return { error: v.blocked[0] };
  if (args.total !== undefined && args.total !== '' && toInt(args.total, -1) !== v.bill.total) {
    return { error: 'The bill changed while you were looking. Please check the new one.', changed: true };
  }
  var cp = v.bill.coupon ? couponByCode(shop, v.bill.coupon, c) : null;
  if (cp && cp.stock) state.stockUsed[stockKey(cp, c)] = (state.stockUsed[stockKey(cp, c)] || 0) + 1;
  var address = ADDRESSES.filter(function (a) { return a.id === args.address; })[0] || ADDRESSES[0];
  var tip = TIPS.indexOf(toInt(args.tip, 0)) >= 0 ? toInt(args.tip, 0) : 0;
  var slots = timeSlots(c);
  var slot = slots.filter(function (s) { return s.id === args.slot; })[0] || slots[0];
  var number = state.nextOrder++;
  var order = {
    number: shop.slice(0, 2).toUpperCase() + '-' + number, shop: shop, sid: session.sid || '', person: session.person || '', listing: v.listing.id,
    restaurant: v.listing.name, area: v.area, placedAt: c.now, minutes: v.minutes,
    lines: v.lines.map(function (l) { return { name: l.name, label: l.label, qty: l.qty, amount: l.amount }; }),
    note: v.note, bill: v.bill, tip: tip, paid: v.bill.total + tip, address: address.label + ': ' + address.line + ', ' + AREA_BY_ID[v.area].name,
    slot: slot.label, slotId: slot.id
  };
  state.orders.push(order);
  if (state.orders.length > 200) state.orders.shift();
  session.cart = null;
  return { ok: true, order: order };
}

var ORDER_STEPS = ['Placed', 'Cooking', 'On its way', 'Delivered'];
/** Where an order stands at a moment. */
function orderStatus(order, now) {
  var start = order.placedAt;
  if (order.slotId !== 'now') {
    var m = /^(\d\d):(\d\d)$/.exec(order.slotId);
    if (m) {
      var mins = +m[1] * 60 + +m[2], p = new Date(order.placedAt + IST_MS);
      var placedMin = p.getUTCHours() * 60 + p.getUTCMinutes();
      var wait = ((mins - placedMin) + 1440) % 1440;
      start = Math.max(order.placedAt, order.placedAt + (wait - order.minutes) * 60000);
    }
  }
  var f = (now - start) / (order.minutes * 60000);
  var step = f < 0.08 ? 0 : f < 0.55 ? 1 : f < 1 ? 2 : 3;
  return { step: step, state: ORDER_STEPS[step], eta: timeText(start + order.minutes * 60000),
    left: Math.max(0, Math.ceil((start + order.minutes * 60000 - now) / 60000)) };
}
/** The orders of the account when somebody is signed in, else those of this browser. */
function ordersOf(shop, s) { return state.orders.filter(function (o) { return o.shop === shop && (s.person ? o.person === s.person : !o.person && o.sid === s.sid); }).reverse(); }
function orderByNumber(shop, s, number) { return ordersOf(shop, s).filter(function (o) { return o.number === number; })[0] || null; }
