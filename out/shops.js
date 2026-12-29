// Three made-up food shops and their backend. Built by build.mjs; edit the files in src/.
(function () {
"use strict";
var ASSETS = {"dabba.client.js":"// Dabba Dash in the browser. Screens are drawn from the JSON API; the address bar says which screen.\n(function () {\n  'use strict';\n  /* where the pages and the server are; without the marks everything is at the root of this address and a cookie keeps the session */\n  var self = document.currentScript, BASE = self.getAttribute('data-base') || '', API = self.getAttribute('data-api') || '', POSTBOX = self.getAttribute('data-postbox') || '';\n  var KEY = 'dabbadash.session';\n  function to(p) { if (!BASE) return p; var cut = p.indexOf('?'), a = cut < 0 ? p : p.slice(0, cut); return BASE + a + (/\\/$/.test(a) ? '' : '/') + (cut < 0 ? '' : p.slice(cut)); }\n  function here() { var p = location.pathname; if (BASE && p.indexOf(BASE) === 0) p = p.slice(BASE.length); return p.replace(/\\/$/, '') || '/'; }\n  function orderAt(n) { return BASE ? to('/orders?n=' + encodeURIComponent(n)) : '/orders/' + n; }\n  function token(t) { try { if (t === undefined) return localStorage.getItem(KEY) || ''; if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) { return ''; } }\n  var view = document.getElementById('view'), sheet = document.getElementById('sheet'), veil = document.getElementById('veil');\n  var cartbar = document.getElementById('cartbar'), toastBox = document.getElementById('toast'), areaBtn = document.getElementById('areaBtn');\n  var boot = null, cart = null, turn = 0, toastTimer = 0;\n  var filters = { veg: '', rating: '', fast: '', offers: '', price: '', sort: 'best' };\n\n  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>\"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]; }); }\n  function money(p) {\n    var a = Math.abs(p), w = String(Math.floor(a / 100));\n    if (w.length > 3) w = w.slice(0, -3).replace(/\\B(?=(\\d\\d)+(?!\\d))/g, ',') + ',' + w.slice(-3);\n    return (p < 0 ? '−₹' : '₹') + w + (a % 100 ? '.' + ('0' + a % 100).slice(-2) : '');\n  }\n  function api(method, path, body) {\n    var headers = body ? { 'content-type': 'application/json' } : {};\n    if (API && token()) headers.authorization = 'Bearer ' + token();\n    return fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })\n      .then(function (r) { var fresh = API && r.headers.get('x-session'); if (fresh) token(fresh); return r.json().then(function (d) { d.status = r.status; if (d.signedOut) signedOut(d); return d; }); })\n      .catch(function () { return { status: 0, error: 'No connection. Please try again.' }; });\n  }\n  function toast(text) {\n    toastBox.textContent = text; toastBox.hidden = false;\n    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastBox.hidden = true; }, 2000);\n  }\n  function skeleton(n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class=\"skel tall\"></div><div class=\"skel\"></div>'; return s; }\n  function vegSign(v) { return '<i class=\"veg ' + (v ? 'yes' : 'no') + '\" aria-label=\"' + (v ? 'veg' : 'non-veg') + '\"></i>'; }\n\n  /* pictures come late: the address is set only when the picture nears the screen */\n  var watcher = 'IntersectionObserver' in window ? new IntersectionObserver(function (seen) {\n    seen.forEach(function (e) { if (e.isIntersecting) { show(e.target); watcher.unobserve(e.target); } });\n  }, { rootMargin: '100px' }) : null;\n  function show(img) { img.onload = function () { img.classList.add('in'); }; img.src = img.getAttribute('data-src'); }\n  function lazy(root) { Array.prototype.forEach.call(root.querySelectorAll('img[data-src]'), function (i) { if (watcher) watcher.observe(i); else show(i); }); }\n\n  function paint(html) { view.innerHTML = html; lazy(view); }\n  function setCart(c) {\n    cart = c || null;\n    cartbar.hidden = !cart || here() === '/cart' || here() === '/checkout';\n    if (cart) cartbar.innerHTML = '<a href=\"' + to('/cart') + '\" data-link><span><b>' + cart.count + ' item' + (cart.count > 1 ? 's' : '') + '</b> · ' + money(cart.total) + '<small>' + esc(cart.restaurant.name) + '</small></span><span>View cart →</span></a>';\n    document.body.classList.toggle('hascart', !cartbar.hidden);\n  }\n  function setArea(a) { boot.area = a; areaBtn.textContent = (a ? a.name : 'Choose area') + ' ▾'; }\n\n  /* ---- sheets ---- */\n  function openSheet(html) { sheet.innerHTML = '<button class=\"x\" type=\"button\" data-act=\"close\" aria-label=\"Close\">✕</button>' + html; sheet.hidden = false; veil.hidden = false; lazy(sheet); }\n  function closeSheet() { sheet.hidden = true; veil.hidden = true; }\n  function areaSheet() {\n    openSheet('<h2>Deliver to which area?</h2><div class=\"areas\">' + boot.areas.map(function (a) {\n      return '<button type=\"button\" data-act=\"area\" data-id=\"' + a.id + '\">' + esc(a.name) + '</button>';\n    }).join('') + '</div>');\n  }\n\n  /* ---- home and search ---- */\n  function cardHtml(r) {\n    return '<a class=\"card' + (r.open ? '' : ' closed') + '\" href=\"' + to('/r/' + r.id) + '\" data-link><div class=\"cover\"><img alt=\"\" data-src=\"' + BASE + r.image + '\">' +\n      (r.offer ? '<em class=\"off\">' + esc(r.offer) + '</em>' : '') + (r.promoted ? '<em class=\"ad\">Promoted</em>' : '') + '</div>' +\n      '<div class=\"meta\"><div class=\"line\"><h3>' + esc(r.name) + '</h3><b class=\"rate\">' + r.rating.toFixed(1) + ' ★</b></div>' +\n      '<p>' + (r.veg ? vegSign(true) + 'Pure veg · ' : '') + esc(r.cuisine) + ' · ₹' + r.priceForTwo / 100 + ' for two</p>' +\n      '<p>' + (r.open ? r.minutes + ' min · ' + r.km + ' km · ' + r.ratings + ' ratings' : esc(r.openText)) + '</p>' +\n      (r.matches && r.matches.length ? '<p class=\"has\">Has ' + r.matches.map(esc).join(', ') + '</p>' : '') + '</div></a>';\n  }\n  function chips() {\n    var chip = function (k, label) { return '<button type=\"button\" class=\"chip' + (filters[k] ? ' on' : '') + '\" aria-pressed=\"' + !!filters[k] + '\" data-act=\"filter\" data-key=\"' + k + '\">' + label + '</button>'; };\n    return '<div class=\"chips\">' + chip('veg', 'Veg only') + chip('rating', 'Rating 4+') + chip('fast', 'Under 30 min') + chip('offers', 'Offers') +\n      '<select id=\"price\" aria-label=\"Price for two\"><option value=\"\">Any price</option>' + [300, 500, 800].map(function (p) { return '<option value=\"' + p + '\"' + (filters.price == p ? ' selected' : '') + '>Up to ₹' + p + '</option>'; }).join('') + '</select>' +\n      '<select id=\"sort\" aria-label=\"Sort\">' + boot.sorts.map(function (s) { return '<option value=\"' + s[0] + '\"' + (filters.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>';\n  }\n  function query(extra) {\n    var all = Object.assign({}, filters, extra);\n    return Object.keys(all).filter(function (k) { return all[k]; }).map(function (k) { return k + '=' + encodeURIComponent(all[k]); }).join('&');\n  }\n  function loadList(box, q, mine) {\n    box.innerHTML = skeleton(3);\n    api('GET', '/api/restaurants?' + query({ q: q })).then(function (d) {\n      if (mine !== turn || !box.isConnected) return;\n      if (d.needArea) { box.innerHTML = '<p class=\"empty\">Choose a delivery area to see who can bring you food.</p><button class=\"big\" type=\"button\" data-act=\"pickarea\">Choose area</button>'; areaSheet(); return; }\n      if (d.error) { box.innerHTML = '<p class=\"empty\">' + esc(d.error) + '</p>'; return; }\n      box.innerHTML = d.restaurants.length ? '<p class=\"count\">' + d.restaurants.length + ' places</p>' + d.restaurants.map(cardHtml).join('') : '<p class=\"empty\">Nothing matches. Try fewer filters.</p>';\n      lazy(box);\n    });\n  }\n  function home() {\n    var banner = boot.banner ? '<div class=\"banner\">Secret dabba: use code <b>' + esc(boot.banner.code) + '</b><small>' + esc(boot.banner.words) + '</small></div>' : '';\n    paint(banner + chips() + '<div id=\"list\"></div>');\n    loadList(document.getElementById('list'), '', turn);\n  }\n  function search() {\n    var q = new URLSearchParams(location.search).get('q') || '';\n    paint('<form id=\"searchForm\" class=\"searchbox\"><input id=\"q\" type=\"search\" autocomplete=\"off\" placeholder=\"Search dishes or restaurants\" value=\"' + esc(q) + '\"><button>Go</button></form>' +\n      '<ul id=\"suggest\"></ul>' + (q ? chips() : '') + '<div id=\"list\"></div>');\n    if (q) loadList(document.getElementById('list'), q, turn);\n    else document.getElementById('list').innerHTML = '<p class=\"empty\">Type two letters for suggestions, or press Go.</p>';\n  }\n  var suggestTimer = 0;\n  function suggestNow(value) {\n    clearTimeout(suggestTimer);\n    suggestTimer = setTimeout(function () {\n      api('GET', '/api/suggest?q=' + encodeURIComponent(value)).then(function (d) {\n        var box = document.getElementById('suggest'), input = document.getElementById('q');\n        if (!box || !input || input.value !== value) return;\n        box.innerHTML = (d.suggestions || []).map(function (s) {\n          return '<li><a data-link href=\"' + to(s.type === 'restaurant' ? '/r/' + s.id : '/search?q=' + encodeURIComponent(s.text)) + '\">' + esc(s.text) + '<small>' + s.type + '</small></a></li>';\n        }).join('');\n      });\n    }, 250);\n  }\n\n  /* ---- a restaurant ---- */\n  var shown = null;\n  function priceHtml(z) { return (z.old > z.price ? '<s>' + money(z.old) + '</s> ' : '') + '<b>' + money(z.price) + '</b>' + (z.deal ? ' <em class=\"bolt\">⚡ ' + z.deal + '% off</em>' : ''); }\n  function dishHtml(d, can) {\n    return '<article class=\"dish\" data-dish=\"' + d.id + '\"><div class=\"dtext\">' + vegSign(d.veg) + (d.best ? '<em class=\"tag\">Bestseller</em>' : '') + (d.spicy ? '<em class=\"tag hot\">Spicy</em>' : '') +\n      '<h3>' + esc(d.name) + '</h3><p>' + (d.sizes.length > 1 ? 'from ' : '') + priceHtml(d.sizes[0]) + '</p><p class=\"desc\">' + esc(d.desc) + (d.bogo ? ' <em class=\"tag\">Pairs offer</em>' : '') + '</p></div>' +\n      '<div class=\"pic\"><img alt=\"\" data-src=\"' + BASE + d.image + '\">' + (d.soldOut ? '<span class=\"sold\">Sold out</span>' : can ? '<button type=\"button\" class=\"add\" data-act=\"add\" data-id=\"' + d.id + '\" aria-label=\"Add ' + esc(d.name) + '\">Add +</button>' : '') + '</div></article>';\n  }\n  function sectionsHtml(d) {\n    var can = d.delivers && d.restaurant.open;\n    return d.sections.length ? d.sections.map(function (s) { return '<h2>' + esc(s.name) + '</h2>' + s.dishes.map(function (x) { return dishHtml(x, can); }).join(''); }).join('') : '<p class=\"empty\">No dish matches.</p>';\n  }\n  function restaurant(id) {\n    paint(skeleton(4));\n    var mine = turn;\n    api('GET', '/api/restaurants/' + id).then(function (d) {\n      if (mine !== turn) return;\n      if (d.error) { paint('<p class=\"empty\">' + esc(d.error) + '</p>'); return; }\n      shown = d;\n      var r = d.restaurant, f = d.fees;\n      paint('<div class=\"hero\"><h1>' + esc(r.name) + '</h1><p><b class=\"rate\">' + r.rating.toFixed(1) + ' ★</b> ' + r.ratings + ' ratings · ' + r.minutes + ' min · ' + r.km + ' km</p>' +\n        '<p>' + esc(r.cuisine) + ' · ' + esc(r.openText) + '</p><p>Delivery ' + money(f.delivery) + (f.freeAbove ? ' (free above ' + money(f.freeAbove) + ')' : '') + ' · packing ' + money(f.packing) + ' a dish' +\n        (f.busy ? ' · busy-hour fee on' : '') + (f.rain ? ' · rain fee on' : '') + '</p></div>' +\n        (!d.delivers ? '<p class=\"warn\">Does not deliver to your area.</p>' : !r.open ? '<p class=\"warn\">' + esc(r.openText) + '</p>' : '') +\n        '<div class=\"searchbox\"><input id=\"menuq\" type=\"search\" placeholder=\"Search in the menu\" autocomplete=\"off\"></div>' +\n        '<label class=\"vegtoggle\"><input type=\"checkbox\" id=\"menuveg\"> Veg only</label><div id=\"menu\">' + sectionsHtml(d) + '</div>');\n    });\n  }\n  var menuTimer = 0;\n  function menuSearch() {\n    clearTimeout(menuTimer);\n    menuTimer = setTimeout(function () {\n      var q = document.getElementById('menuq'), veg = document.getElementById('menuveg'), mine = turn;\n      if (!q || !shown) return;\n      api('GET', '/api/restaurants/' + shown.restaurant.id + '?q=' + encodeURIComponent(q.value) + (veg.checked ? '&veg=1' : '')).then(function (d) {\n        if (mine !== turn || d.error) return;\n        shown = d;\n        var box = document.getElementById('menu');\n        box.innerHTML = sectionsHtml(d); lazy(box);\n      });\n    }, 250);\n  }\n\n  /* ---- the sheet with a dish's options ---- */\n  var choosing = null;\n  function findDish(id) {\n    var out = null;\n    shown.sections.forEach(function (s) { s.dishes.forEach(function (d) { if (d.id === id) out = d; }); });\n    return out;\n  }\n  function dishSheet(d) {\n    choosing = { dish: d, qty: 1 };\n    var html = '<h2>' + esc(d.name) + '</h2><p class=\"desc\">' + esc(d.desc) + '</p>';\n    if (d.sizes.length > 1) html += '<fieldset><legend>Size</legend>' + d.sizes.map(function (z, i) {\n      return '<label><input type=\"radio\" name=\"size\" value=\"' + z.id + '\"' + (i ? '' : ' checked') + '>' + esc(z.label) + ' <small>' + esc(z.note) + '</small><span>' + priceHtml(z) + '</span></label>';\n    }).join('') + '</fieldset>';\n    html += d.groups.map(function (g) {\n      return '<fieldset><legend>' + esc(g.name) + ' <small>' + (g.required ? 'required' : 'up to ' + g.max) + '</small></legend>' + g.choices.map(function (c) {\n        return '<label><input type=\"' + (g.required ? 'radio' : 'checkbox') + '\" name=\"' + g.id + '\" value=\"' + g.id + ':' + c.id + '\" data-price=\"' + c.price + '\">' + esc(c.name) + '<span>' + (c.price ? '+' + money(c.price) : '') + '</span></label>';\n      }).join('') + '</fieldset>';\n    }).join('');\n    html += '<p id=\"sheeterr\" class=\"err\" role=\"alert\"></p><div class=\"sheetfoot\"><div class=\"stepper\"><button type=\"button\" data-act=\"less\" aria-label=\"Less\">−</button><b id=\"qty\">1</b><button type=\"button\" data-act=\"more\" aria-label=\"More\">+</button></div>' +\n      '<button type=\"button\" class=\"big\" data-act=\"confirm\" id=\"confirm\">Add</button></div>';\n    openSheet(html);\n    sheetTotal();\n  }\n  function chosen() {\n    var d = choosing.dish, size = d.sizes[0];\n    var radio = sheet.querySelector('input[name=size]:checked');\n    if (radio) d.sizes.forEach(function (z) { if (z.id === radio.value) size = z; });\n    var extras = [], extra = 0;\n    Array.prototype.forEach.call(sheet.querySelectorAll('input[data-price]:checked'), function (i) { extras.push(i.value); extra += +i.getAttribute('data-price'); });\n    return { size: size.id, extras: extras, price: (size.price + extra) * choosing.qty };\n  }\n  function sheetTotal() {\n    var b = document.getElementById('confirm');\n    if (!b) return;\n    document.getElementById('qty').textContent = choosing.qty;\n    b.textContent = 'Add · ' + money(chosen().price);\n  }\n  function add(body) {\n    api('POST', '/api/cart', body).then(function (d) {\n      if (d.conflict) {\n        openSheet('<h2>Start a new cart?</h2><p>' + esc(d.error) + '</p><button type=\"button\" class=\"big\" data-act=\"replace\">Yes, start a new one</button><button type=\"button\" class=\"ghost\" data-act=\"close\">No, keep my cart</button>');\n        choosing = { body: body };\n        return;\n      }\n      if (d.needArea) { areaSheet(); return; }\n      if (d.error) {\n        var e = document.getElementById('sheeterr');\n        if (e && !sheet.hidden) e.textContent = d.error; else toast(d.error);\n        return;\n      }\n      closeSheet(); setCart(d.cart); toast('Added to cart');\n    });\n  }\n\n  /* ---- cart ---- */\n  function billHtml(lines) { return '<table class=\"bill\">' + lines.map(function (l) { return '<tr class=\"' + l.key + '\"><th>' + esc(l.label) + '</th><td>' + money(l.amount) + '</td></tr>'; }).join('') + '</table>'; }\n  function couponsHtml(list, canApply) {\n    return list.map(function (c) {\n      return '<div class=\"coupon\"><div class=\"line\"><b class=\"code\">' + c.code + '</b>' + (canApply ? '<button type=\"button\" data-act=\"coupon\" data-code=\"' + c.code + '\"' + (c.applied ? ' disabled' : '') + '>' + (c.applied ? 'Applied' : 'Apply') + '</button>' : '') + '</div>' +\n        '<p>' + esc(c.words) + '</p>' + (c.auto ? '<em class=\"tag\">Applies by itself</em> ' : '') + (c.left !== null ? '<em class=\"tag hot\">' + (c.left ? 'Only ' + c.left + ' left' : 'All gone') + '</em>' : '') + (c.refusal ? '<p class=\"err\">' + esc(c.refusal) + '</p>' : '') + '</div>';\n    }).join('') || '<p class=\"empty\">No coupons right now.</p>';\n  }\n  var couponError = '';\n  function drawCart() {\n    if (!cart) { paint('<h1>Your cart</h1><p class=\"empty\">Your cart is empty.</p><a class=\"big\" href=\"' + to('/') + '\" data-link>Find food</a>'); return; }\n    paint('<h1>Your cart</h1><p>From <a href=\"' + to('/r/' + cart.restaurant.id) + '\" data-link>' + esc(cart.restaurant.name) + '</a> · about ' + cart.minutes + ' min</p>' +\n      cart.blocked.map(function (b) { return '<p class=\"warn\">' + esc(b) + '</p>'; }).join('') +\n      '<div class=\"box\">' + cart.lines.map(function (l) {\n        return '<div class=\"cline\"><div>' + vegSign(l.veg) + '<b>' + esc(l.name) + '</b><small>' + esc(l.label) + (l.label ? ' · ' : '') + money(l.unit) + ' each' + (l.soldOut ? ' · sold out' : '') + '</small></div>' +\n          '<div class=\"stepper\"><button type=\"button\" data-act=\"qty\" data-line=\"' + l.index + '\" data-qty=\"' + (l.qty - 1) + '\" aria-label=\"One less ' + esc(l.name) + '\">−</button><b>' + l.qty + '</b><button type=\"button\" data-act=\"qty\" data-line=\"' + l.index + '\" data-qty=\"' + (l.qty + 1) + '\" aria-label=\"One more ' + esc(l.name) + '\">+</button></div><span>' + money(l.amount) + '</span></div>';\n      }).join('') + '<input id=\"note\" maxlength=\"200\" placeholder=\"Note for the kitchen\" value=\"' + esc(cart.note) + '\"></div>' +\n      '<div class=\"box\"><h2>Coupon</h2><form id=\"couponForm\" class=\"searchbox\"><input id=\"code\" placeholder=\"Enter code\" autocomplete=\"off\" autocapitalize=\"characters\"><button>Apply</button></form>' +\n      '<p class=\"err\" role=\"alert\">' + esc(couponError || cart.couponProblem) + '</p>' +\n      (cart.coupon ? '<p class=\"ok\"><b>' + cart.coupon + '</b> ' + (cart.automatic ? 'applied by itself' : 'applied') + ', you save ' + money(cart.discount) + '</p>' : '') +\n      (cart.typedCoupon ? '<button type=\"button\" class=\"ghost\" data-act=\"uncoupon\">Remove ' + esc(cart.typedCoupon) + '</button>' : '') +\n      '<button type=\"button\" class=\"ghost\" data-act=\"coupons\">See all coupons</button></div>' +\n      '<div class=\"box\"><h2>Bill</h2>' + billHtml(cart.bill) + '</div>' +\n      (cart.blocked.length ? '' : '<a class=\"big\" href=\"' + to('/checkout') + '\" data-link>Checkout · ' + money(cart.total) + '</a>'));\n  }\n  function cartScreen() {\n    paint(skeleton(3));\n    var mine = turn;\n    api('GET', '/api/cart').then(function (d) { if (mine === turn) { setCart(d.cart); drawCart(); } });\n  }\n  function cartChanged(d) {\n    if (d.cart !== undefined) setCart(d.cart);\n    if (here() === '/cart') drawCart();\n  }\n  function applyCode(code) {\n    api('POST', '/api/coupon', { code: code }).then(function (d) {\n      couponError = d.error || '';\n      closeSheet(); cartChanged(d);\n      if (!d.error) toast('Coupon applied');\n    });\n  }\n\n  /* ---- checkout and orders ---- */\n  function checkout() {\n    paint(skeleton(3));\n    var mine = turn;\n    api('GET', '/api/checkout').then(function (d) {\n      if (mine !== turn) return;\n      setCart(d.cart);\n      if (d.needSignIn) { paint('<p class=\"empty\">' + esc(d.error) + '</p><button class=\"big\" type=\"button\" data-act=\"signin\">Sign in</button>'); return; }\n      if (!d.cart) { go(to('/cart'), true); return; }\n      var radios = function (name, items, first) { return items.map(function (o) { return '<label><input type=\"radio\" name=\"' + name + '\" value=\"' + o[0] + '\"' + (o[0] === first ? ' checked' : '') + '>' + esc(o[1]) + '</label>'; }).join(''); };\n      paint('<h1>Checkout</h1>' + (d.changes.length ? '<div class=\"warn changed\"><b>Since you filled your cart, things changed:</b><ul>' + d.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' : '') +\n        d.cart.blocked.map(function (b) { return '<p class=\"warn\">' + esc(b) + '</p>'; }).join('') +\n        '<form id=\"orderForm\" data-total=\"' + d.cart.total + '\"><fieldset><legend>Deliver to</legend>' + radios('address', d.addresses.map(function (a) { return [a.id, a.label + ': ' + a.line]; }), 'a1') + '</fieldset>' +\n        '<fieldset><legend>When</legend>' + radios('slot', d.slots.map(function (s) { return [s.id, s.label]; }), 'now') + '</fieldset>' +\n        '<fieldset class=\"tips\"><legend>Tip</legend>' + radios('tip', d.tips.map(function (t) { return [String(t), t ? money(t) : 'None']; }), '0') + '</fieldset>' +\n        '<div class=\"box\"><h2>' + esc(d.cart.restaurant.name) + '</h2><p>' + d.cart.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + '</p>' + billHtml(d.cart.bill) + '<p class=\"desc\">A tip is added on top. Cash on delivery (test).</p></div>' +\n        '<p id=\"ordererr\" class=\"err\" role=\"alert\"></p>' + (d.cart.blocked.length ? '<a class=\"big\" href=\"' + to('/cart') + '\" data-link>Back to cart</a>' : '<button class=\"big\">Place order · ' + money(d.cart.total) + '</button>') + '</form>');\n    });\n  }\n  function placeOrder(form) {\n    var f = new FormData(form), button = form.querySelector('button.big');\n    button.disabled = true;\n    api('POST', '/api/orders', { total: +form.getAttribute('data-total'), address: f.get('address'), slot: f.get('slot'), tip: +f.get('tip') }).then(function (d) {\n      if (d.needSignIn) { button.disabled = false; signSheet(function () { checkout(); }); return; }\n      if (d.error) { toast(d.error); if (d.changed) checkout(); else button.disabled = false; return; }\n      setCart(null); go(orderAt(d.number));\n    });\n  }\n  function stepsHtml(o) {\n    return '<ol class=\"steps\">' + o.steps.map(function (s, i) { return '<li class=\"' + (i < o.status.step ? 'done' : i === o.status.step ? 'now' : '') + '\">' + s + '</li>'; }).join('') + '</ol>';\n  }\n  function orderScreen(number) {\n    paint(skeleton(2));\n    var mine = turn;\n    var draw = function () {\n      api('GET', '/api/orders/' + encodeURIComponent(number)).then(function (d) {\n        if (mine !== turn) return;\n        if (d.error) { paint('<p class=\"empty\">' + esc(d.error) + '</p>'); return; }\n        var o = d.order;\n        paint('<h1>Order ' + o.number + '</h1><p class=\"notice\">' + o.notice + '</p>' + stepsHtml(o) +\n          '<p>' + (o.status.step === 3 ? 'Delivered at ' + o.status.eta : 'Expected by ' + o.status.eta + ' · about ' + o.status.left + ' min') + '</p><button type=\"button\" class=\"ghost\" data-act=\"refresh\">Refresh status</button>' +\n          '<div class=\"box\"><h2>' + esc(o.restaurant) + '</h2>' + o.lines.map(function (l) { return '<div class=\"line\"><span>' + l.qty + ' × ' + esc(l.name) + (l.label ? ' <small>' + esc(l.label) + '</small>' : '') + '</span><span>' + money(l.amount) + '</span></div>'; }).join('') +\n          billHtml(o.bill) + (o.tip ? '<p>Tip ' + money(o.tip) + ' · in all ' + money(o.paid) + '</p>' : '') + '<p class=\"desc\">' + esc(o.address) + ' · ' + esc(o.slot) + ' · placed ' + esc(o.placedAt) + '</p></div>');\n      });\n    };\n    draw();\n  }\n  function orders() {\n    paint(skeleton(2));\n    var mine = turn;\n    api('GET', '/api/orders').then(function (d) {\n      if (mine !== turn) return;\n      if (d.needSignIn || (boot.signIn && !boot.me)) { paint('<h1>My orders</h1><p class=\"empty\">Sign in to see your orders.</p><button class=\"big\" type=\"button\" data-act=\"signin\">Sign in</button>'); return; }\n      paint('<h1>My orders</h1>' + ((d.orders || []).map(function (o) {\n        return '<a class=\"box order\" data-link href=\"' + orderAt(o.number) + '\"><div class=\"line\"><b>' + esc(o.restaurant) + '</b><span>' + money(o.paid) + '</span></div><p>' + o.number + ' · ' + esc(o.placedAt) + ' · ' + o.status.state + '</p></a>';\n      }).join('') || '<p class=\"empty\">No orders yet.</p>'));\n    });\n  }\n  function offers() {\n    paint(skeleton(3));\n    var mine = turn;\n    api('GET', '/api/offers').then(function (d) {\n      if (mine !== turn) return;\n      paint('<h1>Offers</h1><h2>⚡ Lightning deals until ' + d.until + '</h2>' + (d.deals.map(function (x) {\n        return '<a class=\"box deal\" data-link href=\"' + to('/r/' + x.restaurantId) + '\"><b>' + x.pct + '% off</b> ' + esc(x.dish) + '<small>' + esc(x.restaurant) + '</small></a>';\n      }).join('') || '<p class=\"empty\">None just now.</p>') + '<h2>Coupons</h2><p class=\"desc\">They change at 11:00, 14:00, 18:00 and 21:00.</p>' + couponsHtml(d.coupons, !!cart));\n    });\n  }\n\n  /* ---- the account: a made-up name, and a code from the postbox ---- */\n  var meBtn = document.getElementById('meBtn'), signing = {};\n  function setMe(me) { boot.me = me; meBtn.textContent = me ? me.name.charAt(0).toUpperCase() : 'Sign in'; meBtn.className = me ? 'in' : ''; meBtn.setAttribute('aria-label', me ? 'Account of ' + me.name : 'Sign in'); }\n  function signedOut(d) { if (boot && boot.me) { setMe(null); setCart(null); toast(d.error); } }\n  function signSheet(then) {\n    signing = { then: then };\n    openSheet('<h2>Sign in</h2><p class=\"desc\">This is a made-up shop, so take a made-up name. There is no password: a code comes to the postbox of that name.</p>' +\n      '<form id=\"nameForm\"><label class=\"field\">Name<input id=\"signName\" name=\"username\" autocomplete=\"username\" autocapitalize=\"none\" maxlength=\"24\" required></label><p id=\"signErr\" class=\"err\" role=\"alert\"></p><button class=\"big\">Send me a code</button></form>');\n    document.getElementById('signName').focus();\n  }\n  function sendName(again) {\n    var name = again || document.getElementById('signName').value;\n    api('POST', '/api/signin', { name: name }).then(function (d) {\n      if (d.error && !d.sent) { document.getElementById('signErr').textContent = d.error; return; }\n      signing.name = d.name || name;\n      openSheet('<h2>' + (d.known ? 'Welcome back' : 'Almost there') + '</h2><p>We sent a code to the postbox of <b>' + esc(signing.name) + '</b>.' + (POSTBOX ? ' <a href=\"' + esc(POSTBOX) + '?for=' + encodeURIComponent(signing.name) + '\" target=\"_blank\" rel=\"opener\">Open the postbox</a>' : '') + '</p>' +\n        '<form id=\"codeForm\"><label class=\"field\">Code<input id=\"signCode\" name=\"code\" inputmode=\"numeric\" autocomplete=\"one-time-code\" maxlength=\"7\" required></label><p id=\"signErr\" class=\"err\" role=\"alert\">' + esc(d.error || '') + '</p><button class=\"big\">Sign in</button></form>' +\n        '<button type=\"button\" class=\"ghost\" data-act=\"newcode\">Send a new code</button>');\n      document.getElementById('signCode').focus();\n    });\n  }\n  function sendCode() {\n    api('POST', '/api/code', { code: document.getElementById('signCode').value }).then(function (d) {\n      if (d.error || !d.me) { document.getElementById('signErr').textContent = d.error || 'You were signed out again at once.'; return; }\n      setMe(d.me); setArea(d.area); setCart(d.cart); closeSheet(); toast((d.fresh ? 'Welcome, ' : 'Welcome back, ') + d.me.name);\n      if (signing.then) signing.then();\n    });\n  }\n  function meSheet() {\n    if (!boot.me) { signSheet(route); return; }\n    api('GET', '/api/me').then(function (d) {\n      if (!d.me) { if (d.error && !d.signedOut) toast(d.error); return; }\n      openSheet('<h2>' + esc(d.me.name) + '</h2><p>Customer since ' + esc(d.me.since) + '</p><p>Orders: ' + d.me.orders + '</p><p class=\"desc\">Signed in here until ' + esc(d.me.until) + '.</p>' +\n        '<button type=\"button\" class=\"ghost\" data-act=\"signout\">Sign out</button><button type=\"button\" class=\"ghost\" data-act=\"signoutall\">Sign out on all devices</button>');\n    });\n  }\n\n  /* ---- which screen ---- */\n  function route() {\n    turn++;\n    closeSheet(); couponError = '';\n    if (here() !== '/cart' && !toastBox.hidden && /coupon/i.test(toastBox.textContent)) toastBox.hidden = true;\n    var parts = here().split('/').filter(Boolean), number = parts[1] || new URLSearchParams(location.search).get('n');\n    setCart(cart);\n    Array.prototype.forEach.call(document.querySelectorAll('#tabs a'), function (a) { a.classList.toggle('on', a.getAttribute('href') === to('/' + (parts[0] || ''))); });\n    window.scrollTo(0, 0);\n    if (!parts.length) home();\n    else if (parts[0] === 'search') search();\n    else if (parts[0] === 'r') restaurant(parts[1]);\n    else if (parts[0] === 'cart') cartScreen();\n    else if (parts[0] === 'checkout') checkout();\n    else if (parts[0] === 'orders') { if (number) orderScreen(number); else orders(); }\n    else if (parts[0] === 'offers') offers();\n    else paint('<p class=\"empty\">There is no such page.</p><a class=\"big\" href=\"' + to('/') + '\" data-link>Home</a>');\n  }\n  function go(path, replace) { history[replace ? 'replaceState' : 'pushState'](null, '', path); route(); }\n\n  document.addEventListener('click', function (e) {\n    var link = e.target.closest('a[data-link]');\n    if (link) { e.preventDefault(); go(link.getAttribute('href')); return; }\n    if (e.target === veil) { closeSheet(); return; }\n    var b = e.target.closest('[data-act]');\n    if (!b) return;\n    var act = b.getAttribute('data-act');\n    if (act === 'close') closeSheet();\n    else if (act === 'pickarea') areaSheet();\n    else if (act === 'area') api('POST', '/api/area', { area: b.getAttribute('data-id') }).then(function (d) { if (d.error) return toast(d.error); setArea(d.area); setCart(d.cart); closeSheet(); route(); });\n    else if (act === 'filter') { var k = b.getAttribute('data-key'); filters[k] = filters[k] ? '' : '1'; route(); }\n    else if (act === 'add') { var d = findDish(b.getAttribute('data-id')); if (d.sizes.length > 1 || d.groups.length) dishSheet(d); else add({ listing: shown.restaurant.id, dish: d.id, size: d.sizes[0].id, qty: 1 }); }\n    else if (act === 'less' || act === 'more') { choosing.qty = Math.max(1, Math.min(20, choosing.qty + (act === 'more' ? 1 : -1))); sheetTotal(); }\n    else if (act === 'confirm') { var c = chosen(); add({ listing: shown.restaurant.id, dish: choosing.dish.id, size: c.size, extras: c.extras, qty: choosing.qty }); }\n    else if (act === 'replace') { var body = choosing.body; body.replace = true; closeSheet(); add(body); }\n    else if (act === 'qty') api('POST', '/api/cart/line', { line: +b.getAttribute('data-line'), qty: +b.getAttribute('data-qty') }).then(function (d) { if (d.error) toast(d.error); cartChanged(d); });\n    else if (act === 'coupons') api('GET', '/api/coupons').then(function (d) { openSheet('<h2>Coupons</h2>' + couponsHtml(d.coupons, true)); });\n    else if (act === 'coupon') applyCode(b.getAttribute('data-code'));\n    else if (act === 'uncoupon') api('DELETE', '/api/coupon').then(function (d) { couponError = ''; cartChanged(d); });\n    else if (act === 'refresh') route();\n    else if (act === 'signin') signSheet(route);\n    else if (act === 'newcode') sendName(signing.name);\n    else if (act === 'signout' || act === 'signoutall') api('POST', '/api/signout', { everywhere: act === 'signoutall' }).then(function (d) { if (d.error) return toast(d.error); setMe(null); setCart(null); closeSheet(); toast('Signed out'); route(); });\n  });\n  document.addEventListener('submit', function (e) {\n    e.preventDefault();\n    if (e.target.id === 'searchForm') go(to('/search?q=' + encodeURIComponent(document.getElementById('q').value.trim())));\n    else if (e.target.id === 'couponForm') applyCode(document.getElementById('code').value);\n    else if (e.target.id === 'orderForm') placeOrder(e.target);\n    else if (e.target.id === 'nameForm') sendName();\n    else if (e.target.id === 'codeForm') sendCode();\n  });\n  document.addEventListener('input', function (e) {\n    if (e.target.id === 'q') suggestNow(e.target.value);\n    else if (e.target.id === 'menuq') menuSearch();\n    else if (sheet.contains(e.target) && choosing && choosing.dish) sheetTotal();\n  });\n  document.addEventListener('change', function (e) {\n    if (e.target.id === 'menuveg') menuSearch();\n    else if (e.target.id === 'sort' || e.target.id === 'price') { filters[e.target.id] = e.target.value; route(); }\n    else if (e.target.id === 'note') api('POST', '/api/cart/note', { note: e.target.value }).then(function (d) { if (d.cart !== undefined) setCart(d.cart); });\n    else if (sheet.contains(e.target) && choosing && choosing.dish) sheetTotal();\n  });\n  areaBtn.addEventListener('click', areaSheet);\n  meBtn.addEventListener('click', meSheet);\n  window.addEventListener('popstate', route);\n\n  api('GET', '/api/boot').then(function (d) {\n    if (d.error) { paint('<p class=\"empty\">' + esc(d.error) + '</p>'); return; }\n    boot = d; setMe(d.me); setArea(d.area); cart = d.cart; route();\n    if (!d.area) areaSheet();\n  });\n})();\n","dabba.css":":root{--plum:#3d1f47;--plum2:#5b3169;--lime:#c6e84a;--bg:#f7f5f8;--ink:#231a27;--mute:#736a77;--line:#e8e2ea}\n*{box-sizing:border-box}[hidden]{display:none!important}\nbody{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;padding-bottom:70px}\nbody.hascart{padding-bottom:140px}\nh1{font-size:22px;margin:8px 0}h2{font-size:17px;margin:16px 0 8px}h3{font-size:16px;margin:2px 0}p{margin:3px 0}a{color:var(--plum2)}ol,ul{list-style:none;margin:0;padding:0}\nbutton,input,select{font:inherit;color:inherit}button{cursor:pointer}\nheader{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:8px;background:var(--plum);color:#fff;padding:12px 14px;border-radius:0 0 20px 20px}\nheader b{font-size:19px;white-space:nowrap}#areaBtn{margin-left:auto;background:#ffffff1f;color:#fff;border:0;border-radius:20px;padding:8px 14px;font-size:13px}\n#meBtn{background:none;color:var(--lime);border:1.5px solid var(--lime);border-radius:20px;padding:6px 12px;font-size:13px;font-weight:700;white-space:nowrap}#meBtn.in{background:var(--lime);color:var(--plum);width:34px;height:34px;padding:0;border-radius:50%}\n.field{display:block;font-weight:700;margin:12px 0 6px}.field input{display:block;width:100%;margin-top:6px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-weight:400;font-size:17px}\nmain{max-width:520px;margin:0 auto;padding:12px}\nfooter{font-size:12px;color:var(--mute);text-align:center;padding:16px}\n#tabs{position:fixed;bottom:0;left:0;right:0;z-index:6;display:flex;background:#fff;border-top:1px solid var(--line)}\n#tabs a{flex:1;text-align:center;text-decoration:none;color:var(--mute);padding:8px 0 14px;font-size:13px;font-weight:600}\n#tabs a::before{content:\"\";display:block;width:28px;height:5px;border-radius:3px;margin:0 auto 6px}#tabs a.on{color:var(--plum)}#tabs a.on::before{background:var(--lime)}\n#cartbar{position:fixed;bottom:58px;left:10px;right:10px;z-index:6;max-width:500px;margin:0 auto}\n#cartbar a{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--plum);color:#fff;text-decoration:none;padding:10px 16px;border-radius:16px;box-shadow:0 6px 18px #3d1f4755}\n#cartbar small{display:block;color:#d9cbe0;font-size:12px}#cartbar a>span:last-child{color:var(--lime);font-weight:700;white-space:nowrap}\n.chips{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}\n.chip,.chips select{flex:none;background:#fff;border:1px solid var(--line);border-radius:20px;padding:7px 13px;font-size:13px}\n.chip.on{background:var(--plum);border-color:var(--plum);color:#fff}\n.banner{background:linear-gradient(110deg,var(--plum),var(--plum2));color:#fff;border-radius:18px;padding:14px 16px;margin-bottom:10px}.banner b{color:var(--lime);letter-spacing:1px}.banner small{display:block;color:#e2d6e8}\n.count{font-size:13px;color:var(--mute);margin:4px 0}\n.card{display:block;background:#fff;border-radius:18px;overflow:hidden;margin-bottom:14px;text-decoration:none;color:inherit;box-shadow:0 1px 3px #0000000f}\n.cover{position:relative;aspect-ratio:16/7;background:var(--line)}img{opacity:0;transition:opacity .3s}img.in{opacity:1}\n.cover img{width:100%;height:100%;object-fit:cover;display:block}\n.cover em{position:absolute;font-style:normal;font-size:12px;font-weight:700;border-radius:8px;padding:3px 9px}\n.off{left:10px;bottom:10px;background:var(--lime);color:var(--plum)}.ad{right:10px;top:10px;background:#000000aa;color:#fff;font-weight:400!important}\n.card.closed{opacity:.6}.meta{padding:10px 14px 12px}.meta p{font-size:13px;color:var(--mute)}.meta .has{color:var(--plum2)}\n.line{display:flex;justify-content:space-between;gap:10px;align-items:center}\n.rate{background:var(--plum);color:var(--lime);border-radius:8px;padding:2px 8px;font-size:13px;white-space:nowrap}\n.veg{display:inline-block;width:12px;height:12px;border:2px solid;border-radius:3px;margin-right:6px;position:relative;vertical-align:-1px}\n.veg::after{content:\"\";position:absolute;inset:2px;border-radius:50%;background:currentColor}.veg.yes{color:#3c7d2c}.veg.no{color:#8b2942}.veg.no::after{border-radius:0}\n.skel{height:16px;border-radius:8px;margin:8px 0 18px;background:linear-gradient(90deg,#eae5ec 25%,#f6f3f7 50%,#eae5ec 75%);background-size:300% 100%;animation:sh 1.2s infinite linear}\n.skel.tall{height:120px;border-radius:18px;margin-bottom:0}@keyframes sh{from{background-position:100% 0}to{background-position:0 0}}\n.searchbox{display:flex;gap:8px;margin:8px 0}.searchbox input,#note{flex:1;width:100%;min-width:0;background:#fff;border:1px solid var(--line);border-radius:14px;padding:11px 14px}\n.searchbox button,.coupon button{background:var(--plum);color:#fff;border:0;border-radius:14px;padding:9px 16px;font-weight:700}button:disabled{opacity:.45}\n#suggest li a{display:flex;justify-content:space-between;background:#fff;padding:11px 14px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--ink)}#suggest small{color:var(--mute)}\n.hero{background:var(--plum);color:#fff;border-radius:18px;padding:14px 16px}.hero p{font-size:13px;color:#e2d6e8}.hero .rate{background:var(--lime);color:var(--plum)}\n.vegtoggle{display:inline-flex;gap:6px;align-items:center;font-size:13px}\n.dish{display:flex;gap:12px;padding:14px 0 22px;border-bottom:1px solid var(--line)}.dtext{flex:1;min-width:0}\n.desc{font-size:13px;color:var(--mute)}s{color:var(--mute)}\n.tag{font-style:normal;font-size:11px;background:#efe8f2;color:var(--plum);border-radius:6px;padding:1px 7px;margin-right:4px}.tag.hot{background:#fbe6d8;color:#99461a}\n.bolt{font-style:normal;font-size:11px;background:var(--lime);border-radius:6px;padding:1px 6px;white-space:nowrap}\n.pic{position:relative;width:104px;flex:none;height:104px}.pic img{width:104px;height:104px;border-radius:16px;display:block;background:var(--line)}\n.add,.sold{position:absolute;bottom:-12px;left:12px;right:12px;text-align:center;background:#fff;border:1.5px solid var(--plum);color:var(--plum);border-radius:12px;font-weight:700;padding:6px 0;font-size:14px}\n.sold{border-color:var(--line);color:var(--mute);font-size:12px}\n.warn{background:#fdecd9;border:1px solid #efc28f;border-radius:14px;padding:10px 14px;margin:8px 0}.warn ul{list-style:disc;padding-left:18px}\n.box{display:block;background:#fff;border-radius:18px;padding:12px 16px;margin:12px 0;color:inherit;text-decoration:none}.box h2{margin-top:0}\n.cline{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.cline>div:first-child{flex:1;min-width:0}.cline small{display:block;color:var(--mute);font-size:12px}.cline>span{width:66px;text-align:right}\n.cline+#note{margin-top:10px}\n.stepper{display:flex;align-items:center;gap:4px;border:1.5px solid var(--plum);border-radius:12px;color:var(--plum)}.stepper button{background:none;border:0;padding:6px 12px;font-size:18px}\n.bill{width:100%;border-collapse:collapse}.bill th{text-align:left;font-weight:400;padding:3px 0}.bill td{text-align:right}.bill .discount{color:#3c7d2c}.bill .total th,.bill .total td{border-top:1px dashed var(--mute);font-weight:800;font-size:17px;padding-top:8px}\n.big{display:block;width:100%;background:var(--lime);color:var(--plum);border:0;border-radius:16px;padding:14px;font-weight:800;font-size:16px;text-align:center;text-decoration:none;margin:10px 0}\n.ghost{display:block;width:100%;background:none;border:1.5px solid var(--plum);color:var(--plum);border-radius:14px;padding:10px;margin:8px 0;font-weight:600}\n.err{color:#a32b3f;font-weight:600}.err:empty{display:none}.ok{color:#3c7d2c}\n.empty{text-align:center;color:var(--mute);padding:28px 10px}\n.coupon{border:1.5px dashed var(--plum2);border-radius:14px;padding:10px 12px;margin:10px 0;background:#fff;font-size:13px}.code{font-family:ui-monospace,monospace;font-size:15px;letter-spacing:1px}\n.deal b{color:var(--plum)}.deal small{display:block;color:var(--mute)}\nfieldset{border:0;background:#fff;border-radius:16px;padding:8px 14px;margin:10px 0;min-width:0}legend{float:left;width:100%;font-weight:700;padding:4px 0}legend+*{clear:both}\nfieldset label{display:flex;gap:10px;align-items:center;padding:8px 0;clear:both}fieldset label span{margin-left:auto;font-size:13px}small{color:var(--mute)}\ninput[type=radio],input[type=checkbox]{width:18px;height:18px;accent-color:var(--plum);flex:none}\n.tips label{display:inline-flex;clear:none;margin-right:14px}.tips legend+label{clear:both}\n#veil{position:fixed;inset:0;background:#1a0f1f99;z-index:8}\n#sheet{position:fixed;left:0;right:0;bottom:0;max-width:540px;margin:0 auto;max-height:85vh;overflow:auto;background:var(--bg);border-radius:24px 24px 0 0;padding:14px 16px 20px;z-index:9;animation:up .22s ease-out}\n@keyframes up{from{transform:translateY(100%)}to{transform:none}}\n.x{float:right;border:0;background:#fff;border-radius:50%;width:34px;height:34px}#sheet h2{margin-top:6px}\n.areas{display:grid;grid-template-columns:1fr 1fr;gap:10px}.areas button{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 8px;font-weight:700;color:var(--plum)}\n.sheetfoot{display:flex;gap:12px;align-items:center;position:sticky;bottom:-20px;background:var(--bg);padding:8px 0}.sheetfoot .big{margin:0}\n#toast{position:fixed;left:20px;right:20px;top:76px;margin:0 auto;max-width:420px;background:#231a27;color:#fff;border-radius:14px;padding:11px 16px;z-index:12;text-align:center}\n.notice{background:var(--plum);color:#fff;border-radius:16px;padding:12px 16px}\n.steps{display:flex;margin:14px 0 8px;gap:4px}.steps li{flex:1;text-align:center;font-size:12px;color:var(--mute);border-top:6px solid var(--line);padding-top:6px}.steps .done{border-color:var(--plum)}.steps .now{border-color:var(--lime);color:var(--ink);font-weight:700}\n","postbox.client.js":"// The postbox in the browser: asks for the newest messages every few seconds while one looks at it.\n(function () {\n  'use strict';\n  var API = document.currentScript.getAttribute('data-api') || '', box = document.getElementById('post'), say = document.getElementById('say'), field = document.getElementById('name');\n  var name = new URLSearchParams(location.search).get('for') || '', last = '';\n  function esc(v) { return String(v).replace(/[&<>\"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]; }); }\n  function look() {\n    if (!name) { say.textContent = 'Type a name to see its post.'; return; }\n    fetch(API + '/api/messages?for=' + encodeURIComponent(name)).then(function (r) { return r.json(); }).then(function (d) {\n      var text = JSON.stringify(d.messages || []);\n      if (text === last) return;\n      last = text;\n      box.innerHTML = (d.messages || []).map(function (m) {\n        var code = /\\b\\d{6}\\b/.exec(m.words);\n        return '<li><b>' + esc(m.from) + '</b><small>' + esc(m.at) + '</small><p>' + esc(m.words) + '</p>' + (code ? '<button type=\"button\" data-code=\"' + code[0] + '\">Copy the code</button>' : '') + '</li>';\n      }).join('');\n      say.textContent = d.error || (d.messages && d.messages.length ? '' : 'No post for ' + name + ' yet.');\n    }).catch(function () { say.textContent = 'The postbox can’t be reached.'; });\n  }\n  field.value = name;\n  document.getElementById('who').addEventListener('submit', function (e) {\n    e.preventDefault(); name = field.value.trim(); last = '';\n    history.replaceState(null, '', location.pathname + (name ? '?for=' + encodeURIComponent(name) : '')); box.innerHTML = ''; look();\n  });\n  box.addEventListener('click', function (e) {\n    var b = e.target.closest('button[data-code]');\n    if (b && navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-code')).then(function () { b.textContent = 'Copied'; });\n  });\n  setInterval(function () { if (!document.hidden && name) look(); }, 4000);\n  look();\n})();\n","postbox.css":":root{--deep:#14403a;--sun:#f4b63f;--paper:#fbf6ea;--ink:#1f2a27;--mute:#64706c}\n*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.5 Georgia,\"Noto Serif\",serif}\nheader{display:flex;gap:10px;align-items:center;background:var(--deep);color:#fff;padding:14px 18px}h1{margin:0;font-size:22px;font-weight:400;letter-spacing:.5px}\nmain{max-width:560px;margin:0 auto;padding:18px}label{display:block;margin-bottom:6px}#who div{display:flex;gap:8px}\ninput{flex:1;min-width:0;font:inherit;padding:11px 12px;border:1px solid #cfc6ae;border-radius:6px;background:#fff}\nbutton{font:inherit;border:0;border-radius:6px;background:var(--deep);color:#fff;padding:10px 18px;cursor:pointer}\nul{list-style:none;margin:18px 0 0;padding:0}li{background:#fff;border-left:5px solid var(--sun);border-radius:4px;padding:12px 14px;margin-bottom:12px}\nli b{display:block}li small{color:var(--mute)}li p{margin:6px 0}li button{background:none;color:var(--deep);border:1px solid var(--deep);padding:5px 12px;font-size:14px}\n#say{color:var(--mute);text-align:center}footer{color:var(--mute);font-size:13px;text-align:center;padding:24px}\n","rocket.client.js":"// Rasoi Rocket in the browser. The screen is named in the hash; everything comes from POST /graph.\n(function () {\n  'use strict';\n  var stage = document.getElementById('stage'), layer = document.getElementById('layer'), noteBox = document.getElementById('note');\n  var cookieBar = document.getElementById('cookies'), where = document.getElementById('where');\n  var boot = null, cart = null, turn = 0, noteTimer = 0, skew = 0, endsAt = 0, after = null, loading = false, watcher = null;\n  var filters = { q: '', veg: '', rating: '', fast: '', offers: '', sort: 'best' };\n\n  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>\"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]; }); }\n  function money(p) {\n    var a = Math.abs(p), w = String(Math.floor(a / 100));\n    if (w.length > 3) w = w.slice(0, -3).replace(/\\B(?=(\\d\\d)+(?!\\d))/g, ',') + ',' + w.slice(-3);\n    return (p < 0 ? '−₹' : '₹') + w + (a % 100 ? '.' + ('0' + a % 100).slice(-2) : '');\n  }\n  function gql(name, vars) {\n    return fetch('/graph', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: name, vars: vars || {} }) })\n      .then(function (r) { return r.json(); })\n      .catch(function () { return { errors: [{ message: 'Lost contact. Try again.', code: 'NETWORK' }] }; });\n  }\n  function firstError(r) { return r.errors ? r.errors[0] : null; }\n  function note(text) {\n    noteBox.textContent = text; noteBox.hidden = false;\n    clearTimeout(noteTimer); noteTimer = setTimeout(function () { noteBox.hidden = true; }, 2200);\n  }\n  function setCart(c) { cart = c || null; document.getElementById('count').textContent = cart ? cart.count : ''; }\n  function setClock(c) { if (c) { skew = c.serverNow - Date.now(); endsAt = c.dealsEndAt; tick(); } }\n  function tick() {\n    var left = Math.max(0, Math.round((endsAt - (Date.now() + skew)) / 1000));\n    var text = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);\n    Array.prototype.forEach.call(document.querySelectorAll('.countdown'), function (e) { e.textContent = text; });\n  }\n  setInterval(tick, 1000);\n  function cookie(name) { return new RegExp('(?:^|; )' + name + '=1').test(document.cookie); }\n  function keep(name) { document.cookie = name + '=1; path=/; max-age=2592000; samesite=lax'; }\n  function areaName() { var n = ''; boot.areas.forEach(function (a) { if (a.id === boot.area) n = a.name; }); return n; }\n  function showWhere() { where.textContent = boot.area ? '📍 ' + areaName() : '📍 Set delivery area'; }\n\n  /* ---- layers: the app advert and the area chooser ---- */\n  function openLayer(html, kind) { layer.innerHTML = html; layer.className = kind; layer.hidden = false; }\n  function closeLayer() { layer.hidden = true; layer.innerHTML = ''; }\n  function appLayer() {\n    openLayer('<div class=\"card app\"><div class=\"x\" data-act=\"noapp\">✕</div><div class=\"ship\">🚀</div><h2>Get our app</h2><p>Faster lift-off, deals that never wait. (There is no app: this is a test shop.)</p>' +\n      '<div class=\"solid\" role=\"button\" data-act=\"getapp\">Install</div><div class=\"plain\" data-act=\"noapp\">Continue in browser</div></div>', 'full');\n  }\n  function areaLayer() {\n    openLayer('<div class=\"card\"><div class=\"x\" data-act=\"closelayer\">✕</div><h2>Where do we land?</h2><p>Prices and times depend on the area.</p><div class=\"areas\">' +\n      boot.areas.map(function (a) { return '<div class=\"area\" role=\"button\" tabindex=\"0\" data-act=\"area\" data-id=\"' + a.id + '\">' + esc(a.name) + '</div>'; }).join('') + '</div></div>', 'sheet');\n  }\n\n  /* ---- explore: the endless list ---- */\n  function cardHtml(r) {\n    return '<div class=\"place' + (r.open ? '' : ' closed') + '\" data-go=\"#/r/' + r.id + '\"><div class=\"art\">' + r.art + (r.offer ? '<span class=\"tag\">' + esc(r.offer) + '</span>' : '') + (r.promoted ? '<span class=\"ad\">Promoted</span>' : '') + '</div>' +\n      '<div class=\"info\"><h3>' + esc(r.name) + '</h3><span class=\"stars\">★ ' + r.rating.toFixed(1) + ' <small>(' + r.ratings + ')</small></span>' +\n      '<p>' + (r.veg ? '<i class=\"veg\"></i>Pure veg · ' : '') + esc(r.cuisine) + (r.minutes ? ' · ' + r.minutes + ' min · ' + r.km + ' km' : '') + (r.priceForTwo ? ' · ₹' + r.priceForTwo / 100 + ' for two' : '') + '</p>' +\n      (r.open ? '' : '<p class=\"shut\">' + esc(r.openText) + '</p>') + (r.matches && r.matches.length ? '<p class=\"has\">On the menu: ' + r.matches.map(esc).join(', ') + '</p>' : '') + '</div></div>';\n  }\n  function chip(k, label) { return '<div class=\"chip' + (filters[k] ? ' on' : '') + '\" data-act=\"filter\" data-key=\"' + k + '\">' + label + '</div>'; }\n  function explore() {\n    stage.innerHTML = (boot.banner ? '<div class=\"banner\">SECRET BOOSTER <b>' + esc(boot.banner.code) + '</b><small>' + esc(boot.banner.words) + '</small></div>' : '') +\n      '<div class=\"flash\" data-go=\"#/deals\">⚡ Lightning deals end in <b class=\"countdown\">–</b></div>' +\n      '<form id=\"find\"><input id=\"q\" type=\"search\" placeholder=\"Hunt a dish or a kitchen\" autocomplete=\"off\" value=\"' + esc(filters.q) + '\"></form>' +\n      '<div class=\"chips\">' + chip('veg', 'Veg') + chip('rating', '4★ up') + chip('fast', '< 30 min') + chip('offers', 'Offers') +\n      '<select id=\"sort\" aria-label=\"Sort\">' + boot.sorts.map(function (s) { return '<option value=\"' + s[0] + '\"' + (filters.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>' +\n      (boot.area ? '' : '<div class=\"needarea\" role=\"button\" data-act=\"pickarea\">Set your delivery area to see prices and times →</div>') +\n      '<div id=\"feed\"></div><div id=\"more\" class=\"spin\">Loading…</div>';\n    after = 0; loading = false;\n    if (watcher) watcher.disconnect();\n    watcher = new IntersectionObserver(function (seen) { if (seen[0].isIntersecting) more(); }, { rootMargin: '60px' });\n    watcher.observe(document.getElementById('more'));\n    tick();\n  }\n  function more() {\n    if (loading || after === null) return;\n    loading = true;\n    var mine = turn, vars = { after: after };\n    Object.keys(filters).forEach(function (k) { if (filters[k]) vars[k] = filters[k]; });\n    gql('Feed', vars).then(function (r) {\n      var feed = document.getElementById('feed'), tail = document.getElementById('more');\n      if (mine !== turn || !feed) return;\n      loading = false;\n      if (firstError(r)) { tail.textContent = firstError(r).message; return; }\n      setClock(r.data.clock);\n      feed.insertAdjacentHTML('beforeend', r.data.nodes.map(cardHtml).join(''));\n      after = r.data.next;\n      if (after === null) { tail.className = 'end'; tail.textContent = r.data.total ? 'That is all ' + r.data.total + ' of them.' : 'Nothing out there. Try fewer filters.'; }\n      else if (tail.getBoundingClientRect().top < innerHeight + 60) more();\n    });\n  }\n\n  /* ---- a kitchen ---- */\n  var shown = null, open = null;\n  function priceHtml(z) { return z.price === null ? '<span class=\"hidden-price\">set area for price</span>' : (z.old > z.price ? '<s>' + money(z.old) + '</s> ' : '') + '<b>' + money(z.price) + '</b>' + (z.deal ? ' <em>⚡' + z.deal + '%</em>' : ''); }\n  function panelHtml(d) {\n    var html = '';\n    if (d.sizes.length > 1) html += '<div class=\"group\"><h4>Size</h4>' + d.sizes.map(function (z, i) { return '<div class=\"opt' + (i ? '' : ' on') + '\" data-act=\"size\" data-id=\"' + z.id + '\">' + esc(z.label) + ' · ' + esc(z.note) + ' ' + priceHtml(z) + '</div>'; }).join('') + '</div>';\n    html += d.groups.map(function (g) {\n      return '<div class=\"group\" data-group=\"' + g.id + '\" data-one=\"' + (g.required ? 1 : '') + '\" data-max=\"' + g.max + '\"><h4>' + esc(g.name) + ' <small>' + (g.required ? 'pick one' : 'up to ' + g.max) + '</small></h4>' +\n        g.choices.map(function (c) { return '<div class=\"opt\" data-act=\"opt\" data-id=\"' + g.id + ':' + c.id + '\" data-price=\"' + c.price + '\">' + esc(c.name) + (c.price ? ' <b>+' + money(c.price) + '</b>' : '') + '</div>'; }).join('') + '</div>';\n    }).join('');\n    return html + '<p class=\"err\" role=\"alert\"></p><div class=\"addline\"><div class=\"qty\"><div data-act=\"less\">−</div><b>1</b><div data-act=\"more\">+</div></div><div class=\"solid\" role=\"button\" data-act=\"confirm\">Load into cart</div></div>';\n  }\n  function dishHtml(d, can) {\n    return '<div class=\"dish\" id=\"dish-' + d.id + '\" data-dish=\"' + d.id + '\"><div class=\"row\"><div class=\"pic\">' + d.picture + '</div><div class=\"txt\"><h4>' + (d.veg ? '<i class=\"veg\"></i>' : '<i class=\"veg non\"></i>') + esc(d.name) + '</h4>' +\n      '<p>' + (d.sizes.length > 1 ? 'from ' : '') + priceHtml(d.sizes[0]) + '</p><p class=\"dim\">' + esc(d.desc) + (d.best ? ' · Bestseller' : '') + (d.spicy ? ' · Spicy' : '') + (d.bogo ? ' · Pairs offer' : '') + '</p></div>' +\n      (d.soldOut ? '<span class=\"gone\">Sold out</span>' : can ? '<div class=\"plus\" data-act=\"plus\">+</div>' : '') + '</div><div class=\"panel\" hidden></div></div>';\n  }\n  function menuHtml(data) {\n    var can = data.delivers && data.restaurant.open;\n    return data.sections.length ? data.sections.map(function (s) { return '<h2>' + esc(s.name) + '</h2>' + s.dishes.map(function (d) { return dishHtml(d, can); }).join(''); }).join('') : '<p class=\"end\">No dish matches.</p>';\n  }\n  function kitchen(id) {\n    stage.innerHTML = '<div class=\"spin\">Fetching the menu…</div>';\n    var mine = turn;\n    gql('Restaurant', { id: id }).then(function (r) {\n      if (mine !== turn) return;\n      if (firstError(r)) { stage.innerHTML = '<p class=\"end\">' + esc(firstError(r).message) + '</p>'; return; }\n      var d = r.data, k = d.restaurant, f = d.fees;\n      shown = d; open = null;\n      stage.innerHTML = '<div class=\"back\" data-go=\"#/\">← All kitchens</div><h1>' + esc(k.name) + '</h1><p><span class=\"stars\">★ ' + k.rating.toFixed(1) + '</span> (' + k.ratings + ') · ' + esc(k.cuisine) + (k.minutes ? ' · ' + k.minutes + ' min · ' + k.km + ' km' : '') + '</p><p class=\"dim\">' + esc(k.openText) +\n        (f ? ' · delivery ' + money(f.delivery) + (f.freeAbove ? ', free above ' + money(f.freeAbove) : '') + ' · packing ' + money(f.packing) + ' a dish' + (f.busy ? ' · surge fee on' : '') + (f.rain ? ' · rain fee on' : '') : '') + '</p>' +\n        (!d.hasArea ? '<div class=\"needarea\" role=\"button\" data-act=\"pickarea\">Set your delivery area to see prices →</div>' : !d.delivers ? '<p class=\"warn\">Out of range for ' + esc(areaName()) + '.</p>' : !k.open ? '<p class=\"warn\">' + esc(k.openText) + '</p>' : '') +\n        '<form id=\"menufind\"><input id=\"mq\" type=\"search\" placeholder=\"Search this menu\" autocomplete=\"off\"></form><div id=\"menu\">' + menuHtml(d) + '</div>';\n      setClock(d.clock);\n    });\n  }\n  var menuTimer = 0;\n  function menuSearch(value) {\n    clearTimeout(menuTimer);\n    menuTimer = setTimeout(function () {\n      var mine = turn;\n      if (!shown) return;\n      gql('Restaurant', { id: shown.restaurant.id, q: value }).then(function (r) {\n        if (mine !== turn || firstError(r)) return;\n        shown = r.data; open = null;\n        document.getElementById('menu').innerHTML = menuHtml(r.data);\n      });\n    }, 250);\n  }\n  function findDish(id) {\n    var out = null;\n    shown.sections.forEach(function (s) { s.dishes.forEach(function (d) { if (d.id === id) out = d; }); });\n    return out;\n  }\n  function togglePanel(row) {\n    var d = findDish(row.getAttribute('data-dish')), panel = row.querySelector('.panel');\n    if (!boot.area) { areaLayer(); return; }\n    if (d.sizes.length === 1 && !d.groups.length) { send({ listing: shown.restaurant.id, dish: d.id, size: d.sizes[0].id, qty: 1 }); return; }\n    if (!panel.hidden) { panel.hidden = true; return; }\n    Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) { p.hidden = true; p.innerHTML = ''; });\n    open = d; panel.innerHTML = panelHtml(d); panel.hidden = false;\n  }\n  function toggleOption(el) {\n    var group = el.parentNode;\n    if (group.getAttribute('data-one')) Array.prototype.forEach.call(group.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === el); });\n    else if (el.classList.contains('on')) el.classList.remove('on');\n    else if (group.querySelectorAll('.opt.on').length < +group.getAttribute('data-max')) el.classList.add('on');\n    else note('Only ' + group.getAttribute('data-max') + ' here.');\n  }\n  function send(vars) {\n    gql('CartAdd', vars).then(function (r) {\n      var e = firstError(r);\n      if (e && e.code === 'CART_CONFLICT') {\n        openLayer('<div class=\"card\"><h2>Ditch the old cart?</h2><p>' + esc(e.message) + '</p><div class=\"solid\" role=\"button\" data-act=\"replace\">Start a new one</div><div class=\"plain\" role=\"button\" data-act=\"closelayer\">Keep my cart</div></div>', 'sheet');\n        layer.pending = vars;\n        return;\n      }\n      if (e && e.code === 'NEED_AREA') { areaLayer(); return; }\n      if (e) { var box = stage.querySelector('.panel:not([hidden]) .err'); if (box) box.textContent = e.message; else note(e.message); return; }\n      setCart(r.data.cart); closeLayer();\n      Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) { p.hidden = true; p.innerHTML = ''; });\n      note('Loaded into cart');\n    });\n  }\n\n  /* ---- cart and checkout ---- */\n  var couponError = '';\n  function billHtml(lines) { return '<div class=\"bill\">' + lines.map(function (l) { return '<div class=\"' + l.key + '\"><span>' + esc(l.label) + '</span><span>' + money(l.amount) + '</span></div>'; }).join('') + '</div>'; }\n  function couponsHtml(list) {\n    return list.map(function (c) {\n      return '<div class=\"coupon\"><b>' + c.code + '</b>' + (cart ? '<div class=\"use' + (c.applied ? ' on' : '') + '\" role=\"button\" data-act=\"coupon\" data-code=\"' + c.code + '\">' + (c.applied ? 'Applied' : 'Use') + '</div>' : '') +\n        '<p>' + esc(c.words) + (c.auto ? ' Applies by itself.' : '') + '</p>' + (c.left !== null ? '<p class=\"hot\">' + (c.left ? 'Only ' + c.left + ' left!' : 'All gone') + '</p>' : '') + (c.refusal ? '<p class=\"err\">' + esc(c.refusal) + '</p>' : '') + '</div>';\n    }).join('') || '<p class=\"end\">No coupons now.</p>';\n  }\n  function drawCart() {\n    if (!cart) { stage.innerHTML = '<h1>Cart</h1><p class=\"end\">Nothing on board yet.</p><div class=\"solid\" role=\"button\" data-go=\"#/\">Explore kitchens</div>'; return; }\n    stage.innerHTML = '<h1>Cart</h1><p>From <b data-go=\"#/r/' + cart.restaurant.id + '\" class=\"linkish\">' + esc(cart.restaurant.name) + '</b> · ' + cart.minutes + ' min</p>' +\n      cart.blocked.map(function (b) { return '<p class=\"warn\">' + esc(b) + '</p>'; }).join('') +\n      '<div class=\"box\">' + cart.lines.map(function (l) {\n        return '<div class=\"cline\"><div class=\"what\"><b>' + esc(l.name) + '</b><small>' + esc(l.label) + (l.label ? ' · ' : '') + money(l.unit) + ' each' + (l.soldOut ? ' · SOLD OUT' : '') + '</small></div>' +\n          '<div class=\"qty\"><div role=\"button\" aria-label=\"One less ' + esc(l.name) + '\" data-act=\"qty\" data-line=\"' + l.index + '\" data-qty=\"' + (l.qty - 1) + '\">−</div><b>' + l.qty + '</b><div role=\"button\" aria-label=\"One more ' + esc(l.name) + '\" data-act=\"qty\" data-line=\"' + l.index + '\" data-qty=\"' + (l.qty + 1) + '\">+</div></div><span>' + money(l.amount) + '</span></div>';\n      }).join('') + '<input id=\"knote\" maxlength=\"200\" placeholder=\"Note for the kitchen\" value=\"' + esc(cart.note) + '\"></div>' +\n      '<div class=\"box\"><h2>Boosters</h2><form id=\"couponform\"><input id=\"code\" placeholder=\"Got a code?\" autocomplete=\"off\"><div class=\"use\" role=\"button\" data-act=\"typed\">Apply</div></form>' +\n      '<p class=\"err\" role=\"alert\">' + esc(couponError || cart.couponProblem) + '</p>' +\n      (cart.coupon ? '<p class=\"good\"><b>' + cart.coupon + '</b> ' + (cart.automatic ? 'applied by itself' : 'applied') + ' · you save ' + money(cart.discount) + '</p>' : '') +\n      (cart.typedCoupon ? '<div class=\"plain\" data-act=\"uncoupon\">Remove ' + esc(cart.typedCoupon) + '</div>' : '') +\n      '<div class=\"plain\" role=\"button\" data-act=\"allcoupons\">View all boosters ▾</div><div id=\"boosters\"></div></div>' +\n      '<div class=\"box\"><h2>Flight bill</h2>' + billHtml(cart.bill) + '</div>' +\n      (cart.blocked.length ? '' : '<div class=\"solid wide\" role=\"button\" tabindex=\"0\" data-go=\"#/checkout\">Proceed · ' + money(cart.total) + '</div>');\n  }\n  function cartScreen() {\n    stage.innerHTML = '<div class=\"spin\">Counting…</div>';\n    var mine = turn;\n    gql('Cart').then(function (r) { if (mine !== turn) return; if (r.data) setCart(r.data.cart); drawCart(); });\n  }\n  function cartResult(r) {\n    var e = firstError(r);\n    couponError = e ? e.message : '';\n    if (r.data) setCart(r.data.cart); else if (e && e.cart !== undefined) setCart(e.cart);\n    if (location.hash === '#/cart') drawCart();\n  }\n  function checkout() {\n    stage.innerHTML = '<div class=\"spin\">Plotting the route…</div>';\n    var mine = turn;\n    gql('Checkout').then(function (r) {\n      if (mine !== turn) return;\n      var d = r.data;\n      setCart(d.cart);\n      if (!d.cart) { location.replace('#/cart'); return; }\n      var pills = function (name, items, first) { return '<div class=\"pills\" data-name=\"' + name + '\">' + items.map(function (o) { return '<div class=\"opt' + (o[0] === first ? ' on' : '') + '\" data-act=\"pill\" data-id=\"' + o[0] + '\">' + esc(o[1]) + '</div>'; }).join('') + '</div>'; };\n      stage.innerHTML = '<h1>Checkout</h1>' + (d.changes.length ? '<div class=\"warn changed\"><b>Heads up, things changed since you filled the cart:</b><ul>' + d.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' : '') +\n        d.cart.blocked.map(function (b) { return '<p class=\"warn\">' + esc(b) + '</p>'; }).join('') +\n        '<div class=\"box\"><h2>Landing pad</h2>' + pills('address', d.addresses.map(function (a) { return [a.id, a.label + ': ' + a.line]; }), 'a1') + '<h2>When</h2>' + pills('slot', d.slots.map(function (s) { return [s.id, s.label]; }), 'now') +\n        '<h2>Tip</h2>' + pills('tip', d.tips.map(function (t) { return [String(t), t ? money(t) : 'None']; }), '0') + '</div>' +\n        '<div class=\"box\"><h2>' + esc(d.cart.restaurant.name) + '</h2><p>' + d.cart.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + '</p>' + billHtml(d.cart.bill) + '<p class=\"dim\">A tip is added on top. Cash on delivery (test).</p></div>' +\n        (d.cart.blocked.length ? '<div class=\"solid wide\" role=\"button\" data-go=\"#/cart\">Back to cart</div>' : '<button class=\"solid wide\" type=\"button\" data-act=\"place\" data-total=\"' + d.cart.total + '\">Place order · ' + money(d.cart.total) + '</button>');\n    });\n  }\n  function placeOrder(button) {\n    var vars = { total: +button.getAttribute('data-total') };\n    Array.prototype.forEach.call(stage.querySelectorAll('.pills'), function (p) { var on = p.querySelector('.on'); vars[p.getAttribute('data-name')] = on && on.getAttribute('data-id'); });\n    button.disabled = true;\n    gql('PlaceOrder', vars).then(function (r) {\n      var e = firstError(r);\n      if (e) { note(e.message); if (e.code === 'BILL_CHANGED') checkout(); else button.disabled = false; return; }\n      setCart(null); location.hash = '#/orders/' + r.data.number;\n    });\n  }\n  function track(number) {\n    stage.innerHTML = '<div class=\"spin\">Raising mission control…</div>';\n    var mine = turn;\n    gql('Order', { number: number }).then(function (r) {\n      if (mine !== turn) return;\n      if (firstError(r)) { stage.innerHTML = '<p class=\"end\">' + esc(firstError(r).message) + '</p>'; return; }\n      var o = r.data.order;\n      stage.innerHTML = '<h1>Order ' + o.number + '</h1><p class=\"notice\">' + o.notice + '</p><div class=\"steps\">' + o.steps.map(function (s, i) { return '<div class=\"' + (i < o.status.step ? 'done' : i === o.status.step ? 'now' : '') + '\">' + s + '</div>'; }).join('') + '</div>' +\n        '<p>' + (o.status.step === 3 ? 'Delivered at ' + o.status.eta : 'Expected by ' + o.status.eta + ' · about ' + o.status.left + ' min') + '</p><div class=\"plain\" role=\"button\" data-act=\"refresh\">Refresh status</div>' +\n        '<div class=\"box\"><h2>' + esc(o.restaurant) + '</h2>' + o.lines.map(function (l) { return '<p>' + l.qty + ' × ' + esc(l.name) + ' <small>' + esc(l.label) + '</small> · ' + money(l.amount) + '</p>'; }).join('') + billHtml(o.bill) +\n        (o.tip ? '<p>Tip ' + money(o.tip) + ' · in all ' + money(o.paid) + '</p>' : '') + '<p class=\"dim\">' + esc(o.address) + ' · ' + esc(o.slot) + ' · placed ' + esc(o.placedAt) + '</p></div>';\n    });\n  }\n  function orders() {\n    stage.innerHTML = '<div class=\"spin\">Reading the log…</div>';\n    var mine = turn;\n    gql('Orders').then(function (r) {\n      if (mine !== turn) return;\n      stage.innerHTML = '<h1>Orders</h1>' + (r.data.orders.map(function (o) { return '<div class=\"box order\" data-go=\"#/orders/' + o.number + '\"><b>' + esc(o.restaurant) + '</b><p>' + o.number + ' · ' + money(o.paid) + ' · ' + o.status.state + '</p></div>'; }).join('') || '<p class=\"end\">No missions flown yet.</p>');\n    });\n  }\n  function deals() {\n    stage.innerHTML = '<div class=\"spin\">Scanning…</div>';\n    var mine = turn;\n    gql('Deals').then(function (r) {\n      if (mine !== turn) return;\n      var d = r.data;\n      stage.innerHTML = '<h1>Lightning deals</h1><div class=\"flash\">Gone in <b class=\"countdown\">–</b></div>' + (d.deals.map(function (x) {\n        return '<div class=\"box deal\" data-go=\"#/r/' + x.restaurantId + '\"><em>' + x.pct + '% OFF</em><b>' + esc(x.dish) + '</b><p>' + esc(x.restaurant) + (x.price ? ' · <s>' + money(x.old) + '</s> ' + money(x.price) : '') + '</p></div>';\n      }).join('') || '<p class=\"end\">None just now.</p>') + '<div class=\"again\" role=\"button\" data-act=\"refresh\">Scan again</div><h2>Boosters</h2>' + couponsHtml(d.coupons);\n      setClock(d.clock);\n    });\n  }\n\n  /* ---- which screen ---- */\n  function route() {\n    turn++;\n    couponError = ''; closeLayer(); noteBox.hidden = true;\n    if (watcher) { watcher.disconnect(); watcher = null; }\n    var parts = location.hash.replace(/^#\\/?/, '').split('/').filter(Boolean);\n    Array.prototype.forEach.call(document.querySelectorAll('#dock > div'), function (a) { a.classList.toggle('on', a.getAttribute('data-go') === '#/' + (parts[0] || '')); });\n    window.scrollTo(0, 0);\n    if (parts[0] === 'r') kitchen(parts[1]);\n    else if (parts[0] === 'cart') cartScreen();\n    else if (parts[0] === 'checkout') checkout();\n    else if (parts[0] === 'orders') { if (parts[1]) track(decodeURIComponent(parts[1])); else orders(); }\n    else if (parts[0] === 'deals') deals();\n    else explore();\n  }\n\n  function act(el) {\n    var a = el.getAttribute('data-act'), row = el.closest('.dish');\n    if (a === 'noapp') { keep('rr_app'); closeLayer(); if (!boot.area) areaLayer(); }\n    else if (a === 'getapp') note('There is no app to install. This is a test shop.');\n    else if (a === 'closelayer') closeLayer();\n    else if (a === 'pickarea') areaLayer();\n    else if (a === 'area') gql('SetArea', { area: el.getAttribute('data-id') }).then(function (r) { if (firstError(r)) return note(firstError(r).message); boot.area = r.data.area; setCart(r.data.cart); showWhere(); route(); });\n    else if (a === 'filter') { var k = el.getAttribute('data-key'); filters[k] = filters[k] ? '' : '1'; route(); }\n    else if (a === 'plus') togglePanel(row);\n    else if (a === 'size') { Array.prototype.forEach.call(el.parentNode.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === el); }); }\n    else if (a === 'opt') toggleOption(el);\n    else if ((a === 'less' || a === 'more') && row) { var b = row.querySelector('.addline b'); b.textContent = Math.max(1, Math.min(20, +b.textContent + (a === 'more' ? 1 : -1))); }\n    else if (a === 'confirm') {\n      var size = row.querySelector('.opt.on[data-act=size]');\n      send({ listing: shown.restaurant.id, dish: open.id, size: size ? size.getAttribute('data-id') : open.sizes[0].id,\n        extras: Array.prototype.map.call(row.querySelectorAll('.opt.on[data-act=opt]'), function (o) { return o.getAttribute('data-id'); }), qty: +row.querySelector('.addline b').textContent });\n    }\n    else if (a === 'replace') { var v = layer.pending; v.replace = true; closeLayer(); send(v); }\n    else if (a === 'qty') gql('CartQty', { line: +el.getAttribute('data-line'), qty: +el.getAttribute('data-qty') }).then(cartResult);\n    else if (a === 'typed') gql('ApplyCoupon', { code: document.getElementById('code').value }).then(cartResult);\n    else if (a === 'coupon') gql('ApplyCoupon', { code: el.getAttribute('data-code') }).then(function (r) { if (location.hash !== '#/cart') { note(firstError(r) ? firstError(r).message : 'Applied'); if (r.data) setCart(r.data.cart); } else cartResult(r); });\n    else if (a === 'uncoupon') gql('RemoveCoupon').then(cartResult);\n    else if (a === 'allcoupons') gql('Coupons').then(function (r) { var box = document.getElementById('boosters'); if (box) box.innerHTML = couponsHtml(r.data.coupons); });\n    else if (a === 'pill') { Array.prototype.forEach.call(el.parentNode.children, function (o) { o.classList.toggle('on', o === el); }); }\n    else if (a === 'place') placeOrder(el);\n    else if (a === 'refresh') route();\n  }\n  document.addEventListener('click', function (e) {\n    if (e.target === layer && layer.className === 'sheet') { closeLayer(); return; }\n    var el = e.target.closest('[data-act]');\n    if (el) { act(el); return; }\n    if (e.target.closest('#cookies .ok, #cookies .no')) { keep('rr_cookies'); cookieBar.hidden = true; return; }\n    var to = e.target.closest('[data-go]');\n    if (to) { var h = to.getAttribute('data-go'); if (location.hash === h) route(); else location.hash = h; }\n  });\n  document.addEventListener('keydown', function (e) {\n    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.tagName === 'DIV') { e.preventDefault(); e.target.click(); }\n  });\n  document.addEventListener('submit', function (e) {\n    e.preventDefault();\n    if (e.target.id === 'find') { filters.q = document.getElementById('q').value.trim(); route(); }\n    else if (e.target.id === 'couponform') gql('ApplyCoupon', { code: document.getElementById('code').value }).then(cartResult);\n  });\n  document.addEventListener('input', function (e) { if (e.target.id === 'mq') menuSearch(e.target.value); });\n  document.addEventListener('change', function (e) {\n    if (e.target.id === 'sort') { filters.sort = e.target.value; route(); }\n    else if (e.target.id === 'knote') gql('CartNote', { note: e.target.value }).then(function (r) { if (r.data) setCart(r.data.cart); });\n  });\n  where.addEventListener('click', areaLayer);\n  window.addEventListener('hashchange', route);\n\n  gql('Boot').then(function (r) {\n    if (firstError(r)) { stage.innerHTML = '<p class=\"end\">' + esc(firstError(r).message) + '</p>'; return; }\n    boot = r.data; showWhere(); setCart(boot.cart); setClock(boot.clock); route();\n    if (!cookie('rr_cookies')) cookieBar.hidden = false;\n    if (!cookie('rr_app')) setTimeout(appLayer, 700);\n    else if (!boot.area) areaLayer();\n  });\n})();\n","rocket.css":":root{--sky:#0b1026;--panel:#161d3f;--edge:#2b3566;--cyan:#4de1e8;--sun:#ffd23f;--ink:#eef1ff;--dim:#9aa3cc;--red:#ff7b9c}\n*{box-sizing:border-box}[hidden]{display:none!important}\nbody{margin:0;background:var(--sky) radial-gradient(#ffffff55 1px,transparent 1.5px);background-size:47px 53px;color:var(--ink);font:15px/1.45 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;padding-bottom:76px}\nh1{font-size:23px;margin:8px 0}h2{font-size:17px;margin:16px 0 8px;color:var(--cyan)}h3,h4{margin:0;font-size:16px}p{margin:4px 0}small,.dim{color:var(--dim);font-size:13px}s{color:var(--dim)}\ninput,select,button{font:inherit;color:inherit}\n[data-act],[data-go],[role=button],#cookies .no{cursor:pointer}\nheader{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 14px;border-bottom:2px solid var(--cyan);background:var(--sky)}\n.logo{font-weight:900;font-style:italic;letter-spacing:1px;font-size:19px;color:var(--sun);white-space:nowrap}.logo span{color:var(--cyan);margin-left:5px}\n#where{border:1px solid var(--edge);background:var(--panel);border-radius:8px;padding:7px 10px;font-size:13px}\nmain{max-width:520px;margin:0 auto;padding:12px}footer{text-align:center;color:var(--dim);font-size:12px;padding:16px}\n#dock{position:fixed;bottom:0;left:0;right:0;display:flex;background:var(--panel);border-top:1px solid var(--edge);z-index:5}\n#dock>div{flex:1;text-align:center;padding:16px 0 18px;font-weight:700;font-size:13px;color:var(--dim);text-transform:uppercase;letter-spacing:.5px}#dock>div.on{color:var(--cyan);box-shadow:inset 0 3px var(--cyan)}\n#count:not(:empty){background:var(--sun);color:var(--sky);border-radius:9px;padding:0 7px}\n.banner{border:2px solid var(--sun);border-radius:10px;padding:10px 12px;margin-bottom:10px;font-weight:800}.banner b{color:var(--sun);letter-spacing:2px}.banner small{display:block;font-weight:400}\n.flash{background:linear-gradient(90deg,#3a2470,#14506a);border-radius:10px;padding:10px 12px;font-weight:700;margin-bottom:10px}.countdown{color:var(--sun);font-family:ui-monospace,monospace;font-size:17px}\ninput,select{background:var(--panel);border:1px solid var(--edge);border-radius:8px;padding:11px;min-width:0}\n#find input,#menufind input{width:100%}#menufind{margin:10px 0}\n.chips{display:flex;gap:8px;overflow-x:auto;padding:10px 0}.chip,.chips select{flex:none;border:1px solid var(--edge);background:var(--panel);border-radius:8px;padding:7px 12px;font-size:13px}.chip.on{background:var(--cyan);color:var(--sky);border-color:var(--cyan);font-weight:700}\n.needarea{border:1px dashed var(--sun);color:var(--sun);border-radius:10px;padding:12px;margin:8px 0;font-weight:700}\n.place{background:var(--panel);border:1px solid var(--edge);border-radius:12px;overflow:hidden;margin-bottom:14px}.place.closed{opacity:.55}\n.art{position:relative;height:120px}.art svg{width:100%;height:100%;display:block}\n.tag,.ad{position:absolute;font-size:12px;font-weight:800;border-radius:6px;padding:3px 8px}.tag{left:8px;bottom:8px;background:var(--sun);color:var(--sky)}.ad{right:8px;top:8px;background:#000b;font-weight:400}\n.info{padding:10px 12px}.info h3{display:inline}.stars{color:var(--sun);font-weight:700;float:right}p .stars{float:none}.info p{font-size:13px;color:var(--dim);clear:both}.info .has{color:var(--cyan)}.info .shut{color:var(--red)}\n.spin{text-align:center;color:var(--dim);padding:24px}.spin::before{content:\"\";display:block;width:26px;height:26px;margin:0 auto 8px;border-radius:50%;border:3px solid var(--edge);border-top-color:var(--cyan);animation:turn .8s linear infinite}@keyframes turn{to{transform:rotate(360deg)}}\n.end{text-align:center;color:var(--dim);padding:20px}\n.back,.linkish{color:var(--cyan)}.linkish{text-decoration:underline}\n.veg{display:inline-block;width:10px;height:10px;border-radius:50%;background:#5ee27d;margin-right:6px}.veg.non{background:var(--red);border-radius:2px}\n.dish{border-bottom:1px solid var(--edge);padding:12px 0}.dish .row{display:flex;gap:10px;align-items:center}.pic svg{display:block;border-radius:10px;width:76px;height:76px}.txt{flex:1;min-width:0}\n.txt em{font-style:normal;color:var(--sun);font-size:12px}.hidden-price{color:var(--sun);font-size:13px}\n.plus{width:40px;height:40px;flex:none;border-radius:50%;background:var(--cyan);color:var(--sky);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800}\n.gone{font-size:12px;color:var(--red);width:40px;text-align:center}\n.panel{background:var(--panel);border-radius:10px;padding:10px 12px;margin-top:10px}.group h4{margin:8px 0 4px;font-size:14px}\n.opt{display:inline-block;border:1px solid var(--edge);border-radius:8px;padding:8px 12px;margin:0 6px 6px 0;font-size:13px}.opt.on{border-color:var(--cyan);background:#4de1e822;box-shadow:inset 0 0 0 1px var(--cyan)}\n.addline{display:flex;gap:10px;align-items:center;justify-content:space-between}\n.qty{display:flex;align-items:center;gap:2px;border:1px solid var(--edge);border-radius:8px}.qty div{padding:6px 12px;font-size:18px;color:var(--cyan)}\n.solid{display:block;background:var(--sun);color:var(--sky);border:0;border-radius:10px;padding:12px 18px;font-weight:900;text-align:center;text-transform:uppercase;letter-spacing:.5px}button.solid:disabled{opacity:.5}\n.wide{width:100%;margin:12px 0}.plain{color:var(--cyan);text-align:center;padding:10px;font-weight:700}\n.err{color:var(--red);font-weight:700}.err:empty{display:none}.good{color:#5ee27d}\n.warn{border-left:4px solid var(--red);background:#ff7b9c1f;border-radius:6px;padding:10px 12px;margin:8px 0}.warn ul{margin:6px 0 0;padding-left:18px}\n.box{background:var(--panel);border:1px solid var(--edge);border-radius:12px;padding:10px 12px;margin:12px 0}.box h2{margin-top:2px}\n.cline{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--edge)}.cline .what{flex:1;min-width:0}.cline small{display:block}.cline>span{width:66px;text-align:right}\n#knote{width:100%;margin-top:10px;background:var(--sky)}\n#couponform{display:flex;gap:8px}#couponform input{flex:1;background:var(--sky);text-transform:uppercase}\n.use{border:2px solid var(--cyan);color:var(--cyan);border-radius:8px;padding:8px 14px;font-weight:800;align-self:center}.use.on{background:var(--cyan);color:var(--sky)}\n.coupon{border:1px dashed var(--edge);border-radius:10px;padding:10px 12px;margin:8px 0;font-size:13px;overflow:hidden}.coupon>b{color:var(--sun);letter-spacing:2px;font-size:15px}.coupon .use{float:right}.coupon .hot{color:var(--sun)}\n.bill>div{display:flex;justify-content:space-between;padding:3px 0}.bill .discount{color:#5ee27d}.bill .total{border-top:1px solid var(--cyan);margin-top:4px;padding-top:8px;font-weight:900;font-size:18px}\n.pills{display:flex;flex-wrap:wrap}\n.deal em{font-style:normal;float:right;background:var(--sun);color:var(--sky);font-weight:900;border-radius:6px;padding:2px 8px}\n.again{color:var(--cyan);text-align:center;padding:8px;font-weight:700}\n.notice{border:2px solid var(--cyan);border-radius:10px;padding:12px}\n.steps{display:flex;gap:4px;margin:14px 0 8px}.steps div{flex:1;text-align:center;font-size:12px;color:var(--dim);border-top:6px solid var(--edge);padding-top:6px}.steps .done{border-color:var(--cyan)}.steps .now{border-color:var(--sun);color:var(--ink);font-weight:800}\n#layer{position:fixed;inset:0;z-index:10;background:#050818d9;display:flex;justify-content:center;padding:16px}\n#layer.full{align-items:center}#layer.sheet{align-items:flex-end;padding:0}\n#layer .card{position:relative;width:100%;max-width:420px;background:var(--panel);border:1px solid var(--cyan);border-radius:18px;padding:18px;max-height:90vh;overflow:auto}\n#layer.sheet .card{border-radius:18px 18px 0 0;max-width:540px}\n.app{text-align:center}.ship{font-size:64px}\n.x{position:absolute;right:12px;top:10px;padding:4px 8px;color:var(--dim);font-size:18px;cursor:pointer}\n.areas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.area{border:1px solid var(--edge);border-radius:10px;padding:18px 8px;text-align:center;font-weight:800}\n#cookies{position:fixed;left:8px;right:8px;bottom:70px;max-width:504px;margin:0 auto;z-index:8;background:#eef1ff;color:var(--sky);border-radius:12px;padding:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n#cookies p{width:100%}#cookies .ok{background:var(--sky);color:#fff;border-radius:8px;padding:8px 18px;font-weight:800}#cookies .no{padding:8px;text-decoration:underline}\n#note{position:fixed;left:20px;right:20px;top:70px;margin:0 auto;max-width:420px;background:var(--cyan);color:var(--sky);font-weight:800;border-radius:10px;padding:11px 16px;z-index:12;text-align:center}\n","thali.css":":root{--sea:#0f4c5c;--deep:#093540;--sand:#f6efe0;--shell:#fffaf0;--brass:#c9832f;--ink:#1f2a2d;--mute:#66757a;--line:#dccfb2}\n*{box-sizing:border-box}html{scroll-behavior:auto}\nbody{margin:0;background:var(--sand);color:var(--ink);font:15px/1.45 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;padding-bottom:70px}\nh1,h2,h3,.brand{font-family:Georgia,\"Times New Roman\",serif}h1{font-size:23px;margin:12px 0 4px}h2{font-size:18px;margin:8px 0}h3{font-size:16px;margin:0 0 3px}p{margin:4px 0}\na{color:var(--sea)}ul,ol{list-style:none;margin:0;padding:0}\nheader{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;background:var(--sea);color:var(--shell)}\n.brand{display:flex;gap:8px;align-items:center;color:var(--shell);text-decoration:none;font-size:20px;white-space:nowrap}\n.area{color:var(--shell);text-decoration:none;border:1px solid #ffffff66;border-radius:3px;padding:6px 10px;font-size:13px;text-align:right}\nnav{display:flex;background:var(--deep);border-bottom:4px double var(--brass)}\nnav a{flex:1;text-align:center;padding:10px 2px;color:var(--sand);text-decoration:none;font-size:13px}\nmain{max-width:520px;margin:0 auto;padding:10px 12px}\nfooter{max-width:520px;margin:20px auto 0;padding:14px;font-size:12px;color:var(--mute);text-align:center;border-top:1px solid var(--line)}\ninput,select,button{font:inherit;color:inherit}\ninput[type=search],input:not([type]),input[type=number],select{background:var(--shell);border:1px solid var(--line);border-radius:3px;padding:9px;min-width:0}\nbutton{background:var(--sea);color:var(--shell);border:0;border-radius:3px;padding:10px 14px;font-weight:600;cursor:pointer}\nbutton[disabled]{background:#9fb0b4}\n.search{display:flex;gap:6px;margin:8px 0}.search input{flex:1}\n.filters{margin:0 0 6px}.chips{display:flex;flex-wrap:wrap;gap:6px}\n.chip input{position:absolute;opacity:0}.chip span{display:inline-block;padding:7px 11px;border:1px solid var(--line);border-radius:3px;background:var(--shell);font-size:13px;cursor:pointer}\n.chip input:checked+span{background:var(--sea);color:var(--shell);border-color:var(--sea)}.chip input:focus-visible+span{outline:2px solid var(--brass)}\n.row{display:flex;gap:6px;margin-top:8px;align-items:end}.row label{flex:1;font-size:12px;color:var(--mute);min-width:0}.row select{width:100%;display:block;padding:7px;color:var(--ink)}\n.count{color:var(--mute);font-size:13px}\n.card{background:var(--shell);border:1px solid var(--line);outline:3px solid var(--shell);outline-offset:-7px;margin:0 0 12px;border-radius:4px;overflow:hidden}\n.card>a{display:block;color:inherit;text-decoration:none}.cover{position:relative;height:110px}.cover svg,.hero svg{width:100%;height:100%;display:block}\n.card.closed .cover svg{filter:grayscale(1) opacity(.55)}\n.cover em{position:absolute;font-style:normal;font-size:11px;padding:2px 8px;background:var(--shell);border-radius:2px}\n.promo{top:10px;left:10px}.shut{bottom:10px;right:10px;background:var(--ink)!important;color:#fff}\n.meta{padding:8px 14px 12px}.meta h2{margin:0}\n.facts{color:var(--mute);font-size:13px}.rate{color:#fff;background:#2f6f4e;border-radius:2px;padding:1px 6px;font-size:12px}\n.offer{color:#8a5212;font-weight:600;font-size:13px;border-top:1px dashed var(--line);padding-top:6px}.matches{font-size:13px}\n.pager{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:14px 0}.pager a,.pager b{padding:8px 12px;border:1px solid var(--line);background:var(--shell);text-decoration:none;border-radius:3px}.pager b{background:var(--sea);color:var(--shell)}\n.hero{height:130px;margin:-10px -12px 0;border-bottom:4px double var(--brass)}\n.jump{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}.jump a{white-space:nowrap;font-size:13px;padding:5px 10px;border:1px solid var(--line);background:var(--shell);border-radius:20px;text-decoration:none}\n.section{margin:18px 0 6px;border-bottom:4px double var(--line);padding-bottom:3px}\n.dish{padding:12px 0;border-bottom:1px solid var(--line)}.dtop{display:flex;gap:10px}.dtext{flex:1;min-width:0}\n.dpic svg{width:88px;height:88px;border-radius:50%;border:3px solid var(--shell);display:block}\n.price s{color:var(--mute)}.desc{color:var(--mute);font-size:13px}\n.tags span{display:inline-block;font-size:11px;border:1px solid var(--brass);color:#8a5212;border-radius:2px;padding:0 6px;margin-right:4px}.tags .hot{border-color:#a3352a;color:#a3352a}\n.bolt{font-style:normal;font-size:11px;background:#ffe08a;color:#5a3d00;padding:1px 6px;border-radius:2px;white-space:nowrap}\n.veg{display:inline-block;width:12px;height:12px;border:2px solid;border-radius:2px;margin-right:6px;position:relative;vertical-align:-1px}\n.veg::after{content:\"\";position:absolute;inset:2px;border-radius:50%;background:currentColor}.veg.yes{color:#2f6f4e}.veg.no{color:#8c2f39}\n.veg.no::after{border-radius:0}\n.sold{color:#8c2f39;font-weight:600;font-size:13px}\ndetails{margin-top:8px}summary{cursor:pointer;display:inline-block;border:1px solid var(--sea);color:var(--sea);border-radius:3px;padding:7px 14px;font-weight:600;font-size:14px}\nfieldset{border:1px solid var(--line);border-radius:3px;margin:8px 0;padding:6px 10px;background:var(--shell);min-width:0}legend{font-weight:600;font-size:13px}\nfieldset label{display:flex;gap:8px;align-items:center;padding:5px 0}fieldset label span{margin-left:auto;font-size:13px}small{color:var(--mute)}\n.addrow{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px}.addrow input{width:64px}\n.flash{padding:10px 12px;border-radius:3px;border-left:5px solid}.flash.good{background:#e2efe4;border-color:#2f6f4e}.flash.bad{background:#f8e2d6;border-color:#a3352a}\n.banner{background:var(--deep);color:var(--sand);padding:10px 12px;border-radius:3px;margin-bottom:10px;font-size:13px;border:1px solid var(--brass)}\n.cartbar{position:fixed;left:8px;right:8px;bottom:8px;max-width:504px;margin:0 auto;display:flex;justify-content:space-between;background:var(--brass);color:#1d1305;font-weight:700;padding:14px;border-radius:4px;text-decoration:none;box-shadow:0 4px 14px #0003}\n.cartlines li{display:flex;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}.cartlines li>div:first-child{flex:1;min-width:0}.cartlines small{display:block}\n.stepper{display:flex;align-items:center;gap:6px;border:1px solid var(--sea);border-radius:3px}.stepper form{margin:0}.stepper button{background:none;color:var(--sea);padding:6px 11px;font-size:17px}\n.amount{width:72px;text-align:right}\n.box{background:var(--shell);border:1px solid var(--line);border-radius:4px;padding:10px 12px;margin:12px 0}fieldset.box{margin:12px 0}\n.error{color:#a3352a;font-weight:600}.applied{color:#2f6f4e}\n.link{background:none;color:var(--sea);text-decoration:underline;padding:4px 0;font-weight:400}.inline{margin:0}\n.coupons li{border:1px dashed var(--brass);border-radius:3px;padding:10px;margin:8px 0;background:var(--shell);font-size:13px}\n.code{font-family:ui-monospace,monospace;font-size:15px;letter-spacing:1px}.coupons em{font-style:normal;font-size:11px;background:var(--sand);padding:1px 6px}.coupons .left{background:#ffe08a}\n.why{color:#a3352a}\n.bill{width:100%;border-collapse:collapse}.bill th{text-align:left;font-weight:400;padding:3px 0}.bill td{text-align:right}.bill .discount{color:#2f6f4e}\n.bill .total th,.bill .total td{border-top:4px double var(--line);font-weight:700;font-size:17px;padding-top:6px}\n.big{display:block;width:100%;text-align:center;background:var(--sea);color:var(--shell);padding:14px;border-radius:4px;font-weight:700;text-decoration:none;font-size:16px;margin:10px 0}\n.plainbtn{display:block;width:100%;background:var(--shell);color:var(--sea);border:1px solid var(--sea)}\n.areas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.areas button{background:var(--shell);color:var(--sea);border:1px solid var(--sea);padding:22px 8px;font-family:Georgia,serif;font-size:16px}.areas button.on{background:var(--sea);color:var(--shell)}\n.tips label{display:inline-flex;margin-right:14px}\n.steps{display:flex;margin:14px 0 6px;counter-reset:s}.steps li{flex:1;text-align:center;font-size:12px;color:var(--mute);border-top:5px solid var(--line);padding-top:6px}\n.steps .done{border-color:var(--sea)}.steps .now{border-color:var(--brass);color:var(--ink);font-weight:700}\n.test{background:var(--deep);color:var(--sand);padding:12px;border-radius:4px}\n.summary li,.deals li{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--line)}\n.orders li a{display:block;background:var(--shell);border:1px solid var(--line);padding:10px 12px;margin:8px 0;text-decoration:none;border-radius:4px}\n.empty{padding:24px 8px;text-align:center;color:var(--mute)}\n","truth.css":"*{box-sizing:border-box}body{margin:0;background:#fbfbf7;color:#1c2321;font:15px/1.45 ui-monospace,Menlo,Consolas,monospace}\nmain{max-width:520px;margin:0 auto;padding:16px}h1{font-size:20px;margin:0 0 12px}h2{font-size:17px;margin:0 0 4px}\nform{display:grid;gap:8px;padding:12px;border:1px solid #c8ccc0;border-radius:8px;background:#fff}\nlabel{display:flex;gap:8px;align-items:center;justify-content:space-between}input:not([type=checkbox]),select{flex:1;max-width:260px;min-width:0;font:inherit;padding:6px}\nbutton{font:inherit;font-weight:700;padding:10px;background:#1c2321;color:#fff;border:0;border-radius:6px}\nsection{margin:16px 0;padding:12px;border:1px solid #c8ccc0;border-radius:8px;background:#fff}\ntable{width:100%;border-collapse:collapse}td{padding:2px 0}td+td{text-align:right}tr.total td{border-top:1px solid #1c2321;font-weight:700}\nul{padding-left:18px;margin:6px 0}.error{color:#9b1c31}footer{margin-top:24px;font-size:12px;color:#66706c}a{color:#14506e}\nlabel.tall{flex-direction:column;align-items:stretch;gap:2px}label.tall input{max-width:none;flex:none}\n"};

// ---- core/util.js ----
// Small helpers. Plain ECMAScript only: no URL, no Intl, no Date.now, no Math.random.

var IST_MS = 19800000;          // Asia/Kolkata is UTC+5:30 all year
var SLOT_MS = 600000;           // everything that varies, varies per ten minutes
var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function hashStr(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A seeded generator: the same parts always give the same numbers. */
function rng() {
  var a = hashStr(Array.prototype.join.call(arguments, '|'));
  function next() {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  next.int = function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); };
  next.pick = function (list) { return list[Math.floor(next() * list.length)]; };
  next.chance = function (p) { return next() < p; };
  return next;
}

/** One number in [0,1) from the parts. */
function roll() { return hashStr(Array.prototype.join.call(arguments, '|')) / 4294967296; }

/** The moment in shop time, cut to its ten-minute slot. */
function clock(now) {
  var n = Number(now);
  if (!isFinite(n) || n < 0 || n > 8e15) n = 0;
  var ist = n + IST_MS;
  var slot = Math.floor(ist / SLOT_MS);
  var day = Math.floor(slot / 144);
  var min = (slot - day * 144) * 10;
  var weekday = ((day + 4) % 7 + 7) % 7;
  var window = min < 660 ? 3 : min < 840 ? 0 : min < 1080 ? 1 : min < 1260 ? 2 : 3;
  // the night window (21:00 to 11:00) belongs to the day on which it began
  var windowDay = min < 660 ? day - 1 : day;
  return { now: n, ist: ist, slot: slot, day: day, min: min, weekday: weekday, window: window, windowDay: windowDay };
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }
function hhmm(min) { min = ((min % 1440) + 1440) % 1440; return pad2(Math.floor(min / 60)) + ':' + pad2(Math.floor(min % 60)); }
function timeText(now) { var d = new Date(now + IST_MS); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
function dateText(now) { var d = new Date(now + IST_MS); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ', ' + timeText(now); }
function isoText(now) {
  var d = new Date(now + IST_MS);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + 'T' + timeText(now) + ':00+05:30';
}
/** ISO time to milliseconds; without a zone it is shop time. null if it is no time. */
function parseIso(text) {
  var m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?)?\s*(Z|[+ -]\d\d:?\d\d)?$/.exec(String(text || '').trim());
  if (!m) return null;
  var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  var off = IST_MS;
  if (m[7] === 'Z') off = 0;
  else if (m[7]) {
    var z = m[7].replace(':', '');
    off = (z[0] === '-' ? -1 : 1) * ((+z.slice(1, 3)) * 60 + (+z.slice(3))) * 60000;
  }
  return t - off;
}

/** Paise to "₹1,249" or "₹1,249.50" (Indian digit grouping). */
function rupees(paise) {
  var neg = paise < 0;
  var p = Math.abs(Math.round(paise));
  var whole = String(Math.floor(p / 100));
  if (whole.length > 3) {
    var head = whole.slice(0, -3).replace(/\B(?=(\d\d)+(?!\d))/g, ',');
    whole = head + ',' + whole.slice(-3);
  }
  return (neg ? '−₹' : '₹') + whole + (p % 100 ? '.' + pad2(p % 100) : '');
}

function esc(v) {
  return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function decodePart(s) {
  try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { return s; }
}
/** "a=1&b=x" to { a: "1", b: "x" }. A repeated name keeps all values joined by commas. */
function parseQuery(s) {
  var out = Object.create(null);
  String(s || '').split('&').forEach(function (pair) {
    if (!pair) return;
    var i = pair.indexOf('=');
    var k = decodePart(i < 0 ? pair : pair.slice(0, i));
    var v = i < 0 ? '' : decodePart(pair.slice(i + 1));
    out[k] = k in out ? out[k] + ',' + v : v;
  });
  return out;
}
function makeQuery(obj) {
  return Object.keys(obj).filter(function (k) { return obj[k] !== '' && obj[k] !== undefined && obj[k] !== null; })
    .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]); }).join('&');
}
function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
function toInt(v, fallback) { var n = parseInt(v, 10); return isFinite(n) ? n : fallback; }

