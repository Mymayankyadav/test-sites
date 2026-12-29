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
