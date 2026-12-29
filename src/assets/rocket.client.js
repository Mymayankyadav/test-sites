// Rasoi Rocket in the browser. The screen is named in the hash; everything comes from POST /graph.
(function () {
  'use strict';
  var stage = document.getElementById('stage'), layer = document.getElementById('layer'), noteBox = document.getElementById('note');
  var cookieBar = document.getElementById('cookies'), where = document.getElementById('where');
  var boot = null, cart = null, turn = 0, noteTimer = 0, skew = 0, endsAt = 0, after = null, loading = false, watcher = null;
  var filters = { q: '', veg: '', rating: '', fast: '', offers: '', sort: 'best' };

  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(p) {
    var a = Math.abs(p), w = String(Math.floor(a / 100));
    if (w.length > 3) w = w.slice(0, -3).replace(/\B(?=(\d\d)+(?!\d))/g, ',') + ',' + w.slice(-3);
    return (p < 0 ? '−₹' : '₹') + w + (a % 100 ? '.' + ('0' + a % 100).slice(-2) : '');
  }
  function gql(name, vars) {
    return fetch('/graph', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: name, vars: vars || {} }) })
      .then(function (r) { return r.json(); })
      .catch(function () { return { errors: [{ message: 'Lost contact. Try again.', code: 'NETWORK' }] }; });
  }
  function firstError(r) { return r.errors ? r.errors[0] : null; }
  function note(text) {
    noteBox.textContent = text; noteBox.hidden = false;
    clearTimeout(noteTimer); noteTimer = setTimeout(function () { noteBox.hidden = true; }, 2200);
  }
  function setCart(c) { cart = c || null; document.getElementById('count').textContent = cart ? cart.count : ''; }
  function setClock(c) { if (c) { skew = c.serverNow - Date.now(); endsAt = c.dealsEndAt; tick(); } }
  function tick() {
    var left = Math.max(0, Math.round((endsAt - (Date.now() + skew)) / 1000));
    var text = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
    Array.prototype.forEach.call(document.querySelectorAll('.countdown'), function (e) { e.textContent = text; });
  }
  setInterval(tick, 1000);
  function cookie(name) { return new RegExp('(?:^|; )' + name + '=1').test(document.cookie); }
  function keep(name) { document.cookie = name + '=1; path=/; max-age=2592000; samesite=lax'; }
  function areaName() { var n = ''; boot.areas.forEach(function (a) { if (a.id === boot.area) n = a.name; }); return n; }
  function showWhere() { where.textContent = boot.area ? '📍 ' + areaName() : '📍 Set delivery area'; }

  /* ---- layers: the app advert and the area chooser ---- */
  function openLayer(html, kind) { layer.innerHTML = html; layer.className = kind; layer.hidden = false; }
  function closeLayer() { layer.hidden = true; layer.innerHTML = ''; }
  function appLayer() {
    openLayer('<div class="card app"><div class="x" data-act="noapp">✕</div><div class="ship">🚀</div><h2>Get our app</h2><p>Faster lift-off, deals that never wait. (There is no app: this is a test shop.)</p>' +
      '<div class="solid" role="button" data-act="getapp">Install</div><div class="plain" data-act="noapp">Continue in browser</div></div>', 'full');
  }
  function areaLayer() {
    openLayer('<div class="card"><div class="x" data-act="closelayer">✕</div><h2>Where do we land?</h2><p>Prices and times depend on the area.</p><div class="areas">' +
      boot.areas.map(function (a) { return '<div class="area" role="button" tabindex="0" data-act="area" data-id="' + a.id + '">' + esc(a.name) + '</div>'; }).join('') + '</div></div>', 'sheet');
  }

  /* ---- explore: the endless list ---- */
  function cardHtml(r) {
    return '<div class="place' + (r.open ? '' : ' closed') + '" data-go="#/r/' + r.id + '"><div class="art">' + r.art + (r.offer ? '<span class="tag">' + esc(r.offer) + '</span>' : '') + (r.promoted ? '<span class="ad">Promoted</span>' : '') + '</div>' +
      '<div class="info"><h3>' + esc(r.name) + '</h3><span class="stars">★ ' + r.rating.toFixed(1) + ' <small>(' + r.ratings + ')</small></span>' +
      '<p>' + (r.veg ? '<i class="veg"></i>Pure veg · ' : '') + esc(r.cuisine) + (r.minutes ? ' · ' + r.minutes + ' min · ' + r.km + ' km' : '') + (r.priceForTwo ? ' · ₹' + r.priceForTwo / 100 + ' for two' : '') + '</p>' +
      (r.open ? '' : '<p class="shut">' + esc(r.openText) + '</p>') + (r.matches && r.matches.length ? '<p class="has">On the menu: ' + r.matches.map(esc).join(', ') + '</p>' : '') + '</div></div>';
  }
  function chip(k, label) { return '<div class="chip' + (filters[k] ? ' on' : '') + '" data-act="filter" data-key="' + k + '">' + label + '</div>'; }
  function explore() {
    stage.innerHTML = (boot.banner ? '<div class="banner">SECRET BOOSTER <b>' + esc(boot.banner.code) + '</b><small>' + esc(boot.banner.words) + '</small></div>' : '') +
      '<div class="flash" data-go="#/deals">⚡ Lightning deals end in <b class="countdown">–</b></div>' +
      '<form id="find"><input id="q" type="search" placeholder="Hunt a dish or a kitchen" autocomplete="off" value="' + esc(filters.q) + '"></form>' +
      '<div class="chips">' + chip('veg', 'Veg') + chip('rating', '4★ up') + chip('fast', '< 30 min') + chip('offers', 'Offers') +
      '<select id="sort" aria-label="Sort">' + boot.sorts.map(function (s) { return '<option value="' + s[0] + '"' + (filters.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>' +
      (boot.area ? '' : '<div class="needarea" role="button" data-act="pickarea">Set your delivery area to see prices and times →</div>') +
      '<div id="feed"></div><div id="more" class="spin">Loading…</div>';
    after = 0; loading = false;
    if (watcher) watcher.disconnect();
    watcher = new IntersectionObserver(function (seen) { if (seen[0].isIntersecting) more(); }, { rootMargin: '60px' });
    watcher.observe(document.getElementById('more'));
    tick();
  }
  function more() {
    if (loading || after === null) return;
    loading = true;
    var mine = turn, vars = { after: after };
    Object.keys(filters).forEach(function (k) { if (filters[k]) vars[k] = filters[k]; });
    gql('Feed', vars).then(function (r) {
      var feed = document.getElementById('feed'), tail = document.getElementById('more');
      if (mine !== turn || !feed) return;
      loading = false;
      if (firstError(r)) { tail.textContent = firstError(r).message; return; }
      setClock(r.data.clock);
      feed.insertAdjacentHTML('beforeend', r.data.nodes.map(cardHtml).join(''));
      after = r.data.next;
      if (after === null) { tail.className = 'end'; tail.textContent = r.data.total ? 'That is all ' + r.data.total + ' of them.' : 'Nothing out there. Try fewer filters.'; }
      else if (tail.getBoundingClientRect().top < innerHeight + 60) more();
    });
  }

  /* ---- a kitchen ---- */
  var shown = null, open = null;
  function priceHtml(z) { return z.price === null ? '<span class="hidden-price">set area for price</span>' : (z.old > z.price ? '<s>' + money(z.old) + '</s> ' : '') + '<b>' + money(z.price) + '</b>' + (z.deal ? ' <em>⚡' + z.deal + '%</em>' : ''); }
  function panelHtml(d) {
    var html = '';
    if (d.sizes.length > 1) html += '<div class="group"><h4>Size</h4>' + d.sizes.map(function (z, i) { return '<div class="opt' + (i ? '' : ' on') + '" data-act="size" data-id="' + z.id + '">' + esc(z.label) + ' · ' + esc(z.note) + ' ' + priceHtml(z) + '</div>'; }).join('') + '</div>';
    html += d.groups.map(function (g) {
      return '<div class="group" data-group="' + g.id + '" data-one="' + (g.required ? 1 : '') + '" data-max="' + g.max + '"><h4>' + esc(g.name) + ' <small>' + (g.required ? 'pick one' : 'up to ' + g.max) + '</small></h4>' +
        g.choices.map(function (c) { return '<div class="opt" data-act="opt" data-id="' + g.id + ':' + c.id + '" data-price="' + c.price + '">' + esc(c.name) + (c.price ? ' <b>+' + money(c.price) + '</b>' : '') + '</div>'; }).join('') + '</div>';
    }).join('');
    return html + '<p class="err" role="alert"></p><div class="addline"><div class="qty"><div data-act="less">−</div><b>1</b><div data-act="more">+</div></div><div class="solid" role="button" data-act="confirm">Load into cart</div></div>';
  }
  function dishHtml(d, can) {
    return '<div class="dish" id="dish-' + d.id + '" data-dish="' + d.id + '"><div class="row"><div class="pic">' + d.picture + '</div><div class="txt"><h4>' + (d.veg ? '<i class="veg"></i>' : '<i class="veg non"></i>') + esc(d.name) + '</h4>' +
      '<p>' + (d.sizes.length > 1 ? 'from ' : '') + priceHtml(d.sizes[0]) + '</p><p class="dim">' + esc(d.desc) + (d.best ? ' · Bestseller' : '') + (d.spicy ? ' · Spicy' : '') + (d.bogo ? ' · Pairs offer' : '') + '</p></div>' +
      (d.soldOut ? '<span class="gone">Sold out</span>' : can ? '<div class="plus" data-act="plus">+</div>' : '') + '</div><div class="panel" hidden></div></div>';
  }
  function menuHtml(data) {
    var can = data.delivers && data.restaurant.open;
    return data.sections.length ? data.sections.map(function (s) { return '<h2>' + esc(s.name) + '</h2>' + s.dishes.map(function (d) { return dishHtml(d, can); }).join(''); }).join('') : '<p class="end">No dish matches.</p>';
  }
  function kitchen(id) {
    stage.innerHTML = '<div class="spin">Fetching the menu…</div>';
    var mine = turn;
    gql('Restaurant', { id: id }).then(function (r) {
      if (mine !== turn) return;
      if (firstError(r)) { stage.innerHTML = '<p class="end">' + esc(firstError(r).message) + '</p>'; return; }
      var d = r.data, k = d.restaurant, f = d.fees;
      shown = d; open = null;
      stage.innerHTML = '<div class="back" data-go="#/">← All kitchens</div><h1>' + esc(k.name) + '</h1><p><span class="stars">★ ' + k.rating.toFixed(1) + '</span> (' + k.ratings + ') · ' + esc(k.cuisine) + (k.minutes ? ' · ' + k.minutes + ' min · ' + k.km + ' km' : '') + '</p><p class="dim">' + esc(k.openText) +
        (f ? ' · delivery ' + money(f.delivery) + (f.freeAbove ? ', free above ' + money(f.freeAbove) : '') + ' · packing ' + money(f.packing) + ' a dish' + (f.busy ? ' · surge fee on' : '') + (f.rain ? ' · rain fee on' : '') : '') + '</p>' +
        (!d.hasArea ? '<div class="needarea" role="button" data-act="pickarea">Set your delivery area to see prices →</div>' : !d.delivers ? '<p class="warn">Out of range for ' + esc(areaName()) + '.</p>' : !k.open ? '<p class="warn">' + esc(k.openText) + '</p>' : '') +
        '<form id="menufind"><input id="mq" type="search" placeholder="Search this menu" autocomplete="off"></form><div id="menu">' + menuHtml(d) + '</div>';
      setClock(d.clock);
    });
  }
  var menuTimer = 0;
  function menuSearch(value) {
    clearTimeout(menuTimer);
    menuTimer = setTimeout(function () {
      var mine = turn;
      if (!shown) return;
      gql('Restaurant', { id: shown.restaurant.id, q: value }).then(function (r) {
        if (mine !== turn || firstError(r)) return;
        shown = r.data; open = null;
        document.getElementById('menu').innerHTML = menuHtml(r.data);
      });
    }, 250);
  }
  function findDish(id) {
    var out = null;
    shown.sections.forEach(function (s) { s.dishes.forEach(function (d) { if (d.id === id) out = d; }); });
    return out;
  }
  function togglePanel(row) {
    var d = findDish(row.getAttribute('data-dish')), panel = row.querySelector('.panel');
    if (!boot.area) { areaLayer(); return; }
    if (d.sizes.length === 1 && !d.groups.length) { send({ listing: shown.restaurant.id, dish: d.id, size: d.sizes[0].id, qty: 1 }); return; }
    if (!panel.hidden) { panel.hidden = true; return; }
    Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) { p.hidden = true; p.innerHTML = ''; });
    open = d; panel.innerHTML = panelHtml(d); panel.hidden = false;
  }
  function toggleOption(el) {
    var group = el.parentNode;
    if (group.getAttribute('data-one')) Array.prototype.forEach.call(group.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === el); });
    else if (el.classList.contains('on')) el.classList.remove('on');
    else if (group.querySelectorAll('.opt.on').length < +group.getAttribute('data-max')) el.classList.add('on');
    else note('Only ' + group.getAttribute('data-max') + ' here.');
  }
  function send(vars) {
    gql('CartAdd', vars).then(function (r) {
      var e = firstError(r);
      if (e && e.code === 'CART_CONFLICT') {
        openLayer('<div class="card"><h2>Ditch the old cart?</h2><p>' + esc(e.message) + '</p><div class="solid" role="button" data-act="replace">Start a new one</div><div class="plain" role="button" data-act="closelayer">Keep my cart</div></div>', 'sheet');
        layer.pending = vars;
        return;
      }
      if (e && e.code === 'NEED_AREA') { areaLayer(); return; }
      if (e) { var box = stage.querySelector('.panel:not([hidden]) .err'); if (box) box.textContent = e.message; else note(e.message); return; }
      setCart(r.data.cart); closeLayer();
      Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) { p.hidden = true; p.innerHTML = ''; });
      note('Loaded into cart');
    });
  }

  /* ---- cart and checkout ---- */
  var couponError = '';
  function billHtml(lines) { return '<div class="bill">' + lines.map(function (l) { return '<div class="' + l.key + '"><span>' + esc(l.label) + '</span><span>' + money(l.amount) + '</span></div>'; }).join('') + '</div>'; }
  function couponsHtml(list) {
    return list.map(function (c) {
      return '<div class="coupon"><b>' + c.code + '</b>' + (cart ? '<div class="use' + (c.applied ? ' on' : '') + '" role="button" data-act="coupon" data-code="' + c.code + '">' + (c.applied ? 'Applied' : 'Use') + '</div>' : '') +
        '<p>' + esc(c.words) + (c.auto ? ' Applies by itself.' : '') + '</p>' + (c.left !== null ? '<p class="hot">' + (c.left ? 'Only ' + c.left + ' left!' : 'All gone') + '</p>' : '') + (c.refusal ? '<p class="err">' + esc(c.refusal) + '</p>' : '') + '</div>';
    }).join('') || '<p class="end">No coupons now.</p>';
  }
  function drawCart() {
    if (!cart) { stage.innerHTML = '<h1>Cart</h1><p class="end">Nothing on board yet.</p><div class="solid" role="button" data-go="#/">Explore kitchens</div>'; return; }
    stage.innerHTML = '<h1>Cart</h1><p>From <b data-go="#/r/' + cart.restaurant.id + '" class="linkish">' + esc(cart.restaurant.name) + '</b> · ' + cart.minutes + ' min</p>' +
      cart.blocked.map(function (b) { return '<p class="warn">' + esc(b) + '</p>'; }).join('') +
      '<div class="box">' + cart.lines.map(function (l) {
        return '<div class="cline"><div class="what"><b>' + esc(l.name) + '</b><small>' + esc(l.label) + (l.label ? ' · ' : '') + money(l.unit) + ' each' + (l.soldOut ? ' · SOLD OUT' : '') + '</small></div>' +
          '<div class="qty"><div role="button" aria-label="One less ' + esc(l.name) + '" data-act="qty" data-line="' + l.index + '" data-qty="' + (l.qty - 1) + '">−</div><b>' + l.qty + '</b><div role="button" aria-label="One more ' + esc(l.name) + '" data-act="qty" data-line="' + l.index + '" data-qty="' + (l.qty + 1) + '">+</div></div><span>' + money(l.amount) + '</span></div>';
      }).join('') + '<input id="knote" maxlength="200" placeholder="Note for the kitchen" value="' + esc(cart.note) + '"></div>' +
      '<div class="box"><h2>Boosters</h2><form id="couponform"><input id="code" placeholder="Got a code?" autocomplete="off"><div class="use" role="button" data-act="typed">Apply</div></form>' +
      '<p class="err" role="alert">' + esc(couponError || cart.couponProblem) + '</p>' +
      (cart.coupon ? '<p class="good"><b>' + cart.coupon + '</b> ' + (cart.automatic ? 'applied by itself' : 'applied') + ' · you save ' + money(cart.discount) + '</p>' : '') +
      (cart.typedCoupon ? '<div class="plain" data-act="uncoupon">Remove ' + esc(cart.typedCoupon) + '</div>' : '') +
      '<div class="plain" role="button" data-act="allcoupons">View all boosters ▾</div><div id="boosters"></div></div>' +
      '<div class="box"><h2>Flight bill</h2>' + billHtml(cart.bill) + '</div>' +
      (cart.blocked.length ? '' : '<div class="solid wide" role="button" tabindex="0" data-go="#/checkout">Proceed · ' + money(cart.total) + '</div>');
  }
  function cartScreen() {
    stage.innerHTML = '<div class="spin">Counting…</div>';
    var mine = turn;
    gql('Cart').then(function (r) { if (mine !== turn) return; if (r.data) setCart(r.data.cart); drawCart(); });
  }
  function cartResult(r) {
    var e = firstError(r);
    couponError = e ? e.message : '';
    if (r.data) setCart(r.data.cart); else if (e && e.cart !== undefined) setCart(e.cart);
    if (location.hash === '#/cart') drawCart();
  }
  function checkout() {
    stage.innerHTML = '<div class="spin">Plotting the route…</div>';
    var mine = turn;
    gql('Checkout').then(function (r) {
      if (mine !== turn) return;
      var d = r.data;
      setCart(d.cart);
      if (!d.cart) { location.replace('#/cart'); return; }
      var pills = function (name, items, first) { return '<div class="pills" data-name="' + name + '">' + items.map(function (o) { return '<div class="opt' + (o[0] === first ? ' on' : '') + '" data-act="pill" data-id="' + o[0] + '">' + esc(o[1]) + '</div>'; }).join('') + '</div>'; };
      stage.innerHTML = '<h1>Checkout</h1>' + (d.changes.length ? '<div class="warn changed"><b>Heads up, things changed since you filled the cart:</b><ul>' + d.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' : '') +
        d.cart.blocked.map(function (b) { return '<p class="warn">' + esc(b) + '</p>'; }).join('') +
        '<div class="box"><h2>Landing pad</h2>' + pills('address', d.addresses.map(function (a) { return [a.id, a.label + ': ' + a.line]; }), 'a1') + '<h2>When</h2>' + pills('slot', d.slots.map(function (s) { return [s.id, s.label]; }), 'now') +
        '<h2>Tip</h2>' + pills('tip', d.tips.map(function (t) { return [String(t), t ? money(t) : 'None']; }), '0') + '</div>' +
        '<div class="box"><h2>' + esc(d.cart.restaurant.name) + '</h2><p>' + d.cart.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + '</p>' + billHtml(d.cart.bill) + '<p class="dim">A tip is added on top. Cash on delivery (test).</p></div>' +
        (d.cart.blocked.length ? '<div class="solid wide" role="button" data-go="#/cart">Back to cart</div>' : '<button class="solid wide" type="button" data-act="place" data-total="' + d.cart.total + '">Place order · ' + money(d.cart.total) + '</button>');
    });
  }
  function placeOrder(button) {
    var vars = { total: +button.getAttribute('data-total') };
    Array.prototype.forEach.call(stage.querySelectorAll('.pills'), function (p) { var on = p.querySelector('.on'); vars[p.getAttribute('data-name')] = on && on.getAttribute('data-id'); });
    button.disabled = true;
    gql('PlaceOrder', vars).then(function (r) {
      var e = firstError(r);
      if (e) { note(e.message); if (e.code === 'BILL_CHANGED') checkout(); else button.disabled = false; return; }
      setCart(null); location.hash = '#/orders/' + r.data.number;
    });
  }
  function track(number) {
    stage.innerHTML = '<div class="spin">Raising mission control…</div>';
    var mine = turn;
    gql('Order', { number: number }).then(function (r) {
      if (mine !== turn) return;
      if (firstError(r)) { stage.innerHTML = '<p class="end">' + esc(firstError(r).message) + '</p>'; return; }
      var o = r.data.order;
      stage.innerHTML = '<h1>Order ' + o.number + '</h1><p class="notice">' + o.notice + '</p><div class="steps">' + o.steps.map(function (s, i) { return '<div class="' + (i < o.status.step ? 'done' : i === o.status.step ? 'now' : '') + '">' + s + '</div>'; }).join('') + '</div>' +
        '<p>' + (o.status.step === 3 ? 'Delivered at ' + o.status.eta : 'Expected by ' + o.status.eta + ' · about ' + o.status.left + ' min') + '</p><div class="plain" role="button" data-act="refresh">Refresh status</div>' +
        '<div class="box"><h2>' + esc(o.restaurant) + '</h2>' + o.lines.map(function (l) { return '<p>' + l.qty + ' × ' + esc(l.name) + ' <small>' + esc(l.label) + '</small> · ' + money(l.amount) + '</p>'; }).join('') + billHtml(o.bill) +
        (o.tip ? '<p>Tip ' + money(o.tip) + ' · in all ' + money(o.paid) + '</p>' : '') + '<p class="dim">' + esc(o.address) + ' · ' + esc(o.slot) + ' · placed ' + esc(o.placedAt) + '</p></div>';
    });
  }
  function orders() {
    stage.innerHTML = '<div class="spin">Reading the log…</div>';
    var mine = turn;
    gql('Orders').then(function (r) {
      if (mine !== turn) return;
      stage.innerHTML = '<h1>Orders</h1>' + (r.data.orders.map(function (o) { return '<div class="box order" data-go="#/orders/' + o.number + '"><b>' + esc(o.restaurant) + '</b><p>' + o.number + ' · ' + money(o.paid) + ' · ' + o.status.state + '</p></div>'; }).join('') || '<p class="end">No missions flown yet.</p>');
    });
  }
  function deals() {
    stage.innerHTML = '<div class="spin">Scanning…</div>';
    var mine = turn;
    gql('Deals').then(function (r) {
      if (mine !== turn) return;
      var d = r.data;
      stage.innerHTML = '<h1>Lightning deals</h1><div class="flash">Gone in <b class="countdown">–</b></div>' + (d.deals.map(function (x) {
        return '<div class="box deal" data-go="#/r/' + x.restaurantId + '"><em>' + x.pct + '% OFF</em><b>' + esc(x.dish) + '</b><p>' + esc(x.restaurant) + (x.price ? ' · <s>' + money(x.old) + '</s> ' + money(x.price) : '') + '</p></div>';
      }).join('') || '<p class="end">None just now.</p>') + '<div class="again" role="button" data-act="refresh">Scan again</div><h2>Boosters</h2>' + couponsHtml(d.coupons);
      setClock(d.clock);
    });
  }

  /* ---- which screen ---- */
  function route() {
    turn++;
    couponError = ''; closeLayer(); noteBox.hidden = true;
    if (watcher) { watcher.disconnect(); watcher = null; }
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    Array.prototype.forEach.call(document.querySelectorAll('#dock > div'), function (a) { a.classList.toggle('on', a.getAttribute('data-go') === '#/' + (parts[0] || '')); });
    window.scrollTo(0, 0);
    if (parts[0] === 'r') kitchen(parts[1]);
    else if (parts[0] === 'cart') cartScreen();
    else if (parts[0] === 'checkout') checkout();
    else if (parts[0] === 'orders') { if (parts[1]) track(decodeURIComponent(parts[1])); else orders(); }
    else if (parts[0] === 'deals') deals();
    else explore();
  }

  function act(el) {
    var a = el.getAttribute('data-act'), row = el.closest('.dish');
    if (a === 'noapp') { keep('rr_app'); closeLayer(); if (!boot.area) areaLayer(); }
    else if (a === 'getapp') note('There is no app to install. This is a test shop.');
    else if (a === 'closelayer') closeLayer();
    else if (a === 'pickarea') areaLayer();
    else if (a === 'area') gql('SetArea', { area: el.getAttribute('data-id') }).then(function (r) { if (firstError(r)) return note(firstError(r).message); boot.area = r.data.area; setCart(r.data.cart); showWhere(); route(); });
    else if (a === 'filter') { var k = el.getAttribute('data-key'); filters[k] = filters[k] ? '' : '1'; route(); }
    else if (a === 'plus') togglePanel(row);
    else if (a === 'size') { Array.prototype.forEach.call(el.parentNode.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === el); }); }
    else if (a === 'opt') toggleOption(el);
    else if ((a === 'less' || a === 'more') && row) { var b = row.querySelector('.addline b'); b.textContent = Math.max(1, Math.min(20, +b.textContent + (a === 'more' ? 1 : -1))); }
    else if (a === 'confirm') {
      var size = row.querySelector('.opt.on[data-act=size]');
      send({ listing: shown.restaurant.id, dish: open.id, size: size ? size.getAttribute('data-id') : open.sizes[0].id,
        extras: Array.prototype.map.call(row.querySelectorAll('.opt.on[data-act=opt]'), function (o) { return o.getAttribute('data-id'); }), qty: +row.querySelector('.addline b').textContent });
    }
    else if (a === 'replace') { var v = layer.pending; v.replace = true; closeLayer(); send(v); }
    else if (a === 'qty') gql('CartQty', { line: +el.getAttribute('data-line'), qty: +el.getAttribute('data-qty') }).then(cartResult);
    else if (a === 'typed') gql('ApplyCoupon', { code: document.getElementById('code').value }).then(cartResult);
    else if (a === 'coupon') gql('ApplyCoupon', { code: el.getAttribute('data-code') }).then(function (r) { if (location.hash !== '#/cart') { note(firstError(r) ? firstError(r).message : 'Applied'); if (r.data) setCart(r.data.cart); } else cartResult(r); });
    else if (a === 'uncoupon') gql('RemoveCoupon').then(cartResult);
    else if (a === 'allcoupons') gql('Coupons').then(function (r) { var box = document.getElementById('boosters'); if (box) box.innerHTML = couponsHtml(r.data.coupons); });
    else if (a === 'pill') { Array.prototype.forEach.call(el.parentNode.children, function (o) { o.classList.toggle('on', o === el); }); }
    else if (a === 'place') placeOrder(el);
    else if (a === 'refresh') route();
  }
  document.addEventListener('click', function (e) {
    if (e.target === layer && layer.className === 'sheet') { closeLayer(); return; }
    var el = e.target.closest('[data-act]');
    if (el) { act(el); return; }
    if (e.target.closest('#cookies .ok, #cookies .no')) { keep('rr_cookies'); cookieBar.hidden = true; return; }
    var to = e.target.closest('[data-go]');
    if (to) { var h = to.getAttribute('data-go'); if (location.hash === h) route(); else location.hash = h; }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.tagName === 'DIV') { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.target.id === 'find') { filters.q = document.getElementById('q').value.trim(); route(); }
    else if (e.target.id === 'couponform') gql('ApplyCoupon', { code: document.getElementById('code').value }).then(cartResult);
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'mq') menuSearch(e.target.value); });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'sort') { filters.sort = e.target.value; route(); }
    else if (e.target.id === 'knote') gql('CartNote', { note: e.target.value }).then(function (r) { if (r.data) setCart(r.data.cart); });
  });
  where.addEventListener('click', areaLayer);
  window.addEventListener('hashchange', route);

  gql('Boot').then(function (r) {
    if (firstError(r)) { stage.innerHTML = '<p class="end">' + esc(firstError(r).message) + '</p>'; return; }
    boot = r.data; showWhere(); setCart(boot.cart); setClock(boot.clock); route();
    if (!cookie('rr_cookies')) cookieBar.hidden = false;
    if (!cookie('rr_app')) setTimeout(appLayer, 700);
    else if (!boot.area) areaLayer();
  });
})();