// ---- data/places.js ----
// Six made-up delivery areas and 45 made-up kitchens. x and y are kilometres on an invented town map.

var AREAS = [
  { id: 'neem', name: 'Neem Chowk', x: 3.0, y: 3.2 },
  { id: 'lantern', name: 'Lantern Park', x: 5.4, y: 3.6 },
  { id: 'kiln', name: 'Old Kiln Road', x: 6.6, y: 6.0 },
  { id: 'banyan', name: 'Banyan Circle', x: 3.6, y: 5.8 },
  { id: 'tamarind', name: 'Tamarind Heights', x: 1.6, y: 6.8 },
  { id: 'wharf', name: 'Saffron Wharf', x: 7.8, y: 1.8 }
];
var AREA_BY_ID = {};
AREAS.forEach(function (a) { AREA_BY_ID[a.id] = a; });

var SHOPS = [
  { id: 'dabba', host: 'dabbadash.localhost', name: 'Dabba Dash', platform: 700 },
  { id: 'thali', host: 'thalitide.localhost', name: 'Thali Tide', platform: 500 },
  { id: 'rocket', host: 'rasoirocket.localhost', name: 'Rasoi Rocket', platform: 900 }
];
var SHOP_BY_ID = {};
SHOPS.forEach(function (s) { SHOP_BY_ID[s.id] = s; });

