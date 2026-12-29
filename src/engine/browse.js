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
