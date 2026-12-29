// Dabba Dash in the browser. Screens are drawn from the JSON API; the address bar says which screen.
(function () {
  'use strict';
  /* where the pages and the server are; without the marks everything is at the root of this address and a cookie keeps the session */
  var self = document.currentScript, BASE = self.getAttribute('data-base') || '', API = self.getAttribute('data-api') || '', POSTBOX = self.getAttribute('data-postbox') || '';
  var KEY = 'dabbadash.session';
  function to(p) { if (!BASE) return p; var cut = p.indexOf('?'), a = cut < 0 ? p : p.slice(0, cut); return BASE + a + (/\/$/.test(a) ? '' : '/') + (cut < 0 ? '' : p.slice(cut)); }
  function here() { var p = location.pathname; if (BASE && p.indexOf(BASE) === 0) p = p.slice(BASE.length); return p.replace(/\/$/, '') || '/'; }
  function orderAt(n) { return BASE ? to('/orders?n=' + encodeURIComponent(n)) : '/orders/' + n; }
  function token(t) { try { if (t === undefined) return localStorage.getItem(KEY) || ''; if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) { return ''; } }
  var view = document.getElementById('view'), sheet = document.getElementById('sheet'), veil = document.getElementById('veil');
  var cartbar = document.getElementById('cartbar'), toastBox = document.getElementById('toast'), areaBtn = document.getElementById('areaBtn');
  var boot = null, cart = null, turn = 0, toastTimer = 0;
  var filters = { veg: '', rating: '', fast: '', offers: '', price: '', sort: 'best' };

  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(p) {
    var a = Math.abs(p), w = String(Math.floor(a / 100));
    if (w.length > 3) w = w.slice(0, -3).replace(/\B(?=(\d\d)+(?!\d))/g, ',') + ',' + w.slice(-3);
    return (p < 0 ? '−₹' : '₹') + w + (a % 100 ? '.' + ('0' + a % 100).slice(-2) : '');
  }
  function api(method, path, body) {
    var headers = body ? { 'content-type': 'application/json' } : {};
    if (API && token()) headers.authorization = 'Bearer ' + token();
    return fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { var fresh = API && r.headers.get('x-session'); if (fresh) token(fresh); return r.json().then(function (d) { d.status = r.status; if (d.signedOut) signedOut(d); return d; }); })
      .catch(function () { return { status: 0, error: 'No connection. Please try again.' }; });
  }
  function toast(text) {
    toastBox.textContent = text; toastBox.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastBox.hidden = true; }, 2000);
  }
  function skeleton(n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="skel tall"></div><div class="skel"></div>'; return s; }
  function vegSign(v) { return '<i class="veg ' + (v ? 'yes' : 'no') + '" aria-label="' + (v ? 'veg' : 'non-veg') + '"></i>'; }

  /* pictures come late: the address is set only when the picture nears the screen */
  var watcher = 'IntersectionObserver' in window ? new IntersectionObserver(function (seen) {
    seen.forEach(function (e) { if (e.isIntersecting) { show(e.target); watcher.unobserve(e.target); } });
  }, { rootMargin: '100px' }) : null;
  function show(img) { img.onload = function () { img.classList.add('in'); }; img.src = img.getAttribute('data-src'); }
  function lazy(root) { Array.prototype.forEach.call(root.querySelectorAll('img[data-src]'), function (i) { if (watcher) watcher.observe(i); else show(i); }); }

  function paint(html) { view.innerHTML = html; lazy(view); }
  function setCart(c) {
    cart = c || null;
    cartbar.hidden = !cart || here() === '/cart' || here() === '/checkout';
    if (cart) cartbar.innerHTML = '<a href="' + to('/cart') + '" data-link><span><b>' + cart.count + ' item' + (cart.count > 1 ? 's' : '') + '</b> · ' + money(cart.total) + '<small>' + esc(cart.restaurant.name) + '</small></span><span>View cart →</span></a>';
    document.body.classList.toggle('hascart', !cartbar.hidden);
  }
  function setArea(a) { boot.area = a; areaBtn.textContent = (a ? a.name : 'Choose area') + ' ▾'; }

  /* ---- sheets ---- */
  function openSheet(html) { sheet.innerHTML = '<button class="x" type="button" data-act="close" aria-label="Close">✕</button>' + html; sheet.hidden = false; veil.hidden = false; lazy(sheet); }
  function closeSheet() { sheet.hidden = true; veil.hidden = true; }
  function areaSheet() {
    openSheet('<h2>Deliver to which area?</h2><div class="areas">' + boot.areas.map(function (a) {
      return '<button type="button" data-act="area" data-id="' + a.id + '">' + esc(a.name) + '</button>';
    }).join('') + '</div>');
  }

  /* ---- home and search ---- */
  function cardHtml(r) {
    return '<a class="card' + (r.open ? '' : ' closed') + '" href="' + to('/r/' + r.id) + '" data-link><div class="cover"><img alt="" data-src="' + BASE + r.image + '">' +
      (r.offer ? '<em class="off">' + esc(r.offer) + '</em>' : '') + (r.promoted ? '<em class="ad">Promoted</em>' : '') + '</div>' +
      '<div class="meta"><div class="line"><h3>' + esc(r.name) + '</h3><b class="rate">' + r.rating.toFixed(1) + ' ★</b></div>' +
      '<p>' + (r.veg ? vegSign(true) + 'Pure veg · ' : '') + esc(r.cuisine) + ' · ₹' + r.priceForTwo / 100 + ' for two</p>' +
      '<p>' + (r.open ? r.minutes + ' min · ' + r.km + ' km · ' + r.ratings + ' ratings' : esc(r.openText)) + '</p>' +
      (r.matches && r.matches.length ? '<p class="has">Has ' + r.matches.map(esc).join(', ') + '</p>' : '') + '</div></a>';
  }
  function chips() {
    var chip = function (k, label) { return '<button type="button" class="chip' + (filters[k] ? ' on' : '') + '" aria-pressed="' + !!filters[k] + '" data-act="filter" data-key="' + k + '">' + label + '</button>'; };
    return '<div class="chips">' + chip('veg', 'Veg only') + chip('rating', 'Rating 4+') + chip('fast', 'Under 30 min') + chip('offers', 'Offers') +
      '<select id="price" aria-label="Price for two"><option value="">Any price</option>' + [300, 500, 800].map(function (p) { return '<option value="' + p + '"' + (filters.price == p ? ' selected' : '') + '>Up to ₹' + p + '</option>'; }).join('') + '</select>' +
      '<select id="sort" aria-label="Sort">' + boot.sorts.map(function (s) { return '<option value="' + s[0] + '"' + (filters.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>';
  }
  function query(extra) {
    var all = Object.assign({}, filters, extra);
    return Object.keys(all).filter(function (k) { return all[k]; }).map(function (k) { return k + '=' + encodeURIComponent(all[k]); }).join('&');
  }
  function loadList(box, q, mine) {
    box.innerHTML = skeleton(3);
    api('GET', '/api/restaurants?' + query({ q: q })).then(function (d) {
      if (mine !== turn || !box.isConnected) return;
      if (d.needArea) { box.innerHTML = '<p class="empty">Choose a delivery area to see who can bring you food.</p><button class="big" type="button" data-act="pickarea">Choose area</button>'; areaSheet(); return; }
      if (d.error) { box.innerHTML = '<p class="empty">' + esc(d.error) + '</p>'; return; }
      box.innerHTML = d.restaurants.length ? '<p class="count">' + d.restaurants.length + ' places</p>' + d.restaurants.map(cardHtml).join('') : '<p class="empty">Nothing matches. Try fewer filters.</p>';
      lazy(box);
    });
  }
  function home() {
    var banner = boot.banner ? '<div class="banner">Secret dabba: use code <b>' + esc(boot.banner.code) + '</b><small>' + esc(boot.banner.words) + '</small></div>' : '';
    paint(banner + chips() + '<div id="list"></div>');
    loadList(document.getElementById('list'), '', turn);
  }
  function search() {
    var q = new URLSearchParams(location.search).get('q') || '';
    paint('<form id="searchForm" class="searchbox"><input id="q" type="search" autocomplete="off" placeholder="Search dishes or restaurants" value="' + esc(q) + '"><button>Go</button></form>' +
      '<ul id="suggest"></ul>' + (q ? chips() : '') + '<div id="list"></div>');
    if (q) loadList(document.getElementById('list'), q, turn);
    else document.getElementById('list').innerHTML = '<p class="empty">Type two letters for suggestions, or press Go.</p>';
  }
  var suggestTimer = 0;
  function suggestNow(value) {
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(function () {
      api('GET', '/api/suggest?q=' + encodeURIComponent(value)).then(function (d) {
        var box = document.getElementById('suggest'), input = document.getElementById('q');
        if (!box || !input || input.value !== value) return;
        box.innerHTML = (d.suggestions || []).map(function (s) {
          return '<li><a data-link href="' + to(s.type === 'restaurant' ? '/r/' + s.id : '/search?q=' + encodeURIComponent(s.text)) + '">' + esc(s.text) + '<small>' + s.type + '</small></a></li>';
        }).join('');
      });
    }, 250);
  }

  /* ---- a restaurant ---- */
  var shown = null;
  function priceHtml(z) { return (z.old > z.price ? '<s>' + money(z.old) + '</s> ' : '') + '<b>' + money(z.price) + '</b>' + (z.deal ? ' <em class="bolt">⚡ ' + z.deal + '% off</em>' : ''); }
  function dishHtml(d, can) {
    return '<article class="dish" data-dish="' + d.id + '"><div class="dtext">' + vegSign(d.veg) + (d.best ? '<em class="tag">Bestseller</em>' : '') + (d.spicy ? '<em class="tag hot">Spicy</em>' : '') +
      '<h3>' + esc(d.name) + '</h3><p>' + (d.sizes.length > 1 ? 'from ' : '') + priceHtml(d.sizes[0]) + '</p><p class="desc">' + esc(d.desc) + (d.bogo ? ' <em class="tag">Pairs offer</em>' : '') + '</p></div>' +
      '<div class="pic"><img alt="" data-src="' + BASE + d.image + '">' + (d.soldOut ? '<span class="sold">Sold out</span>' : can ? '<button type="button" class="add" data-act="add" data-id="' + d.id + '" aria-label="Add ' + esc(d.name) + '">Add +</button>' : '') + '</div></article>';
  }
  function sectionsHtml(d) {
    var can = d.delivers && d.restaurant.open;
    return d.sections.length ? d.sections.map(function (s) { return '<h2>' + esc(s.name) + '</h2>' + s.dishes.map(function (x) { return dishHtml(x, can); }).join(''); }).join('') : '<p class="empty">No dish matches.</p>';
  }
  function restaurant(id) {
    paint(skeleton(4));
    var mine = turn;
    api('GET', '/api/restaurants/' + id).then(function (d) {
      if (mine !== turn) return;
      if (d.error) { paint('<p class="empty">' + esc(d.error) + '</p>'); return; }
      shown = d;
      var r = d.restaurant, f = d.fees;
      paint('<div class="hero"><h1>' + esc(r.name) + '</h1><p><b class="rate">' + r.rating.toFixed(1) + ' ★</b> ' + r.ratings + ' ratings · ' + r.minutes + ' min · ' + r.km + ' km</p>' +
        '<p>' + esc(r.cuisine) + ' · ' + esc(r.openText) + '</p><p>Delivery ' + money(f.delivery) + (f.freeAbove ? ' (free above ' + money(f.freeAbove) + ')' : '') + ' · packing ' + money(f.packing) + ' a dish' +
        (f.busy ? ' · busy-hour fee on' : '') + (f.rain ? ' · rain fee on' : '') + '</p></div>' +
        (!d.delivers ? '<p class="warn">Does not deliver to your area.</p>' : !r.open ? '<p class="warn">' + esc(r.openText) + '</p>' : '') +
        '<div class="searchbox"><input id="menuq" type="search" placeholder="Search in the menu" autocomplete="off"></div>' +
        '<label class="vegtoggle"><input type="checkbox" id="menuveg"> Veg only</label><div id="menu">' + sectionsHtml(d) + '</div>');
    });
  }
  var menuTimer = 0;
  function menuSearch() {
    clearTimeout(menuTimer);
    menuTimer = setTimeout(function () {
      var q = document.getElementById('menuq'), veg = document.getElementById('menuveg'), mine = turn;
      if (!q || !shown) return;
      api('GET', '/api/restaurants/' + shown.restaurant.id + '?q=' + encodeURIComponent(q.value) + (veg.checked ? '&veg=1' : '')).then(function (d) {
        if (mine !== turn || d.error) return;
        shown = d;
        var box = document.getElementById('menu');
        box.innerHTML = sectionsHtml(d); lazy(box);
      });
    }, 250);
  }

  /* ---- the sheet with a dish's options ---- */
  var choosing = null;
  function findDish(id) {
    var out = null;
    shown.sections.forEach(function (s) { s.dishes.forEach(function (d) { if (d.id === id) out = d; }); });
    return out;
  }
  function dishSheet(d) {
    choosing = { dish: d, qty: 1 };
    var html = '<h2>' + esc(d.name) + '</h2><p class="desc">' + esc(d.desc) + '</p>';
    if (d.sizes.length > 1) html += '<fieldset><legend>Size</legend>' + d.sizes.map(function (z, i) {
      return '<label><input type="radio" name="size" value="' + z.id + '"' + (i ? '' : ' checked') + '>' + esc(z.label) + ' <small>' + esc(z.note) + '</small><span>' + priceHtml(z) + '</span></label>';
    }).join('') + '</fieldset>';
    html += d.groups.map(function (g) {
      return '<fieldset><legend>' + esc(g.name) + ' <small>' + (g.required ? 'required' : 'up to ' + g.max) + '</small></legend>' + g.choices.map(function (c) {
        return '<label><input type="' + (g.required ? 'radio' : 'checkbox') + '" name="' + g.id + '" value="' + g.id + ':' + c.id + '" data-price="' + c.price + '">' + esc(c.name) + '<span>' + (c.price ? '+' + money(c.price) : '') + '</span></label>';
      }).join('') + '</fieldset>';
    }).join('');
    html += '<p id="sheeterr" class="err" role="alert"></p><div class="sheetfoot"><div class="stepper"><button type="button" data-act="less" aria-label="Less">−</button><b id="qty">1</b><button type="button" data-act="more" aria-label="More">+</button></div>' +
      '<button type="button" class="big" data-act="confirm" id="confirm">Add</button></div>';
    openSheet(html);
    sheetTotal();
  }
  function chosen() {
    var d = choosing.dish, size = d.sizes[0];
    var radio = sheet.querySelector('input[name=size]:checked');
    if (radio) d.sizes.forEach(function (z) { if (z.id === radio.value) size = z; });
    var extras = [], extra = 0;
    Array.prototype.forEach.call(sheet.querySelectorAll('input[data-price]:checked'), function (i) { extras.push(i.value); extra += +i.getAttribute('data-price'); });
    return { size: size.id, extras: extras, price: (size.price + extra) * choosing.qty };
  }
  function sheetTotal() {
    var b = document.getElementById('confirm');
    if (!b) return;
    document.getElementById('qty').textContent = choosing.qty;
    b.textContent = 'Add · ' + money(chosen().price);
  }
  function add(body) {
    api('POST', '/api/cart', body).then(function (d) {
      if (d.conflict) {
        openSheet('<h2>Start a new cart?</h2><p>' + esc(d.error) + '</p><button type="button" class="big" data-act="replace">Yes, start a new one</button><button type="button" class="ghost" data-act="close">No, keep my cart</button>');
        choosing = { body: body };
        return;
      }
      if (d.needArea) { areaSheet(); return; }
      if (d.error) {
        var e = document.getElementById('sheeterr');
        if (e && !sheet.hidden) e.textContent = d.error; else toast(d.error);
        return;
      }
      closeSheet(); setCart(d.cart); toast('Added to cart');
    });
  }

  /* ---- cart ---- */
  function billHtml(lines) { return '<table class="bill">' + lines.map(function (l) { return '<tr class="' + l.key + '"><th>' + esc(l.label) + '</th><td>' + money(l.amount) + '</td></tr>'; }).join('') + '</table>'; }
  function couponsHtml(list, canApply) {
    return list.map(function (c) {
      return '<div class="coupon"><div class="line"><b class="code">' + c.code + '</b>' + (canApply ? '<button type="button" data-act="coupon" data-code="' + c.code + '"' + (c.applied ? ' disabled' : '') + '>' + (c.applied ? 'Applied' : 'Apply') + '</button>' : '') + '</div>' +
        '<p>' + esc(c.words) + '</p>' + (c.auto ? '<em class="tag">Applies by itself</em> ' : '') + (c.left !== null ? '<em class="tag hot">' + (c.left ? 'Only ' + c.left + ' left' : 'All gone') + '</em>' : '') + (c.refusal ? '<p class="err">' + esc(c.refusal) + '</p>' : '') + '</div>';
    }).join('') || '<p class="empty">No coupons right now.</p>';
  }
  var couponError = '';
  function drawCart() {
    if (!cart) { paint('<h1>Your cart</h1><p class="empty">Your cart is empty.</p><a class="big" href="' + to('/') + '" data-link>Find food</a>'); return; }
    paint('<h1>Your cart</h1><p>From <a href="' + to('/r/' + cart.restaurant.id) + '" data-link>' + esc(cart.restaurant.name) + '</a> · about ' + cart.minutes + ' min</p>' +
      cart.blocked.map(function (b) { return '<p class="warn">' + esc(b) + '</p>'; }).join('') +
      '<div class="box">' + cart.lines.map(function (l) {
        return '<div class="cline"><div>' + vegSign(l.veg) + '<b>' + esc(l.name) + '</b><small>' + esc(l.label) + (l.label ? ' · ' : '') + money(l.unit) + ' each' + (l.soldOut ? ' · sold out' : '') + '</small></div>' +
          '<div class="stepper"><button type="button" data-act="qty" data-line="' + l.index + '" data-qty="' + (l.qty - 1) + '" aria-label="One less ' + esc(l.name) + '">−</button><b>' + l.qty + '</b><button type="button" data-act="qty" data-line="' + l.index + '" data-qty="' + (l.qty + 1) + '" aria-label="One more ' + esc(l.name) + '">+</button></div><span>' + money(l.amount) + '</span></div>';
      }).join('') + '<input id="note" maxlength="200" placeholder="Note for the kitchen" value="' + esc(cart.note) + '"></div>' +
      '<div class="box"><h2>Coupon</h2><form id="couponForm" class="searchbox"><input id="code" placeholder="Enter code" autocomplete="off" autocapitalize="characters"><button>Apply</button></form>' +
      '<p class="err" role="alert">' + esc(couponError || cart.couponProblem) + '</p>' +
      (cart.coupon ? '<p class="ok"><b>' + cart.coupon + '</b> ' + (cart.automatic ? 'applied by itself' : 'applied') + ', you save ' + money(cart.discount) + '</p>' : '') +
      (cart.typedCoupon ? '<button type="button" class="ghost" data-act="uncoupon">Remove ' + esc(cart.typedCoupon) + '</button>' : '') +
      '<button type="button" class="ghost" data-act="coupons">See all coupons</button></div>' +
      '<div class="box"><h2>Bill</h2>' + billHtml(cart.bill) + '</div>' +
      (cart.blocked.length ? '' : '<a class="big" href="' + to('/checkout') + '" data-link>Checkout · ' + money(cart.total) + '</a>'));
  }
  function cartScreen() {
    paint(skeleton(3));
    var mine = turn;
    api('GET', '/api/cart').then(function (d) { if (mine === turn) { setCart(d.cart); drawCart(); } });
  }
  function cartChanged(d) {
    if (d.cart !== undefined) setCart(d.cart);
    if (here() === '/cart') drawCart();
  }
  function applyCode(code) {
    api('POST', '/api/coupon', { code: code }).then(function (d) {
      couponError = d.error || '';
      closeSheet(); cartChanged(d);
      if (!d.error) toast('Coupon applied');
    });
  }

  /* ---- checkout and orders ---- */
  function checkout() {
    paint(skeleton(3));
    var mine = turn;
    api('GET', '/api/checkout').then(function (d) {
      if (mine !== turn) return;
      setCart(d.cart);
      if (d.needSignIn) { paint('<p class="empty">' + esc(d.error) + '</p><button class="big" type="button" data-act="signin">Sign in</button>'); return; }
      if (!d.cart) { go(to('/cart'), true); return; }
      var radios = function (name, items, first) { return items.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === first ? ' checked' : '') + '>' + esc(o[1]) + '</label>'; }).join(''); };
      paint('<h1>Checkout</h1>' + (d.changes.length ? '<div class="warn changed"><b>Since you filled your cart, things changed:</b><ul>' + d.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' : '') +
        d.cart.blocked.map(function (b) { return '<p class="warn">' + esc(b) + '</p>'; }).join('') +
        '<form id="orderForm" data-total="' + d.cart.total + '"><fieldset><legend>Deliver to</legend>' + radios('address', d.addresses.map(function (a) { return [a.id, a.label + ': ' + a.line]; }), 'a1') + '</fieldset>' +
        '<fieldset><legend>When</legend>' + radios('slot', d.slots.map(function (s) { return [s.id, s.label]; }), 'now') + '</fieldset>' +
        '<fieldset class="tips"><legend>Tip</legend>' + radios('tip', d.tips.map(function (t) { return [String(t), t ? money(t) : 'None']; }), '0') + '</fieldset>' +
        '<div class="box"><h2>' + esc(d.cart.restaurant.name) + '</h2><p>' + d.cart.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + '</p>' + billHtml(d.cart.bill) + '<p class="desc">A tip is added on top. Cash on delivery (test).</p></div>' +
        '<p id="ordererr" class="err" role="alert"></p>' + (d.cart.blocked.length ? '<a class="big" href="' + to('/cart') + '" data-link>Back to cart</a>' : '<button class="big">Place order · ' + money(d.cart.total) + '</button>') + '</form>');
    });
  }
  function placeOrder(form) {
    var f = new FormData(form), button = form.querySelector('button.big');
    button.disabled = true;
    api('POST', '/api/orders', { total: +form.getAttribute('data-total'), address: f.get('address'), slot: f.get('slot'), tip: +f.get('tip') }).then(function (d) {
      if (d.needSignIn) { button.disabled = false; signSheet(function () { checkout(); }); return; }
      if (d.error) { toast(d.error); if (d.changed) checkout(); else button.disabled = false; return; }
      setCart(null); go(orderAt(d.number));
    });
  }
  function stepsHtml(o) {
    return '<ol class="steps">' + o.steps.map(function (s, i) { return '<li class="' + (i < o.status.step ? 'done' : i === o.status.step ? 'now' : '') + '">' + s + '</li>'; }).join('') + '</ol>';
  }
  function orderScreen(number) {
    paint(skeleton(2));
    var mine = turn;
    var draw = function () {
      api('GET', '/api/orders/' + encodeURIComponent(number)).then(function (d) {
        if (mine !== turn) return;
        if (d.error) { paint('<p class="empty">' + esc(d.error) + '</p>'); return; }
        var o = d.order;
        paint('<h1>Order ' + o.number + '</h1><p class="notice">' + o.notice + '</p>' + stepsHtml(o) +
          '<p>' + (o.status.step === 3 ? 'Delivered at ' + o.status.eta : 'Expected by ' + o.status.eta + ' · about ' + o.status.left + ' min') + '</p><button type="button" class="ghost" data-act="refresh">Refresh status</button>' +
          '<div class="box"><h2>' + esc(o.restaurant) + '</h2>' + o.lines.map(function (l) { return '<div class="line"><span>' + l.qty + ' × ' + esc(l.name) + (l.label ? ' <small>' + esc(l.label) + '</small>' : '') + '</span><span>' + money(l.amount) + '</span></div>'; }).join('') +
          billHtml(o.bill) + (o.tip ? '<p>Tip ' + money(o.tip) + ' · in all ' + money(o.paid) + '</p>' : '') + '<p class="desc">' + esc(o.address) + ' · ' + esc(o.slot) + ' · placed ' + esc(o.placedAt) + '</p></div>');
      });
    };
    draw();
  }
  function orders() {
    paint(skeleton(2));
    var mine = turn;
    api('GET', '/api/orders').then(function (d) {
      if (mine !== turn) return;
      if (d.needSignIn || (boot.signIn && !boot.me)) { paint('<h1>My orders</h1><p class="empty">Sign in to see your orders.</p><button class="big" type="button" data-act="signin">Sign in</button>'); return; }
      paint('<h1>My orders</h1>' + ((d.orders || []).map(function (o) {
        return '<a class="box order" data-link href="' + orderAt(o.number) + '"><div class="line"><b>' + esc(o.restaurant) + '</b><span>' + money(o.paid) + '</span></div><p>' + o.number + ' · ' + esc(o.placedAt) + ' · ' + o.status.state + '</p></a>';
      }).join('') || '<p class="empty">No orders yet.</p>'));
    });
  }
  function offers() {
    paint(skeleton(3));
    var mine = turn;
    api('GET', '/api/offers').then(function (d) {
      if (mine !== turn) return;
      paint('<h1>Offers</h1><h2>⚡ Lightning deals until ' + d.until + '</h2>' + (d.deals.map(function (x) {
        return '<a class="box deal" data-link href="' + to('/r/' + x.restaurantId) + '"><b>' + x.pct + '% off</b> ' + esc(x.dish) + '<small>' + esc(x.restaurant) + '</small></a>';
      }).join('') || '<p class="empty">None just now.</p>') + '<h2>Coupons</h2><p class="desc">They change at 11:00, 14:00, 18:00 and 21:00.</p>' + couponsHtml(d.coupons, !!cart));
    });
  }

  /* ---- the account: a made-up name, and a code from the postbox ---- */
  var meBtn = document.getElementById('meBtn'), signing = {};
  function setMe(me) { boot.me = me; meBtn.textContent = me ? me.name.charAt(0).toUpperCase() : 'Sign in'; meBtn.className = me ? 'in' : ''; meBtn.setAttribute('aria-label', me ? 'Account of ' + me.name : 'Sign in'); }
  function signedOut(d) { if (boot && boot.me) { setMe(null); setCart(null); toast(d.error); } }
  function signSheet(then) {
    signing = { then: then };
    openSheet('<h2>Sign in</h2><p class="desc">This is a made-up shop, so take a made-up name. There is no password: a code comes to the postbox of that name.</p>' +
      '<form id="nameForm"><label class="field">Name<input id="signName" name="username" autocomplete="username" autocapitalize="none" maxlength="24" required></label><p id="signErr" class="err" role="alert"></p><button class="big">Send me a code</button></form>');
    document.getElementById('signName').focus();
  }
  function sendName(again) {
    var name = again || document.getElementById('signName').value;
    api('POST', '/api/signin', { name: name }).then(function (d) {
      if (d.error && !d.sent) { document.getElementById('signErr').textContent = d.error; return; }
      signing.name = d.name || name;
      openSheet('<h2>' + (d.known ? 'Welcome back' : 'Almost there') + '</h2><p>We sent a code to the postbox of <b>' + esc(signing.name) + '</b>.' + (POSTBOX ? ' <a href="' + esc(POSTBOX) + '?for=' + encodeURIComponent(signing.name) + '" target="_blank" rel="opener">Open the postbox</a>' : '') + '</p>' +
        '<form id="codeForm"><label class="field">Code<input id="signCode" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label><p id="signErr" class="err" role="alert">' + esc(d.error || '') + '</p><button class="big">Sign in</button></form>' +
        '<button type="button" class="ghost" data-act="newcode">Send a new code</button>');
      document.getElementById('signCode').focus();
    });
  }
  function sendCode() {
    api('POST', '/api/code', { code: document.getElementById('signCode').value }).then(function (d) {
      if (d.error || !d.me) { document.getElementById('signErr').textContent = d.error || 'You were signed out again at once.'; return; }
      setMe(d.me); setArea(d.area); setCart(d.cart); closeSheet(); toast((d.fresh ? 'Welcome, ' : 'Welcome back, ') + d.me.name);
      if (signing.then) signing.then();
    });
  }
  function meSheet() {
    if (!boot.me) { signSheet(route); return; }
    api('GET', '/api/me').then(function (d) {
      if (!d.me) { if (d.error && !d.signedOut) toast(d.error); return; }
      openSheet('<h2>' + esc(d.me.name) + '</h2><p>Customer since ' + esc(d.me.since) + '</p><p>Orders: ' + d.me.orders + '</p><p class="desc">Signed in here until ' + esc(d.me.until) + '.</p>' +
        '<button type="button" class="ghost" data-act="signout">Sign out</button><button type="button" class="ghost" data-act="signoutall">Sign out on all devices</button>');
    });
  }

  /* ---- which screen ---- */
  function route() {
    turn++;
    closeSheet(); couponError = '';
    if (here() !== '/cart' && !toastBox.hidden && /coupon/i.test(toastBox.textContent)) toastBox.hidden = true;
    var parts = here().split('/').filter(Boolean), number = parts[1] || new URLSearchParams(location.search).get('n');
    setCart(cart);
    Array.prototype.forEach.call(document.querySelectorAll('#tabs a'), function (a) { a.classList.toggle('on', a.getAttribute('href') === to('/' + (parts[0] || ''))); });
    window.scrollTo(0, 0);
    if (!parts.length) home();
    else if (parts[0] === 'search') search();
    else if (parts[0] === 'r') restaurant(parts[1]);
    else if (parts[0] === 'cart') cartScreen();
    else if (parts[0] === 'checkout') checkout();
    else if (parts[0] === 'orders') { if (number) orderScreen(number); else orders(); }
    else if (parts[0] === 'offers') offers();
    else paint('<p class="empty">There is no such page.</p><a class="big" href="' + to('/') + '" data-link>Home</a>');
  }
  function go(path, replace) { history[replace ? 'replaceState' : 'pushState'](null, '', path); route(); }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[data-link]');
    if (link) { e.preventDefault(); go(link.getAttribute('href')); return; }
    if (e.target === veil) { closeSheet(); return; }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'close') closeSheet();
    else if (act === 'pickarea') areaSheet();
    else if (act === 'area') api('POST', '/api/area', { area: b.getAttribute('data-id') }).then(function (d) { if (d.error) return toast(d.error); setArea(d.area); setCart(d.cart); closeSheet(); route(); });
    else if (act === 'filter') { var k = b.getAttribute('data-key'); filters[k] = filters[k] ? '' : '1'; route(); }
    else if (act === 'add') { var d = findDish(b.getAttribute('data-id')); if (d.sizes.length > 1 || d.groups.length) dishSheet(d); else add({ listing: shown.restaurant.id, dish: d.id, size: d.sizes[0].id, qty: 1 }); }
    else if (act === 'less' || act === 'more') { choosing.qty = Math.max(1, Math.min(20, choosing.qty + (act === 'more' ? 1 : -1))); sheetTotal(); }
    else if (act === 'confirm') { var c = chosen(); add({ listing: shown.restaurant.id, dish: choosing.dish.id, size: c.size, extras: c.extras, qty: choosing.qty }); }
    else if (act === 'replace') { var body = choosing.body; body.replace = true; closeSheet(); add(body); }
    else if (act === 'qty') api('POST', '/api/cart/line', { line: +b.getAttribute('data-line'), qty: +b.getAttribute('data-qty') }).then(function (d) { if (d.error) toast(d.error); cartChanged(d); });
    else if (act === 'coupons') api('GET', '/api/coupons').then(function (d) { openSheet('<h2>Coupons</h2>' + couponsHtml(d.coupons, true)); });
    else if (act === 'coupon') applyCode(b.getAttribute('data-code'));
    else if (act === 'uncoupon') api('DELETE', '/api/coupon').then(function (d) { couponError = ''; cartChanged(d); });
    else if (act === 'refresh') route();
    else if (act === 'signin') signSheet(route);
    else if (act === 'newcode') sendName(signing.name);
    else if (act === 'signout' || act === 'signoutall') api('POST', '/api/signout', { everywhere: act === 'signoutall' }).then(function (d) { if (d.error) return toast(d.error); setMe(null); setCart(null); closeSheet(); toast('Signed out'); route(); });
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.target.id === 'searchForm') go(to('/search?q=' + encodeURIComponent(document.getElementById('q').value.trim())));
    else if (e.target.id === 'couponForm') applyCode(document.getElementById('code').value);
    else if (e.target.id === 'orderForm') placeOrder(e.target);
    else if (e.target.id === 'nameForm') sendName();
    else if (e.target.id === 'codeForm') sendCode();
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') suggestNow(e.target.value);
    else if (e.target.id === 'menuq') menuSearch();
    else if (sheet.contains(e.target) && choosing && choosing.dish) sheetTotal();
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'menuveg') menuSearch();
    else if (e.target.id === 'sort' || e.target.id === 'price') { filters[e.target.id] = e.target.value; route(); }
    else if (e.target.id === 'note') api('POST', '/api/cart/note', { note: e.target.value }).then(function (d) { if (d.cart !== undefined) setCart(d.cart); });
    else if (sheet.contains(e.target) && choosing && choosing.dish) sheetTotal();
  });
  areaBtn.addEventListener('click', areaSheet);
  meBtn.addEventListener('click', meSheet);
  window.addEventListener('popstate', route);

  api('GET', '/api/boot').then(function (d) {
    if (d.error) { paint('<p class="empty">' + esc(d.error) + '</p>'); return; }
    boot = d; setMe(d.me); setArea(d.area); cart = d.cart; route();
    if (!d.area) areaSheet();
  });
})();