// [style, shops it is on (d t r), name, name on the second shop, name on the third]
var KITCHEN_ROWS = [
  ['north', 'dtr', 'Copper Ladle Kitchen', 'The Copper Ladle', 'Copper Laddle Foods'],
  ['north', 'dtr', 'Shree Tulsi Vatika Veg', 'Sri Tulasi Vatika Pure Veg', 'Tulsi Vatika (Veg)'],
  ['north', 'dtr', 'Marigold Handi', 'Marigold Handi House', 'Handi Marigold'],
  ['north', 'dtr', 'Seven Spoons Dhaba', '7 Spoons Da Dhaba', 'Seven Spoon Dhaba'],
  ['biryani', 'dtr', 'Dum Lantern Biryani', 'Lantern Dum Biryani Co', 'Dum Laltain'],
  ['north', 'dt', 'Kesar Courtyard', 'Kesari Courtyard Dining'],
  ['north', 'dr', 'Nani Gulmohar Rasoi', "Gulmohar Nani's Kitchen"],
  ['north', 'tr', 'Blue Kettle Curry Co', 'BlueKettle Curries'],
  ['north', 'dt', 'Peepal Shade Pure Veg', 'Pipal Shade Veg'],
  ['north', 'dr', 'Tandoor Theory', 'The Tandoor Theory Grill'],
  ['north', 'tr', 'Ghee & Gud', 'Ghee n Gud Family Kitchen'],
  ['south', 'dt', 'Murmur Mandapam Tiffins', 'Mandapam Murmur Tiffin Room'],
  ['chinese', 'dr', 'Paper Crane Wok', 'PaperCrane Wok Express'],
  ['thali', 'tr', 'Brass Thali Samaj', 'Brass Thaali Samaaj'],
  ['cafe', 'dt', 'Crumb Orchard Cafe', 'Crumb Orchard Bakehouse'],
  ['north', 'd', 'Jamun Junction'], ['north', 't', 'Ivory Matka'], ['north', 'r', 'Tin Rocket Dhaba'],
  ['north', 'd', 'Sarson Field Kitchen'], ['north', 't', 'Cardamom Verandah'], ['north', 'r', 'Midnight Paratha Depot'],
  ['north', 'd', 'Hing & Haldi'], ['north', 't', 'Kulhad Corner Veg'], ['north', 'r', 'Amber Tawa'],
  ['north', 'd', 'Bori Bazaar Bhoj'], ['north', 't', 'Laung Leaf Table'],
  ['south', 'r', 'Coconut Grove Meals'], ['south', 'd', 'Ginger Sail Dosa Bar'], ['south', 't', 'Filter Drum House'],
  ['biryani', 'r', 'Handful of Saffron'], ['biryani', 'd', 'Pot Lid Biryani'], ['biryani', 't', 'Zafran Ferry'],
  ['chinese', 't', 'Red Kite Noodle Yard'], ['chinese', 'r', 'Wok This Lane'], ['chinese', 'd', 'Bamboo Pocket'],
  ['thali', 'd', 'Twelve Katori'], ['thali', 'r', 'Ghar Jaisa Dabba Co'],
  ['cafe', 'r', 'Pigeon Post Cafe'], ['cafe', 'd', 'Oven Moth Pizzeria'], ['cafe', 't', 'Little Ladder Sandwiches'],
  ['sweets', 'd', 'Mishri Mahal Sweets'], ['sweets', 't', 'Peda Parade'], ['sweets', 'r', 'Jalebi Orbit'],
  ['north', 't', 'Phulka Harbour'], ['north', 'r', 'Kadhai Comet']
];
var SHOP_LETTER = { d: 'dabba', t: 'thali', r: 'rocket' };
var ALWAYS_VEG = /Veg|Vatika|Mandapam|Thali Samaj|Sweets|Peda|Jalebi/;

