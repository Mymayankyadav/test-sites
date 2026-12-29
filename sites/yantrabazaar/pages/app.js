(function () {
  'use strict';
  const componentEsc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const componentMoney = n => n === null || n === undefined ? 'Sign in for price' : '₹' + (n / 100).toLocaleString('en-IN', { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 });
  class YantraPhone extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    set phone(p) {
      if (!p) return;
      this._phone = p;
      const badge = p.gone ? 'No longer sold' : p.stock === 0 ? 'Sold out' : p.stock === 2 ? 'Only 2 left' : 'THE YANTRA EDIT';
      this.shadowRoot.innerHTML = '<link rel="stylesheet" href="style.css"><article class="product-card"><a data-product="' + p.id + '" href="#phone/' + p.id + '"><div class="product-art"><span class="badge ' + (p.stock < 3 ? 'warn' : '') + '">' + componentEsc(badge) + '</span><img src="images/' + p.id + '-front.svg" alt="' + componentEsc(p.name) + ' in Ink" loading="lazy" width="360" height="400"></div><span class="eyebrow">' + componentEsc(p.brand) + ' / SELECT</span><h3>' + componentEsc(p.name) + '</h3><yb-price size="card"></yb-price><p class="card-meta">3 colours · 2 memory sizes <span aria-hidden="true">›</span></p></a></article>';
      this.shadowRoot.querySelector('yb-price').quote = { ...p, selectionRequired: true, card: true };
    }
    get phone() { return this._phone; }
  }
  class YantraPrice extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    set quote(p) {
      if (!p) return;
      this._quote = p;
      const words = p.selectionRequired ? p.card ? 'Choose your options' : 'Choose colour and memory for a price.' : p.hidden || p.price === null ? 'Sign in for price' : componentMoney(p.price);
      this.shadowRoot.innerHTML = '<link rel="stylesheet" href="style.css"><div class="price-stack"><p id="price" class="amount ' + (p.selectionRequired || p.hidden ? 'choice-price' : '') + '">' + words + '</p>' + (!p.selectionRequired && !p.hidden && p.price !== null ? '<p class="old-price">Made-up list price <s>' + componentMoney(p.oldPrice) + '</s></p><p class="fine">All made-up taxes included.</p>' : '') + '</div>';
    }
    get quote() { return this._quote; }
  }
  customElements.define('yb-phone', YantraPhone);
  customElements.define('yb-price', YantraPrice);
  function boot(appRoot) {
  const $ = id => appRoot.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => n === null || n === undefined ? 'Sign in for price' : '₹' + (n / 100).toLocaleString('en-IN', { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 });
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const routeKey = () => location.hash || '#list';
  let view = 'list', id = '', params = new URLSearchParams(), current = null;
  let timer = null, retry = () => load(), lastClock = 0, clockStarted = 0, loadSerial = 0, mutationSerial = 0;
  const clock = () => lastClock + performance.now() - clockStarted;
  const image = (phone, side = 'front') => 'images/' + phone.id + '-' + side + (phone.selectedColor === 'Sea' ? '-sea' : phone.selectedColor === 'Clay' ? '-clay' : '') + '.svg';

  function readRoute() {
    const [path, query = ''] = routeKey().slice(1).split('?');
    params = new URLSearchParams(query);
    if (path.startsWith('phone/')) {
      view = 'product';
      try { id = decodeURIComponent(path.slice(6)); } catch { id = ''; }
    } else { view = ['list', 'cart', 'checkout', 'orders', 'wishlist'].includes(path) ? path : 'list'; id = ''; }
    document.body.dataset.view = view;
    document.body.dataset.product = id;
    appRoot.querySelectorAll('nav a').forEach(a => {
      const tab = view === 'product' ? 'list' : view === 'checkout' ? 'cart' : view;
      if (a.getAttribute('href') === '#' + tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = ({ list: 'Find your next upgrade', product: 'Choose your phone', cart: 'Your bag', checkout: 'Checkout', orders: 'My orders', wishlist: 'Your wish list' })[view] + ' · Yantra Bazaar';
  }

  function status(words) { $('status').textContent = words || ''; }
  function clearError() { $('error').textContent = ''; }
  function failure(d, again) {
    $('error').innerHTML = esc(d.error || 'We could not load that. Please try again.') + ' <button class="quiet" id="retry">Try again</button>' + (d.needSignIn ? ' <button class="primary" id="resume-signin">Sign in to continue</button>' : '');
    retry = again || (() => load());
    if (d.needSignIn) $('session-note').innerHTML = 'Sign in to carry on here. Your saved details stay with you. <button class="quiet" id="resume-signin-note">Sign in</button>';
  }
  function ready() {
    $('loading').hidden = true;
    $('content').hidden = false;
    document.body.dataset.renderedRoute = routeKey();
    document.body.dataset.ready = 'true';
  }
  function auth() {
    const me = town.me;
    $('auth').textContent = me ? me.name : 'Sign in';
    $('auth-forms').hidden = !!me;
    $('signed-tools').hidden = !me;
    $('signed-name').textContent = me ? 'Signed in as ' + me.name + '.' : '';
  }
  function showAuth() {
    auth();
    if (!town.me) { $('name-form').hidden = false; $('code-form').hidden = true; $('auth-status').textContent = ''; }
    if (!$('signin').open) $('signin').showModal();
  }
  town.on((me, over) => {
    auth();
    if (over) $('session-note').innerHTML = 'Your sign-in ended. Sign in again to continue from here. Your delivery details are saved. <button class="quiet" id="resume-signin-note">Sign in</button>';
  });

  function intro(kicker, title, words = '') {
    return '<section class="page-intro"><span class="eyebrow">' + kicker + '</span><h1>' + title + '</h1>' + (words ? '<p class="muted">' + words + '</p>' : '') + '</section>';
  }
  function empty(title, words, button = 'Find an upgrade', href = '#list') {
    return '<section class="empty"><span class="empty-symbol" aria-hidden="true">' + (view === 'wishlist' ? '♡' : '›') + '</span><h2>' + title + '</h2><p>' + words + '</p><a class="primary" href="' + href + '">' + button + '</a></section>';
  }
  function card(p) { return '<yb-phone data-phone="' + p.id + '"></yb-phone>'; }
  function hydrateCards(products) {
    const byId = Object.fromEntries(products.map(p => [p.id, p]));
    $('content').querySelectorAll('yb-phone').forEach(el => { el.phone = byId[el.dataset.phone]; });
  }
  function drawList(d) {
    $('content').innerHTML = '<section class="hero"><div><span class="eyebrow hero-count">THE YANTRA EDIT / 12 THOUGHTFUL PHONES</span><h1>A little wonder.<br><em>In your hands.</em></h1><p>Thoughtful phones. Colours to keep.<br>Find the one that feels like yours.</p><button type="button" id="browse-collection" class="primary">Explore the lineup ↓</button></div><div class="hero-art"><img src="images/nila-5-front.svg" width="360" height="400" alt="The made-up Nila 5 phone"><span class="hero-sticker">YB /<br>THE EDIT</span></div></section><div class="trust"><span>12 phones. Clear specs.</span><span>No payment needed</span><span>Entirely made-up</span></div>' +
      '<form id="search"><div class="search-q"><label for="q">Find your upgrade</label><input id="q" name="q" type="search" placeholder="Try Nila, everyday or camera" value="' + esc(params.get('q') || '') + '"></div><div><label for="brand-filter">Brand</label><select id="brand-filter" name="brand"><option value="">All brands</option>' + d.brands.map(b => '<option ' + (params.get('brand') === b ? 'selected ' : '') + 'value="' + esc(b) + '">' + esc(b) + '</option>').join('') + '</select></div><div><label for="sort">Sort by</label><select id="sort" name="sort">' + [['featured', 'The Yantra edit'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['name', 'Name A–Z']].map(([v, t]) => '<option value="' + v + '" ' + (params.get('sort') === v ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></div><button class="primary">Find phones</button></form>' +
      '<div class="catalog-head"><h2>Considered choices.</h2><span class="fine">' + d.total + ' phone' + (d.total === 1 ? '' : 's') + '</span></div>' + (d.hidden ? '<p class="notice">Today’s prices are for signed-in people. <button class="quiet" id="member-signin">Sign in for prices</button></p>' : '') + '<div id="products">' + d.products.map(card).join('') + '</div>' + (!d.products.length ? empty('No matches in this aisle.', 'Try another brand or fewer words. Your next upgrade could be one search away.', 'Clear search') : '');
    hydrateCards(d.products);
  }
  function countdown() {
    if (!current?.product?.saleUntil || !$('sale')) return;
    const seconds = Math.max(0, Math.ceil((current.product.saleUntil - clock()) / 1000));
    const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60);
    $('sale').textContent = seconds ? 'Flash price ends in ' + h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(seconds % 60).padStart(2, '0') + 's' : 'This sale has ended. Refresh to see the current price.';
  }
  function drawProduct(d) {
    const p = d.product; current = d; lastClock = d.now; clockStarted = performance.now();
    document.title = p.name + ' · Yantra Bazaar';
    const required = !!p.selectionRequired;
    const stock = p.gone ? 'This phone is no longer sold.' : p.stock === 0 ? 'Sold out. Ask us to tell you when it returns.' : p.stock === 2 ? 'Only 2 left.' : p.stock < 6 ? 'Only ' + p.stock + ' left.' : 'In stock. Ready for your everyday.';
    $('content').innerHTML = '<div class="breadcrumb"><a href="#list">The collection</a> / ' + esc(p.name) + '</div><section class="detail"><div><div class="gallery"><img id="phone-picture" src="' + image(p) + '" alt="' + esc(p.name) + ' in ' + esc(p.selectedColor || 'Ink') + ' front" width="360" height="400"></div><div class="thumbs"><button type="button" data-side="front">Front</button><button type="button" data-side="back">Back</button></div></div><div><span class="eyebrow">' + esc(p.brand) + ' / ' + esc(p.tagline) + '</span><h1>' + esc(p.name) + '</h1><p class="description">' + esc(p.description) + '</p><yb-price size="detail"></yb-price>' +
      '<p id="sale"></p><p id="change">' + (!required && p.change ? 'Price ' + p.change + ' since your last visit: ' + money(p.previousPrice) + ' → ' + money(p.price) + '.' : '') + '</p><p id="stock">' + stock + '</p>' +
      '<div class="option-summary"><span class="eyebrow">MAKE IT YOURS</span><p id="selected-options">' + (required ? 'Choose a colour and memory size to see your price.' : esc(p.selectedColor) + ' · ' + p.selectedMemory + ' GB') + '</p><button id="choose-options" class="secondary">' + (required ? 'Choose your options' : 'Change colour or memory') + '</button></div><div class="actions"><button id="add" class="primary" ' + (p.gone || p.stock === 0 ? 'disabled' : '') + '>' + (required ? 'Choose options to add' : p.hidden ? 'Sign in for price' : 'Add to bag') + '</button><button id="wish" class="secondary">' + (p.wished ? 'Saved ♡' : 'Wish list ♡') + '</button></div>' +
      (p.stock === 0 && !p.gone ? '<button id="notify" class="secondary">' + (p.notified ? 'Alert saved' : 'Tell me') + '</button>' : '') + (!required && p.hidden ? '<button class="quiet" id="member-signin">Sign in to see this price</button>' : '') + (p.gone ? '<a href="#list" class="secondary">Find another favourite</a>' : '') + '<dl class="specs">' + Object.entries(p.specs).map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl><p class="fine">YANTRA500 takes ₹500 off a bag of ₹20,000 or more.</p></div></section>';
    $('content').querySelector('yb-price').quote = p;
    clearInterval(timer); countdown(); timer = setInterval(countdown, 1000);
  }
  function optionDrafts() { try { return JSON.parse(sessionStorage.getItem('yantrabazaar.options') || '{}'); } catch { return {}; } }
  function saveOptions() {
    const sheet = $('variant-sheet'), productId = sheet.dataset.product;
    if (!productId) return;
    const drafts = optionDrafts(); drafts[productId] = { color: $('color').value, memory: $('memory').value };
    try { sessionStorage.setItem('yantrabazaar.options', JSON.stringify(drafts)); } catch {}
  }
  function showOptions() {
    if (!current?.product) return;
    const p = current.product, draft = optionDrafts()[p.id] || {};
    $('variant-sheet').dataset.product = p.id;
    $('variant-title').textContent = 'Choose your ' + p.name;
    $('color').innerHTML = '<option value="">Choose a colour</option>' + p.colors.map(c => '<option value="' + esc(c.name) + '">' + esc(c.name) + '</option>').join('');
    $('memory').innerHTML = '<option value="">Choose memory</option>' + p.memory.map(m => '<option value="' + m + '">' + m + ' GB</option>').join('');
    $('color').value = p.selectedColor || draft.color || '';
    $('memory').value = p.selectedMemory ? String(p.selectedMemory) : draft.memory || '';
    $('color').removeAttribute('aria-invalid'); $('memory').removeAttribute('aria-invalid');
    $('option-hint').textContent = 'Choose both to see the price. Your choices stay here if you close this sheet.';
    $('confirm-options').textContent = 'Show my price';
    if (!$('variant-sheet').open) $('variant-sheet').showModal();
  }
  function totals(d) {
    return '<div class="sum-row"><span>Phones (' + d.count + ')</span><span>' + money(d.subtotal) + '</span></div><div class="sum-row"><span>Coupon saving</span><span>' + (d.discount === null ? money(null) : '−' + money(d.discount)) + '</span></div><div class="sum-row"><span>Delivery</span><span>' + (d.delivery === 0 ? 'Free' : money(d.delivery)) + '</span></div><div class="sum-row total"><span>Total</span><span id="total">' + money(d.total) + '</span></div><p class="fine">All amounts include made-up taxes.</p>';
  }
  function drawCart(d) {
    current = d;
    $('content').innerHTML = intro('CHOSEN WITH CARE', 'Your bag.', d.items.length ? 'Check the specs. Check the price. Make it yours.' : '') + (!d.items.length ? '<div id="cart-items">' + empty('Nothing in the bag. Yet.', 'Your bag is empty. Browse the lineup and add a phone that earns its pocket space.') + '</div>' :
      '<div class="two-col"><section><div id="cart-items">' + d.items.map(x => '<article class="cart-item" data-key="' + esc(x.key) + '"><img src="' + image({ id: x.id, selectedColor: x.color }) + '" alt="' + esc(x.name) + '" width="88" height="105"><div><h3><a href="#phone/' + x.id + '?color=' + encodeURIComponent(x.color) + '&amp;memory=' + x.memory + '">' + esc(x.name) + '</a></h3><p class="fine">' + esc(x.color) + ' · ' + x.memory + ' GB</p><div class="cart-line"><span class="price">' + money(x.lineTotal) + '</span><div class="quantity"><label class="fine" for="qty-' + esc(x.key) + '">Qty</label><input id="qty-' + esc(x.key) + '" data-qty="' + esc(x.key) + '" aria-label="Quantity for ' + esc(x.name) + '" type="number" min="0" max="5" value="' + x.qty + '"></div></div><button data-remove="' + esc(x.key) + '" class="quiet">Remove</button>' + (x.changed ? '<p class="notice">Price changed from ' + money(x.quotedPrice) + ' to ' + money(x.price) + ' each.</p>' : '') + (x.unavailable ? '<p class="notice bad">' + (x.gone ? 'No longer sold. Remove this phone.' : 'Not enough stock. Reduce the quantity or remove this phone.') + '</p>' : '') + '</div></article>').join('') + '</div>' +
      (d.changed ? '<div class="notice">A price changed since this phone went into your bag. <button id="accept-prices" class="quiet">Accept current prices</button></div>' : '') + (d.blocked ? '<p class="notice bad">Check unavailable phones or sign in for member prices.</p>' : '') + '</section><aside class="summary"><h2>Every rupee, clear.</h2>' + totals(d) + '<label for="coupon-code">Got a coupon?</label><form id="coupon"><input id="coupon-code" name="code" value="' + esc(d.coupon) + '" placeholder="YANTRA500" autocomplete="off"><button class="secondary">Apply</button></form><p id="coupon-message" class="fine">' + esc(d.couponMessage) + '</p><p class="fine">YANTRA500: ₹500 off ₹20,000.<br>SELECT1000: ₹1,000 off ₹60,000.</p><a id="checkout-link" class="primary" href="#checkout" ' + (d.changed || d.blocked ? 'aria-disabled="true"' : '') + '>Continue to checkout ›</a><p class="fine">Made-up order. Zero payment.</p></aside></div>');
  }
  function savedDraft() { try { return JSON.parse(sessionStorage.getItem('yantrabazaar.checkout') || '{}'); } catch { return {}; } }
  function saveDraft() {
    const form = $('checkout'); if (!form) return;
    try { sessionStorage.setItem('yantrabazaar.checkout', JSON.stringify(Object.fromEntries(new FormData(form)))); } catch {}
  }
  function drawCheckout(d) {
    current = d; const draft = savedDraft();
    $('content').innerHTML = intro('THE FINAL CHECK', 'One step to upgrade.', 'Made-up details only. No card. No payment.') + (!d.items.length ? empty('Your bag is empty.', 'Pick a phone before making a made-up order.') :
      '<div class="two-col"><section class="form-panel"><h2>Send it somewhere imaginary.</h2>' + (!town.me ? '<p class="notice">Sign in before placing your order. Your details stay here. <button id="member-signin" class="quiet">Sign in</button></p>' : '') +
      '<form id="checkout" novalidate><label for="delivery-name">Made-up name</label><input id="delivery-name" name="name" autocomplete="off" value="' + esc(draft.name || '') + '" required maxlength="60"><p class="field-hint fine" id="hint-name"></p><label for="address">Made-up address</label><textarea id="address" name="address" maxlength="180" required>' + esc(draft.address || '') + '</textarea><p class="field-hint fine" id="hint-address"></p><div class="form-row"><div><label for="place">Town or city</label><input id="place" name="place" value="' + esc(draft.place || '') + '" autocomplete="off" maxlength="60" required><p class="field-hint fine" id="hint-place"></p></div><div><label for="pin">Made-up PIN</label><input id="pin" name="pin" inputmode="numeric" value="' + esc(draft.pin || '') + '" maxlength="6" required pattern="[0-9]{6}"><p class="field-hint fine" id="hint-pin"></p></div></div><button class="primary" type="submit">Place made-up order</button><p class="fine">Your account keeps the order. Nothing is charged.</p></form></section><aside class="summary"><h2>The upgrade list.</h2>' + d.items.map(x => '<p class="fine">' + x.qty + ' × ' + esc(x.name) + ' · ' + x.memory + ' GB</p>').join('') + totals(d) + '<a class="quiet" href="#cart">Edit your bag</a>' + (d.changed || d.blocked ? '<p class="notice bad">Your bag needs attention. Review stock and changed prices before ordering.</p>' : '') + '</aside></div>');
  }
  function drawOrders(d) {
    $('content').innerHTML = intro('ON THEIR WAY TO YOU', 'My orders.', 'Every order is made up. No payment was taken.') + '<section id="orders">' + d.orders.map(o => '<article class="order" data-order="' + o.id + '" data-status="' + esc(o.status) + '"><div class="order-top"><div><span class="eyebrow">' + esc(o.id) + '</span><h3>' + new Date(o.at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }) + '</h3></div><span class="badge">' + esc(o.status) + '</span></div>' + (o.status === 'cancelled' ? '<p class="notice">Cancelled. Nothing was charged.</p>' : '<div class="steps">' + ['ordered', 'on its way', 'delivered'].map((s, i) => '<span class="' + (['ordered', 'on its way', 'delivered'].indexOf(o.status) >= i ? 'done' : '') + '">' + s + '</span>').join('') + '</div>') + '<ul class="order-products">' + o.items.map(x => '<li>' + x.qty + ' × ' + esc(x.name) + ' · ' + esc(x.color) + ' · ' + x.memory + ' GB</li>').join('') + '</ul><div class="sum-row"><strong>' + money(o.total) + '</strong><span class="fine">No payment</span></div><p class="fine">For ' + esc(o.address.name) + ' · ' + esc(o.address.place) + ', ' + esc(o.address.pin) + '</p>' + (o.canCancel ? '<button data-cancel="' + o.id + '" class="quiet">Cancel order</button>' : '') + '</article>').join('') + '</section>' + (!d.orders.length ? empty('Your first upgrade starts here.', 'Place a made-up order and follow it from the shop to delivery.', 'Browse phones') : '');
  }
  function drawWishlist(d) {
    $('content').innerHTML = intro('A FEW FAVOURITES, KEPT', 'Your wish list.', 'Keep the contenders together. Pick your favourite later.') + '<div id="products" class="product-grid">' + d.products.map(card).join('') + '</div>' + (!d.products.length ? empty('Build your shortlist.', 'Tap Wish list on a phone to save it here.') : '');
    hydrateCards(d.products);
  }

  async function load() {
    saveDraft(); readRoute();
    const serial = ++loadSerial, here = routeKey();
    clearInterval(timer); timer = null; current = null;
    document.body.dataset.ready = 'false';
    $('loading').hidden = false; $('content').hidden = true; $('content').textContent = ''; clearError(); status('');
    let path;
    if (view === 'list') path = '/products?' + params.toString();
    else if (view === 'product') path = '/product?id=' + encodeURIComponent(id) + '&color=' + encodeURIComponent(params.get('color') || '') + '&memory=' + encodeURIComponent(params.get('memory') || '');
    else path = '/' + (view === 'checkout' ? 'cart' : view);
    const [d] = await Promise.all([town.get(path), wait(450)]);
    if (serial !== loadSerial || here !== routeKey()) return;
    auth();
    if (!d.ok) {
      failure(d, load);
      if (d.needSignIn) $('content').innerHTML = intro('YOUR ACCOUNT', view === 'wishlist' ? 'Your wish list.' : 'My orders.') + '<section class="empty"><h2>Your place is saved.</h2><p>Use a made-up name to sign in and open this page. You will stay right here.</p><button class="primary" id="member-signin">Sign in to continue</button></section>';
      ready(); return;
    }
    ({ list: drawList, product: drawProduct, cart: drawCart, checkout: drawCheckout, orders: drawOrders, wishlist: drawWishlist })[view](d);
    ready();
  }
  async function mutate(path, body, draw, message, retryAction) {
    const here = routeKey(), loaded = loadSerial, operation = ++mutationSerial;
    document.body.dataset.ready = 'false'; clearError();
    const d = await town.post(path, body);
    if (here !== routeKey() || loaded !== loadSerial || operation !== mutationSerial) return { ...d, stale: true };
    auth();
    if (!d.ok) {
      failure(d, retryAction || (() => mutate(path, body, draw, message)));
      if (d.fields) for (const [key, val] of Object.entries(d.fields)) {
        const hint = $('hint-' + key); if (hint) hint.textContent = val;
        const field = $('checkout')?.elements[key];
        if (field) { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', 'hint-' + key); }
      }
      ready(); return d;
    }
    if (draw) draw(d);
    status(message || d.message || ''); ready(); return d;
  }
  function go(hash, replace = false) {
    saveDraft();
    if (replace) { history.replaceState(null, '', hash); load(); }
    else if (routeKey() === hash) load(); else location.hash = hash;
  }

  appRoot.addEventListener('input', e => { if (e.target.closest('#checkout')) saveDraft(); });
  appRoot.addEventListener('change', async e => {
    if (e.target.id === 'color' || e.target.id === 'memory') {
      saveOptions(); $('option-hint').textContent = 'Your choices are kept. Choose both, then show your price.'; e.target.removeAttribute('aria-invalid');
    }
    if (e.target.dataset.qty) await mutate('/cart/update', { key: e.target.dataset.qty, qty: Number(e.target.value) }, drawCart);
  });
  appRoot.addEventListener('submit', async e => {
    e.preventDefault(); const form = e.target;
    if (form.id === 'options-form') {
      saveOptions();
      const color = $('color').value, memory = $('memory').value;
      if (!color || !memory) {
        $('option-hint').textContent = !color && !memory ? 'Choose a colour and memory size first.' : !color ? 'Choose a colour before showing the price.' : 'Choose a memory size before showing the price.';
        if (!color) $('color').setAttribute('aria-invalid', 'true');
        if (!memory) $('memory').setAttribute('aria-invalid', 'true');
        return;
      }
      const productId = $('variant-sheet').dataset.product;
      $('variant-sheet').close();
      go('#phone/' + encodeURIComponent(productId) + '?' + new URLSearchParams({ color, memory }), true);
      return;
    }
    if (form.id === 'search') { go('#list?' + new URLSearchParams(new FormData(form))); return; }
    if (form.id === 'name-form') {
      $('auth-status').textContent = 'Sending your code…';
      const d = await town.askCode($('made-name').value); auth();
      if (!d.ok) { $('auth-status').textContent = d.error + ' Try again.'; return; }
      $('name-form').hidden = true; $('code-form').hidden = false; $('postbox').href = town.postbox(d.name);
      $('auth-status').textContent = 'Code sent. Check your postbox, then bring the code back here.'; $('digits').focus(); return;
    }
    if (form.id === 'code-form') {
      const d = await town.giveCode($('digits').value);
      if (!d.ok) { $('auth-status').textContent = d.error; return; }
      $('signin').close(); $('session-note').textContent = ''; $('auth-status').textContent = '';
      await load(); status(town.me ? 'You’re in, ' + town.me.name + '. Pick up where you left off.' : 'Your sign-in ended. Your place and details are saved.'); return;
    }
    if (form.id === 'coupon') { await mutate('/cart/coupon', { code: form.elements.code.value }, drawCart, undefined, () => $('coupon')?.requestSubmit()); return; }
    if (form.id === 'checkout') {
      saveDraft(); const button = form.querySelector('button[type=submit]'); button.disabled = true; button.textContent = 'Placing your made-up order…';
      const d = await mutate('/checkout', Object.fromEntries(new FormData(form)), null, undefined, () => $('checkout')?.requestSubmit());
      if (d.stale) return;
      if (d.ok) { try { sessionStorage.removeItem('yantrabazaar.checkout'); } catch {} $('content').textContent = ''; go('#orders?placed=' + encodeURIComponent(d.order.id)); }
      else { button.disabled = false; button.textContent = 'Place made-up order'; }
    }
  });
  appRoot.addEventListener('click', async e => {
    const target = e.composedPath().find(node => node instanceof Element);
    const disabled = target?.closest('a[aria-disabled="true"]');
    if (disabled) { e.preventDefault(); status('Review your bag and accept any changed prices before checkout.'); return; }
    const button = target?.closest('button'); if (!button) return; const key = button.id;
    if (['auth', 'member-signin', 'resume-signin', 'resume-signin-note'].includes(key)) { saveDraft(); showAuth(); return; }
    if (key === 'choose-options') { showOptions(); return; }
    if (key === 'close-variants') { saveOptions(); $('variant-sheet').close(); return; }
    if (key === 'browse-collection') { $('search')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (key === 'close-auth') { $('signin').close(); return; }
    if (key === 'another-code') { $('code-form').hidden = true; $('name-form').hidden = false; $('auth-status').textContent = ''; return; }
    if (key === 'signout' || key === 'signout-all') {
      saveDraft(); const d = await town.signOut(key === 'signout-all');
      if (!d.ok) { $('auth-status').textContent = d.error + ' Try again with Sign out.'; return; }
      $('signin').close(); await load(); return;
    }
    if (key === 'retry') { await retry(); return; }
    if (button.dataset.side && current?.product) { const p = current.product; $('phone-picture').src = image(p, button.dataset.side); $('phone-picture').alt = p.name + ' in ' + (p.selectedColor || 'Ink') + ' ' + button.dataset.side; return; }
    if (key === 'add' && current?.product) {
      if (current.product.selectionRequired) { showOptions(); return; }
      if (current.product.hidden) { showAuth(); return; }
      button.disabled = true;
      const d = await mutate('/cart/add', { id, color: current.product.selectedColor, memory: Number(current.product.selectedMemory), qty: 1 }, null);
      if (d.stale) return;
      button.disabled = false;
      if (d.ok) $('status').innerHTML = 'Your choice is in the bag. <a href="#cart">Open your bag ›</a>'; return;
    }
    if (key === 'wish') {
      const d = await mutate('/wishlist', { id }, null, undefined, () => $('wish')?.click());
      if (d.ok && !d.stale && current?.product) { current.product.wished = d.wished; button.textContent = d.wished ? 'Saved ♡' : 'Wish list ♡'; status(d.wished ? 'Added to your shortlist.' : 'Removed from your wish list.'); } return;
    }
    if (key === 'notify') {
      const d = await mutate('/notify', { id }, null, undefined, () => $('notify')?.click());
      if (d.ok && !d.stale) button.textContent = 'Alert saved'; return;
    }
    if (button.dataset.remove) { await mutate('/cart/update', { key: button.dataset.remove, qty: 0 }, drawCart); return; }
    if (key === 'accept-prices') { await mutate('/cart/accept', {}, drawCart); return; }
    if (button.dataset.cancel) await mutate('/orders/cancel', { id: button.dataset.cancel }, drawOrders);
  });
  window.addEventListener('hashchange', () => { saveDraft(); saveOptions(); if ($('variant-sheet').open) $('variant-sheet').close(); load(); window.scrollTo({ top: 0, behavior: 'auto' }); });
  $('options-form').noValidate = true;
  $('variant-sheet').addEventListener('cancel', saveOptions);
  auth(); load();
  }
  class YantraApp extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() {
      if (this.started) return;
      this.started = true;
      this.shadowRoot.append(document.getElementById('app-shell').content.cloneNode(true));
      boot(this.shadowRoot);
    }
  }
  customElements.define('yantra-app', YantraApp);
})();