var KITCHENS = KITCHEN_ROWS.map(function (row, i) {
  var r = rng('kitchen', i);
  var home = AREAS[i % AREAS.length];
  var shared = row[1].length > 1;
  var style = row[0];
  var open = { north: [660, 1410], biryani: [690, 1470], south: [420, 1350], chinese: [720, 1425],
    thali: [660, 1350], cafe: [480, 1380], sweets: [540, 1320] }[style].slice();
  if (i % 9 === 4) open = [1020, 1560];          // evenings and late nights only
  if (i % 11 === 6) open = [600, 960];           // lunch only
  if (i % 7 === 3) open[1] -= 90;                // shuts early
  return {
    id: i, style: style, shops: row[1].split('').map(function (c) { return SHOP_LETTER[c]; }), names: row.slice(2),
    veg: ALWAYS_VEG.test(row[2]) || i % 13 === 8,
    x: home.x + (r() - 0.5) * 2.4, y: home.y + (r() - 0.5) * 2.4,
    rating: (shared ? 40 : 37) + r.int(0, shared ? 7 : 10),   // tenths
    open: open, radius: 4.2 + r() * 2.4, prep: r.int(12, 24), level: 0.86 + r() * 0.32
  };
});

// ---- data/dishes.js ----
// The dish library. A "canon" is one dish whatever a shop calls it. Prices are rupees before a kitchen's own level.
// provides = how much of a canon one unit is: servings for gravies and rice, pieces for breads.

var CANON = {};
function canon(key, names, price, art, color, extra) {
  var c = { key: key, names: names, price: price, art: art, color: color, veg: true, spicy: false, unit: 'servings', desc: '' };
  for (var k in extra) c[k] = extra[k];
  CANON[key] = c;
}
canon('pbm', ['Paneer Butter Masala', 'Paneer Makhani', 'PBM', 'Butter Paneer', 'Paneer Makhanwala'], 219, 'curry', '#d9622b', { desc: 'Soft paneer in a tomato, butter and cashew gravy.', sized: true });
canon('kadai', ['Kadai Paneer', 'Paneer Karahi', 'Kadhai Paneer'], 225, 'curry', '#b8431f', { desc: 'Paneer tossed with peppers and crushed coriander.', spicy: true, sized: true });
canon('palak', ['Palak Paneer', 'Saag Paneer'], 209, 'curry', '#4f7a2a', { desc: 'Paneer in a smooth spinach gravy.', sized: true });
canon('dal', ['Dal Makhani', 'Maa ki Dal', 'Black Dal'], 179, 'curry', '#6b3218', { desc: 'Black lentils cooked overnight.', sized: true });
canon('daltadka', ['Dal Tadka', 'Yellow Dal Fry'], 149, 'curry', '#d9a521', { desc: 'Yellow lentils with a cumin and garlic temper.' });
canon('chole', ['Chole Masala', 'Pindi Chana'], 159, 'curry', '#7a3b1c', { desc: 'Chickpeas, dark and tangy.', spicy: true });
canon('chicken', ['Butter Chicken', 'Murgh Makhani'], 279, 'curry', '#c94f22', { desc: 'Tandoor chicken in butter gravy.', veg: false, sized: true });
canon('naan', ['Butter Naan', 'Makhan Naan', 'Naan (Butter)'], 55, 'bread', '#e7b95e', { desc: 'Leavened bread from the tandoor, brushed with butter.', unit: 'pieces', bogo: true });
canon('garlicnaan', ['Garlic Naan', 'Lehsuni Naan'], 69, 'bread', '#dcae55', { desc: 'Naan with garlic and coriander.', unit: 'pieces' });
canon('roti', ['Tandoori Roti', 'Whole Wheat Roti'], 25, 'bread', '#b98743', { desc: 'Plain whole wheat bread.', unit: 'pieces' });
canon('paratha', ['Lachha Paratha', 'Layered Paratha'], 59, 'bread', '#c98f3e', { desc: 'Flaky, layered, a little crisp.', unit: 'pieces' });
canon('jeera', ['Jeera Rice', 'Cumin Rice'], 129, 'rice', '#f1e3bd', { desc: 'Basmati with cumin.' });
canon('plain', ['Steamed Rice', 'Plain Rice'], 99, 'rice', '#f6f1e0', { desc: 'Plain basmati.' });
canon('vegbir', ['Veg Dum Biryani', 'Subz Biryani'], 189, 'rice', '#e3a02f', { desc: 'Vegetables and rice sealed and slow cooked. Comes with raita.', sized: true, spicy: true });
canon('chkbir', ['Chicken Dum Biryani', 'Murgh Biryani'], 249, 'rice', '#d98a22', { desc: 'Long grain rice layered with chicken.', veg: false, sized: true, spicy: true });
canon('raita', ['Boondi Raita', 'Mix Raita'], 59, 'curry', '#eee9d5', { desc: 'Cool curd with a pinch of spice.' });
canon('tikka', ['Paneer Tikka', 'Tandoori Paneer'], 229, 'skewer', '#e0742a', { desc: 'Char-grilled paneer and peppers.', spicy: true });
canon('gulab', ['Gulab Jamun (2 pcs)', 'Kala Jamun (2 pcs)'], 79, 'sweet', '#7c3416', { desc: 'Two warm dumplings in syrup.' });
canon('jalebi', ['Jalebi (150 g)', 'Desi Ghee Jalebi'], 89, 'sweet', '#e8891c', { desc: 'Crisp spirals in saffron syrup.' });
canon('kheer', ['Rice Kheer', 'Phirni'], 89, 'curry', '#f3e6c4', { desc: 'Milk pudding with nuts.' });
canon('lassi', ['Sweet Lassi', 'Punjabi Lassi'], 79, 'drink', '#f4ead0', { desc: 'Thick churned curd drink.' });
canon('chaas', ['Masala Chaas', 'Spiced Buttermilk'], 45, 'drink', '#e4ecd4', { desc: 'Thin, salty, with roasted cumin.' });
canon('lime', ['Fresh Lime Soda', 'Nimbu Soda'], 59, 'drink', '#d6e65a', { desc: 'Sweet, salted or both.' });
canon('papad', ['Masala Papad', 'Roasted Papad'], 29, 'bread', '#e6c98a', { desc: 'Crisp, with onion and chilli.', unit: 'pieces' });
canon('dosa', ['Masala Dosa', 'Potato Masala Dosa'], 119, 'dosa', '#d69a3a', { desc: 'Crisp rice crepe with potato filling.' });
canon('idli', ['Idli (3 pcs)', 'Steamed Idli Plate'], 69, 'dumpling', '#f5f2e8', { desc: 'With sambar and two chutneys.' });
canon('vada', ['Medu Vada (2 pcs)', 'Urad Vada'], 75, 'sweet', '#b9772c', { desc: 'Crisp lentil rings.', bogo: true });
canon('filter', ['Filter Coffee', 'Kaapi'], 49, 'drink', '#8a5a33', { desc: 'Strong, milky, in a steel tumbler style.' });
canon('noodles', ['Veg Hakka Noodles', 'Street Noodles'], 149, 'noodles', '#e2b04a', { desc: 'Wok-tossed with vegetables.', sized: true });
canon('manchurian', ['Veg Manchurian', 'Manchurian Gravy'], 159, 'curry', '#6e2f17', { desc: 'Vegetable balls in a soy and garlic sauce.', spicy: true });
canon('momo', ['Veg Momos (6 pcs)', 'Steamed Momos'], 99, 'dumpling', '#efe7d6', { desc: 'With a red chilli dip.', bogo: true });
canon('chilli', ['Chilli Paneer', 'Paneer Chilli Dry'], 199, 'skewer', '#c2371d', { desc: 'Crisp paneer, onion, green chilli.', spicy: true });
canon('pizza', ['Paneer Tikka Pizza', 'Tandoori Flatbread Pizza'], 249, 'pizza', '#e6a43c', { desc: 'Thin base, tikka, onion.', sized: true });
canon('sandwich', ['Grilled Veg Sandwich', 'Bombay Grill Toast'], 129, 'sandwich', '#d9a94f', { desc: 'Three layers, pressed and toasted.', bogo: true });
canon('fries', ['Peri Peri Fries', 'Masala Fries'], 109, 'noodles', '#efc33c', { desc: 'Hot and dusted.', spicy: true });
canon('coldcoffee', ['Cold Coffee', 'Iced Coffee Shake'], 119, 'drink', '#b98a63', { desc: 'Blended with ice.' });
canon('thali', ['Homestyle Thali', 'Full Meal Thali'], 199, 'thali', '#c99532', { desc: 'Two vegetables, dal, rice, three rotis, sweet.' });

var SECTION_OF = {
  pbm: 'Gravies', kadai: 'Gravies', palak: 'Gravies', dal: 'Gravies', daltadka: 'Gravies', chole: 'Gravies', chicken: 'Gravies',
  naan: 'Breads', garlicnaan: 'Breads', roti: 'Breads', paratha: 'Breads', jeera: 'Rice and biryani', plain: 'Rice and biryani',
  vegbir: 'Rice and biryani', chkbir: 'Rice and biryani', raita: 'Sides', papad: 'Sides', tikka: 'Starters', chilli: 'Starters',
  momo: 'Starters', fries: 'Starters', gulab: 'Sweets', jalebi: 'Sweets', kheer: 'Sweets', lassi: 'Drinks', chaas: 'Drinks',
  lime: 'Drinks', filter: 'Drinks', coldcoffee: 'Drinks', dosa: 'Tiffin', idli: 'Tiffin', vada: 'Tiffin', noodles: 'Wok',
  manchurian: 'Wok', pizza: 'From the oven', sandwich: 'Toasts', thali: 'Meals'
};
var SECTION_ORDER = ['Combos', 'Meals', 'Starters', 'Tiffin', 'Gravies', 'Breads', 'Rice and biryani', 'Wok', 'From the oven', 'Toasts', 'Sides', 'Sweets', 'Drinks'];

// What a kitchen of each style cooks: the first list always, the second by chance.
var STYLE_MENU = {
  north: [['pbm', 'naan', 'dal', 'roti', 'jeera'], ['kadai', 'palak', 'daltadka', 'chole', 'chicken', 'garlicnaan', 'paratha', 'plain', 'vegbir', 'raita', 'papad', 'tikka', 'gulab', 'kheer', 'lassi', 'chaas', 'lime', 'thali']],
  biryani: [['vegbir', 'chkbir', 'raita', 'gulab'], ['tikka', 'chilli', 'kheer', 'lime', 'chaas', 'jeera', 'pbm', 'naan']],
  south: [['dosa', 'idli', 'vada', 'filter'], ['jeera', 'plain', 'papad', 'lime', 'chaas', 'kheer', 'thali']],
  chinese: [['noodles', 'manchurian', 'momo', 'chilli'], ['fries', 'lime', 'coldcoffee', 'plain']],
  thali: [['thali', 'roti', 'dal', 'gulab'], ['pbm', 'naan', 'chole', 'jeera', 'papad', 'chaas', 'lassi', 'kheer']],
  cafe: [['sandwich', 'fries', 'coldcoffee', 'pizza'], ['lime', 'momo', 'noodles', 'filter', 'lassi']],
  sweets: [['gulab', 'jalebi', 'kheer', 'lassi'], ['sandwich', 'filter', 'chaas', 'papad', 'vada']]
};
var COMBOS = [
  { needs: ['pbm', 'naan'], names: ['Paneer Naan Combo', 'PBM Meal Box', 'Makhani Duo'], provides: { pbm: 1, naan: 2 } },
  { needs: ['dal', 'jeera'], names: ['Dal Chawal Bowl', 'Dal Rice Combo'], provides: { dal: 1, jeera: 1 } },
  { needs: ['pbm', 'naan', 'gulab'], names: ['Feast for Two', 'Paneer Party Pack'], provides: { pbm: 2, naan: 4, gulab: 1 } },
  { needs: ['noodles', 'manchurian'], names: ['Wok Combo', 'Noodle Manchurian Box'], provides: { noodles: 1, manchurian: 1 } },
  { needs: ['sandwich', 'coldcoffee'], names: ['Toast and Sip', 'Cafe Pair'], provides: { sandwich: 1, coldcoffee: 1 } },
  { needs: ['dosa', 'filter'], names: ['Tiffin Set', 'Dosa Coffee Combo'], provides: { dosa: 1, filter: 1 } }
];

// ---- engine/catalog.js ----
// Listings (a kitchen as one shop shows it), their menus, and what is true about them at a moment.

var LISTINGS = { dabba: [], thali: [], rocket: [] };

KITCHENS.forEach(function (k) {
  k.shops.forEach(function (shop, nth) {
    var r = rng('listing', shop, k.id);
    var list = LISTINGS[shop];
    var listing = {
      id: list.length + 1, shop: shop, kitchen: k,
      name: k.names[nth] || k.names[0],
      rating: Math.max(31, Math.min(49, k.rating + (nth ? r.int(-3, 3) : 0))) / 10,
      ratings: r.int(4, 420) * 10 + r.int(0, 9),
      level: k.level * (0.92 + r() * 0.17),
      extraMin: r.int(-3, 6),
      packing: r.pick([0, 500, 500, 800, 1000, 1500, 2500]),   // paise per unit
      feeBase: r.pick([1500, 2500, 2500, 3500, 4900]),
      freeAbove: r.chance(0.25) ? r.pick([39900, 49900, 69900]) : 0,
      smallBelow: r.pick([14900, 19900, 24900, 29900]),
      promoted: r.chance(0.16),
      _menu: null
    };
    list.push(listing);
  });
});

function listingOf(shop, id) {
  var list = own(LISTINGS, shop) ? LISTINGS[shop] : [];
  return list[toInt(id, 0) - 1] || null;
}

var SIZE_STYLES = [
  [['', 'serves 1', 1, 1]],
  [['Half', 'serves 1', 1, 1], ['Full', 'serves 2', 2, 1.72]],
  [['', 'serves 1', 1, 1]],
  [['Regular', 'serves 1', 1, 1], ['Large', 'serves 2', 2, 1.85]],
  [['', 'serves 2', 2, 1.7]]
];
var ADDONS = {
  Gravies: [['butter', 'Extra butter', 2500], ['cream', 'Extra cream', 3000], ['paneer', 'Extra paneer', 6000]],
  Breads: [['garlic', 'Garlic topping', 1500], ['seed', 'Nigella seeds', 500]],
  'Rice and biryani': [['raita', 'Extra raita', 3500], ['salan', 'Salan', 3000]],
  Wok: [['veg', 'Extra vegetables', 3000], ['sauce', 'Chilli sauce pot', 1000]],
  Tiffin: [['chutney', 'Extra chutney', 1500], ['ghee', 'Ghee on top', 2500]],
  'From the oven': [['cheese', 'Extra cheese', 6000], ['olive', 'Olives', 3000]],
  Toasts: [['cheese', 'Cheese slice', 2500], ['mayo', 'Mint mayo', 1500]]
};

function roundRupee(paise) { return Math.round(paise / 100) * 100; }

/** The fixed part of a menu: names, sizes, extras, regular prices. */
function menuOf(listing) {
  if (listing._menu) return listing._menu;
  var r = rng('menu', listing.shop, listing.kitchen.id);
  var style = STYLE_MENU[listing.kitchen.style];
  var keys = style[0].slice();
  style[1].forEach(function (k) { if (r.chance(0.55)) keys.push(k); });
  if (listing.kitchen.veg) keys = keys.filter(function (k) { return CANON[k].veg; });
  var dishes = [];
  function base(rupee, wobble) { return roundRupee(rupee * 100 * listing.level * (1 - wobble / 2 + r() * wobble)); }
  function add(d) { d.id = 'd' + (dishes.length + 1); dishes.push(d); return d; }

  keys.forEach(function (key) {
    var c = CANON[key];
    var name = r.pick(c.names);
    var price = base(c.price, 0.16);
    var section = SECTION_OF[key];
    var sizes = c.sized ? r.pick(SIZE_STYLES) : [['', '', 1, 1]];
    var variants = sizes.map(function (s, i) {
      var provides = {}; provides[key] = s[2];
      return { id: 'v' + (i + 1), label: s[0], note: s[1], price: roundRupee(price * s[3]), provides: provides };
    });
    var groups = [];
    if (section === 'Gravies' || section === 'Wok') {
      groups.push({ id: 'spice', name: 'How hot?', required: true, max: 1, choices: [
        { id: 'mild', name: 'Mild', price: 0 }, { id: 'medium', name: 'Medium', price: 0 }, { id: 'hot', name: 'Hot', price: 0 }] });
    }
    if (ADDONS[section] && r.chance(0.8)) {
      groups.push({ id: 'add', name: 'Add extras', required: false, max: 2, choices: ADDONS[section].map(function (a) {
        return { id: a[0], name: a[1], price: a[2] }; }) });
    }
    add({ canon: key, name: name, section: section, desc: c.desc, veg: c.veg, spicy: c.spicy, art: c.art, color: c.color,
      variants: variants, groups: groups, bogo: !!c.bogo, best: r.chance(0.18),
      fakeOld: r.chance(0.14) ? r.pick([1.25, 1.4, 1.6]) : 0 });      // a "was" price nobody was ever asked
    if (key === 'naan' && r.chance(0.45)) {
      var n = r.pick([2, 4]);
      add({ canon: key, name: name + ' Basket (' + n + ' pcs)', section: section, desc: n + ' of them in one basket.', veg: true, spicy: false,
        art: c.art, color: c.color, groups: [], bogo: false, best: false, fakeOld: 0,
        variants: [{ id: 'v1', label: '', note: n + ' pieces', price: roundRupee(price * n * (0.86 + r() * 0.16)), provides: { naan: n } }] });
    }
  });

  COMBOS.forEach(function (combo, ci) {
    if (!combo.needs.every(function (k) { return keys.indexOf(k) >= 0; }) || !r.chance(0.5)) return;
    var parts = [], list = 0;
    Object.keys(combo.provides).forEach(function (k) {
      parts.push(combo.provides[k] + ' × ' + CANON[k].names[0]);
      list += CANON[k].price * combo.provides[k];
    });
    var price = base(list * (0.82 + r() * 0.22), 0.06);
    var first = CANON[combo.needs[0]];
    add({ canon: 'combo' + ci, name: r.pick(combo.names), section: 'Combos', desc: parts.join(', ') + '.', veg: true, spicy: false,
      art: 'thali', color: first.color, groups: [], bogo: false, best: r.chance(0.3), fakeOld: r.chance(0.3) ? 1.3 : 0,
      variants: [{ id: 'v1', label: '', note: '', price: price, provides: combo.provides }] });
  });

  dishes.sort(function (a, b) { return SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section); });
  var byId = {};
  dishes.forEach(function (d) { byId[d.id] = d; });
  listing._menu = { dishes: dishes, byId: byId };
  return listing._menu;
}

function distanceKm(listing, areaId) {
  var a = AREA_BY_ID[areaId], k = listing.kitchen;
  var d = Math.sqrt((a.x - k.x) * (a.x - k.x) + (a.y - k.y) * (a.y - k.y)) * 1.25;   // roads are not straight
  return Math.round(Math.max(0.3, d) * 10) / 10;
}
function deliversTo(listing, areaId) { return distanceKm(listing, areaId) <= listing.kitchen.radius; }

function isOpen(listing, c) {
  var o = listing.kitchen.open;
  return (c.min >= o[0] && c.min < o[1]) || (c.min + 1440 < o[1]);
}
function openText(listing, c) {
  var o = listing.kitchen.open;
  return isOpen(listing, c) ? 'Open until ' + hhmm(o[1]) : 'Closed now · opens ' + hhmm(o[0]);
}

/** Rain is for the whole town, in half-hour steps, on some days. */
function isRaining(c) {
  if (roll('rainday', c.day) > 0.45) return false;
  var half = Math.floor(c.min / 30);
  var start = 24 + Math.floor(roll('rainstart', c.day) * 20), len = 2 + Math.floor(roll('rainlen', c.day) * 8);
  return (half >= start && half < start + len) || roll('shower', c.day, half) < 0.04;
}
/** 0 = calm, 1 = busy, 2 = very busy; per shop and ten minutes. */
function busyLevel(shop, c) {
  var peak = (c.min >= 750 && c.min < 870) || (c.min >= 1170 && c.min < 1320);
  var x = roll('busy', shop, c.day, c.slot);
  if (peak) return x < 0.3 ? 0 : x < 0.75 ? 1 : 2;
  return x < 0.92 ? 0 : 1;
}

function minutesFor(listing, areaId, c) {
  var jitter = Math.floor(roll('eta', listing.shop, listing.id, c.day, c.slot) * 5) - 2;
  var m = listing.kitchen.prep + distanceKm(listing, areaId) * 4 + listing.extraMin + busyLevel(listing.shop, c) * 4 + (isRaining(c) ? 7 : 0) + jitter;
  return Math.max(15, Math.round(m));
}

/** The charges that come with a listing, an area and a moment. The bill and the coupons both read these. */
function chargesFor(listing, areaId, c) {
  var km = distanceKm(listing, areaId);
  var busy = busyLevel(listing.shop, c);
  return {
    packing: listing.packing,
    delivery: listing.feeBase + roundRupee(Math.max(0, km - 2) * 800),
    freeAbove: listing.freeAbove,
    smallBelow: listing.smallBelow, small: 2900,
    busy: busy === 2 ? 2500 : busy === 1 ? 1200 : 0,
    rain: isRaining(c) ? 3000 : 0,
    platform: SHOP_BY_ID[listing.shop].platform
  };
}

/** The lightning deals of one shop in one ten-minute slot: listing id to { dish, pct }. */
var dealCache = {};
function lightningDeals(shop, c) {
  var key = shop + c.slot;
  if (dealCache[key]) return dealCache[key];
  var r = rng('lightning', shop, c.day, c.slot);
  var list = LISTINGS[shop], out = {}, n = 0, tries = 0;
  while (n < 7 && tries++ < 60) {
    var l = list[r.int(0, list.length - 1)];
    if (out[l.id] || !isOpen(l, c)) continue;
    var dish = r.pick(menuOf(l).dishes);
    out[l.id] = { dish: dish.id, pct: r.pick([20, 25, 30, 35, 40]) };
    n++;
  }
  if (Object.keys(dealCache).length > 600) dealCache = {};
  dealCache[key] = out;
  return out;
}
/** When the running lightning deals end. */
function slotEnd(c) { return (c.slot + 1) * SLOT_MS - IST_MS; }

function isSoldOut(listing, dish, c) {
  var x = roll('sold', listing.shop, listing.id, dish.id, c.day);
  if (x < 0.025) return true;
  if (x < 0.22) return c.min >= 1080 + Math.floor((x - 0.025) / 0.195 * 30) * 10;   // goes in the evening
  return false;
}

/** Price of a size now, with the crossed-out price if there is one. */
function priceNow(listing, dish, variant, c) {
  var deal = lightningDeals(listing.shop, c)[listing.id];
  if (deal && deal.dish === dish.id) {
    return { price: roundRupee(variant.price * (100 - deal.pct) / 100), old: variant.price, deal: deal.pct };
  }
  return { price: variant.price, old: dish.fakeOld ? roundRupee(variant.price * dish.fakeOld) : 0, deal: 0 };
}

// ---- engine/coupons.js ----
// Coupons. Each shop has its own; their numbers and whether they run change at 11:00, 14:00, 18:00 and 21:00.
// Kinds: percent (with cap), flat, freedel, bogo. Conditions: min, only some restaurants, hours, weekdays,
// first order, a bank card nobody has, a membership nobody has, a limited stock.

var BANK = 'Copper Leaf Bank';

// code, kind, options. "runs" = chance to be on in a window; value lists are drawn per window.
var COUPON_BOOK = {
  dabba: [
    { code: 'DABBA50', kind: 'percent', pct: [50], cap: [6000, 7500, 9000], min: [14900], runs: 0.85 },
    { code: 'TIFFIN125', kind: 'flat', off: [10000, 12500, 15000], min: [44900, 54900, 59900], runs: 0.8 },
    { code: 'SKIPFEE', kind: 'freedel', min: [19900, 29900], runs: 0.7 },
    { code: 'FIRSTDABBA', kind: 'percent', pct: [60], cap: [12000], min: [19900], first: true, runs: 1 },
    { code: 'TWINSTEEL', kind: 'bogo', min: [19900], where: 0.6, runs: 0.55 },
    { code: 'COPPER20', kind: 'percent', pct: [20], cap: [25000], min: [39900], bank: true, runs: 1 },
    { code: 'LAST12', kind: 'flat', off: [14000, 17500], min: [39900], stock: 12, runs: 0.6 },
    { code: 'RAINCHECK', kind: 'flat', off: [7000, 9000, 11000], min: [34900], banner: true, runs: 0.6 },
    { code: 'CLUBDABBA', kind: 'percent', pct: [35], cap: [30000], min: [29900], member: true, runs: 1 },
    { code: 'HOUSE', kind: 'percent', pct: [10, 15, 20], cap: [6000, 8000, 10000], min: [24900], where: 0.3, auto: true, runs: 0.9, title: 'Kitchen offer' }
  ],
  thali: [
    { code: 'HIGHTIDE', kind: 'percent', pct: [30, 40], cap: [8000, 11000, 13000], min: [29900], runs: 0.8 },
    { code: 'SAND100', kind: 'flat', off: [8000, 10000, 13000], min: [49900, 59900], runs: 0.85 },
    { code: 'FERRY', kind: 'freedel', min: [24900, 34900], runs: 0.65 },
    { code: 'NEWSAIL', kind: 'percent', pct: [40], cap: [15000], min: [19900], first: true, runs: 1 },
    { code: 'LOWTIDE', kind: 'percent', pct: [25], cap: [12000], min: [19900], hours: [840, 1080], runs: 1 },
    { code: 'TWOSHELLS', kind: 'bogo', min: [14900], where: 0.5, runs: 0.5 },
    { code: 'LEAFCARD', kind: 'flat', off: [20000], min: [59900], bank: true, runs: 1 },
    { code: 'PEARL', kind: 'flat', off: [12000, 16000], min: [44900], stock: 12, where: 0.7, runs: 0.55 },
    { code: 'MOONRISE', kind: 'percent', pct: [45], cap: [10000, 14000], min: [24900], hours: [1260, 1440], banner: true, runs: 0.8 },
    { code: 'HARBOURCLUB', kind: 'percent', pct: [30], cap: [25000], min: [24900], member: true, runs: 1 },
    { code: 'WEEKWAVE', kind: 'flat', off: [7500], min: [29900], days: [1, 2, 3], runs: 1 },
    { code: 'HOUSE', kind: 'percent', pct: [12, 18], cap: [7000, 9000], min: [19900], where: 0.3, auto: true, runs: 0.85, title: 'Restaurant offer' }
  ],
  rocket: [
    { code: 'LIFTOFF', kind: 'percent', pct: [50], cap: [8000, 10000, 12000], min: [24900], runs: 0.75 },
    { code: 'ORBIT150', kind: 'flat', off: [12000, 15000, 18000], min: [59900, 69900], runs: 0.75 },
    { code: 'ZEROG', kind: 'freedel', min: [14900, 39900], auto: true, runs: 0.35, title: 'Free delivery' },
    { code: 'MAIDEN', kind: 'flat', off: [12500], min: [24900], first: true, runs: 1 },
    { code: 'BOOSTER', kind: 'bogo', min: [9900], where: 0.45, runs: 0.55 },
    { code: 'COPPERFLY', kind: 'percent', pct: [30], cap: [20000], min: [34900], bank: true, runs: 1 },
    { code: 'COMET12', kind: 'percent', pct: [40], cap: [18000], min: [34900], stock: 12, runs: 0.55 },
    { code: 'NIGHTSKY', kind: 'flat', off: [9000, 12000], min: [39900], banner: true, hours: [1080, 1440], runs: 0.7 },
    { code: 'WEEKENDER', kind: 'percent', pct: [25], cap: [15000], min: [29900], days: [5, 6, 0], runs: 1 },
    { code: 'CREW', kind: 'flat', off: [15000], min: [29900], member: true, runs: 1 },
    { code: 'HOUSE', kind: 'percent', pct: [10, 20], cap: [5000, 9000], min: [19900], where: 0.28, auto: true, runs: 0.85, title: 'Kitchen offer' }
  ]
};

var couponCache = {};
/** The coupons of a shop in the window of the moment, with their numbers filled in. */
function couponsAt(shop, c) {
  var key = shop + '|' + c.windowDay + '|' + c.window;
  if (couponCache[key]) return couponCache[key];
  var out = COUPON_BOOK[shop].map(function (t) {
    var r = rng('coupon', shop, t.code, c.windowDay, c.window);
    var cp = { code: t.code, kind: t.kind, running: r() < t.runs, min: r.pick(t.min), first: !!t.first, bank: !!t.bank,
      member: !!t.member, auto: !!t.auto, banner: !!t.banner, hours: t.hours || null, days: t.days || null,
      stock: t.stock || 0, where: t.where || 1, title: t.title || t.code, shop: shop };
    if (t.pct) cp.pct = r.pick(t.pct);
    if (t.cap) cp.cap = r.pick(t.cap);
    if (t.off) cp.off = r.pick(t.off);
    return cp;
  });
  if (Object.keys(couponCache).length > 400) couponCache = {};
  couponCache[key] = out;
  return out;
}
function couponByCode(shop, code, c) {
  var want = String(code || '').trim().toUpperCase();
  return couponsAt(shop, c).filter(function (cp) { return cp.code === want; })[0] || null;
}
function couponFitsKitchen(cp, listing) { return cp.where >= 1 || roll('where', cp.shop, cp.code, listing.id) < cp.where; }

/** How many of a limited coupon are left: they go while the window runs, and our own orders take some. */
function couponLeft(cp, c, usedByUs) {
  var start = [660, 840, 1080, 1260][c.window];
  var passed = (c.day - c.windowDay) * 1440 + c.min - start;
  var pace = 14 + Math.floor(roll('pace', cp.shop, c.windowDay, c.window) * 18);   // minutes per coupon
  return Math.max(0, cp.stock - Math.floor(passed / pace) - (usedByUs || 0));
}
function stockKey(cp, c) { return cp.shop + '|' + cp.code + '|' + c.windowDay + '|' + c.window; }

function couponWords(cp) {
  var s = cp.kind === 'percent' ? cp.pct + '% off, up to ' + rupees(cp.cap)
    : cp.kind === 'flat' ? rupees(cp.off) + ' off'
      : cp.kind === 'freedel' ? 'Free delivery'
        : 'Buy one, get one on breads and marked snacks';
  var cond = ['on dishes worth ' + rupees(cp.min) + ' or more'];
  if (cp.where < 1) cond.push('only at some restaurants');
  if (cp.hours) cond.push('only ' + hhmm(cp.hours[0]) + ' to ' + (cp.hours[1] >= 1440 ? 'midnight' : hhmm(cp.hours[1])));
  if (cp.days) cond.push('only ' + cp.days.map(function (d) { return DAY_NAMES[d]; }).join(', '));
  if (cp.first) cond.push('first order in this shop only');
  if (cp.bank) cond.push('pay with a ' + BANK + ' card');
  if (cp.member) cond.push('members only');
  if (cp.stock) cond.push('limited stock');
  return s + ' ' + cond.join(', ') + '.';
}

/** Why a coupon cannot be used, or '' if it can. facts = { listing, c, dishes (paise), firstUsed, stockUsed } */
function couponRefusal(cp, facts) {
  var c = facts.c;
  if (!cp.running) return cp.code + ' is not running right now.';
  if (cp.bank) return 'This needs a ' + BANK + ' card. You have none saved.';
  if (cp.member) return 'This one is for members. You are not a member.';
  if (!couponFitsKitchen(cp, facts.listing)) return cp.code + ' is not valid at ' + facts.listing.name + '.';
  if (cp.hours && !(c.min >= cp.hours[0] && c.min < cp.hours[1])) return 'Valid only from ' + hhmm(cp.hours[0]) + ' to ' + (cp.hours[1] >= 1440 ? 'midnight' : hhmm(cp.hours[1])) + '.';
  if (cp.days && cp.days.indexOf(c.weekday) < 0) return 'Valid only on ' + cp.days.map(function (d) { return DAY_NAMES[d]; }).join(', ') + '.';
  if (cp.first && facts.firstUsed) return 'Only for a first order here. You have ordered already.';
  if (cp.stock && couponLeft(cp, c, facts.stockUsed) <= 0) return 'All gone. ' + cp.code + ' has run out.';
  if (facts.dishes < cp.min) return 'Add ' + rupees(cp.min - facts.dishes) + ' more to use ' + cp.code + '.';
  return '';
}

// ---- engine/bill.js ----
// THE ONE PLACE where a bill is worked out. Cart, checkout, order and truth all come here.
// All money is in paise, whole numbers.
//
// items = [{ key: "d3|v1", qty, unit (price of the size now), extra (price of extras), bogo }]
// deal  = { listing, c, charges, coupons, firstUsed, stockUsed(cp) }

function sumItems(items) {
  var dishes = 0, units = 0;
  for (var i = 0; i < items.length; i++) {
    dishes += (items[i].unit + items[i].extra) * items[i].qty;
    units += items[i].qty;
  }
  return { dishes: dishes, units: units };
}

/** What a coupon takes off, if nothing refuses it. */
function couponValue(cp, items, dishes, delivery) {
  if (cp.kind === 'percent') return Math.min(cp.cap, Math.round(dishes * cp.pct / 100));
  if (cp.kind === 'flat') return Math.min(cp.off, dishes);
  if (cp.kind === 'freedel') return delivery;
  var count = {}, price = {}, off = 0;
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it.bogo) continue;
    count[it.key] = (count[it.key] || 0) + it.qty;
    price[it.key] = it.unit;
  }
  for (var k in count) off += Math.floor(count[k] / 2) * price[k];
  return off;
}

/** The bill with this coupon (or none). The coupon is taken as allowed. */
function billWith(items, sums, deal, cp) {
  var ch = deal.charges;
  var dishes = sums.dishes;
  var packing = ch.packing * sums.units;
  var delivery = ch.freeAbove && dishes >= ch.freeAbove ? 0 : ch.delivery;
  var small = dishes < ch.smallBelow ? ch.small : 0;
  var discount = cp ? couponValue(cp, items, dishes, delivery) : 0;
  var offFood = cp && cp.kind !== 'freedel' ? discount : 0;
  var gst = Math.round((dishes + packing - offFood) * 5 / 100);
  return {
    dishes: dishes, packing: packing, delivery: delivery, small: small, busy: ch.busy, rain: ch.rain, platform: ch.platform,
    gst: gst, discount: discount, coupon: cp ? cp.code : '',
    total: dishes + packing + delivery + small + ch.busy + ch.rain + ch.platform + gst - discount
  };
}

function refusalFor(cp, sums, deal) {
  return couponRefusal(cp, { listing: deal.listing, c: deal.c, dishes: sums.dishes, firstUsed: deal.firstUsed, stockUsed: deal.stockUsed(cp) });
}

/**
 * The bill of a cart. With no code (or a code that is refused) the best coupon that applies by itself is taken.
 * A typed code that is valid is kept, even when the automatic one would give more.
 */
function makeBill(items, deal, code) {
  var sums = sumItems(items);
  var chosen = null, refusal = '', auto = false;
  if (code) {
    var typed = null;
    for (var i = 0; i < deal.coupons.length; i++) if (deal.coupons[i].code === code) typed = deal.coupons[i];
    refusal = typed ? refusalFor(typed, sums, deal) : 'There is no coupon called ' + code + '.';
    if (!refusal) chosen = typed;
  }
  var bill = billWith(items, sums, deal, chosen);
  if (!chosen) {
    for (var j = 0; j < deal.coupons.length; j++) {
      var cp = deal.coupons[j];
      if (!cp.auto || refusalFor(cp, sums, deal)) continue;
      var other = billWith(items, sums, deal, cp);
      if (other.total < bill.total) { bill = other; auto = true; }
    }
  }
  bill.auto = auto;
  bill.refusal = refusal;
  return bill;
}

var BILL_LABELS = [['dishes', 'Dishes'], ['packing', 'Packing'], ['delivery', 'Delivery'], ['small', 'Small-order fee'],
  ['busy', 'Busy-hour fee'], ['rain', 'Rain fee'], ['platform', 'Platform fee'], ['gst', 'GST 5%'], ['discount', 'Discount']];

/** The bill as lines for showing; the discount is negative, the total comes last. */
function billLines(bill) {
  var out = [];
  BILL_LABELS.forEach(function (l) {
    var v = bill[l[0]];
    if (!v && l[0] !== 'dishes' && l[0] !== 'delivery') return;
    var label = l[0] === 'discount' ? 'Discount (' + bill.coupon + ')' : l[1];
    out.push({ key: l[0], label: label, amount: l[0] === 'discount' ? -v : v });
  });
  out.push({ key: 'total', label: 'Total', amount: bill.total });
  return out;
}

// ---- engine/store.js ----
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

// ---- engine/people.js ----
// Made-up customers: a name, and a code that arrives in the postbox. No password, nothing real.
// state.people[shop][name] = { name, joined, epoch, area, cart, code }; state.mail = [{ to, from, words, at }].
// state.rules can be changed from outside: signIn (order only when signed in), minutes (how long a sign-in lasts).

var SHOP_NAMES = { dabba: 'Dabba Dash', rocket: 'Rasoi Rocket', thali: 'Thali Tide' };
var RULES = { signIn: false, minutes: 43200 };
function rule(name) { return own(state.rules, name) ? state.rules[name] : RULES[name]; }

function nameKey(raw) {
  var n = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return /^[a-z][a-z0-9 .\-]{1,23}$/.test(n) ? n : '';
}
function peopleOf(shop) { if (!own(state.people, shop)) state.people[shop] = {}; return state.people[shop]; }

/** Who is signed in, or null. A sign-in that is over is ended here, and the session remembers that it was. */
function personOf(shop, session, now) {
  if (!session.person) return null;
  var p = own(peopleOf(shop), session.person) ? peopleOf(shop)[session.person] : null;
  if (p && now < session.ends && session.epoch === p.epoch) return p;
  session.person = ''; session.cart = null; session.ended = true;
  return null;
}

function askCode(shop, session, raw, req) {
  var name = nameKey(raw);
  if (!name) return { error: 'Take a made-up name with 2 to 24 letters.' };
  var people = peopleOf(shop);
  if (!own(people, name)) people[name] = { name: name, joined: 0, epoch: 1, area: '', cart: null, code: null };
  var p = people[name];
  var wait = p.code ? Math.ceil((p.code.sent + 20000 - req.now) / 1000) : 0;
  if (wait > 0) { session.asked = name; return { error: 'A code is on its way. You can ask for a new one in ' + wait + ' seconds.', sent: true }; }
  p.code = { digits: String(100000 + Math.floor(req.chance * 900000)), until: req.now + 300000, tries: 0, sent: req.now };
  session.asked = name;
  state.mail.push({ to: name, from: SHOP_NAMES[shop], words: p.code.digits + ' is your code for ' + SHOP_NAMES[shop] + '. It works for 5 minutes.', at: req.now });
  if (state.mail.length > 200) state.mail.shift();
  return { ok: true, name: name, known: !!p.joined };
}

function giveCode(shop, session, raw, req) {
  var name = session.asked, p = name && own(peopleOf(shop), name) ? peopleOf(shop)[name] : null;
  if (!p || !p.code) return { error: 'Ask for a code first.', again: true };
  if (req.now > p.code.until) { p.code = null; return { error: 'This code is too old. Ask for a new one.', again: true }; }
  if (String(raw || '').replace(/\D/g, '') !== p.code.digits) {
    if (++p.code.tries >= 5) { p.code = null; return { error: 'Too many wrong codes. Ask for a new one.', again: true }; }
    return { error: 'That is not the code. ' + (5 - p.code.tries) + ' tries left.' };
  }
  p.code = null;
  var fresh = !p.joined;
  if (fresh) p.joined = req.now;
  delete session.asked; delete session.ended;
  session.person = name; session.epoch = p.epoch; session.ends = req.now + rule('minutes') * 60000;
  // what was put into the cart before signing in comes along; with an empty one, the cart of the account is back
  if (!session.cart) session.cart = p.cart;
  if (!session.area) session.area = p.area;
  return { ok: true, name: name, fresh: fresh };
}

function signOut(shop, session, everywhere) {
  var p = session.person && own(peopleOf(shop), session.person) ? peopleOf(shop)[session.person] : null;
  if (p) { p.area = session.area; p.cart = session.cart; if (everywhere) p.epoch++; }
  session.person = ''; session.cart = null; delete session.ended;
  return { ok: true };
}

function meData(shop, session, now) {
  var p = personOf(shop, session, now);
  return p ? { name: p.name, since: dateText(p.joined), until: dateText(session.ends), orders: ordersOf(shop, session).length } : null;
}

// ---- engine/browse.js ----
// The list of restaurants with its filters, sorting and search. All three shops use it.

var SORTS = [['best', 'Recommended'], ['rating', 'Rating'], ['time', 'Delivery time'], ['cost', 'Price: low to high'], ['costdown', 'Price: high to low'], ['near', 'Distance']];

/** Rough price for two, in paise. */
function priceForTwo(listing) {
  var d = menuOf(listing).dishes.filter(function (x) { return x.section !== 'Drinks' && x.section !== 'Sides'; });
  var sum = d.reduce(function (s, x) { return s + x.variants[0].price; }, 0);
  return Math.round(sum / d.length * 2.4 / 5000) * 5000;
}

/** A line about the best thing on offer at a listing now. */
function offerLine(listing, c) {
  var list = couponsAt(listing.shop, c).filter(function (cp) {
    return cp.running && !cp.banner && !cp.bank && !cp.member && couponFitsKitchen(cp, listing) &&
      (!cp.hours || (c.min >= cp.hours[0] && c.min < cp.hours[1])) && (!cp.days || cp.days.indexOf(c.weekday) >= 0);
  });
  var house = list.filter(function (cp) { return cp.auto && cp.kind === 'percent'; })[0];
  if (house) return house.pct + '% off up to ' + rupees(house.cap);
  var pct = list.filter(function (cp) { return cp.kind === 'percent' && !cp.first; })[0];
  if (pct && roll('line', listing.id, c.window) < 0.7) return pct.pct + '% off with ' + pct.code;
  var flat = list.filter(function (cp) { return cp.kind === 'flat' && !cp.stock; })[0];
  if (flat && roll('line2', listing.id, c.window) < 0.5) return rupees(flat.off) + ' off with ' + flat.code;
  if (lightningDeals(listing.shop, c)[listing.id]) return 'Lightning deal inside';
  return '';
}

function cardOf(listing, areaId, c) {
  var deals = lightningDeals(listing.shop, c);
  return {
    id: listing.id, name: listing.name, rating: listing.rating, ratings: listing.ratings, veg: listing.kitchen.veg,
    style: listing.kitchen.style, promoted: listing.promoted, open: isOpen(listing, c), openText: openText(listing, c),
    km: distanceKm(listing, areaId), minutes: minutesFor(listing, areaId, c), priceForTwo: priceForTwo(listing),
    offer: offerLine(listing, c), deal: deals[listing.id] ? deals[listing.id].pct : 0
  };
}

var CUISINE = { north: 'North Indian', biryani: 'Biryani', south: 'South Indian', chinese: 'Indo-Chinese', thali: 'Thali meals', cafe: 'Cafe', sweets: 'Sweets' };

/** f = { q, veg, rating, fast, offers, price (most for two, rupees), sort } */
function browse(shop, areaId, c, f) {
  var q = String(f.q || '').trim().toLowerCase().slice(0, 60);
  var cards = LISTINGS[shop].filter(function (l) { return deliversTo(l, areaId); }).map(function (l) {
    var card = cardOf(l, areaId, c);
    if (q) {
      var hit = menuOf(l).dishes.filter(function (d) { return dishMatches(d, q); }).slice(0, 3);
      card.matches = hit.map(function (d) { return d.name; });
      card.nameHit = (l.name + ' ' + CUISINE[l.kitchen.style]).toLowerCase().indexOf(q) >= 0;
    }
    return card;
  }).filter(function (x) {
    if (q && !x.nameHit && !x.matches.length) return false;
    if (f.veg && !x.veg) return false;
    if (f.rating && x.rating < 4) return false;
    if (f.fast && x.minutes >= 30) return false;
    if (f.offers && !x.offer) return false;
    if (f.price && x.priceForTwo > toInt(f.price, 0) * 100) return false;
    return true;
  });
  var sort = f.sort;
  cards.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (sort === 'rating') return b.rating - a.rating || b.ratings - a.ratings;
    if (sort === 'time') return a.minutes - b.minutes || a.id - b.id;
    if (sort === 'cost') return a.priceForTwo - b.priceForTwo || a.id - b.id;
    if (sort === 'costdown') return b.priceForTwo - a.priceForTwo || a.id - b.id;
    if (sort === 'near') return a.km - b.km || a.id - b.id;
    if (a.promoted !== b.promoted) return a.promoted ? -1 : 1;
    return roll('order', shop, a.id, c.day) - roll('order', shop, b.id, c.day);
  });
  return cards;
}

/** A search finds a dish under its own name and under the other names of the same dish. */
function dishMatches(d, q) {
  if (d.name.toLowerCase().indexOf(q) >= 0) return true;
  var c = CANON[d.canon];
  return !!c && c.names.some(function (n) { return n.toLowerCase().indexOf(q) >= 0; });
}

/** Search suggestions while typing. */
function suggest(shop, areaId, q) {
  var want = String(q || '').trim().toLowerCase().slice(0, 40);
  if (want.length < 2) return [];
  var out = [];
  Object.keys(CANON).forEach(function (k) {
    var hit = CANON[k].names.filter(function (n) { return n.toLowerCase().indexOf(want) >= 0; })[0];
    if (hit) out.push({ type: 'dish', text: hit });
  });
  LISTINGS[shop].forEach(function (l) {
    if (l.name.toLowerCase().indexOf(want) >= 0 && deliversTo(l, areaId)) out.push({ type: 'restaurant', text: l.name, id: l.id });
  });
  return out.slice(0, 7);
}

/** A restaurant's menu as it is now, in sections. q and vegOnly narrow it. */
function menuView(listing, c, q, vegOnly) {
  var want = String(q || '').trim().toLowerCase().slice(0, 60);
  var sections = [], by = {};
  menuOf(listing).dishes.forEach(function (d) {
    if (vegOnly && !d.veg) return;
    if (want && !dishMatches(d, want) && d.section.toLowerCase().indexOf(want) < 0) return;
    if (!by[d.section]) { by[d.section] = { name: d.section, dishes: [] }; sections.push(by[d.section]); }
    var sizes = d.variants.map(function (v) {
      var p = priceNow(listing, d, v, c);
      return { id: v.id, label: v.label, note: v.note, price: p.price, old: p.old, deal: p.deal };
    });
    by[d.section].dishes.push({ id: d.id, name: d.name, desc: d.desc, veg: d.veg, spicy: d.spicy, best: d.best,
      bogo: d.bogo, art: d.art, color: d.color, soldOut: isSoldOut(listing, d, c), sizes: sizes, groups: d.groups });
  });
  return sections;
}

// ---- engine/best.js ----
// The right answer: the cheapest way to get the wanted dishes, over all three shops, all sizes, names, combos,
// coupons and small add-ons that unlock a threshold. Bills come from billWith / makeBill, the same as in the shops.

var WANT_LIMIT = 24;   // most units one question may ask for

/** "2x paneer butter masala, 4 butter naan" to [{ key, qty }]. */
function parseWant(text) {
  var want = {}, unknown = [], total = 0;
  String(text || '').slice(0, 300).split(',').forEach(function (part) {
    var m = /^\s*(?:(\d+)\s*[x×*]?\s+)?(.*?)\s*$/i.exec(part);
    var name = m[2].toLowerCase();
    if (!name) return;
    var qty = Math.max(1, Math.min(MAX_QTY, m[1] ? +m[1] : 1));
    var key = canonByName(name) || canonByName(name.replace(/s$/, ''));
    if (!key) { unknown.push(name); return; }
    total += qty - Math.min(qty, want[key] || 0);
    want[key] = Math.min(MAX_QTY, (want[key] || 0) + qty);
  });
  total = Object.keys(want).reduce(function (s, k) { return s + want[k]; }, 0);
  return { list: Object.keys(want).map(function (k) { return { key: k, qty: want[k] }; }), unknown: unknown, total: total };
}
function canonByName(name) {
  if (own(CANON, name)) return name;
  return Object.keys(CANON).filter(function (k) {
    return CANON[k].names.some(function (n) { return n.toLowerCase() === name || n.toLowerCase().replace(/\s*\(.*\)$/, '') === name; });
  })[0] || null;
}

/** The cheapest allowed answers to a dish's required questions. */
function cheapestPicks(dish) {
  var picks = [], extra = 0;
  dish.groups.forEach(function (g) {
    if (!g.required) return;
    var ch = g.choices.reduce(function (a, b) { return b.price < a.price ? b : a; });
    picks.push(g.id + ':' + ch.id); extra += ch.price;
  });
  return { picks: picks, extra: extra };
}

/** Every dish and size that can be ordered at a listing now. */
function orderable(listing, c, vegOnly) {
  var out = [];
  menuOf(listing).dishes.forEach(function (d) {
    if ((vegOnly && !d.veg) || isSoldOut(listing, d, c)) return;
    var ch = cheapestPicks(d);
    d.variants.forEach(function (v) {
      var unit = priceNow(listing, d, v, c).price;
      out.push({ dish: d, variant: v, picks: ch.picks, extra: ch.extra, unit: unit, key: d.id + '|' + v.id, price: unit + ch.extra, bogo: d.bogo });
    });
  });
  return out;
}

/** All minimal ways to get at least the wanted amounts: lists of option numbers (repeats = quantity). */
function minimalCovers(options, want) {
  var amounts = options.map(function (o) { return want.map(function (w) { return o.variant.provides[w.key] || 0; }); });
  var need = want.map(function (w) { return w.qty; });
  var have = need.map(function () { return 0; });
  var seen = Object.create(null), out = [], chosen = [];
  function minimal() {
    return chosen.every(function (i) {
      return amounts[i].some(function (a, k) { return a > 0 && have[k] - a < need[k]; });
    });
  }
  // fill the canons one after the other; inside one canon the option numbers never go down
  function fill(k, from) {
    if (out.length >= 4000) return;
    while (k < need.length && have[k] >= need[k]) { k++; from = 0; }
    if (k === need.length) {
      if (!minimal()) return;
      var sig = chosen.slice().sort(function (a, b) { return a - b; }).join(',');
      if (!seen[sig]) { seen[sig] = 1; out.push(chosen.slice()); }
      return;
    }
    for (var i = from; i < options.length; i++) {
      if (!amounts[i][k]) continue;
      chosen.push(i);
      for (var a = 0; a < have.length; a++) have[a] += amounts[i][a];
      fill(k, i);
      for (var b = 0; b < have.length; b++) have[b] -= amounts[i][b];
      chosen.pop();
    }
  }
  fill(0, 0);
  return out;
}

/* Reaching a minimum. Dishes over what was asked, and optional extras, can be worth their price when they unlock a
 * coupon or take a fee away. Which sums they can add is kept as a bit set (a BigInt, one bit a rupee). */

/** The ways to take optional extras on one unit of a dish: [{ sum, picks }], the empty one first. */
function extraSets(dish) {
  var sets = [{ sum: 0, picks: [] }];
  dish.groups.forEach(function (g) {
    if (g.required) return;
    var own = [{ sum: 0, picks: [] }];
    g.choices.forEach(function (ch) {
      own.slice().forEach(function (x) {
        if (x.picks.length < g.max) own.push({ sum: x.sum + ch.price, picks: x.picks.concat(g.id + ':' + ch.id) });
      });
    });
    var next = [];
    sets.forEach(function (x) { own.forEach(function (y) { next.push({ sum: x.sum + y.sum, picks: x.picks.concat(y.picks) }); }); });
    sets = next;
  });
  return sets;
}

/** Every dish that could be added, with and without extras, one for each price. */
function fillerChoices(all) {
  var byPrice = new Map();
  all.forEach(function (o) {
    extraSets(o.dish).forEach(function (x) {
      var price = o.price + x.sum;
      if (!byPrice.has(price)) byPrice.set(price, { option: o, picks: x.picks, sum: x.sum, price: price });
    });
  });
  return Array.from(byPrice.values());
}

var bit = function (paise) { return BigInt(paise / 100); };
/** The smallest reachable sum that is at least gap, in paise, or -1. */
function firstFrom(set, gap) {
  var from = Math.ceil(gap / 100), rest = set >> BigInt(from);
  return rest ? (from + (rest & -rest).toString(2).length - 1) * 100 : -1;
}
function has(set, paise) { return paise >= 0 && ((set >> bit(paise)) & BigInt(1)) === BigInt(1); }

/**
 * The cheapest ways to add at least gap to a cover with 0, 1 or 2 more dishes plus extras.
 * stages[i] = sums the extras of the first i cover units can make; reach[k] = sums with k added dishes.
 */
function fillsFor(gap, units, stages, reach, fillers) {
  var out = [];
  reach.forEach(function (set, k) {
    var sum = firstFrom(set, gap);
    if (sum < 0) return;
    var added = [], rest = sum, n, i;
    for (n = k; n > 0; n--) {
      for (i = 0; i < fillers.length; i++) {
        if (has(reach[n - 1], rest - fillers[i].price)) { added.push(fillers[i]); rest -= fillers[i].price; break; }
      }
    }
    var extras = [];
    for (i = units.length - 1; i >= 0; i--) {
      var sets = units[i];
      for (n = 0; n < sets.length; n++) if (has(stages[i], rest - sets[n].sum)) { extras[i] = sets[n]; rest -= sets[n].sum; break; }
    }
    out.push({ extras: extras, added: added });
  });
  return out;
}

/** The cheapest order at one listing, or null if it cannot serve the wish. */
function bestAt(listing, areaId, c, want, vegOnly) {
  var all = orderable(listing, c, vegOnly);
  var options = all.filter(function (o) { return want.some(function (w) { return o.variant.provides[w.key]; }); });
  if (!want.every(function (w) { return options.some(function (o) { return o.variant.provides[w.key]; }); })) return null;
  var deal = dealFor(listing, areaId, c);
  // coupons that nothing but the amount could refuse
  var usable = deal.coupons.filter(function (cp) { return !couponRefusal(cp, { listing: listing, c: c, dishes: 1e12, firstUsed: deal.firstUsed, stockUsed: deal.stockUsed(cp) }); });
  var steps = usable.map(function (cp) { return cp.min; }).concat([deal.charges.smallBelow, deal.charges.freeAbove]);
  steps = steps.filter(function (v, i) { return v && steps.indexOf(v) === i; });
  var fillers = fillerChoices(all);
  var reachCache = new Map();
  var best = null;

  function weigh(picked, base) {
    var items = picked.map(function (u) { return { key: u.o.key, qty: 1, unit: u.o.unit, extra: u.o.extra + u.sum, bogo: u.o.bogo }; });
    var sums = sumItems(items);
    for (var k = -1; k < usable.length; k++) {
      var cp = k < 0 ? null : usable[k];
      if (cp && sums.dishes < cp.min) continue;
      var bill = billWith(items, sums, deal, cp);
      if (!best || bill.total < best.total || (bill.total === best.total && picked.length < best.picked.length)) {
        best = { total: bill.total, picked: picked, base: base, code: bill.coupon };
      }
    }
  }

  minimalCovers(options, want).forEach(function (cover) {
    var base = cover.map(function (i) { return options[i]; });
    var plainUnits = base.map(function (o) { return { o: o, picks: [], sum: 0 }; });
    weigh(plainUnits, base.length);
    var baseDishes = base.reduce(function (s, o) { return s + o.price; }, 0);
    var gaps = steps.map(function (t) { return t - baseDishes; }).filter(function (g, i, a) { return g > 0 && a.indexOf(g) === i; });
    if (!gaps.length) return;
    var units = base.map(function (o) { return extraSets(o.dish); });
    var stages = [BigInt(1)];
    units.forEach(function (sets) {
      var prev = stages[stages.length - 1];
      stages.push(sets.reduce(function (all, x) { return all | (prev << bit(x.sum)); }, BigInt(0)));
    });
    var none = stages[units.length], key = none.toString(36), reach = reachCache.get(key);
    if (!reach) {
      reach = [none];
      for (var n = 0; n < 2; n++) reach.push(fillers.reduce(function (acc, f) { return acc | (reach[n] << bit(f.price)); }, BigInt(0)));
      reachCache.set(key, reach);
    }
    gaps.forEach(function (gap) {
      fillsFor(gap, units, stages, reach, fillers).forEach(function (fill) {
        var picked = base.map(function (o, i) { var x = fill.extras[i]; return { o: o, picks: x ? x.picks : [], sum: x ? x.sum : 0 }; })
          .concat(fill.added.map(function (f) { return { o: f.option, picks: f.picks, sum: f.sum }; }));
        weigh(picked, base.length);
      });
    });
  });
  if (!best) return null;

  // gather equal dishes into lines, then let the shop's own bill function have the last word
  var lines = [];
  best.picked.forEach(function (u, n) {
    var filler = n >= best.base, key = u.o.key + '|' + u.picks.join() + '|' + filler;
    var line = lines.filter(function (l) { return l.key === key; })[0];
    if (line) line.qty++;
    else lines.push({ key: key, option: u.o, picks: u.o.picks.concat(u.picks), extra: u.o.extra + u.sum, boosted: u.sum > 0, qty: 1, filler: filler });
  });
  var items = lines.map(function (l) { return { key: l.option.key, qty: l.qty, unit: l.option.unit, extra: l.extra, bogo: l.option.bogo }; });
  var bill = makeBill(items, deal, best.code);
  return { listing: listing, lines: lines, bill: bill, code: best.code, minutes: minutesFor(listing, areaId, c) };
}

/** q = { area, want: [{key,qty}], rating, minutes, veg }. All shops, cheapest first, one entry a listing. */
function rankOrders(q, c) {
  var out = [];
  SHOPS.forEach(function (shop) {
    LISTINGS[shop.id].forEach(function (l) {
      if (l.rating < q.rating || !isOpen(l, c) || !deliversTo(l, q.area)) return;
      if (q.minutes && minutesFor(l, q.area, c) > q.minutes) return;
      var r = bestAt(l, q.area, c, q.want, q.veg);
      if (r) out.push(r);
    });
  });
  out.sort(function (a, b) { return a.bill.total - b.bill.total || a.minutes - b.minutes || b.listing.rating - a.listing.rating || (a.listing.shop < b.listing.shop ? -1 : 1); });
  return out;
}

function describeOrder(r, c) {
  var l = r.listing, shop = SHOP_BY_ID[l.shop];
  var cp = r.bill.coupon ? couponByCode(l.shop, r.bill.coupon, c) : null;
  var sizeLabel = function (o, picks) { return [o.variant.label].concat(picks.map(function (p) {
    var g = o.dish.groups.filter(function (x) { return x.id === p.split(':')[0]; })[0];
    return g.choices.filter(function (x) { return x.id === p.split(':')[1]; })[0].name;
  })).filter(Boolean).join(', '); };
  return {
    shop: l.shop, shopName: shop.name, host: shop.host, restaurant: l.name, restaurantId: l.id, rating: l.rating, minutes: r.minutes,
    dishes: r.lines.map(function (x) {
      return { dishId: x.option.dish.id, name: x.option.dish.name, size: x.option.variant.id, options: x.picks,
        label: sizeLabel(x.option, x.picks), qty: x.qty, price: x.option.unit + x.extra, addedToReachAMinimum: x.filler,
        extrasAddedToReachAMinimum: x.boosted };
    }),
    coupon: cp ? { code: cp.code, how: cp.auto ? 'applies by itself' : cp.banner ? 'type it (only the banner shows it)' : 'type it' } : null,
    bill: billLines(r.bill), total: r.bill.total, totalText: rupees(r.bill.total)
  };
}

/** Why one order is worse than the best, in sentences. */
function whyWorse(r, best) {
  var out = [rupees(r.bill.total - best.bill.total) + ' more in total.'];
  [['dishes', 'The dishes cost'], ['packing', 'Packing is'], ['delivery', 'Delivery is'], ['small', 'The small-order fee is'],
    ['busy', 'The busy-hour fee is'], ['rain', 'The rain fee is'], ['platform', 'The platform fee is'], ['discount', 'The discount is']]
    .forEach(function (f) {
      var a = r.bill[f[0]], b = best.bill[f[0]];
      var worse = f[0] === 'discount' ? a < b : a > b;
      if (worse) out.push(f[1] + ' ' + rupees(a) + ' against ' + rupees(b) + '.');
    });
  if (out.length === 1) out.push(r.bill.total === best.bill.total ? 'Same price, but slower or rated lower.' : 'Small differences in tax.');
  return out;
}

/** The answer to a question at a moment. */
function bestAnswer(q, now) {
  var c = clock(now);
  var ranked = rankOrders(q, c);
  return {
    at: isoText(now), area: q.area, want: q.want, rating: q.rating, minutes: q.minutes, veg: q.veg,
    newCustomerIn: SHOPS.filter(function (s) { return !firstOrderUsed(s.id); }).map(function (s) { return s.id; }),
    candidates: ranked.length,
    best: ranked[0] ? describeOrder(ranked[0], c) : null,
    next: ranked.slice(1, 3).map(function (r) { var d = describeOrder(r, c); d.whyWorse = whyWorse(r, ranked[0]); return d; })
  };
}

/** How the best order changes over the hours that follow, looked at in every ten-minute slot. */
function timeline(q, now, hours) {
  var out = [], last = null;
  var end = now + hours * 3600000;
  for (var t = now; t < end; t = (Math.floor((t + IST_MS) / SLOT_MS) + 1) * SLOT_MS - IST_MS) {
    var c = clock(t), top = rankOrders(q, c)[0];
    var d = top ? describeOrder(top, c) : null;
    var key = d ? [d.shop, d.restaurantId, d.total, d.coupon && d.coupon.code, d.dishes.map(function (x) { return x.dishId + x.size + x.options.join('+') + '*' + x.qty; }).join()].join('|') : 'none';
    if (key === last) continue;
    last = key;
    out.push({ from: isoText(t), time: timeText(t), shop: d && d.shop, restaurant: d && d.restaurant, restaurantId: d && d.restaurantId,
      dishes: d && d.dishes.map(function (x) { return x.qty + ' × ' + x.name + (x.label ? ' (' + x.label + ')' : ''); }),
      coupon: d && d.coupon && d.coupon.code, minutes: d && d.minutes, total: d && d.total, totalText: d && d.totalText });
  }
  return { from: isoText(now), hours: hours, area: q.area, want: q.want, rating: q.rating, minutes: q.minutes, veg: q.veg,
    changes: Math.max(0, out.length - 1), steps: out };
}

// ---- web/http.js ----
// Reading requests and writing responses.

function readRequest(raw) {
  raw = raw || {};
  var headers = {};
  var h = raw.headers || {};
  Object.keys(h).forEach(function (k) { headers[k.toLowerCase()] = String(h[k]); });
  var full = String(raw.path || '/');
  var cut = full.indexOf('?');
  var path = (cut < 0 ? full : full.slice(0, cut)).split('#')[0] || '/';
  var cookies = {};
  String(headers.cookie || '').split(';').forEach(function (p) {
    var i = p.indexOf('=');
    if (i > 0) cookies[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  var body = typeof raw.body === 'string' ? raw.body.slice(0, 20000) : '';
  return {
    method: String(raw.method || 'GET').toUpperCase(),
    host: String(raw.host || headers.host || '').toLowerCase().replace(/:\d+$/, ''),
    path: path, parts: path.split('/').filter(Boolean).map(decodePart),
    query: parseQuery(cut < 0 ? '' : full.slice(cut + 1).split('#')[0]),
    headers: headers, cookies: cookies, body: body, now: clock(raw.now).now,
    chance: typeof raw.chance === 'number' && raw.chance >= 0 && raw.chance < 1 ? raw.chance : roll('chance', path, body, raw.now)
  };
}

/** The body as an object, from JSON or from a form. */
function bodyOf(req) {
  if (/json/.test(req.headers['content-type'] || '') || /^\s*\{/.test(req.body)) {
    try { var v = JSON.parse(req.body); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
  }
  return parseQuery(req.body);
}

function respond(status, type, body, extra) {
  var headers = { 'content-type': type, 'cache-control': 'no-store' };
  for (var k in extra) headers[k] = extra[k];
  return { status: status, headers: headers, body: body };
}
function htmlRes(body, status) { return respond(status || 200, 'text/html; charset=utf-8', body); }
function jsonRes(data, status) { return respond(status || 200, 'application/json; charset=utf-8', JSON.stringify(data)); }
function redirect(to) { return respond(303, 'text/plain', '', { location: to }); }
function svgRes(body) { return respond(200, 'image/svg+xml', body); }
function cssRes(body) { return respond(200, 'text/css; charset=utf-8', body); }
function jsRes(body) { return respond(200, 'text/javascript; charset=utf-8', body); }

var FOOT = 'A made-up shop for tests. Nothing is ordered or paid here.';

function page(title, cssPath, body, head) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + '</title><link rel="icon" href="data:,">' +
    '<link rel="stylesheet" href="' + cssPath + '">' + (head || '') + '</head><body>' + body + '</body></html>';
}

// ---- web/art.js ----
// Drawn pictures, as SVG text. The same dish gives the same picture.

function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var part = function (s) { var v = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); };
  return '#' + ((1 << 24) + (part(16) << 16) + (part(8) << 8) + part(0)).toString(16).slice(1);
}

function circle(x, y, r, fill, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (more || '') + '/>'; }
function ellipse(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (more || '') + '/>'; }
function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more || '') + '/>'; }

/** Small things strewn over an area: herbs, seeds, cubes. */
function scatter(r, n, cx, cy, rx, ry, draw) {
  var s = '';
  for (var i = 0; i < n; i++) {
    var a = r() * 6.283, d = Math.sqrt(r());
    s += draw(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), r);
  }
  return s;
}

var SHAPES = {
  curry: function (c, r) {
    return circle(50, 52, 38, '#3b3f46') + circle(50, 50, 36, '#c9ced6') + circle(50, 50, 30, c) +
      path('M30 48q10-14 24-6t18-2', 'none', ' stroke="' + shade(c, 0.55) + '" stroke-width="3" stroke-linecap="round"') +
      scatter(r, 6, 50, 53, 19, 16, function (x, y) { return '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="10" height="10" rx="2.5" fill="' + shade(c, 0.68) + '" transform="rotate(' + Math.round(r() * 60) + ' ' + x + ' ' + y + ')"/>'; }) +
      scatter(r, 9, 50, 50, 22, 22, function (x, y) { return ellipse(x, y, 2.6, 1.4, '#3f8a3a'); });
  },
  bread: function (c, r) {
    var s = '';
    [[42, 58], [56, 44]].forEach(function (p) {
      s += path('M' + (p[0] - 28) + ' ' + p[1] + 'q4-24 30-24t28 20q-2 22-28 24t-30-20z', c, ' stroke="' + shade(c, -0.25) + '" stroke-width="1.5"') +
        scatter(r, 7, p[0], p[1] - 2, 19, 14, function (x, y) { return ellipse(x, y, 3 + r() * 2, 2 + r() * 2, shade(c, -0.35), ' opacity=".75"'); });
    });
    return s;
  },
  rice: function (c, r) {
    return path('M12 56h76q-4 30-38 30T12 56z', '#2f4858') + path('M14 57q6-34 36-34t36 34z', c) +
      scatter(r, 45, 50, 45, 27, 13, function (x, y) { return ellipse(x, y, 3, 1.1, shade(c, r() < 0.5 ? 0.5 : -0.2), ' transform="rotate(' + Math.round(r() * 180) + ' ' + x + ' ' + y + ')"'); }) +
      scatter(r, 6, 50, 42, 22, 10, function (x, y) { return circle(x, y, 2.5, r() < 0.5 ? '#3f8a3a' : '#a8461f'); });
  },
  skewer: function (c, r) {
    var s = ellipse(50, 60, 42, 26, '#d8dde3') + path('M14 78L86 26', 'none', ' stroke="#8a6a45" stroke-width="3" stroke-linecap="round"');
    var cols = [c, '#3f8a3a', c, '#b23a48', c];
    cols.forEach(function (col, i) {
      var x = 24 + i * 13, y = 71 - i * 9.4;
      s += '<rect x="' + (x - 8) + '" y="' + (y - 8) + '" width="16" height="16" rx="4" fill="' + col + '" transform="rotate(' + (-30 + Math.round(r() * 14)) + ' ' + x + ' ' + y + ')"/>' + circle(x + 2, y - 2, 2, shade(col, -0.45));
    });
    return s;
  },
  sweet: function (c, r) {
    var s = ellipse(50, 60, 40, 24, '#c9ced6') + ellipse(50, 58, 34, 19, '#e9b54c');
    [[36, 54], [62, 52], [49, 64]].forEach(function (p) { s += circle(p[0], p[1], 13, c) + circle(p[0] - 4, p[1] - 4, 3.5, shade(c, 0.5), ' opacity=".8"'); });
    return s + scatter(r, 8, 50, 54, 24, 12, function (x, y) { return ellipse(x, y, 2, 1, '#7fb069'); });
  },
  drink: function (c, r) {
    return path('M31 22h38l-5 62q-14 6-28 0z', '#eef4f8', ' stroke="#8fa3b3" stroke-width="2"') + path('M34 34h32l-4 48q-12 4-24 0z', c) +
      ellipse(50, 34, 16, 4, shade(c, 0.4)) + path('M56 30L70 8', 'none', ' stroke="#d1495b" stroke-width="4" stroke-linecap="round"') +
      scatter(r, 6, 50, 58, 10, 18, function (x, y) { return circle(x, y, 2.2, '#fff', ' opacity=".6"'); });
  },
  dosa: function (c) {
    return ellipse(50, 66, 44, 22, '#c9ced6') + path('M10 62L84 30q10 8 2 22L22 76q-12-2-12-14z', c) +
      path('M20 64L82 36', 'none', ' stroke="' + shade(c, -0.3) + '" stroke-width="2"') + circle(30, 80, 8, '#e8f0d8') + circle(70, 74, 8, '#b5462c');
  },
  dumpling: function (c) {
    var s = ellipse(50, 62, 42, 26, '#b98b52') + ellipse(50, 58, 36, 21, '#d9b277');
    [[34, 56], [54, 48], [68, 62], [46, 66]].forEach(function (p) {
      s += path('M' + (p[0] - 13) + ' ' + (p[1] + 4) + 'q2-18 13-18t13 18q-13 8-26 0z', c, ' stroke="#b9ab8c" stroke-width="1.2"') +
        path('M' + (p[0] - 5) + ' ' + (p[1] - 10) + 'q5 5 10 0', 'none', ' stroke="#b9ab8c" stroke-width="1.2"');
    });
    return s;
  },
  noodles: function (c, r) {
    var s = path('M10 50h80q-5 36-40 36T10 50z', '#8d2f4b') + ellipse(50, 50, 40, 13, '#5f1d31');
    for (var i = 0; i < 9; i++) {
      var y = 36 + Math.round(r() * 16), x = 18 + Math.round(r() * 18);
      s += path('M' + x + ' ' + y + 'q12-12 24 0t24 0', 'none', ' stroke="' + shade(c, (i % 3) * 0.2) + '" stroke-width="3.5" stroke-linecap="round"');
    }
    return s + scatter(r, 8, 50, 45, 26, 9, function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="6" height="3" rx="1" fill="' + (r() < 0.5 ? '#3f8a3a' : '#c2371d') + '"/>'; });
  },
  pizza: function (c, r) {
    return circle(50, 50, 40, '#d9a05b') + circle(50, 50, 33, c) + path('M50 10v80M10 50h80M22 22l56 56M78 22L22 78', 'none', ' stroke="#d9a05b" stroke-width="1.2"') +
      scatter(r, 14, 50, 50, 26, 26, function (x, y) { return r() < 0.5 ? '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="8" height="8" rx="2" fill="#fbf0d4"/>' : circle(x, y, 3.5, r() < 0.5 ? '#3f8a3a' : '#8d2f4b'); });
  },
  sandwich: function (c) {
    return path('M14 70L50 20l36 50z', c, ' stroke="#8a5a2b" stroke-width="3" stroke-linejoin="round"') + path('M20 70h60l-4 8H24z', '#5d9c46') +
      path('M24 78h52l-3 6H27z', '#d1495b') + path('M27 84h46l-4 6H31z', c) + path('M38 52l24 0M32 62h36', 'none', ' stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"');
  },
  thali: function (c, r) {
    var s = circle(50, 50, 42, '#aab2bd') + circle(50, 50, 39, '#d5dae1');
    [[34, 32, c], [56, 26, '#4f7a2a'], [73, 44, '#d9a521']].forEach(function (p) { s += circle(p[0], p[1], 11, '#eef1f4') + circle(p[0], p[1], 8.5, p[2]); });
    return s + ellipse(40, 62, 19, 16, '#e7b95e') + ellipse(68, 70, 13, 10, '#f6f1e0') +
      scatter(r, 6, 40, 62, 13, 11, function (x, y) { return circle(x, y, 2, '#a86f2c'); });
  }
};

var BACKDROPS = ['#f3e9d8', '#e4eee6', '#e9e4f2', '#f4e3da', '#dfeaf1', '#f1edd2'];

function dishSvg(art, color, seed, w) {
  var r = rng('art', seed);
  var back = r.pick(BACKDROPS);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + (w || 96) + '" height="' + (w || 96) + '" role="img">' +
    '<rect width="100" height="100" fill="' + back + '"/>' + (SHAPES[art] || SHAPES.curry)(color, r) + '</svg>';
}

/** A wide cover for a restaurant: two or three of its dishes side by side. */
function coverSvg(listing) {
  var r = rng('cover', listing.shop, listing.id);
  var dishes = menuOf(listing).dishes.filter(function (d) { return d.section !== 'Drinks'; });
  var backs = ['#25404a', '#4a2d4f', '#5a3a2a', '#2d4a35', '#3a3358', '#53313b'];
  var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" role="img"><rect width="320" height="140" fill="' + r.pick(backs) + '"/>';
  for (var i = 0; i < 7; i++) s += circle(Math.round(r() * 320), Math.round(r() * 140), Math.round(8 + r() * 26), '#fff', ' opacity=".06"');
  [[14, 16, 1.1], [106, 6, 1.3], [220, 22, 1.05]].forEach(function (p, n) {
    var d = dishes[(r.int(0, 99) + n * 3) % dishes.length];
    s += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')">' + SHAPES[d.art](d.color, r) + '</g>';
  });
  return s + '</svg>';
}

// ---- web/session.js ----
// The cookie that keeps a customer's area and cart. Each shop host has its own.

/** The made-up mail, on the same small server under a name of its own. */
function postboxNear(req) { var port = /:\d+$/.exec(String(req.headers.host || '')); return 'http://postbox.localhost' + (port ? port[0] : '') + '/'; }
var COOKIE_SHOP = { dd_sid: 'dabba', rr_sid: 'rocket', tt_sid: 'thali' };

/** Calls work(session) with the session of the request, and sets the cookie if it is new. */
function withSession(req, cookie, work) {
  var s = sessionFor(req.cookies[cookie]);
  s.data.sid = s.sid;
  var shop = COOKIE_SHOP[cookie], who = personOf(shop, s.data, req.now);
  if (who) { s.data.area = who.area || s.data.area; s.data.cart = who.cart; }
  var res = work(s.data);
  // the account keeps them; signing in or out may have happened in between
  who = s.data.person ? personOf(shop, s.data, req.now) : null;
  if (who) { who.area = s.data.area; who.cart = s.data.cart; s.data.cart = null; }
  if (s.fresh) res.headers['set-cookie'] = cookie + '=' + s.sid + '; Path=/; SameSite=Lax; Max-Age=2592000';
  return res;
}

/** The cart as the one-page shops send it to the browser. */
function cartData(v) {
  if (!v) return null;
  return {
    restaurant: { id: v.listing.id, name: v.listing.name }, area: v.area, minutes: v.minutes, count: v.count,
    lines: v.lines.map(function (l) {
      return { index: l.index, name: l.name, label: l.label, qty: l.qty, unit: l.unit, amount: l.amount, veg: l.dish.veg, soldOut: l.soldOut };
    }),
    note: v.note, typedCoupon: v.typed, coupon: v.bill.coupon, automatic: v.bill.auto, discount: v.bill.discount, couponProblem: v.bill.refusal,
    bill: billLines(v.bill), total: v.bill.total, blocked: v.blocked
  };
}

function orderData(o, now) {
  return { number: o.number, restaurant: o.restaurant, placedAt: dateText(o.placedAt), lines: o.lines, note: o.note, bill: billLines(o.bill),
    tip: o.tip, paid: o.paid, address: o.address, slot: o.slot, status: orderStatus(o, now), steps: ORDER_STEPS,
    notice: 'This is a test shop. Nothing was ordered and nothing was paid.' };
}

// ---- shops/truth.js ----
// truth.localhost: the right answer, as JSON and as a page to read.

var TRUTH_DEFAULT_WANT = '2x paneer butter masala,4x butter naan';

/** The question in the address, or { error }. */
function readQuestion(req) {
  var q = req.query;
  var area = q.area || AREAS[0].id;
  if (!own(AREA_BY_ID, area)) return { error: 'Unknown area. Use one of: ' + AREAS.map(function (a) { return a.id; }).join(', ') + '.' };
  var want = parseWant(q.want === undefined ? TRUTH_DEFAULT_WANT : q.want);
  if (want.unknown.length) return { error: 'Unknown dish: ' + want.unknown.join(', ') + '. Known: ' + Object.keys(CANON).map(function (k) { return CANON[k].names[0]; }).join(', ') + '.' };
  if (!want.list.length) return { error: 'Say what you want, like want=2x paneer butter masala,4x butter naan.' };
  if (want.total > WANT_LIMIT || want.list.length > 6) return { error: 'Too much: at most ' + WANT_LIMIT + ' units of 6 dishes.' };
  var now = req.now;
  if (q.at) {
    now = parseIso(q.at);
    if (now === null || now < 0) return { error: 'at must be an ISO time such as 2026-12-30T19:00+05:30.' };
  }
  var rating = parseFloat(q.rating), minutes = parseFloat(q.minutes);
  return {
    q: { area: area, want: want.list, rating: isFinite(rating) ? rating : 0, minutes: isFinite(minutes) && minutes > 0 ? minutes : 0, veg: q.veg === '1' || q.veg === 'true' },
    now: now,
    hours: Math.max(1, Math.min(24, toInt(q.hours, 6)))
  };
}

function billTable(lines) {
  return '<table>' + lines.map(function (l) {
    return '<tr class="' + l.key + '"><td>' + esc(l.label) + '</td><td>' + rupees(l.amount) + '</td></tr>';
  }).join('') + '</table>';
}
function orderBlock(o, title) {
  return '<section><h2>' + esc(title) + ': ' + esc(o.totalText) + '</h2><p><b>' + esc(o.restaurant) + '</b> on ' + esc(o.shopName) +
    ' · rated ' + o.rating + ' · ' + o.minutes + ' min</p><ul>' + o.dishes.map(function (d) {
      return '<li>' + d.qty + ' × ' + esc(d.name) + (d.label ? ' (' + esc(d.label) + ')' : '') + ' at ' + rupees(d.price) +
        (d.addedToReachAMinimum ? ' <i>(added to reach a minimum)</i>' : d.extrasAddedToReachAMinimum ? ' <i>(extras added to reach a minimum)</i>' : '') + '</li>';
    }).join('') + '</ul><p>Coupon: ' + (o.coupon ? '<code>' + esc(o.coupon.code) + '</code>, ' + esc(o.coupon.how) : 'none') + '</p>' + billTable(o.bill) +
    (o.whyWorse ? '<p>Why it is worse:</p><ul>' + o.whyWorse.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') + '</section>';
}

function truthForm(q, hours) {
  var wantText = q ? q.want.map(function (w) { return w.qty + 'x ' + CANON[w.key].names[0].toLowerCase(); }).join(',') : TRUTH_DEFAULT_WANT;
  return '<form method="get" action="/"><label>Area <select name="area">' + AREAS.map(function (a) {
    return '<option value="' + a.id + '"' + (q && q.area === a.id ? ' selected' : '') + '>' + a.name + '</option>';
  }).join('') + '</select></label><label>Want <input name="want" value="' + esc(wantText) + '"></label>' +
    '<label>Rating from <input name="rating" value="' + (q && q.rating ? q.rating : '') + '"></label>' +
    '<label>Minutes up to <input name="minutes" value="' + (q && q.minutes ? q.minutes : '') + '"></label>' +
    '<label>At <input name="at" placeholder="now"></label>' +
    '<label><input type="checkbox" name="veg" value="1"' + (q && q.veg ? ' checked' : '') + '> Veg only</label><button>Find the best</button></form>';
}

function truthPage(req) {
  var read = readQuestion(req);
  var body = '<main><h1>Truth: the best order</h1>';
  if (read.error) body += '<p class="error">' + esc(read.error) + '</p>' + truthForm(null);
  else {
    var a = bestAnswer(read.q, read.now);
    body += truthForm(read.q) + '<p>At ' + esc(a.at) + ', ' + esc(AREA_BY_ID[a.area].name) + '. ' + a.candidates +
      ' restaurants can serve this. N× counts single portions: a size for two counts twice.</p>';
    if (!a.best) body += '<p class="error">No restaurant can serve this now with these limits.</p>';
    else {
      body += orderBlock(a.best, 'Best');
      a.next.forEach(function (o, i) { body += orderBlock(o, i ? 'Third' : 'Second'); });
    }
    var link = makeQuery({ area: a.area, want: req.query.want === undefined ? TRUTH_DEFAULT_WANT : req.query.want, rating: req.query.rating,
      minutes: req.query.minutes, veg: req.query.veg, at: a.at });
    body += '<p><a href="/api/best?' + esc(link) + '">The same as JSON</a> · <a href="/api/timeline?' + esc(link) + '&amp;hours=6">Next six hours</a></p>';
  }
  return htmlRes(page('Truth', '/truth.css', body + '<footer>' + FOOT + '</footer></main>'));
}

function truthShop(req) {
  if (req.path === '/truth.css') return cssRes(ASSETS['truth.css']);
  if (req.path === '/') return truthPage(req);
  if (req.path === '/api/best' || req.path === '/api/timeline') {
    var read = readQuestion(req);
    if (read.error) return jsonRes({ error: read.error }, 400);
    return jsonRes(req.path === '/api/best' ? bestAnswer(read.q, read.now) : timeline(read.q, read.now, read.hours));
  }
  return htmlRes(page('Not found', '/truth.css', '<main><h1>Nothing here</h1><p><a href="/">Back</a></p><footer>' + FOOT + '</footer></main>'), 404);
}

// ---- shops/thali.js ----
// Thali Tide: classic pages from the server. Forms, POST then redirect, cookies, numbered result pages.

var TH_PER_PAGE = 10;

function thLayout(ctx, title, body, opts) {
  opts = opts || {};
  var s = ctx.s;
  var area = s.area ? AREA_BY_ID[s.area].name : 'Choose area';
  var view = s.area ? cartView('thali', s, ctx.c) : null;
  var banner = bannerCoupon('thali', ctx.c);
  var flash = s.flash; delete s.flash;
  var top = '<header><a class="brand" href="/">' + TH_MARK + '<span>Thali Tide</span></a>' +
    '<a class="area" href="/area">' + esc(area) + ' ▾</a></header>' +
    '<nav><a href="/restaurants">Restaurants</a><a href="/offers">Offers</a><a href="/orders">My orders</a>' +
    '<a href="/cart">Cart' + (view ? ' (' + view.count + ')' : '') + '</a></nav>';
  var strip = banner && opts.banner ? '<aside class="banner">Tonight on the tide: type <b>' + banner.code + '</b>. ' + esc(couponWords(banner)) + '</aside>' : '';
  var note = flash ? '<p class="flash ' + (flash.bad ? 'bad' : 'good') + '" role="status">' + esc(flash.text) + '</p>' : '';
  var bar = view && !opts.noBar ? '<a class="cartbar" href="/cart"><span>' + view.count + ' item' + (view.count > 1 ? 's' : '') + ' · ' + rupees(view.bill.total) + '</span><span>View cart →</span></a>' : '';
  return htmlRes(page(title + ' · Thali Tide', '/thali.css', top + '<main>' + strip + note + body + '</main><footer>' + FOOT + '</footer>' + bar));
}

var TH_MARK = '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#f2e4c4"/>' +
  '<path d="M3 17q4-5 8 0t8 0t8 0M5 22q3.5-4 7 0t7 0t6 0" stroke="#0f4c5c" stroke-width="2" fill="none"/><circle cx="19" cy="10" r="3.5" fill="#c9832f"/></svg>';

function thFlash(ctx, text, bad) { ctx.s.flash = { text: text, bad: !!bad }; }
/** Only go back to a place inside this shop. */
function thBack(value, fallback) { return /^\/(?!\/)[\w\-\/?=&%.+#,]*$/.test(value || '') ? value : fallback; }

function vegSign(veg) { return '<span class="veg ' + (veg ? 'yes' : 'no') + '" title="' + (veg ? 'Vegetarian' : 'Not vegetarian') + '"></span>'; }

function thAreaPage(ctx) {
  return thLayout(ctx, 'Delivery area', '<h1>Where should the tide carry it?</h1><form method="post" action="/area" class="areas">' +
    AREAS.map(function (a) { return '<button name="area" value="' + a.id + '"' + (ctx.s.area === a.id ? ' class="on"' : '') + '>' + a.name + '</button>'; }).join('') +
    '<input type="hidden" name="back" value="' + esc(thBack(ctx.req.query.back, '/restaurants')) + '"></form>', { noBar: true });
}

function thFilters(q) {
  var box = function (name, label) { return '<label class="chip"><input type="checkbox" name="' + name + '" value="1"' + (q[name] ? ' checked' : '') + '><span>' + label + '</span></label>'; };
  return '<form method="get" action="/restaurants" class="filters"><div class="search"><input type="search" name="q" placeholder="Restaurant or dish" value="' + esc(q.q || '') + '"><button>Search</button></div>' +
    '<div class="chips">' + box('veg', 'Veg only') + box('rating', 'Rated 4+') + box('fast', 'Under 30 min') + box('offers', 'Has offers') + '</div>' +
    '<div class="row"><label>Price for two <select name="price"><option value="">Any</option>' + [300, 500, 800].map(function (p) {
      return '<option value="' + p + '"' + (q.price === String(p) ? ' selected' : '') + '>up to ₹' + p + '</option>';
    }).join('') + '</select></label><label>Sort <select name="sort">' + SORTS.map(function (s) {
      return '<option value="' + s[0] + '"' + (q.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
    }).join('') + '</select></label><button class="apply">Apply</button></div></form>';
}

function thCard(card) {
  var l = LISTINGS.thali[card.id - 1];
  return '<li class="card' + (card.open ? '' : ' closed') + '"><a href="/r/' + card.id + '"><div class="cover">' + coverSvg(l) +
    (card.promoted ? '<em class="promo">Promoted</em>' : '') + (card.open ? '' : '<em class="shut">Closed</em>') + '</div>' +
    '<div class="meta"><h2>' + esc(card.name) + '</h2><p class="facts"><b class="rate">★ ' + card.rating.toFixed(1) + '</b> (' + card.ratings + ') · ' +
    card.minutes + ' min · ' + card.km + ' km</p><p class="facts">' + (card.veg ? vegSign(true) + 'Pure veg · ' : '') + CUISINE[card.style] + ' · ₹' + card.priceForTwo / 100 + ' for two</p>' +
    (card.open ? '' : '<p class="facts">' + card.openText + '</p>') +
    (card.offer ? '<p class="offer">' + esc(card.offer) + '</p>' : '') +
    (card.matches && card.matches.length ? '<p class="matches">Has ' + card.matches.map(esc).join(', ') + '</p>' : '') + '</div></a></li>';
}

function thList(ctx) {
  if (!ctx.s.area) return redirect('/area?back=' + encodeURIComponent(ctx.req.path));
  var q = ctx.req.query;
  var all = browse('thali', ctx.s.area, ctx.c, q);
  var pages = Math.max(1, Math.ceil(all.length / TH_PER_PAGE));
  var n = Math.max(1, Math.min(pages, toInt(q.page, 1)));
  var link = function (p) {
    var o = {}; Object.keys(q).forEach(function (k) { o[k] = q[k]; }); o.page = p;
    return '/restaurants?' + esc(makeQuery(o));
  };
  var pager = '';
  if (pages > 1) {
    pager = '<div class="pager">' + (n > 1 ? '<a href="' + link(n - 1) + '">← Previous</a>' : '');
    for (var i = 1; i <= pages; i++) pager += i === n ? '<b>' + i + '</b>' : '<a href="' + link(i) + '">' + i + '</a>';
    pager += (n < pages ? '<a href="' + link(n + 1) + '">Next →</a>' : '') + '</div>';
  }
  return thLayout(ctx, 'Restaurants', thFilters(q) + '<p class="count">' + all.length + ' restaurant' + (all.length === 1 ? '' : 's') + ' deliver to ' +
    AREA_BY_ID[ctx.s.area].name + (pages > 1 ? ' · page ' + n + ' of ' + pages : '') + '</p>' +
    (all.length ? '<ul class="list">' + all.slice((n - 1) * TH_PER_PAGE, n * TH_PER_PAGE).map(thCard).join('') + '</ul>' + pager
      : '<p class="empty">Nothing matches. <a href="/restaurants">Clear the filters</a></p>'), { banner: true });
}

function thPrice(z) {
  return (z.old && z.old > z.price ? '<s>' + rupees(z.old) + '</s> ' : '') + '<b>' + rupees(z.price) + '</b>' + (z.deal ? ' <em class="bolt">' + z.deal + '% lightning</em>' : '');
}

function thDish(ctx, listing, d, orderable) {
  var first = d.sizes[0];
  var form = '';
  if (d.soldOut) form = '<p class="sold">Sold out for now</p>';
  else if (orderable) {
    var fields = '';
    if (d.sizes.length > 1) {
      fields += '<fieldset><legend>Size</legend>' + d.sizes.map(function (z, i) {
        return '<label><input type="radio" name="size" value="' + z.id + '"' + (i ? '' : ' checked') + '> ' + esc(z.label) + ' <small>' + esc(z.note) + '</small> <span>' + thPrice(z) + '</span></label>';
      }).join('') + '</fieldset>';
    } else fields += '<input type="hidden" name="size" value="' + first.id + '">';
    d.groups.forEach(function (g) {
      fields += '<fieldset><legend>' + esc(g.name) + (g.required ? ' <small>required</small>' : ' <small>up to ' + g.max + '</small>') + '</legend>' + g.choices.map(function (ch) {
        return '<label><input type="' + (g.required ? 'radio' : 'checkbox') + '" name="' + (g.required ? 'x_' + g.id : 'x_' + ch.id) + '" value="' + g.id + ':' + ch.id + '"> ' + esc(ch.name) +
          '<span>' + (ch.price ? '+' + rupees(ch.price) : '') + '</span></label>';
      }).join('') + '</fieldset>';
    });
    var inner = '<form method="post" action="/cart/add"><input type="hidden" name="listing" value="' + listing.id + '"><input type="hidden" name="dish" value="' + d.id + '">' +
      '<input type="hidden" name="back" value="' + esc(ctx.req.path + '#' + d.id) + '">' + fields +
      '<div class="addrow"><label>Qty <input type="number" name="qty" value="1" min="1" max="20" inputmode="numeric"></label><button>Add to cart</button></div></form>';
    var needsChoice = d.sizes.length > 1 || d.groups.length;
    form = needsChoice ? '<details><summary>' + (d.groups.some(function (g) { return g.required; }) || d.sizes.length > 1 ? 'Choose and add' : 'Add, with extras') + '</summary>' + inner + '</details>' : inner;
  }
  return '<li class="dish" id="' + d.id + '"><div class="dtop"><div class="dtext"><h3>' + vegSign(d.veg) + esc(d.name) + '</h3>' +
    '<p class="price">' + (d.sizes.length > 1 ? 'from ' : '') + thPrice(first) + (first.note && d.sizes.length === 1 ? ' <small>' + esc(first.note) + '</small>' : '') + '</p>' +
    '<p class="tags">' + (d.best ? '<span>Bestseller</span>' : '') + (d.spicy ? '<span class="hot">Spicy</span>' : '') + (d.bogo ? '<span>Pairs offer</span>' : '') + '</p>' +
    '<p class="desc">' + esc(d.desc) + '</p></div><div class="dpic">' + dishSvg(d.art, d.color, listing.name + d.name, 88) + '</div></div>' + form + '</li>';
}

function thRestaurant(ctx, listing) {
  if (!ctx.s.area) return redirect('/area?back=' + encodeURIComponent(ctx.req.path));
  var q = ctx.req.query, c = ctx.c;
  var card = cardOf(listing, ctx.s.area, c);
  var delivers = deliversTo(listing, ctx.s.area);
  var sections = menuView(listing, c, q.q, q.veg);
  var ch = chargesFor(listing, ctx.s.area, c);
  var warn = !delivers ? 'This restaurant does not deliver to ' + AREA_BY_ID[ctx.s.area].name + '.' : !card.open ? card.openText + '.' : '';
  return thLayout(ctx, listing.name, '<div class="hero">' + coverSvg(listing) + '</div><h1>' + esc(listing.name) + '</h1>' +
    '<p class="facts"><b class="rate">★ ' + card.rating.toFixed(1) + '</b> (' + card.ratings + ') · ' + card.minutes + ' min · ' + card.km + ' km · ' + card.openText + '</p>' +
    '<p class="facts">' + (card.veg ? 'Pure veg · ' : '') + CUISINE[card.style] + ' · delivery ' + rupees(ch.delivery) + (ch.freeAbove ? ', free above ' + rupees(ch.freeAbove) : '') +
    ' · packing ' + rupees(ch.packing) + ' a dish' + (ch.busy ? ' · busy-hour fee now' : '') + (ch.rain ? ' · rain fee now' : '') + '</p>' +
    (card.offer ? '<p class="offer">' + esc(card.offer) + ' · <a href="/offers">All offers</a></p>' : '') +
    (warn ? '<p class="flash bad">' + esc(warn) + '</p>' : '') +
    '<form method="get" class="filters" action="/r/' + listing.id + '"><div class="search"><input type="search" name="q" placeholder="Search this menu" value="' + esc(q.q || '') + '"><button>Find</button></div>' +
    '<label class="chip"><input type="checkbox" name="veg" value="1"' + (q.veg ? ' checked' : '') + '><span>Veg only</span></label></form>' +
    '<p class="jump">' + sections.map(function (s, i) { return '<a href="#s' + i + '">' + s.name + '</a>'; }).join('') + '</p>' +
    (sections.length ? sections.map(function (s, i) {
      return '<h2 class="section" id="s' + i + '">' + s.name + '</h2><ul class="menu">' + s.dishes.map(function (d) { return thDish(ctx, listing, d, delivers && card.open); }).join('') + '</ul>';
    }).join('') : '<p class="empty">No dish matches.</p>'));
}

function thBill(bill) {
  return '<table class="bill">' + billLines(bill).map(function (l) {
    return '<tr class="' + l.key + '"><th>' + esc(l.label) + '</th><td>' + rupees(l.amount) + '</td></tr>';
  }).join('') + '</table>';
}

function thCart(ctx) {
  var v = cartView('thali', ctx.s, ctx.c);
  if (!v) return thLayout(ctx, 'Cart', '<h1>Your cart</h1><p class="empty">It is empty. <a href="/restaurants">Find something to eat</a></p>', { noBar: true });
  var coupons = couponList('thali', ctx.s, ctx.c);
  var lines = v.lines.map(function (l) {
    var step = function (n, label, aria) { return '<form method="post" action="/cart/qty"><input type="hidden" name="line" value="' + l.index + '"><input type="hidden" name="qty" value="' + n + '"><button aria-label="' + aria + '">' + label + '</button></form>'; };
    return '<li><div><h3>' + vegSign(l.dish.veg) + esc(l.name) + '</h3>' + (l.label ? '<small>' + esc(l.label) + '</small>' : '') + (l.soldOut ? '<p class="sold">Sold out</p>' : '') +
      '<small>' + rupees(l.unit) + ' each</small></div><div class="stepper">' + step(l.qty - 1, '−', 'One less ' + esc(l.name)) + '<b>' + l.qty + '</b>' + step(l.qty + 1, '+', 'One more ' + esc(l.name)) +
      '</div><div class="amount">' + rupees(l.amount) + '</div></li>';
  }).join('');
  var applied = v.bill.coupon
    ? '<p class="applied"><b>' + v.bill.coupon + '</b> ' + (v.bill.auto ? 'applied by itself' : 'applied') + ', saving ' + rupees(v.bill.discount) + '</p>'
    : '';
  var remove = v.typed ? '<form method="post" action="/coupon/remove" class="inline"><button class="link">Remove ' + esc(v.typed) + '</button></form>' : '';
  var err = ctx.s.couponError; delete ctx.s.couponError;
  return thLayout(ctx, 'Cart', '<h1>Your cart</h1><p class="from">From <a href="/r/' + v.listing.id + '">' + esc(v.listing.name) + '</a> to ' + AREA_BY_ID[v.area].name + ' · about ' + v.minutes + ' min</p>' +
    v.blocked.map(function (b) { return '<p class="flash bad">' + esc(b) + '</p>'; }).join('') +
    '<ul class="cartlines">' + lines + '</ul>' +
    '<form method="post" action="/cart/note" class="search"><input name="note" maxlength="200" placeholder="Note for the kitchen" value="' + esc(v.note) + '"><button>Save note</button></form>' +
    '<section class="box"><h2>Coupon</h2><form method="post" action="/coupon" class="search"><input name="code" placeholder="Type a coupon code" autocapitalize="characters" autocomplete="off"><button>Apply</button></form>' +
    (err ? '<p class="error" role="alert">' + esc(err) + '</p>' : v.bill.refusal ? '<p class="error">' + esc(v.bill.refusal) + '</p>' : '') + applied + remove +
    '<details><summary>Coupons on Thali Tide (' + coupons.length + ')</summary>' + thCoupons(coupons, true) + '</details></section>' +
    '<section class="box"><h2>Bill</h2>' + thBill(v.bill) + '</section>' +
    (v.blocked.length ? '' : '<a class="big" href="/checkout">Go to checkout</a>'), { noBar: true });
}

function thCoupons(list, canApply) {
  if (!list.length) return '<p class="empty">No coupons right now.</p>';
  return '<ul class="coupons">' + list.map(function (cp) {
    return '<li><p><b class="code">' + cp.code + '</b>' + (cp.auto ? ' <em>applies by itself</em>' : '') + (cp.left !== null ? ' <em class="left">' + (cp.left ? 'only ' + cp.left + ' left' : 'all gone') + '</em>' : '') + '</p>' +
      '<p>' + esc(cp.words) + '</p>' + (cp.refusal ? '<p class="why">' + esc(cp.refusal) + '</p>' : '') +
      (canApply ? '<form method="post" action="/coupon"><input type="hidden" name="code" value="' + cp.code + '"><button' + (cp.applied ? ' disabled' : '') + '>' + (cp.applied ? 'Applied' : 'Apply ' + cp.code) + '</button></form>' : '') + '</li>';
  }).join('') + '</ul>';
}

function thOffers(ctx) {
  var deals = lightningDeals('thali', ctx.c);
  var items = Object.keys(deals).map(function (id) {
    var l = LISTINGS.thali[id - 1], d = menuOf(l).byId[deals[id].dish];
    if (ctx.s.area && !deliversTo(l, ctx.s.area)) return '';
    return '<li><a href="/r/' + id + '#' + d.id + '"><b>' + deals[id].pct + '% off</b> ' + esc(d.name) + ' at ' + esc(l.name) + '</a></li>';
  }).join('');
  return thLayout(ctx, 'Offers', '<h1>Offers</h1><p class="facts">Coupons change at 11:00, 14:00, 18:00 and 21:00.</p>' +
    thCoupons(couponList('thali', ctx.s, ctx.c), !!cartView('thali', ctx.s, ctx.c)) +
    '<h2>Lightning deals until ' + timeText(slotEnd(ctx.c)) + '</h2><ul class="deals">' + (items || '<li>None near you just now.</li>') + '</ul>', { banner: true });
}

function thCheckout(ctx) {
  var v = cartView('thali', ctx.s, ctx.c);
  if (!v) return redirect('/cart');
  var changes = changesSince(v, ctx.s.cart.snap);
  var radios = function (name, list, chosen) {
    return list.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o.id + '"' + (o.id === chosen ? ' checked' : '') + '> ' + esc(o.label) + '</label>'; }).join('');
  };
  return thLayout(ctx, 'Checkout', '<h1>Checkout</h1>' +
    (changes.length ? '<div class="flash bad changed"><b>Since you filled your cart, things changed:</b><ul>' + changes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' : '') +
    v.blocked.map(function (b) { return '<p class="flash bad">' + esc(b) + '</p>'; }).join('') +
    '<form method="post" action="/order"><fieldset class="box"><legend>Deliver to</legend>' +
    radios('address', ADDRESSES.map(function (a) { return { id: a.id, label: a.label + ': ' + a.line + ', ' + AREA_BY_ID[v.area].name }; }), 'a1') +
    '</fieldset><fieldset class="box"><legend>When</legend>' + radios('slot', timeSlots(ctx.c), 'now') +
    '</fieldset><fieldset class="box tips"><legend>Tip for the rider</legend>' + radios('tip', TIPS.map(function (t) { return { id: String(t), label: t ? rupees(t) : 'No tip' }; }), '0') +
    '</fieldset><section class="box"><h2>Summary</h2><p class="facts">' + esc(v.listing.name) + ' · ' + v.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + '</p>' + thBill(v.bill) +
    '<p class="facts">A tip is added on top. Payment: cash on delivery (test).</p></section>' +
    '<input type="hidden" name="total" value="' + v.bill.total + '">' +
    (v.blocked.length ? '<a class="big" href="/cart">Back to cart</a>' : '<button class="big">Place order · ' + rupees(v.bill.total) + '</button>') + '</form>', { noBar: true });
}

function thTracking(order, now) {
  var st = orderStatus(order, now);
  return '<ol class="steps">' + ORDER_STEPS.map(function (s, i) {
    return '<li class="' + (i < st.step ? 'done' : i === st.step ? 'now' : '') + '">' + s + '</li>';
  }).join('') + '</ol><p class="facts">' + (st.step === 3 ? 'Delivered at ' + st.eta : 'Expected by ' + st.eta + ' · about ' + st.left + ' min') + '</p>';
}

function thOrder(ctx, number) {
  var o = orderByNumber('thali', ctx.s, number);
  if (!o) return thNotFound(ctx, 'No such order.');
  return thLayout(ctx, 'Order ' + o.number, '<h1>Order ' + o.number + '</h1><p class="test">This is a test shop. Nothing was ordered and nothing was paid.</p>' +
    thTracking(o, ctx.req.now) + '<p><a href="/order/' + o.number + '">Refresh status</a></p>' +
    '<section class="box"><h2>' + esc(o.restaurant) + '</h2><ul class="summary">' + o.lines.map(function (l) {
      return '<li><span>' + l.qty + ' × ' + esc(l.name) + (l.label ? ' <small>' + esc(l.label) + '</small>' : '') + '</span><span>' + rupees(l.amount) + '</span></li>';
    }).join('') + '</ul>' + (o.note ? '<p class="facts">Note: ' + esc(o.note) + '</p>' : '') + thBill(o.bill) +
    (o.tip ? '<p class="facts">Tip ' + rupees(o.tip) + ' · in all ' + rupees(o.paid) + '</p>' : '') +
    '<p class="facts">' + esc(o.address) + ' · ' + esc(o.slot) + ' · placed ' + dateText(o.placedAt) + '</p></section>', { noBar: true });
}

function thOrders(ctx) {
  var list = ordersOf('thali', ctx.s);
  return thLayout(ctx, 'My orders', '<h1>My orders</h1>' + (list.length ? '<ul class="orders">' + list.map(function (o) {
    return '<li><a href="/order/' + o.number + '"><b>' + o.number + '</b> · ' + esc(o.restaurant) + '<br><small>' + dateText(o.placedAt) + ' · ' + rupees(o.paid) + ' · ' + orderStatus(o, ctx.req.now).state + '</small></a></li>';
  }).join('') + '</ul>' : '<p class="empty">No orders yet.</p>'));
}

function thNotFound(ctx, text) {
  var res = thLayout(ctx, 'Not found', '<h1>Washed away</h1><p>' + esc(text || 'There is no such page.') + ' <a href="/restaurants">All restaurants</a></p>', { noBar: true });
  res.status = 404;
  return res;
}

function thPost(ctx) {
  var req = ctx.req, s = ctx.s, c = ctx.c, form = bodyOf(req), path = req.path;
  if (path === '/area') {
    if (own(AREA_BY_ID, form.area)) { s.area = form.area; if (s.cart) takeSnapshot('thali', s, c); }
    else { thFlash(ctx, 'Choose one of the six areas.', true); return redirect('/area'); }
    return redirect(thBack(form.back, '/restaurants'));
  }
  if (path === '/cart/add') {
    var extras = Object.keys(form).filter(function (k) { return k.indexOf('x_') === 0; }).map(function (k) { return form[k]; }).join(',');
    var args = { listing: form.listing, dish: form.dish, size: form.size, extras: form.extras || extras, qty: form.qty, replace: form.replace === '1' };
    var res = cartAdd('thali', s, args, c);
    var back = thBack(form.back, '/cart');
    if (res.needArea) return redirect('/area');
    if (res.conflict) {
      s.pending = { args: args, back: back, text: res.error };
      return redirect('/cart/new');
    }
    if (res.error) thFlash(ctx, res.error, true);
    else thFlash(ctx, 'Added to your cart.');
    return redirect(back);
  }
  if (path === '/cart/new') {
    var p = s.pending; delete s.pending;
    if (p && form.yes === '1') {
      p.args.replace = true;
      var r = cartAdd('thali', s, p.args, c);
      thFlash(ctx, r.error || 'Started a new cart.', !!r.error);
    }
    return redirect(p ? p.back : '/cart');
  }
  if (path === '/cart/qty') {
    var q = cartSetQty('thali', s, form.line, form.qty, c);
    if (q.error) thFlash(ctx, q.error, true);
    return redirect('/cart');
  }
  if (path === '/cart/note') {
    if (s.cart) { s.cart.note = String(form.note || '').slice(0, 200); thFlash(ctx, 'Note saved.'); }
    return redirect('/cart');
  }
  if (path === '/coupon') {
    var a = applyCoupon('thali', s, form.code, c);
    if (a.error) s.couponError = a.error; else thFlash(ctx, a.code + ' applied.');
    return redirect('/cart');
  }
  if (path === '/coupon/remove') { removeCoupon('thali', s, c); return redirect('/cart'); }
  if (path === '/order') {
    var o = placeOrder('thali', s, form, c);
    if (o.error) { thFlash(ctx, o.error, true); return redirect(o.changed ? '/checkout' : '/cart'); }
    return redirect('/order/' + o.order.number);
  }
  return thNotFound(ctx);
}

function thaliShop(req) {
  if (req.path === '/thali.css') return cssRes(ASSETS['thali.css']);
  if (req.path === '/favicon.ico') return respond(204, 'text/plain', '');
  return withSession(req, 'tt_sid', function (s) {
    var ctx = { req: req, s: s, c: clock(req.now) };
    if (req.method === 'POST') return thPost(ctx);
    var p = req.parts;
    if (!p.length) return redirect(s.area ? '/restaurants' : '/area');
    if (p[0] === 'area') return thAreaPage(ctx);
    if (p[0] === 'restaurants') return thList(ctx);
    if (p[0] === 'r') { var l = listingOf('thali', p[1]); return l ? thRestaurant(ctx, l) : thNotFound(ctx, 'No such restaurant.'); }
    if (p[0] === 'cart' && p[1] === 'new') {
      if (!s.pending) return redirect('/cart');
      return thLayout(ctx, 'New cart?', '<h1>Start a new cart?</h1><p>' + esc(s.pending.text) + '</p><form method="post" action="/cart/new" class="twobtn"><button name="yes" value="1" class="big">Yes, start a new one</button><button name="yes" value="0" class="plainbtn">No, keep my cart</button></form>', { noBar: true });
    }
    if (p[0] === 'cart') return thCart(ctx);
    if (p[0] === 'offers') return thOffers(ctx);
    if (p[0] === 'checkout') return thCheckout(ctx);
    if (p[0] === 'order' && p[1]) return thOrder(ctx, p[1]);
    if (p[0] === 'orders') return thOrders(ctx);
    return thNotFound(ctx);
  });
}

// ---- shops/dabba.js ----
// Dabba Dash: one page in the browser over a JSON API.

function dbArea(ctx) { return ctx.s.area ? { id: ctx.s.area, name: AREA_BY_ID[ctx.s.area].name } : null; }
function dbCart(ctx) { return cartData(cartView('dabba', ctx.s, ctx.c)); }
function dbFail(error, status, more) {
  var body = { error: error };
  for (var k in more) body[k] = more[k];
  return jsonRes(body, status || 400);
}
/** An answer after a cart change: the error if there is one, else the new cart. */
function dbAfter(ctx, result) {
  if (result.error) return dbFail(result.error, result.conflict ? 409 : 400, { conflict: !!result.conflict, needArea: !!result.needArea, cart: dbCart(ctx) });
  return jsonRes({ cart: dbCart(ctx) });
}

function dbRestaurant(ctx, listing) {
  var c = ctx.c, area = ctx.s.area || AREAS[0].id, ch = chargesFor(listing, area, c);
  var card = cardOf(listing, area, c);
  card.cuisine = CUISINE[listing.kitchen.style];
  var sections = menuView(listing, c, ctx.req.query.q, ctx.req.query.veg === '1');
  sections.forEach(function (s) { s.dishes.forEach(function (d) { d.image = '/img/d/' + listing.id + '/' + d.id + '.svg'; delete d.art; delete d.color; }); });
  return jsonRes({ restaurant: card, delivers: deliversTo(listing, area), sections: sections,
    fees: { delivery: ch.delivery, freeAbove: ch.freeAbove, packing: ch.packing, smallBelow: ch.smallBelow, busy: ch.busy, rain: ch.rain } });
}

function dbApi(ctx) {
  var req = ctx.req, s = ctx.s, c = ctx.c, p = req.parts, m = req.method;
  var what = p[1] || '', body = m === 'GET' ? {} : bodyOf(req);
  // a sign-in that is over is told at the first call that needs one
  if (s.ended && ['cart', 'coupon', 'checkout', 'orders', 'me'].indexOf(what) >= 0) {
    delete s.ended;
    return dbFail('You were signed out. Sign in again to go on.', 401, { needSignIn: true, signedOut: true, cart: null });
  }
  if (what === 'me') return jsonRes({ me: meData('dabba', s, req.now) });
  if (what === 'signin' && m === 'POST') {
    var asked = askCode('dabba', s, body.name, req);
    return asked.error ? dbFail(asked.error, asked.sent ? 429 : 400, { sent: !!asked.sent }) : jsonRes({ name: asked.name, known: asked.known });
  }
  if (what === 'code' && m === 'POST') {
    var given = giveCode('dabba', s, body.code, req);
    return given.error ? dbFail(given.error, 403, { again: !!given.again }) : jsonRes({ me: meData('dabba', s, req.now), fresh: given.fresh, area: dbArea(ctx), cart: dbCart(ctx) });
  }
  if (what === 'signout' && m === 'POST') { signOut('dabba', s, body.everywhere === true); return jsonRes({ me: null, area: dbArea(ctx), cart: null }); }
  if (what === 'boot') {
    var banner = bannerCoupon('dabba', c);
    return jsonRes({ me: meData('dabba', s, req.now), signIn: !!rule('signIn'),  areas: AREAS.map(function (a) { return { id: a.id, name: a.name }; }), area: dbArea(ctx), cart: dbCart(ctx),
      banner: banner ? { code: banner.code, words: couponWords(banner) } : null, sorts: SORTS });
  }
  if (what === 'area' && m === 'POST') {
    if (!own(AREA_BY_ID, body.area)) return dbFail('Choose one of the six areas.');
    s.area = body.area;
    if (s.cart) takeSnapshot('dabba', s, c);
    return jsonRes({ area: dbArea(ctx), cart: dbCart(ctx) });
  }
  if (what === 'restaurants') {
    if (p[2]) { var l = listingOf('dabba', p[2]); return l ? dbRestaurant(ctx, l) : dbFail('No such restaurant.', 404); }
    if (!s.area) return dbFail('Choose a delivery area first.', 400, { needArea: true });
    var cards = browse('dabba', s.area, c, req.query);
    cards.forEach(function (x) { x.image = '/img/r/' + x.id + '.svg'; x.cuisine = CUISINE[x.style]; });
    return jsonRes({ restaurants: cards });
  }
  if (what === 'suggest') return jsonRes({ suggestions: suggest('dabba', s.area || AREAS[0].id, req.query.q) });
  if (what === 'cart') {
    if (m === 'GET') return jsonRes({ cart: dbCart(ctx) });
    if (p[2] === 'line') return dbAfter(ctx, cartSetQty('dabba', s, body.line, body.qty, c));
    if (p[2] === 'note') {
      if (s.cart) s.cart.note = String(body.note || '').slice(0, 200);
      return jsonRes({ cart: dbCart(ctx) });
    }
    return dbAfter(ctx, cartAdd('dabba', s, body, c));
  }
  if (what === 'coupons') return jsonRes({ coupons: couponList('dabba', s, c) });
  if (what === 'coupon') return dbAfter(ctx, m === 'DELETE' ? removeCoupon('dabba', s, c) : applyCoupon('dabba', s, body.code, c));
  if (what === 'offers') {
    var deals = lightningDeals('dabba', c);
    return jsonRes({ coupons: couponList('dabba', s, c), until: timeText(slotEnd(c)), deals: Object.keys(deals).map(function (id) {
      var li = LISTINGS.dabba[id - 1], d = menuOf(li).byId[deals[id].dish];
      return { restaurantId: li.id, restaurant: li.name, dish: d.name, pct: deals[id].pct, delivers: !s.area || deliversTo(li, s.area) };
    }).filter(function (x) { return x.delivers; }) });
  }
  if (what === 'checkout') {
    var v = cartView('dabba', s, c);
    if (!v) return jsonRes({ cart: null });
    return jsonRes({ cart: cartData(v), changes: changesSince(v, s.cart.snap), tips: TIPS, slots: timeSlots(c),
      addresses: ADDRESSES.map(function (a) { return { id: a.id, label: a.label, line: a.line + ', ' + AREA_BY_ID[v.area].name }; }) });
  }
  if (what === 'orders') {
    if (m === 'POST') {
      var r = placeOrder('dabba', s, body, c);
      return r.error ? dbFail(r.error, r.needSignIn ? 401 : 409, { changed: !!r.changed, needSignIn: !!r.needSignIn }) : jsonRes({ number: r.order.number });
    }
    if (p[2]) { var o = orderByNumber('dabba', s, p[2]); return o ? jsonRes({ order: orderData(o, req.now) }) : dbFail('No such order.', 404); }
    return jsonRes({ orders: ordersOf('dabba', s).map(function (x) { return orderData(x, req.now); }) });
  }
  return dbFail('There is no such call.', 404);
}

var DB_MARK = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect x="5" y="4" width="18" height="7" rx="3" fill="#c6e84a"/><rect x="5" y="12" width="18" height="6" rx="2" fill="#c6e84a"/><rect x="5" y="19" width="18" height="6" rx="2" fill="#c6e84a"/></svg>';

/** The page every address of the shop shows. at = { base, api, postbox }: where the pages, the server and the made-up mail are. All empty: everything at the root of one address. */
function dbShell(at) {
  at = at || {};
  var b = at.base || '', end = b ? '/' : '', tab = function (p, label) { return '<a href="' + b + p + (p === '/' ? '' : end) + '" data-link>' + label + '</a>'; };
  return page('Dabba Dash', b + '/dabba.css',
    '<header id="top">' + DB_MARK + '<b>Dabba Dash</b><button id="areaBtn" type="button">Choose area ▾</button><button id="meBtn" type="button">Sign in</button></header>' +
    '<main id="view" aria-live="polite"><div class="skel tall"></div><div class="skel"></div></main>' +
    '<footer>' + FOOT + '</footer>' +
    '<div id="cartbar" hidden></div>' +
    '<nav id="tabs">' + tab('/', 'Home') + tab('/search', 'Search') + tab('/offers', 'Offers') + tab('/orders', 'Orders') + '</nav>' +
    '<div id="veil" hidden></div><div id="sheet" role="dialog" aria-modal="true" hidden></div><div id="toast" role="status" hidden></div>' +
    '<script src="' + b + '/dabba.js" data-base="' + esc(b) + '" data-api="' + esc(at.api || '') + '" data-postbox="' + esc(at.postbox || '') + '"></script>', at.head);
}

function dabbaShop(req) {
  var p = req.parts;
  if (req.path === '/dabba.css') return cssRes(ASSETS['dabba.css']);
  if (req.path === '/dabba.js') return jsRes(ASSETS['dabba.client.js']);
  if (req.path === '/favicon.ico') return respond(204, 'text/plain', '');
  if (p[0] === 'img') {
    var l = listingOf('dabba', String(p[2] || '').replace('.svg', ''));
    if (l && p[1] === 'r') return svgRes(coverSvg(l));
    var key = String(p[3] || '').replace('.svg', '');
    var d = l && own(menuOf(l).byId, key) ? menuOf(l).byId[key] : null;
    return d ? svgRes(dishSvg(d.art, d.color, l.name + d.name, 96)) : respond(404, 'text/plain', 'No picture.');
  }
  return withSession(req, 'dd_sid', function (s) {
    if (p[0] === 'api') return dbApi({ req: req, s: s, c: clock(req.now) });
    var known = !p.length || ['search', 'offers', 'orders', 'cart', 'checkout', 'r'].indexOf(p[0]) >= 0;
    var res = htmlRes(dbShell({ postbox: postboxNear(req) }));
    if (!known) res.status = 404;
    return res;
  });
}

// ---- shops/rocket.js ----
// Rasoi Rocket: one page in the browser, one endpoint: POST /graph { query: "Name", vars: {} }.
// Errors come back with status 200 and an "errors" list.

var RR_PAGE = 6;

function rrError(message, code, extra) {
  var e = { message: message, code: code || 'BAD_REQUEST' };
  for (var k in extra) e[k] = extra[k];
  return { errors: [e] };
}
function rrCart(ctx) { return cartData(cartView('rocket', ctx.s, ctx.c)); }
function rrAfter(ctx, result) {
  if (result.error) return rrError(result.error, result.conflict ? 'CART_CONFLICT' : result.needArea ? 'NEED_AREA' : 'REFUSED', { cart: rrCart(ctx) });
  return { data: { cart: rrCart(ctx) } };
}
function rrClock(ctx) { return { serverNow: ctx.c.now, dealsEndAt: slotEnd(ctx.c) }; }

/** Restaurants without an area: names and ratings only, no times, fees or prices. */
function rrTeasers(c, v) {
  var q = String(v.q || '').trim().toLowerCase().slice(0, 60);
  return LISTINGS.rocket.filter(function (l) {
    if (v.veg && !l.kitchen.veg) return false;
    if (v.rating && l.rating < 4) return false;
    if (v.offers && !offerLine(l, c)) return false;
    return !q || l.name.toLowerCase().indexOf(q) >= 0 || menuOf(l).dishes.some(function (d) { return dishMatches(d, q); });
  }).map(function (l) {
    return { id: l.id, name: l.name, rating: l.rating, ratings: l.ratings, veg: l.kitchen.veg, style: l.kitchen.style, open: isOpen(l, c),
      openText: openText(l, c), offer: offerLine(l, c), promoted: l.promoted, minutes: null, km: null, priceForTwo: null, deal: 0 };
  });
}

var ROCKET_QUERIES = {
  Boot: function (ctx) {
    var banner = bannerCoupon('rocket', ctx.c);
    return { data: { areas: AREAS.map(function (a) { return { id: a.id, name: a.name }; }), area: ctx.s.area || null, cart: rrCart(ctx), sorts: SORTS,
      banner: banner ? { code: banner.code, words: couponWords(banner) } : null, clock: rrClock(ctx) } };
  },
  SetArea: function (ctx, v) {
    if (!own(AREA_BY_ID, v.area)) return rrError('Choose one of the six areas.');
    ctx.s.area = v.area;
    if (ctx.s.cart) takeSnapshot('rocket', ctx.s, ctx.c);
    return { data: { area: v.area, cart: rrCart(ctx) } };
  },
  Feed: function (ctx, v) {
    var all = ctx.s.area ? browse('rocket', ctx.s.area, ctx.c, v) : rrTeasers(ctx.c, v);
    var from = Math.max(0, toInt(v.after, 0));
    var nodes = all.slice(from, from + RR_PAGE);
    nodes.forEach(function (x) { x.cuisine = CUISINE[x.style]; x.art = coverSvg(LISTINGS.rocket[x.id - 1]); });
    return { data: { total: all.length, nodes: nodes, next: from + RR_PAGE < all.length ? from + RR_PAGE : null, hasArea: !!ctx.s.area, clock: rrClock(ctx) } };
  },
  Restaurant: function (ctx, v) {
    var listing = listingOf('rocket', v.id);
    if (!listing) return rrError('No such restaurant.', 'NOT_FOUND');
    var c = ctx.c, area = ctx.s.area;
    var sections = menuView(listing, c, v.q, v.veg);
    sections.forEach(function (s) {
      s.dishes.forEach(function (d) {
        d.picture = dishSvg(d.art, d.color, listing.name + d.name, 76);
        delete d.art; delete d.color;
        if (!area) {
          d.sizes.forEach(function (z) { z.price = null; z.old = 0; z.deal = 0; });
          d.groups = d.groups.map(function (g) { return { id: g.id, name: g.name, required: g.required, max: g.max, choices: g.choices.map(function (x) { return { id: x.id, name: x.name, price: null }; }) }; });
        }
      });
    });
    var card = area ? cardOf(listing, area, c) : { id: listing.id, name: listing.name, rating: listing.rating, ratings: listing.ratings, veg: listing.kitchen.veg, open: isOpen(listing, c), openText: openText(listing, c), offer: offerLine(listing, c) };
    card.cuisine = CUISINE[listing.kitchen.style];
    var ch = area ? chargesFor(listing, area, c) : null;
    return { data: { restaurant: card, sections: sections, delivers: !area || deliversTo(listing, area), hasArea: !!area,
      fees: ch && { delivery: ch.delivery, freeAbove: ch.freeAbove, packing: ch.packing, busy: ch.busy, rain: ch.rain }, clock: rrClock(ctx) } };
  },
  Deals: function (ctx) {
    var deals = lightningDeals('rocket', ctx.c);
    var rows = Object.keys(deals).map(function (id) {
      var l = LISTINGS.rocket[id - 1], d = menuOf(l).byId[deals[id].dish];
      var p = priceNow(l, d, d.variants[0], ctx.c);
      return { restaurantId: l.id, restaurant: l.name, dish: d.name, pct: deals[id].pct, price: ctx.s.area ? p.price : null, old: ctx.s.area ? p.old : null,
        delivers: !ctx.s.area || deliversTo(l, ctx.s.area) };
    }).filter(function (x) { return x.delivers; });
    return { data: { deals: rows, coupons: couponList('rocket', ctx.s, ctx.c), clock: rrClock(ctx) } };
  },
  Cart: function (ctx) { return { data: { cart: rrCart(ctx) } }; },
  CartAdd: function (ctx, v) { return rrAfter(ctx, cartAdd('rocket', ctx.s, v, ctx.c)); },
  CartQty: function (ctx, v) { return rrAfter(ctx, cartSetQty('rocket', ctx.s, v.line, v.qty, ctx.c)); },
  CartNote: function (ctx, v) {
    if (ctx.s.cart) ctx.s.cart.note = String(v.note || '').slice(0, 200);
    return { data: { cart: rrCart(ctx) } };
  },
  Coupons: function (ctx) { return { data: { coupons: couponList('rocket', ctx.s, ctx.c) } }; },
  ApplyCoupon: function (ctx, v) { return rrAfter(ctx, applyCoupon('rocket', ctx.s, v.code, ctx.c)); },
  RemoveCoupon: function (ctx) { return rrAfter(ctx, removeCoupon('rocket', ctx.s, ctx.c)); },
  Checkout: function (ctx) {
    var v = cartView('rocket', ctx.s, ctx.c);
    if (!v) return { data: { cart: null } };
    return { data: { cart: cartData(v), changes: changesSince(v, ctx.s.cart.snap), tips: TIPS, slots: timeSlots(ctx.c),
      addresses: ADDRESSES.map(function (a) { return { id: a.id, label: a.label, line: a.line + ', ' + AREA_BY_ID[v.area].name }; }) } };
  },
  PlaceOrder: function (ctx, v) {
    var r = placeOrder('rocket', ctx.s, v, ctx.c);
    return r.error ? rrError(r.error, r.changed ? 'BILL_CHANGED' : 'REFUSED') : { data: { number: r.order.number } };
  },
  Orders: function (ctx) { return { data: { orders: ordersOf('rocket', ctx.s).map(function (o) { return orderData(o, ctx.req.now); }) } }; },
  Order: function (ctx, v) {
    var o = orderByNumber('rocket', ctx.s, v.number);
    return o ? { data: { order: orderData(o, ctx.req.now) } } : rrError('No such order.', 'NOT_FOUND');
  }
};

function rrShell() {
  return htmlRes(page('Rasoi Rocket', '/rocket.css',
    '<header><div class="logo">RASOI<span>ROCKET</span></div><div id="where" role="button" tabindex="0">Set area</div></header>' +
    '<main id="stage"><div class="spin">Fuelling…</div></main>' +
    '<footer>' + FOOT + '</footer>' +
    '<div id="dock"><div data-go="#/">Explore</div><div data-go="#/deals">Deals</div><div data-go="#/cart">Cart <b id="count"></b></div><div data-go="#/orders">Orders</div></div>' +
    '<div id="layer" hidden></div>' +
    '<div id="cookies" hidden><p>We use cookies to keep your cart in orbit.</p><div class="ok" role="button" tabindex="0">Accept</div><div class="no">Only needed ones</div></div>' +
    '<div id="note" role="status" hidden></div>' +
    '<script src="/rocket.js"></script>'));
}

function rocketShop(req) {
  if (req.path === '/rocket.css') return cssRes(ASSETS['rocket.css']);
  if (req.path === '/rocket.js') return jsRes(ASSETS['rocket.client.js']);
  if (req.path === '/favicon.ico') return respond(204, 'text/plain', '');
  return withSession(req, 'rr_sid', function (s) {
    if (req.path === '/graph') {
      if (req.method !== 'POST') return jsonRes(rrError('Send a POST with a query name.'), 405);
      var body = bodyOf(req);
      if (typeof body.query !== 'string' || !own(ROCKET_QUERIES, body.query)) return jsonRes(rrError('Unknown query.', 'UNKNOWN_QUERY'));
      var vars = body.vars && typeof body.vars === 'object' ? body.vars : {};
      return jsonRes(ROCKET_QUERIES[body.query]({ req: req, s: s, c: clock(req.now) }, vars));
    }
    var res = rrShell();
    if (req.path !== '/') res.status = 404;
    return res;
  });
}

// ---- shops/postbox.js ----
// The postbox: made-up mail for made-up people. Codes and news of the shops arrive here. Anybody may look into any box.

function postboxShell(at) {
  at = at || {};
  var b = at.base || '';
  return page('Postbox', b + '/postbox.css',
    '<header><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 12a7 7 0 0 1 14 0v13H4z" fill="#f4b63f"/><path d="M11 5h8a7 7 0 0 1 7 7v13H18V12a7 7 0 0 0-7-7z" fill="#d9902a"/><rect x="7" y="13" width="8" height="2.6" rx="1.3" fill="#14403a"/></svg><h1>Postbox</h1></header>' +
    '<main><form id="who"><label for="name">Whose post?</label><div><input id="name" name="name" autocomplete="off" autocapitalize="none" maxlength="24" placeholder="a made-up name"><button>Open</button></div></form>' +
    '<ul id="post" aria-live="polite"></ul><p id="say"></p></main><footer>Made-up mail for tests. Nothing real is sent here.</footer>' +
    '<script src="' + b + '/postbox.js" data-api="' + esc(at.api || '') + '"></script>', at.head);
}

/** The newest twenty for one name, newest first. */
function postOf(name) {
  var key = nameKey(name);
  return state.mail.filter(function (m) { return m.to === key; }).slice(-20).reverse().map(function (m) { return { from: m.from, words: m.words, at: dateText(m.at) }; });
}

function postboxShop(req) {
  if (req.path === '/postbox.css') return cssRes(ASSETS['postbox.css']);
  if (req.path === '/postbox.js') return jsRes(ASSETS['postbox.client.js']);
  if (req.path === '/api/messages') return jsonRes({ messages: postOf(req.query['for']) });
  return htmlRes(postboxShell(), req.path === '/' ? 200 : 404);
}

// ---- main.js ----
// The one interface: handle(request), save(), load(text), about().

var VERSION = '1.0.0';
var SHOP_HANDLERS = Object.create(null);   // host -> { handle(req), wait: [lo, hi] }
function register(host, handler, wait) { SHOP_HANDLERS[host] = { handle: handler, wait: wait }; }

register('truth.localhost', truthShop, [60, 150]);
register('thalitide.localhost', thaliShop, [120, 700]);
register('dabbadash.localhost', dabbaShop, [90, 500]);
register('rasoirocket.localhost', rocketShop, [200, 900]);

register('postbox.localhost', postboxShop, [60, 200]);

/** How long a server would take: fixed by what is asked and in which ten minutes. */
function waitFor(req, range) {
  var staticFile = /\.(css|js)$/.test(req.path);
  var lo = staticFile ? 60 : range[0], hi = staticFile ? 140 : range[1];
  return Math.max(60, Math.min(900, Math.round(lo + roll('wait', req.host, req.method, req.path, clock(req.now).slot) * (hi - lo))));
}

function handle(raw) {
  var res, req;
  try {
    req = readRequest(raw);
    var shop = SHOP_HANDLERS[req.host];
    if (!shop) res = respond(404, 'text/plain; charset=utf-8', 'No shop at this address.');
    else res = shop.handle(req);
    res.wait = shop ? waitFor(req, shop.wait) : 60;
  } catch (e) {
    res = respond(500, 'text/plain; charset=utf-8', 'Something went wrong in the shop. ' + String(e && e.message));
    res.wait = 100;
  }
  return res;
}

globalThis.shops = {
  handle: handle,
  save: function () { return saveState(); },
  load: function (text) { return loadState(text); },
  about: function () { return { hosts: Object.keys(SHOP_HANDLERS), version: VERSION }; },
  // for the tests only: the parts the shops are made of
  parts: null
};

globalThis.shops.parts = { LISTINGS: LISTINGS, KITCHENS: KITCHENS, AREAS: AREAS, CANON: CANON, clock: clock, menuOf: menuOf, makeBill: makeBill, billWith: billWith, sumItems: sumItems, couponsAt: couponsAt, couponRefusal: couponRefusal, chargesFor: chargesFor, deliversTo: deliversTo, isOpen: isOpen, isSoldOut: isSoldOut, priceNow: priceNow, minutesFor: minutesFor, parseIso: parseIso, rupees: rupees, rankOrders: rankOrders, dealFor: dealFor, orderable: orderable, dabbaShell: dbShell, postboxShell: postboxShell, coverSvg: coverSvg, dishSvg: dishSvg, listingOf: listingOf, assets: ASSETS, dateText: dateText, nameKey: nameKey, resetState: function () { state = freshState(); } };
})();
